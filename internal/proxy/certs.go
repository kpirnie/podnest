// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"crypto/mldsa"
	"crypto/rand"
	"crypto/rsa"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/pem"
	"errors"
	"fmt"
	"math/big"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"podnest/internal/logger"
	"time"
)

// ObtainCert proactively triggers Let's Encrypt certificate issuance for a domain.
func (p *Proxy) ObtainCert(domain string) {
	go func() {
		logger.Debug("proactively obtaining certificate for domain '%s'", domain)
		if err := p.manager.ensureCertificates(domain); err != nil {
			logger.Error("failed to obtain certificate for '%s': %v", domain, err)
			return
		}
		logger.Debug("certificate obtained successfully for '%s'", domain)
	}()
}

// upstreamTLSKey normalizes an upstream host to host:port so an implicit 443
// and an explicit one resolve to the same key.
func upstreamTLSKey(u *url.URL) string {
	if u.Port() == "" {
		if u.Scheme == "http" {
			return net.JoinHostPort(u.Hostname(), "80")
		}
		return net.JoinHostPort(u.Hostname(), "443")
	}
	return u.Host
}

// rpTransportForTarget returns the verifying transport unless the operator
// explicitly set the route to skip TLS verification
func (p *Proxy) rpTransportForTarget(t UpstreamTarget) *http.Transport {
	if t.SkipVerify {
		return p.rpTransport
	}
	return p.rpVerifyTransport
}

// selfSignedCert generates or loads a persistent self-signed cert from the cert directory.
func selfSignedCert(certDir string) (tls.Certificate, error) {
	const certName = "self-signed.crt"
	const keyName = "self-signed.key"

	cert, err := tls.LoadX509KeyPair(filepath.Join(certDir, certName), filepath.Join(certDir, keyName))
	var pathErr *os.PathError
	if err == nil {
		if key, ok := cert.PrivateKey.(*rsa.PrivateKey); ok && key.N.BitLen() == 4096 {
			return cert, nil
		}
	} else if errors.As(err, &pathErr) && !errors.Is(err, os.ErrNotExist) {
		return tls.Certificate{}, err
	}

	key, err := rsa.GenerateKey(rand.Reader, 4096)
	if err != nil {
		return tls.Certificate{}, err
	}

	tmpl := &x509.Certificate{
		SerialNumber: big.NewInt(1),
		Subject:      pkix.Name{CommonName: "podnest-self-signed"},
		NotBefore:    time.Now(),
		NotAfter:     time.Now().Add(10 * 365 * 24 * time.Hour),
		KeyUsage:     x509.KeyUsageKeyEncipherment | x509.KeyUsageDigitalSignature,
		ExtKeyUsage:  []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
	}

	der, err := x509.CreateCertificate(rand.Reader, tmpl, tmpl, &key.PublicKey, key)
	if err != nil {
		return tls.Certificate{}, err
	}

	certPEM := pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: der})
	keyPEM := pem.EncodeToMemory(&pem.Block{Type: "RSA PRIVATE KEY", Bytes: x509.MarshalPKCS1PrivateKey(key)})
	cert, err = tls.X509KeyPair(certPEM, keyPEM)
	if err != nil {
		return tls.Certificate{}, err
	}
	if err := writeAtomicCertFile(certDir, keyName, keyPEM); err != nil {
		return tls.Certificate{}, fmt.Errorf("save self-signed private key: %w", err)
	}
	if err := writeAtomicCertFile(certDir, certName, certPEM); err != nil {
		return tls.Certificate{}, fmt.Errorf("save self-signed certificate: %w", err)
	}

	return cert, nil
}

// selfSignedMLDSACert loads or creates a hostname-bound fallback for clients
// configured to trust this installation's ML-DSA certificate.
func selfSignedMLDSACert(certDir, host string) (tls.Certificate, error) {
	const name = "self-signed-mldsa65.pem"

	bundle, err := os.ReadFile(filepath.Join(certDir, name))
	if err == nil {
		cert, err := tls.X509KeyPair(bundle, bundle)
		if err != nil {
			return tls.Certificate{}, err
		}
		if cert.Leaf == nil {
			cert.Leaf, err = x509.ParseCertificate(cert.Certificate[0])
			if err != nil {
				return tls.Certificate{}, err
			}
		}
		key, ok := cert.PrivateKey.(*mldsa.PrivateKey)
		if !ok || key.PublicKey().Parameters() != mldsa.MLDSA65() ||
			!acmeCertUsable(&cert) || cert.Leaf.VerifyHostname(host) != nil ||
			cert.Leaf.SignatureAlgorithm != x509.MLDSA65 ||
			cert.Leaf.CheckSignature(cert.Leaf.SignatureAlgorithm, cert.Leaf.RawTBSCertificate, cert.Leaf.Signature) != nil {
			return tls.Certificate{}, errors.New("invalid cached ML-DSA-65 fallback certificate")
		}
		return cert, nil
	}
	if !errors.Is(err, os.ErrNotExist) {
		return tls.Certificate{}, err
	}

	key, err := mldsa.GenerateKey(mldsa.MLDSA65())
	if err != nil {
		return tls.Certificate{}, err
	}
	now := time.Now()
	tmpl := &x509.Certificate{
		Subject:     pkix.Name{CommonName: host},
		DNSNames:    []string{host},
		NotBefore:   now.Add(-time.Minute),
		NotAfter:    now.AddDate(10, 0, 0),
		KeyUsage:    x509.KeyUsageDigitalSignature,
		ExtKeyUsage: []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
	}
	certDER, err := x509.CreateCertificate(rand.Reader, tmpl, tmpl, key.PublicKey(), key)
	if err != nil {
		return tls.Certificate{}, err
	}
	keyDER, err := x509.MarshalPKCS8PrivateKey(key)
	if err != nil {
		return tls.Certificate{}, err
	}

	certPEM := pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: certDER})
	keyPEM := pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: keyDER})
	cert, err := tls.X509KeyPair(certPEM, keyPEM)
	if err != nil {
		return tls.Certificate{}, err
	}
	if err := writeCertFile(certDir, name, append(certPEM, keyPEM...), true); err != nil {
		return tls.Certificate{}, fmt.Errorf("save ML-DSA-65 fallback certificate: %w", err)
	}
	return cert, nil
}

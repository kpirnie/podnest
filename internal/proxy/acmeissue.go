// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"context"
	"crypto"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/rsa"
	"crypto/tls"
	"crypto/x509"
	"errors"
	"fmt"
	"time"

	"golang.org/x/crypto/acme"
)

var errStaleACMEKey = errors.New("ACME certificate uses a legacy key")

func (m *acmeManager) issueCertificate(ctx context.Context, key acmeCertKey) (*tls.Certificate, error) {
	if err := m.hostPolicy(ctx, key.domain); err != nil {
		return nil, err
	}

	var privateKey crypto.Signer
	var err error
	if key.rsa {
		privateKey, err = rsa.GenerateKey(rand.Reader, 4096)
	} else {
		privateKey, err = ecdsa.GenerateKey(elliptic.P384(), rand.Reader)
	}
	if err != nil {
		return nil, fmt.Errorf("generate ACME certificate key: %w", err)
	}
	csr, err := x509.CreateCertificateRequest(rand.Reader, &x509.CertificateRequest{
		DNSNames: []string{key.domain},
	}, privateKey)
	if err != nil {
		return nil, fmt.Errorf("create ACME certificate request: %w", err)
	}

	release, err := m.lockACMEOrder(ctx, key.domain)
	if err != nil {
		return nil, err
	}
	defer release()

	if err := m.hostPolicy(ctx, key.domain); err != nil {
		return nil, err
	}
	client, err := m.acmeClient(ctx)
	if err != nil {
		return nil, err
	}
	chain, retryHTTP, err := m.completeACMEOrder(ctx, client, key.domain, csr, true)
	if retryHTTP && ctx.Err() == nil {
		if err := m.hostPolicy(ctx, key.domain); err != nil {
			return nil, err
		}
		httpChain, _, httpErr := m.completeACMEOrder(ctx, client, key.domain, csr, false)
		if httpErr != nil {
			return nil, errors.Join(err, httpErr)
		}
		chain, err = httpChain, nil
	}
	if err != nil {
		return nil, err
	}

	cert := &tls.Certificate{Certificate: chain, PrivateKey: privateKey}
	if err := validateACMECertificate(cert, key); err != nil {
		return nil, err
	}
	return cert, nil
}

// lockACMEOrder prevents concurrent orders for the same domain from replacing
// each other's TLS-ALPN challenge certificate or deactivating a shared authorization.
func (m *acmeManager) lockACMEOrder(ctx context.Context, domain string) (func(), error) {
	for {
		if err := ctx.Err(); err != nil {
			return nil, err
		}
		m.mu.Lock()
		done := m.ordering[domain]
		if done == nil {
			done = make(chan struct{})
			m.ordering[domain] = done
			m.mu.Unlock()
			return func() {
				m.mu.Lock()
				delete(m.ordering, domain)
				close(done)
				m.mu.Unlock()
			}, nil
		}
		m.mu.Unlock()

		select {
		case <-done:
		case <-ctx.Done():
			return nil, ctx.Err()
		}
	}
}

func (m *acmeManager) completeACMEOrder(ctx context.Context, client *acme.Client, domain string, csr []byte, preferALPN bool) (_ [][]byte, retryHTTP bool, err error) {
	order, err := client.AuthorizeOrder(ctx, acme.DomainIDs(domain))
	if err != nil {
		return nil, false, fmt.Errorf("create ACME order: %w", err)
	}
	defer func() {
		if err != nil {
			deactivateACMEAuthorizations(ctx, client, order.AuthzURLs)
		}
	}()

	for _, url := range order.AuthzURLs {
		auth, err := client.GetAuthorization(ctx, url)
		if err != nil {
			return nil, false, fmt.Errorf("read ACME authorization: %w", err)
		}
		if auth.Status == acme.StatusValid {
			continue
		}
		if auth.Status != acme.StatusPending {
			return nil, false, fmt.Errorf("unexpected ACME authorization status %q", auth.Status)
		}

		var alpn, http *acme.Challenge
		m.httpMu.RLock()
		httpEnabled := m.httpEnabled
		m.httpMu.RUnlock()
		for _, challenge := range auth.Challenges {
			switch challenge.Type {
			case "tls-alpn-01":
				alpn = challenge
			case "http-01":
				if httpEnabled {
					http = challenge
				}
			}
		}
		challenge := http
		if preferALPN && alpn != nil {
			challenge = alpn
		}
		if challenge == nil {
			return nil, false, errors.New("no supported ACME challenge offered")
		}
		if err := m.answerACMEChallenge(ctx, client, domain, url, challenge); err != nil {
			return nil, challenge == alpn && http != nil, fmt.Errorf("validate ACME %s challenge: %w", challenge.Type, err)
		}
	}

	ready, err := client.WaitOrder(ctx, order.URI)
	if err != nil {
		return nil, false, fmt.Errorf("wait for ACME order: %w", err)
	}
	chain, _, err := client.CreateOrderCert(ctx, ready.FinalizeURL, csr, true)
	if err != nil {
		return nil, false, fmt.Errorf("finalize ACME order: %w", err)
	}
	return chain, false, nil
}

func (m *acmeManager) answerACMEChallenge(ctx context.Context, client *acme.Client, domain, authorizationURL string, challenge *acme.Challenge) error {
	if challenge.Type == "tls-alpn-01" {
		key, err := ecdsa.GenerateKey(elliptic.P384(), rand.Reader)
		if err != nil {
			return err
		}
		cert, err := client.TLSALPN01ChallengeCert(challenge.Token, domain, acme.WithKey(key))
		if err != nil {
			return err
		}
		m.alpnMu.Lock()
		m.alpnTokens[domain] = &cert
		m.alpnMu.Unlock()
		defer func() {
			m.alpnMu.Lock()
			delete(m.alpnTokens, domain)
			m.alpnMu.Unlock()
		}()
	} else {
		response, err := client.HTTP01ChallengeResponse(challenge.Token)
		if err != nil {
			return err
		}
		token := acmeHTTPToken{domain: domain, path: client.HTTP01ChallengePath(challenge.Token)}
		m.httpMu.Lock()
		m.httpTokens[token] = response
		m.httpMu.Unlock()
		defer func() {
			m.httpMu.Lock()
			delete(m.httpTokens, token)
			m.httpMu.Unlock()
		}()
	}

	if challenge.Status == acme.StatusPending {
		if _, err := client.Accept(ctx, challenge); err != nil {
			return err
		}
	}
	_, err := client.WaitAuthorization(ctx, authorizationURL)
	return err
}

func deactivateACMEAuthorizations(ctx context.Context, client *acme.Client, urls []string) {
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 10*time.Second)
	defer cancel()

	for _, url := range urls {
		auth, err := client.GetAuthorization(ctx, url)
		if err == nil && auth.Status == acme.StatusPending {
			_ = client.RevokeAuthorization(ctx, url)
		}
	}
}

func validateACMECertificate(cert *tls.Certificate, key acmeCertKey) error {
	if len(cert.Certificate) == 0 {
		return errors.New("empty ACME certificate chain")
	}
	leaf, err := x509.ParseCertificate(cert.Certificate[0])
	if err != nil {
		return fmt.Errorf("parse ACME leaf certificate: %w", err)
	}
	for _, der := range cert.Certificate[1:] {
		if _, err := x509.ParseCertificate(der); err != nil {
			return fmt.Errorf("parse ACME intermediate certificate: %w", err)
		}
	}
	if err := leaf.VerifyHostname(key.domain); err != nil {
		return fmt.Errorf("verify ACME certificate hostname: %w", err)
	}
	now := time.Now()
	if now.Before(leaf.NotBefore) || now.After(leaf.NotAfter) {
		return errors.New("ACME certificate is outside its validity period")
	}

	switch privateKey := cert.PrivateKey.(type) {
	case *rsa.PrivateKey:
		if !key.rsa || !privateKey.PublicKey.Equal(leaf.PublicKey) {
			return errors.New("ACME certificate does not match the expected RSA 4096 key")
		}
		switch privateKey.N.BitLen() {
		case 2048:
			cert.Leaf = leaf
			return errStaleACMEKey
		case 4096:
		default:
			return errors.New("ACME certificate does not use an RSA 4096 key")
		}
	case *ecdsa.PrivateKey:
		if key.rsa || !privateKey.PublicKey.Equal(leaf.PublicKey) {
			return errors.New("ACME certificate does not match the expected ECDSA P-384 key")
		}
		switch privateKey.Curve {
		case elliptic.P256():
			cert.Leaf = leaf
			return errStaleACMEKey
		case elliptic.P384():
		default:
			return errors.New("ACME certificate does not use an ECDSA P-384 key")
		}
	default:
		return errors.New("unsupported ACME certificate private key")
	}

	cert.Leaf = leaf
	return nil
}

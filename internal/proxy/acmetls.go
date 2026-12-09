// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"net"
	"slices"
	"strings"
	"time"

	"golang.org/x/crypto/acme"
	"golang.org/x/net/idna"
)

// GetCertificate returns the preferred compatible certificate for the client's SNI.
func (m *acmeManager) GetCertificate(hello *tls.ClientHelloInfo) (*tls.Certificate, error) {
	domain, err := normalizeACMEDomain(hello.ServerName)
	if err != nil {
		return nil, err
	}
	if len(hello.SupportedProtos) == 1 && hello.SupportedProtos[0] == acme.ALPNProto {
		m.alpnMu.RLock()
		cert := m.alpnTokens[domain]
		m.alpnMu.RUnlock()
		if cert == nil {
			return nil, fmt.Errorf("no TLS-ALPN challenge certificate for %q", domain)
		}
		return cert, nil
	}

	ctx, cancel := context.WithTimeout(hello.Context(), acmeIssueTimeout)
	defer cancel()
	if err := m.hostPolicy(ctx, domain); err != nil {
		return nil, err
	}

	normalizedHello := *hello
	normalizedHello.ServerName = domain
	ecdsaKey := acmeCertKey{domain: domain}
	rsaKey := acmeCertKey{domain: domain, rsa: true}
	ecdsa, cacheErr := m.cachedCertificate(ecdsaKey)
	if acmeCertUsable(ecdsa.cert) && !ecdsa.stale {
		if normalizedHello.SupportsCertificate(ecdsa.cert) == nil {
			return ecdsa.cert, nil
		}
	} else if supportsACMEP384(&normalizedHello) {
		return m.selectCertificate(ctx, &normalizedHello, ecdsaKey, ecdsa, cacheErr)
	}
	rsa, cacheErr := m.cachedCertificate(rsaKey)
	return m.selectCertificate(ctx, &normalizedHello, rsaKey, rsa, cacheErr)
}

func (m *acmeManager) selectCertificate(ctx context.Context, hello *tls.ClientHelloInfo, key acmeCertKey, cached acmeCachedCertificate, cacheErr error) (*tls.Certificate, error) {
	if acmeCertUsable(cached.cert) && hello.SupportsCertificate(cached.cert) == nil {
		return cached.cert, nil
	}

	err := cacheErr
	if !acmeCertUsable(cached.cert) || cached.stale {
		var issued *tls.Certificate
		issued, err = m.refreshCertificate(ctx, key, cached.cert)
		if err == nil && acmeCertUsable(issued) && hello.SupportsCertificate(issued) == nil {
			return issued, nil
		}
		err = errors.Join(cacheErr, err)
	}
	alternate := acmeCertKey{domain: key.domain, rsa: !key.rsa}
	other, otherErr := m.cachedCertificate(alternate)
	if acmeCertUsable(other.cert) && hello.SupportsCertificate(other.cert) == nil {
		return other.cert, nil
	}
	return nil, errors.Join(fmt.Errorf("no compatible ACME certificate for %q", key.domain), err, otherErr)
}

func (m *acmeManager) cachedCertificate(key acmeCertKey) (acmeCachedCertificate, error) {
	m.mu.Lock()
	cached, found := m.certificates[key]
	m.mu.Unlock()
	if found {
		return cached, nil
	}

	cert, stale, err := m.loadCachedCertificate(key)

	m.mu.Lock()
	defer m.mu.Unlock()
	if cached, found := m.certificates[key]; found {
		return cached, nil
	}
	if cert == nil {
		return acmeCachedCertificate{}, err
	}
	cached = acmeCachedCertificate{cert: cert, stale: stale}
	m.certificates[key] = cached
	if stale {
		m.setRenewalTimerLocked(key, cert, 0, time.Minute)
	} else {
		m.scheduleRenewalLocked(key, cert)
	}
	return cached, nil
}

func acmeCertUsable(cert *tls.Certificate) bool {
	if cert == nil || cert.Leaf == nil {
		return false
	}
	now := time.Now()
	return !now.Before(cert.Leaf.NotBefore) && now.Before(cert.Leaf.NotAfter)
}

func supportsACMEP384(hello *tls.ClientHelloInfo) bool {
	if !slices.Contains(hello.SignatureSchemes, tls.ECDSAWithP384AndSHA384) {
		return false
	}
	if len(hello.SupportedCurves) > 0 && !slices.Contains(hello.SupportedCurves, tls.CurveP384) {
		return false
	}
	if slices.Contains(hello.SupportedVersions, tls.VersionTLS13) {
		return true
	}
	for _, suite := range hello.CipherSuites {
		switch suite {
		case tls.TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA,
			tls.TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA,
			tls.TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA256,
			tls.TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256,
			tls.TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384,
			tls.TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256:
			return true
		}
	}
	return false
}

func normalizeACMEDomain(name string) (string, error) {
	domain, err := idna.Lookup.ToASCII(name)
	if err != nil {
		return "", errors.New("invalid ACME domain name")
	}
	domain = strings.TrimSuffix(strings.ToLower(domain), ".")
	if !strings.Contains(domain, ".") || strings.Contains(domain, "..") ||
		strings.HasPrefix(domain, ".") || strings.HasSuffix(domain, ".") ||
		len(domain) > 253 || net.ParseIP(domain) != nil {
		return "", errors.New("invalid ACME domain name")
	}
	return domain, nil
}

func (m *acmeManager) ensureCertificates(name string) error {
	domain, err := normalizeACMEDomain(name)
	if err != nil {
		return err
	}
	if err := m.hostPolicy(m.runCtx, domain); err != nil {
		return err
	}

	var result error
	for _, key := range []acmeCertKey{{domain: domain}, {domain: domain, rsa: true}} {
		if err := m.runCtx.Err(); err != nil {
			return errors.Join(result, err)
		}
		cached, cacheErr := m.cachedCertificate(key)
		if acmeCertUsable(cached.cert) && !cached.stale {
			continue
		}
		if _, err := m.refreshCertificate(m.runCtx, key, cached.cert); err != nil {
			result = errors.Join(result, fmt.Errorf("ensure certificate %q: %w", key.cacheName(), errors.Join(cacheErr, err)))
		}
	}
	return result
}

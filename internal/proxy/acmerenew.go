// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"context"
	"crypto/tls"
	"fmt"
	"math/rand/v2"
	"time"

	"podnest/internal/logger"
)

const acmeIssueTimeout = 5 * time.Minute

// refreshCertificate shares an order between callers waiting for the same certificate.
// observed is the certificate the caller wants to replace, or nil on a cache miss.
func (m *acmeManager) refreshCertificate(ctx context.Context, key acmeCertKey, observed *tls.Certificate) (*tls.Certificate, error) {
	m.mu.Lock()
	if err := m.runCtx.Err(); err != nil {
		m.mu.Unlock()
		return nil, err
	}
	if current := m.certificates[key].cert; current != nil && current != observed {
		m.mu.Unlock()
		return current, nil
	}
	if pending := m.issuing[key]; pending != nil {
		m.mu.Unlock()
		select {
		case <-pending.done:
			return pending.cert, pending.err
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-m.runCtx.Done():
			return nil, m.runCtx.Err()
		}
	}
	pending := &acmeIssuance{done: make(chan struct{})}
	m.issuing[key] = pending
	m.mu.Unlock()

	issueCtx, cancel := context.WithTimeout(ctx, acmeIssueTimeout)
	defer cancel()
	stop := context.AfterFunc(m.runCtx, cancel)
	defer stop()
	cert, err := m.issueCertificate(issueCtx, key)
	if err == nil {
		err = m.persistCertificate(issueCtx, key, cert)
	}

	m.mu.Lock()
	defer m.mu.Unlock()

	if err == nil {
		err = m.runCtx.Err()
	}
	if err == nil {
		m.certificates[key] = acmeCachedCertificate{cert: cert}
		m.scheduleRenewalLocked(key, cert)
		pending.cert = cert
	}
	pending.err = err
	delete(m.issuing, key)
	close(pending.done)
	return pending.cert, pending.err
}

func (m *acmeManager) persistCertificate(ctx context.Context, key acmeCertKey, cert *tls.Certificate) error {
	data, err := encodeACMECertificate(cert)
	if err != nil {
		return fmt.Errorf("encode ACME certificate: %w", err)
	}
	if err := ctx.Err(); err != nil {
		return err
	}
	if err := m.cachePut(key.cacheName(), data); err != nil {
		return fmt.Errorf("save ACME certificate: %w", err)
	}
	return nil
}

func (m *acmeManager) scheduleRenewalLocked(key acmeCertKey, cert *tls.Certificate) {
	lead := 30 * 24 * time.Hour
	lifetime := cert.Leaf.NotAfter.Sub(cert.Leaf.NotBefore)
	if lifetime <= lead {
		lead = lifetime / 3
	}
	jitter := time.Duration(rand.Int64N(int64(time.Hour)))
	renewAt := cert.Leaf.NotAfter.Add(-lead).Add(min(jitter, lead/10))
	m.setRenewalTimerLocked(key, cert, time.Until(renewAt), time.Minute)
}

func (m *acmeManager) setRenewalTimerLocked(key acmeCertKey, cert *tls.Certificate, delay, backoff time.Duration) {
	if m.runCtx.Err() != nil {
		return
	}
	if previous := m.renewals[key]; previous != nil {
		previous.Stop()
	}

	var timer *time.Timer
	timer = time.AfterFunc(delay, func() {
		m.mu.Lock()
		active := m.renewals[key] == timer && m.runCtx.Err() == nil
		m.mu.Unlock()
		if !active {
			return
		}

		if _, err := m.refreshCertificate(m.runCtx, key, cert); err != nil {
			m.mu.Lock()
			defer m.mu.Unlock()
			if m.renewals[key] == timer && m.runCtx.Err() == nil {
				logger.Debug("ACME renewal failed for '%s'; retrying", key.cacheName())
				m.setRenewalTimerLocked(key, cert, backoff, min(backoff*2, time.Hour))
			}
		}
	})
	m.renewals[key] = timer
}

func (m *acmeManager) stop() {
	m.mu.Lock()
	defer m.mu.Unlock()

	m.cancel()
	for _, timer := range m.renewals {
		timer.Stop()
	}
	clear(m.renewals)
}

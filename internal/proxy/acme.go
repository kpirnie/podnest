// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"context"
	"crypto/tls"
	"sync"
	"time"

	"golang.org/x/crypto/acme"
)

type acmeCertKey struct {
	domain string
	rsa    bool
}

func (k acmeCertKey) cacheName() string {
	if k.rsa {
		return k.domain + "+rsa"
	}
	return k.domain
}

type acmeIssuance struct {
	done chan struct{}
	cert *tls.Certificate
	err  error
}

type acmeCachedCertificate struct {
	cert  *tls.Certificate
	stale bool
}

type acmeHTTPToken struct {
	domain string
	path   string
}

type acmeManager struct {
	cacheDir   string
	hostPolicy func(context.Context, string) error
	runCtx     context.Context
	cancel     context.CancelFunc

	clientMu sync.Mutex
	client   *acme.Client

	mu           sync.Mutex
	certificates map[acmeCertKey]acmeCachedCertificate
	issuing      map[acmeCertKey]*acmeIssuance
	ordering     map[string]chan struct{}
	renewals     map[acmeCertKey]*time.Timer

	httpMu      sync.RWMutex
	httpEnabled bool
	httpTokens  map[acmeHTTPToken]string

	alpnMu     sync.RWMutex
	alpnTokens map[string]*tls.Certificate
}

func newACMEManager(cacheDir string, hostPolicy func(context.Context, string) error) *acmeManager {
	ctx, cancel := context.WithCancel(context.Background())
	return &acmeManager{
		cacheDir:     cacheDir,
		hostPolicy:   hostPolicy,
		runCtx:       ctx,
		cancel:       cancel,
		certificates: make(map[acmeCertKey]acmeCachedCertificate),
		issuing:      make(map[acmeCertKey]*acmeIssuance),
		ordering:     make(map[string]chan struct{}),
		renewals:     make(map[acmeCertKey]*time.Timer),
		httpTokens:   make(map[acmeHTTPToken]string),
		alpnTokens:   make(map[string]*tls.Certificate),
	}
}

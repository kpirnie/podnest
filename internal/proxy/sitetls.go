// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"crypto/tls"
	"maps"
	"slices"
	"strings"

	"podnest/internal/db"

	"golang.org/x/crypto/acme"
)

var hybridTLSGroups = []tls.CurveID{
	tls.X25519MLKEM768,
	tls.SecP256r1MLKEM768,
	tls.SecP384r1MLKEM1024,
}

func (p *Proxy) loadSiteTLS() error {
	p.hybridTLSMu.Lock()
	defer p.hybridTLSMu.Unlock()

	sites, err := db.HybridTLSSites(p.database)
	if err != nil {
		return err
	}
	p.hybridTLS.Store(&sites)
	return nil
}

// SetSiteHybridTLS persists a site's policy and updates the live TLS policy cache.
func (p *Proxy) SetSiteHybridTLS(siteID int64, required bool) error {
	p.hybridTLSMu.Lock()
	defer p.hybridTLSMu.Unlock()

	if err := db.SetSiteHybridTLS(p.database, siteID, required); err != nil {
		return err
	}

	sites := make(map[int64]struct{})
	if current := p.hybridTLS.Load(); current != nil {
		maps.Copy(sites, *current)
	}
	if required {
		sites[siteID] = struct{}{}
	} else {
		delete(sites, siteID)
	}
	p.hybridTLS.Store(&sites)
	return nil
}

func (p *Proxy) requiresHybridTLS(siteID int64) bool {
	if sites := p.hybridTLS.Load(); sites != nil {
		_, required := (*sites)[siteID]
		return required
	}
	return false
}

func hybridTLSConnection(state *tls.ConnectionState) bool {
	return state != nil && state.HandshakeComplete && state.Version == tls.VersionTLS13 &&
		!state.DidResume && state.NegotiatedProtocol != acme.ALPNProto &&
		slices.Contains(hybridTLSGroups, state.CurveID)
}

func (p *Proxy) configureSiteTLS(config *tls.Config) {
	strict := config.Clone()
	strict.MinVersion = tls.VersionTLS13
	strict.CurvePreferences = hybridTLSGroups
	// Early data and tickets from compatibility connections must not satisfy
	// a requirement for a fresh hybrid key exchange before serving the site.
	strict.SessionTicketsDisabled = true

	config.GetConfigForClient = func(hello *tls.ClientHelloInfo) (*tls.Config, error) {
		// The ACME-only handshake serves a validation certificate, not site data.
		if len(hello.SupportedProtos) == 1 && hello.SupportedProtos[0] == acme.ALPNProto {
			return nil, nil
		}
		host := strings.TrimSuffix(strings.ToLower(hello.ServerName), ".")
		_, _, siteID, _, ok := p.routeHost(host)
		if ok && p.requiresHybridTLS(siteID) {
			return strict, nil
		}
		return nil, nil
	}
}

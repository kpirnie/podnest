// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"io"
	"net"
	"net/http"
	"strings"
)

// HTTPHandler enables HTTP-01 validation and delegates other requests to fallback.
func (m *acmeManager) HTTPHandler(fallback http.Handler) http.Handler {
	m.httpMu.Lock()
	m.httpEnabled = true
	m.httpMu.Unlock()

	if fallback == nil {
		fallback = http.HandlerFunc(redirectACMEHTTP)
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !strings.HasPrefix(r.URL.Path, "/.well-known/acme-challenge/") {
			fallback.ServeHTTP(w, r)
			return
		}

		domain, err := normalizeACMEDomain(normalizeHost(r))
		if err != nil || m.hostPolicy(r.Context(), domain) != nil {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}

		key := acmeHTTPToken{domain: domain, path: r.URL.Path}
		m.httpMu.RLock()
		response, ok := m.httpTokens[key]
		m.httpMu.RUnlock()
		if !ok {
			http.NotFound(w, r)
			return
		}

		_, _ = io.WriteString(w, response)
	})
}

func redirectACMEHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		http.Error(w, "Use HTTPS", http.StatusBadRequest)
		return
	}
	host := r.Host
	if name, _, err := net.SplitHostPort(host); err == nil {
		host = net.JoinHostPort(name, "443")
	}
	http.Redirect(w, r, "https://"+host+r.URL.RequestURI(), http.StatusFound)
}

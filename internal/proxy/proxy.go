// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"bufio"
	"context"
	"crypto/tls"
	"database/sql"
	"fmt"
	"net"
	"net/http"
	"net/http/httputil"
	"net/netip"
	"net/url"
	"os"
	"slices"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"podnest/internal/auth"
	"podnest/internal/cache"
	"podnest/internal/db"
	"podnest/internal/logger"
	"podnest/internal/podman"

	"github.com/oschwald/maxminddb-golang"
	"github.com/quic-go/quic-go/http3"
	"golang.org/x/crypto/acme"
)

// responseCopyBufferPool reuses the standard reverse proxy copy buffer size.
type responseCopyBufferPool struct {
	pool sync.Pool
}

var proxyResponseBuffers = &responseCopyBufferPool{
	pool: sync.Pool{New: func() any { return new([32 * 1024]byte) }},
}

// Get returns a response copy buffer.
func (p *responseCopyBufferPool) Get() []byte {
	return p.pool.Get().(*[32 * 1024]byte)[:]
}

// Put returns a response copy buffer to the pool.
func (p *responseCopyBufferPool) Put(buf []byte) {
	p.pool.Put((*[32 * 1024]byte)(buf))
}

// domainEntry holds the routing target for a registered domain
type domainEntry struct {
	port     int
	siteID   int64
	siteName string
	pool     *UpstreamPool // non-nil for reverse_proxy sites; nil for container-based sites
}

// statusWriter wraps http.ResponseWriter to capture the status code and byte
// count written by the upstream handler for access log recording.
type statusWriter struct {
	http.ResponseWriter
	status int
	bytes  int
}

// write the response headers
func (sw *statusWriter) WriteHeader(code int) {
	sw.status = code
	sw.ResponseWriter.WriteHeader(code)
}

// writ the response
func (sw *statusWriter) Write(b []byte) (int, error) {
	n, err := sw.ResponseWriter.Write(b)
	sw.bytes += n
	return n, err
}

// Unwrap exposes the original writer to http.ResponseController.
func (sw *statusWriter) Unwrap() http.ResponseWriter {
	return sw.ResponseWriter
}

// Hijack delegates to the underlying ResponseWriter's Hijacker implementation,
// allowing WebSocket upgrades to succeed through the proxy's status wrapper.
func (sw *statusWriter) Hijack() (net.Conn, *bufio.ReadWriter, error) {
	h, ok := sw.ResponseWriter.(http.Hijacker)
	if !ok {
		return nil, nil, fmt.Errorf("underlying ResponseWriter does not implement http.Hijacker")
	}
	return h.Hijack()
}

// Flush delegates to the underlying ResponseWriter's Flusher implementation,
// allowing chunked/streaming responses to be flushed through the proxy's status wrapper.
func (sw *statusWriter) Flush() {
	if f, ok := sw.ResponseWriter.(http.Flusher); ok {
		f.Flush()
	}
}

// Proxy is the built-in TLS-terminating reverse proxy
type Proxy struct {
	database          *sql.DB
	podman            *podman.Client
	hostGateway       string
	adminDomain       string
	adminPort         int
	appPath           string
	adminMu           sync.RWMutex                           // guards adminDomain only
	cache             atomic.Pointer[map[string]domainEntry] // domain → entry; swapped atomically on every change
	hybridTLS         atomic.Pointer[map[int64]struct{}]
	hybridTLSMu       sync.Mutex
	secCache          atomic.Pointer[securityCache]                    // compiled rule sets; swapped atomically on rule changes
	wafEnabled        atomic.Bool                                      // true when global WAF is on
	wafEngine         atomic.Pointer[WAFEngine]                        // global compiled engine
	wafSiteEngines    atomic.Pointer[map[int64]*WAFEngine]             // siteID → compiled engine; swapped whole so no request sees a half-built set
	wafOverrides      atomic.Pointer[map[int64]db.WAFSiteOverride]     // per-site override map
	trustedProxies    atomic.Pointer[ipTable]                          // compiled trusted proxy ranges; swapped atomically on refresh
	bypassNets        atomic.Pointer[ipTable]                          // compiled bypass IP rules; swapped atomically on change
	geoDB             atomic.Pointer[maxminddb.Reader]                 // in-memory country database; swapped atomically on refresh
	asnDB             atomic.Pointer[maxminddb.Reader]                 // in-memory ASN database; swapped atomically on refresh
	dropFeed          atomic.Pointer[dropFeed]                         // Spamhaus DROP lists; swapped atomically on refresh
	abSettings        atomic.Pointer[db.AutoBanSettings]               // global auto-ban settings; swapped atomically on change
	abOverrides       atomic.Pointer[map[int64]db.AutoBanSiteOverride] // per-site auto-ban overrides; swapped atomically on change
	abMu              sync.RWMutex                                     // guards abCounters and abBans
	abCounters        map[abKey]*abCounter                             // scope+IP → hits in the current window and any 429 cooldown
	abBans            map[abKey]*abBan                                 // scope+IP → ban, kept past expiry for strike history
	abLoaded          atomic.Bool                                      // true once the persisted bans have been loaded
	rpCache           sync.Map                                         // int(port) → *httputil.ReverseProxy for container sites
	rpProxyCache      sync.Map                                         // string(url) → *httputil.ReverseProxy for RP upstream sites
	redirectCache     sync.Map                                         // int64(siteID) → []compiledRedirect; precompiled on store
	basicAuthCache    sync.Map                                         // int64(siteID) → *basicAuthEntry; nil entry means disabled
	respCache         *cache.Manager                                   // per-site response cache stores and settings
	transport         *http.Transport                                  // shared connection pool across all reverse proxies
	adminTransport    *http.Transport                                  // admin-panel pool — no ResponseHeaderTimeout for long ops (site provisioning)
	rpTransport       *http.Transport                                  // shared connection pool for reverse-proxy-type upstreams whose route disables TLS verification
	rpVerifyTransport *http.Transport                                  // verifying pool; the default for reverse-proxy-type upstreams
	guard             atomic.Pointer[upstreamGuard]                    // site-owned ports and subnets; nil until first check or after invalidation
	guardMu           sync.Mutex                                       // serialises guard rebuilds
	accessLog         *os.File                                         // structured access log for Fail2Ban consumption
	accessLogCh       chan accessLogEntry                              // async drain channel — request goroutines never block on log writes
	accessLogDone     chan struct{}                                    // closed when the drain goroutine has finished
	logCloseCh        chan closeReq                                    // detach active files or evict site handles
	wafLog            *os.File                                         // WAF-specific log for Fail2Ban and UI streaming
	siteAccessLogs    sync.Map                                         // int64(siteID) → *os.File for per-site access.log
	siteWAFLogs       sync.Map                                         // int64(siteID) → *os.File for per-site waf.log
	manager           *acmeManager
	listenersReady    atomic.Bool
	httpSrv           *http.Server
	httpsSrv          *http.Server
	http3Srv          *http3.Server
}

// Config holds the proxy dependencies
type Config struct {
	DB          *sql.DB
	Podman      *podman.Client
	CertDir     string
	HostGateway string
	AdminDomain string
	AdminPort   int
	AppPath     string
}

// New creates and configures the proxy but does not start listeners
func New(cfg Config) *Proxy {

	// shared by both reverse proxy transports; its ControlContext is wired once p exists
	rpDialer := &net.Dialer{
		Timeout:   10 * time.Second,
		KeepAlive: 30 * time.Second,
	}

	// initialize the proxy with its dependencies and default transports
	p := &Proxy{
		database:    cfg.DB,
		podman:      cfg.Podman,
		hostGateway: cfg.HostGateway,
		adminDomain: cfg.AdminDomain,
		adminPort:   cfg.AdminPort,
		appPath:     cfg.AppPath,
		respCache:   cache.NewManager(),
		transport: &http.Transport{
			// dial timeout prevents stalls on first connection to a container that is
			// slow to accept — without this the OS default applies (~130s on Linux),
			DialContext: (&net.Dialer{
				Timeout:   10 * time.Second, // max time to establish TCP connection
				KeepAlive: 30 * time.Second, // keep-alive probe interval
			}).DialContext,
			TLSHandshakeTimeout:   10 * time.Second, // max time for TLS handshake to upstream
			DisableCompression:    true,             // preserve the client's Accept-Encoding
			ResponseHeaderTimeout: 60 * time.Second, // max time waiting for first response byte
			MaxIdleConns:          500,
			MaxIdleConnsPerHost:   100,
			IdleConnTimeout:       90 * time.Second,
		},
		// shared transport for all reverse-proxy-type upstream sites — allows idle
		// connection reuse across multiple RP sites rather than each upstream having
		// an isolated pool; used only for routes the operator set to skip TLS verification
		rpTransport: &http.Transport{
			DialContext:           rpDialer.DialContext,
			TLSHandshakeTimeout:   10 * time.Second,
			DisableCompression:    true, // preserve the client's Accept-Encoding
			ResponseHeaderTimeout: 60 * time.Second,
			MaxIdleConns:          200,
			MaxIdleConnsPerHost:   20,
			IdleConnTimeout:       90 * time.Second,
			TLSClientConfig:       &tls.Config{InsecureSkipVerify: true}, //nolint:gosec — explicit per-route operator setting
		},
		// verifying twin of rpTransport; the default for every reverse-proxy-type upstream
		rpVerifyTransport: &http.Transport{
			DialContext:           rpDialer.DialContext,
			TLSHandshakeTimeout:   10 * time.Second,
			DisableCompression:    true, // preserve the client's Accept-Encoding
			ResponseHeaderTimeout: 60 * time.Second,
			MaxIdleConns:          200,
			MaxIdleConnsPerHost:   20,
			IdleConnTimeout:       90 * time.Second,
		},
		// admin-panel transport mirrors `transport` but omits ResponseHeaderTimeout:
		// the panel is our own trusted upstream and long synchronous operations
		// (site provisioning — image pulls, container starts, MariaDB readiness wait)
		// legitimately take minutes to produce the first response byte
		adminTransport: &http.Transport{
			DialContext: (&net.Dialer{
				Timeout:   10 * time.Second,
				KeepAlive: 30 * time.Second,
			}).DialContext,
			TLSHandshakeTimeout: 10 * time.Second,
			MaxIdleConns:        100,
			MaxIdleConnsPerHost: 20,
			IdleConnTimeout:     90 * time.Second,
		},
	}

	// every reverse proxy dial is checked on its resolved address so a hostname
	// cannot route a site's traffic into another owner's site
	rpDialer.ControlContext = p.upstreamDialControl

	// seed empty caches so Load() never returns nil before Warm calls run
	emptyDomain := make(map[string]domainEntry)
	p.cache.Store(&emptyDomain)

	// setup the initial empty security cache with no rules or per-site overrides
	emptySec := securityCache{perSite: make(map[int64]ruleSet)}
	p.secCache.Store(&emptySec)

	// seed an empty WAF cache with no global engine, no site engines, and no overrides
	emptyOverrides := make(map[int64]db.WAFSiteOverride)
	p.wafOverrides.Store(&emptyOverrides)

	// seed an initial empty trusted proxy list so Load() never returns nil
	emptyProxies := ipTable{}
	p.trustedProxies.Store(&emptyProxies)

	// seed an empty DROP feed so Load() never returns nil before the lists load
	emptyDrop := dropFeed{asns: make(map[uint32]struct{})}
	p.dropFeed.Store(&emptyDrop)

	// seed default auto-ban settings and empty state so lookups never see nil
	abDefaults := db.DefaultAutoBanSettings()
	p.abSettings.Store(&abDefaults)
	emptyABOverrides := make(map[int64]db.AutoBanSiteOverride)
	p.abOverrides.Store(&emptyABOverrides)
	p.abCounters = make(map[abKey]*abCounter)
	p.abBans = make(map[abKey]*abBan)

	// open or create the structured proxy access log for Fail2Ban to watch
	logDir := cfg.AppPath + "/logs"
	if err := os.MkdirAll(logDir, 0750); err != nil {
		logger.Error("proxy: failed to create logs directory: %v", err)
	} else {
		logPath := logDir + "/proxy-access.log"
		if f, err := os.OpenFile(logPath, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0640); err != nil {
			logger.Error("proxy: failed to open access log %s: %v", logPath, err)
		} else {
			p.accessLog = f
			logger.Debug("proxy: access log opened at %s", logPath)
		}
	}

	// setup the waf log
	wafPath := logDir + "/waf.log"
	if f, err := os.OpenFile(wafPath, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0640); err != nil {
		logger.Warn("proxy: could not open WAF log %s: %v", wafPath, err)
	} else {
		p.wafLog = f
	}

	// start the async access-log drain — a single writer goroutine owns every
	// log handle, which removes the per-request mutex and syscall from the
	// critical path of every request across every site
	p.accessLogCh = make(chan accessLogEntry, 4096)
	p.accessLogDone = make(chan struct{})
	p.logCloseCh = make(chan closeReq)
	go p.drainAccessLogs()

	// setup the SSL cert manager, or the self signed cert manager if necessary
	p.manager = newACMEManager(cfg.CertDir, p.hostPolicy)
	selfCert, err := selfSignedCert(cfg.CertDir)
	if err != nil {
		logger.Error("failed to generate self-signed cert: %v", err)
	}

	// Capability in the ClientHello does not establish trust in a new self-signed
	// identity. Only installations that provision it for clients opt in.
	var pqSelfCert tls.Certificate
	if host := strings.TrimSpace(os.Getenv("PN_MLDSA_SELF_SIGNED_HOST")); host != "" {
		host, err := normalizeACMEDomain(host)
		if err == nil && strings.ContainsAny(host, "*:/\\") {
			err = fmt.Errorf("expected an exact DNS hostname")
		}
		if err == nil {
			pqSelfCert, err = selfSignedMLDSACert(cfg.CertDir, host)
		}
		if err != nil {
			logger.Error("failed to configure ML-DSA-65 self-signed cert: %v", err)
		}
	}

	// SERVE IT - SSL/TLS
	p.httpsSrv = &http.Server{
		Addr:    ":443",
		Handler: p,
		// ReadHeaderTimeout caps the header-send phase — safe for streaming since
		// it only applies before headers complete; guards against slowloris attacks
		ReadHeaderTimeout: 10 * time.Second,
		// IdleTimeout caps keep-alive connection idle time between requests
		IdleTimeout: 120 * time.Second,
		// WriteTimeout intentionally omitted — streaming responses (WP-CLI, chunked
		// uploads) require unlimited write time; set per-handler if needed
		TLSConfig: &tls.Config{
			GetCertificate: func(hello *tls.ClientHelloInfo) (*tls.Certificate, error) {
				cert, err := p.manager.GetCertificate(hello)
				if err != nil && pqSelfCert.Certificate != nil &&
					slices.Contains(hello.SupportedVersions, tls.VersionTLS13) &&
					!(len(hello.SupportedProtos) == 1 && hello.SupportedProtos[0] == acme.ALPNProto) &&
					hello.ServerName != "" && hello.SupportsCertificate(&pqSelfCert) == nil {
					logger.Debug("ACME certificate unavailable for %s, using ML-DSA-65 self-signed", hello.ServerName)
					return &pqSelfCert, nil
				}
				if err != nil && selfCert.Certificate != nil {
					logger.Debug("ACME certificate unavailable for %s, using self-signed", hello.ServerName)
					return &selfCert, nil
				}
				return cert, err
			},
			MinVersion: tls.VersionTLS12,
			// acme-tls/1 must be advertised or Go rejects Let's Encrypt's
			// TLS-ALPN-01 validation handshake before the manager can answer it
			NextProtos: []string{"h2", "http/1.1", acme.ALPNProto},
			// LRU session cache reduces full TLS handshakes for returning clients;
			// 1024 entries covers ~1024 concurrent session tickets in memory
			ClientSessionCache: tls.NewLRUClientSessionCache(1024),
		},
	}

	p.configureSiteTLS(p.httpsSrv.TLSConfig)

	// SERVE IT - QUIC
	p.http3Srv = &http3.Server{
		Addr:      ":443",
		Handler:   p,
		TLSConfig: p.httpsSrv.TLSConfig,
	}

	// SERVE IT - HTTP
	p.httpSrv = &http.Server{
		Addr:              ":80",
		Handler:           p.manager.HTTPHandler(p),
		ReadHeaderTimeout: 10 * time.Second,
		IdleTimeout:       120 * time.Second,
	}

	return p
}

// Start launches HTTP, HTTPS, and HTTP/3 listeners.
func (p *Proxy) Start() error {
	if err := p.loadSiteTLS(); err != nil {
		return fmt.Errorf("load site TLS policies: %w", err)
	}

	tlsListener, err := net.Listen("tcp", p.httpsSrv.Addr)
	if err != nil {
		return err
	}
	defer tlsListener.Close()

	// bind challenge listeners before starting background issuance
	httpListener, err := net.Listen("tcp", p.httpSrv.Addr)
	if err != nil {
		logger.Error("proxy HTTP listener: %v", err)
	} else {
		go func() {
			logger.Debug("proxy HTTP listener starting on :80")
			if err := p.httpSrv.Serve(httpListener); err != nil && err != http.ErrServerClosed {
				logger.Error("proxy HTTP listener: %v", err)
			}
		}()
	}
	p.listenersReady.Store(true)
	p.warmTLSCache()

	// fire up the HTTP/3 listener on :443 (UDP) for QUIC support
	go func() {
		logger.Debug("proxy HTTP/3 listener starting on :443 (UDP)")
		if err := p.http3Srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Error("proxy HTTP/3 listener: %v", err)
		}
	}()

	// fire up the HTTPS listener on :443 for TLS traffic
	logger.Debug("proxy HTTPS listener starting on :443")
	return p.httpsSrv.ServeTLS(tlsListener, "", "")
}

// Shutdown gracefully stops both listeners and closes the access log
func (p *Proxy) Shutdown(ctx context.Context) {
	p.manager.stop()

	// shutdown the HTTP, HTTPS, and HTTP/3 servers — errors are logged but not fatal
	_ = p.httpSrv.Shutdown(ctx)
	_ = p.httpsSrv.Shutdown(ctx)
	_ = p.http3Srv.Close()

	// stop accepting log lines and wait for the drain to flush what is queued
	// before the file handles are closed underneath it
	if p.accessLogCh != nil {
		close(p.accessLogCh)
		<-p.accessLogDone
	}

	// close the access log file
	if p.accessLog != nil {
		p.accessLog.Close()
	}

	// close the WAF log file — the drain has already stopped above
	if p.wafLog != nil {
		p.wafLog.Close()
	}
}

// ServeHTTP routes requests by domain, enforcing IP and UA security rules
// before any traffic reaches a site pod. All requests are recorded in the
// structured access log regardless of outcome.
func (p *Proxy) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	start := time.Now()

	// resolve the client IP once — string form is cached to avoid redundant allocations
	clientIP, clientIPStr := p.resolveClientIP(r)

	// normalize the host for routing and admin domain checks
	host := normalizeHost(r)

	// enforce global security rules before any host matching
	if p.enforceGlobalSecurity(w, r, clientIP, clientIPStr, start) {
		return
	}

	// route the host — if not registered anywhere, return 404
	entry, port, siteID, rpPool, ok := p.routeHost(host)
	if !ok {
		// a globally auto-banned or cooling-down IP is refused before the 404
		if clientIP != nil && p.autoBanBlock(w, r, clientIP, clientIPStr, start, 0, "") {
			return
		}
		http.Error(w, "domain not registered", http.StatusNotFound)
		p.writeAccessLog(r, http.StatusNotFound, 0, start, time.Since(start), clientIPStr, 0, "")

		// nothing legitimate lands on an unregistered domain — count it toward the global auto-ban
		p.autoBanRecord(clientIP, 0, http.StatusNotFound)
		return
	}

	// resolve site name for per-site log routing — looked up once and reused
	// by writeAccessLog and WAF inspect; empty string for admin/unmatched traffic
	siteName := ""
	if siteID > 0 {
		siteName = entry.siteName
	}

	// A request can reuse a connection opened for another hostname. Check the
	// negotiated exchange against the routed site before serving any content.
	if p.requiresHybridTLS(siteID) && !hybridTLSConnection(r.TLS) {
		status := http.StatusMisdirectedRequest
		if r.TLS == nil {
			status = http.StatusForbidden
		}
		http.Error(w, "TLS 1.3 with hybrid ML-KEM key exchange is required for this site", status)
		p.writeAccessLog(r, status, 0, start, time.Since(start), clientIPStr, siteID, siteName)
		return
	}

	// check redirect rules before security enforcement — redirects are intentional
	// routing decisions, not subject to IP/UA/WAF filtering
	if siteID > 0 && p.applyRedirects(w, r, siteID, start, clientIPStr, siteName) {
		return
	}

	// enforce per-site basic auth — checked before IP/UA/WAF so 401 is returned cleanly
	if siteID > 0 && p.enforceBasicAuth(w, r, siteID, start, clientIPStr, siteName) {
		return
	}

	// Clean up any WAF prefix the upstream does not consume or close.
	wafRelease := func() {}
	defer func() { wafRelease() }()

	if p.enforceSiteSecurity(w, r, clientIP, clientIPStr, start, siteID, siteName, &wafRelease) {
		return
	}

	// wrap the writer to capture status + byte count for the access log
	sw := &statusWriter{ResponseWriter: w, status: http.StatusOK}

	// count error responses toward the site's auto-ban once the response is
	// done — panel traffic (siteID 0) is never counted
	if siteID > 0 {
		defer func() { p.autoBanRecord(clientIP, siteID, sw.status) }()
	}

	// advertise HTTP/3 support — only on routed requests, not on proxy-level error
	// responses (404 domain-not-found, 403 IP/UA/WAF blocks already returned above)
	sw.Header().Set(`Alt-Svc`, `h3=":443"; ma=86400`)

	// answer from the response cache when possible; otherwise proxy through a
	// writer that captures a cacheable response for storage
	served, cw, cacheDone := p.respCacheBegin(sw, r, siteID)
	if served {
		p.writeAccessLog(r, sw.status, sw.bytes, start, time.Since(start), clientIPStr, siteID, siteName)
		return
	}

	// Reverse proxy sites try upstreams in order until a response is accepted.
	if rpPool != nil {

		// tag the request with its site so the dialer can refuse another owner's upstream
		r = r.WithContext(context.WithValue(r.Context(), upstreamSiteKey{}, siteID))

		startIdx := rpPool.NextIndex()

		// A single upstream can use the body directly. A cascade buffers only
		// when failover might need to replay the same request.
		replayable := r.Body == nil || r.Body == http.NoBody || replayableMethod(r.Method)
		var body []byte
		if rpPool.Len() > 1 {
			replayable, body = bufferReplayBody(r)
		}

		var accept func() bool
		if replayable && rpPool.Len() > 1 {
			ctx, acceptResponse, finish := startUpstreamFailover(r.Context(), upstreamFailoverBudget)
			defer finish()
			r = r.WithContext(ctx)
			accept = acceptResponse
		}

		for i := 0; i < rpPool.Len() && r.Context().Err() == nil; i++ {
			if i > 0 {
				resetReplayBody(r, body)
			}
			target := rpPool.At(startIdx + i)
			if p.literalUpstreamAllowed(r.Context(), siteID, target) && tryUpstream(cw, r, p.getOrCreateRPProxy(target.URL, target.PassHost, p.rpTransportForTarget(target)), accept) {
				cacheDone()
				p.writeAccessLog(r, sw.status, sw.bytes, start, time.Since(start), clientIPStr, siteID, siteName)
				return
			}
			if !replayable {
				break
			}
		}

		status, message := http.StatusBadGateway, "all upstreams unavailable"
		if context.Cause(r.Context()) == errUpstreamFailoverTimeout {
			status, message = http.StatusGatewayTimeout, "upstream failover timed out"
		} else if !replayable {
			message = "upstream unavailable"
		}
		http.Error(sw, message, status)
		p.writeAccessLog(r, status, 0, start, time.Since(start), clientIPStr, siteID, siteName)
		return
	}

	// container-based sites — route to the container's port via cached reverse proxy
	p.siteProxy(cw, r, port)
	cacheDone()
	p.writeAccessLog(r, sw.status, sw.bytes, start, time.Since(start), clientIPStr, siteID, siteName)
}

// resolveClientIP extracts the real client IP from the request and caches its
// string form — net.IP.String() allocates a new string on every call, so
// converting once here avoids redundant allocations per request.
func (p *Proxy) resolveClientIP(r *http.Request) (net.IP, string) {
	ip := parseClientIP(r.RemoteAddr, r.Header.Get("X-Forwarded-For"), p.trustedProxies.Load())
	ipStr := "<unknown>"
	if ip != nil {
		ipStr = ip.String()
	}
	return ip, ipStr
}

// realClientIP returns the trusted-proxy-resolved client IP for use as X-Real-IP,
// or an empty string when it cannot be determined so the header is dropped rather
// than forwarded with a placeholder.
func (p *Proxy) realClientIP(r *http.Request) string {
	ip, ipStr := p.resolveClientIP(r)
	if ip == nil {
		return ""
	}
	return ipStr
}

// peerTrusted reports whether the immediate peer on this connection is a hop we
// control — loopback (internal forwarding by the proxy itself) or a configured
// trusted-proxy range. Only such a peer may supply X-Forwarded-* values.
func (p *Proxy) peerTrusted(r *http.Request) bool {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		host = r.RemoteAddr
	}
	ip := net.ParseIP(host)
	if ip == nil {
		return false
	}
	if ip.IsLoopback() {
		return true
	}
	addr, ok := toAddr(ip)
	if !ok {
		return false
	}
	_, hit := p.trustedProxies.Load().lookup(addr)
	return hit
}

// PeerTrusted exposes peerTrusted so the auth and pma cookie paths share one
// definition of a trusted hop.
func (p *Proxy) PeerTrusted(r *http.Request) bool {
	return p.peerTrusted(r)
}

// normalizeHost strips any port from the request host and lowercases it so
// routing matches case-insensitively against stored (lowercased) domains.
func normalizeHost(r *http.Request) string {
	host := r.Host
	if h, _, err := net.SplitHostPort(host); err == nil {
		host = h
	}
	return strings.ToLower(host)
}

// blockRequest writes the 403 and records the block in the access log with a
// distinct reason token for stats drilldown.
func (p *Proxy) blockRequest(w http.ResponseWriter, r *http.Request, clientIPStr string, start time.Time, siteID int64, siteName, reason string) {
	http.Error(w, "forbidden", http.StatusForbidden)
	p.writeAccessLog(r, http.StatusForbidden, 0, start, time.Since(start), clientIPStr, siteID, siteName, reason)
}

// enforceGlobalSecurity applies the global IP, UA, country, and ASN rules
// before any host matching — unmatched hosts and probe traffic must not slip
// past the blacklists just because no site claims the domain. Per-site rules
// still run after routing. Bypass-listed IPs skip enforcement entirely.
// Returns true when the request was blocked and handled.
func (p *Proxy) enforceGlobalSecurity(w http.ResponseWriter, r *http.Request, clientIP net.IP, clientIPStr string, start time.Time) bool {

	// bypass list — matching IPs skip all enforcement
	if clientIP != nil && isIPBypassed(clientIP, p.bypassNets.Load()) {
		return false
	}

	sec := p.secCache.Load()

	// enforce global IP rules
	if clientIP != nil {
		if ok, reason := checkIP(clientIP, sec.global, ruleSet{}, p.dropFeed.Load(), false); !ok {
			p.blockRequest(w, r, clientIPStr, start, 0, "", reason)
			return true
		}
	}

	// enforce global UA rules
	if !checkUA(r.UserAgent(), sec.global, ruleSet{}) {
		p.blockRequest(w, r, clientIPStr, start, 0, "", "ua")
		return true
	}

	// enforce global country rules — geo lookup skipped when unconfigured
	if clientIP != nil && hasCountryRules(sec.global, ruleSet{}) {
		code := p.countryCode(clientIP)
		if !checkCountry(code, sec.global, ruleSet{}) {
			p.blockRequest(w, r, clientIPStr, start, 0, "", "geo:"+code)
			return true
		}
	}

	// enforce global ASN rules — ASN lookup skipped when unconfigured
	if clientIP != nil && hasASNRules(sec.global, ruleSet{}, p.dropFeed.Load()) {
		asn := p.asnNumber(clientIP)
		if ok, reason := checkASN(asn, sec.global, ruleSet{}, p.dropFeed.Load()); !ok {
			p.blockRequest(w, r, clientIPStr, start, 0, "", fmt.Sprintf("%s:AS%d", reason, asn))
			return true
		}
	}

	return false
}

// enforceSiteSecurity applies the combined global and per-site IP, UA,
// country, and ASN rules plus the WAF to a routed request. Bypass-listed IPs
// skip all enforcement. Returns true when the request was blocked and handled.
func (p *Proxy) enforceSiteSecurity(w http.ResponseWriter, r *http.Request, clientIP net.IP, clientIPStr string, start time.Time, siteID int64, siteName string, wafRelease *func()) bool {

	// bypass list — matching IPs skip all IP, UA, and WAF enforcement
	if clientIP != nil && isIPBypassed(clientIP, p.bypassNets.Load()) {
		return false
	}

	// load the compiled security cache — single atomic load, no lock
	sec := p.secCache.Load()

	// retrieve the per-site rule set when we have a known site ID
	siteRules := ruleSet{}
	if siteID > 0 {
		if rs, ok := sec.perSite[siteID]; ok {
			siteRules = rs
		}
	}

	// enforce IP rules — whitelist match wins, otherwise blacklists decide
	if clientIP != nil {
		if ok, reason := checkIP(clientIP, sec.global, siteRules, p.dropFeed.Load(), true); !ok {
			p.blockRequest(w, r, clientIPStr, start, siteID, siteName, reason)
			return true
		}
	}

	// enforce global and per-site auto-bans — the panel (siteID 0) enforces
	// global bans in PanelSecurityMiddleware instead, without cooldowns
	if clientIP != nil && siteID > 0 && p.autoBanBlock(w, r, clientIP, clientIPStr, start, siteID, siteName) {
		return true
	}

	// enforce UA rules — blacklist always beats whitelist
	if !checkUA(r.UserAgent(), sec.global, siteRules) {
		p.blockRequest(w, r, clientIPStr, start, siteID, siteName, "ua")
		return true
	}

	// enforce country rules — geo lookup is skipped entirely when no
	// country rules are configured in either scope
	if clientIP != nil && hasCountryRules(sec.global, siteRules) {
		code := p.countryCode(clientIP)
		if !checkCountry(code, sec.global, siteRules) {
			p.blockRequest(w, r, clientIPStr, start, siteID, siteName, "geo:"+code)
			return true
		}
	}

	// enforce ASN rules — the ASN lookup is skipped entirely when no
	// ASN rules are configured in either scope and the feed carries none
	if clientIP != nil && hasASNRules(sec.global, siteRules, p.dropFeed.Load()) {
		asn := p.asnNumber(clientIP)
		if ok, reason := checkASN(asn, sec.global, siteRules, p.dropFeed.Load()); !ok {
			p.blockRequest(w, r, clientIPStr, start, siteID, siteName, fmt.Sprintf("%s:AS%d", reason, asn))
			return true
		}
	}

	// resolve the WAF engine once — used for both the debug log and enforcement
	// to avoid calling resolveWAFEngine twice on every WAF-enabled request
	var wafEngine *WAFEngine
	if siteID > 0 {
		wafEngine = p.resolveWAFEngine(siteID)
	}

	// guard the debug log behind IsDebug() so resolveWAFEngine is not called
	// purely for log formatting when debug logging is disabled
	if logger.IsDebug() {
		logger.Debug("WAF check: siteID=%d enabled=%v engine=%v", siteID, p.wafEnabled.Load(), wafEngine != nil)
	}

	// enforce WAF — admin domain traffic (siteID == 0) bypasses inspection
	if wafEngine != nil {
		inspection := &statusWriter{ResponseWriter: w, status: http.StatusOK}
		ok, release := wafEngine.Inspect(inspection, r, clientIPStr, p.enqueueWAFLog, siteID, siteName)
		*wafRelease = release
		if !ok {
			reason := "waf"
			switch inspection.status {
			case http.StatusRequestTimeout:
				reason = "waf_body_read"
			case http.StatusServiceUnavailable:
				reason = "waf_capacity"
			}
			p.writeAccessLog(r, inspection.status, inspection.bytes, start, time.Since(start), clientIPStr, siteID, siteName, reason)
			return true
		}
	}

	return false
}

// routeHost resolves a normalized host to its routing target — the admin
// domain routes to the admin port, registered domains resolve through the
// cache. ok is false when the host is not registered anywhere.
func (p *Proxy) routeHost(host string) (entry domainEntry, port int, siteID int64, rpPool *UpstreamPool, ok bool) {

	// check if the request is for the admin domain before any cache lookups
	p.adminMu.RLock()
	adminDomain := p.adminDomain
	p.adminMu.RUnlock()

	if adminDomain != "" && host == adminDomain {
		return domainEntry{}, p.adminPort, 0, nil, true
	}

	// look up the domain in the cache
	entry, found := p.lookupEntry(host)
	if !found || (entry.port == 0 && entry.pool == nil) {
		return domainEntry{}, 0, 0, nil, false
	}
	return entry, entry.port, entry.siteID, entry.pool, true
}

// hostPolicy restricts certificate issuance to registered domains only.
func (p *Proxy) hostPolicy(_ context.Context, host string) error {

	// allow the admin domain to be issued a cert even if not registered in the site cache
	p.adminMu.RLock()
	adminDomain := p.adminDomain
	p.adminMu.RUnlock()
	if adminDomain != "" && host == adminDomain {
		return nil
	}
	if _, ok := p.lookupEntry(host); !ok {
		return fmt.Errorf("host %q not registered", host)
	}

	// default return
	return nil
}

// lookupEntry returns the full domainEntry for a domain, and whether it was found.
func (p *Proxy) lookupEntry(domain string) (domainEntry, bool) {
	ptr := p.cache.Load()
	if ptr == nil {
		return domainEntry{}, false
	}
	e, ok := (*ptr)[domain]
	return e, ok
}

// siteProxy routes a request to the given host port using a cached reverse proxy instance.
func (p *Proxy) siteProxy(w http.ResponseWriter, r *http.Request, port int) {
	rp := p.getOrCreateProxy(port)
	rp.ServeHTTP(w, r)
}

// getOrCreateProxy returns a cached *httputil.ReverseProxy for port, creating
// one if needed. Uses LoadOrStore so only one instance is installed per port.
func (p *Proxy) getOrCreateProxy(port int) *httputil.ReverseProxy {
	if rp, ok := p.rpCache.Load(port); ok {
		return rp.(*httputil.ReverseProxy)
	}
	target, _ := url.Parse(fmt.Sprintf("http://%s:%d", p.hostGateway, port))

	// the admin panel is a trusted local upstream whose requests can run long
	// (synchronous site provisioning); use the transport without a response-header
	// timeout so the proxy does not abort those requests at the 60s site cap
	tr := p.transport
	if port == p.adminPort {
		tr = p.adminTransport
	}

	// fire up the proxy
	rp := &httputil.ReverseProxy{
		Transport:  tr,
		BufferPool: proxyResponseBuffers,
		Rewrite: func(req *httputil.ProxyRequest) {
			req.SetURL(target)
			req.Out.Host = req.In.Host

			// explicitly preserve the HTTP method — PUT, DELETE, PATCH, etc.
			req.Out.Method = req.In.Method

			// copy the request body for methods that carry a payload
			req.Out.Body = req.In.Body
			req.Out.ContentLength = req.In.ContentLength

			// req.Out.Header is the proxy's own sanitised clone: hop-by-hop headers,
			// anything the inbound Connection header names, and client-supplied
			// forwarding headers are already removed, and upgrade handling is done —
			// it is deliberately not rebuilt from req.In.Header

			// only a trusted peer may supply the forwarding chain; anyone else's
			// X-Forwarded-For and X-Real-Ip are attacker-controlled, so SetXForwarded
			// starts a fresh chain
			trusted := p.peerTrusted(req.In)
			var trustedProto string
			if trusted {
				if xff, ok := req.In.Header["X-Forwarded-For"]; ok {
					req.Out.Header["X-Forwarded-For"] = xff
				}
				trustedProto = req.In.Header.Get("X-Forwarded-Proto")
			} else {
				req.Out.Header.Del("X-Real-Ip")
			}
			req.SetXForwarded()

			// a trusted peer's X-Forwarded-Proto is honoured, otherwise derive it
			// from the TLS state of this connection
			if trustedProto != "" {
				req.Out.Header.Set("X-Forwarded-Proto", trustedProto)
			} else if req.In.TLS != nil {
				req.Out.Header.Set("X-Forwarded-Proto", "https")
			} else {
				req.Out.Header.Set("X-Forwarded-Proto", "http")
			}
		},
		ErrorHandler: func(w http.ResponseWriter, r *http.Request, err error) {
			logger.Error("proxy upstream error for port %d: %v", port, err)
			http.Error(w, "upstream unavailable", http.StatusBadGateway)
		},
		// rewrite Location headers on upstream redirects — without this the internal
		// container port (e.g. :8082) leaks through to the browser as thedomain:8082/path
		ModifyResponse: func(resp *http.Response) error {
			if loc := resp.Header.Get("Location"); loc != "" {
				if parsed, err := url.Parse(loc); err == nil && parsed.Port() == fmt.Sprintf("%d", port) {
					parsed.Host = parsed.Hostname() // strip the port
					resp.Header.Set("Location", parsed.String())
				}
			}
			return nil
		},
	}
	actual, _ := p.rpCache.LoadOrStore(port, rp)
	return actual.(*httputil.ReverseProxy)
}

// getOrCreateRPProxy returns the cached ReverseProxy for an upstream, building
// it on first use. The key carries the transport identity because
// rpTransportForTarget selects the verifying or non-verifying pool per target —
// a proxy built against one transport must never be reused for the other.
func (p *Proxy) getOrCreateRPProxy(target *url.URL, passHost bool, transport *http.Transport) *httputil.ReverseProxy {
	verify := transport == p.rpVerifyTransport
	key := target.String() + fmt.Sprintf("|ph=%v|v=%v", passHost, verify)
	if rp, ok := p.rpProxyCache.Load(key); ok {
		return rp.(*httputil.ReverseProxy)
	}

	// hostname upstreams must pass the dial guard on every request —
	// a shared connection could have been authorized for another site
	if _, err := netip.ParseAddrPort(upstreamTLSKey(target)); err != nil {
		transport = transport.Clone()
		transport.DisableKeepAlives = true
		transport.Protocols = new(http.Protocols)
		transport.Protocols.SetHTTP1(true)
	}

	rp := newReverseProxy(target, transport, passHost, p.realClientIP)
	actual, _ := p.rpProxyCache.LoadOrStore(key, rp)
	return actual.(*httputil.ReverseProxy)
}

// resolveWAFEngine returns the WAFEngine to use for a given site, accounting
// for per-site overrides. Returns nil when the site should bypass WAF.
func (p *Proxy) resolveWAFEngine(siteID int64) *WAFEngine {
	override := db.WAFOverrideInherit
	if overrides := p.wafOverrides.Load(); overrides != nil {
		if o, ok := (*overrides)[siteID]; ok {
			override = o.Override
		}
	}

	switch override {
	case db.WAFOverrideOff:
		return nil
	case db.WAFOverrideOn:
		// site-specific engine if compiled, otherwise fall back to global
		if m := p.wafSiteEngines.Load(); m != nil {
			if e, ok := (*m)[siteID]; ok {
				return e
			}
		}
		return p.wafEngine.Load()
	default: // WAFOverrideInherit — respect global enabled state
		if !p.wafEnabled.Load() {
			return nil
		}
		if m := p.wafSiteEngines.Load(); m != nil {
			if e, ok := (*m)[siteID]; ok {
				return e
			}
		}
		return p.wafEngine.Load()
	}
}

// isPanelStaticPath reports whether the request targets an embedded panel asset.
// These are public, carry no session-dependent output, and are requested many
// times per page load — resolving a session for each one is a DB round trip
// spent on a file that would be served identically either way.
func isPanelStaticPath(path string) bool {
	return strings.HasPrefix(path, "/static/") || path == "/favicon.ico"
}

// PanelSecurityMiddleware returns an http.Handler middleware that applies the
// global WAF engine, IP rules, and UA rules to admin panel requests.
// Requests carrying a valid session cookie bypass all security checks —
// authenticated users are trusted by definition.
func (p *Proxy) PanelSecurityMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

		// authenticated sessions bypass WAF, IP, and UA checks entirely —
		// the user has already passed login; blocking their API calls is wrong.
		// The resolved pair rides the context so the audit and auth layers
		// beneath do not repeat the same two queries.
		if !isPanelStaticPath(r.URL.Path) {
			if sessionID := auth.SessionFromRequest(r); sessionID != "" {
				if session, user, err := auth.SessionAndUser(p.database, sessionID); err == nil && session != nil && user != nil {
					next.ServeHTTP(w, r.WithContext(auth.WithSession(r.Context(), session, user)))
					return
				}
			}
		}

		// resolve client IP using the same trusted proxy logic as proxied sites
		clientIP := parseClientIP(r.RemoteAddr, r.Header.Get("X-Forwarded-For"), p.trustedProxies.Load())

		clientIPStr := "<unknown>"
		if clientIP != nil {
			clientIPStr = clientIP.String()
		}

		// the bypass list is the break-glass path for an admin whose IP has landed
		// in a global blacklist or the DROP feed — without this the panel, and so
		// the login page, stays unreachable no matter what CIDR is bypassed
		if clientIP != nil && isIPBypassed(clientIP, p.bypassNets.Load()) {
			next.ServeHTTP(w, r)
			return
		}

		sec := p.secCache.Load()

		// enforce global IP rules — no per-site rules apply to the panel
		if clientIP != nil {
			if ok, _ := checkIP(clientIP, sec.global, ruleSet{}, p.dropFeed.Load(), false); !ok {
				http.Error(w, "forbidden", http.StatusForbidden)
				return
			}
		}

		// enforce active global auto-bans
		if clientIP != nil && p.autoBanBanned(clientIP) {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}

		// enforce global UA rules
		if !checkUA(r.UserAgent(), sec.global, ruleSet{}) {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}

		// enforce global WAF — siteID 0, siteName "panel" for log attribution
		if p.wafEnabled.Load() {
			if engine := p.wafEngine.Load(); engine != nil {
				ok, release := engine.Inspect(w, r, clientIPStr, p.enqueueWAFLog, 0, "PODNEST")
				defer release()
				if !ok {
					return
				}
			}
		}

		next.ServeHTTP(w, r)
	})
}

// isIPBypassed reports whether the address matches a bypass rule.
func isIPBypassed(ip net.IP, bypass *ipTable) bool {
	addr, ok := toAddr(ip)
	if !ok {
		return false
	}
	raw, hit := bypass.lookup(addr)
	if hit && logger.IsDebug() {
		logger.Debug("isIPBypassed: %s matched bypass rule %s", ip, raw)
	}
	return hit
}

// ClientIP resolves the real client IP for a request using the proxy's
// trusted-proxy ranges — the same spoof-resistant logic applied to proxied
// site traffic. Use this anywhere the client IP must not be forgeable via
// X-Forwarded-For (e.g. login rate limiting) instead of reading the header.
func (p *Proxy) ClientIP(r *http.Request) string {
	ip := parseClientIP(r.RemoteAddr, r.Header.Get("X-Forwarded-For"), p.trustedProxies.Load())
	if ip == nil {
		return ""
	}
	return ip.String()
}

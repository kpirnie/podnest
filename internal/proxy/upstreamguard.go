// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"context"
	"errors"
	"fmt"
	"net"
	"net/netip"
	"net/url"
	"strconv"
	"syscall"
	"time"

	"podnest/internal/db"
	"podnest/internal/logger"
	"podnest/internal/models"
	"podnest/internal/podman"
)

// upstreamSiteKey carries the routing site's ID on a reverse proxy request so
// the dialer knows whose upstream it is connecting to.
type upstreamSiteKey struct{}

// ErrForeignUpstream is returned when an upstream targets another owner's
// site or a restricted network destination without authorization.
var ErrForeignUpstream = errors.New("upstream destination is not permitted")

var sharedAddressSpace = netip.MustParsePrefix("100.64.0.0/10")
var reservedLocalSpace = netip.MustParsePrefix("0.0.0.0/8")

const (
	guardMaxAge    = 30 * time.Second
	guardMissRetry = 2 * time.Second
)

type guardSubnet struct {
	prefix netip.Prefix
	owners []int64
}

// upstreamGuard maps every site-owned address and port to the principals that
// may reach it (the site's owner plus its assigned managers) so a reverse
// proxy route can be refused when it targets a site that shares none of them.
// The proxy applies security settings for the domain a request arrives on, not
// the site it is forwarded to — without this, a route pointed at another
// principal's site serves it with none of that site's protections (basic auth,
// WAF, IP rules) applied.
type upstreamGuard struct {
	gateway    netip.Addr
	siteOwners map[int64][]int64
	portOwners map[int][]int64
	subnets    []guardSubnet
	built      time.Time
}

// sharesPrincipal reports whether the two principal sets have any user in common.
func sharesPrincipal(a, b []int64) bool {
	for _, x := range a {
		for _, y := range b {
			if x == y {
				return true
			}
		}
	}
	return false
}

// check reports whether an upstream is foreign and whether the guard has
// enough ownership data to decide. Unowned internal destinations require
// explicit administrator authorization.
func (g *upstreamGuard) check(siteID int64, addr netip.AddrPort) (foreign, known bool) {
	owners, ok := g.siteOwners[siteID]
	if !ok {
		return true, false
	}

	ip := addr.Addr().Unmap().WithZone("")
	if !ip.IsValid() {
		return true, true
	}

	// site web and pma ports are only published on the host gateway
	if ip == g.gateway {
		portOwners, ok := g.portOwners[int(addr.Port())]
		if !ok {
			return true, false
		}
		return !sharesPrincipal(owners, portOwners), true
	}

	// any port inside a site network belongs to that site
	for _, s := range g.subnets {
		if s.prefix.Contains(ip) {
			return !sharesPrincipal(owners, s.owners), true
		}
	}

	// prevent unowned internal destinations from bypassing tenant isolation
	if !ip.IsGlobalUnicast() || ip.IsPrivate() ||
		sharedAddressSpace.Contains(ip) || reservedLocalSpace.Contains(ip) {
		return true, false
	}

	return false, true
}

// buildUpstreamGuard loads site ownership and manager assignments from the
// database and site network subnets from Podman.
func (p *Proxy) buildUpstreamGuard(ctx context.Context) (*upstreamGuard, error) {
	sites, err := db.GetAllSites(p.database)
	if err != nil {
		logger.Error("proxy: upstream guard failed to load sites: %v", err)
		return nil, err
	}
	managers, err := db.GetAllSiteManagers(p.database)
	if err != nil {
		logger.Error("proxy: upstream guard failed to load site managers: %v", err)
		return nil, err
	}

	g := &upstreamGuard{
		siteOwners: make(map[int64][]int64, len(sites)),
		portOwners: make(map[int][]int64, len(sites)*2),
		built:      time.Now(),
	}
	if gw, err := netip.ParseAddr(p.hostGateway); err == nil {
		g.gateway = gw.Unmap().WithZone("")
	}

	netOwners := make(map[string][]int64, len(sites))
	for _, s := range sites {

		// a site's principals are its owner plus every assigned manager
		principals := make([]int64, 0, 1+len(managers[s.ID]))
		principals = append(principals, s.UID)
		principals = append(principals, managers[s.ID]...)

		g.siteOwners[s.ID] = principals

		// reverse proxy sites reserve a database port but publish no containers
		if s.SiteType == models.SiteTypeReverseProxy {
			continue
		}

		if s.Port > 0 {
			g.portOwners[s.Port] = principals
		}
		if s.PMAPort > 0 {
			g.portOwners[s.PMAPort] = principals
		}
		netOwners[podman.NetworkName(s.Name)] = principals
	}

	if p.podman == nil {
		return nil, fmt.Errorf("upstream guard: no podman client")
	}
	nets, err := p.podman.NetworkSubnets(ctx)
	if err != nil {
		logger.Error("proxy: upstream guard failed to load network subnets: %v", err)
		return nil, err
	}
	for name, prefixes := range nets {
		owners, ok := netOwners[name]
		if !ok {
			continue
		}
		for _, pfx := range prefixes {
			g.subnets = append(g.subnets, guardSubnet{prefix: pfx, owners: owners})
		}
	}

	logger.Debug("proxy: upstream guard built — %d sites, %d ports, %d subnets", len(g.siteOwners), len(g.portOwners), len(g.subnets))
	return g, nil
}

// loadUpstreamGuard returns the current guard, rebuilding it when it has been
// invalidated or has aged out. refresh forces a rebuild once the current guard
// is older than guardMissRetry, so a miss can pick up a just-created site
// without letting a stream of misses hammer the Podman API.
func (p *Proxy) loadUpstreamGuard(ctx context.Context, refresh bool) (*upstreamGuard, error) {
	maxAge := guardMaxAge
	if refresh {
		maxAge = guardMissRetry
	}

	if g := p.guard.Load(); g != nil && time.Since(g.built) <= maxAge {
		return g, nil
	}

	p.guardMu.Lock()
	defer p.guardMu.Unlock()

	// another caller may have rebuilt it while this one waited
	if g := p.guard.Load(); g != nil && time.Since(g.built) <= maxAge {
		return g, nil
	}

	g, err := p.buildUpstreamGuard(ctx)
	if err != nil {
		return nil, err
	}
	p.guard.Store(g)
	return g, nil
}

// invalidateUpstreamGuard drops the current guard so the next check rebuilds it.
func (p *Proxy) invalidateUpstreamGuard() {
	// prevent an in-flight rebuild from restoring stale permissions
	p.guardMu.Lock()
	defer p.guardMu.Unlock()

	p.guard.Store(nil)
}

// InvalidateUpstreamGuard invalidates ownership data and cached responses.
// Call it whenever site manager assignments change.
func (p *Proxy) InvalidateUpstreamGuard() {
	p.invalidateUpstreamGuard()

	// cached responses may contain content from a previously authorized site
	p.respCache.PurgeAll()
}

// checkUpstream refuses foreign sites and restricted destinations unless
// the requesting site is exclusively administered by an administrator.
// Unknown destinations are rechecked once before failing closed.
func (p *Proxy) checkUpstream(ctx context.Context, siteID int64, addr netip.AddrPort) error {
	g, err := p.loadUpstreamGuard(ctx, false)
	if err != nil {
		return err
	}

	foreign, known := g.check(siteID, addr)
	if !known {
		if g, err = p.loadUpstreamGuard(ctx, true); err != nil {
			return err
		}
		foreign, known = g.check(siteID, addr)
	}

	// authorize unowned internal destinations against current permissions
	// rather than a potentially stale cached administrator role
	if !known {
		if _, exists := g.siteOwners[siteID]; exists {
			allowed, err := db.IsAdminExclusiveSite(ctx, p.database, siteID)
			if err != nil {
				return err
			}
			if allowed {
				foreign, known = false, true
			}
		}
	}

	// refuse foreign destinations and anything still unresolved
	if foreign || !known {
		logger.Warn("proxy: refused unauthorized upstream %s for site %d", addr, siteID)
		return fmt.Errorf("%w: %s", ErrForeignUpstream, addr)
	}

	return nil
}

// upstreamDialControl runs on every reverse proxy dial after DNS resolution, so
// a hostname that resolves — or later re-resolves — into another owner's site
// is refused before the connection opens. A dial with no site attached fails
// closed.
func (p *Proxy) upstreamDialControl(ctx context.Context, _, address string, _ syscall.RawConn) error {
	siteID, ok := ctx.Value(upstreamSiteKey{}).(int64)
	if !ok {
		return fmt.Errorf("upstream dial to %s has no site", address)
	}
	addr, err := netip.ParseAddrPort(address)
	if err != nil {
		return fmt.Errorf("upstream dial: %w", err)
	}
	return p.checkUpstream(ctx, siteID, addr)
}

// literalUpstreamAllowed checks an IP-literal upstream on every request. The
// dial check only runs on new connections, so without this a route could ride
// an idle pooled connection another owner's route opened to the same address.
func (p *Proxy) literalUpstreamAllowed(ctx context.Context, siteID int64, t UpstreamTarget) bool {
	if !t.literal.IsValid() {
		return true
	}
	return p.checkUpstream(ctx, siteID, t.literal) == nil
}

// CheckUpstreamURL resolves an upstream URL and returns an error wrapping
// ErrForeignUpstream when any resolved address lands on a site owned by
// someone other than the owner of siteID. Every address is checked because
// the dialer may connect to any of them.
func (p *Proxy) CheckUpstreamURL(ctx context.Context, siteID int64, u *url.URL) error {
	host, portStr, err := net.SplitHostPort(upstreamTLSKey(u))
	if err != nil {
		logger.Error("proxy: invalid upstream address '%s': %v", u.Host, err)
		return fmt.Errorf("upstream address: %w", err)
	}
	port, err := strconv.ParseUint(portStr, 10, 16)
	if err != nil {
		logger.Error("proxy: invalid upstream port '%s': %v", portStr, err)
		return fmt.Errorf("upstream port: %w", err)
	}

	ips, err := net.DefaultResolver.LookupNetIP(ctx, "ip", host)
	if err != nil {
		logger.Error("proxy: failed to resolve upstream host '%s': %v", host, err)
		return fmt.Errorf("resolve upstream %s: %w", host, err)
	}

	for _, ip := range ips {
		if err := p.checkUpstream(ctx, siteID, netip.AddrPortFrom(ip, uint16(port))); err != nil {
			return err
		}
	}
	return nil
}

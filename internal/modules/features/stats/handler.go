// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package stats

import (
	"bufio"
	"bytes"
	"context"
	"database/sql"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"podnest/internal/apiutil"
	"podnest/internal/auth"
	"podnest/internal/db"
	"podnest/internal/fileutil"
	"podnest/internal/logger"
	"podnest/internal/models"
	"podnest/internal/modules"
	"podnest/internal/podman"

	"github.com/gorilla/websocket"
)

// seekProbeLines caps how far a probe scans for a timestamped line
const seekProbeLines = 64

// Dashboard traffic scopes accepted by the global stats routes.
const (
	scopeAll   = "all"
	scopeSites = "sites"
	scopePanel = "panel"
)

// trafficSource identifies a per-site or panel access log. A site ID prevents
// reuse if a site is deleted and a new site takes over the same log path.
type trafficSource struct {
	path   string
	siteID int64
}

// TrafficStats is the parsed result from the proxy access log.
type TrafficStats struct {
	HitsPerHour    []HourBucket    `json:"hits_per_hour"`
	StatusCodes    StatusBreakdown `json:"status_codes"`
	TopIPs         []CountedEntry  `json:"top_ips"`
	TopUAs         []CountedEntry  `json:"top_uas"`
	TotalBandwidth int64           `json:"total_bandwidth"`
	TopSites       []CountedEntry  `json:"top_sites,omitempty"` // global only
}

// HourBucket is a single hourly hit count broken down by status category.
type HourBucket struct {
	Hour string `json:"hour"`
	S2xx int    `json:"2xx"`
	S3xx int    `json:"3xx"`
	S4xx int    `json:"4xx"`
	S5xx int    `json:"5xx"`
}

// StatusBreakdown holds response code category counts.
type StatusBreakdown struct {
	S2xx int `json:"2xx"`
	S3xx int `json:"3xx"`
	S4xx int `json:"4xx"`
	S5xx int `json:"5xx"`
}

// CountedEntry is a generic name+count pair used for IPs, UAs, and top sites.
type CountedEntry struct {
	Name  string `json:"name"`
	Count int    `json:"count"`
}

const drilldownPageSize = 100

type drilldownPage struct {
	Entries []DrilldownEntry `json:"entries"`
	HasMore bool             `json:"has_more"`
}

// DrilldownEntry is a single request record for the 4xx/5xx drilldown modal.
type DrilldownEntry struct {
	Time     string `json:"time"`
	Method   string `json:"method"`
	Host     string `json:"-"`
	SiteName string `json:"site_name,omitempty"`
	Path     string `json:"path"`
	Status   int    `json:"status"`
	ClientIP string `json:"client_ip"`
	UA       string `json:"ua"`
	Reason   string `json:"reason,omitempty"`
}

// podStatEntry is a single container's live resource snapshot.
type podStatEntry struct {
	Name       string  `json:"name"`
	CPUPercent float64 `json:"cpu_percent"`
	MemUsed    int64   `json:"mem_used"`
	MemLimit   int64   `json:"mem_limit"`
}

// podStatsResponse is the per-site WebSocket push payload.
type podStatsResponse struct {
	Containers []podStatEntry `json:"containers"`
}

// diskResponse is the disk usage payload for html/ and db/ directories.
type diskResponse struct {
	HTMLBytes int64 `json:"html_bytes"`
	DBBytes   int64 `json:"db_bytes"`
}

// podmanStatsWrapper is the envelope returned by the Podman stats REST endpoint.
type podmanStatsWrapper struct {
	Error *string            `json:"Error"`
	Stats []podmanStatsEntry `json:"Stats"`
}

// podmanStatsEntry is a single container entry within the stats wrapper.
type podmanStatsEntry struct {
	Name     string  `json:"Name"`
	CPU      float64 `json:"CPU"`
	MemUsage int64   `json:"MemUsage"`
	MemLimit int64   `json:"MemLimit"`
}

// -- handler -----------------------------------------------------------------

// Handler handles all stats routes for the stats feature module.
type Handler struct {
	DB      *sql.DB
	AppPath string
	Podman  *podman.Client
	Resolve modules.SiteResolver
}

var wsUpgrader = websocket.Upgrader{
	ReadBufferSize:  512,
	WriteBufferSize: 4096,
	CheckOrigin:     apiutil.WSSameOrigin,
}

// duMaxWall bounds how long a disk-usage walk may run. A large html tree on
// slow storage would otherwise hold the request goroutine indefinitely.
const duMaxWall = 15 * time.Second

// -- per-site routes ---------------------------------------------------------

// apiSiteTraffic returns cached traffic stats for a single site.
func (h *Handler) apiSiteTraffic(w http.ResponseWriter, r *http.Request) {
	site, ok := h.Resolve(w, r)
	if !ok {
		return
	}

	// RP sites write to a per-site log with no domain filtering needed;
	// non-RP sites still require at least one domain to be registered
	if site.SiteType != models.SiteTypeReverseProxy {
		domains, err := h.siteDomainsFor(site)
		if err != nil || len(domains) == 0 {
			apiutil.ErrorMsg(w, http.StatusNotFound, "no domains found for site")
			return
		}
	}

	// per-site log is already filtered — no domain matching needed
	source := h.siteTrafficSource(site)
	stats, err := loadTrafficStats(r.Context(), "", []trafficSource{source}, false)
	if err != nil {
		logger.Error("stats: traffic parse for site %d: %v", site.ID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	apiutil.JSON(w, http.StatusOK, stats)
}

// apiSiteDrilldown returns individual request records for a given hour and
// status class (4xx or 5xx). Used by the stats tab drilldown modal.
func (h *Handler) apiSiteDrilldown(w http.ResponseWriter, r *http.Request) {
	site, ok := h.Resolve(w, r)
	if !ok {
		return
	}

	hour := r.URL.Query().Get("hour")
	statusClass := r.URL.Query().Get("status")

	// validate status class — only 4xx and 5xx are supported
	if statusClass != "4xx" && statusClass != "5xx" {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "status must be 4xx or 5xx")
		return
	}
	if hour == "" {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "hour param required")
		return
	}

	logPath := fmt.Sprintf("%s/sites/%s/logs/access.log", h.AppPath, site.Name)
	offset, paginated, ok := drilldownOffset(w, r)
	if !ok {
		return
	}
	entries, hasMore, err := parseDrilldown(r.Context(), []trafficSource{{path: logPath}}, hour, statusClass, offset)
	if err != nil {
		logger.Error("stats: drilldown parse for site %d: %v", site.ID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	writeDrilldownPage(w, entries, hasMore, paginated)
}

// apiSitePodStats upgrades to WebSocket and relays the site's shared pod stats
// stream, which Podman pushes every 2s while at least one viewer is connected.
func (h *Handler) apiSitePodStats(w http.ResponseWriter, r *http.Request) {
	site, ok := h.Resolve(w, r)
	if !ok {
		return
	}

	conn, err := wsUpgrader.Upgrade(w, r, nil)
	if err != nil {
		logger.Error("stats: ws upgrade for site %d: %v", site.ID, err)
		return
	}
	defer conn.Close()

	access, stop := auth.WatchSiteStream(h.DB, r, site, conn.Close)
	defer stop()
	if access.Err() != nil {
		return
	}

	// roles included in pod stats (app container excluded per spec)
	roles := statsRoles(site.SiteType)
	names := make([]string, len(roles))
	for i, role := range roles {
		names[i] = modules.ContainerName(site.Name, role)
	}

	// the pong handler only runs inside a read, and a hijacked connection's
	// request context is not cancelled when the client goes away — this loop
	// does both, closing done on disconnect or a missed pong deadline
	conn.SetPongHandler(func(string) error {
		return conn.SetReadDeadline(time.Now().Add(60 * time.Second))
	})
	_ = conn.SetReadDeadline(time.Now().Add(60 * time.Second))
	done := make(chan struct{})
	go func() {
		defer close(done)
		for {
			if _, _, err := conn.NextReader(); err != nil {
				return
			}
		}
	}()

	pingTicker := time.NewTicker(30 * time.Second)
	defer pingTicker.Stop()

	feed, unsubscribe := podHub.subscribe(h.Podman, site.Name, names)
	defer unsubscribe()

	logger.Debug("stats: ws pod stream opened for site %d", site.ID)

	for {
		select {
		case <-access.Done():
			return
		case <-done:
			logger.Debug("stats: ws pod stream closed for site %d", site.ID)
			return
		case <-pingTicker.C:
			if err := conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		case payload, ok := <-feed:
			if !ok {
				logger.Debug("stats: closing pod stream for site %d — stats unavailable", site.ID)
				return
			}
			if err := conn.WriteMessage(websocket.TextMessage, payload); err != nil {
				logger.Debug("stats: ws write failed for site %d: %v", site.ID, err)
				return
			}
		}
	}
}

// apiSiteDisk returns disk usage for a site's html/ and db/ directories.
func (h *Handler) apiSiteDisk(w http.ResponseWriter, r *http.Request) {
	site, ok := h.Resolve(w, r)
	if !ok {
		return
	}

	base := fmt.Sprintf("%s/sites/%s", h.AppPath, site.Name)
	resp := diskResponse{
		HTMLBytes: duBytes(r.Context(), base+"/html"),
		DBBytes:   duBytes(r.Context(), base+"/db"),
	}
	apiutil.JSON(w, http.StatusOK, resp)
}

// -- global routes -----------------------------------------------------------

// apiGlobalTraffic returns cached traffic stats for the dashboard. Admins may
// pick any scope (all, sites, panel); every other role is pinned to their own
// sites' logs.
func (h *Handler) apiGlobalTraffic(w http.ResponseWriter, r *http.Request) {
	user := auth.UserFromContext(r.Context())
	if user == nil {
		apiutil.ErrorMsg(w, http.StatusUnauthorized, "unauthorized")
		return
	}

	scope, ok := dashboardScope(r, user)
	if !ok {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "scope must be all, sites, or panel")
		return
	}

	// the panel scope reads only the global log, so the site list is skipped
	var sites []*models.Site
	if scope != scopePanel {
		var err error
		sites, err = h.userSites(user)
		if err != nil {
			logger.Error("stats: global traffic — load sites: %v", err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
	}

	cacheKey := h.AppPath + "|global:" + scope
	// Bind cached results to the current set of authorized logs, including
	// site identity so a deleted and recreated site has a separate result.
	siteKeys := make([]string, 0, len(sites))
	for _, site := range sites {
		siteKeys = append(siteKeys, fmt.Sprintf("%d:%q", site.ID, site.Name))
	}
	sort.Strings(siteKeys)
	cacheKey += "|" + strings.Join(siteKeys, "|")
	if user.Role != models.RoleAdmin {
		cacheKey = fmt.Sprintf("user:%d:%s", user.ID, cacheKey)
	}

	stats, err := loadTrafficStats(r.Context(), cacheKey, h.scopeLogSources(scope, sites), true)
	if err != nil {
		logger.Error("stats: global traffic parse: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	apiutil.JSON(w, http.StatusOK, stats)
}

// apiGlobalDrilldown returns individual request records for a given hour and
// status class across the requested dashboard scope for admins, or across the
// requesting user's own sites otherwise. Used by the dashboard drilldown modal.
func (h *Handler) apiGlobalDrilldown(w http.ResponseWriter, r *http.Request) {
	user := auth.UserFromContext(r.Context())
	if user == nil {
		apiutil.ErrorMsg(w, http.StatusUnauthorized, "unauthorized")
		return
	}

	hour := r.URL.Query().Get("hour")
	statusClass := r.URL.Query().Get("status")

	// validate status class — only 4xx and 5xx are supported
	if statusClass != "4xx" && statusClass != "5xx" {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "status must be 4xx or 5xx")
		return
	}
	if hour == "" {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "hour param required")
		return
	}

	scope, ok := dashboardScope(r, user)
	if !ok {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "scope must be all, sites, or panel")
		return
	}

	// the site list is loaded for every scope — it drives both the log sources
	// and the host-to-site-name translation, including panel-log hosts
	sites, err := h.userSites(user)
	if err != nil {
		logger.Error("stats: global drilldown — load sites: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// map every registered domain to its site name so log hosts can be
	// translated to site names in the response
	siteNames := make(map[string]string)
	for _, s := range sites {
		ds, err := h.siteDomainsFor(s)
		if err != nil {
			logger.Error("stats: global drilldown — siteDomainsFor(%d): %v", s.ID, err)
			continue
		}
		for _, d := range ds {
			siteNames[d] = s.Name
		}
	}

	offset, paginated, ok := drilldownOffset(w, r)
	if !ok {
		return
	}
	entries, hasMore, err := parseDrilldown(r.Context(), h.scopeLogSources(scope, sites), hour, statusClass, offset)
	if err != nil {
		logger.Error("stats: global drilldown parse: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// translate each entry's host to its site name; unmatched hosts
	// (admin domain, unregistered) fall back to the raw host
	for i := range entries {
		if name, ok := siteNames[entries[i].Host]; ok {
			entries[i].SiteName = name
		} else {
			entries[i].SiteName = entries[i].Host
		}
	}

	writeDrilldownPage(w, entries, hasMore, paginated)
}

// -- helpers -----------------------------------------------------------------

// dashboardScope reads and validates the scope query param, defaulting to
// scopeAll. Non-admins are always pinned to scopeSites — the panel log carries
// admin-domain and unmatched-host traffic they do not own.
func dashboardScope(r *http.Request, user *models.User) (string, bool) {
	if user.Role != models.RoleAdmin {
		return scopeSites, true
	}
	switch s := r.URL.Query().Get("scope"); s {
	case "":
		return scopeAll, true
	case scopeAll, scopeSites, scopePanel:
		return s, true
	}
	return "", false
}

// userSites returns every site for admins, or only the user's own sites otherwise.
func (h *Handler) userSites(user *models.User) ([]*models.Site, error) {
	if user.Role == models.RoleAdmin {
		return db.GetAllSites(h.DB)
	}
	return db.GetSitesByUser(h.DB, user.ID)
}

// scopeLogSources builds the access log list behind a dashboard scope. Site
// traffic lives in each site's own access.log; the global proxy-access.log
// only holds panel and unmatched-host traffic.
func (h *Handler) scopeLogSources(scope string, sites []*models.Site) []trafficSource {
	var sources []trafficSource
	if scope == scopeAll || scope == scopePanel {
		sources = append(sources, trafficSource{path: h.AppPath + "/logs/proxy-access.log"})
	}
	if scope == scopeAll || scope == scopeSites {
		for _, s := range sites {
			sources = append(sources, h.siteTrafficSource(s))
		}
	}
	return sources
}

func (h *Handler) siteTrafficSource(site *models.Site) trafficSource {
	return trafficSource{
		path:   fmt.Sprintf("%s/sites/%s/logs/access.log", h.AppPath, site.Name),
		siteID: site.ID,
	}
}

// trafficLogFiles includes detached access logs that can contain matching
// records, ordered from the oldest detached file to the active file.
func trafficLogFiles(source trafficSource, cutoff time.Time) []trafficSource {
	dir, base := filepath.Split(source.path)
	entries, err := os.ReadDir(dir)
	if err != nil && !os.IsNotExist(err) {
		logger.Warn("stats: list rotated logs: %v", err)
	}
	var files []trafficSource
	for _, entry := range entries {
		stamp, ok := strings.CutPrefix(entry.Name(), base+".")
		if !ok || !entry.Type().IsRegular() {
			continue
		}
		stamp, ok = strings.CutSuffix(stamp, ".pending")
		if !ok {
			continue
		}
		rotated, err := time.Parse(fileutil.LogRotationTimestamp, stamp)
		if err == nil && !rotated.Before(cutoff) {
			files = append(files, trafficSource{path: filepath.Join(dir, entry.Name()), siteID: source.siteID})
		}
	}
	return append(files, source)
}

// siteDomainsFor returns the registered domain strings for any site type.
func (h *Handler) siteDomainsFor(site *models.Site) ([]string, error) {
	if site.SiteType == models.SiteTypeReverseProxy {
		routes, err := db.GetRPRoutesBySite(h.DB, site.ID)
		if err != nil {
			return nil, err
		}
		out := make([]string, len(routes))
		for i, r := range routes {
			out[i] = r.Domain
		}
		return out, nil
	}

	domains, err := db.GetDomainsBySite(h.DB, site.ID)
	if err != nil {
		return nil, err
	}
	out := make([]string, len(domains))
	for i, d := range domains {
		out[i] = d.Domain
	}
	return out, nil
}

// seekToCutoff positions f at the first log line at or after cutoff. The access
// log is append-only and chronologically ordered, so a binary search over byte
// offsets skips the bulk of an old file rather than scanning it to reach the
// 24h window. Lines that carry no RFC3339 timestamp (WAF entries) are stepped
// over during probing.
func seekToCutoff(ctx context.Context, f *os.File, cutoff time.Time) error {
	fi, err := f.Stat()
	if err != nil {
		return err
	}

	r := bufio.NewReaderSize(f, bufio.MaxScanTokenSize)

	// probe reads the first timestamped line at or after off, returning its
	// timestamp and the offset the line began at
	probe := func(off int64) (time.Time, int64, bool, error) {
		if _, err := f.Seek(off, io.SeekStart); err != nil {
			return time.Time{}, 0, false, err
		}
		r.Reset(f)
		pos := off
		if off > 0 {
			// discard the partial line the offset landed inside
			skipped, err := r.ReadSlice('\n')
			if err != nil {
				if err != io.EOF {
					return time.Time{}, 0, false, err
				}
				return time.Time{}, 0, false, nil
			}
			pos += int64(len(skipped))
		}
		for range seekProbeLines {
			line, err := r.ReadSlice('\n')
			if err != nil && err != io.EOF {
				return time.Time{}, 0, false, err
			}
			if len(line) == 0 {
				return time.Time{}, 0, false, nil
			}
			start := pos
			pos += int64(len(line))
			sp := bytes.IndexByte(line, ' ')
			if sp <= 0 {
				continue
			}
			ts, perr := time.Parse(time.RFC3339, string(line[:sp]))
			if perr != nil {
				continue
			}
			return ts, start, true, nil
		}
		return time.Time{}, 0, false, nil
	}

	lo, hi := int64(0), fi.Size()
	best := int64(-1)
	for lo < hi {
		if err := ctx.Err(); err != nil {
			return err
		}
		mid := (lo + hi) / 2
		ts, start, ok, err := probe(mid)
		if err != nil {
			return err
		}
		if !ok {
			hi = mid
			continue
		}
		if ts.Before(cutoff) {
			lo = start + 1
			continue
		}
		if best < 0 || start < best {
			best = start
		}
		hi = mid
	}
	if best < 0 {
		best = 0
	}

	_, err = f.Seek(best, io.SeekStart)
	return err
}

// drilldownOffset validates a zero-based page index and bounds multiplication.
func drilldownOffset(w http.ResponseWriter, r *http.Request) (uint64, bool, bool) {
	raw := r.URL.Query().Get("page")
	if raw == "" {
		return 0, false, true
	}
	page, err := strconv.ParseUint(raw, 10, 64)
	if err != nil || page > ^uint64(0)/drilldownPageSize {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid drilldown page")
		return 0, false, false
	}
	return page * drilldownPageSize, true, true
}

func writeDrilldownPage(w http.ResponseWriter, entries []DrilldownEntry, hasMore, paginated bool) {
	if paginated {
		apiutil.JSON(w, http.StatusOK, drilldownPage{Entries: entries, HasMore: hasMore})
		return
	}
	apiutil.JSON(w, http.StatusOK, entries)
}

// parseDrilldown reads one page in source and file order. One additional match
// indicates that another page is available without counting the full result.
func parseDrilldown(ctx context.Context, sources []trafficSource, hour, statusClass string, offset uint64) ([]DrilldownEntry, bool, error) {
	// parse the hour boundary once
	hourTime, err := time.Parse(time.RFC3339, hour)
	if err != nil {
		return nil, false, fmt.Errorf("invalid hour param: %w", err)
	}
	hourEnd := hourTime.Add(time.Hour)

	results := make([]DrilldownEntry, 0, drilldownPageSize)
	hasMore := false

	// scanSource appends a single log's matches; a closure so the file handle
	// is released per source rather than held until return
	scanSource := func(src trafficSource) error {
		f, err := os.Open(src.path)
		if err != nil {
			if os.IsNotExist(err) {
				return nil
			}
			return err
		}
		defer f.Close()

		scanner := bufio.NewScanner(f)
		scanned := 0
		for scanner.Scan() {
			scanned++
			if scanned&8191 == 0 {
				if err := ctx.Err(); err != nil {
					return err
				}
			}
			line := scanner.Text()
			if line == "" {
				continue
			}

			fields := strings.Fields(line)
			// format: timestamp method host path status bytes duration clientIP "ua"
			if len(fields) < 8 {
				continue
			}

			ts, err := time.Parse(time.RFC3339, fields[0])
			if err != nil {
				continue
			}

			// filter to the requested hour window
			if ts.Before(hourTime) || !ts.Before(hourEnd) {
				continue
			}

			statusCode, err := strconv.Atoi(fields[4])
			if err != nil {
				continue
			}

			// filter to the requested status class
			match := (statusClass == "4xx" && statusCode >= 400 && statusCode < 500) ||
				(statusClass == "5xx" && statusCode >= 500)
			if !match {
				continue
			}

			// PodNest-blocked requests carry a trailing "reason=<value>" token after
			// the quoted UA — exclude them from the drilldown entirely
			last := len(fields)
			if strings.HasPrefix(fields[last-1], "reason=") && !strings.HasSuffix(fields[last-1], "\"") {
				continue
			}

			if offset > 0 {
				offset--
				continue
			}
			if len(results) == drilldownPageSize {
				hasMore = true
				return nil
			}

			ua := ""
			if last >= 9 {
				ua = strings.Trim(strings.Join(fields[8:last], " "), "\"")
			}

			results = append(results, DrilldownEntry{
				Time:     ts.UTC().Format(time.RFC3339),
				Method:   fields[1],
				Host:     fields[2],
				Path:     fields[3],
				Status:   statusCode,
				ClientIP: fields[7],
				UA:       ua,
			})
		}

		return scanner.Err()
	}

	// one unreadable site log must not fail the whole drilldown — log it and
	// move on; only a cancelled request aborts the scan
	var files []trafficSource
	for _, source := range sources {
		files = append(files, trafficLogFiles(source, hourTime)...)
	}
	for _, src := range files {
		if err := ctx.Err(); err != nil {
			return nil, false, err
		}
		if err := scanSource(src); err != nil {
			if ctx.Err() != nil {
				return nil, false, err
			}
			logger.Error("stats: drilldown parse %s: %v", src.path, err)
		}
		if hasMore {
			break
		}
	}

	return results, hasMore, nil
}

// topN ranks exact counts while keeping only the entries that can be returned.
func topN(counts map[string]int, n int) []CountedEntry {
	entries := make([]CountedEntry, 0, min(n, len(counts)))
	for name, count := range counts {
		pos := sort.Search(len(entries), func(i int) bool {
			return entries[i].Count < count || (entries[i].Count == count && entries[i].Name > name)
		})
		if pos >= n {
			continue
		}
		if len(entries) < n {
			entries = append(entries, CountedEntry{})
		}
		copy(entries[pos+1:], entries[pos:])
		entries[pos] = CountedEntry{Name: name, Count: count}
	}
	return entries
}

// duBytes runs du -sb on a path and returns the byte count, or 0 on error.
// The context is the request's, so a client disconnect kills the child process
// rather than leaving it walking the tree for a response nobody will read.
func duBytes(ctx context.Context, path string) int64 {
	ctx, cancel := context.WithTimeout(ctx, duMaxWall)
	defer cancel()

	out, err := exec.CommandContext(ctx, "du", "-sb", path).Output()
	if err != nil {
		logger.Debug("stats: du -sb %s: %v", path, err)
		return 0
	}
	parts := strings.Fields(string(out))
	if len(parts) == 0 {
		return 0
	}
	n, err := strconv.ParseInt(parts[0], 10, 64)
	if err != nil {
		return 0
	}
	return n
}

// isStaticAsset reports whether a request path should be excluded from traffic stats.
func isStaticAsset(path string) bool {
	static := []string{
		".css", ".js", ".mjs",
		".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif", ".ico", ".svg",
		".woff", ".woff2", ".ttf", ".eot", ".otf",
		".xml", ".xsl",
		".map",
	}
	lower := strings.ToLower(path)
	// strip query string before checking extension
	if i := strings.IndexByte(lower, '?'); i != -1 {
		lower = lower[:i]
	}
	for _, ext := range static {
		if strings.HasSuffix(lower, ext) {
			return true
		}
	}
	return false
}

// statsRoles returns the resource-consuming container roles to poll for a
// given site type. The app container is excluded per spec, and only roles
// that actually exist for the type are returned so stats does not 404 on
// containers that were never created (e.g. php/db/redis on a static site).
func statsRoles(siteType int) []string {
	switch siteType {
	case models.SiteTypeWordPress, models.SiteTypePHP:
		return []string{"nginx", "php", "db", "redis"}
	case models.SiteTypeNode, models.SiteTypeDotNet, models.SiteTypePython:
		return []string{"nginx", "db", "redis"}
	case models.SiteTypeStatic:
		return []string{"nginx"}
	default: // reverse proxy and anything else — no pod containers
		return nil
	}
}

// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package server

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"context"
	"database/sql"
	"encoding/csv"
	"fmt"
	"io"
	"math/rand"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"podnest/internal/auth"
	"podnest/internal/backup"
	"podnest/internal/db"
	"podnest/internal/fileutil"
	"podnest/internal/logger"
	"podnest/internal/models"
	"podnest/internal/modules"
	"podnest/internal/modules/types/wordpress"
	"podnest/internal/podman"
	"podnest/internal/proxy"
)

// podStateBackstop is how often pod states are reconciled without an event,
// covering anything missed while the event stream was reconnecting.
const podStateBackstop = 5 * time.Minute

// sessionReaper purges expired sessions and PMA tokens hourly.
func (s *Server) sessionReaper() {
	ticker := time.NewTicker(1 * time.Hour)
	defer ticker.Stop()
	for s.tick(ticker) {
		_ = auth.PurgeExpiredSessions(s.cfg.DB)
		_ = db.DeleteExpiredPMATokens(s.cfg.DB)
		_ = db.DeleteExpiredPMASessions(s.cfg.DB)
		_ = db.DeleteExpiredNodeTokens(s.cfg.DB)
		_ = db.DeleteExpiredTOTPPendings(s.cfg.DB)
	}
}

// walCheckpointer truncates the SQLite WAL every six hours. Autocheckpoints
// only run when no reader holds the WAL open, so a long-lived reader lets the
// -wal file grow without bound between these passes.
func (s *Server) walCheckpointer() {
	ticker := time.NewTicker(6 * time.Hour)
	defer ticker.Stop()
	for s.tick(ticker) {
		if _, err := s.cfg.DB.Exec("PRAGMA wal_checkpoint(TRUNCATE)"); err != nil {
			logger.Warn("wal checkpoint failed: %v", err)
		}
	}
}

// autoBanReaper sweeps lapsed auto-ban counters and bans every five minutes.
func (s *Server) autoBanReaper() {
	ticker := time.NewTicker(5 * time.Minute)
	defer ticker.Stop()
	for s.tick(ticker) {
		if s.proxy != nil {
			s.proxy.PruneAutoBans()
		}
	}
}

// crsUpdater checks for updated OWASP CRS rules nightly and recompiles the
// WAF engine if a new version is downloaded.
func (s *Server) crsUpdater() {
	run := func() {
		if err := proxy.UpdateCRS(s.cfg.AppPath); err != nil {
			logger.Warn("crs: update check failed: %v", err)
			return
		}
		if s.proxy != nil {
			if err := s.proxy.WarmCaches(false); err != nil {
				logger.Error("crs: cache refresh after update failed: %v", err)
			}
		}
	}

	run()
	ticker := time.NewTicker(24 * time.Hour)
	defer ticker.Stop()
	for s.tick(ticker) {
		run()
	}
}

// geoUpdater checks for an updated DB-IP Lite country database daily and
// reloads the proxy's in-memory copy when a new release is downloaded.
func (s *Server) geoUpdater() {
	run := func() {
		if err := proxy.UpdateGeoDB(s.cfg.AppPath); err != nil {
			logger.Warn("geoip: update check failed: %v", err)
			return
		}
		if s.proxy != nil {
			if err := s.proxy.LoadGeoDB(); err != nil {
				logger.Error("geoip: reload after update failed: %v", err)
			}
		}
		if err := proxy.UpdateASNDB(s.cfg.AppPath); err != nil {
			logger.Warn("asndb: update check failed: %v", err)
			return
		}
		if s.proxy != nil {
			if err := s.proxy.LoadASNDB(); err != nil {
				logger.Error("asndb: reload after update failed: %v", err)
			}
		}
	}

	run()
	ticker := time.NewTicker(24 * time.Hour)
	defer ticker.Stop()
	for s.tick(ticker) {
		run()
	}
}

// dropUpdater keeps the Spamhaus DROP feed current. The cached lists are
// loaded from disk first so the feed is live before any network call; a fetch
// only happens when a list is missing or older than a day. Spamhaus permits
// one fetch per list per day and firewalls abusers, so the ticker is jittered
// to keep a fleet of installs from hitting them in lockstep.
func (s *Server) dropUpdater() {
	if s.proxy == nil {
		return
	}

	if s.proxy.LoadSpamhausDrop() {
		logger.Debug("drop: cached lists are current — skipping fetch")
	} else if err := proxy.UpdateSpamhausDrop(s.cfg.AppPath); err != nil {
		logger.Warn("drop: initial update failed: %v", err)
	} else {
		s.proxy.LoadSpamhausDrop()
	}

	for {
		jitter := time.Duration(rand.Int63n(int64(2 * time.Hour)))
		if !s.sleep(24*time.Hour + jitter) {
			return
		}

		if err := proxy.UpdateSpamhausDrop(s.cfg.AppPath); err != nil {
			logger.Warn("drop: update check failed: %v", err)
			continue
		}
		s.proxy.LoadSpamhausDrop()
	}
}

// DetectHostAppPath inspects the running container's mounts to resolve the
// host-side path for the app data directory, falling back to the configured
// app path if unavailable.
func DetectHostAppPath(pc *podman.Client, appPath string) string {
	hostname, err := os.Hostname()
	if err != nil {
		logger.Error("could not get the hostname %v", err)
		return appPath
	}

	for _, name := range []string{hostname, "podnest"} {
		var inspect struct {
			Mounts []struct {
				Source      string `json:"Source"`
				Destination string `json:"Destination"`
			} `json:"Mounts"`
		}
		if err := pc.GetJSON(context.Background(),
			"/v4.0.0/libpod/containers/"+name+"/json",
			&inspect,
		); err != nil {
			logger.Error("could not get the hostname from the container %v", err)
			continue
		}
		for _, m := range inspect.Mounts {
			if m.Destination == appPath {
				return m.Source
			}
		}
	}

	logger.Debug("retrieved the app path")
	return appPath
}

// DetectHostGateway returns the address PodNest uses to reach published site ports.
func DetectHostGateway(pc *podman.Client) string {
	hostname, err := os.Hostname()
	if err != nil {
		logger.Error("detectHostGateway: could not get hostname: %v", err)
		return "127.0.0.1"
	}

	names := []string{hostname}
	if hostname != "podnest" {
		names = append(names, "podnest")
	}

	ctx := context.Background()
	missing := 0
	for _, name := range names {
		exists, err := pc.ContainerExists(ctx, name)
		if err != nil {
			logger.Error("detectHostGateway: failed to look up container %s: %v", name, err)
			continue
		}
		if !exists {
			missing++
			continue
		}

		var inspect struct {
			HostConfig struct {
				NetworkMode string `json:"NetworkMode"`
			} `json:"HostConfig"`
			NetworkSettings struct {
				Networks map[string]struct {
					Gateway string `json:"Gateway"`
				} `json:"Networks"`
			} `json:"NetworkSettings"`
		}

		if err := pc.GetJSON(ctx,
			"/v4.0.0/libpod/containers/"+name+"/json",
			&inspect,
		); err != nil {
			logger.Error("detectHostGateway: failed to inspect container %s: %v", name, err)
			continue
		}

		if inspect.HostConfig.NetworkMode == "host" {
			logger.Debug("detectHostGateway: container %s uses host networking, using 127.0.0.1", name)
			return "127.0.0.1"
		}

		for netName, netInfo := range inspect.NetworkSettings.Networks {
			if netInfo.Gateway != "" {
				logger.Debug("detected host gateway %s from container network %s", netInfo.Gateway, netName)
				return netInfo.Gateway
			}
		}
	}

	// The direct binary has no management container to inspect.
	if missing == len(names) && os.Getenv("container") == "" {
		_, podmanMarkerErr := os.Stat("/run/.containerenv")
		_, dockerMarkerErr := os.Stat("/.dockerenv")
		if os.IsNotExist(podmanMarkerErr) && os.IsNotExist(dockerMarkerErr) {
			logger.Debug("detectHostGateway: running directly on the host, using 127.0.0.1")
			return "127.0.0.1"
		}
	}

	logger.Error("detectHostGateway: could not detect gateway, falling back to 127.0.0.1")
	return "127.0.0.1"
}

// repairStartupPermissions corrects the site layout and database ownership once.
func (s *Server) repairStartupPermissions() {
	sites, err := db.GetAllSites(s.cfg.DB)
	if err != nil {
		logger.Error("startup permissions: failed to load sites: %v", err)
		return
	}

	for _, site := range sites {
		if s.ctx.Err() != nil {
			return
		}
		claim, fresh, err := s.backup.ClaimMutableSite(s.ctx, site.ID, backup.ClaimPermissionRepair)
		if err != nil {
			continue
		}
		err = fileutil.RepairSitePermissions(s.ctx, s.cfg.DB, s.sitesBase(), fresh, false)
		claim.Release()
		if err != nil {
			logger.Error("startup permissions: site %s: %v", fresh.Name, err)
		}
	}
}

// startupRestore queries the database for all sites that were running at last
// shutdown and attempts to restart their pods.
func (s *Server) startupRestore() {
	if !s.sleep(5 * time.Second) {
		return
	}

	sites, err := db.GetAllSites(s.cfg.DB)
	if err != nil {
		logger.Error("startupRestore: failed to load sites: %v", err)
		return
	}

	// loop over all sites and attempt to start any that were running at last shutdown
	for _, site := range sites {
		if site.SiteStatus != models.StatusRunning {
			continue
		}

		s.restoreStartupSite(site.ID)
	}
}

func (s *Server) restoreStartupSite(siteID int64) {
	claim, site, err := s.backup.ClaimMutableSite(s.ctx, siteID, backup.ClaimSiteMutation)
	if err != nil {
		return
	}
	defer claim.Release()
	if site.SiteStatus != models.StatusRunning || !modules.TypeModule(site.SiteType).HasPod() {
		return
	}

	podName := podman.PodName(site.Name)
	exists, err := s.podman.PodExists(s.ctx, podName)
	if err != nil {
		logger.Error("startupRestore: could not check pod existence for site %s: %v", site.Name, err)
		return
	}
	if !exists {
		logger.Warn("startupRestore: pod for site %s no longer exists, marking stopped", site.Name)
		_ = db.UpdateSiteStatus(s.cfg.DB, site.ID, models.StatusStopped)
		return
	}

	if err := s.podman.StartPod(s.ctx, podName); err != nil {
		logger.Error("startupRestore: failed to start pod for site %s: %v", site.Name, err)
		_ = db.UpdateSiteStatus(s.cfg.DB, site.ID, models.StatusError)
		return
	}
	logger.Debug("startupRestore: pod for site %s restored successfully", site.Name)
}

// watchPodStates keeps DB site statuses and the cached container states in
// step with Podman. A reconcile runs on start, after container and pod
// lifecycle events (bursts coalesced), and on a slow backstop ticker.
func (s *Server) watchPodStates() {
	trigger := make(chan struct{}, 1)
	notify := func() {
		select {
		case trigger <- struct{}{}:
		default:
		}
	}

	// hold the event stream open, reconnecting after a pause; each reconnect
	// triggers a reconcile since events may have been missed while it was down
	s.goTracked(func() {
		for {
			if err := s.podman.WatchEvents(s.ctx, notify); err != nil {
				logger.Warn("watchPodStates: %v", err)
			}
			if !s.sleep(5 * time.Second) {
				return
			}
			notify()
		}
	})

	if s.reconcilePods() {
		s.siteStartupReady.Store(true)
	}
	ticker := time.NewTicker(podStateBackstop)
	defer ticker.Stop()
	for {
		select {
		case <-s.ctx.Done():
			return
		case <-ticker.C:
		case <-trigger:
			// a pod start or stop emits a burst of events — let it settle
			if !s.sleep(500 * time.Millisecond) {
				return
			}
			select {
			case <-trigger:
			default:
			}
		}
		if s.reconcilePods() {
			s.siteStartupReady.Store(true)
		}
	}
}

// reconcilePods lists every pod once, caches each site pod's container
// states, and corrects DB site statuses that have drifted from the pod state.
func (s *Server) reconcilePods() bool {
	sites, err := db.GetAllSites(s.cfg.DB)
	if err != nil {
		logger.Error("reconcilePods: failed to load sites: %v", err)
		return false
	}

	pods, err := s.podman.ListPods(s.ctx)
	if err != nil {
		logger.Error("reconcilePods: failed to list pods: %v", err)
		return false
	}

	restore, err := s.backup.DRRestoreStatus(s.ctx)
	if err != nil {
		logger.Warn("reconcilePods: failed to read site recovery state: %v", err)
		return false
	}
	if restore.Active {
		return false
	}
	recoveryBlocked := make(map[int64]bool)
	for _, site := range restore.Sites {
		recoveryBlocked[site.SiteID] = site.State != "restored"
	}

	varnish, err := db.GetAllConfigsByType(s.cfg.DB, models.ConfigVarnish)
	if err != nil {
		logger.Warn("reconcilePods: failed to load varnish configuration: %v", err)
		return false
	}

	states := make(map[string][]models.ContainerHealth, len(sites))
	for _, site := range sites {
		if recoveryBlocked[site.ID] || s.backup.IsDRSiteRestoring(site.ID) || !modules.TypeModule(site.SiteType).HasPod() {
			continue
		}

		podName := podman.PodName(site.Name)
		pod, ok := pods[podName]
		if !ok {
			if site.SiteStatus == models.StatusRunning {
				s.reconcileSiteStatus(site.ID)
			}
			continue
		}

		containers := make([]models.ContainerHealth, 0, len(pod.Containers))
		infraRunning := false
		for _, c := range pod.Containers {
			containers = append(containers, models.ContainerHealth{Name: c.Names, Status: c.Status})
			if pod.InfraID != "" && c.ID == pod.InfraID {
				infraRunning = strings.EqualFold(c.Status, "running")
			}
		}
		states[podName] = containers

		if site.SiteStatus != models.StatusRunning {
			continue
		}
		status := reconciledPodStatus(pod.Status, infraRunning && modules.SiteContainersRunning(site, varnish[site.ID]["enabled"] == "true", containers))
		if status != models.StatusRunning {
			s.reconcileSiteStatus(site.ID)
		}
	}

	s.stats.setStates(states)
	return true
}

func reconciledPodStatus(podStatus string, containersRunning bool) int {
	switch podStatus {
	case "Running", "Degraded":
		if !containersRunning {
			return models.StatusError
		}
	case "Stopped", "Exited", "Created":
		return models.StatusStopped
	}
	return models.StatusRunning
}

// reconcileSiteStatus rechecks a possible status change under the site's claim.
func (s *Server) reconcileSiteStatus(siteID int64) {
	ctx, cancel := context.WithTimeout(s.ctx, 5*time.Second)
	defer cancel()
	claim, site, err := s.backup.ClaimMutableSite(ctx, siteID, backup.ClaimSiteMutation)
	if err != nil {
		return
	}
	defer claim.Release()
	if site.SiteStatus != models.StatusRunning || !modules.TypeModule(site.SiteType).HasPod() {
		return
	}

	podName := podman.PodName(site.Name)
	pod, err := s.podman.InspectPod(ctx, podName)
	if err != nil {
		exists, checkErr := s.podman.PodExists(ctx, podName)
		if checkErr == nil && !exists {
			_ = db.UpdateSiteStatus(s.cfg.DB, site.ID, models.StatusStopped)
		}
		return
	}
	varnish, err := db.GetConfigsBySiteAndType(s.cfg.DB, site.ID, models.ConfigVarnish)
	if err != nil {
		return
	}

	containers := make([]models.ContainerHealth, 0, len(pod.Containers))
	infraRunning := false
	for _, c := range pod.Containers {
		containers = append(containers, models.ContainerHealth{Name: c.Name, Status: c.State})
		if pod.InfraContainerID != "" && c.ID == pod.InfraContainerID {
			infraRunning = strings.EqualFold(c.State, "running")
		}
	}
	status := reconciledPodStatus(pod.State, infraRunning && modules.SiteContainersRunning(site, varnish["enabled"] == "true", containers))
	if status != site.SiteStatus {
		logger.Debug("reconcilePods: correcting site %d status to %s", site.ID, models.SiteStatusMap[status])
		_ = db.UpdateSiteStatus(s.cfg.DB, site.ID, status)
	}
}

// rotateLogs detaches and archives nonempty access and WAF logs at local
// midnight and deletes their archives after seven days.
func (s *Server) rotateLogs() {
	run := func() {
		// collect all log directories to rotate, pairing each site's directory
		// with the ID whose cached handles have to be released first
		type rotateTarget struct {
			dir    string
			siteID int64
		}
		targets := []rotateTarget{{dir: s.cfg.AppPath + "/logs", siteID: 0}}

		sites, err := db.GetAllSites(s.cfg.DB)
		if err != nil {
			logger.Error("rotateLogs: failed to load sites: %v", err)
		} else {
			for _, site := range sites {
				targets = append(targets, rotateTarget{
					dir:    fmt.Sprintf("%s/sites/%s/logs", s.cfg.AppPath, site.Name),
					siteID: site.ID,
				})
			}
		}

		for _, t := range targets {
			if _, err := os.Stat(t.dir); os.IsNotExist(err) {
				continue
			}
			// the global directory holds proxy-access.log and waf.log; per-site
			// directories hold access.log and waf.log
			names := []string{"access.log", "waf.log"}
			if t.siteID == 0 {
				names = []string{"proxy-access.log", "waf.log"}
			}
			rotateLogDir(t.dir, names, func(path, detached string) error {
				return s.proxy.DetachLog(t.siteID, path, detached)
			})
		}
	}
	for {
		now := time.Now()
		next := time.Date(now.Year(), now.Month(), now.Day()+1, 0, 0, 0, 0, now.Location())
		if !s.sleep(time.Until(next)) {
			return
		}
		run()
	}
}

// rotateLogDir archives detached files, including leftovers from failed runs.
func rotateLogDir(dir string, names []string, detach func(path, detached string) error) {
	const timestamp = fileutil.LogRotationTimestamp
	const pending = ".pending"
	const archive = ".tar.gz"
	now := time.Now()
	cutoff := now.AddDate(0, 0, -7)
	trafficCutoff := now.Add(-24 * time.Hour)
	for _, name := range names {
		path := filepath.Join(dir, name)
		info, err := os.Lstat(path)
		if err != nil {
			if !os.IsNotExist(err) {
				logger.Error("rotateLogs: stat %s: %v", path, err)
			}
			continue
		}
		if !info.Mode().IsRegular() || info.Size() == 0 {
			continue
		}
		detached := path + "." + time.Now().UTC().Format(timestamp) + pending
		if err := detach(path, detached); err != nil {
			logger.Error("rotateLogs: detach %s: %v", path, err)
		}
	}
	entries, err := os.ReadDir(dir)
	if err != nil {
		logger.Error("rotateLogs: readdir %s: %v", dir, err)
		return
	}
	for _, entry := range entries {
		if !entry.Type().IsRegular() {
			continue
		}
		filename := entry.Name()
		for _, name := range names {
			base := strings.TrimSuffix(name, ".log")
			if stamp, ok := strings.CutPrefix(filename, name+"."); ok && strings.HasSuffix(stamp, pending) {
				stamp = strings.TrimSuffix(stamp, pending)
				rotated, err := time.Parse(timestamp, stamp)
				if err != nil {
					break
				}
				// Keep access logs seekable while they can contribute to traffic stats.
				if name != "waf.log" && rotated.After(trafficCutoff) {
					break
				}
				path := filepath.Join(dir, filename)
				dst := filepath.Join(dir, base+"-"+stamp+archive)
				if err := compressLogFile(path, dst, name); err != nil {
					logger.Error("rotateLogs: compress %s: %v", path, err)
				} else if err := os.Remove(path); err != nil {
					logger.Error("rotateLogs: remove archived log %s: %v", path, err)
				}
				break
			}
			if stamp, ok := strings.CutPrefix(filename, base+"-"); ok && strings.HasSuffix(stamp, archive) {
				stamp = strings.TrimSuffix(stamp, archive)
				if _, err := time.Parse(timestamp, stamp); err != nil {
					if _, err := time.Parse("2006-01-02", stamp); err != nil {
						break
					}
				}
				info, err := entry.Info()
				if err == nil && info.ModTime().Before(cutoff) {
					if err := os.Remove(filepath.Join(dir, filename)); err != nil {
						logger.Error("rotateLogs: delete old archive %s: %v", filename, err)
					}
				}
				break
			}
		}
	}
}

// auditMaintenance archives yesterday's audit rows to a daily csv.tar.gz and
// prunes rows older than 30 days. Waits until just after midnight then ticks every 24h.
func (s *Server) auditMaintenance() {
	// wait until next midnight to start, then tick every 24h
	now := time.Now()
	next := time.Date(now.Year(), now.Month(), now.Day()+1, 0, 1, 0, 0, now.Location())
	if !s.sleep(time.Until(next)) {
		return
	}

	run := func() {
		// archive yesterday's completed day
		yesterday := time.Now().UTC().AddDate(0, 0, -1)
		if err := archiveAuditDay(s.cfg.DB, s.cfg.AppPath, yesterday); err != nil {
			logger.Error("auditMaintenance: archive failed: %v", err)
		}
		// prune rows older than 30 days
		if err := db.PruneAuditLog(s.cfg.DB); err != nil {
			logger.Error("auditMaintenance: prune failed: %v", err)
		}
	}

	run()
	ticker := time.NewTicker(24 * time.Hour)
	defer ticker.Stop()
	for s.tick(ticker) {
		run()
	}
}

// malwareScheduler scans every site's html directory at local midnight, then
// prunes scan history past the retention window. The next midnight is computed
// each pass so DST changes and long scan runs never shift the schedule.
func (s *Server) malwareScheduler() {
	for {
		now := time.Now()
		next := time.Date(now.Year(), now.Month(), now.Day()+1, 0, 0, 0, 0, now.Location())
		if !s.sleep(time.Until(next)) {
			return
		}

		s.malware.ScanAll(s.ctx)

		if err := db.PruneMalwareScans(s.cfg.DB, s.malware.RetainDays()); err != nil {
			logger.Error("malwareScheduler: prune failed: %v", err)
		}
	}
}

// wpUpdateScheduler checks every running WordPress site for core, plugin and
// theme updates at 11 PM local, ahead of the midnight malware scan. The next
// run is computed each pass so DST changes never shift the schedule.
func (s *Server) wpUpdateScheduler() {
	for {
		now := time.Now()
		next := time.Date(now.Year(), now.Month(), now.Day(), 23, 0, 0, 0, now.Location())
		if !next.After(now) {
			next = next.AddDate(0, 0, 1)
		}
		if !s.sleep(time.Until(next)) {
			return
		}

		s.wpupdate.CheckAll(s.ctx)
	}
}

// ensureWPSSOPlugins writes the current managed SSO mu-plugin into every
// WordPress site's directory, so a pod recreate always finds its mount source
// and panel upgrades ship the latest copy.
func (s *Server) ensureWPSSOPlugins() {
	sites, err := db.GetAllSites(s.cfg.DB)
	if err != nil {
		logger.Error("ensureWPSSOPlugins: failed to load sites: %v", err)
		return
	}

	for _, site := range sites {
		if site.SiteType != models.SiteTypeWordPress {
			continue
		}
		dir, err := fileutil.SiteDir(s.sitesBase(), site.Name)
		if err != nil {
			logger.Warn("ensureWPSSOPlugins: site %s: %v", site.Name, err)
			continue
		}
		if err := wordpress.WriteSSOPlugin(dir); err != nil {
			logger.Warn("ensureWPSSOPlugins: site %s: %v", site.Name, err)
		}
	}
}

// archiveAuditDay exports all audit rows for the given UTC day to
// {AppPath}/logs/audit/audit-YYYY-MM-DD.csv.tar.gz.
func archiveAuditDay(database *sql.DB, appPath string, day time.Time) error {
	rows, err := db.ExportAuditRowsForDate(database, day)
	if err != nil {
		return err
	}
	if len(rows) == 0 {
		logger.Debug("archiveAuditDay: no rows for %s, skipping", day.Format("2006-01-02"))
		return nil
	}

	// ensure the audit log directory exists
	dir := appPath + "/logs/audit"
	if err := os.MkdirAll(dir, 0750); err != nil {
		return fmt.Errorf("archiveAuditDay: mkdir %s: %w", dir, err)
	}

	archivePath := fmt.Sprintf("%s/audit-%s.csv.tar.gz", dir, day.Format("2006-01-02"))

	// write the csv into a buffer so we have its size for the tar header
	var csvBuf bytes.Buffer
	w := csv.NewWriter(&csvBuf)
	// header row
	_ = w.Write([]string{
		"id", "ts", "uid", "username", "ip", "ua", "method", "action",
		"target_type", "target_id", "status", "details", "prior_state", "new_state",
	})
	for _, e := range rows {
		uid := ""
		if e.UID != nil {
			uid = strconv.FormatInt(*e.UID, 10)
		}
		_ = w.Write([]string{
			strconv.FormatInt(e.ID, 10),
			e.TS.UTC().Format(time.RFC3339),
			uid,
			e.Username,
			e.IP,
			e.UA,
			e.Method,
			e.Action,
			e.TargetType,
			e.TargetID,
			strconv.Itoa(e.Status),
			e.Details,
			e.PriorState,
			e.NewState,
		})
	}
	w.Flush()
	if err := w.Error(); err != nil {
		return fmt.Errorf("archiveAuditDay: csv flush: %w", err)
	}

	// write the tar.gz archive
	out, err := os.Create(archivePath)
	if err != nil {
		return fmt.Errorf("archiveAuditDay: create archive: %w", err)
	}
	defer out.Close()

	gz := gzip.NewWriter(out)
	defer gz.Close()
	tw := tar.NewWriter(gz)
	defer tw.Close()

	csvName := fmt.Sprintf("audit-%s.csv", day.Format("2006-01-02"))
	if err := tw.WriteHeader(&tar.Header{
		Name:    csvName,
		Size:    int64(csvBuf.Len()),
		Mode:    0640,
		ModTime: time.Now(),
	}); err != nil {
		return fmt.Errorf("archiveAuditDay: tar header: %w", err)
	}
	if _, err := io.Copy(tw, &csvBuf); err != nil {
		return fmt.Errorf("archiveAuditDay: tar write: %w", err)
	}

	logger.Debug("archiveAuditDay: archived %d rows → %s", len(rows), archivePath)
	return nil
}

// compressLogFile publishes a complete archive before its caller removes src.
func compressLogFile(src, dst, name string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	info, err := in.Stat()
	if err != nil {
		return err
	}
	dir, err := os.Open(filepath.Dir(dst))
	if err != nil {
		return err
	}
	defer dir.Close()
	out, err := os.CreateTemp(dir.Name(), ".log-archive-*")
	if err != nil {
		return err
	}
	defer os.Remove(out.Name())
	defer out.Close()

	gz := gzip.NewWriter(out)
	tw := tar.NewWriter(gz)
	hdr := &tar.Header{
		Name:    name,
		Size:    info.Size(),
		Mode:    int64(info.Mode().Perm()),
		ModTime: info.ModTime(),
	}
	if err := tw.WriteHeader(hdr); err != nil {
		return err
	}
	if _, err := io.Copy(tw, in); err != nil {
		return err
	}
	if err := tw.Close(); err != nil {
		return err
	}
	if err := gz.Close(); err != nil {
		return err
	}
	if err := out.Sync(); err != nil {
		return err
	}
	if err := out.Close(); err != nil {
		return err
	}
	if err := os.Rename(out.Name(), dst); err != nil {
		return err
	}
	return dir.Sync()
}

const statsPollInterval = 10 * time.Second

// pollStats samples resource usage for every running container in a single
// Podman call and files it by pod in the shared statsCache for the resource
// watcher. Fires immediately on startup then every 10 seconds.
func (s *Server) pollStats() {
	poll := func() {
		sampledAt := time.Now()
		all, err := s.podman.ContainerStats(s.ctx, nil)
		if err != nil {
			logger.Debug("pollStats: stats unavailable: %v", err)
			return
		}

		// containers outside any site pod (podnest, sftp, fail2ban) are not
		// in the pod index and are skipped
		byPod := make(map[string][]podman.ContainerStat)
		for _, st := range all {
			if pod, ok := s.stats.podFor(st.Name); ok {
				byPod[pod] = append(byPod[pod], st)
			}
		}
		s.stats.setAllStats(byPod, sampledAt)
	}

	poll()
	ticker := time.NewTicker(statsPollInterval)
	defer ticker.Stop()
	for s.tick(ticker) {
		poll()
	}
}

// readEnvFile reads a KEY=VALUE .env file and returns the value for the given key.
func readEnvFile(path, key string) (string, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	prefix := key + "="
	for _, line := range strings.Split(string(data), "\n") {
		line = strings.TrimRight(line, "\r")
		if strings.HasPrefix(line, prefix) {
			return strings.TrimPrefix(line, prefix), nil
		}
	}
	return "", fmt.Errorf("key %q not found in %s", key, path)
}

// mariadbUpgradeChecker probes each running DB site for a mysql.proc column-count
// mismatch (container upgraded without mariadb-upgrade) and fixes it automatically.
// Fires once at startup then every 24 hours.
func (s *Server) mariadbUpgradeChecker() {
	run := func() {
		ctx := s.ctx

		sites, err := db.GetAllSites(s.cfg.DB)
		if err != nil {
			logger.Error("mariadbUpgradeChecker: load sites: %v", err)
			return
		}

		for _, site := range sites {
			if site.SiteStatus == models.StatusRunning && modules.TypeModule(site.SiteType).HasDatabase() {
				s.checkSiteMariaDBUpgrade(ctx, site.ID)
			}
		}
	}

	run()
	ticker := time.NewTicker(24 * time.Hour)
	defer ticker.Stop()
	for s.tick(ticker) {
		run()
	}
}

func (s *Server) checkSiteMariaDBUpgrade(ctx context.Context, siteID int64) {
	claim, site, err := s.backup.ClaimMutableSite(ctx, siteID, backup.ClaimSiteMutation)
	if err != nil {
		return
	}
	defer claim.Release()
	if !modules.TypeModule(site.SiteType).HasDatabase() {
		return
	}
	if site.SiteStatus != models.StatusRunning {
		return
	}

	envPath := filepath.Join(s.cfg.AppPath, "sites", site.Name, ".env")
	rootPass, err := readEnvFile(envPath, "DB_ROOT_PASS")
	if err != nil || rootPass == "" {
		logger.Warn("mariadbUpgradeChecker: site %s: DB_ROOT_PASS missing", site.Name)
		return
	}

	dbContainer := podman.ContainerName(site.Name, "db")

	// base env for both execs — password is passed by name only, never in argv
	podEnv := append(os.Environ(), "CONTAINER_HOST=unix://"+s.cfg.PodmanSock)

	// probe for the mismatch — SHOW FUNCTION STATUS triggers the error
	probeCmd := exec.CommandContext(ctx, "podman",
		"exec", "-e", "MYSQL_PWD", dbContainer,
		"mariadb", "-uroot",
		"-e", "SHOW FUNCTION STATUS LIMIT 1;",
	)

	// capped append forces a new backing array so probe/upgrade envs don't alias
	probeCmd.Env = append(podEnv[:len(podEnv):len(podEnv)], "MYSQL_PWD="+rootPass)
	probeOut, probeErr := probeCmd.CombinedOutput()
	if probeErr == nil {
		return // no mismatch
	}
	if !strings.Contains(string(probeOut), "Column count of mysql.proc is wrong") {
		return // different error, not ours to fix
	}

	logger.Warn("mariadbUpgradeChecker: mysql.proc mismatch on site %s — running mariadb-upgrade", site.Name)
	upgradeCmd := exec.CommandContext(ctx, "podman",
		"exec", "-e", "MYSQL_PWD", dbContainer,
		"mariadb-upgrade", "-uroot",
	)
	upgradeCmd.Env = append(podEnv[:len(podEnv):len(podEnv)], "MYSQL_PWD="+rootPass)
	if out, err := upgradeCmd.CombinedOutput(); err != nil {
		logger.Error("mariadbUpgradeChecker: mariadb-upgrade failed for site %s: %v — %s", site.Name, err, string(out))
	} else {
		logger.Debug("mariadbUpgradeChecker: mariadb-upgrade complete for site %s", site.Name)
	}
}

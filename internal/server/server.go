// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package server

import (
	"context"
	"database/sql"
	"fmt"
	"net/http"
	"os"
	"strconv"
	"sync"
	"sync/atomic"
	"time"

	"podnest/internal/audit"
	"podnest/internal/auth"
	"podnest/internal/backup"
	"podnest/internal/cron"
	"podnest/internal/db"
	"podnest/internal/logger"
	"podnest/internal/malware"
	"podnest/internal/models"
	"podnest/internal/modules/platform/fail2ban"
	"podnest/internal/notifications"
	"podnest/internal/podman"
	"podnest/internal/proxy"
	"podnest/internal/sftp"
	"podnest/internal/wpupdate"
)

// shutdownDrainTimeout bounds the panel, proxy, and background goroutine drain
const shutdownDrainTimeout = 30 * time.Second

// bounds for the shutdown_job_timeout setting, in minutes
const (
	shutdownJobTimeoutDefault = 5
	shutdownJobTimeoutMin     = 1
	shutdownJobTimeoutMax     = 60
)

// Config holds server dependencies
type Config struct {
	DB              *sql.DB
	Port            int
	PodmanSock      string
	Podman          *podman.Client
	AppPath         string
	HostAppPath     string
	HostGateway     string
	SFTPManager     *sftp.Manager
	Fail2BanManager *fail2ban.Manager
	CertDir         string
	AdminDomain     string
	BackupManager   *backup.Manager
	CronManager     *cron.Manager
	MalwareManager  *malware.Manager
	WPUpdateManager *wpupdate.Manager
}

// Server is the main HTTP server
type Server struct {
	cfg      Config
	podman   *podman.Client
	sftp     *sftp.Manager
	fail2ban *fail2ban.Manager
	http     *http.Server
	proxy    *proxy.Proxy
	backup   *backup.Manager
	cron     *cron.Manager
	malware  *malware.Manager
	wpupdate *wpupdate.Manager
	stats    *statsCache
	resource *resourceState
	audit    *audit.Recorder
	ctx      context.Context
	cancel   context.CancelFunc
	wg       sync.WaitGroup
	drRun    chan struct{}
	restoreRun chan drRestoreRequest
	restoreBusy atomic.Bool
	drEnrollMu sync.Mutex
	drStatusMu sync.Mutex
	drChanged chan struct{}

	controlLock      atomic.Pointer[os.File]
	panelReady       atomic.Bool
	siteStartupReady atomic.Bool
	recreateBusy     atomic.Bool
}

// New initialises the server and registers all routes
func New(cfg Config) *Server {
	ctx, cancel := context.WithCancel(context.Background())
	s := &Server{
		cfg:      cfg,
		podman:   cfg.Podman,
		sftp:     cfg.SFTPManager,
		fail2ban: cfg.Fail2BanManager,
		backup:   cfg.BackupManager,
		cron:     cfg.CronManager,
		malware:  cfg.MalwareManager,
		wpupdate: cfg.WPUpdateManager,
		stats:    newStatsCache(),
		resource: newResourceState(),
		audit:    audit.New(cfg.DB),
		ctx:      ctx,
		cancel:   cancel,
		drRun:    make(chan struct{}),
		restoreRun: make(chan drRestoreRequest),
	}

	s.http = &http.Server{
		Addr: fmt.Sprintf(":%d", cfg.Port),
		// ReadHeaderTimeout caps the header-send phase on its own so a stalled
		// peer cannot hold a connection for the full ReadTimeout
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       120 * time.Second,
		WriteTimeout:      0,
		IdleTimeout:       120 * time.Second,
	}

	return s
}

// Start begins serving and blocks until the server exits
func (s *Server) Start() error {

	// resolve host paths before anything else that depends on them
	s.cfg.HostAppPath = DetectHostAppPath(s.podman, s.cfg.AppPath)
	s.cfg.HostGateway = DetectHostGateway(s.podman)
	logger.Debug("host gateway detected: %s", s.cfg.HostGateway)

	// set the published host IP
	podman.SetPublishHostIP(s.cfg.HostGateway)

	// push the resolved host path into the SFTP manager & fail2ban manager before Ensure runs
	s.sftp.SetHostAppPath(s.cfg.HostAppPath)
	s.fail2ban.SetHostAppPath(s.cfg.HostAppPath)
	s.malware.SetHostAppPath(s.cfg.HostAppPath)

	restoreStatus, err := s.backup.DRRestoreStatus(s.ctx)
	if err != nil {
		return fmt.Errorf("read disaster recovery lock: %w", err)
	}
	if err := s.startControlSocket(restoreStatus.Active || len(restoreStatus.Sites) > 0); err != nil {
		return fmt.Errorf("start local control socket: %w", err)
	}
	if restoreStatus.Active {
		s.http.Addr = fmt.Sprintf("127.0.0.1:%d", s.cfg.Port)
		s.http.Handler = s.recoveryRoutes()
		s.goTracked(s.recoveryWorker)
		return s.http.ListenAndServe()
	}

	s.goTracked(s.recoveryWorker)

	// ensure the sites directory exists before the SFTP container tries to mount it
	if err := os.MkdirAll(s.cfg.AppPath+"/sites", 0755); err != nil {
		logger.Error("failed to create sites directory: %v", err)
	}

	// refresh the managed wp-admin SSO mu-plugin before any pod can be recreated
	s.ensureWPSSOPlugins()

	// ensure fail2ban and sftp log directories exist before containers start
	for _, dir := range []string{
		s.cfg.AppPath + "/logs",
		s.cfg.AppPath + "/fail2ban",
		s.cfg.AppPath + "/sftp/logs",
	} {
		if err := os.MkdirAll(dir, 0750); err != nil {
			logger.Error("failed to create directory %s: %v", dir, err)
		}
	}

	// start background goroutine that retries until both global containers are running
	s.goTracked(s.ensureGlobalContainers)

	// skipped when the site list can't be read — every pod would look orphaned
	if all, err := db.GetAllSites(s.cfg.DB); err != nil {
		logger.Warn("orphan cleanup: failed to list sites: %v", err)
	} else {
		known := make(map[string]bool, len(all))
		for _, site := range all {
			known[podman.PodName(site.Name)] = true
		}
		if err := s.podman.PruneOrphanedPods(context.Background(), known); err != nil {
			logger.Warn("orphan cleanup: %v", err)
		}
	}

	// Correct site permissions before restoring pods that need their database files.
	// Start the status checker after restore so it cannot mark restorable sites stopped.
	s.goTracked(func() {
		s.repairStartupPermissions()
		s.startupRestore()
		s.watchPodStates()
	})

	// background session cleanup
	s.goTracked(s.sessionReaper)

	// truncate the write-ahead log every six hours
	s.goTracked(s.walCheckpointer)

	// sweep lapsed auto-ban counters and bans every five minutes
	s.goTracked(s.autoBanReaper)

	// rotate logs daily at midnight
	s.goTracked(s.rotateLogs)

	// archive yesterday's audit rows and prune the live table daily just after midnight
	s.goTracked(s.auditMaintenance)

	// poll container resource stats every 10 seconds
	s.goTracked(s.pollStats)

	// monitor host resource usage and throttle offending pods when threshold is breached
	s.goTracked(s.resourceWatcher)

	// check for and auto-fix mariadb-upgrade requirement on all DB sites
	s.goTracked(s.mariadbUpgradeChecker)

	// start the backup scheduler
	s.backup.StartScheduler(s.ctx)
	s.goTracked(s.disasterRecoveryWorker)

	// start the per-site cron scheduler
	s.cron.Start(s.ctx)

	// a restart kills any scanner mid-run, so close out scans it left open
	_ = db.FailRunningMalwareScans(s.cfg.DB)

	// scan every site's html directory nightly at midnight
	s.goTracked(s.malwareScheduler)

	// check every WordPress site for updates nightly at 11 PM
	s.goTracked(s.wpUpdateScheduler)

	// read the admin domain from the database, falling back to the flag value
	adminDomain := s.cfg.AdminDomain
	if dbDomain, err := db.GetSetting(s.cfg.DB, "admin_domain"); err == nil && dbDomain != "" {
		adminDomain = dbDomain
	}

	// fire up proxy and configure it
	px := proxy.New(proxy.Config{
		DB:          s.cfg.DB,
		Podman:      s.podman,
		CertDir:     s.cfg.CertDir,
		HostGateway: s.cfg.HostGateway,
		AdminDomain: adminDomain,
		AdminPort:   s.cfg.Port,
		AppPath:     s.cfg.AppPath,
	})
	s.proxy = px
	s.backup.SetSiteChangedHook(px.PurgeRespCache)

	// let the auth and pma cookie paths gate X-Forwarded-Proto on the proxy's
	// own trusted-peer check
	auth.SetTrustedPeerFunc(px.PeerTrusted)

	// set the handler to our routes
	s.http.Handler = s.routes()

	// nightly CRS rule update — runs immediately on startup then every 24 hours
	s.goTracked(s.crsUpdater)

	// nightly GEO-IP rule update — runs immediately on startup then every 24 hours
	s.goTracked(s.geoUpdater)

	// Spamhaus DROP feed — loads from disk on startup, refreshes daily
	s.goTracked(s.dropUpdater)

	// warm proxy caches before serving traffic; TLS warming starts with the listeners
	if err := px.WarmCaches(false); err != nil {
		logger.Warn("proxy: cache warm failed: %v", err)
	}

	// start the daily trusted proxy CIDR auto-refresh
	s.goTracked(func() {
		proxy.RunTrustedProxyRefresher(s.ctx, px, 24*time.Hour)
	})

	// run the proxy
	s.goTracked(func() {
		if err := px.Start(); err != nil && err != http.ErrServerClosed {
			logger.Error("proxy: %v", err)
		}
	})

	s.panelReady.Store(true)
	logger.Debug("PodNest server is started")
	return s.http.ListenAndServe()
}

// ensureGlobalContainers retries SFTP and Fail2Ban Ensure until both are running.
// It backs off to a 30-second tick after the first attempt so startup failures
// do not spin — it stops once both report running.
func (s *Server) ensureGlobalContainers() {
	ctx := s.ctx

	attempt := func() (sftpOK, f2bOK bool) {
		if err := s.sftp.Ensure(ctx); err != nil {
			logger.Error("ensureGlobalContainers: SFTP: %v", err)
		} else {
			sftpOK = true
		}
		if err := s.fail2ban.Ensure(ctx); err != nil {
			logger.Error("ensureGlobalContainers: fail2ban: %v", err)
		} else {
			f2bOK = true
		}
		return
	}

	// first attempt immediately
	sftpOK, f2bOK := attempt()
	if sftpOK && f2bOK {
		return
	}

	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for s.tick(ticker) {
		sftpOK, f2bOK = attempt()
		if sftpOK && f2bOK {
			logger.Debug("ensureGlobalContainers: both global containers confirmed running")
			return
		}
	}
}

// notify loads all users and notification configs from the database and dispatches
// email and SMS alerts to every user with the corresponding notification flag enabled.
// subject/body are used for email; message is the SMS payload (keep under 160 chars).
func (s *Server) notify(subject, body, message string) {
	s.dispatchNotification(subject, body, message, false)
}

func (s *Server) notifyAdmins(subject, body, message string) {
	s.dispatchNotification(subject, body, message, true)
}

func (s *Server) dispatchNotification(subject, body, message string, adminsOnly bool) {
	users, err := db.GetAllUsers(s.cfg.DB)
	if err != nil {
		logger.Error("notify: failed to load users: %v", err)
		return
	}

	smtpMap, err := db.GetSMTPConfig(s.cfg.DB)
	if err != nil {
		logger.Error("notify: failed to load SMTP config: %v", err)
		return
	}

	snsMap, err := db.GetSNSConfig(s.cfg.DB)
	if err != nil {
		logger.Error("notify: failed to load SNS config: %v", err)
		return
	}

	smtpCfg := notifications.SMTPConfigFromMap(smtpMap)
	snsCfg := notifications.SNSConfigFromMap(snsMap)

	if adminsOnly {
		admins := users[:0]
		for _, user := range users {
			if user.Role == models.RoleAdmin {
				admins = append(admins, user)
			}
		}
		users = admins
	}
	notifications.Dispatch(users, smtpCfg, snsCfg, subject, body, message)
}

// shutdown gracefully drains connections
func (s *Server) shutdown(ctx context.Context) error {
	return s.http.Shutdown(ctx)
}

// Stop drains the panel and proxy, waits for every tracked background
// goroutine, then waits out in-flight backup and import jobs.
func (s *Server) Stop() {
	if lock := s.controlLock.Swap(nil); lock != nil {
		defer lock.Close()
	}
	s.cancel()

	ctx, cancel := context.WithTimeout(context.Background(), shutdownDrainTimeout)
	defer cancel()

	if err := s.shutdown(ctx); err != nil {
		logger.Warn("shutdown: panel drain: %v", err)
	}

	if s.proxy != nil {
		s.proxy.Shutdown(ctx)
	}

	done := make(chan struct{})
	go func() {
		s.wg.Wait()
		close(done)
	}()
	select {
	case <-done:
	case <-ctx.Done():
		logger.Warn("shutdown: background goroutines did not exit within %s", shutdownDrainTimeout)
	}

	if s.backup != nil {
		d := s.jobDrainTimeout()
		logger.Info("shutdown: waiting up to %s for in-flight backup and import jobs", d)
		if !s.backup.WaitJobs(d) {
			logger.Warn("shutdown: jobs still running after %s — cancelling", d)
		}
	}
}

// jobDrainTimeout resolves the shutdown_job_timeout setting
func (s *Server) jobDrainTimeout() time.Duration {
	mins := shutdownJobTimeoutDefault
	if v, err := db.GetSetting(s.cfg.DB, "shutdown_job_timeout"); err == nil && v != "" {
		if n, err := strconv.Atoi(v); err == nil && n >= shutdownJobTimeoutMin && n <= shutdownJobTimeoutMax {
			mins = n
		}
	}
	return time.Duration(mins) * time.Minute
}

// goTracked launches fn as a background goroutine Stop can wait on
func (s *Server) goTracked(fn func()) {
	s.wg.Add(1)
	go func() {
		defer s.wg.Done()
		fn()
	}()
}

// tick blocks until the next tick, reporting false once shutdown is signalled
func (s *Server) tick(t *time.Ticker) bool {
	select {
	case <-s.ctx.Done():
		return false
	case <-t.C:
		return true
	}
}

// sleep waits out d, reporting false if shutdown is signalled first
func (s *Server) sleep(d time.Duration) bool {
	t := time.NewTimer(d)
	defer t.Stop()
	select {
	case <-s.ctx.Done():
		return false
	case <-t.C:
		return true
	}
}

// WarmCaches triggers a full proxy cache rewarm via the proxy.
func (s *Server) WarmCaches() error {
	return s.proxy.WarmCaches(false)
}

// sitesBase returns the base directory path for all site data on disk.
func (s *Server) sitesBase() string { return s.cfg.AppPath + "/sites" }

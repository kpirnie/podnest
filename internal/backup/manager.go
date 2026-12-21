// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package backup

import (
	"context"
	"database/sql"
	_ "embed"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"podnest/internal/db"
	"podnest/internal/fileutil"
	"podnest/internal/logger"
	"podnest/internal/models"
	"podnest/internal/podman"
)

//go:embed maintenance.html
var maintenanceHTML []byte

// ErrSiteBusy reports that another operation owns the site claim.
var ErrSiteBusy = errors.New("another operation is already running on this site")

// ErrSiteRecovery reports an operation blocked by initial or incomplete site recovery.
var ErrSiteRecovery = errors.New("complete site recovery before modifying this site")

// ErrSiteMissing reports a site removed before a mutation could claim it.
var ErrSiteMissing = errors.New("site not found")

// constants for restic binary path and maintenance mode file names
const (
	resticBin     = "/usr/bin/restic"
	resticTmpDir  = "/var/tmp"
	maintConfName = "000-maint.conf"
	maintHTMLName = "maintenance.html"
)

// Manager orchestrates restic backup and restore operations for all sites
type Manager struct {
	db          *sql.DB
	podman      *podman.Client
	podmanSock  string // socket path for podman CLI exec piping
	appPath     string
	schedulerCh chan string // send cron expression to reschedule; "" disables
	claims      sync.Map    // map[int64]*SiteClaim — the one operation holding each site
	importErrs  sync.Map    // map[int64]string — last import failure per site
	backupJobs  sync.Map    // map[int64]string — last manual backup failure per site
	pushJobs    sync.Map    // map[int64]string — last push failure per source site
	jobs        sync.WaitGroup
	jobCtx      context.Context
	jobCancel   context.CancelFunc
	siteChanged atomic.Pointer[func(int64)]

	siteRegistration sync.RWMutex // keep a new site record and its first claim together
}

// New returns a backup Manager
func New(database *sql.DB, pc *podman.Client, podmanSock, appPath string) *Manager {

	// jobs outlive the request that started them and are only cancelled once
	// the shutdown drain expires
	jobCtx, jobCancel := context.WithCancel(context.Background())

	// return the backup manager
	return &Manager{
		db:          database,
		podman:      pc,
		podmanSock:  podmanSock,
		appPath:     appPath,
		schedulerCh: make(chan string, 1),
		jobCtx:      jobCtx,
		jobCancel:   jobCancel,
	}
}

// SetSiteChangedHook registers a callback run with a site's ID whenever a
// restore, import or push has changed its content
func (m *Manager) SetSiteChangedHook(fn func(siteID int64)) {
	m.siteChanged.Store(&fn)
}

// notifySiteChanged runs the registered site-changed hook, if any
func (m *Manager) notifySiteChanged(siteID int64) {
	if fn := m.siteChanged.Load(); fn != nil {
		(*fn)(siteID)
	}
}

// Go runs fn as a tracked long-running job on a context that survives the
// request that started it.
func (m *Manager) Go(fn func(ctx context.Context)) {
	m.jobs.Add(1)
	go func() {
		defer m.jobs.Done()
		fn(m.jobCtx)
	}()
}

// WaitJobs blocks until every tracked job finishes or d elapses, cancelling the
// job context either way. It reports whether the jobs drained in time.
func (m *Manager) WaitJobs(d time.Duration) bool {
	done := make(chan struct{})
	go func() {
		m.jobs.Wait()
		close(done)
	}()
	select {
	case <-done:
		m.jobCancel()
		return true
	case <-time.After(d):
		m.jobCancel()
		return false
	}
}

// BeginBackupJob claims the site for a manual backup, failing with ErrSiteBusy
// while another operation holds it.
func (m *Manager) BeginBackupJob(siteID int64) (*SiteClaim, error) {
	c, err := m.TryClaim(siteID, ClaimBackup)
	if err != nil {
		return nil, err
	}
	m.backupJobs.Delete(siteID)
	return c, nil
}

// EndBackupJob records the outcome of the manual backup and releases its
// claim. The outcome is stored first so the status poll never sees the site
// idle without the error.
func (m *Manager) EndBackupJob(c *SiteClaim, err error) {
	if err != nil {
		m.backupJobs.Store(c.siteID, err.Error())
	}
	c.Release()
}

// BackupJobStatus reports whether a manual backup is running for the site and
// the error from the last one, if it failed.
func (m *Manager) BackupJobStatus(siteID int64) (active bool, errMsg string) {
	active = m.backupClaimed(siteID)
	if v, ok := m.backupJobs.Load(siteID); ok {
		errMsg = v.(string)
	}
	return active, errMsg
}

// BeginRestore claims the site for a restore, failing with ErrSiteBusy while
// another operation holds it. The caller releases the claim when the restore
// ends.
func (m *Manager) BeginRestore(siteID int64) (*SiteClaim, error) {
	return m.TryClaim(siteID, ClaimRestore)
}

// BeginImport claims the site for an archive or SQL import, failing with
// ErrSiteBusy while another operation holds it. The caller releases the claim
// when the import ends.
func (m *Manager) BeginImport(siteID int64) (*SiteClaim, error) {
	return m.TryClaim(siteID, ClaimImport)
}

// ClaimKind identifies the kind of operation holding a site.
type ClaimKind int

const (
	ClaimBackup ClaimKind = iota + 1
	ClaimScheduled
	ClaimRestore
	ClaimSnapshotDelete
	ClaimImport
	ClaimPushSource
	ClaimPushTarget
	ClaimRename
	ClaimDelete
	ClaimRepoSettings
	ClaimRecreate
	ClaimDisasterRestore
	ClaimPermissionRepair
	ClaimSiteMutation
	ClaimDeepScan
	ClaimMalwareRepair
)

// SiteClaim is one operation's hold on a site. Release frees the site only
// while this claim still owns it, so an operation can never release another's.
type SiteClaim struct {
	m      *Manager
	siteID int64
	kind   ClaimKind
	done   chan struct{}
}

// Release frees the site and wakes anything waiting on it. It is safe to call
// more than once.
func (c *SiteClaim) Release() {
	if c.m.claims.CompareAndDelete(c.siteID, c) {
		close(c.done)
	}
}

// CreateClaimedSite registers a new site and holds it until provisioning finishes.
func (m *Manager) CreateClaimedSite(site *models.Site) (*SiteClaim, error) {
	m.siteRegistration.Lock()
	defer m.siteRegistration.Unlock()
	if err := db.CreateSite(m.db, site); err != nil {
		return nil, err
	}
	return m.tryClaim(site.ID, ClaimSiteMutation)
}

// TryClaim claims the site for kind without waiting, failing with ErrSiteBusy
// while another operation holds it. The claim is the check, so there is no
// window between testing the site and taking it.
func (m *Manager) TryClaim(siteID int64, kind ClaimKind) (*SiteClaim, error) {
	m.siteRegistration.RLock()
	defer m.siteRegistration.RUnlock()
	return m.tryClaim(siteID, kind)
}

func (m *Manager) tryClaim(siteID int64, kind ClaimKind) (*SiteClaim, error) {
	c := &SiteClaim{m: m, siteID: siteID, kind: kind, done: make(chan struct{})}
	if _, loaded := m.claims.LoadOrStore(siteID, c); loaded {
		return nil, ErrSiteBusy
	}
	return c, nil
}

// ClaimMutableSite claims a site before checking recovery and loading its latest record.
func (m *Manager) ClaimMutableSite(ctx context.Context, siteID int64, kind ClaimKind) (*SiteClaim, *models.Site, error) {
	claim, err := m.TryClaim(siteID, kind)
	if err != nil {
		return nil, nil, err
	}
	active, err := m.InDRRecovery()
	if err == nil && active {
		err = ErrSiteRecovery
	}
	if err == nil {
		var needed bool
		needed, err = db.SiteNeedsRecovery(ctx, m.db, siteID)
		if err == nil && needed {
			err = ErrSiteRecovery
		}
	}
	if err == nil {
		var site *models.Site
		site, err = db.GetSiteByID(m.db, siteID)
		if err == nil && site != nil {
			return claim, site, nil
		}
		if err == nil {
			err = ErrSiteMissing
		}
	}
	claim.Release()
	return nil, nil, err
}

// WaitClaim claims the site for kind, blocking until the current holder
// releases it or ctx is done.
func (m *Manager) WaitClaim(ctx context.Context, siteID int64, kind ClaimKind) (*SiteClaim, error) {
	for {
		c, err := m.TryClaim(siteID, kind)
		if err == nil {
			return c, nil
		}

		// wait on the holder's release signal rather than polling
		v, ok := m.claims.Load(siteID)
		if !ok {
			continue
		}
		select {
		case <-v.(*SiteClaim).done:
		case <-ctx.Done():
			return nil, ctx.Err()
		}
	}
}

// claimKindOf returns the kind of operation holding the site, if any.
func (m *Manager) claimKindOf(siteID int64) (ClaimKind, bool) {
	v, ok := m.claims.Load(siteID)
	if !ok {
		return 0, false
	}
	return v.(*SiteClaim).kind, true
}

// restoreClaimed reports whether the site is held by a restore, import or
// push — the operations the restore and import status polls represent.
func (m *Manager) restoreClaimed(siteID int64) bool {
	switch kind, _ := m.claimKindOf(siteID); kind {
	case ClaimRestore, ClaimImport, ClaimPushSource, ClaimPushTarget, ClaimDisasterRestore:
		return true
	}
	return false
}

// IsDRSiteRestoring reports whether disaster recovery owns the site's claim.
func (m *Manager) IsDRSiteRestoring(siteID int64) bool {
	kind, _ := m.claimKindOf(siteID)
	return kind == ClaimDisasterRestore
}

// backupClaimed reports whether the site is held by a manual backup.
func (m *Manager) backupClaimed(siteID int64) bool {
	kind, _ := m.claimKindOf(siteID)
	return kind == ClaimBackup
}

// localRepoPath returns the local restic repo directory for a site
func (m *Manager) localRepoPath(siteName string) string {
	return filepath.Join(m.appPath, "sites", siteName, "backups", "local")
}

// enableMaintenance writes the maintenance page and injects a catch-all nginx
// config that returns 503 for all requests
func (m *Manager) enableMaintenance(ctx context.Context, site *models.Site, siteDir string) error {

	// write the maintenance page into the site's web root
	if err := fileutil.WriteFile(siteDir, filepath.Join("html", maintHTMLName), string(maintenanceHTML), 0644); err != nil {
		return fmt.Errorf("write maintenance.html: %w", err)
	}

	// 000- prefix ensures this conf sorts first and takes priority
	maintConf := `server {
    listen 80 default_server;
    root /var/www/html;
    error_page 503 /maintenance.html;
    location = /maintenance.html { internal; }
    location / { return 503; }
}
`

	// write the maintenance nginx conf into the site's nginx conf.d directory
	if err := fileutil.WriteFile(siteDir, filepath.Join("nginx", "conf.d", maintConfName), maintConf, 0644); err != nil {
		return fmt.Errorf("write maintenance nginx conf: %w", err)
	}

	// reload nginx to apply the maintenance page and config
	if err := m.nginxReload(ctx, site.Name); err != nil {
		return fmt.Errorf("nginx reload (maintenance on): %w", err)
	}

	logger.Debug("enableMaintenance: maintenance mode on for site %s", site.Name)
	return nil
}

// disableMaintenance removes the maintenance conf and page, then reloads nginx
func (m *Manager) disableMaintenance(ctx context.Context, site *models.Site, siteDir string) error {

	// remove the maintenance nginx conf and page; a missing file is not an error
	if err := fileutil.Remove(siteDir, filepath.Join("nginx", "conf.d", maintConfName)); err != nil {
		return fmt.Errorf("disableMaintenance: remove conf: %w", err)
	}
	if err := fileutil.Remove(siteDir, filepath.Join("html", maintHTMLName)); err != nil {
		return fmt.Errorf("disableMaintenance: remove html: %w", err)
	}

	// reload nginx to apply the config change
	if err := m.nginxReload(ctx, site.Name); err != nil {
		return fmt.Errorf("nginx reload (maintenance off): %w", err)
	}

	logger.Debug("disableMaintenance: maintenance mode off for site %s", site.Name)
	return nil
}

// nginxReload sends nginx -s reload inside the site's nginx container
func (m *Manager) nginxReload(ctx context.Context, siteName string) error {

	container := podman.ContainerName(siteName, "nginx")
	for _, cmd := range [][]string{{"nginx", "-t"}, {"nginx", "-s", "reload"}} {
		result, err := m.podman.ExecCapture(ctx, container, "", cmd)
		if err != nil {
			return err
		}
		if result.ExitCode != 0 {
			return fmt.Errorf("%s: exit %d", strings.Join(cmd, " "), result.ExitCode)
		}
	}
	return nil
}

// readEnvValue reads a KEY=VALUE .env file and returns the value for the given key
func readEnvValue(path, key string) (string, error) {
	// site paths are built from appPath and a validated site name — a traversal
	// segment here means the name was never validated, so refuse the read
	if strings.Contains(path, "..") {
		return "", fmt.Errorf("readEnvValue: refusing path %q", path)
	}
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

// ImportDirFor returns the SFTP import drop directory path for a site
func (m *Manager) ImportDirFor(siteName string) string {
	return m.importDir(siteName)
}

// fixPostRestorePerms reapplies the correct ownership and permissions to the
// site directory after a file restore, matching what scaffoldSiteDir sets up
func (m *Manager) fixPostRestorePerms(siteDir string, siteID int64) {

	// look up the SFTP credentials to get the site UID for ownership
	cred, err := db.GetSFTPCredBySite(m.db, siteID)
	if err != nil || cred == nil {
		logger.Warn("fixPostRestorePerms: could not get sftp cred for site %d: %v", siteID, err)
		return
	}
	uid := cred.UID

	// site root — must be root:root for sshd chroot
	os.Chown(siteDir, 0, 0)
	os.Chmod(siteDir, 0755)

	// html — setgid + group-writable, siteUID owned; the restored tree carries
	// whatever ownership the archive held, so it is corrected in full here
	fileutil.ChownTree(siteDir+"/html", uid)
	os.Chmod(siteDir+"/html", 0755)

	// php-fpm, redis — siteUID owned
	for _, d := range []string{"php-fpm", "redis"} {
		os.Chown(siteDir+"/"+d, uid, uid)
	}

	// nginx dir — siteUID owned
	os.Chown(siteDir+"/nginx", uid, uid)

	// nginx/logs — nginx uid (101)
	os.Chown(siteDir+"/nginx/logs", 101, 101)
	os.Chmod(siteDir+"/nginx/logs", 0750)

	// db — mysql uid (999) inside the MariaDB container
	os.Chown(siteDir+"/db", 999, 999)

	logger.Debug("fixPostRestorePerms: permissions restored for %s", siteDir)
}

// -- import restore ----------------------------------------------------------

// importDir returns the SFTP import drop directory for a site
func (m *Manager) importDir(siteName string) string {
	return filepath.Join(m.appPath, "sites", siteName, "backups", "import")
}

// ListImportFiles returns the filenames of any importable archives in the
// site's SFTP import directory (.tar.gz, .tar.xz, .zip)
func (m *Manager) ListImportFiles(siteName string) ([]string, error) {

	// read the import directory and filter for supported archive formats
	dir := m.importDir(siteName)
	entries, err := os.ReadDir(dir)
	if err != nil {
		if os.IsNotExist(err) {
			return []string{}, nil
		}
		return nil, fmt.Errorf("ListImportFiles: %w", err)
	}

	// filter for supported archive formats
	var files []string
	for _, e := range entries {
		// the SFTP user owns this dir, so only surface plain files — never
		// symlinks, FIFOs or other special files
		if !e.Type().IsRegular() {
			continue
		}
		n := e.Name()
		// only surface recognised archive formats
		if strings.HasSuffix(n, ".tar.gz") ||
			strings.HasSuffix(n, ".tar.xz") ||
			strings.HasSuffix(n, ".zip") {
			files = append(files, n)
		}
	}
	return files, nil
}

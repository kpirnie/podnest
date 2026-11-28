// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package backup

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"time"

	"podnest/internal/db"
	"podnest/internal/logger"
	"podnest/internal/models"
	"podnest/internal/modules"
	"podnest/internal/podman"
)

// resticEnv builds the environment slice for a restic command
func resticEnv(password string, s3 *s3Config) []string {
	env := append(withoutInstanceKey(os.Environ()), "RESTIC_PASSWORD="+password)
	env = append(env, "TMPDIR="+resticTmpDir)
	if s3 != nil {
		env = append(env,
			"AWS_ACCESS_KEY_ID="+s3.accessKey,
			"AWS_SECRET_ACCESS_KEY="+s3.secretKey,
			"AWS_DEFAULT_REGION="+s3.region,
		)
	}
	return env
}

// initRepo runs restic init for the given repo, treating an already-initialized
// repo as a non-error
func initRepo(ctx context.Context, repoPath string, env []string) error {

	// restic init will create the repo directory if it doesn't exist
	cmd := exec.CommandContext(ctx, resticBin, "-r", repoPath, "init")
	cmd.Env = env
	out, err := cmd.CombinedOutput()

	// if the repo is already initialized, treat that as a non-error
	if err != nil {
		if strings.Contains(string(out), "already initialized") ||
			strings.Contains(string(out), "config file already exists") {
			return nil
		}
		logger.Error("initRepo: restic failed: %v", err)
		return fmt.Errorf("restic init: %w", err)
	}
	logger.Debug("initRepo: initialized repository")
	return nil
}

// ensureRepo returns the site's BackupRepo record, creating and persisting one
// (with a fresh random password) if none exists yet
func (m *Manager) ensureRepo(ctx context.Context, site *models.Site) (*models.BackupRepo, error) {

	// check if a repo record already exists for this site
	repo, err := db.GetBackupRepo(m.db, site.ID)
	if err != nil {
		return nil, err
	}
	if repo == nil {

		// generate a cryptographically random password for this site's repos
		b := make([]byte, 32)
		if _, err := rand.Read(b); err != nil {
			logger.Error("ensureRepo: generate password: %v", err)
			return nil, err
		}

		// create a new repo record with the generated password and local path
		// local is on by default, matching the column default
		repo = &models.BackupRepo{
			SiteID:       site.ID,
			RepoPassword: hex.EncodeToString(b),
			LocalPath:    m.localRepoPath(site.Name),
			LocalEnabled: true,
		}
		if err := db.InsertBackupRepo(m.db, repo); err != nil {
			return nil, err
		}

		// re-read so a record a concurrent caller stored first wins
		repo, err = db.GetBackupRepo(m.db, site.ID)
		if err != nil {
			return nil, err
		}
		if repo == nil {
			return nil, fmt.Errorf("ensureRepo: repo record for site %d missing after insert", site.ID)
		}
		logger.Debug("ensureRepo: created repo record for site %d", site.ID)
	}

	// return the existing or newly created repo record
	return repo, nil
}

// Backup creates a restic snapshot for the given site across all enabled
// destinations. File tree and DB dump are tagged with a shared run ID so they
// can be located together at restore time. Returns the created Backup ID.
func (m *Manager) Backup(ctx context.Context, site *models.Site, label string) (int64, error) {

	// ensure a repo record exists for this site, creating one if needed
	repo, err := m.ensureRepo(ctx, site)
	if err != nil {
		return 0, err
	}

	// load S3 config if S3 backup is enabled
	s3, err := m.loadS3Config()
	if err != nil {
		return 0, err
	}

	// with no destination able to run there is nothing to snapshot into, and
	// callers rely on a nil error meaning a rollback point now exists
	if !repo.LocalEnabled && !(repo.S3Enabled && s3 != nil) {
		return 0, fmt.Errorf("backup: no backup destination is enabled for site %s", site.Name)
	}

	// generate a unique tag to correlate the file and DB snapshots for this run
	tagBytes := make([]byte, 8)
	if _, err := rand.Read(tagBytes); err != nil {
		return 0, fmt.Errorf("backup: generate tag: %w", err)
	}
	tag := "podnest-" + hex.EncodeToString(tagBytes)

	// the siteDir is the root for all file operations in this backup
	siteDir := filepath.Join(m.appPath, "sites", site.Name)

	// paths included in the file snapshot
	includePaths := []string{
		filepath.Join(siteDir, "html"),
		filepath.Join(siteDir, "nginx"),
		filepath.Join(siteDir, "php-fpm"),
		filepath.Join(siteDir, "redis"),
		filepath.Join(siteDir, ".env"),
	}

	// paths excluded from the file snapshot
	excludePaths := []string{
		// fastcgi cache — ephemeral, never worth backing up
		filepath.Join(siteDir, "nginx", "cache"),
		// InnoDB binary data dir — replaced entirely by the mysqldump
		filepath.Join(siteDir, "db"),
	}

	// hold the total size of data added across all repos for this backup run
	var totalSize int64
	var backupType int
	var destinations models.BackupDestinations
	var retentionErr error

	// if local backup is enabled, run restic backup for the file tree and DB dump
	if repo.LocalEnabled {
		localEnv := resticEnv(repo.RepoPassword, nil)
		if err := os.MkdirAll(repo.LocalPath, 0750); err != nil {
			return 0, fmt.Errorf("backup: create local repo dir: %w", err)
		}
		logger.Debug("Backup: starting local backup for site %d (%s)", site.ID, site.Name)
		if err := initRepo(ctx, repo.LocalPath, localEnv); err != nil {
			return 0, err
		}
		sz, err := m.backupFiles(ctx, repo.LocalPath, localEnv, includePaths, excludePaths, tag)
		if err != nil {
			return 0, err
		}
		totalSize += sz
		if err := m.backupDB(ctx, site, repo.LocalPath, localEnv, tag, siteDir); err != nil {
			return 0, err
		}

		// apply retention policy and prune
		if err := m.forgetPrune(ctx, repo.LocalPath, localEnv); err != nil {
			logger.Warn("Backup: local forget/prune failed for site %d: %v", site.ID, err)
			retentionErr = errors.Join(retentionErr, fmt.Errorf("local: %w", err))
		}
		backupType = models.BackupTypeLocal
		destinations |= models.BackupDestinationLocal
	}

	// if S3 backup is enabled and configured, run restic backup for the file tree and DB dump
	if repo.S3Enabled && s3 != nil {
		s3Repo := s3RepoURL(s3.endpoint, s3.bucket, site.Name)
		s3Env := resticEnv(repo.RepoPassword, s3)
		logger.Debug("Backup: starting S3 backup for site %d (%s)", site.ID, site.Name)
		if err := initRepo(ctx, s3Repo, s3Env); err != nil {
			return 0, err
		}
		sz, err := m.backupFiles(ctx, s3Repo, s3Env, includePaths, excludePaths, tag)
		if err != nil {
			return 0, err
		}
		totalSize += sz
		if err := m.backupDB(ctx, site, s3Repo, s3Env, tag, siteDir); err != nil {
			return 0, err
		}

		// apply retention policy and prune
		if err := m.forgetPrune(ctx, s3Repo, s3Env); err != nil {
			logger.Warn("Backup: S3 forget/prune failed for site %d: %v", site.ID, err)
			retentionErr = errors.Join(retentionErr, fmt.Errorf("S3: %w", err))
		}
		destinations |= models.BackupDestinationS3
		if backupType == 0 {
			backupType = models.BackupTypeS3
		}
	}

	// fetch the site's domains to store with the backup record
	siteDomains, err := db.GetDomainsBySite(m.db, site.ID)
	if err != nil {
		logger.Warn("CreateFinalBackup: failed to fetch domains for site %d: %v", site.ID, err)
	}
	var domainList []string
	for _, d := range siteDomains {
		domainList = append(domainList, d.Domain)
	}

	// record the completed backup in the database
	b := &models.Backup{
		SiteID:       site.ID,
		SnapshotID:   tag,
		Label:        label,
		BackupType:   backupType,
		Destinations: destinations,
		SizeBytes:    totalSize,
		Domains:      domainList,
	}
	id, err := db.CreateBackup(m.db, b)
	if err != nil {
		return 0, err
	}

	if retentionErr != nil {
		_ = db.SetBackupError(m.db, site.ID, fmt.Sprintf("Backup snapshots saved. Retention warning: %v", retentionErr))
	} else {
		_ = db.ClearBackupError(m.db, site.ID)
	}

	// bring the record list in line with what survived the retention prune
	m.reconcileBackupRecords(ctx, site, repo, s3)

	logger.Debug("Backup: completed %s for site %s (id=%d, size=%d)", tag, site.Name, id, totalSize)
	return id, nil
}

// backupFiles runs restic backup for the site's file tree and returns bytes added
func (m *Manager) backupFiles(ctx context.Context, repoPath string, env, paths, excludes []string, tag string) (int64, error) {

	// build the restic backup command with the given include and exclude paths
	args := []string{"-r", repoPath, "backup", "--json", "--tag", tag}
	for _, ex := range excludes {
		args = append(args, "--exclude", ex)
	}
	args = append(args, paths...)

	// run the restic backup command
	cmd := exec.CommandContext(ctx, resticBin, args...)
	cmd.Env = env

	// Parse the summary without forwarding subprocess diagnostics.
	out, err := cmd.Output()
	if err != nil {
		return 0, fmt.Errorf("restic backup files: %w", err)
	}

	// restic --json outputs one JSON object per line; the last is the summary
	var summary struct {
		DataAdded int64 `json:"data_added"`
	}
	lines := bytes.Split(bytes.TrimSpace(out), []byte("\n"))
	if len(lines) > 0 {
		_ = json.Unmarshal(lines[len(lines)-1], &summary)
	}

	logger.Debug("backupFiles: %d bytes added", summary.DataAdded)
	return summary.DataAdded, nil
}

// backupDB pipes mysqldump from the MariaDB container directly into
// restic backup --stdin, storing it as db_dump.sql in the snapshot
func (m *Manager) backupDB(ctx context.Context, site *models.Site, repoPath string, env []string, tag, siteDir string) error {

	// only sites with a MariaDB container need a DB backup
	if !modules.TypeModule(site.SiteType).HasDatabase() {
		logger.Debug("backupDB: skipping non-PHP site %s", site.Name)
		return nil
	}

	// read DB credentials from the site's .env file
	dbName, err := readEnvValue(filepath.Join(siteDir, ".env"), "DB_NAME")
	if err != nil {
		return fmt.Errorf("backupDB: DB_NAME: %w", err)
	}
	rootPass, err := readEnvValue(filepath.Join(siteDir, ".env"), "DB_ROOT_PASS")
	if err != nil {
		return fmt.Errorf("backupDB: DB_ROOT_PASS: %w", err)
	}

	// set up restic to receive the dump on stdin
	resticCmd := exec.CommandContext(ctx, resticBin,
		"-r", repoPath, "backup",
		"--stdin", "--stdin-filename", "db_dump.sql",
		"--tag", tag,
	)
	resticCmd.Env = env

	// stream mysqldump from the MariaDB container via podman exec CLI;
	// CONTAINER_HOST points the CLI at the correct socket
	dbContainer := podman.ContainerName(site.Name, "db")
	dumpCmd := exec.CommandContext(ctx, "podman",
		"exec", "--user=mysql", "-e", "MYSQL_PWD", dbContainer,
		"sh", "-c",
		// the schema name is a positional arg, never interpolated into the script
		`dump=mariadb-dump; command -v "$dump" >/dev/null || dump=mysqldump; exec "$dump" -uroot --single-transaction --quick --routines "$1"`,
		"sh",
		dbName,
	)
	// MYSQL_PWD passed via -e (name only) so the password is in neither the host
	// nor the container process list (it lives only in this command's env)
	dumpCmd.Env = append(withoutInstanceKey(os.Environ()), "CONTAINER_HOST=unix://"+m.podmanSock, "MYSQL_PWD="+rootPass)

	// connect: dumpCmd.Stdout → resticCmd.Stdin
	dumpPipe, err := dumpCmd.StdoutPipe()
	if err != nil {
		return fmt.Errorf("backupDB: stdout pipe: %w", err)
	}
	resticCmd.Stdin = dumpPipe
	defer dumpPipe.Close()

	logger.Debug("backupDB: starting DB stream to restic for site %s", site.Name)

	// start the dump command first
	if err := dumpCmd.Start(); err != nil {
		return fmt.Errorf("backupDB: start mysqldump: %w", err)
	}

	// then start the restic command to read from the dump's stdout
	if err := resticCmd.Run(); err != nil {
		// Restic can leave the dump blocked on a full pipe after an upload
		// fails. Terminate the producer before reaping it.
		_ = dumpPipe.Close()
		_ = dumpCmd.Process.Kill()
		_ = dumpCmd.Wait()
		return fmt.Errorf("backupDB: restic: %w", err)
	}

	// wait for the dump command to finish and check for errors
	if err := dumpCmd.Wait(); err != nil {
		return fmt.Errorf("backupDB: mysqldump wait: %w", err)
	}

	logger.Debug("backupDB: DB snapshot complete for site %s", site.Name)
	return nil
}

// Restore restores a site from the snapshot identified by the given Backup
// record. Nginx serves the maintenance page for the duration.
func (m *Manager) Restore(ctx context.Context, site *models.Site, backup *models.Backup) (err error) {

	hasDB := modules.TypeModule(site.SiteType).HasDatabase()
	sourceBackup, err := m.resolveBackupSnapshots(ctx, site, backup, hasDB)
	if err != nil {
		return fmt.Errorf("restore: %w", err)
	}

	// setup the site directory string
	siteDir := filepath.Join(m.appPath, "sites", site.Name)

	restore, err := newSiteRestore(siteDir)
	if err != nil {
		return err
	}
	preparing := true
	defer func() {
		if preparing {
			restore.root.Close()
			os.RemoveAll(restore.dir)
		}
	}()

	source := filepath.Join(siteDir, "html")
	target := filepath.Join(restore.dir, "snapshot")
	cmd := exec.CommandContext(ctx, resticBin, "-r", sourceBackup.repo, "restore", sourceBackup.files, "--target", target, "--include", source, "--verify")
	cmd.Env = sourceBackup.env
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("stage Restic files: %w", err)
	}
	stagedHTML := filepath.Join(target, source)
	if info, err := os.Lstat(stagedHTML); err != nil || !info.IsDir() {
		return fmt.Errorf("snapshot does not contain the site's html directory")
	}

	m.prepareStagedHTML(stagedHTML, site.ID)

	stagedSQL := filepath.Join(restore.dir, "incoming.sql")
	if hasDB {
		if err := stageResticDB(ctx, sourceBackup.repo, sourceBackup.env, sourceBackup.database, stagedSQL); err != nil {
			return err
		}
	}

	if err := m.startSiteRestore(ctx, site, siteDir); err != nil {
		return fmt.Errorf("restore: enable maintenance: %w", err)
	}
	preparing = false
	defer m.finishSiteRestore(ctx, site, siteDir, restore, &err)
	if hasDB {
		if err := m.saveRestoreDatabase(ctx, site, restore); err != nil {
			return fmt.Errorf("save previous database: %w", err)
		}
	}
	if err := restore.replaceHTML(stagedHTML, false); err != nil {
		return fmt.Errorf("replace html: %w", err)
	}
	if hasDB {
		if err := m.applyStagedSQL(ctx, site, siteDir, stagedSQL, restore, true, true); err != nil {
			return fmt.Errorf("restore database: %w", err)
		}
	}

	m.notifySiteChanged(site.ID)
	logger.Debug("Restore: completed for site %s from tag %s", site.Name, backup.SnapshotID)
	return nil
}

// IsRestoring returns true if a restore, import or push is currently in progress for the given site ID
func (m *Manager) IsRestoring(siteID int64) bool {
	return m.restoreClaimed(siteID)
}

// ImportError returns the error from the last failed import onto the given
// site ID, or "" when the last import succeeded or none has run
func (m *Manager) ImportError(siteID int64) string {
	if v, ok := m.importErrs.Load(siteID); ok {
		return v.(string)
	}
	return ""
}

// stageResticDB reads the complete database snapshot before any live database is cleared.
func stageResticDB(ctx context.Context, repoPath string, env []string, snapID, path string) error {
	budget, err := newExtractBudget(filepath.Dir(path))
	if err != nil {
		return err
	}
	f, err := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		return err
	}
	cmd := exec.CommandContext(ctx, resticBin, "-r", repoPath, "dump", snapID, "db_dump.sql")
	cmd.Env = env
	cmd.Stdout = budgetWriter{w: f, b: budget}
	if err := errors.Join(cmd.Run(), f.Close()); err != nil {
		return fmt.Errorf("stage Restic database: %w", err)
	}
	return nil
}

// findSnapshot queries the restic repo for the snapshot matching the tag and
// kind ("files" or "db"). The DB snapshot is identified by having a single
// path entry of "db_dump.sql"; the file snapshot has directory paths.
func (m *Manager) findSnapshot(ctx context.Context, repoPath string, env []string, tag, kind string) (string, error) {
	snapshots, err := listResticSnapshots(ctx, repoPath, env)
	if err != nil {
		return "", err
	}
	return snapshotID(snapshots, tag, kind)
}

type resticSnapshot struct {
	ID    string   `json:"id"`
	Tags  []string `json:"tags"`
	Paths []string `json:"paths"`
}

// listResticSnapshots reads the full listing because Restic tag filtering can
// miss stdin snapshots. Callers match the backup tag against the returned tags.
func listResticSnapshots(ctx context.Context, repoPath string, env []string) ([]resticSnapshot, error) {
	cmd := exec.CommandContext(ctx, resticBin, "-r", repoPath, "snapshots", "--json")
	cmd.Env = env
	out, err := cmd.Output()
	if err != nil {
		return nil, fmt.Errorf("restic snapshots: %w", err)
	}
	var snapshots []resticSnapshot
	if err := json.Unmarshal(out, &snapshots); err != nil {
		return nil, fmt.Errorf("parse Restic snapshots: %w", err)
	}
	if snapshots == nil {
		return nil, errors.New("Restic snapshot listing must be a JSON array")
	}
	return snapshots, nil
}

func snapshotID(snapshots []resticSnapshot, tag, kind string) (string, error) {
	for _, snapshot := range snapshots {
		if !slices.Contains(snapshot.Tags, tag) {
			continue
		}
		isDB := len(snapshot.Paths) == 1 &&
			(snapshot.Paths[0] == "db_dump.sql" || snapshot.Paths[0] == "/db_dump.sql")
		if (kind == "db" && isDB) || (kind == "files" && !isDB) {
			if !validDRSnapshotID(snapshot.ID) {
				return "", fmt.Errorf("invalid %s snapshot ID for tag %s", kind, tag)
			}
			return snapshot.ID, nil
		}
	}
	return "", fmt.Errorf("no %s snapshot for tag %s", kind, tag)
}

type backupSnapshots struct {
	repo     string
	env      []string
	files    string
	database string
}

// resolveBackupSnapshots checks the recorded destination first and falls back
// to the other configured repository. A site's files and DB must come from
// the same destination.
func (m *Manager) resolveBackupSnapshots(ctx context.Context, site *models.Site, backup *models.Backup, hasDB bool) (backupSnapshots, error) {
	repo, err := db.GetBackupRepo(m.db, site.ID)
	if err != nil {
		return backupSnapshots{}, fmt.Errorf("load backup repository: %w", err)
	}
	if repo == nil {
		return backupSnapshots{}, fmt.Errorf("no backup repository configured for site %s", site.Name)
	}
	destinations := [2]int{models.BackupTypeLocal, models.BackupTypeS3}
	switch backup.BackupType {
	case models.BackupTypeLocal:
	case models.BackupTypeS3:
		destinations[0], destinations[1] = destinations[1], destinations[0]
	default:
		return backupSnapshots{}, fmt.Errorf("unknown backup type %d", backup.BackupType)
	}
	var lookupErr error
	for _, destination := range destinations {
		if ctx.Err() != nil {
			return backupSnapshots{}, ctx.Err()
		}
		source, err := m.lookupBackupSnapshots(ctx, site, repo, backup.SnapshotID, destination, hasDB)
		if err == nil {
			return source, nil
		}
		lookupErr = errors.Join(lookupErr, err)
	}
	return backupSnapshots{}, lookupErr
}

func (m *Manager) lookupBackupSnapshots(ctx context.Context, site *models.Site, repo *models.BackupRepo, tag string, destination int, hasDB bool) (backupSnapshots, error) {
	label := "local"
	path := repo.LocalPath
	var s3 *s3Config
	if destination == models.BackupTypeS3 {
		label = "S3"
		var err error
		s3, err = m.loadS3Config()
		if err != nil {
			return backupSnapshots{}, fmt.Errorf("load S3 backup settings: %w", err)
		}
		if s3 == nil {
			return backupSnapshots{}, errors.New("S3 backup repository is not configured")
		}
		path = s3RepoURL(s3.endpoint, s3.bucket, site.Name)
	}
	if path == "" {
		return backupSnapshots{}, errors.New("local backup repository is not configured")
	}
	source := backupSnapshots{repo: path, env: resticEnv(repo.RepoPassword, s3)}
	snapshots, err := listResticSnapshots(ctx, source.repo, source.env)
	if err == nil {
		source.files, err = snapshotID(snapshots, tag, "files")
	}
	if err == nil && hasDB {
		source.database, err = snapshotID(snapshots, tag, "db")
	}
	if err != nil {
		return backupSnapshots{}, fmt.Errorf("%s backup: %w", label, err)
	}
	return source, nil
}

// forgetPrune applies the configured retention policy and prunes unreachable data
func (m *Manager) forgetPrune(ctx context.Context, repoPath string, env []string) error {

	// clear any stale locks before pruning
	unlockCmd := exec.CommandContext(ctx, resticBin, "-r", repoPath, "unlock")
	unlockCmd.Env = env
	_ = unlockCmd.Run()

	// get the retention policy from settings
	retainDays, err := db.GetSetting(m.db, "backup_retain_days")
	if err != nil || retainDays == "" {
		retainDays = "30"
	}

	// set up the restic forget command with --keep-within to apply the retention policy, and --prune to remove unreachable data
	cmd := exec.CommandContext(ctx, resticBin,
		"-r", repoPath, "forget",
		"--keep-within", retainDays+"d",
		"--prune",
	)
	cmd.Env = env

	// capture stderr for error reporting
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("restic forget: %w", err)
	}

	logger.Debug("forgetPrune: pruned repository with %sd retention", retainDays)
	return nil
}

// snapshotTags returns the set of run tags still present in a restic repo
func (m *Manager) snapshotTags(ctx context.Context, repoPath string, env []string) (map[string]bool, error) {
	snapshots, err := listResticSnapshots(ctx, repoPath, env)
	if err != nil {
		return nil, err
	}
	tags := make(map[string]bool)
	for _, snapshot := range snapshots {
		for _, tag := range snapshot.Tags {
			tags[tag] = true
		}
	}
	return tags, nil
}

// reconcileBackupRecords removes backup records whose restic snapshots no
// longer exist, keeping the record list in step with the retention policy
func (m *Manager) reconcileBackupRecords(ctx context.Context, site *models.Site, repo *models.BackupRepo, s3 *s3Config) {

	// union of surviving tags across every enabled repo
	tags := make(map[string]bool)
	var checked models.BackupDestinations

	// collect surviving tags from the local repo
	if repo.LocalEnabled {
		t, err := m.snapshotTags(ctx, repo.LocalPath, resticEnv(repo.RepoPassword, nil))
		if err != nil {
			logger.Warn("reconcileBackupRecords: local snapshots for site %d: %v", site.ID, err)
		} else {
			checked |= models.BackupDestinationLocal
			for k := range t {
				tags[k] = true
			}
		}
	}

	// collect surviving tags from the S3 repo
	if repo.S3Enabled && s3 != nil {
		t, err := m.snapshotTags(ctx, s3RepoURL(s3.endpoint, s3.bucket, site.Name), resticEnv(repo.RepoPassword, s3))
		if err != nil {
			logger.Warn("reconcileBackupRecords: S3 snapshots for site %d: %v", site.ID, err)
		} else {
			checked |= models.BackupDestinationS3
			for k := range t {
				tags[k] = true
			}
		}
	}

	if checked == 0 {
		return
	}

	// pull the current record list to compare against
	backups, err := db.ListBackups(m.db, site.ID)
	if err != nil {
		logger.Warn("reconcileBackupRecords: list backups for site %d: %v", site.ID, err)
		return
	}

	// drop any record with no surviving snapshot behind it
	for _, b := range backups {
		if tags[b.SnapshotID] {
			continue
		}

		possible := b.Destinations
		if possible == 0 {
			// Old local records could also have an S3 copy. Old S3 records
			// were written only when the run had no local copy.
			possible = models.BackupDestinationS3
			if b.BackupType != models.BackupTypeS3 {
				possible |= models.BackupDestinationLocal
			}
		}
		if possible&^checked != 0 {
			continue
		}
		if err := db.DeleteBackup(m.db, b.ID); err != nil {
			logger.Warn("reconcileBackupRecords: delete record %d: %v", b.ID, err)
			continue
		}
		logger.Debug("reconcileBackupRecords: removed orphaned record %d (%s) for site %d", b.ID, b.SnapshotID, site.ID)
	}
}

// EnsureRepo is the exported wrapper used by the HTTP handlers to initialise
// a site's repo record without triggering a full backup
func (m *Manager) EnsureRepo(ctx context.Context, site *models.Site) (*models.BackupRepo, error) {
	return m.ensureRepo(ctx, site)
}

// DeleteSnapshot removes the restic snapshots for a backup from all configured
// repos. The DB record deletion is handled by the calling handler.
func (m *Manager) DeleteSnapshot(ctx context.Context, site *models.Site, b *models.Backup) error {

	if backupTag := b.SnapshotID; strings.TrimSpace(backupTag) == "" {
		return errors.New("delete backup: empty snapshot tag")
	}
	repo, err := db.GetBackupRepo(m.db, site.ID)
	if err != nil {
		return fmt.Errorf("delete backup: load repository: %w", err)
	}
	if repo == nil {
		return errors.New("delete backup: no repository configured")
	}

	local := repo.LocalEnabled || b.BackupType == models.BackupTypeLocal
	remote := repo.S3Enabled || b.BackupType == models.BackupTypeS3
	if !local && !remote {
		return errors.New("delete backup: no snapshot destination")
	}
	if local && repo.LocalPath == "" {
		return errors.New("delete backup: local repository path is missing")
	}
	var s3 *s3Config
	if remote {
		s3, err = m.loadS3Config()
		if err != nil {
			return fmt.Errorf("delete backup: load S3 settings: %w", err)
		}
		if s3 == nil {
			return errors.New("delete backup: S3 repository is not configured")
		}
	}

	forget := func(repoPath string, env []string) error {
		unlock := exec.CommandContext(ctx, resticBin, "-r", repoPath, "unlock")
		unlock.Env = env
		_ = unlock.Run()

		snapshots, err := listResticSnapshots(ctx, repoPath, env)
		if err != nil {
			return err
		}
		var ids []string
		for _, snapshot := range snapshots {
			if !slices.Contains(snapshot.Tags, b.SnapshotID) {
				continue
			}
			if !validDRSnapshotID(snapshot.ID) {
				return errors.New("invalid snapshot ID in Restic listing")
			}
			ids = append(ids, snapshot.ID)
		}
		if len(ids) == 0 {
			return nil
		}
		args := append([]string{"-r", repoPath, "forget", "--prune"}, ids...)
		cmd := exec.CommandContext(ctx, resticBin, args...)
		cmd.Env = env
		if err := cmd.Run(); err != nil {
			return fmt.Errorf("restic forget: %w", err)
		}
		return nil
	}

	if local {
		if err := forget(repo.LocalPath, resticEnv(repo.RepoPassword, nil)); err != nil {
			return fmt.Errorf("delete local backup: %w", err)
		}
	}
	if remote {
		path := s3RepoURL(s3.endpoint, s3.bucket, site.Name)
		if err := forget(path, resticEnv(repo.RepoPassword, s3)); err != nil {
			return fmt.Errorf("delete S3 backup: %w", err)
		}
	}

	logger.Debug("DeleteSnapshot: removed snapshots for tag %s", b.SnapshotID)
	return nil
}

// Export streams a complete site backup as a gzip-compressed tar archive to w.
// The archive contains the full file tree from the files snapshot plus the
// database dump extracted from the DB snapshot, giving the caller a single
// self-contained archive restorable without restic.
func (m *Manager) Export(ctx context.Context, site *models.Site, backup *models.Backup, w io.Writer) error {

	source, err := m.resolveBackupSnapshots(ctx, site, backup, modules.TypeModule(site.SiteType).HasDatabase())
	if err != nil {
		return fmt.Errorf("export: %w", err)
	}
	return m.exportSiteSnapshots(ctx, site, backup, source.repo, source.env, source.files, source.database, filepath.Join(m.appPath, "sites", site.Name), w, nil)
}

func (m *Manager) exportSiteSnapshots(ctx context.Context, site *models.Site, backup *models.Backup, repoPath string, env []string, fileSnapID, dbSnapID, archiveRoot string, w io.Writer, beforeStream func() error) error {

	logger.Debug("Export: fileSnapID=%q", fileSnapID)

	// restore the file snapshot to a temp directory — avoids relying on
	// restic's --archive tar flag which is not available in all versions
	tmpDir, err := os.MkdirTemp(resticTmpDir, "podnest-export-*")
	if err != nil {
		return fmt.Errorf("export: create temp dir: %w", err)
	}
	defer os.RemoveAll(tmpDir)

	// setup the command to restore the file snapshot
	restoreCmd := exec.CommandContext(ctx, resticBin,
		"-r", repoPath, "restore", fileSnapID,
		"--target", tmpDir,
		"--exclude", "*/nginx/cache/*",
	)
	restoreCmd.Env = env

	// run the restic restore command
	if err := restoreCmd.Run(); err != nil {
		return fmt.Errorf("export: restic restore: %w", err)
	}

	// restic restores to tmpDir + original absolute path, e.g.
	// tmpDir/home/sites/sites/testsite/html/...
	siteRestoreDir := filepath.Join(tmpDir, archiveRoot)

	info, err := os.Lstat(siteRestoreDir)
	if err != nil {
		return fmt.Errorf("export: locate restored site: %w", err)
	}
	if !info.IsDir() {
		return errors.New("export: restored site path is not a directory")
	}

	// Stage the complete SQL dump on disk before writing any archive bytes.
	var spill *os.File
	var dumpSize int64
	if dbSnapID != "" {
		spill, err = os.CreateTemp(tmpDir, "podnest-dbdump-*.sql")
		if err != nil {
			return fmt.Errorf("export: create db spill: %w", err)
		}
		defer spill.Close()
		dbCmd := exec.CommandContext(ctx, resticBin, "-r", repoPath, "dump", dbSnapID, "db_dump.sql")
		dbCmd.Env = env
		dbCmd.Stdout = spill
		if err := dbCmd.Run(); err != nil {
			return fmt.Errorf("export: restic dump db: %w", err)
		}
		info, err := spill.Stat()
		if err != nil {
			return fmt.Errorf("export: stat db spill: %w", err)
		}
		dumpSize = info.Size()
		if _, err := spill.Seek(0, io.SeekStart); err != nil {
			return fmt.Errorf("export: rewind db spill: %w", err)
		}
	}
	if err := ctx.Err(); err != nil {
		return err
	}
	if beforeStream != nil {
		if err := beforeStream(); err != nil {
			return err
		}
	}

	// staging succeeded — signal the caller that headers may now be written
	if h, ok := w.(interface{ ExportReady() }); ok {
		h.ExportReady()
	}

	// wrap the response writer in gzip then tar
	gz := gzip.NewWriter(w)
	tw := tar.NewWriter(gz)

	// walk the restored site directory and emit each entry into the tar stream
	err = filepath.Walk(siteRestoreDir, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}

		// get the path relative to the site root for clean archive entries
		rel, err := filepath.Rel(siteRestoreDir, path)
		if err != nil {
			return fmt.Errorf("export: rel path: %w", err)
		}

		// The destination keeps its own Podnest environment during import.
		// Avoid duplicating the source site's managed credentials in the download.
		if rel == ".env" {
			if info.IsDir() {
				return filepath.SkipDir
			}
			return nil
		}

		// build the tar header from the file's metadata
		hdr, err := tar.FileInfoHeader(info, "")
		if err != nil {
			return fmt.Errorf("export: tar header for %s: %w", rel, err)
		}
		hdr.Name = rel

		// write the header for this file into the tar stream
		if err := tw.WriteHeader(hdr); err != nil {
			return fmt.Errorf("export: write header %s: %w", rel, err)
		}

		// copy regular file contents into the tar stream
		if info.Mode().IsRegular() {
			f, err := os.Open(path)
			if err != nil {
				return fmt.Errorf("export: open %s: %w", rel, err)
			}
			defer f.Close()
			if _, err := io.Copy(tw, f); err != nil {
				return fmt.Errorf("export: write %s: %w", rel, err)
			}
		}

		return nil
	})
	if err != nil {
		return fmt.Errorf("export: walk restore dir: %w", err)
	}

	if spill != nil {
		// write db_dump.sql as a top-level entry in the archive
		if err := tw.WriteHeader(&tar.Header{
			Name:    "db_dump.sql",
			Size:    dumpSize,
			Mode:    0644,
			ModTime: backup.Created,
		}); err != nil {
			return fmt.Errorf("export: write db header: %w", err)
		}
		if _, err := io.Copy(tw, spill); err != nil {
			return fmt.Errorf("export: write db entry: %w", err)
		}
	}

	// write manifest.json with the site's domains for use during import restore
	if len(backup.Domains) > 0 {

		// setup the manifest's data as JSON containing the backup's domains
		manifestData, err := json.Marshal(map[string]any{
			"domains": backup.Domains,
		})
		if err == nil {

			// write manifest.json as a top-level entry in the archive
			if err := tw.WriteHeader(&tar.Header{
				Name:    "manifest.json",
				Size:    int64(len(manifestData)),
				Mode:    0644,
				ModTime: backup.Created,
			}); err != nil {
				return fmt.Errorf("export: write manifest header: %w", err)
			}
			if _, err := tw.Write(manifestData); err != nil {
				return fmt.Errorf("export: write manifest: %w", err)
			}
		}
	}

	// flush tar and gzip writers to ensure all data reaches the response writer
	if err := tw.Close(); err != nil {
		return fmt.Errorf("export: close tar: %w", err)
	}
	if err := gz.Close(); err != nil {
		return fmt.Errorf("export: close gzip: %w", err)
	}

	logger.Debug("Export: completed archive for site %s backup %d", site.Name, backup.ID)
	return nil
}

// CreateFinalBackup creates a complete tar.gz archive of the site immediately
// before deletion. If S3 is configured the archive is uploaded directly;
// otherwise the open temp file is returned for the caller to stream to the
// browser — the caller owns closing and removing it.
// Returns a human-readable destination label and the archive file when S3 is
// not configured (nil file when uploaded to S3).
func (m *Manager) CreateFinalBackup(ctx context.Context, site *models.Site) (dest string, archive *os.File, err error) {

	// generate a filename with the site name and timestamp for either S3 key or browser download
	now := time.Now().UTC()
	filename := fmt.Sprintf("%s_final_%s.tar.gz", site.Name, now.Format("20060102-150405"))

	// load S3 config to determine whether to upload or return bytes
	s3, err := m.loadS3Config()
	if err != nil {
		return "", nil, fmt.Errorf("CreateFinalBackup: load s3 config: %w", err)
	}

	// make sure there's a repo
	repo, err := m.ensureRepo(ctx, site)
	if err != nil {
		return "", nil, fmt.Errorf("CreateFinalBackup: ensure repo: %w", err)
	}

	// generate a unique tag
	tagBytes := make([]byte, 8)
	if _, err := rand.Read(tagBytes); err != nil {
		return "", nil, fmt.Errorf("CreateFinalBackup: generate tag: %w", err)
	}
	tag := "podnest-final-" + hex.EncodeToString(tagBytes)

	// setup the paths to include and exclude
	siteDir := filepath.Join(m.appPath, "sites", site.Name)
	includePaths := []string{
		filepath.Join(siteDir, "html"),
		filepath.Join(siteDir, "nginx"),
		filepath.Join(siteDir, "php-fpm"),
		filepath.Join(siteDir, "redis"),
		filepath.Join(siteDir, ".env"),
	}
	excludePaths := []string{
		filepath.Join(siteDir, "nginx", "cache"),
		filepath.Join(siteDir, "db"),
	}

	// force S3 when globally configured, regardless of per-site repo settings
	var repoPath string
	var repoEnv []string

	// if S3 is configured, use it as the primary repo for the backup; otherwise fall back to local
	if s3 != nil {
		repoPath = s3RepoURL(s3.endpoint, s3.bucket, site.Name)
		repoEnv = resticEnv(repo.RepoPassword, s3)
		if err := initRepo(ctx, repoPath, repoEnv); err != nil {
			return "", nil, fmt.Errorf("CreateFinalBackup: init s3 repo: %w", err)
		}
	} else {
		// fall back to local repo so Export has a snapshot to work from
		repoPath = repo.LocalPath
		repoEnv = resticEnv(repo.RepoPassword, nil)
		if err := os.MkdirAll(repoPath, 0750); err != nil {
			return "", nil, fmt.Errorf("CreateFinalBackup: create local repo dir: %w", err)
		}
		if err := initRepo(ctx, repoPath, repoEnv); err != nil {
			return "", nil, fmt.Errorf("CreateFinalBackup: init local repo: %w", err)
		}
	}

	// backup the files
	if _, err := m.backupFiles(ctx, repoPath, repoEnv, includePaths, excludePaths, tag); err != nil {
		return "", nil, fmt.Errorf("CreateFinalBackup: backup files: %w", err)
	}

	// backup the DB if the site has a database container
	if err := m.backupDB(ctx, site, repoPath, repoEnv, tag, siteDir); err != nil {
		return "", nil, fmt.Errorf("CreateFinalBackup: backup db: %w", err)
	}

	// fetch the site's domains to store with the backup record
	siteDomains, err := db.GetDomainsBySite(m.db, site.ID)
	if err != nil {
		logger.Warn("CreateFinalBackup: failed to fetch domains for site %d: %v", site.ID, err)
	}
	var domainList []string
	for _, d := range siteDomains {
		domainList = append(domainList, d.Domain)
	}

	// Record the single repository used for the final backup.
	backupType, destination := models.BackupTypeLocal, models.BackupDestinationLocal
	if s3 != nil {
		backupType, destination = models.BackupTypeS3, models.BackupDestinationS3
	}
	b := &models.Backup{
		SiteID:       site.ID,
		SnapshotID:   tag,
		Label:        "final",
		BackupType:   backupType,
		Destinations: destination,
		Domains:      domainList,
	}
	bid, err := db.CreateBackup(m.db, b)
	if err != nil {
		return "", nil, fmt.Errorf("CreateFinalBackup: record backup: %w", err)
	}

	// re-query the backup to get all fields populated
	stored, err := db.GetBackup(m.db, bid)
	if err != nil || stored == nil {
		return "", nil, fmt.Errorf("CreateFinalBackup: get backup record: %w", err)
	}

	// spill the export to a temp file — a full site archive must never be
	// materialised in RAM
	tmp, err := os.CreateTemp(resticTmpDir, "podnest-final-*.tar.gz")
	if err != nil {
		return "", nil, fmt.Errorf("CreateFinalBackup: create temp file: %w", err)
	}
	cleanup := func() {
		tmp.Close()
		os.Remove(tmp.Name())
	}

	if err := m.Export(ctx, site, stored, tmp); err != nil {
		cleanup()
		return "", nil, fmt.Errorf("CreateFinalBackup: export: %w", err)
	}

	size, err := tmp.Seek(0, io.SeekEnd)
	if err != nil {
		cleanup()
		return "", nil, fmt.Errorf("CreateFinalBackup: size archive: %w", err)
	}
	if _, err := tmp.Seek(0, io.SeekStart); err != nil {
		cleanup()
		return "", nil, fmt.Errorf("CreateFinalBackup: rewind archive: %w", err)
	}

	// if S3 is configured, upload the archive there; otherwise hand the open
	// file back for the caller to stream to the browser
	if s3 != nil {
		defer cleanup()
		key := site.Name + "/" + filename
		if err := s3PutObject(ctx, s3, key, tmp, size); err != nil {
			return "", nil, fmt.Errorf("CreateFinalBackup: s3 upload: %w", err)
		}
		logger.Debug("CreateFinalBackup: uploaded %s to S3 bucket %s", key, s3.bucket)
		return "s3:" + s3.bucket + "/" + key, nil, nil
	}

	logger.Debug("CreateFinalBackup: returning archive %s for browser download", filename)
	return "browser:" + filename, tmp, nil
}

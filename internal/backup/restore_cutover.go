// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package backup

import (
	"compress/gzip"
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"time"

	"podnest/internal/db"
	"podnest/internal/fileutil"
	"podnest/internal/logger"
	"podnest/internal/models"
	"podnest/internal/podman"
)

// siteRestore keeps the old web tree entries and a database dump until the
// staged replacement succeeds. The web root inode stays put for bind mounts.
type siteRestore struct {
	dir       string
	root      *os.Root
	moved     []string
	installed []string
	database  bool
}

func newSiteRestore(siteDir string) (*siteRestore, error) {
	dir, err := os.MkdirTemp(siteDir, ".restore-")
	if err != nil {
		return nil, err
	}
	root, err := os.OpenRoot(siteDir)
	if err != nil {
		os.RemoveAll(dir)
		return nil, err
	}
	if _, err := root.Lstat(filepath.Join("nginx", "conf.d", maintConfName)); !errors.Is(err, os.ErrNotExist) {
		root.Close()
		os.RemoveAll(dir)
		if err != nil {
			return nil, err
		}
		return nil, errors.New("previous maintenance is still active; resolve it before retrying restore")
	}

	return &siteRestore{dir: dir, root: root}, nil
}

func (s *siteRestore) replaceHTML(staged string, allowConfig bool) error {
	relative, err := filepath.Rel(filepath.Dir(s.dir), staged)
	if err != nil {
		return err
	}
	replacement, err := os.ReadDir(staged)
	if err != nil {
		return err
	}
	current, err := os.ReadDir(filepath.Join(filepath.Dir(s.dir), "html"))
	if err != nil {
		return err
	}
	previous := filepath.Join(filepath.Base(s.dir), "previous-html")
	if err := s.root.Mkdir(previous, 0700); err != nil {
		return err
	}
	replaceConfig := false
	for _, entry := range replacement {
		if allowConfig && entry.Name() == "wp-config.php" && entry.Type().IsRegular() {
			replaceConfig = true
		}
	}
	preserve := func(name string) bool {
		return htmlPreserved(name) && (name != "wp-config.php" || !replaceConfig)
	}

	for _, entry := range current {
		name := entry.Name()
		if preserve(name) && entry.Type().IsRegular() {
			continue
		}
		if err := s.root.Rename(filepath.Join("html", name), filepath.Join(previous, name)); err != nil {
			return err
		}
		s.moved = append(s.moved, name)
	}
	for _, entry := range replacement {
		name := entry.Name()
		if preserve(name) {
			continue
		}
		if err := s.root.Rename(filepath.Join(relative, name), filepath.Join("html", name)); err != nil {
			return err
		}
		s.installed = append(s.installed, name)
	}
	return nil
}

func (m *Manager) prepareStagedHTML(path string, siteID int64) {
	cred, err := db.GetSFTPCredBySite(m.db, siteID)
	if err != nil || cred == nil {
		logger.Warn("restore: SFTP credential unavailable for site %d", siteID)
		return
	}
	fileutil.ChownTree(path, cred.UID)
}

func (m *Manager) saveRestoreDatabase(ctx context.Context, site *models.Site, restore *siteRestore) error {
	budget, err := newExtractBudget(restore.dir)
	if err != nil {
		return err
	}
	f, err := os.OpenFile(filepath.Join(restore.dir, "previous.sql.gz"), os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		return err
	}
	return errors.Join(m.DumpDB(ctx, site, budgetWriter{w: f, b: budget}), f.Close())
}

func (m *Manager) rollBackSiteRestore(ctx context.Context, site *models.Site, siteDir string, restore *siteRestore) error {
	var failure error
	for _, name := range restore.installed {
		failure = errors.Join(failure, restore.root.RemoveAll(filepath.Join("html", name)))
	}
	for _, name := range restore.moved {
		previous := filepath.Join(filepath.Base(restore.dir), "previous-html", name)
		failure = errors.Join(failure, restore.root.Rename(previous, filepath.Join("html", name)))
	}
	if restore.database {
		failure = errors.Join(failure, m.restorePreviousDatabase(ctx, site, siteDir, restore.dir))
	}
	return failure
}

func (m *Manager) restorePreviousDatabase(ctx context.Context, site *models.Site, siteDir, dir string) error {
	f, err := os.Open(filepath.Join(dir, "previous.sql.gz"))
	if err != nil {
		return err
	}
	defer f.Close()
	dump, err := gzip.NewReader(f)
	if err != nil {
		return err
	}
	defer dump.Close()
	database, rootPassword, err := restoreDBCredentials(siteDir)
	if err != nil {
		return err
	}
	if err := m.clearSchema(ctx, site, database, rootPassword, true); err != nil {
		return err
	}
	return m.runRestoreSQL(ctx, site, dump, database, "root", rootPassword)
}

func (m *Manager) startSiteRestore(ctx context.Context, site *models.Site, siteDir string) error {
	err := m.enableMaintenance(ctx, site, siteDir)
	if err == nil {
		return nil
	}
	// No live site data has changed yet, so undo partial maintenance setup.
	cleanup, cancel := context.WithTimeout(context.WithoutCancel(ctx), 30*time.Second)
	defer cancel()
	return errors.Join(err, m.disableMaintenance(cleanup, site, siteDir))
}

func (m *Manager) finishSiteRestore(ctx context.Context, site *models.Site, siteDir string, restore *siteRestore, finished *error) {
	defer restore.root.Close()
	cleanup, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Minute)
	defer cancel()
	if *finished != nil {
		if err := m.rollBackSiteRestore(cleanup, site, siteDir, restore); err != nil {
			*finished = errors.Join(*finished, fmt.Errorf("rollback failed; site kept in maintenance and recovery files retained in %s: %w", restore.dir, err))
			return
		}
	}
	if err := m.disableMaintenance(cleanup, site, siteDir); err != nil {
		*finished = errors.Join(*finished, err)
		return
	}
	*finished = errors.Join(*finished, os.RemoveAll(restore.dir))
}

func restoreDBCredentials(siteDir string) (database, rootPassword string, err error) {
	env := filepath.Join(siteDir, ".env")
	database, err = readEnvValue(env, "DB_NAME")
	if err != nil {
		return "", "", fmt.Errorf("read database name: %w", err)
	}
	rootPassword, err = readEnvValue(env, "DB_ROOT_PASS")
	if err != nil {
		return "", "", fmt.Errorf("read database administrator credential: %w", err)
	}
	return database, rootPassword, nil
}

func (m *Manager) applyStagedSQL(ctx context.Context, site *models.Site, siteDir, path string, restore *siteRestore, wipe, trusted bool) error {
	database, rootPassword, err := restoreDBCredentials(siteDir)
	if err != nil {
		return err
	}
	user, password := "root", rootPassword
	if !trusted {
		env := filepath.Join(siteDir, ".env")
		user, err = readEnvValue(env, "DB_USER")
		if err != nil || user == "" || user == "root" {
			return errors.New("site database user is unavailable")
		}
		password, err = readEnvValue(env, "DB_PASS")
		if err != nil {
			return fmt.Errorf("read site database credential: %w", err)
		}
	}
	f, err := os.Open(path)
	if err != nil {
		return err
	}
	defer f.Close()
	restore.database = true
	if wipe {
		if err := m.clearDatabase(ctx, site, database, rootPassword); err != nil {
			return err
		}
	}
	return m.runRestoreSQL(ctx, site, f, database, user, password)
}

func stageUploadedSQL(src io.Reader, path, siteDir string) error {
	database, err := readEnvValue(filepath.Join(siteDir, ".env"), "DB_NAME")
	if err != nil {
		return err
	}
	budget, err := newExtractBudget(filepath.Dir(path))
	if err != nil {
		return err
	}
	f, err := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		return err
	}
	return errors.Join(rewriteDBDump(src, budgetWriter{w: f, b: budget}, database), f.Close())
}

func (m *Manager) runRestoreSQL(ctx context.Context, site *models.Site, src io.Reader, database, user, password string) error {
	// Binary mode disables client-side commands in streamed SQL. Disable local
	// file loading for imports independently of the server's own setting.
	args := []string{"exec", "-i", "-e", "MYSQL_PWD", podman.ContainerName(site.Name, "db"),
		"mariadb", "--binary-mode", "--local-infile=0", "--user=" + user, "--database=" + database}
	if user != "root" {
		args = append(args, "--protocol=TCP", "--host=127.0.0.1")
	}
	cmd := exec.CommandContext(ctx, "podman", args...)
	cmd.Env = append(withoutInstanceKey(os.Environ()), "CONTAINER_HOST=unix://"+m.podmanSock, "MYSQL_PWD="+password)
	cmd.Stdin = src
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("load MariaDB dump: %w", err)
	}
	return nil
}

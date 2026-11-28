// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package backup

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"podnest/internal/models"
	"podnest/internal/podman"
)

// drSiteSwap keeps enough information to roll back a prepared tree swap or
// clean up an already committed one after a restart.
type drSiteSwap struct {
	siteID   int64
	stage    string
	previous string
	hadTree  bool
}

func (m *Manager) initDRSwaps(ctx context.Context) error {
	_, err := m.db.ExecContext(ctx, `CREATE TABLE IF NOT EXISTS kppn_dr_swaps (
  site_id INTEGER PRIMARY KEY, stage TEXT NOT NULL, previous TEXT NOT NULL,
  had_tree INTEGER NOT NULL, committed INTEGER NOT NULL DEFAULT 0
 )`)
	return err
}

func (m *Manager) recordDRSwap(ctx context.Context, swap drSiteSwap) error {
	_, err := m.db.ExecContext(ctx, `INSERT INTO kppn_dr_swaps (site_id,stage,previous,had_tree) VALUES (?,?,?,?)`,
		swap.siteID, swap.stage, swap.previous, swap.hadTree)
	return err
}

// commitDRSwap records the site as restored and releases the rollback tree in
// the same transaction. A restart never replays an already committed restore.
func (m *Manager) commitDRSwap(ctx context.Context, id int64) error {
	tx, err := m.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.ExecContext(ctx, `UPDATE kppn_dr_swaps SET committed=1 WHERE site_id=?`, id); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `UPDATE kppn_dr_restore SET state='restored',error='' WHERE site_id=?`, id); err != nil {
		return err
	}
	return tx.Commit()
}

func (m *Manager) resumeDRSwap(ctx context.Context, site *models.Site) error {
	swap := drSiteSwap{siteID: site.ID}
	var committed bool
	err := m.db.QueryRowContext(ctx, `SELECT stage,previous,had_tree,committed FROM kppn_dr_swaps WHERE site_id=?`, site.ID).
		Scan(&swap.stage, &swap.previous, &swap.hadTree, &committed)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	root, err := os.OpenRoot(filepath.Join(m.appPath, "sites"))
	if err != nil {
		return err
	}
	defer root.Close()
	if committed {
		return m.cleanDRSwap(ctx, root, swap)
	}
	return m.rollbackDRSwap(ctx, root, site.Name, swap)
}

func (m *Manager) cleanCommittedDRSwaps(ctx context.Context) error {
	rows, err := m.db.QueryContext(ctx, `SELECT site_id,stage,previous,had_tree FROM kppn_dr_swaps WHERE committed=1`)
	if err != nil {
		return err
	}
	defer rows.Close()
	var swaps []drSiteSwap
	for rows.Next() {
		var swap drSiteSwap
		if err := rows.Scan(&swap.siteID, &swap.stage, &swap.previous, &swap.hadTree); err != nil {
			return err
		}
		swaps = append(swaps, swap)
	}
	if err := rows.Err(); err != nil || len(swaps) == 0 {
		return err
	}
	root, err := os.OpenRoot(filepath.Join(m.appPath, "sites"))
	if err != nil {
		return err
	}
	defer root.Close()
	for _, swap := range swaps {
		if err := m.cleanDRSwap(ctx, root, swap); err != nil {
			return err
		}
	}
	return nil
}

func (swap drSiteSwap) valid() bool {
	return filepath.Base(swap.stage) == swap.stage && strings.HasPrefix(swap.stage, ".dr-site-") &&
		filepath.Base(swap.previous) == swap.previous && strings.HasPrefix(swap.previous, ".dr-previous-")
}

// rollbackDRSwap interprets the atomic renames recorded by the directory
// layout. It can be called again if interrupted after either rollback rename.
func (m *Manager) rollbackDRSwap(ctx context.Context, root *os.Root, name string, swap drSiteSwap) error {
	if !swap.valid() || !filepath.IsLocal(name) || filepath.Base(name) != name || name == "." {
		return errors.New("invalid DR rollback paths")
	}
	oldPath := filepath.Join(swap.previous, "site")
	oldExists, err := drSwapPathExists(root, oldPath)
	if err != nil {
		return err
	}
	liveExists, err := drSwapPathExists(root, name)
	if err != nil {
		return err
	}
	staged, err := drSwapPathExists(root, swap.stage)
	if err != nil {
		return err
	}
	if swap.hadTree && !oldExists && !liveExists {
		return errors.New("previous DR site tree is missing")
	}

	if !staged && liveExists && (oldExists || !swap.hadTree) {
		pod := podman.PodName(name)
		exists, err := m.podman.PodExists(ctx, pod)
		if err != nil {
			return err
		}
		if exists {
			if err := m.podman.RemovePod(ctx, pod); err != nil {
				return err
			}
		}
		if err := root.Rename(name, filepath.Join(swap.previous, "failed-site")); err != nil {
			return err
		}
	}
	if oldExists {
		if staged && liveExists {
			return errors.New("unexpected active site during DR rollback")
		}
		if err := root.Rename(oldPath, name); err != nil {
			return err
		}
	}
	if err := syncDRSwapDirs(root, swap.previous); err != nil {
		return err
	}
	return m.cleanDRSwap(ctx, root, swap)
}

func (m *Manager) cleanDRSwap(ctx context.Context, root *os.Root, swap drSiteSwap) error {
	if !swap.valid() {
		return errors.New("invalid DR cleanup paths")
	}
	for _, path := range []string{swap.stage, swap.previous} {
		if err := root.RemoveAll(path); err != nil {
			return fmt.Errorf("remove %s: %w", path, err)
		}
	}
	_, err := m.db.ExecContext(ctx, `DELETE FROM kppn_dr_swaps WHERE site_id=?`, swap.siteID)
	return err
}

func drSwapPathExists(root *os.Root, path string) (bool, error) {
	_, err := root.Lstat(path)
	if os.IsNotExist(err) {
		return false, nil
	}
	return err == nil, err
}

func syncDRSwapDirs(root *os.Root, previous string) error {
	for _, path := range []string{previous, "."} {
		dir, err := root.Open(path)
		if err != nil {
			if path == previous && os.IsNotExist(err) {
				continue
			}
			return err
		}
		if err := errors.Join(dir.Sync(), dir.Close()); err != nil {
			return err
		}
	}
	return nil
}

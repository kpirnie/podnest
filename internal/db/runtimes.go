// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package db

import (
	"database/sql"
	"errors"
	"fmt"
	"regexp"

	"podnest/internal/models"
)

func migrateRuntimes(db *sql.DB) error {
	tx, err := db.Begin()
	if err != nil {
		return fmt.Errorf("migrateRuntimes: begin: %w", err)
	}
	defer tx.Rollback()

	if _, err := tx.Exec(`
		CREATE TABLE IF NOT EXISTS kppn_runtimes (
			family TEXT NOT NULL CHECK (family IN ('php', 'node', 'dotnet', 'python')),
			id INTEGER NOT NULL CHECK (id > 0),
			version TEXT NOT NULL,
			state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'deprecated', 'removed')),
			PRIMARY KEY (family, id),
			UNIQUE (family, version)
		)
	`); err != nil {
		return fmt.Errorf("migrateRuntimes: create catalog: %w", err)
	}

	// Seed a new catalog in the same transaction as its creation. Removed rows
	// remain in the catalog so a retired identity can never be reassigned.
	if _, err := tx.Exec(`
		INSERT INTO kppn_runtimes (family, id, version)
		SELECT family, id, version FROM (
			SELECT 'php' AS family, 3 AS id, '8.2' AS version
			UNION ALL SELECT 'php', 4, '8.3'
			UNION ALL SELECT 'php', 5, '8.4'
			UNION ALL SELECT 'php', 6, '8.5'
			UNION ALL SELECT 'node', 2, '22'
			UNION ALL SELECT 'node', 4, '24'
			UNION ALL SELECT 'node', 5, '25'
			UNION ALL SELECT 'node', 6, '26'
			UNION ALL SELECT 'dotnet', 1, '8.0'
			UNION ALL SELECT 'dotnet', 2, '9.0'
			UNION ALL SELECT 'dotnet', 3, '10.0'
			UNION ALL SELECT 'python', 1, '3.11'
			UNION ALL SELECT 'python', 2, '3.12'
			UNION ALL SELECT 'python', 3, '3.13'
			UNION ALL SELECT 'python', 4, '3.14'
		) WHERE NOT EXISTS (SELECT 1 FROM kppn_runtimes)
	`); err != nil {
		return fmt.Errorf("migrateRuntimes: seed catalog: %w", err)
	}

	// Keep unresolved legacy IDs reserved even if their last site is deleted.
	if _, err := tx.Exec(`
		CREATE TABLE IF NOT EXISTS kppn_runtime_reserved (
			family TEXT NOT NULL,
			id INTEGER NOT NULL,
			PRIMARY KEY (family, id)
		);
		INSERT OR IGNORE INTO kppn_runtime_reserved (family, id)
		SELECT family, id FROM (
			SELECT CASE site_type
				WHEN 1 THEN 'php' WHEN 2 THEN 'php' WHEN 4 THEN 'node'
				WHEN 5 THEN 'dotnet' WHEN 7 THEN 'python' END AS family,
				CASE WHEN site_type IN (1, 2) THEN php_version ELSE runtime_version END AS id
			FROM kppn_sites
		) AS site_versions
		WHERE family IS NOT NULL AND id > 0 AND NOT EXISTS (
			SELECT 1 FROM kppn_runtimes
			WHERE family=site_versions.family AND id=site_versions.id
		)
	`); err != nil {
		return fmt.Errorf("migrateRuntimes: reserve legacy IDs: %w", err)
	}

	return tx.Commit()
}

// ErrRuntimeUnavailable indicates that a site needs an active runtime selection.
var ErrRuntimeUnavailable = errors.New("select an active runtime")

// SiteRuntime loads the site's exact runtime identity, including retired versions.
func SiteRuntime(db *sql.DB, site *models.Site) (*models.Runtime, error) {
	family, id := models.RuntimeSelection(site)
	if family == "" {
		return nil, nil
	}
	runtime := &models.Runtime{Family: family, ID: id}
	err := db.QueryRow(`SELECT version, state FROM kppn_runtimes WHERE family=? AND id=?`, family, id).
		Scan(&runtime.Version, &runtime.State)
	if errors.Is(err, sql.ErrNoRows) {
		runtime.State = "unknown"
		return runtime, nil
	}
	if err != nil {
		return nil, fmt.Errorf("SiteRuntime: %w", err)
	}
	return runtime, nil
}

// ResolveActiveRuntime pins the image selection for a provisioning operation.
func ResolveActiveRuntime(db *sql.DB, site *models.Site) error {
	runtime, err := SiteRuntime(db, site)
	if err != nil {
		return err
	}
	if runtime != nil && runtime.Image() == "" {
		if runtime.State == "unknown" {
			return fmt.Errorf("unknown %s version ID %d: %w", runtime.Family, runtime.ID, ErrRuntimeUnavailable)
		}
		return fmt.Errorf("%s %s is %s: %w", runtime.Family, runtime.Version, runtime.State, ErrRuntimeUnavailable)
	}
	site.Runtime = runtime
	return nil
}

// ListRuntimes returns catalog entries, optionally limited to active versions.
func ListRuntimes(db *sql.DB, activeOnly bool) ([]models.Runtime, error) {
	return listRuntimes(db.Query, activeOnly)
}

func listRuntimes(query func(string, ...any) (*sql.Rows, error), activeOnly bool) ([]models.Runtime, error) {
	rows, err := query(`SELECT family, id, version, state FROM kppn_runtimes
		WHERE NOT ? OR state='active' ORDER BY family, id`, activeOnly)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	runtimes := make([]models.Runtime, 0)
	for rows.Next() {
		var runtime models.Runtime
		if err := rows.Scan(&runtime.Family, &runtime.ID, &runtime.Version, &runtime.State); err != nil {
			return nil, err
		}
		runtimes = append(runtimes, runtime)
	}
	return runtimes, rows.Err()
}

// ValidRuntimeVersion checks that a version can form a tag in the fixed repository.
func ValidRuntimeVersion(family, version string) bool {
	switch family {
	case "node":
		return runtimeMajor.MatchString(version)
	case "php", "dotnet", "python":
		return runtimeMinor.MatchString(version)
	}
	return false
}

var (
	runtimeMajor = regexp.MustCompile(`^[1-9][0-9]{0,3}$`)
	runtimeMinor = regexp.MustCompile(`^[1-9][0-9]{0,3}\.(0|[1-9][0-9]{0,3})$`)
)

// AddRuntime allocates a new identity or reactivates its original tombstone.
func AddRuntime(db *sql.DB, family, version string) (bool, error) {
	if !ValidRuntimeVersion(family, version) {
		return false, nil
	}
	result, err := db.Exec(`
		INSERT INTO kppn_runtimes (family, id, version)
		VALUES (?, 1 + MAX(
			COALESCE((SELECT MAX(id) FROM kppn_runtimes WHERE family=?), 0),
			COALESCE((SELECT MAX(id) FROM kppn_runtime_reserved WHERE family=?), 0),
			COALESCE((SELECT MAX(CASE WHEN site_type IN (1, 2) THEN php_version ELSE runtime_version END)
				FROM kppn_sites WHERE CASE site_type
					WHEN 1 THEN 'php' WHEN 2 THEN 'php' WHEN 4 THEN 'node'
					WHEN 5 THEN 'dotnet' WHEN 7 THEN 'python' END = ?), 0)
		), ?)
		ON CONFLICT(family, version) DO UPDATE SET state='active'
		WHERE state='removed'`, family, family, family, family, version)
	if err != nil {
		return false, err
	}
	count, err := result.RowsAffected()
	return count != 0, err
}

// SetRuntimeState changes a visible entry's lifecycle without deleting its identity.
func SetRuntimeState(db *sql.DB, family string, id int, state string) (bool, error) {
	result, err := db.Exec(`UPDATE kppn_runtimes SET state=? WHERE family=? AND id=? AND state<>'removed'`, state, family, id)
	if err != nil {
		return false, err
	}
	count, err := result.RowsAffected()
	return count != 0, err
}

// ErrRuntimeConflict indicates that import would reinterpret a local identity.
var ErrRuntimeConflict = errors.New("runtime catalog conflict")

func mergeRuntime(tx *sql.Tx, runtime models.Runtime) error {
	var id int
	var state string
	err := tx.QueryRow(`SELECT id, state FROM kppn_runtimes WHERE family=? AND version=?`,
		runtime.Family, runtime.Version).Scan(&id, &state)
	switch {
	case err == nil:
		if state == "removed" && runtime.State != "removed" {
			return fmt.Errorf("%w: %s %s is removed locally", ErrRuntimeConflict, runtime.Family, runtime.Version)
		}
		var collision bool
		if err := tx.QueryRow(`SELECT EXISTS(SELECT 1 FROM kppn_runtimes WHERE family=? AND id=? AND version<>?)`,
			runtime.Family, runtime.ID, runtime.Version).Scan(&collision); err != nil {
			return err
		}
		if collision {
			return fmt.Errorf("%w: %s ID %d is already assigned", ErrRuntimeConflict, runtime.Family, runtime.ID)
		}
		_, err = tx.Exec(`UPDATE kppn_runtimes SET state=? WHERE family=? AND id=?`, runtime.State, runtime.Family, id)
		return err
	case !errors.Is(err, sql.ErrNoRows):
		return err
	}

	var reserved bool
	err = tx.QueryRow(`SELECT
		EXISTS(SELECT 1 FROM kppn_runtimes WHERE family=? AND id=?)
		OR EXISTS(SELECT 1 FROM kppn_runtime_reserved WHERE family=? AND id=?)
		OR EXISTS(SELECT 1 FROM kppn_sites WHERE CASE site_type
			WHEN 1 THEN 'php' WHEN 2 THEN 'php' WHEN 4 THEN 'node'
			WHEN 5 THEN 'dotnet' WHEN 7 THEN 'python' END = ?
			AND CASE WHEN site_type IN (1, 2) THEN php_version ELSE runtime_version END = ?)`,
		runtime.Family, runtime.ID, runtime.Family, runtime.ID, runtime.Family, runtime.ID).Scan(&reserved)
	if err != nil {
		return err
	}
	if reserved {
		return fmt.Errorf("%w: %s ID %d is reserved locally", ErrRuntimeConflict, runtime.Family, runtime.ID)
	}
	_, err = tx.Exec(`INSERT INTO kppn_runtimes (family, id, version, state) VALUES (?, ?, ?, ?)`,
		runtime.Family, runtime.ID, runtime.Version, runtime.State)
	return err
}

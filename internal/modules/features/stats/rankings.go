// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package stats

import (
	"context"
	"database/sql"
	"errors"
	"net/url"
	"os"
	"path/filepath"
	"strings"

	"podnest/internal/logger"
)

const rankingMemoryBytes = 1 << 20

const (
	rankIP = iota
	rankAgent
	rankHost
	rankKinds
)

var errRankingBudget = errors.New("traffic rankings exceed the in-memory budget")

type trafficRankings struct {
	values [rankKinds]map[string]int
	bytes  int
	spill  *rankingSpill
	err    error
}

// add keeps source snapshots in memory. A scope accumulator can spill exact
// counts to disk when its in-memory batch reaches the same budget.
func (r *trafficRankings) add(ctx context.Context, kind int, key string, n int, allowSpill bool) error {
	current, exists := r.values[kind][key]
	if !exists {
		size := 64 + len(key)
		if r.bytes+size > rankingMemoryBytes {
			if !allowSpill {
				return errRankingBudget
			}
			if err := r.flush(ctx); err != nil {
				r.err = err
				return err
			}
		}
		r.bytes += size
	}
	if r.values[kind] == nil {
		r.values[kind] = make(map[string]int)
	}
	// Map assignments can retain the incoming string. Copy it so parsed
	// substrings cannot keep the entire access-log record in memory.
	r.values[kind][strings.Clone(key)] = current + n
	return nil
}

func (r *trafficRankings) flush(ctx context.Context) error {
	if r.spill == nil {
		spill, err := openRankingSpill(ctx)
		if err != nil {
			return err
		}
		r.spill = spill
	}
	for kind, values := range r.values {
		for key, n := range values {
			if _, err := r.spill.upsert.ExecContext(ctx, kind, key, n); err != nil {
				return err
			}
		}
		r.values[kind] = nil
	}
	r.bytes = 0
	return nil
}

func (r *trafficRankings) top(ctx context.Context) ([rankKinds][]CountedEntry, error) {
	var lists [rankKinds][]CountedEntry
	if r.spill == nil {
		for kind, values := range r.values {
			lists[kind] = topN(values, 10)
		}
		return lists, nil
	}
	if err := r.flush(ctx); err != nil {
		return lists, err
	}
	for kind := range lists {
		items, err := r.spill.top(ctx, kind)
		if err != nil {
			return lists, err
		}
		lists[kind] = items
	}
	return lists, nil
}

func (r *trafficRankings) close() {
	if r.spill != nil {
		r.spill.close()
	}
}

type rankingSpill struct {
	dir    string
	db     *sql.DB
	tx     *sql.Tx
	upsert *sql.Stmt
}

func openRankingSpill(ctx context.Context) (*rankingSpill, error) {
	dir, err := os.MkdirTemp("", "podnest-traffic-")
	if err != nil {
		return nil, err
	}
	spill := &rankingSpill{dir: dir}
	fail := func(err error) (*rankingSpill, error) {
		spill.close()
		return nil, err
	}
	path := url.URL{Scheme: "file", Path: filepath.Join(dir, "rankings.sqlite")}
	// The database is disposable. Keep its pager cache bounded and reuse one
	// transaction until the final rankings have been read.
	path.RawQuery = "_journal_mode=OFF&_cache_size=-1024"
	spill.db, err = sql.Open("sqlite3", path.String())
	if err != nil {
		return fail(err)
	}
	spill.db.SetMaxOpenConns(1)
	if _, err := spill.db.ExecContext(ctx, "PRAGMA temp_store = FILE"); err != nil {
		return fail(err)
	}
	spill.tx, err = spill.db.BeginTx(ctx, nil)
	if err != nil {
		return fail(err)
	}
	if _, err := spill.tx.ExecContext(ctx, `CREATE TABLE counts (
		kind INTEGER NOT NULL, name TEXT NOT NULL, hits INTEGER NOT NULL,
		PRIMARY KEY (kind, name)
	) WITHOUT ROWID`); err != nil {
		return fail(err)
	}
	spill.upsert, err = spill.tx.PrepareContext(ctx, `INSERT INTO counts VALUES (?, ?, ?)
		ON CONFLICT (kind, name) DO UPDATE SET hits = hits + excluded.hits`)
	if err != nil {
		return fail(err)
	}
	return spill, nil
}

func (s *rankingSpill) top(ctx context.Context, kind int) ([]CountedEntry, error) {
	rows, err := s.tx.QueryContext(ctx, `SELECT name, hits FROM counts WHERE kind = ?
		ORDER BY hits DESC, name ASC LIMIT 10`, kind)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]CountedEntry, 0, 10)
	for rows.Next() {
		var item CountedEntry
		if err := rows.Scan(&item.Name, &item.Count); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *rankingSpill) close() {
	if s.upsert != nil {
		s.upsert.Close()
	}
	if s.tx != nil {
		s.tx.Rollback()
	}
	if s.db != nil {
		s.db.Close()
	}
	// The directory was created exclusively for this database.
	if err := os.RemoveAll(s.dir); err != nil {
		logger.Warn("stats: remove ranking spill: %v", err)
	}
}

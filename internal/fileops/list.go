// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"context"
	"encoding/json"
	"time"
)

// Entry describes a single directory entry returned by List.
type Entry struct {
	Name    string    `json:"name"`
	Type    string    `json:"type"` // "f" file, "d" dir, "l" symlink (find's %y)
	Size    int64     `json:"size"`
	Mode    string    `json:"mode"` // octal permission bits, e.g. "644", "2775"
	ModTime time.Time `json:"mod_time"`
	IsDir   bool      `json:"is_dir"`
}

// List returns the entries of a confined directory, including dotfiles.
func (m *Manager) List(ctx context.Context, rel string) ([]Entry, error) {
	res, err := m.runHelperCommand(ctx, "list", rel)
	if err != nil {
		return nil, err
	}
	var entries []Entry
	if err := json.Unmarshal(res.Stdout, &entries); err != nil {
		return nil, err
	}
	return entries, nil
}

// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"context"
	"encoding/json"
	"errors"
)

// maxEditSize caps how large a file may be to load into the in-browser editor.
// Larger files are downloaded instead of edited.
const maxEditSize = 5 << 20 // 5 MiB

// ErrTooLarge is returned when a file exceeds maxEditSize for editor reads.
var ErrTooLarge = errors.New("file too large to edit")

// ErrBinary is returned when a file's contents are binary and cannot be edited as text.
var ErrBinary = errors.New("binary file cannot be edited")

// ErrNotFile is returned when a path expected to be a regular file is a directory or other type.
var ErrNotFile = errors.New("not a regular file")

// FileContent holds the contents and metadata of a file read for editing.
type FileContent struct {
	Content string `json:"content"`
	Size    int64  `json:"size"`
	Mode    string `json:"mode"` // octal permission bits, e.g. "644"
}

// Read returns bounded text and metadata for the browser editor.
func (m *Manager) Read(ctx context.Context, rel string) (*FileContent, error) {
	cmd, err := m.helperCommand(ctx, "read", rel)
	if err != nil {
		return nil, err
	}
	res, err := m.run(ctx, cmd)
	if err != nil {
		return nil, err
	}
	if err := helperError("read", res); err != nil {
		return nil, err
	}
	var content FileContent
	if err := json.Unmarshal(res.Stdout, &content); err != nil {
		return nil, err
	}
	return &content, nil
}

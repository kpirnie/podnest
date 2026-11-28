// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"context"
	"errors"
)

// ErrExists is returned when a create target already exists.
var ErrExists = errors.New("target already exists")

// Mkdir creates a single directory as the site UID.
func (m *Manager) Mkdir(ctx context.Context, rel string) error {
	_, err := m.runHelperCommand(ctx, "mkdir", rel)
	return err
}

// NewFile creates an empty file without replacing an existing entry.
func (m *Manager) NewFile(ctx context.Context, rel string) error {
	_, err := m.runHelperCommand(ctx, "create", rel)
	return err
}

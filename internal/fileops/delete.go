// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"context"
	"errors"
)

// ErrRootProtected is returned when an operation targets the html root itself.
var ErrRootProtected = errors.New("html root cannot be modified")

// Delete removes a confined entry or directory tree, preserving the site root.
func (m *Manager) Delete(ctx context.Context, rel string) error {
	_, err := m.runHelperCommand(ctx, "delete", rel)
	return err
}

// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"context"
)

// Copy duplicates a confined entry without replacing an existing destination.
func (m *Manager) Copy(ctx context.Context, src, dst string) error {
	target, err := helperName(dst)
	if err != nil {
		return err
	}
	_, err = m.runHelperCommand(ctx, "copy", src, target)
	return err
}

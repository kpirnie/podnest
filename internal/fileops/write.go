// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"context"
	"strings"
)

// Write streams editor text to a confined regular file owned by the site UID.
func (m *Manager) Write(ctx context.Context, rel, content string) error {
	if len(content) > maxEditSize {
		return ErrTooLarge
	}
	return m.writeStream(ctx, "write", rel, strings.NewReader(content))
}

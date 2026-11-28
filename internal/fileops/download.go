// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"context"
	"io"

	"podnest/internal/sftp"
)

// Download streams the regular file at the given site-relative path straight to
// w (the HTTP response), without buffering, so files of any size or type transfer
// at flat memory cost. Directories and non-regular files are rejected. Callers
// are responsible for setting an attachment Content-Disposition and a neutral
// Content-Type so served content can never execute in the panel origin.
func (m *Manager) Download(ctx context.Context, rel string, w io.Writer) error {
	cmd, err := m.helperCommand(ctx, "download", rel)
	if err != nil {
		return err
	}
	res, err := m.client.ExecStreamOut(ctx, sftp.GlobalContainerName, m.user(), cmd, w)
	if err != nil {
		return err
	}
	return helperError("download", res)
}

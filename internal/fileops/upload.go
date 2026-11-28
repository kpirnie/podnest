// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"context"
	"io"
)

// maxUploadSize caps a single uploaded file. Uploads may be binary and larger
// than the editor limit, so this is independent of maxEditSize.
const maxUploadSize = 512 << 20 // 512 MiB

// Upload streams data to a confined regular file as the site UID.
func (m *Manager) Upload(ctx context.Context, rel string, r io.Reader) error {
	return m.writeStream(ctx, "upload", rel, &cappedReader{r: r, left: maxUploadSize})
}

func (m *Manager) writeStream(ctx context.Context, op, rel string, r io.Reader) error {
	cmd, err := m.helperCommand(ctx, "write", rel)
	if err != nil {
		return err
	}
	res, err := m.runStream(ctx, cmd, r)
	if err != nil {
		return err
	}
	return helperError(op, res)
}

// cappedReader wraps a reader and returns ErrTooLarge once more than the allowed
// number of bytes have been read, halting the underlying stream copy.
type cappedReader struct {
	r    io.Reader
	left int64
}

// Read passes through to the wrapped reader until the byte budget is exhausted.
func (c *cappedReader) Read(p []byte) (int, error) {
	if c.left < 0 {
		return 0, ErrTooLarge
	}

	// allow one extra byte so an exactly-at-limit file is accepted while the next
	// read past the limit trips the guard
	if int64(len(p)) > c.left+1 {
		p = p[:c.left+1]
	}
	n, err := c.r.Read(p)
	c.left -= int64(n)
	if c.left < 0 {
		return n, ErrTooLarge
	}
	return n, err
}

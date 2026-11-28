// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"context"
	"errors"
	"io"
	"strconv"
	"strings"

	"podnest/internal/logger"
	"podnest/internal/podman"
	"podnest/internal/sftp"
)

// ErrPathEscape is returned when a requested path resolves outside the site's html root.
var ErrPathEscape = errors.New("path escapes site root")

// Manager performs file operations against a single site's html directory by
// exec'ing into the global SFTP container as the site's UID. Running as the
// owning UID means created files carry correct ownership with no chown, and the
// panel can never touch anything the site user itself could not.
type Manager struct {
	client   *podman.Client
	sftp     *sftp.Manager
	siteName string
	uid      int
}

// New returns a file operations manager scoped to the given site.
func New(client *podman.Client, sftpMgr *sftp.Manager, siteName string, siteID int64) *Manager {
	return &Manager{
		client:   client,
		sftp:     sftpMgr,
		siteName: siteName,
		uid:      sftp.UIDForSite(siteID),
	}
}

// user returns the numeric "uid:gid" string the exec runs as. The SFTP AddUser
// flow creates the group with the same id as the UID, so uid == gid.
func (m *Manager) user() string {
	return strconv.Itoa(m.uid) + ":" + strconv.Itoa(m.uid)
}

// ensure guarantees the SFTP container is running before any operation, since
// all file work is performed via exec into it.
func (m *Manager) ensure(ctx context.Context) error {
	if err := m.sftp.Ensure(ctx); err != nil {
		logger.Error("fileops: SFTP container unavailable for site %s: %v", m.siteName, err)
		return err
	}
	return nil
}

// run executes an argv command in the SFTP container as the site UID and returns
// the captured result. Every file operation funnels through here.
func (m *Manager) run(ctx context.Context, cmd []string) (*podman.ExecResult, error) {
	return m.client.ExecCapture(ctx, sftp.GlobalContainerName, m.user(), cmd)
}

// runStream executes an argv command in the SFTP container as the site UID,
// piping stdin from r. Used for write and upload (e.g. "tee {path}").
func (m *Manager) runStream(ctx context.Context, cmd []string, r io.Reader) (*podman.ExecResult, error) {
	return m.client.ExecStream(ctx, sftp.GlobalContainerName, m.user(), cmd, r)
}

// errExec builds an error from a non-zero exec result, preferring stderr for the message.
func errExec(op string, res *podman.ExecResult) error {
	msg := strings.TrimSpace(string(res.Stderr))
	if msg == "" {
		msg = strings.TrimSpace(string(res.Stdout))
	}
	if msg == "" {
		msg = "exit " + strconv.Itoa(res.ExitCode)
	}
	return errors.New(op + ": " + msg)
}

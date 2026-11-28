// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"io"
	"os"
	"path/filepath"
	"sync"

	"podnest/internal/podman"
	"podnest/internal/sftp"
)

var helperDigest = sync.OnceValues(func() (string, error) {
	executable, err := os.Open("/proc/self/exe")
	if err != nil {
		return "", err
	}
	defer executable.Close()
	hash := sha256.New()
	if _, err := io.Copy(hash, executable); err != nil {
		return "", err
	}
	return hex.EncodeToString(hash.Sum(nil)), nil
})

// Provision the running build under a root-owned path. An interrupted upload
// never publishes a partial executable, and new builds use a distinct path.
func (m *Manager) helperCommand(ctx context.Context, op, rel string, args ...string) ([]string, error) {
	if err := m.ensure(ctx); err != nil {
		return nil, err
	}
	digest, err := helperDigest()
	if err != nil {
		return nil, err
	}
	helper := "/usr/local/bin/.podnest-fileops-" + digest
	probe, err := m.run(ctx, []string{"test", "-x", helper})
	if err != nil {
		return nil, err
	}
	if probe.ExitCode != 0 {
		executable, err := os.Open("/proc/self/exe")
		if err != nil {
			return nil, err
		}
		defer executable.Close()
		install := []string{"sh", "-eu", "-c", `
			tmp=$(mktemp /usr/local/bin/.podnest-fileops.XXXXXXXX)
			trap 'rm -f "$tmp"' EXIT
			cat > "$tmp"
			actual=$(sha256sum "$tmp")
			test "${actual%% *}" = "$2"
			chmod 0755 "$tmp"
			mv -f "$tmp" "$1"
		`, "sh", helper, digest}
		res, err := m.client.ExecStream(ctx, sftp.GlobalContainerName, "0:0", install, executable)
		if err != nil {
			return nil, err
		}
		if res.ExitCode != 0 {
			return nil, errExec("install file helper", res)
		}
	}
	name, err := helperName(rel)
	if err != nil {
		return nil, err
	}
	return append([]string{helper, "file-operation", op, m.siteName, name}, args...), nil
}

func helperError(op string, res *podman.ExecResult) error {
	switch res.ExitCode {
	case 0:
		return nil
	case 20:
		return ErrNotFile
	case 21:
		return ErrTooLarge
	case 22:
		return ErrBinary
	case 23:
		return ErrRootProtected
	case 24:
		return ErrExists
	case 25:
		return ErrPathEscape
	case 26:
		return os.ErrNotExist
	default:
		return errExec(op, res)
	}
}

func helperName(rel string) (string, error) {
	return filepath.Rel("/", filepath.Clean("/"+rel))
}

func (m *Manager) runHelperCommand(ctx context.Context, op, rel string, args ...string) (*podman.ExecResult, error) {
	cmd, err := m.helperCommand(ctx, op, rel, args...)
	if err != nil {
		return nil, err
	}
	res, err := m.run(ctx, cmd)
	if err != nil {
		return nil, err
	}
	return res, helperError(op, res)
}

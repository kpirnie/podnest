// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileutil

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"

	"podnest/internal/db"
	"podnest/internal/models"
	"podnest/internal/sftp"

	"golang.org/x/sys/unix"
)

// ErrPermissionRepairBusy indicates another process is repairing this site.
var ErrPermissionRepairBusy = errors.New("site permission repair is already running")

type permissionRule struct {
	uid, gid int
	mode     uint32
	walk     bool
	content  bool
	optional bool
}

// RepairSitePermissions repairs the site's directory layout and database
// ownership. Manual repairs also normalize the hosted content tree.
func RepairSitePermissions(ctx context.Context, database *sql.DB, base string, site *models.Site, manual bool) error {
	name := site.Name
	uid := sftp.UIDForSite(site.ID)
	if !filepath.IsLocal(name) || filepath.Base(name) != name || name == "." || uid <= 0 {
		return fmt.Errorf("invalid site directory or owner for %q", name)
	}

	baseFD, err := unix.Open(base, unix.O_PATH|unix.O_DIRECTORY|unix.O_NOFOLLOW|unix.O_CLOEXEC, 0)
	if err != nil {
		return fmt.Errorf("open sites directory: %w", err)
	}
	defer unix.Close(baseFD)

	fd, err := openPermissionPath(baseFD, name, unix.O_RDONLY|unix.O_DIRECTORY)
	if !manual && errors.Is(err, unix.ENOENT) {
		return nil
	}
	if err != nil {
		return fmt.Errorf("open site directory %q: %w", name, err)
	}
	defer unix.Close(fd)

	// Lock the site directory itself so the server and CLI serialize repairs.
	if err := unix.Flock(fd, unix.LOCK_EX|unix.LOCK_NB); err != nil {
		if errors.Is(err, unix.EWOULDBLOCK) {
			return ErrPermissionRepairBusy
		}
		return fmt.Errorf("lock site directory %q: %w", name, err)
	}

	if err := ctx.Err(); err != nil {
		return err
	}
	// A rename or deletion can release the site's old name while a request
	// is in flight. Recheck the name after pinning the directory to an inode.
	current, err := db.GetSiteByName(database, name)
	if err != nil {
		return fmt.Errorf("verify site %q: %w", name, err)
	}
	if current == nil || current.ID != site.ID {
		return fmt.Errorf("site %q changed before permission repair began", name)
	}
	if err := setEntryPermissions(fd, permissionRule{mode: 0o755}, false); err != nil {
		return fmt.Errorf("repair site directory %q: %w", name, err)
	}

	dirs := []struct {
		path string
		rule permissionRule
	}{
		{"html", permissionRule{uid: uid, gid: uid, mode: 0o2775, walk: manual, content: true}},
		{"nginx", permissionRule{uid: uid, gid: uid, mode: 0o755}},
		{"nginx/logs", permissionRule{uid: 101, gid: 101, mode: 0o750}},
		{"php-fpm", permissionRule{uid: uid, gid: uid, mode: 0o755, optional: true}},
		{"redis", permissionRule{uid: uid, gid: uid, mode: 0o755, optional: true}},
		{"db", permissionRule{uid: 999, gid: 999, mode: 0o755, walk: true, optional: true}},
		{"backups", permissionRule{gid: uid, mode: 0o750}},
	}
	var failures error
	for _, dir := range dirs {
		if err := ctx.Err(); err != nil {
			return errors.Join(failures, err)
		}
		rule := dir.rule
		rule.optional = rule.optional || !manual
		err := repairPermissionPath(ctx, fd, dir.path, rule, false)
		if err != nil {
			failures = errors.Join(failures, fmt.Errorf("repair %s: %w", dir.path, err))
		}
	}
	return failures
}

// Resolve every entry from the site descriptor so replaced ancestor paths
// cannot redirect the walk through symlinks or mounts.
func openPermissionPath(root int, path string, flags int) (int, error) {
	return unix.Openat2(root, path, &unix.OpenHow{
		Flags:   uint64(flags | unix.O_NOFOLLOW | unix.O_CLOEXEC),
		Resolve: unix.RESOLVE_BENEATH | unix.RESOLVE_NO_SYMLINKS | unix.RESOLVE_NO_XDEV,
	})
}

func repairPermissionPath(ctx context.Context, root int, path string, rule permissionRule, descendant bool) error {
	if err := ctx.Err(); err != nil {
		return err
	}
	flags := unix.O_PATH
	if !descendant {
		flags |= unix.O_DIRECTORY
	}
	fd, err := openPermissionPath(root, path, flags)
	if (descendant || rule.optional) && errors.Is(err, unix.ENOENT) {
		return nil // entries can disappear while a live site is being repaired
	}
	if err != nil {
		return err
	}
	defer unix.Close(fd)

	if err := setEntryPermissions(fd, rule, descendant); err != nil {
		return err
	}
	if !rule.walk {
		return nil
	}
	dirFD, err := unix.Openat(fd, ".", unix.O_RDONLY|unix.O_DIRECTORY|unix.O_CLOEXEC, 0)
	if descendant && errors.Is(err, unix.ENOTDIR) {
		return nil
	}
	if err != nil {
		return fmt.Errorf("read directory: %w", err)
	}
	dir := os.NewFile(uintptr(dirFD), path)
	defer dir.Close()

	var firstErr error
	for {
		names, readErr := dir.Readdirnames(128)
		for _, name := range names {
			child := filepath.Join(path, name)
			if err := ctx.Err(); err != nil {
				return errors.Join(firstErr, err)
			}
			if err := repairPermissionPath(ctx, root, child, rule, true); err != nil && firstErr == nil {
				// Continue repairing independent entries without retaining unbounded errors.
				firstErr = fmt.Errorf("%q: %w", name, err)
			}
		}
		if errors.Is(readErr, io.EOF) {
			return firstErr
		}
		if readErr != nil {
			return errors.Join(firstErr, fmt.Errorf("read directory: %w", readErr))
		}
	}
}

func setEntryPermissions(fd int, rule permissionRule, descendant bool) error {
	var st unix.Stat_t
	if err := unix.Fstat(fd, &st); err != nil {
		return fmt.Errorf("stat entry: %w", err)
	}
	kind := st.Mode & unix.S_IFMT
	if descendant && kind != unix.S_IFDIR && kind != unix.S_IFREG {
		return nil // symlinks and special files are outside the repair
	}

	currentMode := st.Mode & 0o7777
	mode := rule.mode
	// Database descendants keep their database-managed modes.
	content := descendant && rule.content
	if content {
		// Preserve private access and execute bits. Restore the owner's access,
		// remove world write and privilege bits, and inherit site groups on new files.
		mode = currentMode&0o775 | 0o600
		if kind == unix.S_IFDIR {
			mode |= 0o2100
		}
	}

	ownerChanged := int(st.Uid) != rule.uid || int(st.Gid) != rule.gid
	setMode := (!descendant || content) && (mode != currentMode || ownerChanged && mode&0o2000 != 0)
	if !ownerChanged && !setMode {
		return nil
	}
	if kind == unix.S_IFREG && st.Nlink != 1 {
		return errors.New("refusing to change a file with multiple hard links")
	}
	// Use the pinned inode for both writes. Clear privilege bits before chown
	// when the content mode needs repair, so ownership never grants those bits.
	if setMode && currentMode&0o6000&^mode != 0 {
		if err := chmodPermissionFD(fd, currentMode&0o1777); err != nil {
			return fmt.Errorf("clear set-ID bits: %w", err)
		}
	}
	if ownerChanged {
		if err := unix.Fchownat(fd, "", rule.uid, rule.gid, unix.AT_EMPTY_PATH); err != nil {
			return fmt.Errorf("change ownership: %w", err)
		}
	}
	if setMode {
		if err := chmodPermissionFD(fd, mode); err != nil {
			return fmt.Errorf("change mode: %w", err)
		}
	}
	return nil
}

func chmodPermissionFD(fd int, mode uint32) error {
	err := unix.Fchmodat(fd, "", mode, unix.AT_EMPTY_PATH)
	if errors.Is(err, unix.EOPNOTSUPP) || errors.Is(err, unix.ENOSYS) {
		// Older kernels can chmod an O_PATH inode through the process's own fd link.
		return unix.Chmod(fmt.Sprintf("/proc/self/fd/%d", fd), mode)
	}
	return err
}

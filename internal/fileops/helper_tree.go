// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"encoding/json"
	"errors"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"golang.org/x/sys/unix"
)

func modeOctal(mode os.FileMode) string {
	bits := uint64(mode.Perm())
	if mode&os.ModeSetuid != 0 {
		bits |= 0o4000
	}
	if mode&os.ModeSetgid != 0 {
		bits |= 0o2000
	}
	if mode&os.ModeSticky != 0 {
		bits |= 0o1000
	}
	return strconv.FormatUint(bits, 8)
}

func listRoot(root *os.Root, name string) error {
	dir, err := root.OpenRoot(name)
	if err != nil {
		return err
	}
	defer dir.Close()
	items, err := dir.Open(".")
	if err != nil {
		return err
	}
	defer items.Close()
	names, err := items.Readdirnames(-1)
	if err != nil {
		return err
	}
	var entries []Entry
	for _, name := range names {
		info, err := dir.Lstat(name)
		if errors.Is(err, os.ErrNotExist) {
			continue
		}
		if err != nil {
			return err
		}
		kind := "f"
		if info.IsDir() {
			kind = "d"
		} else if info.Mode()&os.ModeSymlink != 0 {
			kind = "l"
		}
		entries = append(entries, Entry{
			Name: name, Type: kind, Size: info.Size(), Mode: modeOctal(info.Mode()),
			ModTime: info.ModTime().Truncate(time.Second), IsDir: info.IsDir(),
		})
	}
	sort.SliceStable(entries, func(i, j int) bool {
		if entries[i].IsDir != entries[j].IsDir {
			return entries[i].IsDir
		}
		return strings.ToLower(entries[i].Name) < strings.ToLower(entries[j].Name)
	})
	return json.NewEncoder(os.Stdout).Encode(entries)
}

func moveRoot(root *os.Root, src, dst string) error {
	if src == "." || dst == "." {
		return ErrRootProtected
	}
	from, err := root.OpenFile(filepath.Dir(src), unix.O_PATH|unix.O_DIRECTORY, 0)
	if err != nil {
		return err
	}
	defer from.Close()
	to, err := root.OpenFile(filepath.Dir(dst), unix.O_PATH|unix.O_DIRECTORY, 0)
	if err != nil {
		return err
	}
	defer to.Close()
	return unix.Renameat2(int(from.Fd()), filepath.Base(src), int(to.Fd()), filepath.Base(dst), unix.RENAME_NOREPLACE)
}

func copyRoot(root *os.Root, src, dst string) error {
	if src == "." || dst == "." {
		return ErrRootProtected
	}
	from, err := root.OpenRoot(filepath.Dir(src))
	if err != nil {
		return err
	}
	defer from.Close()
	to, err := root.OpenRoot(filepath.Dir(dst))
	if err != nil {
		return err
	}
	defer to.Close()
	originalSrc := src
	src, dst = filepath.Base(src), filepath.Base(dst)
	info, err := from.Lstat(src)
	if err != nil {
		return err
	}
	if info.IsDir() {
		parent, err := to.OpenFile(".", unix.O_PATH|unix.O_DIRECTORY, 0)
		if err != nil {
			return err
		}
		defer parent.Close()
		if err := checkCopyParent(parent, info, root); err != nil {
			return err
		}
	}
	if info.Mode()&os.ModeSymlink != 0 {
		if _, err := root.Stat(originalSrc); err != nil {
			return err
		}
	}
	return copyEntry(from, src, to, dst, nil)
}

func checkCopyParent(parent *os.File, source os.FileInfo, root *os.Root) error {
	rootInfo, err := root.Stat(".")
	if err != nil {
		return err
	}
	fd, err := unix.Dup(int(parent.Fd()))
	if err != nil {
		return err
	}
	current := os.NewFile(uintptr(fd), "destination parent")
	defer func() { current.Close() }()
	for {
		info, err := current.Stat()
		if err != nil {
			return err
		}
		if os.SameFile(info, source) {
			return errors.New("cannot copy a directory into itself")
		}
		if os.SameFile(info, rootInfo) {
			return nil
		}
		up, err := unix.Openat(int(current.Fd()), "..", unix.O_PATH|unix.O_DIRECTORY|unix.O_CLOEXEC, 0)
		if err != nil {
			return err
		}
		previous := current
		current = os.NewFile(uintptr(up), "destination ancestor")
		previous.Close()
		ancestor, err := current.Stat()
		if err != nil {
			return err
		}
		if os.SameFile(info, ancestor) {
			return ErrPathEscape
		}
	}
}

func copyEntry(from *os.Root, src string, to *os.Root, dst string, copiedRoot os.FileInfo) error {
	info, err := from.Lstat(src)
	if err != nil {
		return err
	}
	switch {
	case info.Mode()&os.ModeSymlink != 0:
		target, err := from.Readlink(src)
		if err != nil {
			return err
		}
		return to.Symlink(target, dst)
	case info.IsDir():
		dir, err := from.OpenFile(src, unix.O_RDONLY|unix.O_DIRECTORY|unix.O_NOFOLLOW, 0)
		if err != nil {
			return err
		}
		defer dir.Close()
		actual, err := dir.Stat()
		if err != nil {
			return err
		}
		if copiedRoot != nil && os.SameFile(actual, copiedRoot) {
			return errors.New("cannot copy a directory into itself")
		}
		source, err := rootFromDescriptor(dir)
		if err != nil {
			return err
		}
		defer source.Close()
		names, err := dir.Readdirnames(-1)
		if err != nil {
			return err
		}
		if err := to.Mkdir(dst, 0o700); err != nil {
			return err
		}
		targetDir, err := to.OpenFile(dst, unix.O_RDONLY|unix.O_DIRECTORY|unix.O_NOFOLLOW, 0)
		if err != nil {
			return err
		}
		defer targetDir.Close()
		target, err := rootFromDescriptor(targetDir)
		if err != nil {
			return err
		}
		defer target.Close()
		if copiedRoot == nil {
			copiedRoot, err = targetDir.Stat()
			if err != nil {
				return err
			}
		}
		for _, name := range names {
			if err := copyEntry(source, name, target, name, copiedRoot); err != nil {
				return err
			}
		}
		return targetDir.Chmod(actual.Mode().Perm())
	case info.Mode().IsRegular():
		input, err := from.OpenFile(src, unix.O_RDONLY|unix.O_NONBLOCK|unix.O_NOFOLLOW, 0)
		if err != nil {
			return err
		}
		defer input.Close()
		actual, err := input.Stat()
		if err != nil {
			return err
		}
		if !actual.Mode().IsRegular() {
			return ErrNotFile
		}
		output, err := to.OpenFile(dst, os.O_WRONLY|os.O_CREATE|os.O_EXCL, actual.Mode().Perm())
		if err != nil {
			return err
		}
		_, copyErr := io.Copy(output, input)
		return errors.Join(copyErr, output.Close())
	default:
		return ErrNotFile
	}
}

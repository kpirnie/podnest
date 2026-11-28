// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package fileops

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"strconv"
	"strings"

	"golang.org/x/sys/unix"
)

// RunHelper performs a single operation inside the SFTP container as the site UID.
func RunHelper(args []string) int {
	if err := runHelper(args); err != nil {
		fmt.Fprintln(os.Stderr, err)
		switch {
		case errors.Is(err, ErrNotFile):
			return 20
		case errors.Is(err, ErrTooLarge):
			return 21
		case errors.Is(err, ErrBinary):
			return 22
		case errors.Is(err, ErrRootProtected):
			return 23
		case errors.Is(err, os.ErrExist):
			return 24
		case errors.Is(err, ErrPathEscape) || isRootEscape(err):
			return 25
		case errors.Is(err, os.ErrNotExist):
			return 26
		default:
			return 1
		}
	}
	return 0
}

func runHelper(args []string) error {
	if len(args) < 3 || len(args) > 4 {
		return errors.New("invalid file operation arguments")
	}
	op, site, name := args[0], args[1], args[2]
	if site == "" || site == "." || site == ".." || strings.ContainsRune(site, '/') {
		return ErrPathEscape
	}

	// Open each site-root component without following symlinks. The root handle
	// then confines subsequent path resolution, including concurrent link swaps.
	home, err := os.OpenRoot("/home")
	if err != nil {
		return err
	}
	defer home.Close()
	siteDir, err := home.OpenFile(site, unix.O_PATH|unix.O_DIRECTORY|unix.O_NOFOLLOW, 0)
	if err != nil {
		return err
	}
	defer siteDir.Close()
	html, err := unix.Openat(int(siteDir.Fd()), "html", unix.O_PATH|unix.O_DIRECTORY|unix.O_NOFOLLOW|unix.O_CLOEXEC, 0)
	if err != nil {
		return err
	}
	dir := os.NewFile(uintptr(html), "html")
	defer dir.Close()
	root, err := rootFromDescriptor(dir)
	if err != nil {
		return err
	}
	defer root.Close()

	if op == "move" || op == "copy" || op == "chmod" {
		if len(args) != 4 {
			return errors.New("missing file operation argument")
		}
		switch op {
		case "move":
			return moveRoot(root, name, args[3])
		case "copy":
			return copyRoot(root, name, args[3])
		case "chmod":
			mode, err := validateMode(args[3])
			if err != nil {
				return err
			}
			bits, err := strconv.ParseUint(mode, 8, 32)
			if err != nil {
				return err
			}
			target, err := root.OpenFile(name, unix.O_RDONLY|unix.O_NONBLOCK, 0)
			if errors.Is(err, os.ErrPermission) {
				target, err = root.OpenFile(name, unix.O_WRONLY|unix.O_NONBLOCK, 0)
			}
			if err != nil {
				return err
			}
			defer target.Close()
			return unix.Fchmod(int(target.Fd()), uint32(bits))
		}
	}
	switch op {
	case "list":
		return listRoot(root, name)
	case "mkdir":
		return root.Mkdir(name, 0o777)
	case "create":
		file, err := root.OpenFile(name, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o666)
		if err != nil {
			return err
		}
		return file.Close()
	case "delete":
		if name == "." {
			return ErrRootProtected
		}
		return root.RemoveAll(name)
	}

	flags := unix.O_RDONLY | unix.O_NONBLOCK
	switch op {
	case "read", "download":
	case "write":
		flags = unix.O_WRONLY | unix.O_NONBLOCK | unix.O_CREAT
	default:
		return errors.New("unknown file operation")
	}

	file, err := root.OpenFile(name, flags, 0o666)
	if err != nil {
		return err
	}
	defer file.Close()
	info, err := file.Stat()
	if err != nil {
		return err
	}
	if !info.Mode().IsRegular() {
		return ErrNotFile
	}

	switch op {
	case "download":
		_, err = io.Copy(os.Stdout, file)
		return err
	case "write":
		// Truncate only after verifying the same descriptor is a regular file.
		if err := file.Truncate(0); err != nil {
			return err
		}
		if _, err := io.Copy(file, os.Stdin); err != nil {
			return err
		}
		return file.Close()
	default:
		if info.Size() > maxEditSize {
			return ErrTooLarge
		}
		content, err := io.ReadAll(io.LimitReader(file, maxEditSize+1))
		if err != nil {
			return err
		}
		if len(content) > maxEditSize {
			return ErrTooLarge
		}
		if bytes.IndexByte(content, 0) >= 0 {
			return ErrBinary
		}
		return json.NewEncoder(os.Stdout).Encode(FileContent{
			Content: string(content), Size: int64(len(content)), Mode: modeOctal(info.Mode()),
		})
	}
}

func rootFromDescriptor(dir *os.File) (*os.Root, error) {
	return os.OpenRoot("/proc/self/fd/" + strconv.FormatUint(uint64(dir.Fd()), 10))
}

// Go's os.Root reports confinement failures through an unexported sentinel.
func isRootEscape(err error) bool {
	var pathErr *os.PathError
	return errors.As(err, &pathErr) && pathErr.Err.Error() == "path escapes from parent"
}

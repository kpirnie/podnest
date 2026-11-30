// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/spf13/cobra"
	"golang.org/x/sys/unix"
)

// resetPermsDryRun previews ownership changes without applying them.
var resetPermsDryRun bool

// resetPermsCmd repairs site ownership from the host namespace.
var resetPermsCmd = &cobra.Command{
	Use:   "reset-perms",
	Short: "Reset host-side ownership for all hosted sites",
	Args:  cobra.NoArgs,
	RunE:  runResetPerms,
}

// resetSiteOwner holds the assigned and mapped ownership of a site.
type resetSiteOwner struct {
	Name    string `json:"name"`
	UID     int    `json:"uid"`
	GID     int    `json:"gid"`
	HostUID int    `json:"-"`
	HostGID int    `json:"-"`
}

// resetIDMapping represents a user namespace ID mapping.
type resetIDMapping struct {
	inside  uint64
	outside uint64
	count   uint64
}

// resetPermsStats tracks the outcome of an ownership repair.
type resetPermsStats struct {
	changed int
	failed  int
	skipped int
}

func init() {
	resetPermsCmd.Flags().BoolVar(
		&resetPermsDryRun,
		"dry-run",
		false,
		"Preview ownership changes without applying them",
	)

	rootCmd.AddCommand(resetPermsCmd)
}

// runResetPerms resolves the installed environment and repairs hosted sites.
func runResetPerms(cmd *cobra.Command, args []string) error {

	// retrieve the installation state
	s, err := loadState()
	if err != nil {
		return err
	}

	// retrieve assigned ownership from the PodNest container
	output, err := userOut(s.User, s.UID,
		"podman", "exec", "podnest",
		"podnest", "site-owners",
		"--app-path", "/opt/podnest",
	)
	if err != nil {
		return fmt.Errorf("retrieve site owners: %w", err)
	}

	var owners []resetSiteOwner

	if err := json.Unmarshal([]byte(output), &owners); err != nil {
		return fmt.Errorf("decode site owners: %w", err)
	}

	// retrieve the actual rootless namespace mappings
	uidMap, err := getResetIDMapping(s, "uid")
	if err != nil {
		return err
	}

	gidMap, err := getResetIDMapping(s, "gid")
	if err != nil {
		return err
	}

	// validate and translate all ownership records before making changes
	seen := make(map[string]bool)

	for i := range owners {
		owner := &owners[i]

		if !filepath.IsLocal(owner.Name) ||
			filepath.Base(owner.Name) != owner.Name ||
			owner.Name == "." ||
			owner.UID <= 0 ||
			owner.GID != owner.UID ||
			seen[owner.Name] {
			return fmt.Errorf("invalid ownership record for %q", owner.Name)
		}

		seen[owner.Name] = true

		owner.HostUID, err = mapResetID(owner.UID, uidMap)
		if err != nil {
			return fmt.Errorf("map UID for %q: %w", owner.Name, err)
		}

		owner.HostGID, err = mapResetID(owner.GID, gidMap)
		if err != nil {
			return fmt.Errorf("map GID for %q: %w", owner.Name, err)
		}
	}

	// open the installed data directory without following symlinks
	dataFD, err := unix.Openat2(
		unix.AT_FDCWD,
		s.DataPath,
		&unix.OpenHow{
			Flags: uint64(
				unix.O_PATH |
					unix.O_DIRECTORY |
					unix.O_NOFOLLOW |
					unix.O_CLOEXEC,
			),
			Resolve: unix.RESOLVE_NO_SYMLINKS,
		},
	)
	if err != nil {
		return fmt.Errorf("open installation directory: %w", err)
	}
	defer unix.Close(dataFD)

	// pin the sites directory
	sitesFD, err := openResetPath(
		dataFD, "sites",
		unix.O_PATH|unix.O_DIRECTORY,
	)
	if err != nil {
		return fmt.Errorf("open sites directory: %w", err)
	}
	defer unix.Close(sitesFD)

	if resetPermsDryRun {
		fmt.Println("DRY RUN: No ownership changes will be applied")
	}

	total := resetPermsStats{}

	// repair each registered hosted site independently
	for _, owner := range owners {
		if err := cmd.Context().Err(); err != nil {
			return err
		}

		fmt.Printf("\nSITE: %s\n", owner.Name)
		fmt.Printf("  Site UID/GID: %d:%d\n", owner.UID, owner.GID)
		fmt.Printf("  Host UID/GID: %d:%d\n", owner.HostUID, owner.HostGID)

		stats := repairResetSite(
			cmd.Context(), sitesFD, owner,
		)

		label := "Changed"
		if resetPermsDryRun {
			label = "Would change"
		}

		fmt.Printf("  %s: %d\n", label, stats.changed)
		fmt.Printf("  Failed:  %d\n", stats.failed)
		fmt.Printf("  Skipped: %d\n", stats.skipped)

		total.changed += stats.changed
		total.failed += stats.failed
		total.skipped += stats.skipped
	}

	// report the aggregate results
	label := "Changed"
	if resetPermsDryRun {
		label = "Would change"
	}

	fmt.Printf("\nTOTAL:\n")
	fmt.Printf("  Sites:   %d\n", len(owners))
	fmt.Printf("  %s: %d\n", label, total.changed)
	fmt.Printf("  Failed:  %d\n", total.failed)
	fmt.Printf("  Skipped: %d\n", total.skipped)

	if err := cmd.Context().Err(); err != nil {
		return err
	}

	if total.failed > 0 {
		return fmt.Errorf("%d ownership repair operation(s) failed", total.failed)
	}

	return nil
}

// getResetIDMapping retrieves a namespace mapping as the PodNest service user.
func getResetIDMapping(s *State, kind string) ([]resetIDMapping, error) {

	// query the actual Podman user namespace
	output, err := userOut(s.User, s.UID,
		"podman", "unshare", "cat",
		"/proc/self/"+kind+"_map",
	)
	if err != nil {
		return nil, fmt.Errorf("retrieve %s mapping: %w", kind, err)
	}

	var mappings []resetIDMapping

	// parse the namespace mapping ranges
	for _, line := range strings.Split(strings.TrimSpace(output), "\n") {
		fields := strings.Fields(line)

		if len(fields) != 3 {
			return nil, fmt.Errorf("invalid %s mapping: %q", kind, line)
		}

		inside, err := strconv.ParseUint(fields[0], 10, 32)
		if err != nil {
			return nil, err
		}

		outside, err := strconv.ParseUint(fields[1], 10, 32)
		if err != nil {
			return nil, err
		}

		count, err := strconv.ParseUint(fields[2], 10, 32)
		if err != nil {
			return nil, err
		}

		if count == 0 ||
			inside+count > uint64(1)<<32 ||
			outside+count > uint64(1)<<32 {
			return nil, fmt.Errorf("invalid %s mapping range", kind)
		}

		mappings = append(mappings, resetIDMapping{
			inside:  inside,
			outside: outside,
			count:   count,
		})
	}

	return mappings, nil
}

// mapResetID translates a namespace ID to its corresponding host ID.
func mapResetID(id int, mappings []resetIDMapping) (int, error) {

	if id <= 0 {
		return 0, fmt.Errorf("invalid namespace ID %d", id)
	}

	value := uint64(id)

	for _, mapping := range mappings {
		if value >= mapping.inside &&
			value-mapping.inside < mapping.count {

			mapped := mapping.outside + value - mapping.inside

			// never assign ownership to host root or an invalid ID
			if mapped == 0 || mapped >= uint64(1)<<32-1 {
				return 0, fmt.Errorf("invalid mapped host ID %d", mapped)
			}

			return int(mapped), nil
		}
	}

	return 0, fmt.Errorf("namespace ID %d is not mapped", id)
}

// openResetPath opens an entry without traversing symlinks or mounts.
func openResetPath(root int, path string, flags int) (int, error) {

	return unix.Openat2(root, path, &unix.OpenHow{
		Flags: uint64(
			flags |
				unix.O_NOFOLLOW |
				unix.O_CLOEXEC,
		),
		Resolve: unix.RESOLVE_BENEATH |
			unix.RESOLVE_NO_SYMLINKS |
			unix.RESOLVE_NO_XDEV,
	})
}

// repairResetSite locks the site directory and repairs its hosted content.
func repairResetSite(
	ctx context.Context,
	sitesFD int,
	owner resetSiteOwner,
) resetPermsStats {

	stats := resetPermsStats{}

	// pin the registered site directory
	fd, err := openResetPath(
		sitesFD, owner.Name,
		unix.O_RDONLY|unix.O_DIRECTORY,
	)
	if err != nil {
		fmt.Printf("  ERROR: open site directory: %v\n", err)
		stats.failed++
		return stats
	}
	defer unix.Close(fd)

	// serialize repairs with the existing container-side permissions manager
	if err := unix.Flock(fd, unix.LOCK_EX|unix.LOCK_NB); err != nil {
		fmt.Printf("  ERROR: lock site directory: %v\n", err)
		stats.failed++
		return stats
	}

	// only repair ownership beneath the site's html directory
	walkResetOwnership(
		ctx, fd, "html", owner, &stats,
	)

	return stats
}

// walkResetOwnership recursively repairs pinned filesystem entries.
func walkResetOwnership(
	ctx context.Context,
	root int,
	path string,
	owner resetSiteOwner,
	stats *resetPermsStats,
) {

	if ctx.Err() != nil {
		return
	}

	// resolve every entry from the pinned site directory
	flags := unix.O_PATH

	if path == "html" {
		flags |= unix.O_DIRECTORY
	}

	fd, err := openResetPath(root, path, flags)
	if err != nil {
		if errors.Is(err, unix.EXDEV) ||
			errors.Is(err, unix.ELOOP) ||
			(path != "html" && errors.Is(err, unix.ENOENT)) {
			stats.skipped++
			return
		}

		fmt.Printf("  ERROR: %q: %v\n", path, err)
		stats.failed++
		return
	}
	defer unix.Close(fd)

	var st unix.Stat_t

	if err := unix.Fstat(fd, &st); err != nil {
		fmt.Printf("  ERROR: stat %q: %v\n", path, err)
		stats.failed++
		return
	}

	kind := st.Mode & unix.S_IFMT

	// skip symlinks and special files
	if kind != unix.S_IFDIR && kind != unix.S_IFREG {
		stats.skipped++
		return
	}

	// never modify multiply-linked regular files
	if kind == unix.S_IFREG && st.Nlink != 1 {
		stats.skipped++
		return
	}

	// only repair ownership when it differs from the assigned identity
	if int(st.Uid) != owner.HostUID ||
		int(st.Gid) != owner.HostGID {

		if resetPermsDryRun {
			fmt.Printf(
				"  WOULD CHANGE: %q (%d:%d -> %d:%d)\n",
				filepath.Join(owner.Name, path),
				st.Uid, st.Gid,
				owner.HostUID, owner.HostGID,
			)
			stats.changed++
		} else {

			// change ownership directly on the pinned inode
			err := unix.Fchownat(
				fd, "",
				owner.HostUID,
				owner.HostGID,
				unix.AT_EMPTY_PATH,
			)

			if err != nil {
				fmt.Printf("  ERROR: chown %q: %v\n", path, err)
				stats.failed++
			} else {
				stats.changed++
			}
		}
	}

	// regular files have no descendants
	if kind != unix.S_IFDIR {
		return
	}

	// open the pinned directory for enumeration
	dirFD, err := unix.Openat(
		fd, ".",
		unix.O_RDONLY|unix.O_DIRECTORY|unix.O_CLOEXEC,
		0,
	)
	if err != nil {
		fmt.Printf("  ERROR: read directory %q: %v\n", path, err)
		stats.failed++
		return
	}

	dir := os.NewFile(uintptr(dirFD), path)
	defer dir.Close()

	// enumerate entries in batches to bound memory consumption
	for {
		names, readErr := dir.Readdirnames(128)

		for _, name := range names {
			if ctx.Err() != nil {
				return
			}

			walkResetOwnership(
				ctx,
				root,
				filepath.Join(path, name),
				owner,
				stats,
			)
		}

		if errors.Is(readErr, io.EOF) {
			return
		}

		if readErr != nil {
			fmt.Printf("  ERROR: read directory %q: %v\n", path, readErr)
			stats.failed++
			return
		}
	}
}

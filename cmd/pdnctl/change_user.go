// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package main

// This file defines the change-user subcommand — move a rootless install to
// another Linux account and recreate the site's pods in its Podman storage.
import (
	"bufio"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"os"
	"os/user"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	"github.com/spf13/cobra"
	"golang.org/x/sys/unix"
)

// flags for the change-user subcommand
var (
	changeUserTarget    string
	changeUserRemoveOld bool
)

// changeUserName accepts local account names without option or path characters.
var changeUserName = regexp.MustCompile(`^[A-Za-z_][A-Za-z0-9_.-]*\$?$`)

// changeUserCmd moves an existing rootless PodNest install.
var changeUserCmd = &cobra.Command{
	Use:   "change-user",
	Short: "Move the rootless PodNest install to a different user",
	Args:  cobra.NoArgs,
	RunE:  runChangeUser,
}

// wire up the change-user flags
func init() {
	changeUserCmd.Flags().StringVar(&changeUserTarget, "user", "", "the new dedicated user PodNest runs under")
	changeUserCmd.Flags().BoolVar(&changeUserRemoveOld, "remove-old", false, "delete the old user after the move succeeds")
	changeUserCmd.MarkFlagRequired("user")
	rootCmd.AddCommand(changeUserCmd)
}

// runChangeUser stops the old install, moves its data, and recreates its pods.
func runChangeUser(cmd *cobra.Command, args []string) (err error) {
	old, err := loadState()
	if err != nil {
		return err
	}
	lock, err := lockPanelUpdate()
	if err != nil {
		return err
	}
	defer lock.Close()
	old, err = loadState()
	if err != nil {
		return err
	}

	if len(changeUserTarget) > 32 || !changeUserName.MatchString(changeUserTarget) || changeUserTarget == "root" || changeUserTarget == old.User {
		return fmt.Errorf("--user must name a different non-root Linux account")
	}
	oldAccount, err := user.Lookup(old.User)
	if err != nil {
		return fmt.Errorf("look up current PodNest user: %w", err)
	}
	if old.UID <= 0 || oldAccount.Uid != strconv.Itoa(old.UID) ||
		!filepath.IsAbs(old.DataPath) || old.DataPath == "/" || filepath.Clean(old.DataPath) != old.DataPath ||
		!validVersion(old.Version) || old.Port < 1 || old.Port > 65535 {
		return fmt.Errorf("invalid existing install state in %s", statePath)
	}
	oldData, err := openChangeUserDir(filepath.Dir(old.DataPath))
	if err != nil {
		return fmt.Errorf("open source data parent: %w", err)
	}
	defer oldData.Close()
	oldHome, err := openChangeUserDir(oldAccount.HomeDir)
	if err != nil {
		return fmt.Errorf("open old home: %w", err)
	}
	defer oldHome.Close()
	dataName := filepath.Base(old.DataPath)
	if err := checkChangeUserPath(changeUserPath(oldData, dataName), true, false); err != nil {
		return err
	}
	if err := checkChangeUserEnv(changeUserPath(oldHome, pnEnvName)); err != nil {
		return err
	}

	fmt.Printf(">>> Preparing PodNest user %s\n", changeUserTarget)
	target, err := user.Lookup(changeUserTarget)
	var unknown user.UnknownUserError
	if errors.As(err, &unknown) {
		if err := run("useradd", "-m", "-s", "/usr/sbin/nologin", changeUserTarget); err != nil {
			return fmt.Errorf("create new PodNest user: %w", err)
		}
		target, err = user.Lookup(changeUserTarget)
	}
	if err != nil {
		return fmt.Errorf("look up new PodNest user: %w", err)
	}
	uid, err := strconv.Atoi(target.Uid)
	if err != nil || uid <= 0 || uid == old.UID {
		return fmt.Errorf("new PodNest user must have a different non-root UID")
	}
	gid, err := strconv.Atoi(target.Gid)
	if err != nil || gid <= 0 {
		return fmt.Errorf("new PodNest user must have a non-root primary group")
	}

	next := *old
	next.User, next.UID = changeUserTarget, uid
	next.DataPath = filepath.Join(target.HomeDir, "sites")
	next.UnitPath = filepath.Join(target.HomeDir, ".config/systemd/user/podnest.service")
	if changeUserPathsOverlap(target.HomeDir, oldAccount.HomeDir) || changeUserPathsOverlap(target.HomeDir, old.DataPath) {
		return fmt.Errorf("new home overlaps the old home or data path")
	}
	newHome, err := openChangeUserDir(target.HomeDir)
	if err != nil {
		return fmt.Errorf("open new home: %w", err)
	}
	defer newHome.Close()
	var homeStat unix.Stat_t
	if err := unix.Fstat(int(newHome.Fd()), &homeStat); err != nil {
		return err
	}
	if int(homeStat.Uid) != uid {
		return fmt.Errorf("new home %s must belong to %s", target.HomeDir, next.User)
	}
	var oldHomeStat unix.Stat_t
	if err := unix.Fstat(int(oldHome.Fd()), &oldHomeStat); err != nil {
		return err
	}
	if homeStat.Dev == oldHomeStat.Dev && homeStat.Ino == oldHomeStat.Ino {
		return fmt.Errorf("old and new homes resolve to the same directory")
	}
	if err := checkChangeUserPath(changeUserPath(newHome, "sites"), true, true); err != nil {
		return err
	}
	if err := checkChangeUserPath(changeUserPath(newHome, pnEnvName), false, true); err != nil {
		return err
	}

	// assign missing subordinate ranges and bring up the target's user manager
	for _, kind := range []string{"uid", "gid"} {
		if !fileHasPrefix("/etc/sub"+kind, next.User+":") && !fileHasPrefix("/etc/sub"+kind, target.Uid+":") {
			if err := run("usermod", "--add-sub"+kind+"s", "200000-265535", next.User); err != nil {
				return fmt.Errorf("assign subordinate %ss: %w", kind, err)
			}
		}
	}
	if err := run("loginctl", "enable-linger", next.User); err != nil {
		return fmt.Errorf("enable linger for %s: %w", next.User, err)
	}
	if err := run("systemctl", "start", fmt.Sprintf("user@%d.service", next.UID)); err != nil {
		return fmt.Errorf("start new user manager: %w", err)
	}
	runtimeDir := fmt.Sprintf("/run/user/%d", next.UID)
	if !waitForPath(runtimeDir, 10, isDir) {
		return fmt.Errorf("new user manager did not create %s", runtimeDir)
	}
	if err := prepareChangeUserSocket(&next, target.HomeDir, runtimeDir); err != nil {
		return err
	}

	// capture live sites and the actual mappings before stopping the old install
	running, err := userOut(old.User, old.UID, "podman", "pod", "ps",
		"--filter", "status=running", "--filter", "name=^pn-", "--format", "{{.Name}}")
	if err != nil {
		return fmt.Errorf("list running site pods: %w", err)
	}
	owners, err := newChangeUserOwners(old, &next)
	if err != nil {
		return err
	}

	// stage the move in the target filesystem and retain displaced data on failure
	stagePath, err := os.MkdirTemp(changeUserPath(newHome, "."), ".pdnctl-change-user-")
	if err != nil {
		return fmt.Errorf("create migration staging directory: %w", err)
	}
	stageName := filepath.Base(stagePath)
	stageFD, err := openResetPath(int(newHome.Fd()), stageName, unix.O_RDONLY|unix.O_DIRECTORY)
	if err != nil {
		return fmt.Errorf("open migration staging directory: %w", err)
	}
	stageDisplay := filepath.Join(target.HomeDir, stageName)
	stage := os.NewFile(uintptr(stageFD), stageDisplay)
	defer stage.Close()
	var stageStat unix.Stat_t
	if err := unix.Fstat(stageFD, &stageStat); err != nil {
		return err
	}
	if stageStat.Uid != 0 || stageStat.Mode&0777 != 0700 {
		return fmt.Errorf("migration staging directory %s must be root-owned and private", stageDisplay)
	}
	stateUser := old.User
	sitesAt, envAt := old.DataPath, filepath.Join(oldAccount.HomeDir, pnEnvName)
	quiescing, moveStarted := false, false
	defer func() {
		if err != nil && quiescing {
			err = fmt.Errorf("%w; %s points to %s; site data at %s; environment file at %s", err, statePath, stateUser, sitesAt, envAt)
			if moveStarted {
				err = fmt.Errorf("%w; retained migration staging at %s", err, stageDisplay)
				return
			}
		}
		var current unix.Stat_t
		cleanupErr := unix.Fstatat(int(newHome.Fd()), stageName, &current, unix.AT_SYMLINK_NOFOLLOW)
		if cleanupErr == nil && (current.Dev != stageStat.Dev || current.Ino != stageStat.Ino) {
			cleanupErr = fmt.Errorf("staging directory changed during migration")
		}
		if cleanupErr == nil {
			cleanupErr = removeChangeUserTree(newHome, stageName)
		}
		if cleanupErr != nil {
			fmt.Printf("WARNING: clean staging directory %s: %v\n", stageDisplay, cleanupErr)
		}
	}()

	fmt.Printf(">>> Stopping PodNest under %s\n", old.User)
	quiescing = true
	for _, command := range [][]string{
		{"systemctl", "--user", "disable", "--now", "podnest.service"},
		{"podman", "rm", "--force", "--ignore", "podnest"},
		{"podman", "pod", "stop", "--all"},
		{"podman", "stop", "--all"},
		{"systemctl", "--user", "disable", "--now", "podman.socket"},
	} {
		if err := userRun(old.User, old.UID, command...); err != nil {
			return fmt.Errorf("quiesce old install (%s): %w", strings.Join(command, " "), err)
		}
	}

	// validate the tree while it is quiescent, before moving either source path
	if err := walkChangeUserTree(oldData, dataName, owners.validate); err != nil {
		return fmt.Errorf("check site data: %w", err)
	}
	if err := checkChangeUserEnv(changeUserPath(oldHome, pnEnvName)); err != nil {
		return err
	}
	fmt.Printf(">>> Moving PodNest data to %s\n", next.DataPath)
	moveStarted = true
	copiedData, err := stageChangeUserPath(oldData, dataName, stage, "sites")
	if err != nil {
		return fmt.Errorf("move site data: %w", err)
	}
	sitesAt = filepath.Join(stageDisplay, "sites")
	copiedEnv, err := stageChangeUserPath(oldHome, pnEnvName, stage, pnEnvName)
	if err != nil {
		return fmt.Errorf("move environment file: %w", err)
	}
	envAt = filepath.Join(stageDisplay, pnEnvName)
	if err := walkChangeUserTree(stage, "sites", owners.apply); err != nil {
		return fmt.Errorf("remap site ownership: %w", err)
	}

	// keep the data private even if the two accounts share subordinate IDs
	dataFD, err := openResetPath(stageFD, "sites", unix.O_RDONLY|unix.O_DIRECTORY)
	if err != nil {
		return fmt.Errorf("open staged site data: %w", err)
	}
	err = unix.Fchown(dataFD, uid, gid)
	if err == nil {
		err = unix.Fchmod(dataFD, 0700)
	}
	unix.Close(dataFD)
	if err != nil {
		return fmt.Errorf("set ownership and mode on staged site data: %w", err)
	}
	envPath := changeUserPath(stage, pnEnvName)
	if err := checkChangeUserEnv(envPath); err != nil {
		return err
	}
	if err := os.Chown(envPath, uid, gid); err != nil {
		return err
	}
	if err := publishChangeUserPath(stage, newHome, "sites", true); err != nil {
		return err
	}
	sitesAt = next.DataPath
	if err := publishChangeUserPath(stage, newHome, pnEnvName, false); err != nil {
		return err
	}
	envAt = filepath.Join(target.HomeDir, pnEnvName)
	if err := checkPNEnv(changeUserPath(newHome, pnEnvName)); err != nil {
		return err
	}

	// install a fresh unit and switch state before starting the new service
	unit := buildUnit(next.Version, next.TZ)
	if next.Port != installPort {
		unit = strings.Replace(unit, fmt.Sprintf(" --port %d ", installPort), fmt.Sprintf(" --port %d ", next.Port), 1)
	}
	if err := writePodNestUserUnit(&next, next.UnitPath, unit); err != nil {
		return fmt.Errorf("write new PodNest unit: %w", err)
	}
	if err := userRun(next.User, next.UID, "systemctl", "--user", "daemon-reload"); err != nil {
		return err
	}
	if err := saveState(&next); err != nil {
		return fmt.Errorf("save new install state: %w", err)
	}
	stateUser = next.User
	if err := userRun(next.User, next.UID, "systemctl", "--user", "enable", "podnest.service"); err != nil {
		return err
	}
	if err := updatePanel(); err != nil {
		return fmt.Errorf("update and start PodNest under %s: %w", next.User, err)
	}
	if !waitForContainer(&next, "podnest", 120) {
		return fmt.Errorf("podnest container did not start under %s", next.User)
	}

	// recreate from the current install and restore sites that were previously running
	fmt.Println(">>> Recreating site pods")
	recreateErr := userRun(next.User, next.UID, "podman", "exec", "podnest",
		"podnest", "recreate", "--all", "--app-path", "/opt/podnest", "--socket", "/run/podman/podman.sock")
	if recreateErr != nil {
		recreateErr = fmt.Errorf("recreate site pods: %w", recreateErr)
	}
	var restartErrors []error
	for _, pod := range strings.Fields(running) {
		name, ok := strings.CutPrefix(pod, "pn-")
		if !ok || name == "" {
			continue
		}
		if err := userRun(next.User, next.UID, "podman", "exec", "podnest",
			"podnest", "restart-site", "--app-path", "/opt/podnest", "--socket", "/run/podman/podman.sock", "--", name); err != nil {
			fmt.Printf("WARNING: restart site %s: %v\n", name, err)
			restartErrors = append(restartErrors, fmt.Errorf("restart site %s: %w", name, err))
		}
	}
	fmt.Println(">>> Repairing site ownership")
	if err := errors.Join(recreateErr, errors.Join(restartErrors...), runResetPerms(cmd, args)); err != nil {
		return err
	}

	// retire the old unit and any source files retained by a cross-filesystem copy
	oldUnitDir := filepath.Join(oldAccount.HomeDir, ".config/systemd/user")
	if err := userRun(old.User, old.UID, "rm", "-f", "--", old.UnitPath,
		filepath.Join(oldUnitDir, "podman.socket.d/override.conf"),
		filepath.Join(oldUnitDir, "sockets.target.wants/podman.socket")); err != nil {
		return fmt.Errorf("remove old PodNest unit and socket settings: %w", err)
	}
	if err := userRun(old.User, old.UID, "systemctl", "--user", "daemon-reload"); err != nil {
		return err
	}
	if err := run("loginctl", "disable-linger", old.User); err != nil {
		return fmt.Errorf("disable linger for %s: %w", old.User, err)
	}
	if copiedData {
		if err := removeChangeUserTree(oldData, dataName); err != nil {
			return fmt.Errorf("remove copied source data: %w", err)
		}
	}
	if copiedEnv {
		if err := os.Remove(changeUserPath(oldHome, pnEnvName)); err != nil {
			return fmt.Errorf("remove copied source environment file: %w", err)
		}
	}
	if changeUserRemoveOld {
		if err := removeChangeUserAccount(old); err != nil {
			return err
		}
	}
	fmt.Printf(">>> Done. PodNest is running under %s with data at %s\n", next.User, next.DataPath)
	return nil
}

// prepareChangeUserSocket configures the new socket without stopping a live install.
func prepareChangeUserSocket(s *State, home, runtimeDir string) error {
	active, err := userOut(s.User, s.UID, "systemctl", "--user", "show", "podnest.service", "--property=ActiveState", "--value")
	if err != nil {
		return fmt.Errorf("check new user's PodNest service: %w", err)
	}
	if state := strings.TrimSpace(active); state != "inactive" && state != "failed" {
		return fmt.Errorf("new user's PodNest service is %s", state)
	}
	running, err := userOut(s.User, s.UID, "podman", "ps", "--format", "{{.Names}}")
	if err != nil {
		return fmt.Errorf("check new user's running containers: %w", err)
	}
	for _, name := range strings.Fields(running) {
		if name == "podnest" || strings.HasPrefix(name, "pn-") || strings.HasPrefix(name, "podnest-") {
			return fmt.Errorf("new user already has a running PodNest container: %s", name)
		}
	}

	userUnitDir := filepath.Join(home, ".config/systemd/user")
	dropin := filepath.Join(userUnitDir, "podman.socket.d/override.conf")
	if err := userRun(s.User, s.UID, "mkdir", "-p", "--", filepath.Dir(dropin)); err != nil {
		return err
	}
	if err := writePodNestUserUnit(s, dropin, "[Socket]\nRemoveOnStop=yes\n"); err != nil {
		return fmt.Errorf("write new Podman socket override: %w", err)
	}
	for _, command := range [][]string{
		{"systemctl", "--user", "stop", "podman.socket"},
		{"rm", "-f", "--", filepath.Join(userUnitDir, "sockets.target.wants/podman.socket")},
		{"rm", "-f", "--", filepath.Join(runtimeDir, "podman/podman.sock")},
		{"systemctl", "--user", "daemon-reload"},
		{"systemctl", "--user", "enable", "--now", "podman.socket"},
	} {
		if err := userRun(s.User, s.UID, command...); err != nil {
			return fmt.Errorf("prepare new socket (%s): %w", strings.Join(command, " "), err)
		}
	}
	socket := filepath.Join(runtimeDir, "podman/podman.sock")
	if !waitForPath(socket, 10, isSocket) {
		return fmt.Errorf("rootless socket missing at %s", socket)
	}
	return nil
}

// writePodNestUserUnit replaces a user unit without following a target link as root.
func writePodNestUserUnit(s *State, path, contents string) error {
	command := userCommand(s.User, s.UID, "sh", "-c", `
		tmp=$(mktemp -- "$1.XXXXXXXX") || exit
		trap 'rm -f -- "$tmp"' EXIT
		cat > "$tmp" && chmod 0644 "$tmp" && mv -fT -- "$tmp" "$1"
	`, "sh", path)
	command.Stdin = strings.NewReader(contents)
	return command.Run()
}

// removeChangeUserAccount removes the retired user after a successful move.
func removeChangeUserAccount(s *State) error {
	if err := run("systemctl", "stop", fmt.Sprintf("user@%d.service", s.UID)); err != nil {
		return fmt.Errorf("stop old user manager: %w", err)
	}
	// use shadow-utils to revoke ranges before the account name disappears
	for _, kind := range []string{"uid", "gid"} {
		path := "/etc/sub" + kind
		body, err := os.ReadFile(path)
		if os.IsNotExist(err) {
			continue
		}
		if err != nil {
			return err
		}
		command := []string{}
		for _, line := range strings.Split(string(body), "\n") {
			fields := strings.Split(line, ":")
			if len(fields) != 3 || (fields[0] != s.User && fields[0] != strconv.Itoa(s.UID)) {
				continue
			}
			start, startErr := strconv.ParseUint(fields[1], 10, 32)
			count, countErr := strconv.ParseUint(fields[2], 10, 32)
			if startErr != nil || countErr != nil || count == 0 || start+count > 1<<32 {
				return fmt.Errorf("invalid subordinate range for %s in %s", s.User, path)
			}
			command = append(command, "--del-sub"+kind+"s", fmt.Sprintf("%d-%d", start, start+count-1))
		}
		if len(command) > 0 {
			if err := run("usermod", append(command, "--", s.User)...); err != nil {
				return fmt.Errorf("revoke old subordinate %ss: %w", kind, err)
			}
		}
	}
	if err := run("userdel", "-r", "--", s.User); err != nil {
		return fmt.Errorf("delete old user: %w", err)
	}
	for _, kind := range []string{"uid", "gid"} {
		path := "/etc/sub" + kind
		if fileHasPrefix(path, s.User+":") || fileHasPrefix(path, strconv.Itoa(s.UID)+":") {
			return fmt.Errorf("old user was deleted but subordinate IDs remain in %s", path)
		}
	}
	return nil
}

// openChangeUserDir pins a directory without following symlinks.
func openChangeUserDir(path string) (*os.File, error) {
	if !filepath.IsAbs(path) {
		return nil, fmt.Errorf("expected an absolute directory path: %q", path)
	}
	fd, err := unix.Openat2(unix.AT_FDCWD, path, &unix.OpenHow{
		Flags: unix.O_RDONLY | unix.O_DIRECTORY | unix.O_CLOEXEC | unix.O_NOFOLLOW, Resolve: unix.RESOLVE_NO_SYMLINKS,
	})
	if err != nil {
		return nil, err
	}
	return os.NewFile(uintptr(fd), path), nil
}

// changeUserPath resolves a name relative to a pinned directory.
func changeUserPath(dir *os.File, name string) string {
	return filepath.Join("/proc/self/fd", strconv.FormatUint(uint64(dir.Fd()), 10), name)
}

// changeUserPathsOverlap reports whether either path contains the other.
func changeUserPathsOverlap(a, b string) bool {
	a, b = strings.TrimRight(filepath.Clean(a), "/")+"/", strings.TrimRight(filepath.Clean(b), "/")+"/"
	return strings.HasPrefix(a, b) || strings.HasPrefix(b, a)
}

// checkChangeUserPath refuses symlinks and paths of an unexpected type.
func checkChangeUserPath(path string, directory, optional bool) error {
	info, err := os.Lstat(path)
	if optional && os.IsNotExist(err) {
		return nil
	}
	if err != nil {
		return err
	}
	if (directory && !info.IsDir()) || (!directory && !info.Mode().IsRegular()) {
		return fmt.Errorf("unexpected file type at %s", path)
	}
	return nil
}

// checkChangeUserEnv checks the existing key without printing or altering it.
func checkChangeUserEnv(path string) error {
	if err := checkPNEnv(path); err != nil {
		return err
	}
	f, err := os.OpenFile(path, os.O_RDONLY|unix.O_NOFOLLOW|unix.O_NONBLOCK, 0)
	if err != nil {
		return err
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil {
		return err
	}
	var st unix.Stat_t
	if err := unix.Fstat(int(f.Fd()), &st); err != nil {
		return err
	}
	if !info.Mode().IsRegular() || info.Mode().Perm() != 0600 || st.Nlink != 1 {
		return fmt.Errorf("invalid environment file at %s", path)
	}
	scan := bufio.NewScanner(f)
	valid, found := false, false
	for scan.Scan() {
		key, ok := strings.CutPrefix(strings.TrimSpace(scan.Text()), "PN_SECRET_KEY=")
		if !ok {
			continue
		}
		decoded, err := hex.DecodeString(key)
		valid = !found && err == nil && len(decoded) == 32
		if found {
			break
		}
		found = true
	}
	if err := scan.Err(); err != nil {
		return fmt.Errorf("read environment file: %w", err)
	}
	if !valid {
		return fmt.Errorf("environment file does not contain one valid PN_SECRET_KEY")
	}
	return nil
}

// stageChangeUserPath moves a path into staging or copies it across filesystems.
func stageChangeUserPath(src *os.File, name string, stage *os.File, target string) (bool, error) {
	err := unix.Renameat2(int(src.Fd()), name, int(stage.Fd()), target, unix.RENAME_NOREPLACE)
	if !errors.Is(err, unix.EXDEV) {
		return false, err
	}
	return true, copyChangeUserPath(src, name, changeUserPath(stage, target))
}

// publishChangeUserPath preserves the overwritten destination until migration has succeeded.
func publishChangeUserPath(stage, home *os.File, name string, directory bool) error {
	if err := checkChangeUserPath(changeUserPath(home, name), directory, true); err != nil {
		return err
	}
	homeFD, stageFD := int(home.Fd()), int(stage.Fd())
	backup := "previous-" + name
	err := unix.Renameat2(homeFD, name, stageFD, backup, unix.RENAME_NOREPLACE)
	if err != nil && !errors.Is(err, unix.ENOENT) {
		return fmt.Errorf("stage previous %s: %w", name, err)
	}
	if publishErr := unix.Renameat2(stageFD, name, homeFD, name, unix.RENAME_NOREPLACE); publishErr != nil {
		if err == nil {
			restoreErr := unix.Renameat2(stageFD, backup, homeFD, name, unix.RENAME_NOREPLACE)
			publishErr = errors.Join(publishErr, restoreErr)
		}
		return fmt.Errorf("publish %s: %w", name, publishErr)
	}
	return nil
}

// changeUserOwners maps inode IDs through the old and the new Podman namespaces.
type changeUserOwners struct {
	oldUID, newUID, oldGID, newGID []resetIDMapping
}

// newChangeUserOwners reads both namespaces before the old Podman services stop.
func newChangeUserOwners(old, next *State) (changeUserOwners, error) {
	var owners changeUserOwners
	for _, entry := range []struct {
		state *State
		kind  string
		dest  *[]resetIDMapping
	}{
		{old, "uid", &owners.oldUID}, {next, "uid", &owners.newUID},
		{old, "gid", &owners.oldGID}, {next, "gid", &owners.newGID},
	} {
		mapping, err := getResetIDMapping(entry.state, entry.kind)
		if err != nil {
			return owners, fmt.Errorf("read %s's namespace: %w", entry.state.User, err)
		}
		*entry.dest = mapping
	}
	return owners, nil
}

// remapChangeUserID translates a mapped host ID and preserves IDs outside the old namespace.
func remapChangeUserID(id uint32, old, next []resetIDMapping) (int, error) {
	value := uint64(id)
	for _, from := range old {
		if value < from.outside || value-from.outside >= from.count {
			continue
		}
		inside := from.inside + value - from.outside
		for _, to := range next {
			if inside >= to.inside && inside-to.inside < to.count {
				return int(to.outside + inside - to.inside), nil
			}
		}
		return 0, fmt.Errorf("new namespace does not map ID %d", inside)
	}
	return int(id), nil
}

// ids resolves new ownership and refuses to change an inode with an external link.
func (m changeUserOwners) ids(st *unix.Stat_t) (int, int, error) {
	uid, err := remapChangeUserID(st.Uid, m.oldUID, m.newUID)
	if err != nil {
		return 0, 0, err
	}
	gid, err := remapChangeUserID(st.Gid, m.oldGID, m.newGID)
	if err != nil {
		return 0, 0, err
	}
	if (uid != int(st.Uid) || gid != int(st.Gid)) && st.Mode&unix.S_IFMT != unix.S_IFDIR && st.Nlink > 1 {
		return 0, 0, fmt.Errorf("cannot transfer ownership of a multiply-linked inode")
	}
	return uid, gid, nil
}

// validate checks file types and ownership without changing the source.
func (m changeUserOwners) validate(_ int, st *unix.Stat_t) error {
	switch st.Mode & unix.S_IFMT {
	case unix.S_IFDIR, unix.S_IFREG, unix.S_IFLNK, unix.S_IFSOCK:
		_, _, err := m.ids(st)
		return err
	default:
		return fmt.Errorf("unsupported file type")
	}
}

// apply transfers ownership on the pinned inode, including links themselves.
func (m changeUserOwners) apply(fd int, st *unix.Stat_t) error {
	uid, gid, err := m.ids(st)
	if err != nil {
		return err
	}
	if uid == int(st.Uid) && gid == int(st.Gid) {
		return nil
	}
	kind := st.Mode & unix.S_IFMT
	if err := unix.Fchownat(fd, "", uid, gid, unix.AT_EMPTY_PATH|unix.AT_SYMLINK_NOFOLLOW); err != nil {
		return err
	}
	if kind != unix.S_IFLNK {
		return unix.Chmod(filepath.Join("/proc/self/fd", strconv.Itoa(fd)), st.Mode&07777)
	}
	return nil
}

// walkChangeUserTree visits a tree without following links or nested mounts.
func walkChangeUserTree(parent *os.File, name string, visit func(int, *unix.Stat_t) error) error {
	return readChangeUserEntry(parent, name, func(fd int, st *unix.Stat_t) error {
		if st.Mode&unix.S_IFMT == unix.S_IFDIR {
			if err := readChangeUserChildren(fd, func(dir *os.File, child string) error {
				return walkChangeUserTree(dir, child, visit)
			}); err != nil {
				return err
			}
		}
		return visit(fd, st)
	})
}

// readChangeUserEntry pins an inode for reads or ownership changes.
func readChangeUserEntry(parent *os.File, name string, visit func(int, *unix.Stat_t) error) error {
	fd, err := openResetPath(int(parent.Fd()), name, unix.O_PATH)
	if err != nil {
		return fmt.Errorf("open %s: %w", filepath.Join(parent.Name(), name), err)
	}
	defer unix.Close(fd)
	var st unix.Stat_t
	if err := unix.Fstat(fd, &st); err != nil {
		return err
	}
	if err := visit(fd, &st); err != nil {
		return fmt.Errorf("%s: %w", filepath.Join(parent.Name(), name), err)
	}
	return nil
}

// readChangeUserChildren reads a pinned directory without resolving its original path.
func readChangeUserChildren(fd int, visit func(*os.File, string) error) error {
	dir, err := os.Open(filepath.Join("/proc/self/fd", strconv.Itoa(fd)))
	if err != nil {
		return err
	}
	defer dir.Close()
	for {
		names, err := dir.Readdirnames(128)
		for _, name := range names {
			if err := visit(dir, name); err != nil {
				return err
			}
		}
		if errors.Is(err, io.EOF) {
			return nil
		}
		if err != nil {
			return err
		}
	}
}

// removeChangeUserTree removes a tree without following links or nested mounts.
func removeChangeUserTree(parent *os.File, name string) error {
	return readChangeUserEntry(parent, name, func(fd int, st *unix.Stat_t) error {
		flags := 0
		if st.Mode&unix.S_IFMT == unix.S_IFDIR {
			if err := readChangeUserChildren(fd, removeChangeUserTree); err != nil {
				return err
			}
			flags = unix.AT_REMOVEDIR
		}
		return unix.Unlinkat(int(parent.Fd()), name, flags)
	})
}

// copyChangeUserPath streams a cross-filesystem copy without following source links.
func copyChangeUserPath(parent *os.File, name, target string) error {
	return readChangeUserEntry(parent, name, func(fd int, st *unix.Stat_t) error {
		kind := st.Mode & unix.S_IFMT
		switch kind {
		case unix.S_IFDIR:
			if err := os.Mkdir(target, 0700); err != nil {
				return err
			}
			if err := readChangeUserChildren(fd, func(dir *os.File, child string) error {
				return copyChangeUserPath(dir, child, filepath.Join(target, child))
			}); err != nil {
				return err
			}
		case unix.S_IFREG:
			if err := copyChangeUserFile(fd, target); err != nil {
				return err
			}
		case unix.S_IFLNK:
			var buf [4096]byte
			n, err := unix.Readlinkat(fd, "", buf[:])
			if err != nil {
				return err
			}
			if n == len(buf) {
				return fmt.Errorf("symbolic link target is too long")
			}
			if err := os.Symlink(string(buf[:n]), target); err != nil {
				return err
			}
		case unix.S_IFSOCK:
			return nil
		default:
			return fmt.Errorf("unsupported file type")
		}

		if err := os.Lchown(target, int(st.Uid), int(st.Gid)); err != nil {
			return err
		}
		if kind != unix.S_IFLNK {
			if err := unix.Chmod(target, st.Mode&07777); err != nil {
				return err
			}
		}
		return unix.UtimesNanoAt(unix.AT_FDCWD, target, []unix.Timespec{st.Atim, st.Mtim}, unix.AT_SYMLINK_NOFOLLOW)
	})
}

// copyChangeUserFile creates and syncs a complete regular file.
func copyChangeUserFile(fd int, target string) error {
	src, err := os.Open(filepath.Join("/proc/self/fd", strconv.Itoa(fd)))
	if err != nil {
		return err
	}
	defer src.Close()
	dst, err := os.OpenFile(target, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	_, copyErr := io.Copy(dst, src)
	syncErr := dst.Sync()
	return errors.Join(copyErr, syncErr, dst.Close())
}

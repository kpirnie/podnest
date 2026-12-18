// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package sftp

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"regexp"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"podnest/internal/db"
	"podnest/internal/logger"
	"podnest/internal/models"
	"podnest/internal/podman"
)

// setup our constants
const (
	GlobalContainerName = "podnest-sftp-global"
	GlobalPort          = 2222
	sftpUIDBase         = 3000
	capsLabel           = "app.podnest.sftp-caps"
	capsRev             = "2"
	accountAPILabel     = "app.podnest.sftp-account-api"
	accountHelper       = "/usr/local/sbin/podnest-sftp-account"
)

var siteAccountName = regexp.MustCompile(`^[a-z0-9][a-z0-9_-]{0,62}$`)

type containerAccountAPI struct {
	ID      string
	Running bool
	Version string
}

// accountAPI resolves the running container by ID so commands cannot cross a replacement.
func (m *Manager) accountAPI(ctx context.Context) (containerAccountAPI, error) {
	exists, err := m.client.ContainerExists(ctx, GlobalContainerName)
	if err != nil || !exists {
		return containerAccountAPI{}, err
	}
	var info struct {
		ID    string `json:"Id"`
		State struct {
			Running *bool
		}
		Config struct {
			Labels map[string]string
		}
	}
	if err := m.client.GetJSON(ctx, "/v4.0.0/libpod/containers/"+GlobalContainerName+"/json", &info); err != nil {
		return containerAccountAPI{}, err
	}
	if info.ID == "" || info.State.Running == nil {
		return containerAccountAPI{}, fmt.Errorf("incomplete SFTP container inspection")
	}
	version := info.Config.Labels[accountAPILabel]
	if version != "" && version != "1" {
		return containerAccountAPI{}, fmt.Errorf("unsupported SFTP account API")
	}
	return containerAccountAPI{ID: info.ID, Running: *info.State.Running, Version: version}, nil
}

func validPasswordRecord(password string) bool {
	return password != "" && !strings.ContainsAny(password, ":\r\n\x00")
}

// Manager manages the global SFTP container
type Manager struct {
	client      *podman.Client
	db          *sql.DB
	appPath     string
	hostAppPath string
	usersMu     sync.Mutex

	// importAsserted records that the backups/import dirs were re-applied
	// since PodNest started
	importAsserted atomic.Bool
}

// New returns an SFTP manager bound to the given podman client, database, and app paths
func New(client *podman.Client, database *sql.DB, appPath, hostAppPath string) *Manager {
	h := hostAppPath
	if h == "" {
		h = appPath
	}

	// make sure we have the SFTP manager config
	return &Manager{client: client, db: database, appPath: appPath, hostAppPath: h}
}

// SetHostAppPath updates the host-side app path after server detection
func (m *Manager) SetHostAppPath(p string) {
	if p != "" {
		logger.Debug("SFTP manager host app path updated to: %s", p)
		m.hostAppPath = p
	}
}

// UIDForSite returns a deterministic UID for a site based on its ID
func UIDForSite(siteID int64) int { return sftpUIDBase + int(siteID) }

// UIDBase returns the floor of the per-site UID range. Any UID at or below it
// falls outside the range allocated to sites.
func UIDBase() int { return sftpUIDBase }

// Ensure makes sure the global SFTP container exists and is running.
// If the container exists but is stopped or crashed, it attempts to start it.
func (m *Manager) Ensure(ctx context.Context) error {
	m.usersMu.Lock()
	defer m.usersMu.Unlock()

	// users.conf is derived state — rebuild it from the credential table so a
	// lost or truncated file cannot orphan every site's SFTP login
	if err := m.reconcileUsersConf(); err != nil {
		return fmt.Errorf("SFTP: reconcile users.conf: %w", err)
	}

	// a container created before FOWNER was granted cannot finish adduser, so
	// it is replaced — users.conf was just reconciled and the entrypoint
	// rebuilds every user from it on start
	if m.capsOutdated(ctx) {
		logger.Warn("SFTP: container lacks FOWNER, recreating it")
		if err := m.create(ctx); err != nil {
			return err
		}
		return m.finishStart(ctx)
	}

	// if already running nothing to do
	running, err := m.client.ContainerIsRunning(ctx, GlobalContainerName)
	if err != nil {
		return err
	}
	if running {
		if err := m.waitForAccounts(ctx); err != nil {
			return err
		}
		logger.Debug("global SFTP container already running")
		if !m.importAsserted.Load() {
			return m.ensureImportDirs(ctx)
		}
		return nil
	}

	// container exists but is not running — try to start it before recreating
	exists, err := m.client.ContainerExists(ctx, GlobalContainerName)
	if err != nil {
		return err
	}
	if exists {
		api, err := m.accountAPI(ctx)
		if err != nil {
			return err
		}
		if api.Version == "" && !api.Running {
			// Legacy images retain removed accounts in their writable layer.
			// Recreate from the manifest while keeping the mounted data and keys.
			if err := m.create(ctx); err != nil {
				return err
			}
			return m.finishStart(ctx)
		}
		logger.Debug("SFTP: container stopped or crashed, attempting restart")
		if err := m.client.StartContainer(ctx, GlobalContainerName); err != nil {
			logger.Error("SFTP: restart failed: %v", err)
			return err
		}
		return m.finishStart(ctx)
	}

	logger.Debug("SFTP container does not exist, creating it...")
	if err := m.create(ctx); err != nil {
		return err
	}
	return m.finishStart(ctx)
}

func (m *Manager) finishStart(ctx context.Context) error {
	if err := m.waitForAccounts(ctx); err != nil {
		return err
	}
	m.importAsserted.Store(false)
	return m.ensureImportDirs(ctx)
}

// waitForAccounts waits until the Debian entrypoint has finished provisioning accounts.
func (m *Manager) waitForAccounts(ctx context.Context) error {
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	ticker := time.NewTicker(500 * time.Millisecond)
	defer ticker.Stop()
	for {
		api, err := m.accountAPI(ctx)
		if err != nil {
			return err
		}
		if !api.Running {
			return fmt.Errorf("SFTP container stopped before its accounts were ready")
		}
		if api.Version == "" {
			return nil
		}
		res, err := m.client.ExecCapture(ctx, api.ID, "", []string{accountHelper, "ready"})
		if err != nil {
			return err
		}
		if res.ExitCode == 0 {
			return nil
		}
		select {
		case <-ctx.Done():
			return fmt.Errorf("SFTP accounts did not become ready: %w", ctx.Err())
		case <-ticker.C:
		}
	}
}

// capsOutdated reports whether the existing global SFTP container predates the
// current capability set, which create stamps on it as a label. Podman's
// inspect only lists capabilities outside its defaults, so the capability list
// itself cannot be compared. A missing container is not outdated.
func (m *Manager) capsOutdated(ctx context.Context) bool {
	var info struct {
		Config struct {
			Labels map[string]string `json:"Labels"`
		} `json:"Config"`
	}
	if err := m.client.GetJSON(ctx, "/v4.0.0/libpod/containers/"+GlobalContainerName+"/json", &info); err != nil {
		return false
	}
	return info.Config.Labels[capsLabel] != capsRev
}

// backupsCmds returns the commands that keep a site's backups dir root-owned
// and read-only over SFTP while backups/import stays writable by the site.
// backups/local holds the restic repo, so the SFTP user must never be able to
// rename or replace entries directly inside backups.
func backupsCmds(siteName string, uid int, apiVersion string) [][]string {
	backups := "/home/" + siteName + "/backups"
	return [][]string{
		{"chown", "0:0", backups},
		{"chmod", "0755", backups},
		{"mkdir", "-p", backups + "/import"},
		{"chown", fmt.Sprintf("%d:%d", uid, uid), backups + "/import"},
		siteDirModeCmd(backups+"/import", uid, apiVersion),
	}
}

func siteDirModeCmd(path string, uid int, apiVersion string) []string {
	chmod := []string{"chmod", "2775", path}
	if apiVersion == "1" {
		// Changing to the directory owner preserves setgid with the existing capabilities.
		id := fmt.Sprint(uid)
		return append([]string{"setpriv", "--reuid", id, "--regid", id, "--clear-groups", "--"}, chmod...)
	}
	return chmod
}

// ensureImportDirs re-applies backupsCmds for every site with SFTP credentials
// so existing sites get a writable import drop dir
func (m *Manager) ensureImportDirs(ctx context.Context) error {
	if m.db == nil {
		return nil
	}
	api, err := m.accountAPI(ctx)
	if err != nil {
		return err
	}
	if !api.Running {
		return fmt.Errorf("SFTP stopped before import directories were ready")
	}
	creds, err := db.ListSFTPCreds(m.db)
	if err != nil {
		return err
	}
	var failures error
	for _, c := range creds {
		if ctx.Err() != nil {
			return errors.Join(failures, ctx.Err())
		}
		if _, err := os.Stat(m.appPath + "/sites/" + c.Username + "/backups"); err != nil {
			if !os.IsNotExist(err) {
				failures = errors.Join(failures, err)
			}
			continue
		}
		for _, cmd := range backupsCmds(c.Username, c.UID, api.Version) {
			if err := m.execAt(ctx, api.ID, cmd); err != nil {
				failures = errors.Join(failures, fmt.Errorf("site %s import directory: %w", c.Username, err))
				break
			}
		}
	}
	m.importAsserted.Store(failures == nil)
	return failures
}

// setPassword sets a user's password inside the running SFTP container, piping
// the credential in on stdin so it never appears in argv or in a shell string
func (m *Manager) setPassword(ctx context.Context, container, siteName, password string) error {
	res, err := m.client.ExecStream(ctx, container, "", []string{"chpasswd"}, strings.NewReader(siteName+":"+password+"\n"))
	if err != nil {
		return err
	}
	if res.ExitCode != 0 {
		return fmt.Errorf("chpasswd for %s exited %d", siteName, res.ExitCode)
	}
	return nil
}

// AddUser adds a user to the running SFTP container with zero downtime.
func (m *Manager) AddUser(ctx context.Context, siteName, password string, uid int) error {
	m.usersMu.Lock()
	defer m.usersMu.Unlock()
	return m.addUser(ctx, siteName, password, uid)
}

func (m *Manager) addUser(ctx context.Context, siteName, password string, uid int) error {
	if !siteAccountName.MatchString(siteName) || !validPasswordRecord(password) || uid <= UIDBase() {
		return fmt.Errorf("invalid SFTP account record")
	}
	api, err := m.accountAPI(ctx)
	if err != nil {
		return err
	}
	if err := m.checkAccountReady(ctx, api); err != nil {
		return err
	}
	if err := os.MkdirAll(m.appPath+"/sftp", 0750); err != nil {
		return err
	}
	path := m.appPath + "/sftp/users.conf"
	previous, err := os.ReadFile(path)
	if err != nil && !os.IsNotExist(err) {
		return err
	}
	// Preserve the inode of the bind-mounted manifest and restore its contents on failure.
	record := fmt.Sprintf("%s:%s:%d", siteName, password, uid)
	data := strings.Join(append(withoutUser(string(previous), siteName), record), "\n") + "\n"
	if err := os.WriteFile(path, []byte(data), 0600); err != nil {
		return errors.Join(err, os.WriteFile(path, previous, 0600))
	}
	if !api.Running {
		return nil
	}

	if api.Version == "1" {
		res, execErr := m.client.ExecStream(ctx, api.ID, "", []string{accountHelper, "provision", siteName, fmt.Sprint(uid)}, strings.NewReader(password+"\n"))
		err = execErr
		if err == nil && res.ExitCode != 0 {
			err = fmt.Errorf("SFTP provisioning for %s exited %d", siteName, res.ExitCode)
		}
	} else {
		err = m.addAlpineUser(ctx, api.ID, siteName, password, uid)
	}
	if err != nil {
		return errors.Join(err, os.WriteFile(path, previous, 0600))
	}

	// ownership fixups — the site directories may not be scaffolded yet, so
	// these are advisory and re-asserted on the next add
	for _, cmd := range append([][]string{
		// chroot root (/home/sitename) must be root-owned and not group/world
		// writable or sshd refuses the session after a successful auth
		{"chown", "0:0", "/home/" + siteName},
		{"chmod", "0755", "/home/" + siteName},
		{"chown", "-R", fmt.Sprintf("%d:%d", uid, uid), "/home/" + siteName + "/html"},
		{"chown", "-R", fmt.Sprintf("%d:%d", uid, uid), "/home/" + siteName + "/php-fpm"},
		{"chown", "-R", fmt.Sprintf("%d:%d", uid, uid), "/home/" + siteName + "/redis"},
		{"chown", "-R", fmt.Sprintf("%d:%d", uid, uid), "/home/" + siteName + "/db"},
		siteDirModeCmd("/home/"+siteName+"/html", uid, api.Version),
	}, backupsCmds(siteName, uid, api.Version)...) {
		if err := m.execAt(ctx, api.ID, cmd); err != nil {
			logger.Warn("sftp AddUser exec %v: %v", cmd, err)
		}
	}

	logger.Debug("SFTP user added: %s (uid %d)", siteName, uid)
	return nil
}

func (m *Manager) checkAccountReady(ctx context.Context, api containerAccountAPI) error {
	if api.Running && api.Version == "1" {
		return m.execAt(ctx, api.ID, []string{accountHelper, "ready"})
	}
	return nil
}

// addAlpineUser preserves compatibility while an old image is still running.
func (m *Manager) addAlpineUser(ctx context.Context, container, name, password string, uid int) error {
	// The dedicated group is primary and sftpusers is supplementary, as at startup.
	const provision = `
set -eu
name=$1
uid=$2
group=sftp-$name
created_user=
created_group=
rollback() {
    status=$?
    if [ "$status" -ne 0 ]; then
        [ -z "$created_user" ] || deluser "$name" || true
        [ -z "$created_group" ] || delgroup "$group" || true
    fi
}
trap rollback EXIT
group_record=$(awk -F: -v group="$group" '$1 == group { print }' /etc/group)
if [ -n "$group_record" ]; then
    [ "$(printf '%s\n' "$group_record" | cut -d: -f3)" = "$uid" ]
else
    addgroup -g "$uid" "$group"
    created_group=1
fi
record=$(awk -F: -v name="$name" '"x" $1 == "x" name { print }' /etc/passwd)
if [ -n "$record" ]; then
    [ "$(printf '%s\n' "$record" | cut -d: -f3,6,7)" = "$uid:/home/$name:/usr/lib/openssh/sftp-server" ]
    primary=$(printf '%s\n' "$record" | cut -d: -f4)
    shared=$(awk -F: '$1 == "sftpusers" { print $3 }' /etc/group)
    [ "$primary" = "$uid" ] || [ "$primary" = "$shared" ]
    usermod -g "$group" -G sftpusers "$name"
else
    adduser -D -H -u "$uid" -G "$group" -h "/home/$name" -s /usr/lib/openssh/sftp-server "$name"
    created_user=1
    adduser "$name" sftpusers
fi
chpasswd
`
	res, err := m.client.ExecStream(ctx, container, "", []string{"sh", "-c", provision, "sftp-account", name, fmt.Sprint(uid)}, strings.NewReader(name+":"+password+"\n"))
	if err != nil {
		return err
	}
	if res.ExitCode != 0 {
		return fmt.Errorf("Alpine SFTP provisioning for %s exited %d", name, res.ExitCode)
	}
	return nil
}

// RemoveUser removes a user from the running SFTP container with zero downtime.
func (m *Manager) RemoveUser(ctx context.Context, siteName string) error {
	m.usersMu.Lock()
	defer m.usersMu.Unlock()
	return m.removeUser(ctx, siteName)
}

func (m *Manager) removeUser(ctx context.Context, siteName string) error {
	if !siteAccountName.MatchString(siteName) {
		return fmt.Errorf("invalid SFTP account name")
	}
	api, err := m.accountAPI(ctx)
	if err != nil {
		return err
	}
	if err := m.checkAccountReady(ctx, api); err != nil {
		return err
	}
	// Remove the manifest entry so a stopped account cannot be restored from it.
	if err := m.removeFromUsersConf(siteName); err != nil {
		return err
	}
	if !api.Running {
		return nil
	}
	if api.Version == "1" {
		return m.execAt(ctx, api.ID, []string{accountHelper, "remove", siteName})
	}

	const remove = `
set -eu
name=$1
record=$(awk -F: -v name="$name" '"x" $1 == "x" name { print }' /etc/passwd)
if [ -n "$record" ]; then
    [ "$(printf '%s\n' "$record" | cut -d: -f3)" -gt 3000 ]
    [ "$(printf '%s\n' "$record" | cut -d: -f6,7)" = "/home/$name:/usr/lib/openssh/sftp-server" ]
    deluser "$name"
fi
group_record=$(awk -F: -v group="sftp-$name" '$1 == group { print }' /etc/group)
if [ -n "$group_record" ]; then
    [ "$(printf '%s\n' "$group_record" | cut -d: -f3)" -gt 3000 ]
    [ -z "$(printf '%s\n' "$group_record" | cut -d: -f4)" ]
    delgroup "sftp-$name"
fi
`
	return m.execAt(ctx, api.ID, []string{"sh", "-c", remove, "sftp-account", siteName})
}

// RenameUser moves the live account, manifest entry and stored identity together.
func (m *Manager) RenameUser(ctx context.Context, siteID int64, oldName, newName string) error {
	m.usersMu.Lock()
	defer m.usersMu.Unlock()
	if !siteAccountName.MatchString(oldName) || !siteAccountName.MatchString(newName) {
		return fmt.Errorf("invalid SFTP account name")
	}
	cred, err := db.GetSFTPCredBySite(m.db, siteID)
	if err != nil || cred == nil {
		return err
	}
	if cred.Username != oldName {
		return fmt.Errorf("SFTP credential no longer matches the site")
	}

	restore := func(cause error, removeNew bool) error {
		rollbackCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 30*time.Second)
		defer cancel()
		if removeNew {
			cause = errors.Join(cause, m.removeUser(rollbackCtx, newName))
		}
		return errors.Join(cause, m.addUser(rollbackCtx, oldName, cred.Password, cred.UID))
	}
	if err := m.removeUser(ctx, oldName); err != nil {
		return restore(err, false)
	}
	if err := m.addUser(ctx, newName, cred.Password, cred.UID); err != nil {
		return restore(err, false)
	}
	if err := db.UpdateSFTPCredUsername(m.db, siteID, newName); err != nil {
		return restore(err, true)
	}
	return nil
}

// RegeneratePassword rotates the live and persisted credential under the
// same lock as users.conf reconciliation.
func (m *Manager) RegeneratePassword(ctx context.Context, siteID int64, siteName, newPassword string) error {
	m.usersMu.Lock()
	defer m.usersMu.Unlock()

	cred, err := db.GetSFTPCredBySite(m.db, siteID)
	if err != nil {
		return err
	}
	if cred == nil || cred.Username != siteName {
		return fmt.Errorf("SFTP credential no longer matches the site")
	}
	if !siteAccountName.MatchString(siteName) || !validPasswordRecord(newPassword) {
		return fmt.Errorf("invalid SFTP account record")
	}
	api, err := m.accountAPI(ctx)
	if err != nil {
		return err
	}
	running := api.Running
	if err := m.checkAccountReady(ctx, api); err != nil {
		return err
	}
	if err := m.reconcileUsersConf(); err != nil {
		return err
	}

	// Keep the old credential in SQLite until the runtime changes succeed.
	// A failed write or cancelled request still needs a bounded rollback.
	rollback := func(cause error) error {
		confErr := m.reconcileUsersConf()
		if !running {
			return errors.Join(cause, confErr)
		}
		rollbackCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 15*time.Second)
		defer cancel()
		return errors.Join(cause, confErr, m.setPassword(rollbackCtx, api.ID, siteName, cred.Password))
	}
	if err := m.updateUsersConf(siteName, newPassword); err != nil {
		return errors.Join(err, m.reconcileUsersConf())
	}
	if running {
		if err := m.setPassword(ctx, api.ID, siteName, newPassword); err != nil {
			return rollback(err)
		}
	}
	if err := db.UpdateSFTPPassword(m.db, cred, newPassword); err != nil {
		return rollback(err)
	}
	logger.Debug("SFTP password regenerated for: %s", siteName)
	return nil
}

// create initialises config files and starts the global SFTP container
func (m *Manager) create(ctx context.Context) error {
	if err := m.prepareMounts(); err != nil {
		return err
	}
	if err := m.client.PullImage(ctx, models.ImgSFTP); err != nil {
		return fmt.Errorf("pull SFTP image: %w", err)
	}
	return m.startNew(ctx, models.ImgSFTP, false)
}

func (m *Manager) prepareMounts() error {
	base := m.appPath + "/sftp"

	// ensure the required directory structure exists before creating the container
	for _, d := range []string{base + "/keys", base + "/etc-ssh/sshd_config.d", base + "/logs"} {
		if err := os.MkdirAll(d, 0750); err != nil {
			logger.Error("failed to create SFTP directory %s: %v", d, err)
			return err
		}
		logger.Debug("ensured SFTP directory: %s", d)
	}

	// Keep the bind source present even when no real sites exist.
	ucPath := base + "/users.conf"
	if _, err := os.Stat(ucPath); os.IsNotExist(err) {
		if err := os.WriteFile(ucPath, []byte("# podnest managed sftp users\n"), 0600); err != nil {
			logger.Error("failed to create users.conf: %v", err)
			return err
		}
		logger.Debug("created users.conf at %s", ucPath)
	}

	// create the log file if it does not exist so fail2ban can watch it
	logFile := base + "/logs/messages"
	if _, err := os.Stat(logFile); os.IsNotExist(err) {
		if err := os.WriteFile(logFile, []byte{}, 0640); err != nil {
			logger.Error("failed to create SFTP log file: %v", err)
			return err
		}
		logger.Debug("created SFTP log file at %s", logFile)
	}

	return nil
}

func (m *Manager) containerSpec(image string) podman.ContainerSpec {
	hostBase := m.hostAppPath + "/sftp"
	return podman.ContainerSpec{
		Name:  GlobalContainerName,
		Image: image,
		NetNS: podman.NetworkNamespace{NSMode: "host"},
		Mounts: []podman.Mount{
			{Type: "bind", Source: m.hostAppPath + "/sites", Destination: "/home", Options: []string{"rw", "z"}},
			{Type: "bind", Source: hostBase + "/keys", Destination: "/etc/ssh/keys", Options: []string{"rw", "z"}},
			{Type: "bind", Source: hostBase + "/etc-ssh/sshd_config.d", Destination: "/etc/ssh/sshd_config.d", Options: []string{"ro", "z"}},
			{Type: "bind", Source: hostBase + "/users.conf", Destination: "/etc/sftp/users.conf", Options: []string{"ro", "z"}},
			{Type: "bind", Source: m.hostAppPath + "/sftp/logs", Destination: "/var/log", Options: []string{"rw", "z"}},
		},
		CapDrop: []string{"ALL"},
		CapAdd:  []string{"CHOWN", "SETUID", "SETGID", "DAC_OVERRIDE", "FOWNER", "AUDIT_WRITE", "NET_BIND_SERVICE", "SYS_CHROOT"},
		SecOpts: []string{"no-new-privileges:true"},
		Labels:  map[string]string{capsLabel: capsRev},
	}
}

func (m *Manager) startNew(ctx context.Context, image string, onlyNew bool) error {
	create := m.client.CreateContainer
	if onlyNew {
		create = m.client.CreateNewContainer
	}
	id, err := create(ctx, m.containerSpec(image))
	if err != nil {
		logger.Error("failed to create global SFTP container: %v", err)
		return err
	}

	// start the container after creation
	if err := m.client.StartContainer(ctx, id); err != nil {
		logger.Error("failed to start global SFTP container: %v", err)
		return err
	}

	logger.Debug("global SFTP container started on port %d", GlobalPort)
	return nil
}

// execAt runs an account command without returning its output to callers.
func (m *Manager) execAt(ctx context.Context, container string, cmd []string) error {
	res, err := m.client.ExecCapture(ctx, container, "", cmd)
	if err != nil {
		return err
	}
	if res.ExitCode != 0 {
		return fmt.Errorf("SFTP command %s exited %d", cmd[0], res.ExitCode)
	}
	return nil
}

func withoutUser(data, username string) []string {
	var kept []string
	prefix := username + ":"
	for _, line := range strings.Split(data, "\n") {
		if line != "" && !strings.HasPrefix(line, prefix) {
			kept = append(kept, line)
		}
	}
	return kept
}

// removeFromUsersConf removes a user entry from the bind-mounted manifest.
func (m *Manager) removeFromUsersConf(username string) error {
	path := m.appPath + "/sftp/users.conf"
	data, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		return nil
	}
	if err != nil {
		return err
	}
	return os.WriteFile(path, []byte(strings.Join(withoutUser(string(data), username), "\n")+"\n"), 0600)
}

// updateUsersConf replaces the password for an existing user entry in users.conf
func (m *Manager) updateUsersConf(username, newPassword string) error {
	path := m.appPath + "/sftp/users.conf"

	// read the current contents
	data, err := os.ReadFile(path)
	if err != nil {
		logger.Error("failed to read users.conf for password update of %s: %v", username, err)
		return err
	}

	// find the matching line and replace the password field in place
	prefix := username + ":"
	lines := strings.Split(string(data), "\n")
	for i, l := range lines {
		if strings.HasPrefix(l, prefix) {
			parts := strings.SplitN(l, ":", 3)
			if len(parts) == 3 {
				parts[1] = newPassword
				lines[i] = strings.Join(parts, ":")
			}
		}
	}

	if err := os.WriteFile(path, []byte(strings.Join(lines, "\n")), 0600); err != nil {
		logger.Error("failed to rewrite users.conf after password update for %s: %v", username, err)
		return err
	}

	logger.Debug("updated password in users.conf for user %s", username)
	return nil
}

// reconcileUsersConf rewrites users.conf from the credential table.
// Callers hold usersMu while changing the live account or bind-mounted file.
func (m *Manager) reconcileUsersConf() error {
	if m.db == nil {
		return nil
	}

	creds, err := db.ListSFTPCreds(m.db)
	if err != nil {
		return err
	}

	if err := os.MkdirAll(m.appPath+"/sftp", 0750); err != nil {
		return err
	}

	var b strings.Builder
	b.WriteString("# podnest managed sftp users\n")
	names := make(map[string]bool, len(creds))
	uids := make(map[int]bool, len(creds))
	for _, c := range creds {
		if !siteAccountName.MatchString(c.Username) || !validPasswordRecord(c.Password) || c.UID <= UIDBase() ||
			names[c.Username] || uids[c.UID] {
			return fmt.Errorf("invalid or duplicate SFTP credential for site %d", c.SiteID)
		}
		names[c.Username], uids[c.UID] = true, true
		fmt.Fprintf(&b, "%s:%s:%d\n", c.Username, c.Password, c.UID)
	}

	path := m.appPath + "/sftp/users.conf"
	info, err := os.Lstat(path)
	if err != nil && !os.IsNotExist(err) {
		return err
	}
	var previous []byte
	if info != nil {
		if !info.Mode().IsRegular() {
			return fmt.Errorf("SFTP manifest must be a regular file")
		}
		if info.Mode().Perm() != 0600 {
			if err := os.Chmod(path, 0600); err != nil {
				return err
			}
		}
		previous, err = os.ReadFile(path)
		if err != nil {
			return err
		}
		if string(previous) == b.String() {
			return nil
		}
	}
	// Rewrite in place because the container binds this inode.
	if err := os.WriteFile(path, []byte(b.String()), 0600); err != nil {
		if info != nil {
			return errors.Join(err, os.WriteFile(path, previous, 0600))
		}
		return err
	}

	logger.Debug("users.conf reconciled with %d users", len(creds))
	return nil
}

// RefreshImage reconciles the global server with the image selected for this upgrade.
func (m *Manager) RefreshImage(ctx context.Context, image string) error {
	m.usersMu.Lock()
	defer m.usersMu.Unlock()
	if err := m.reconcileUsersConf(); err != nil {
		return err
	}
	if err := m.prepareMounts(); err != nil {
		return err
	}
	spec := m.containerSpec(image)
	id, replace, err := m.client.GlobalReplacement(ctx, spec)
	if err != nil {
		return err
	}
	if replace {
		if err := m.client.RemoveContainer(ctx, id); err != nil {
			return err
		}
	}
	if replace || id == "" {
		if err := m.startNew(ctx, image, true); err != nil {
			return err
		}
	} else {
		running, err := m.client.ContainerIsRunning(ctx, id)
		if err != nil {
			return err
		}
		if !running {
			if err := m.client.StartContainer(ctx, id); err != nil {
				return err
			}
		}
	}
	return m.finishStart(ctx)
}

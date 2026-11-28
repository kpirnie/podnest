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
)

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
		logger.Error("SFTP: users.conf reconcile failed: %v", err)
	}

	// a container created before FOWNER was granted cannot finish adduser, so
	// it is replaced — users.conf was just reconciled and the entrypoint
	// rebuilds every user from it on start
	if m.capsOutdated(ctx) {
		logger.Warn("SFTP: container lacks FOWNER, recreating it")
		if err := m.create(ctx); err != nil {
			return err
		}
		m.importAsserted.Store(true)
		m.assertImportDirs(ctx)
		return nil
	}

	// if already running nothing to do
	running, err := m.client.ContainerIsRunning(ctx, GlobalContainerName)
	if err != nil {
		return err
	}
	if running {
		logger.Debug("global SFTP container already running")
		if m.importAsserted.CompareAndSwap(false, true) {
			m.assertImportDirs(ctx)
		}
		return nil
	}

	// container exists but is not running — try to start it before recreating
	exists, err := m.client.ContainerExists(ctx, GlobalContainerName)
	if err != nil {
		return err
	}
	if exists {
		logger.Debug("SFTP: container stopped or crashed, attempting restart")
		if err := m.client.StartContainer(ctx, GlobalContainerName); err != nil {
			logger.Error("SFTP: restart failed: %v", err)
			return err
		}
		logger.Debug("global SFTP container restarted")
		m.importAsserted.Store(true)
		m.assertImportDirs(ctx)
		return nil
	}

	logger.Debug("SFTP container does not exist, creating it...")
	if err := m.create(ctx); err != nil {
		return err
	}
	m.importAsserted.Store(true)
	m.assertImportDirs(ctx)
	return nil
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
func backupsCmds(siteName string, uid int) [][]string {
	backups := "/home/" + siteName + "/backups"
	return [][]string{
		{"chown", "0:0", backups},
		{"chmod", "0755", backups},
		{"mkdir", "-p", backups + "/import"},
		{"chown", fmt.Sprintf("%d:%d", uid, uid), backups + "/import"},
		{"chmod", "2775", backups + "/import"},
	}
}

// assertImportDirs re-applies backupsCmds for every site with SFTP credentials
// so existing sites get a writable import drop dir
func (m *Manager) assertImportDirs(ctx context.Context) {
	if m.db == nil {
		return
	}

	creds, err := db.ListSFTPCreds(m.db)
	if err != nil {
		logger.Error("SFTP: list creds for import dirs: %v", err)
		return
	}

	for _, c := range creds {
		// skip credentials whose site has no backups dir yet
		if _, err := os.Stat(m.appPath + "/sites/" + c.Username + "/backups"); err != nil {
			continue
		}
		for _, cmd := range backupsCmds(c.Username, c.UID) {
			if err := m.exec(ctx, cmd); err != nil {
				logger.Warn("SFTP: import dir exec %v: %v", cmd, err)
			}
		}
	}
}

// setPassword sets a user's password inside the running SFTP container, piping
// the credential in on stdin so it never appears in argv or in a shell string
func (m *Manager) setPassword(ctx context.Context, siteName, password string) error {
	res, err := m.client.ExecStream(ctx, GlobalContainerName, "", []string{"chpasswd"}, strings.NewReader(siteName+":"+password+"\n"))
	if err != nil {
		return err
	}
	if res.ExitCode != 0 {
		return fmt.Errorf("chpasswd for %s exited %d", siteName, res.ExitCode)
	}
	return nil
}

// AddUser adds a user to the running SFTP container with zero downtime
func (m *Manager) AddUser(ctx context.Context, siteName, password string, uid int) error {
	m.usersMu.Lock()
	defer m.usersMu.Unlock()

	// persist the user to users.conf first so it survives container restarts
	if err := m.appendUsersConf(siteName, password, uid); err != nil {
		logger.Error("failed to append user %s to users.conf: %v", siteName, err)
		return err
	}

	// if the container isn't running yet, users.conf is enough — it will be read on next start
	exists, _ := m.client.ContainerExists(ctx, GlobalContainerName)
	if !exists {
		logger.Debug("SFTP container not running, user %s will be added on next start", siteName)
		return nil
	}

	// apply the user to the running container via exec — no restart needed
	gid := uid

	// account creation must succeed — a partial user is an unusable login
	for _, cmd := range [][]string{
		{"addgroup", "-g", fmt.Sprintf("%d", gid), fmt.Sprintf("sftp-%s", siteName)},
		{"adduser", "-D", "-u", fmt.Sprintf("%d", uid), "-G", "sftpusers", "-h", "/home/" + siteName, "-s", "/usr/lib/openssh/sftp-server", siteName},
	} {
		if err := m.exec(ctx, cmd); err != nil {
			logger.Error("sftp AddUser exec %v failed: %v", cmd, err)
			return fmt.Errorf("sftp add user %s: %w", siteName, err)
		}
	}

	// set the password over stdin rather than through the shell
	if err := m.setPassword(ctx, siteName, password); err != nil {
		logger.Error("failed to set password for SFTP user %s: %v", siteName, err)
		return err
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
		{"chmod", "2775", "/home/" + siteName + "/html"},
	}, backupsCmds(siteName, uid)...) {
		if err := m.exec(ctx, cmd); err != nil {
			logger.Warn("sftp AddUser exec %v: %v", cmd, err)
		}
	}

	logger.Debug("SFTP user added: %s (uid %d)", siteName, uid)
	return nil
}

// RemoveUser removes a user from the running SFTP container with zero downtime
func (m *Manager) RemoveUser(ctx context.Context, siteName string) error {
	m.usersMu.Lock()
	defer m.usersMu.Unlock()

	// remove from users.conf first so the user does not come back on restart
	if err := m.removeFromUsersConf(siteName); err != nil {
		logger.Error("failed to remove user %s from users.conf: %v", siteName, err)
		return err
	}

	// if the container isn't running, nothing further to do
	exists, _ := m.client.ContainerExists(ctx, GlobalContainerName)
	if !exists {
		logger.Debug("SFTP container not running, user %s removed from users.conf only", siteName)
		return nil
	}

	// remove the user from the running container via exec — the per-site group
	// is dropped with it so the gid is free for a re-add at the same uid
	for _, cmd := range [][]string{
		{"deluser", siteName},
		{"delgroup", "sftp-" + siteName},
	} {
		if err := m.exec(ctx, cmd); err != nil {
			logger.Warn("sftp RemoveUser exec %v: %v", cmd, err)
		}
	}

	logger.Debug("SFTP user removed: %s", siteName)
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
	exists, err := m.client.ContainerExists(ctx, GlobalContainerName)
	if err != nil {
		return err
	}
	var container struct {
		State struct {
			Running bool
		}
	}
	if exists {
		if err := m.client.GetJSON(ctx, "/v4.0.0/libpod/containers/"+GlobalContainerName+"/json", &container); err != nil {
			return err
		}
	}
	running := container.State.Running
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
		return errors.Join(cause, confErr, m.setPassword(rollbackCtx, siteName, cred.Password))
	}
	if err := m.updateUsersConf(siteName, newPassword); err != nil {
		return errors.Join(err, m.reconcileUsersConf())
	}
	if running {
		if err := m.setPassword(ctx, siteName, newPassword); err != nil {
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
	base := m.appPath + "/sftp"

	// ensure the required directory structure exists before creating the container
	for _, d := range []string{base + "/keys", base + "/etc-ssh/sshd_config.d"} {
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

	// pull the SFTP image before creating the container
	if err := m.client.PullImage(ctx, models.ImgSFTP); err != nil {
		logger.Error("failed to pull SFTP image: %v", err)
		return err
	}

	// create the global SFTP container with a single mount covering all sites
	hostBase := m.hostAppPath + "/sftp"
	_, err := m.client.CreateContainer(ctx, podman.ContainerSpec{
		Name:  GlobalContainerName,
		Image: models.ImgSFTP,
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
	})
	if err != nil {
		logger.Error("failed to create global SFTP container: %v", err)
		return err
	}

	// start the container after creation
	if err := m.client.StartContainer(ctx, GlobalContainerName); err != nil {
		logger.Error("failed to start global SFTP container: %v", err)
		return err
	}

	logger.Debug("global SFTP container started on port %d", GlobalPort)
	return nil
}

// exec runs a command inside the running SFTP container and waits for it to
// finish, returning an error when the command exits non-zero
func (m *Manager) exec(ctx context.Context, cmd []string) error {

	// create the exec instance inside the running container
	spec := map[string]any{
		"AttachStdout": true,
		"AttachStderr": true,
		"Detach":       false,
		"Cmd":          cmd,
	}
	var execResp struct {
		ID string `json:"Id"`
	}
	if err := m.client.PostJSON(ctx, "/v4.0.0/libpod/containers/"+GlobalContainerName+"/exec", spec, &execResp); err != nil {
		logger.Error("failed to create exec instance")
		return err
	}

	// start the exec instance and block until the command completes
	if err := m.client.PostJSON(ctx, "/v4.0.0/libpod/exec/"+execResp.ID+"/start", map[string]any{"Detach": false}, nil); err != nil {
		logger.Error("failed to start exec instance")
		return err
	}

	// inspect the finished exec instance for its exit code
	var inspect struct {
		ExitCode int  `json:"ExitCode"`
		Running  bool `json:"Running"`
	}
	if err := m.client.GetJSON(ctx, "/v4.0.0/libpod/exec/"+execResp.ID+"/json", &inspect); err != nil {
		logger.Error("failed to inspect exec instance")
		return err
	}
	if inspect.ExitCode != 0 {
		logger.Error("exec exited %d", inspect.ExitCode)
		return fmt.Errorf("exec exited %d", inspect.ExitCode)
	}

	logger.Debug("exec completed in SFTP container")
	return nil
}

// appendUsersConf appends a new user entry to the users.conf file
func (m *Manager) appendUsersConf(username, password string, uid int) error {
	f, err := os.OpenFile(m.appPath+"/sftp/users.conf", os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0600)
	if err != nil {
		logger.Error("failed to open users.conf for append: %v", err)
		return err
	}
	defer f.Close()

	// format: username:password:uid
	_, err = fmt.Fprintf(f, "%s:%s:%d\n", username, password, uid)
	if err != nil {
		logger.Error("failed to write user %s to users.conf: %v", username, err)
	}
	return err
}

// removeFromUsersConf removes a user entry from the users.conf file
func (m *Manager) removeFromUsersConf(username string) error {
	path := m.appPath + "/sftp/users.conf"

	// read the current contents
	data, err := os.ReadFile(path)
	if err != nil {
		logger.Error("failed to read users.conf for removal of %s: %v", username, err)
		return err
	}

	// filter out the matching line and rewrite the file
	var kept []string
	prefix := username + ":"
	for _, l := range strings.Split(string(data), "\n") {
		if l != "" && !strings.HasPrefix(l, prefix) {
			kept = append(kept, l)
		}
	}

	if err := os.WriteFile(path, []byte(strings.Join(kept, "\n")+"\n"), 0600); err != nil {
		logger.Error("failed to rewrite users.conf after removing %s: %v", username, err)
		return err
	}

	logger.Debug("removed user %s from users.conf", username)
	return nil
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
	for _, c := range creds {
		fmt.Fprintf(&b, "%s:%s:%d\n", c.Username, c.Password, c.UID)
	}

	if err := os.WriteFile(m.appPath+"/sftp/users.conf", []byte(b.String()), 0600); err != nil {
		logger.Error("failed to rewrite users.conf: %v", err)
		return err
	}

	logger.Debug("users.conf reconciled with %d users", len(creds))
	return nil
}

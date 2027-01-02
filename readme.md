# <img src="https://cdn.pnst.us/logos/podnest.svg" alt="PodNest ~ Secure. Manage. Deploy" width="64" align="absmiddle"> PodNest

## Secure. Manage. Deploy

[![Build Main](https://img.shields.io/github/actions/workflow/status/kpirnie/podnest/build.yml?branch=main&label=Main&logoColor=white&logo=github&labelColor=000&style=for-the-badge)](https://github.com/kpirnie/podnest/actions?query=workflow%3A%22Build+and+Push%22+branch%3Amain)
[![Build Develop](https://img.shields.io/github/actions/workflow/status/kpirnie/podnest/build.yml?branch=develop&label=Develop&logoColor=white&logo=github&labelColor=000&style=for-the-badge)](https://github.com/kpirnie/podnest/actions?query=workflow%3A%22Build+and+Push%22+branch%3Adevelop)
[![Last Commit](https://img.shields.io/github/last-commit/kpirnie/podnest?style=for-the-badge&labelColor=000)](https://github.com/kpirnie/podnest/commits/main)
[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg?style=for-the-badge&logo=opensourceinitiative&logoColor=white&labelColor=000)](LICENSE)

[![Go](https://img.shields.io/badge/Go-1.27+-00ADD8?logo=go&logoColor=white&style=for-the-badge&labelColor=000)](https://go.dev/)
[![Alpine](https://img.shields.io/badge/Base-Alpine%20Linux-0D597F?logo=alpinelinux&logoColor=white&style=for-the-badge&labelColor=000)](https://www.alpinelinux.org/)
[![Kevin Pirnie](https://img.shields.io/badge/-KevinPirnie.com-000d2d?style=for-the-badge&labelColor=000&logoColor=white&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLXdpZHRoPSIxLjgiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+CiAgPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiLz4KICA8ZWxsaXBzZSBjeD0iMTIiIGN5PSIxMiIgcng9IjQuNSIgcnk9IjEwIi8+CiAgPGxpbmUgeDE9IjIiIHkxPSIxMiIgeDI9IjIyIiB5Mj0iMTIiLz4KICA8bGluZSB4MT0iNC41IiB5MT0iNi41IiB4Mj0iMTkuNSIgeTI9IjYuNSIvPgogIDxsaW5lIHgxPSI0LjUiIHkxPSIxNy41IiB4Mj0iMTkuNSIgeTI9IjE3LjUiLz4KPC9zdmc+Cg==)](https://kevinpirnie.com/)
[![Support](https://img.shields.io/badge/Support-Available-28a745?logo=handshake&logoColor=white&style=for-the-badge&labelColor=000)](https://kevinpirnie.com/about-kevin-pirnie/lets-talk/)

A self-hosted web hosting control panel. Create and run WordPress, PHP, Node.js, .NET, Python, static, and reverse-proxy sites — each with its own nginx, PHP-FPM, MariaDB, Valkey (Redis-compatible), Varnish, SFTP account, SSL, backups, cron, and WAF. No shell required after initial setup.

---

[Overview](#overview) · [Outbound SMTP](#outbound-smtp) · [Requirements](#requirements) · [Host Install (pdnctl)](#host-install-pdnctl) · [Running as a Container](#running-as-a-container) · [Running the Binary](#running-the-binary) · [First Login](#first-login) · [Disaster Recovery](#disaster-recovery) · [Directory Structure](#directory-structure) · [Documentation](#documentation) · [Development Container](#development-container) · [Security Policy](#security-policy) · [Contributing](#contributing) · [Acknowledgements](#acknowledgements-contributions--accolades) · [License](#license) · [Support](#support)

---

## Overview

Each site pod is provisioned with nginx as the reverse proxy and optionally Varnish as an in-memory HTTP cache layer in front of nginx. WordPress and PHP sites also include PHP-FPM, MariaDB, and Valkey (Redis-compatible object cache), plus a short-lived (60s by default) nginx FastCGI page cache that bypasses wp-admin, logged-in WordPress users, and PHP session holders. Node.js, .NET, and Python sites include MariaDB and Valkey (Redis-compatible object cache). Static HTML sites get nginx and optionally Varnish only. Reverse Proxy sites route traffic to an upstream URL with no containers of their own. The built-in proxy also keeps a per-site in-memory response cache (Proxy Cache, on by default, every site type): `GET` and `HEAD` responses up to 1 MiB are stored in 4 KiB chunks and served straight from memory, 60s by default, with the TTL either fixed or taken from the upstream `Cache-Control` (capped at the configured TTL). Each site is limited to 128M by default (256M maximum) and evicts its least recently used entries first. Requests with an `Authorization` header, WordPress logged-in or PHP session cookies, and responses that set cookies or forbid caching are never cached.

The built-in reverse proxy obtains both ECDSA P-384 and RSA 4096 certificates from Let's Encrypt for each domain, including the admin domain. It prefers P-384 for clients that support it and uses RSA 4096 for other compatible clients.

**Supported site types:**

| Type | Default Runtime Versions |
| --- | --- |
| WordPress | PHP 8.2, 8.3, 8.4, 8.5 |
| PHP | PHP 8.2, 8.3, 8.4, 8.5 |
| Static HTML | nginx only |
| Node.js | Node 22, 24, 25, 26 |
| .NET | .NET 8.0, 9.0, 10.0 |
| Python | Python 3.11, 3.12, 3.13, 3.14 |
| Reverse Proxy | Routes to an upstream URL — no pod provisioned |

**Configurable runtimes** — Administrators can add, deprecate, reactivate, and remove PHP, Node.js, .NET, and Python versions directly through **Settings → Runtimes** without requiring a PodNest update, provided the corresponding container image is available. Existing sites retain their configured runtime, while new provisioning and site recreation require an active runtime version.

All sites share a single global SFTP container for file management. The same container also backs a per-site web file manager — browse, upload, download, in-browser text editing, and permission changes scoped to each site's `html` directory, performed as the site's own user. A global Fail2Ban container monitors SFTP access and the built-in reverse proxy, and automatically bans offending IPs.

**Multi-node linking** — PodNest instances can be linked in a parent/child arrangement. A child node is paired to its parent with a short-lived pairing code (valid for 5 minutes), after which the parent can manage the child, sync its users down to it, and single-sign-on into it. Link operations are signed, and each node's link private key is encrypted at rest with `PN_SECRET_KEY` (see [Secret key](#docker-compose)). A child can drop its parent link at any time with `unparent`.

The recommended and fully supported deployment method is as a container. The binary option is available for those who prefer to compile and run it directly.

> **Full documentation** — feature guides, configuration reference, the security model, and the complete API reference — lives in the [PodNest Knowledge Base](https://podnest.app). This README covers only what you need to get an instance up and running. See [Documentation](#documentation) below for the topic index.

---

## Outbound SMTP

Set up an external SMTP provider per WordPress, PHP, Node.js, .NET, or Python site under **Manage → SMTP**. Static HTML and Reverse Proxy sites have no SMTP panel. PodNest’s panel notification settings are managed separately.

1. Enter your provider’s host, port, encryption mode, username, and From Email. Use a sender address authorized by the provider. From Name is optional.
2. Save the SMTP password, then select **Enable outbound SMTP** and save the settings. Use STARTTLS or implicit TLS as directed by the provider.
3. Enter a recipient and select **Send Test Email**. A successful test means the provider accepted the message. The test sender uses `AUTH PLAIN` over verified TLS and connects to public provider addresses.

| Runtime | How outgoing mail works |
| --- | --- |
| WordPress and PHP | PHP’s `mail()` uses `msmtp` when per-site SMTP is enabled. Use a PodNest PHP image that includes `msmtp`. |
| Node.js, .NET, and Python | The app uses its own SMTP client. When enabled, it can read `/etc/podnest/smtp/settings.json`, which contains `host`, `port` (a number), `encryption`, `username`, `password`, `from_email`, and `from_name`. |

PodNest encrypts the password with `PN_SECRET_KEY`. Back up that key separately from the database so you can decrypt saved credentials after a restore. Decrypted runtime files are provisioned on a private `tmpfs` with `noswap`. SMTP requires rootful Podman with `noswap` support and a compatible host kernel. Mainline Linux added the mount option in 6.4. The default rootless `pdnctl` installation cannot enable per-site SMTP.

Changes to active SMTP settings refresh the site’s PHP or app container. Stopped sites stay stopped. Use PodNest’s start and restart actions so it can repopulate the runtime files. Removing the password disables outbound SMTP. A cloned site starts with its SMTP settings disabled and requires its own password.

---

## Requirements

**Host:**

- Linux on `amd64` or `arm64` — container images and `pdnctl` are published for both
- Ports `80` and `443` available for the built-in reverse proxy, and `9000` (or your chosen port) for the management UI
- Outbound HTTPS access — used for pulling images, Let's Encrypt, OWASP CRS rule updates, ClamAV and Linux Malware Detect signatures, Spamhaus DROP lists, and the DB-IP Lite country database used for country blocking
- DNS records for your site domains pointing at the host, for Let's Encrypt certificate issuance

**For container deployment (recommended):**

- Podman installed and running on the host
- The Podman socket exposed and accessible (see notes below)
- Docker Compose, Podman Compose, or equivalent for compose-based deployments

**For binary deployment:**

- Go 1.27 or later
- `gcc` and `musl-dev` (CGO is required for SQLite)
- Podman installed and accessible via socket on the host

### Restoring the instance key at startup

If PodNest reports that `PN_SECRET_KEY` is missing, malformed, or cannot unlock
the database, restore the original value from the service account's
`~/.pn.env` or your protected copy. Set the environment file's mode to
`0600` and give the service account ownership. Use a newly generated key for
a fresh database or a legacy installation that has never stored encrypted
credentials. Once the database has been bound to a key, keep that original
value, including the case of its hexadecimal characters.

### Podman Socket Notes

PodNest communicates with the host Podman daemon through its Unix socket. The socket path varies depending on how Podman is running:

- **Root Podman:** `/run/podman/podman.sock` — this is what the container image expects by default
- **Rootless Podman:** `/run/user/<uid>/podman/podman.sock` — this is the binary default when running as a non-root user

Make sure the socket exists and is accessible before starting PodNest. For rootless Podman, socket lingering must be enabled:

```bash
loginctl enable-linger $USER
systemctl --user start podman.socket
```

> **Binding ports 80/443 rootless** — when running PodNest rootless and letting it bind the standard web ports directly, lower the unprivileged port floor on the host:
>
> ```bash
> sysctl -w net.ipv4.ip_unprivileged_port_start=80
> # persist it:
> echo 'net.ipv4.ip_unprivileged_port_start=80' | sudo tee /etc/sysctl.d/99-podnest.conf
> ```

---

## Host Install (pdnctl)

`pdnctl` is the host-side manager for PodNest — the **recommended** way to get an instance running. It installs PodNest as a rootless container under a dedicated user, handles updates and channel switching, and wraps the service lifecycle. All the rootless prerequisites (dedicated user, subuid/subgid ranges, unprivileged port floor, lingering, the Podman socket) are handled for you.

Install it with one command as root:

```bash
curl -fsSL https://raw.githubusercontent.com/kpirnie/podnest/main/bootstrap.sh | sudo bash
```

Then set up PodNest. Replace USER with whatever username you would like to utilize, and select a version:

```bash
pdnctl install --user USER --version latest|rc|beta|vX.Y.Z
```

The timezone is pulled from the host, site data lives at `/home/<user>/sites`, and the install details are stored in `/etc/podnest/install.json` — every command after `install` needs zero flags.

`install` also generates `/home/<user>/.pn.env`, holding the `PN_SECRET_KEY` used to encrypt node link private keys and per-site SMTP passwords. Keep a protected copy of the original key separately from the site data. Startup rejects missing or malformed keys and checks that the supplied key matches an initialized database.

Once running, the UI is available at: `http://your-host:9000`

### Commands

| Command | Description |
| --- | --- |
| `pdnctl install --user <name> --version <latest\|rc\|beta\|vX.Y.Z>` | Fresh rootless setup under a dedicated user |
| `pdnctl change-user --user <name>` | Move the rootless install, site data, and original key to a new or existing user. Replaces the target user's `sites/` and `.pn.env`, recreates site pods, and repairs ownership. |
| `pdnctl change-user --user <name> --remove-old` | Move the install, then delete the previous user and their home after the move succeeds. |
| `pdnctl recover` | Restore the latest S3 recovery point onto a fresh host. Use `--full` to complete site recovery in the CLI. |
| `pdnctl update` | Self-update the `pdnctl` binary, then pull the newest image on the current channel and restart |
| `pdnctl update --version <latest\|rc\|beta\|vX.Y.Z>` | Switch channels or pin to a specific release — future updates retain the selected tag |
| `pdnctl pull-images` | Refresh existing tagged images, then prune dangling images |
| `pdnctl prune-images` | Remove dangling images without affecting tagged images or existing containers |
| `pdnctl upgrade` | Verify `~/.pn.env` and ensure the service unit loads it, run `update`, refresh required images, recreate every site pod, and clean up disposable scanner containers and dangling images |
| `pdnctl start` / `pdnctl stop` / `pdnctl restart` | Control the PodNest service |
| `pdnctl status` | Show the install summary and service status |
| `pdnctl images` | Show the current Podman images |
| `pdnctl containers` | Show the currently running Podman containers |
| `pdnctl pod-restart <site>` | Restart a specific site's pod |
| `pdnctl unparent` | Drop this node's parent link and every user synced from it |
| `pdnctl uninstall` | Remove PodNest — keeps the user and site data |
| `pdnctl uninstall --purge` | Remove PodNest, the dedicated user, and all site data |

All `pdnctl` commands must be run as root.

Install the current `pdnctl` binary before running `upgrade` from a release that still prunes the shared container and image store. The running command keeps its original cleanup behavior after it replaces the executable on disk.

`pdnctl update` upgrades itself before touching the service — it pulls the newest `pdnctl` release binary from GitHub and swaps it into place, skipping the download when the running binary is already current. `bootstrap.sh` is only needed for the very first install.

**Updating from the panel** — the panel only has access to the rootless Podman socket, so it cannot update the root-owned `pdnctl` binary itself. When an update is requested from the panel, it drops a request flag in `<app-path>/data`, and a root systemd timer (`pdnctl-update.timer`) runs the hidden `pdnctl update-queued` command, which performs a full `update` only when that flag is present and then clears it — whether or not the update succeeded, so a failing update is not retried over and over.

---

## Running as a Container

Prefer to deploy and manage the container yourself instead of using `pdnctl`? A pre-built multi-architecture image (`linux/amd64` and `linux/arm64`) is published to the GitHub Container Registry — no compilation required.

### Available Image Tags

| Tag | Description |
| --- | --- |
| `latest` | Latest stable release — use this for production |
| `rc` | Tracks the `main` branch — release candidate builds |
| `beta` | Tracks the `develop` branch — active development, not production-ready |
| `vX.Y.Z` | Pins the installation to a specific stable release |

```
ghcr.io/kpirnie/podnest:latest
ghcr.io/kpirnie/podnest:rc
ghcr.io/kpirnie/podnest:beta
ghcr.io/kpirnie/podnest:vX.Y.Z
```

Each stable release is also tagged with its version (for example `v1.33.29`). Previous releases, Git tags, and versioned container images are retained to support version pinning and rollbacks. Database schema compatibility must be considered before rolling back to an older release.

### Docker Compose

A `docker-compose-example.yaml` is included in the repository as a starting point. Copy and adjust it to your environment:

```yaml
services:
  podnest:
    image: ghcr.io/kpirnie/podnest:latest
    container_name: podnest
    hostname: podnest
    restart: unless-stopped
    ports:
      - 80:80
      - 443:443
      - 9000:8080
    volumes:
      - /run/podman/podman.sock:/run/podman/podman.sock:rw,bind
      - /your/persistent/path:/opt/podnest:z
    tmpfs:
      - /tmp
    env_file:
      - ~/.pn.env
    environment:
      - TZ=${TZ:-America/New_York}
      - LOG_LEVEL=${LOG_LEVEL:-INFO}
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8080/login"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
```

Start it with:

```bash
# with Podman Compose:
podman-compose up -d
```

**Volume mount and the `:z` label** — the `:z` flag on the `/opt/podnest` mount is a SELinux relabeling option required on systems running SELinux in enforcing mode. It is safe to omit on systems that do not use SELinux.

**Secret key (`PN_SECRET_KEY`)** — PodNest requires a random 32-byte key encoded as 64 hexadecimal characters. It encrypts node link private keys and per-site SMTP passwords at rest. Keep the env file outside the `/opt/podnest` volume, so a copy of the data directory alone does not carry it. Create it once before the first start:

```bash
printf 'PN_SECRET_KEY=%s\n' "$(openssl rand -hex 32)" > ~/.pn.env
chmod 600 ~/.pn.env
```

If you lose the key, paired child nodes must be re-paired and saved SMTP passwords must be re-entered. Per-site SMTP password storage requires the key. When the key is missing, PodNest still runs, stores node keys in plaintext, and logs a startup warning. Existing plaintext node keys are encrypted automatically on the first start with the key present.

### Running with systemd (Recommended for Production)

For production deployments on Linux, running PodNest as a systemd service is recommended over podman-compose. It guarantees the Podman socket exists before the container starts, which prevents a known issue where podman-compose can incorrectly create the socket path as a directory instead of a socket file.

Create `/etc/systemd/system/podnest.service`:

```ini
[Unit]
Description=PodNest Management UI
After=network.target podman.socket
Requires=podman.socket

[Service]
Restart=always
RestartSec=5
TimeoutStartSec=60
ExecStartPre=-/usr/bin/podman rm -f podnest
ExecStartPre=/bin/bash -c 'for i in $(seq 1 30); do [ -S /run/podman/podman.sock ] && exit 0; sleep 1; done; exit 1'
ExecStart=/usr/bin/podman run \
    --name podnest \
    --hostname podnest \
    --network host \
    -v /run/podman/podman.sock:/run/podman/podman.sock:rw \
    -v /home/sites:/opt/podnest:z \
    --tmpfs /tmp \
    --env-file /root/.pn.env \
    -e TZ=America/New_York \
    -e LOG_LEVEL=INFO \
    ghcr.io/kpirnie/podnest:latest serve --app-path /opt/podnest --port 9000 --socket /run/podman/podman.sock
ExecStop=/usr/bin/podman stop podnest

[Install]
WantedBy=multi-user.target
```

Replace the persistent path with the host path where your site data should persist, and create `/root/.pn.env` as described under **Secret key** above. Enable and start the service:

```bash
systemctl daemon-reload
systemctl enable --now podnest.service
systemctl status podnest.service
```

A `podnest.service` example file is included in the repository. It omits the `--env-file` line and runs with `LOG_LEVEL=DEBUG` — add the env file as shown above and adjust the log level before using it.

**Podman socket warning** — a known issue with podman-compose is that if the Podman socket does not exist at the moment the container starts, the mount point is created as a directory instead of a socket file, causing all Podman API calls to fail. The systemd unit avoids this by declaring `Requires=podman.socket`. If you prefer podman-compose, ensure the socket exists first:

```bash
systemctl start podman.socket
ls -la /run/podman/podman.sock  # must show srw, not drwx
podman-compose up -d
```

**Pod auto-recovery after host reboot** — when a host running PodNest reboots, PodNest restarts via systemd and, on startup, queries the database for all sites that were running at last shutdown and automatically restarts their pods. Sites whose pods no longer exist are marked as stopped. No manual intervention is required after a reboot.

---

## Running the Binary

> Container deployment is the recommended approach. The binary path is here for advanced users who prefer it.

### Build from Source

```bash
git clone https://github.com/kpirnie/podnest.git
cd podnest

CGO_ENABLED=1 GOOS=linux go build \
  -ldflags="-s -w -extldflags '-static'" \
  -o podnest ./main.go
```

### Initialize the Database

When running the binary for the first time, use the `init` command to set up the database and create your admin account interactively:

```bash
./podnest init --app-path /opt/podnest
```

You will be prompted for username, first name, last name, email, phone, and a password. This only needs to be run once. If an admin account already exists, it exits with an error and directs you to the UI.

### Start the Server

```bash
export PN_SECRET_KEY="$(grep PN_SECRET_KEY ~/.pn.env | cut -d= -f2)"
./podnest serve \
  --app-path /opt/podnest \
  --port 8080 \
  --socket /run/podman/podman.sock
```

`PN_SECRET_KEY` encrypts node link private keys and per-site SMTP passwords at rest. See **Secret key** under Docker Compose for how to create `~/.pn.env`.

### Available Commands and Flags

Every command shares the following persistent flags:

| Flag | Default | Description |
| --- | --- | --- |
| `--app-path` | `/opt/podnest` | Base path for the database, site configs, and all application data |
| `--port` | `8080` | Port the management UI listens on |
| `--socket` | `/run/user/<uid>/podman/podman.sock` | Path to the Podman socket |

| Command | Description |
| --- | --- |
| `init` | Set up the database and create the admin account interactively |
| `serve` | Start the management UI and API server |
| `reset` | Reset a user's password and/or clear their TOTP from the host shell |
| `security` | Recover panel access when a security rule has locked you out |
| `recreate --all` | Recreate every site pod on freshly pulled images |
| `unparent` | Drop this node's parent link and every user synced from it |

`reset` interactively resets a user's password and/or clears their TOTP — useful when an admin is locked out:

```bash
./podnest reset --app-path /opt/podnest
```

`security` recovers panel access when a security rule has locked you out:

```bash
./podnest security --bypass 203.0.113.7 --app-path /opt/podnest
```

`--bypass` accepts an IP or CIDR and adds it to the security bypass list (skipping all IP/UA/country/ASN/WAF checks, including Spamhaus DROP). Restart the podnest service for it to take effect.

`recreate` rebuilds every site pod in turn on the images already pulled to the host. The `--all` flag is required. Every site is attempted even when an earlier one fails, and a summary error is returned if any did. Recreating a site whose database username contains non-alphanumeric characters migrates it to a new alphanumeric username; database, root and Redis passwords are unchanged.

```bash
./podnest recreate --all --app-path /opt/podnest
```

---

## First Login

### Container

When the container starts for the first time with no existing database, an admin account named `admin` is created with a randomly generated password, printed once to the service log:

```bash
podman logs podnest 2>&1 | grep "default admin created"
```

> **Change this password after your first login.** It stays in the log history until the log is rotated or the container is recreated.

### Binary

If you used `podnest init`, log in with the credentials you provided during setup. The `serve` command only auto-seeds the generated admin account above if no admin account exists at startup.

### Post-quantum TLS and certificate trust

HTTPS and HTTP/3 use Go's default key exchange preferences, including hybrid ML-KEM in TLS 1.3. HTTPS also accepts TLS 1.2 for compatibility. Verify the negotiated protocol and group at the PodNest origin. A CDN or another TLS terminator negotiates independently. The certificate checks below force TLS 1.2 to inspect the classical certificate selection.

In a site's **Overview → Domains**, enable **Require hybrid TLS key exchange** to require a fresh TLS 1.3 exchange with a hybrid ML-KEM group on HTTPS and HTTP/3. The setting defaults to off and covers every domain on that site. Cleartext requests to the site are refused, while dedicated ACME validation stays available. Clients must still verify the site's certificate. If the site is behind a CDN, confirm the CDN can negotiate hybrid TLS to the origin before enabling the setting.

Public certificates currently use the existing Let's Encrypt ECDSA and RSA profiles. PodNest uses P-384 for new ACME account keys and TLS-ALPN-01 validation certificates. It stages a P-384 key before rolling over an existing P-256 account and preserves the account identity. Keep the certificate directory, including any pending key, together when restoring from backup.

For a controlled deployment, set `PN_MLDSA_SELF_SIGNED_HOST` to the exact DNS hostname clients use. PodNest keeps a separate ML-DSA-65 self-signed certificate and serves it for that hostname when an ACME certificate is unavailable and the TLS 1.3 client supports the signature scheme. Clients must trust the certificate explicitly. Extract just the public certificate with `openssl x509 -in certs/self-signed-mldsa65.pem -out podnest-mldsa65.crt`. Distribute only the extracted certificate and keep the source PEM private. Clients that need this identity should trust the replacement before a planned rotation or hostname change. Compatible ACME certificates take precedence and the classical self-signed fallback remains available for other clients.

ML-DSA-44 ACME account support requires an ACME client that can sign ML-DSA requests. Public post-quantum certificate issuance and trust depend on support for Merkle Tree Certificates in the CA and client ecosystem. [Let's Encrypt account key support](https://community.letsencrypt.org/t/ml-dsa-acme-account-keys/254613) and [Merkle Tree Certificate staging](https://community.letsencrypt.org/t/merkle-tree-certificates-in-staging/254759)

### SFTP host keys after an image upgrade

PodNest's normal `pdnctl upgrade` refreshes the global SFTP container when the image changes. Pulling the image alone does not replace a running container. The replacement mounts the same `sftp/keys` directory and keeps the existing RSA and Ed25519 keys. The image with OpenSSH 10.6 adds a persistent `ssh-mldsa44-ed25519` host key. PodNest's browser file manager executes file operations inside the container, so the host key affects external SFTP clients. [OpenSSH 10.6 release notes](https://www.openssh.org/txt/release-10.6)

On the PodNest host, run these commands as the account that owns the container.

```bash
podman exec podnest-sftp-global /usr/sbin/sshd -V
podman exec podnest-sftp-global ssh-keygen -lf /etc/ssh/keys/ssh_host_mldsa44-ed25519_key.pub
```

Distribute the new fingerprint through a trusted channel and keep existing `known_hosts` entries during rollout. From a compatible OpenSSH client, use `sftp -v -P 2222 user@host` and check the two negotiation lines separately. A hybrid exchange appears as `kex: algorithm: mlkem768x25519-sha256`. Hybrid host authentication appears as `kex: host key algorithm: ssh-mldsa44-ed25519`. Clients with a previously trusted classical host key may continue selecting that key.

### Verify TLS certificates

After startup certificate warming, run these checks from the PodNest host. Set `domain` to a configured site or admin hostname. If checking remotely, replace `127.0.0.1` with the PodNest origin IP. Connecting directly to the origin lets you inspect PodNest's certificates even when public traffic goes through Cloudflare or another proxy.

```bash
domain='site.example.com'
origin='127.0.0.1'

check_tls_cert() (
    set -o pipefail
    timeout 15s openssl s_client \
        -connect "$origin:443" -servername "$domain" \
        -verify_hostname "$domain" -verify_return_error -tls1_2 \
        "$@" </dev/null |
        openssl x509 -noout -issuer -text |
        grep -E '^issuer=|Public Key Algorithm:|Public-Key:|ASN1 OID:'
)

check_tls_cert -groups P-384 -cipher ECDHE-ECDSA-AES128-GCM-SHA256
check_tls_cert -cipher ECDHE-RSA-AES128-GCM-SHA256
```

Both checks should verify the hostname and show a Let's Encrypt issuer. The first leaf should show `384 bit` and `secp384r1`. The second should show `rsaEncryption` and `4096 bit`. To verify an upgrade, run both checks on an existing domain with its certificate cache left in place.

---

## Disaster Recovery

The maintenance commands below run in the PodNest application context with its
normal instance key and application path. Configure the S3 bucket and
credentials in PodNest first. Use an HTTPS endpoint and allow the node to read
and write objects in its prefix under `disaster-recovery/`. Application
retention also needs permission to delete Restic objects in that prefix.
Reusing ordinary S3 site backups requires read access to their repositories.

- An administrator can select **Enroll recovery key** in the **Disaster Recovery**
  panel. On a managed host, run `sudo pdnctl dr-enroll` from an interactive
  terminal. For a standalone PodNest binary, run `podnest dr-enroll` in the
  application's environment.
  Use a strong passphrase of at least 8 characters and keep it in an independent password manager or
  recovery vault. Each node has a random ID. Enrollment writes its encrypted
  key envelope to `disaster-recovery/<node-id>/key` and verifies it by reading
  it back from S3. Re-running enrollment verifies the existing envelope.

The application checkpoint captures the SQLite database, certificates, SFTP host
keys and SSH directives, the panel stylesheet override, and malware quarantine.
The database contains settings and credentials, including values encrypted with
the original instance key.

### Server recovery points

After key enrollment, the admin-only **Disaster Recovery** panel can run a
server backup immediately or configure automatic runs. The default schedule is
04:00 in the PodNest process timezone. The panel reports the latest run and last
verified checkpoint. Failed runs notify administrators with notification delivery
enabled.

A server backup makes independent DR copies of usable ordinary S3 site backups.
When a site has no usable S3 backup, PodNest creates a fresh DR backup without
changing its ordinary backup settings. Individual site errors are collected while
other sites are attempted. A run with missing sites keeps the previous published
server recovery point. Successful runs publish `latest.json` and retire the
previous application and site snapshots after publication.

Administrators can download site archives beside the site backup results. Those
archives come from the last verified recovery point and include site files and
SQL where applicable. A failed new run can still show download buttons for the
previous recovery point. The separate application archive contains a portable
SQLite copy, certificates, and other persistent application files. It excludes the instance key, S3 access
credentials and ordinary backup repository credentials. Encrypted node-link and
site SMTP credentials still require the original instance key. Treat these
archives as sensitive because they contain configuration and private keys.

### Recovering a lost server

Use a fresh Linux host with systemd, rootless Podman prerequisites, and a
`pdnctl` build and PodNest image that support disaster recovery. Have the S3
endpoint, bucket, region, access credentials, and independent recovery
passphrase available. Your S3 credentials need bucket listing and access to
the source node's objects. The original host, IP address, and hostname are
unnecessary. Install against an unused dedicated Linux user and data
directory.

```bash
sudo pdnctl recover --user podnest --endpoint https://s3.example.net \
  --bucket podnest-backups --region us-east-1 --version latest
```

The command prompts for S3 credentials without echoing them and lists sources
with a published recovery point. Select by server name and node ID, or pass
`--source NODE_ID`. Enter the recovery passphrase when prompted. The installer
restores the original instance key to the service account's `~/.pn.env`,
provisions the target using its local host settings, and starts the
recovery-only interface.

The initial recovery interface listens on loopback. Forward its port from
your workstation, then open `http://127.0.0.1:9000/recovery` and sign in with
an existing PodNest administrator account.

```bash
ssh -L 9000:127.0.0.1:9000 administrator@replacement-host
```

The Dashboard, site administration, normal APIs, proxy startup, and
background jobs are unavailable during initial recovery. Choose **Resume
recovery** to process the restored site's files, database, and Podman
resources. An interruption leaves the recovery lock and site progress in
SQLite. Resume from the panel or rerun `sudo pdnctl recover --full` on the
replacement host. Completed sites are skipped. Once every site has been
attempted, PodNest restarts into normal administration, even if some sites
failed.

Add `--full` to the fresh-host command to perform site recovery from the
CLI. The CLI waits for the result. Closing the CLI after the operation starts
does not cancel the server's recovery worker. After initial recovery finishes,
retry failed sites without repeating the bootstrap.

```bash
sudo pdnctl recover --retry-failed
sudo pdnctl recover --retry-failed --site example
```

The **Disaster Recovery** panel also shows failed sites and offers both retry
actions. Other sites remain available during a retry.

### Recovery troubleshooting

- If the source is absent from the list, confirm it has a published
  `latest.json` in the selected bucket and that the credentials can list
  and read the node's objects.
- If key unlock fails, verify the selected node ID and the independently
  retained passphrase. Preserve the original key envelope.
- If a backup or verification fails, inspect the latest operation result in
  the panel. Fix the indicated S3, Restic, file, or database issue and rerun
  DR. A failed candidate leaves the previous published point in place.
- If site restoration fails, review the site's stored error and retry after
  correcting the host or repository issue. Site domains are preserved. The
  replacement host uses its own network configuration.
- Recover parent and child nodes independently using their own node IDs and
  passphrases. Their associations remain in the restored database. Review
  node endpoint settings and reauthenticate links if a peer's address changed.

## Directory Structure

Once PodNest is running with a persistent volume, the following structure is created at your mounted path (or at `--app-path` for binary deployments):

```
/opt/podnest/
├── podnest.db          # SQLite database — users, sites, domains, configs, SFTP creds
├── certs/              # TLS certificates (Let's Encrypt and self-signed fallback)
├── data/               # Runtime flags — e.g. the queued-update request read by the pdnctl update timer
├── logs/               # Proxy access log and WAF log
│   ├── proxy-access.log
│   └── waf.log
├── fail2ban/           # Fail2Ban config and jail data
├── waf/
│   └── crs/            # Downloaded OWASP CRS rule files — auto-updated on startup
├── malscan/            # Malware scanning
│   ├── clamav/         # Persisted ClamAV signatures — only deltas are downloaded per run
│   ├── maldet/         # Persisted Linux Malware Detect signatures
│   └── quarantine/     # Quarantined files, per site ID — outside SFTP reach
├── sftp/               # Global SFTP container config
│   ├── keys/           # Persistent SSH host keys
│   ├── etc-ssh/
│   │   └── sshd_config.d/
│   ├── logs/           # SFTP access logs — watched by Fail2Ban
│   └── users.conf      # SFTP user accounts — managed automatically
├── spamhaus/           # Cached Spamhaus DROP lists — refreshed every 24 hours
│   ├── drop_v4.json
│   ├── drop_v6.json
│   └── asndrop.json
└── sites/
    └── <site-name>/
        ├── html/           # Web root — your site files go here
        ├── nginx/
        │   ├── nginx.conf
        │   ├── conf.d/
        │   │   └── site.conf
        │   ├── logs/
        │   └── cache/
        ├── php-fpm/        # WordPress and PHP sites only
        │   ├── www.conf
        │   └── php.ini
        ├── db/             # All sites except Static HTML and Reverse Proxy
        │   └── my.cnf
        ├── redis/          # Valkey config — all sites except Static HTML and Reverse Proxy
        │   └── redis.conf
        ├── varnish/        # All site types except Reverse Proxy (disabled by default)
        │   └── default.vcl
        ├── backups/        # Restic backup repositories
        │   └── local/      # Local restic repo (SFTP accessible, read-only)
        ├── podnest-sso.php # WordPress sites only — managed wp-admin SSO mu-plugin, mounted read-only
        └── .env            # Auto-generated credentials — do not delete
```

The `.env` file inside each site directory holds the auto-generated database and Redis credentials injected into the pod at runtime. Do not delete or manually edit it unless you know exactly what you are doing. The `sftp/users.conf` file is managed automatically by PodNest — do not edit it manually.

---

## Documentation

Day-to-day usage, configuration, and the full API reference are documented in the [PodNest Knowledge Base](https://podnest.app). Topic index:

- **Managing Sites** — creating sites, site actions, container health, cloning, domains
- **[Outbound SMTP](#outbound-smtp)** — per-site provider setup, runtime behavior, and test email
- **Site Push** — push one site's files and/or database onto another site (the target is backed up first)
- **SFTP Access** — global SFTP container, directory access, Fail2Ban integration
- **Built-in Reverse Proxy** — how it works, SSL / Let's Encrypt, admin domain, Reverse Proxy site type
- **Redirects** — per-site redirect rules
- **Basic Auth** — per-site HTTP basic authentication
- **Site Configurations** — nginx, PHP, MariaDB, Redis, Varnish, Proxy Cache, resetting a config
- **Security Rules** — IP rules, User-Agent rules, country blocking, ASN blocking, ASN lookup, Spamhaus DROP, global vs per-site, import/export
- **WAF** — CRS rule management, global settings, per-site overrides, exclusions, auto-ban (429 cooldowns, bans, permanent bans, global escalation), WAF log
- **Malware Scanning** — nightly ClamAV and Linux Malware Detect scans, manual scans, findings, quarantine, retention and resource settings
- **Live Logs** — per-site and global log streams
- **Audit Log** — record of administrative actions
- **WP-CLI Terminal** — browser terminal for WordPress sites
- **WordPress** — nightly core/plugin/theme update checks, one-click updates, and wp-admin single sign-on
- **phpMyAdmin** — database management
- **Stats & Traffic** — dashboard and per-site stats
- **Resource Monitoring** — host resource watcher and throttling
- **User Management** — users, roles, two-factor authentication
- **Node Linking** — parent/child nodes, pairing codes, user sync, single sign-on into child nodes, unparenting. New pairings use ML-DSA-65. Existing Ed25519 links keep working. To migrate a link, upgrade both peers, edit the child on the parent, select **Re-key this link**, and complete the acknowledgement in the new tab. If the acknowledgement is interrupted, repeat **Re-key this link** to resume the same rotation. Keep both peers on a release that supports ML-DSA-65 after migration. If you suspect the old signing key was compromised, use local administrator access to unparent the child and establish a fresh pairing.
- **Settings** — general, trusted proxies, backup schedule, S3, notifications, resources, export/import
- **Notifications** — channels and per-user opt-in
- **Cron Jobs** — per-site scheduled jobs
- **Backup & Restore** — what gets backed up, destinations, manual/scheduled backups, restore, import
- **Security** — login rate limiting, 2FA, sessions, CSRF, headers, WebSocket security, API authorization
- **Updating** — update notifications, updating from the panel, and how to update
- **API Reference** — complete REST and WebSocket API

---

## Development Container

The `.devcontainer` folder defines a self-contained development environment with Go, Node, restic, and a nested Podman, for any tool that supports the [Dev Container specification](https://containers.dev/). It does not use the host's Podman socket; all site pods run inside the dev container.

Open the repository in the dev container, then start PodNest from its terminal:

```bash
go run ./main.go serve --app-path /opt/podnest --port 8080 --socket /run/podman/podman.sock
```

Open `http://localhost:8080`. On first start, the `admin` password is printed once in the terminal output (`default admin created`). After frontend changes, run `npm run build` and restart PodNest.

> **For development only.** The container runs as root in privileged mode, so use it only with trusted code. Data in `/opt/podnest` and Podman storage is lost when the container is rebuilt or removed, unless you persist it with mounts.

---

## Security Policy

Please do not open a public issue, pull request, or discussion for a security problem. Report it privately through the repository's **Security** tab (**Report a vulnerability**) or by email — see [SECURITY.md](SECURITY.md) for what to include, what to expect, and what is in scope.

---

## Contributing

Bug reports and feature requests are welcome through [GitHub Issues](https://github.com/kpirnie/podnest/issues) — please use the provided templates. Pull requests use the repository's pull request template. Release notes are published on the [Releases](https://github.com/kpirnie/podnest/releases) page.

---

## Acknowledgements, Contributions, & Accolades

Thanks to everyone who has helped make PodNest more secure, reliable, & all around a better project.

- **[@BuddiesD](https://github.com/BuddiesD)** — reported a race condition that allowed a TOTP backup code to be consumed more than once under concurrent requests ([#8](https://github.com/kpirnie/podnest/issues/8)), and a race condition where saving backup settings during a site's first backup could replace the repository password and break later backups and restores ([#24](https://github.com/kpirnie/podnest/issues/24))
- **[Ugur Celik (ucsurf)](https://uc.surf)** — responsibly disclosed two security vulnerabilities involving server-side request forgery (SSRF) and reverse-proxy authorization following manager revocation, and provided detailed analysis and remediation guidance.

---

## License

PodNest is licensed under the [MIT License](LICENSE). See the `LICENSE` file in the repository for the full license text.

---

## Support

This project is provided as-is through GitHub. **Paid support is available** for those who need hands-on help with setup, configuration, customization, or troubleshooting. Reach out through [https://kevinpirnie.com/about-kevin-pirnie/lets-talk/](https://kevinpirnie.com/about-kevin-pirnie/lets-talk/) to inquire about support options.

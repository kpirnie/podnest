#!/usr/bin/env bash
#############################################
# PodNest — pdnctl bootstrap
# Run as root:  bash bootstrap.sh
# Pulls the latest pdnctl release binary and
# installs it to /usr/local/bin — nothing else
#############################################
set -euo pipefail

# must be root — pdnctl itself requires it anyway
[ "$(id -u)" -eq 0 ] || { echo "ERROR: run as root"; exit 1; }

# detect the host architecture
case "$(uname -m)" in
  x86_64)        PN_ARCH=amd64 ;;
  aarch64|arm64) PN_ARCH=arm64 ;;
  *) echo "ERROR: unsupported architecture: $(uname -m)"; exit 1 ;;
esac

# select the requested release channel, defaulting to latest
PN_VERSION="${1:-latest}"

# validate the requested release channel
case "$PN_VERSION" in
  latest|rc|beta) ;;
  *)
    [[ "$PN_VERSION" =~ ^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]] || {
      echo "ERROR: version must be latest, rc, beta, or vX.Y.Z"
      exit 1
    }
    ;;
esac

# resolve the release binary for the selected channel
PN_RELEASE="https://github.com/kpirnie/podnest/releases"

if [[ "$PN_VERSION" == "latest" ]]; then
  PN_URL="$PN_RELEASE/latest/download/pdnctl-linux-$PN_ARCH"
else
  PN_URL="$PN_RELEASE/download/$PN_VERSION/pdnctl-linux-$PN_ARCH"
fi

# download and install the selected binary
PN_TMP="$(mktemp /usr/local/bin/.pdnctl.XXXXXXXX)"
trap 'rm -f -- "$PN_TMP"' EXIT

curl -fsSL -o "$PN_TMP" "$PN_URL"

# verify the downloaded file is a Linux executable
[[ "$(od -An -tx1 -N4 "$PN_TMP" | tr -d '[:space:]')" == "7f454c46" ]] || {
  echo "ERROR: downloaded pdnctl is not a Linux executable"
  exit 1
}

chmod 755 "$PN_TMP"
mv -fT "$PN_TMP" /usr/local/bin/pdnctl

cat <<EOF

>>> pdnctl ($PN_VERSION) installed to /usr/local/bin/pdnctl

>>> Here's the next steps for you:

    Fresh install:
    pdnctl install --user XXXXX --version $PN_VERSION

    Update (or switch channels):
    pdnctl update [--version latest|rc|beta|vX.Y.Z]

    Manage the service:
    pdnctl stop|start|restart|status

    Remove it all:
    pdnctl uninstall [--purge]
EOF

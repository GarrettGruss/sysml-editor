#!/bin/sh
# Installs the `sysml` CLI binary (and, when `code` is on PATH, the matching VS Code extension).
#   curl -fsSL https://github.com/GarrettGruss/sysml-editor/releases/latest/download/install.sh | sh
# Environment: SYSML_VERSION (default: latest release), SYSML_INSTALL_DIR (default: ~/.local/bin),
#   SYSML_NO_EXTENSION=1 (skip the VS Code extension),
#   SYSML_RELEASE_DIR=<dir> (use local release assets instead of downloading; for tests),
#   SYSML_TARGET=<target> (override platform detection, e.g. linux-x64),
#   SYSML_STALL_SECS=<n> (give up on a download that gets under 1 KB/s for n seconds; default 30),
#   SYSML_DOWNLOAD_BASE=<url> (download from <url>/v<version>/ instead of GitHub; for tests).
# Safe to run again: the binary is replaced atomically, and an identical binary is left alone.
# Windows: install the extension from the Marketplace or the win32 .vsix on the release page.
set -eu

REPO="GarrettGruss/sysml-editor"

die() { echo "install.sh: $*" >&2; exit 1; }

stall=${SYSML_STALL_SECS:-30}
# Downloads end: connecting takes at most 20 s, a transfer that stands still (under 1 KB/s) for
# $stall s is dropped, and each is tried 3 times. Then the message names the URL. There is no limit
# for the whole transfer: a slow one that goes on may take as long as it needs.
fetch() { # fetch <url> <output file or "-" for the effective URL> <hint>
  rc=0
  if [ "$2" = - ]; then
    out=$(curl -fsSLI -o /dev/null -w '%{url_effective}' --connect-timeout 20 --speed-limit 1000 --speed-time "$stall" --retry 2 "$1") || rc=$?
    FETCHED=$out
  else
    curl -fsSL -o "$2" --connect-timeout 20 --speed-limit 1000 --speed-time "$stall" --retry 2 "$1" || rc=$?
  fi
  case $rc in
    0) return 0 ;;
    28) die "no answer from $1 (no data for ${stall}s or no connection within 20s, tried 3 times); check your network or proxy and run the installer again" ;;
    6 | 7) die "cannot connect to $1; check your network or proxy and run the installer again" ;;
    *) die "cannot download $1$3" ;;
  esac
}

check_version() {
  printf '%s' "$SYSML_VERSION" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+' || die "invalid version '$SYSML_VERSION' (expected something like 0.9.0; are there any releases yet?)"
}
if [ -n "${SYSML_VERSION:-}" ]; then SYSML_VERSION=${SYSML_VERSION#v}; check_version; fi

if [ -n "${SYSML_TARGET:-}" ]; then
  target=$SYSML_TARGET
else
  case "$(uname -s)" in
    Linux) os=linux ;;
    Darwin) os=darwin ;;
    *) die "unsupported OS '$(uname -s)'; this installer supports Linux and macOS (WSL counts as Linux)" ;;
  esac
  case "$(uname -m)" in
    x86_64 | amd64) arch=x64 ;;
    aarch64 | arm64) arch=arm64 ;;
    *) die "unsupported CPU '$(uname -m)'" ;;
  esac
  target="$os-$arch"
fi
asset="sysml-$target"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
trap 'exit 130' INT TERM

want_ext=0
if [ "${SYSML_NO_EXTENSION:-}" != "1" ] && command -v code >/dev/null 2>&1; then want_ext=1; fi

if [ -n "${SYSML_RELEASE_DIR:-}" ]; then
  src="$SYSML_RELEASE_DIR"
  [ -f "$src/SHA256SUMS" ] || die "$src/SHA256SUMS not found"
else
  command -v curl >/dev/null 2>&1 || die "curl is required but was not found."
  if [ -z "${SYSML_VERSION:-}" ]; then
    fetch "https://github.com/$REPO/releases/latest" - " (cannot determine the latest release)"
    SYSML_VERSION=${FETCHED##*/v}
  fi
  check_version
  base="${SYSML_DOWNLOAD_BASE:-https://github.com/$REPO/releases/download}/v$SYSML_VERSION"
  echo "Installing SysML Editor $SYSML_VERSION ($target)"
  src="$work"
  fetch "$base/SHA256SUMS" "$src/SHA256SUMS" ""
  fetch "$base/$asset" "$src/$asset" " (no build for $target?)"
fi

vsix=$(awk '{print $2}' "$src/SHA256SUMS" | grep -E "^sysml-editor-$target-.*\.vsix$" | head -n 1 || true)
if [ "$want_ext" = 1 ] && [ -n "$vsix" ] && [ -z "${SYSML_RELEASE_DIR:-}" ]; then
  fetch "$base/$vsix" "$src/$vsix" ""
fi

if command -v sha256sum >/dev/null 2>&1; then sum="sha256sum"; else sum="shasum -a 256"; fi
verify() {
  expected=$(awk -v f="$1" '$2 == f {print $1}' "$src/SHA256SUMS" | sort -u)
  [ -n "$expected" ] || die "$1 is not listed in SHA256SUMS"
  [ "$(printf '%s\n' "$expected" | wc -l | tr -d ' ')" = 1 ] || die "$1 is listed in SHA256SUMS with different checksums; refusing to install"
  actual=$($sum "$src/$1" | awk '{print $1}')
  [ "$expected" = "$actual" ] || die "checksum mismatch for $1; refusing to install"
}
verify "$asset"

dest=${SYSML_INSTALL_DIR:-$HOME/.local/bin}
mkdir -p "$dest"
if [ -f "$dest/sysml" ] && cmp -s "$src/$asset" "$dest/sysml"; then
  echo "sysml is already up to date in $dest"
else
  cp "$src/$asset" "$dest/.sysml.new.$$"
  chmod 755 "$dest/.sysml.new.$$"
  mv -f "$dest/.sysml.new.$$" "$dest/sysml"
  echo "Installed $dest/sysml"
fi
case ":$PATH:" in *":$dest:"*) ;; *) echo "Note: $dest is not on your PATH. Add it to your shell profile." ;; esac

ext="skipped"
if [ "$want_ext" = 1 ] && [ -n "$vsix" ] && [ -f "$src/$vsix" ]; then
  verify "$vsix"
  if code --install-extension "$src/$vsix" --force; then ext="installed"; else ext="FAILED"; echo "Warning: 'code --install-extension' failed." >&2; fi
fi
echo "Summary: $("$dest/sysml" --version 2>/dev/null || echo sysml) installed; extension $ext."
echo "Next steps:"
echo "  sysml skills                          # install the agent skills for your user"
echo "  cd <project> && sysml mcp install     # register the MCP bridge for a project"

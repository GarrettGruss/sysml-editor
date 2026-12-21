#!/bin/sh
# Installer test against a fake release directory (no network, no build needed).
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
trap 'exit 130' INT TERM

rel="$tmp/release"
mkdir -p "$rel" "$tmp/bin"
printf '#!/bin/sh\necho "sysml 9.9.9"\n' > "$rel/sysml-linux-x64"
printf '#!/bin/sh\necho "sysml 9.9.9"\n' > "$rel/sysml-darwin-arm64"
(cd "$rel" && sha256sum sysml-* > SHA256SUMS)

run() { HOME="$tmp/home" SYSML_NO_EXTENSION=1 SYSML_RELEASE_DIR="$rel" SYSML_INSTALL_DIR="$tmp/bin" sh scripts/install.sh; }

if SYSML_VERSION=bogus run 2>"$tmp/bad.err"; then echo "bad SYSML_VERSION accepted" >&2; exit 1; fi
grep -q "invalid version" "$tmp/bad.err" || { echo "missing version error" >&2; exit 1; }

SYSML_TARGET=linux-x64 run
[ "$("$tmp/bin/sysml" --version)" = "sysml 9.9.9" ] || { echo "installed binary wrong" >&2; exit 1; }
[ -x "$tmp/bin/sysml" ] || { echo "binary not executable" >&2; exit 1; }

out=$(SYSML_TARGET=linux-x64 run); printf "%s" "$out" | grep -q "already up to date" || { echo "second run not idempotent" >&2; exit 1; }

# A tampered asset must be refused and must not replace the installed binary.
printf 'evil\n' > "$rel/sysml-darwin-arm64"
if SYSML_TARGET=darwin-arm64 run 2>"$tmp/mismatch.err"; then echo "checksum mismatch accepted" >&2; exit 1; fi
grep -q "checksum mismatch" "$tmp/mismatch.err" || { echo "missing mismatch error" >&2; exit 1; }
[ "$("$tmp/bin/sysml" --version)" = "sysml 9.9.9" ] || { echo "binary replaced after mismatch" >&2; exit 1; }

# Extension path with a fake `code` that records its arguments.
mkdir -p "$tmp/fakebin"
printf '#!/bin/sh\necho "$@" >> "%s/code.log"\n' "$tmp" > "$tmp/fakebin/code"
chmod +x "$tmp/fakebin/code"
vs=sysml-editor-linux-x64-9.9.9.vsix
printf 'vsix\n' > "$rel/$vs"
printf '#!/bin/sh\necho "sysml 9.9.9"\n' > "$rel/sysml-darwin-arm64"
(cd "$rel" && sha256sum sysml-* > SHA256SUMS)
runx() { HOME="$tmp/home" PATH="$tmp/fakebin:$PATH" SYSML_RELEASE_DIR="$rel" SYSML_INSTALL_DIR="$tmp/bin" SYSML_TARGET=linux-x64 sh scripts/install.sh; }
runx >/dev/null
grep -q "$vs" "$tmp/code.log" || { echo "good vsix not installed" >&2; exit 1; }

# Duplicate identical lines (the v0.12.0 format) install.
rm -f "$tmp/code.log"
(cd "$rel" && sha256sum sysml-* "$vs" > SHA256SUMS && sha256sum "$vs" >> SHA256SUMS)
runx >/dev/null
grep -q "$vs" "$tmp/code.log" || { echo "duplicate-lines vsix not installed" >&2; exit 1; }

# The same name with two different hashes is refused.
rm -f "$tmp/code.log"
printf '%s  %s\n' 0000000000000000000000000000000000000000000000000000000000000000 "$vs" >> "$rel/SHA256SUMS"
if runx 2>"$tmp/conflict.err"; then echo "conflicting checksums accepted" >&2; exit 1; fi
[ ! -e "$tmp/code.log" ] || { echo "code called after conflict" >&2; exit 1; }

# A tampered vsix is refused and code is not called.
(cd "$rel" && sha256sum sysml-* "$vs" > SHA256SUMS)
printf 'evil\n' > "$rel/$vs"
if runx 2>"$tmp/vsix.err"; then echo "tampered vsix accepted" >&2; exit 1; fi
grep -q "checksum mismatch" "$tmp/vsix.err" || { echo "missing vsix mismatch error" >&2; exit 1; }
[ ! -e "$tmp/code.log" ] || { echo "code called after tampered vsix" >&2; exit 1; }

# An unknown target is refused.
if SYSML_TARGET=plan9-x64 run 2>/dev/null; then echo "unknown target accepted" >&2; exit 1; fi
echo "install test passed"

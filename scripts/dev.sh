#!/usr/bin/env bash
# Build the extension and open a development VS Code window on a model folder.
# Usage: scripts/dev.sh [-f|--follow] [folder]   (default folder: the current directory)
# The window runs with workspace trust disabled, so agent UI tools (screenshots,
# sysml_ui_*) work in any folder. Use it only on folders you trust.
# The SysML output channel logs at debug level (override with SYSML_LOG=trace|info|...).
# --follow streams that log to this terminal (Ctrl+C stops streaming; the window stays open).
set -euo pipefail
follow=0
if [ "${1:-}" = "-f" ] || [ "${1:-}" = "--follow" ]; then follow=1; shift; fi
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
target="$(realpath "${1:-$PWD}")"
if [ "$target" = "$repo" ]; then
  echo "Opening the repo root indexes fixtures and worktrees; pass a model folder instead." >&2
fi
(cd "$repo" && npm run build)
# The dev host runs target/release/sysml (then target/debug/sysml); build it so it is never stale (#710).
if command -v cargo >/dev/null 2>&1; then
  (cd "$repo" && cargo build --release -p sysml-cli)
else
  echo "cargo not found: the dev host may use a stale target/ server binary." >&2
fi
marker="$(mktemp)"
code --disable-workspace-trust --log "garrettgruss.sysml-editor:${SYSML_LOG:-debug}" --extensionDevelopmentPath="$repo" "$target"
[ "$follow" = 1 ] || { rm -f "$marker"; exit 0; }
# VS Code writes each extension host's channel to <logs>/<session>/exthostN/<extension id>/SysML.log
# (~/.vscode-server/data/logs under WSL or remote, ~/.config/Code/logs on desktop Linux).
roots=()
for d in "$HOME/.vscode-server/data/logs" "$HOME/.config/Code/logs" "$HOME/Library/Application Support/Code/logs"; do
  [ -d "$d" ] && roots+=("$d")
done
[ "${#roots[@]}" -gt 0 ] || { echo "No VS Code log folder found." >&2; exit 1; }
echo "Waiting for the SysML log of the new window..." >&2
log=""
for _ in $(seq 1 60); do
  log="$(find "${roots[@]}" -path '*garrettgruss.sysml-editor*' -name 'SysML.log' -newer "$marker" -printf '%T@ %p\n' 2>/dev/null | sort -n | tail -1 | cut -d' ' -f2-)"
  [ -n "$log" ] && break
  sleep 1
done
rm -f "$marker"
[ -n "$log" ] || { echo "No new SysML.log within 60 s; open the Output panel > SysML instead." >&2; exit 1; }
echo "Following $log" >&2
exec tail -n +1 -F "$log"

#!/usr/bin/env bash
# Build the extension and open a development VS Code window on a model folder.
# Usage: scripts/dev.sh [folder]   (default: the current directory)
# The window runs with workspace trust disabled, so agent UI tools (screenshots,
# sysml_ui_*) work in any folder. Use it only on folders you trust.
# The SysML output channel logs at debug level (override with SYSML_LOG=trace|info|...).
set -euo pipefail
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
target="$(realpath "${1:-$PWD}")"
if [ "$target" = "$repo" ]; then
  echo "Opening the repo root indexes fixtures and worktrees; pass a model folder instead." >&2
fi
(cd "$repo" && npm run build)
exec code --disable-workspace-trust --log "garrettgruss.sysml-editor:${SYSML_LOG:-debug}" --extensionDevelopmentPath="$repo" "$target"

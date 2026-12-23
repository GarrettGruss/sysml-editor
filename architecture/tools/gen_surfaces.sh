#!/bin/bash
# Regenerates the six surface files (logical/surfaces/*.sysml), then checks the project and compares every surface with its source.
# Run from the repository root: bash architecture/tools/gen_surfaces.sh   (sysml must be on the PATH, or set SYSML)
cd "$(dirname "$0")/../.." || exit 1
for g in cli mcp vscode lsp webview formats; do echo "## $g"; python3 architecture/tools/gen_surface_$g.py 2>&1 | grep -v "entries$\|tools$"; done
${SYSML:-sysml} check --strict --project architecture 2>&1 | tail -2
python3 architecture/tools/flowcheck.py | tail -3
python3 architecture/tools/verify_surfaces.py

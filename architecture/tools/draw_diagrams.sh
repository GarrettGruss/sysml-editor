#!/bin/bash
# Draws the diagrams of the architecture model in steps. Run from the repository root; `sysml` must be on the PATH.
#   tools/draw_diagrams.sh list              1. write architecture/diagrams.toml and tools/diagram-titles.json from the model
#   tools/draw_diagrams.sh files [PATTERN]   2. create the diagram files (no editor needed) and set their frames (title, question)
#   tools/draw_diagrams.sh layout [PATTERN]  3. lay them out and save: needs architecture/ open in VS Code (Extension Development Host or installed)
#   tools/draw_diagrams.sh check [PATTERN]   4. check the saved files against the list and the bar (no editor needed)
#   tools/draw_diagrams.sh test              before 1: build the list in a copy, count elements and lines, prove the drill-down (check_views.py)
# PATTERN narrows the step to one family or one diagram, by path inside architecture/ (`*` and `**`):
#   flows/**   requirements/diagram-editor/*   structure/extension-host/*   context/c1-people-and-vs-code.sysmld
# `layout` lays out only what misses the bar or is new; add FORCE=1 to lay out the chosen diagrams again, and REPLACE=1 to move nodes that
# were placed by hand too. Flow diagrams need a sysml with the fix of #1009 (steps of parts inside the flow).
set -ef   # -f: a pattern like flows/** is for sysml, not for this shell
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT="$(dirname "$HERE")"
step="$1"; shift || true
pattern="$1"
extra=()
[ -n "$FORCE" ] && extra+=(--force)
[ -n "$REPLACE" ] && extra+=(--replace-placed)
case "$step" in
  list)   python3 "$HERE/gen_diagram_list.py" --project "$PROJECT" --report ;;
  files)  sysml diagrams build --project "$PROJECT" $pattern || [ $? -eq 3 ]   # exit 3: files written, layout needs the editor
          tmp="$(mktemp)"
          python3 "$HERE/apply_diagram_titles.py" --project "$PROJECT" --relayout-list "$tmp" ${pattern:+--only "${pattern//\*\*/*}"}
          # with an editor open the build above has laid the files out already: what the frames, hidden compartments and groups changed is laid out again
          if [ -s "$tmp" ]; then sysml diagrams build --project "$PROJECT" --force $(cat "$tmp") || [ $? -eq 3 ]; fi
          rm -f "$tmp" ;;
  layout) sysml diagrams build --project "$PROJECT" "${extra[@]}" $pattern ;;
  check)  sysml diagrams check --project "$PROJECT" $pattern ;;
  test)   python3 "$HERE/check_views.py" --project "$PROJECT" ;;
  *) sed -n '2,13p' "${BASH_SOURCE[0]}"; exit 2 ;;
esac

# Architecture model of the SysML Editor

This folder is a SysML v2 project that describes the SysML Editor as it is built: what it is made of, what every command and tool
does and which part does it, how each user flow runs from the user's action to the saved file, and which code implements each part.
It covers the shipped system and its build and release tooling; tests are out of scope. The model is checked against the code in
CI (`.github/workflows/ci.yml`): CI checks the code mapping, the model, the saved diagrams and the requirement texts, so these cannot
drift without a failing build. The other scripts under `tools/` are run by hand. The code is the truth; the model follows it.

## Where to start
1. `logical/context.sysml`: the system, who uses it (modeler, AI agent, pipeline, installer, maintainer) and what it depends on
   (VS Code, the user's files, GitHub). Each interface says what passes and who starts the exchange.
2. `logical/structure/system.sysml`: the eleven subsystems, what runs in which program, the principle that every edit is planned
   by the server, applied by the editor and saved at once, and the connections between subsystems. `logical/interfaces/level1.sysml`
   defines what passes through each of them.
3. `logical/structure/<area>.sysml`: one subsystem down to its leaf components. A leaf owns code (`@Owns` globs) and performs
   functions. `logical/functions/<area>.sysml` holds the functions, `logical/interfaces/inner-<area>.sysml` the interfaces below
   the subsystem.
4. `logical/flows/` and `logical/states/`: user flows with swimlanes and the state machines.
5. `logical/surfaces/`: every command, tool, setting, message and file format by its real name, each traced to a function.
6. `logical/requirements/`: every requirement (from OpenSpec, or written here: section 14 of the conventions) with the leaves that satisfy it; one that is not built yet has the status `proposed` and no leaves.
7. `logical/CONVENTIONS.md`: names, stereotypes, ports, size limits, the views of the top level, how to add a tool, command,
   CLI command or diagram message, and (section 14) how planned work is written.

## Files
| Path | Content | Written by |
|---|---|---|
| `logical/context.sysml`, `structure/`, `functions/`, `interfaces/`, `flows/`, `states/`, `library.sysml` | the logical model | hand |
| `logical/surfaces/*.sysml` | the inventories (CLI, MCP tools, VS Code, LSP, webview messages, formats) | `tools/gen_surface_*.py` from the code |
| `logical/requirements/*.sysml` | the requirement trees and `satisfy` links | `tools/requirements/h_gen.py` from `openspec/specs` and `tools/requirements/map/*.txt` (the judgement: status and satisfying leaves); a capability that lives in the model (no `@SpecRef`, today `cli`) is written by hand and left out by the scripts, which print which; `tools/requirements/to_model.py CAPABILITY` moves the next one |
| `planning/library.sysml`, `planning/SYSML_VERSION` | the library for planned work (the type `Artifact`) and the `sysml` release that planning runs on | hand |
| `allocations.sysml` | logical elements allocated to code | `tools/alloc.py --apply`; never by hand |
| `physical/model.sysml` | the code as modules and entry points | `sysml physical extract`; never by hand |
| `.sysml/ids.json` | stable element IDs | `sysml check`; commit it |
| `sysml.toml`, `sysml.lock` | project settings (`[physical]` says which code is read) and the DoDAF dependency | hand, `sysml add` |
| `diagrams.toml`, the `.sysmld` files and their SVG | the diagrams | `tools/gen_diagram_list.py`, `sysml diagrams build` |
| `tools/` | the scripts that write, check and measure the model (see below) | hand |

## Check the model
Run from the repository root, with `sysml` built (`cargo build -p sysml-cli`, then `target/debug/sysml`) and on the path. These are
the commands of CI, in its order:
```
sysml physical extract --check --project architecture     # the physical model matches the code
sysml check --strict --project architecture               # 0 errors, 0 warnings; assigns IDs to new elements
sysml physical check --project architecture               # 0 errors, 0 warnings: allocations, interfaces, untraced code
sysml diagrams check --project architecture               # the saved diagrams match the model and meet the layout bar
python3 architecture/tools/requirements/h_verify.py       # the requirement tree equals the OpenSpec text word for word, and each status the map (`sysml` on the path)
python3 -m unittest architecture/tools/test_plan.py        # the tests of the planning script (the released `sysml`, see below)
python3 architecture/tools/plan.py check --since BASE      # the rules of planned work (section 14 of the conventions); BASE is the base of the pull request
```
The last two run on the `sysml` named in `planning/SYSML_VERSION`, not on the one built above (D269): CI installs it with
`scripts/install.sh` into a folder of its own and sets `SYSML_BIN`. Locally the script takes `sysml` from `SYSML_BIN` or the PATH and tells you what to
install when it is absent or of another version. It works on a temporary copy, writes nothing in the repository, and takes about 10 s on `architecture/`.
`plan.py list [--format md]` prints the open requirements by issue and the ADRs that are `proposed`. `check` without `--since` needs no base revision;
with it the script also reports a requirement that is new or has a new text without the status `open` or `done`, and an approved design whose file changed.
CI also fails when `git status -- architecture` shows a change after `check`: commit `.sysml/ids.json` with the model.
These scripts, not run by CI, add the checks that `sysml` cannot do (they find the project themselves; `--project DIR` chooses another):
```
python3 architecture/tools/coverage.py      # every shipped file is owned by exactly one leaf
python3 architecture/tools/flowcheck.py     # every function has one performer; flows use real functions and interfaces
python3 architecture/tools/needs.py         # every code dependency has an interface; --ports: and a port on each leaf
python3 architecture/tools/verify_surfaces.py   # inventories equal the names in the code, both ways
python3 architecture/tools/alloc.py --require-place   # no allocation problem (a `place` or `symbol` that is gone), and every function in a file over 400 lines has one
sysml fmt FILE --project architecture --check         # every hand-written file is in the standard layout
```
The scripts check names, not meaning. A change of behaviour in the code (what a command, tool or message now does) makes a `doc`, a flow step or an
inventory table (`RUNS`, `EXITS` in `tools/gen_surface_cli.py`) untrue without any script failing. After a change of the code, read the diff of the code
since the last commit of the model (`git diff COMMIT HEAD -- crates src schemas scripts architecture/logical/requirements/*/*.json`), search the model for the file and function names and the
words of the user, and correct the `doc` of the function (and its `@Code` doors), the flow that uses it and the table of the inventory script. A new duty
with its own entry point is a new function (section 13 of the conventions).

## Regenerate after the code or the model changed
In this order; each step needs the one before it.
1. Edit the hand-written files; format them with `sysml fmt FILE --project architecture`.
2. `bash architecture/tools/gen_surfaces.sh` rewrites the six inventories, checks them and compares them with the code. It stops
   with a message when a new command, tool or message is not yet in a table of its script (see section 13 of the conventions).
3. `python3 architecture/tools/requirements/h_gen.py` rewrites the requirement files (after a change of `openspec/specs`, or of a
   map file); `mapedit.py` edits the map files. A requirement keeps its number through `tools/requirements/ids.tsv` (a new title gets the next free
   number; a title that is gone stops `h_gen.py`: correct the title in the map file or mark the requirement as retired in the table), and every line
   of `map/*.txt` carries the title of its requirement after `@@`, so `h_verify.py` stops when a number and its title disagree.
4. `sysml check --strict --project architecture` assigns IDs; fix what it lists.
5. `sysml physical extract --project architecture` rewrites `physical/model.sysml` from the code; review the listed IDs.
6. `python3 architecture/tools/alloc.py --apply --project architecture` rewrites `allocations.sysml`; without `--apply` it only
   lists problems (a function whose code is in no leaf, an entry point that no longer exists).
7. The checks above, then commit.
8. Diagrams, once the model is settled: `python3 architecture/tools/gen_diagram_list.py` writes `diagrams.toml` and the frame
   titles from the model and `tools/views.toml` (the choices that need a person: top-level views, splits, themes);
   `python3 architecture/tools/check_views.py` tests the list before anybody draws; `sysml diagrams build --project architecture`
   writes the diagram files; `python3 architecture/tools/apply_diagram_titles.py` sets their frame titles.

## What is generated and what is judgement
Generated, never edited: `allocations.sysml`, `physical/model.sysml`, `logical/surfaces/*.sysml`, `logical/requirements/*.sysml`,
`diagrams.toml`, `.sysml/ids.json`. A wrong inventory entry is fixed in the table of its script or in the code. The judgement lives
in the hand-written files (the cut into parts, interfaces, functions, flows, `@Code` narrowing of functions), in the map files of
the requirements (status and satisfying leaves) and in `tools/views.toml`.

## Rules that the checks enforce
- Every `action def` is a function with one performer (a `perform action` line in a leaf); `untraced = "error"` in `sysml.toml`
  makes code that no function names fail the physical check, unless it is listed as infrastructure.
- Every code dependency between two parts needs an interface between them; an interface needs a code dependency or `@Protocol`.
- Every shipped file is owned by exactly one leaf; a component exists only when it groups at least two leaves.
- Names are unique in the whole model. Every definition has a plain `doc`.
- The size limits for diagrams are in the conventions (section 11 and 12): at most 20 elements in a view, one level of the
  decomposition, about 10 lines.

## Diagrams: how to draw them
The list of diagrams is generated from the model and a table of choices (`tools/views.toml`: what each view shows, the question it answers, the splits and themes); nothing is drawn by hand. In order, from the repository root with `sysml` on the PATH:
1. `architecture/tools/draw_diagrams.sh test` builds the list in a copy and prints the number of diagrams, elements and lines of each family, the views over the bar and the drill-down proof (every diagram is reached from the context by Open Inside). Exit 0 means nothing is over 20 elements and nothing is unreachable.
2. `architecture/tools/draw_diagrams.sh list` writes `architecture/diagrams.toml` and `architecture/tools/diagram-titles.json` (title, kind and legend with the question of each view).
3. `architecture/tools/draw_diagrams.sh files` creates the diagram files and sets what the list cannot say (`apply_diagram_titles.py`, seconds): the frame with the question, the hidden compartments of the allocation views and the groups of "What runs where". Without an editor the build reports "no-layout" for every file: that is expected here; with an editor open, the files are laid out at once and the changed ones are laid out again.
4. Open `architecture/` in VS Code, then `architecture/tools/draw_diagrams.sh layout` lays out and saves all of them. Read only the `FAIL` lines; a FAIL for size means the view is split in `views.toml`, a layout problem is a `strategy` on its entry.
5. `architecture/tools/draw_diagrams.sh check` (no editor) checks the saved files against the list.
One family or one diagram again: add a pattern, for example `draw_diagrams.sh layout 'flows/**'`, `draw_diagrams.sh files 'requirements/diagram-editor/*'`; `FORCE=1` lays the chosen diagrams out again. A view whose elements changed in the model keeps the old nodes and lines, and the build reports `kept-node` or `kept-line`: build that view again with `sysml diagrams build --project architecture --force --remove-surplus PATTERN` (with the editor open), which removes what is not in the list and lays it out again. After a model change run steps 2 to 5 (a diagram that is still ok stays byte for byte). Families: `context/` (the first page `c0-what-it-is`, from which everything else opens; four views of the interfaces; six maps of the interfaces, the behaviour and the requirements), `system/`, `structure/`, `surfaces/`, `flows/<topic>/` (flows, details, sequences, index), `states/`, `allocation/`, `requirements/<capability>/` (each theme with its satisfying leaves), `satisfaction/` (capabilities of each subsystem). Steps of a flow are found by the view itself (`flow-element-list = "default"` in `views.toml`), which needs a `sysml` with the fix of issue #1009.

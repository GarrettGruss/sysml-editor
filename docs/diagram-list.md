# The diagram list `diagrams.toml`

`diagrams.toml` sits in the project folder (next to `sysml.toml`) and lists the diagrams of the project: which file, which kind, which root and which elements. One call (`sysml diagrams build` or the tool `sysml_build_diagrams`) then creates, updates, lays out, checks and saves all of them. Use it for more than two diagrams and to bring diagrams up to date after model edits. Commit it with the model.

## Example

```toml
[defaults]
max-elements = 20        # more elements than this is a FAIL
max-crossings = 10

[[diagram]]
path = "diagrams/vehicle.sysmld"
kind = "general"
root = "Vehicle"

[[diagram]]
path = "diagrams/vehicle-parts.sysmld"
kind = "interconnection"
root = "Vehicle::Car"
elements = ["Vehicle::Car::engine", "Vehicle::Car::*Wheel"]
exclude = ["Vehicle::Car::spare"]
direction = "right"
strategy = "two-sided"

[[diagram]]
path = "diagrams/trace.sysmld"
kind = "requirements"
root = "Reqs"
lines = ["satisfy", "dependency Reqs::A -> Reqs::B"]
exclude-lines = ["derivation"]
max-crossings = 4
```

## Keys

`[defaults]`: `max-elements` (default 20), `max-crossings` (default 10). Any other key is an error; so is an unknown key anywhere else.

Each `[[diagram]]`:

| Key | Meaning | Default |
|---|---|---|
| `path` | Workspace-relative path of the `.sysmld` file; required | none |
| `kind` | `general`, `interconnection`, `requirements`, `actionFlow`, `stateTransition` or `sequence`; required | none |
| `root` | Qualified name of the root element; required | none |
| `elements` | Qualified names or patterns (`*` inside one name) to show | what the view of `root` draws by itself (its direct members, or the steps, states or participants it owns) |
| `exclude` | Names or patterns to leave out | none |
| `lines` | Kinds of line to draw (`satisfy`, `dependency` ...) or single lines as `KIND SOURCE -> TARGET` | every line the view draws |
| `exclude-lines` | Lines to leave out, written as in `lines` | none |
| `direction` | `down`, `right`, `left` or `up` | chosen by the layout |
| `strategy` | `auto`, `layered`, `columns`, `tree`, `radial`, `stress`, `grid`, `two-sided` or `hub` | `auto` |
| `swimlanes` | Action Flow views: one lane per performer | the view's own default (lanes with 2 to 6 performers) |
| `max-elements`, `max-crossings` | The bar for this diagram | `[defaults]` |

Layout groups are not a key of the list: they are stored in the diagram file (`sysml_layout_diagram` with `groups`, see `docs/diagram-format.md`) and kept by the build.

## Commands

- `sysml diagrams init [FOLDER]` writes the list from the existing `.sysmld` files (`--force` replaces an existing list). `sysml diagrams init --from FILE` takes entries from a JSON list (`-` for stdin) with the same fields; other entries of an existing list are kept.
- `sysml diagrams check [PATTERNS]` checks the saved files against the list and the bar, without the editor.
- `sysml diagrams build [PATTERNS]` does the full job. The layout needs the project open in VS Code; without it the files are written, a diagram that needs a layout is reported and the exit code is 3. `--force` lays out every diagram again, `--remove-surplus` removes nodes and lines the list does not name (otherwise they are kept and reported), `--replace-placed` also lays out nodes placed by hand, `--all` prints a line for every diagram.
- The tool `sysml_build_diagrams` is the same call from an agent.
- Every command reads a diagram list of the whole project; PATTERNS (`*`, `**`) narrow it by path.

## What build checks

A diagram is ok when all listed elements and lines are on it, every node is placed, there are at most `max-crossings` crossings, no line goes through a node, no two lines lie on the same track over more than 2 px (24 px from a vertex or port they share) or less than 4 px apart over more than 24 px (`line-overlap`, named with both lines), nothing overlaps, no label covers a node and nothing lies outside the frame, counted on the lines as drawn; and it has at most `max-elements` elements. Output: one line per diagram that is not ok or from which something was kept or removed (`FAIL path nodes=N crossings=N what-was-done - reason`), then a summary. A diagram that is ok stays byte for byte as it is. A diagram open with unsaved changes is skipped and named. A saved route that no longer joins its boxes is dropped (`routes renewed`); nodes keep their place. When every diagram is ok and measured, the last line is `No further check is needed.`

`crossings=N (drawn)` counts the lines as drawn; without `(drawn)`, and in `sysml diagram check`, N counts the saved routes, so the numbers can differ. For a listed diagram `sysml diagram check` warns about crossings only above its `max-crossings`.

Remedies for a `FAIL`: over the size limit, split by meaning into more diagrams; layout problems, set `strategy` or add groups; nodes placed by hand keep their place until `--replace-placed` (or `replacePlaced`).

## Hand-arranged diagrams

Nodes the user moved, resized or arranged in the editor (and pinned nodes) keep position and size; the build lays out the rest around them. They are laid out again only with `--replace-placed`.

## Renames

A rename, move or delete in the model also changes the names in the list (`root`, `elements`, `exclude`) in the same step; patterns change only in their leading names without a wildcard. The result's `diagramListNotes` says what could not be followed.

## CI

`sysml diagrams check` needs no editor and fails on stale or failing saved diagrams, so it can guard a pull request (the repository does this for `architecture/diagrams.toml`).

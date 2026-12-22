## Why

Agents spend most of their diagram time on layout. In the v0.12.0 architecture run, drawing and redrawing took about 45% of agent time (about 94 agent-minutes, TBR), more than the model work (#775). One strategy (ELK `layered`, orthogonal) serves every kind; hubs (#760, #773), allocation columns (#764) and context diagrams get hundreds of crossings, and the only knob is direction. Generated DoDAF views are cluttered for the same reason (#586). Hubs are drawn in the same small box as leaves (#898). The maintainer's direction on #775: groups of elements, each with its own layout, and groups nest.

## What Changes

- Layout groups: a diagram can hold groups of nodes; each group has its own layout (algorithm, direction) and groups nest. Stored in the `.sysmld` file as view data, ignored by older readers, never changed by a model edit (D210, D211, D212).
- Groups map onto ELK compound nodes; our router draws the lines that cross group borders (D213, D214).
- Six algorithms are offered: `layered`, `tree`, `radial`, `stress`, `grid`, `columns` (D215).
- Defaults by diagram kind: automatic groups and presets (`hub`, `bipartite`, `lanes`) so that one `sysml_layout_diagram` call without arguments normally meets the bar; the tool tries a short candidate list, reports crossings and size for each and keeps the best (D216, D217).
- A committed diagram list `diagrams.toml` and `sysml diagrams build|refresh|check`; headless where possible, through the editor where layout is needed (D218).
- A size limit of nodes per view (TBR) that the tool reports, tied to drill-down (#877) (D219).
- Node size grows with its edge count (#898) (D220).
- A committed benchmark of 30 diagrams, with model edits, readability bar, exact prompts and metrics under `test/benchmark/layout/`, run unchanged on v0.13.0 for the baseline (D221).

## Capabilities

### New Capabilities
- `diagram-layout`: groups, strategies, defaults, tool answers, diagram list, size limit, node size, benchmark.

## Impact

- `src/webview/diagram/layout.ts`, `routing.ts`, `crossings.ts`, `layout-score.ts`; `crates/sysml-core/src/diagram/` (format, check); `crates/sysml-core/src/tools/diagram_tools.rs` and `src/diagram/agent/diagram-tools.ts` (tool schemas); the CLI (`sysml diagrams`); the extension (commands, tool routing); `docs/diagram-format.md`; the `sysml-modeling` skill.
- Layout stays in the webview (no second renderer). The Rust core stores and validates groups, resolves the diagram list and counts saved crossings; it never places nodes.
- Swimlanes (`add-action-swimlanes`) reuse groups: a lane is a group (D222).
- Decisions D210 to D221. Milestone v0.14.0. Fixes or covers #775, #586, #760 (closed; hub preset), #898.

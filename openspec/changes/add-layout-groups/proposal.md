## Why

Agents spend most of their diagram time on layout: about 45% of agent time in the v0.12.0 architecture run (#775). Since v0.13.0 one automatic layout is usually good enough: 28 of the 30 benchmark diagrams meet the readability bar after one call. The time now goes to the calls around it: create, add, remove lines, open, lay out, save, read back, for every diagram. Diagrams that are still wrong or too large (hubs, allocations, generated DoDAF views, #586) have only one strategy and a direction to try, and a node with many lines is drawn as small as any other (#898).

The goal is 80% less agent effort on layout.

## What Changes

- A committed diagram list `diagrams.toml`, with `sysml diagrams build`, `check` and `init` and the tool `sysml_build_diagrams`: one call creates, updates, lays out, saves and checks all listed diagrams (D218).
- `sysml_layout_diagram` works without options on a closed diagram, and its answer says whether the diagram meets the bar and what is wrong (D216, D217).
- Crossings are counted on the lines as drawn, and all drawn routes are saved, so a saved diagram can be checked without the editor (D214).
- Automatic strategies for hubs, two-sided diagrams and trees, tried beside today's layout; the best result is kept (D216).
- Layout groups with their own algorithm and direction, which can nest, stored in the diagram file as view data (D210 to D213). Six algorithms: `layered`, `columns`, `tree`, `radial`, `stress`, `grid` (D215).
- The size limit of 20 elements (TBR) is reported with containers that could become a detail diagram (D219).
- A node grows with the number of its lines (D220).
- A benchmark of 30 diagrams, run unchanged on v0.13.0 and v0.14.0 (D221).

## Capabilities

### New Capabilities
- `diagram-layout`: automatic layout, groups, answers, diagram list, size limit, node size, benchmark.

## Impact

- Webview: `layout.ts`, `layout-score.ts`, `routing.ts`, `main.ts`, new `layout-groups.ts`, `layout-strategies.ts`, `layout-size.ts`, `bar.ts`.
- Extension host: `diagram-editor.ts` (render-only panel that writes), `agent-service.ts`, `agent/diagram-tools.ts`, commands.
- Rust: `crates/sysml-core/src/diagram/`, new `diagram_list.rs`, `tools/diagram_tools.rs`, `crates/sysml-cli`, `crates/sysml-ls`.
- `docs/diagram-format.md`, the `sysml-modeling` skill, `architecture/diagrams.toml`.
- Behaviour changes: `sysml_layout_diagram` on a closed diagram, with the editor running, lays it out and saves the file (before, it cleared the positions). The tool keeps positions that the user placed by hand unless asked to replace them (before, it discarded them).
- Layout stays in the webview. The Rust core never places a node.
- `add-action-swimlanes` builds on the levels of D213. Decisions D210 to D221. Milestone v0.14.0. Issues #775, #586, #898.

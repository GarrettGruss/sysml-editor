# Tasks

Each numbered group is one pull request. Do them in this order; a group depends only on groups before it. Groups 2 and 5 can run beside group 1. Groups 1 to 3 carry most of the 80% goal and come first; group 4 measures them before the rest is built.

## 0. Baseline
Touches: `test/benchmark/layout/baseline.json`.
- [x] 0.1 Run both benchmark tasks three times on v0.13.0 and commit `baseline.json` (D221): two runs each, see `test/benchmark/layout/README.md`

## 1. Count what is drawn, and say what is wrong (webview, extension host)
Touches: `src/webview/diagram/bar.ts` (new), `main.ts`, `src/diagram/protocol.ts`, `edits.ts`, `diagram-editor.ts`, `agent-service.ts`, `agent/diagram-tools.ts`, `crates/sysml-core/src/tools/diagram_tools.rs` (schema), `docs/diagram-format.md`, parity goldens, tests.
- [x] 1.1 `bar.ts`: the bar problems of a drawn diagram; tests with one diagram per problem (D217)
- [x] 1.2 The layout edit saves the drawn route of every line (D214); test: a routed allocation line is in the saved file and is counted
- [x] 1.3 `sysml_layout_diagram` answers `meetsBar`, `problems`, `size`; the previous layout is kept by the same measure (D217, D219)
- [x] 1.4 A closed diagram is laid out in a render-only panel and written; an open one stays unsaved (D217)
- [x] 1.5 Mark nodes placed by hand and keep them, with `replacePlaced` to lay them out too (D217); tests for tool, toolbar button and a file without marks

## 2. Diagram list without the editor (Rust)
Touches: `crates/sysml-core/src/diagram_list.rs` (new), `diagram/check.rs`, `tools/diagram_tools/check.rs`, `crates/sysml-cli/src/diagrams_cmd.rs` (new), the rename, move and delete plans, tests, `architecture/allocations.sysml`.
- [x] 2.1 Read and validate `diagrams.toml`; resolve elements and line kinds (D218)
- [x] 2.2 `sysml diagrams init` and `check`; the bar codes for saved files (D217)
- [x] 2.3 Build steps 1 and 2: create the file, add and remove nodes and lines, leave an unchanged diagram alone; message and exit code 3 without an editor
- [x] 2.4 Rename, move and delete update the list

## 3. Build in the editor
Touches: `src/diagram/build-diagrams.ts` (new), `src/diagram/agent/diagram-tools.ts`, `package.json` (command), `crates/sysml-cli/src/diagrams_cmd.rs`, `crates/sysml-ls/src/hub.rs`, `architecture/diagrams.toml`, `.github/workflows/`, tests.
- [x] 3.1 `sysml_build_diagrams` and "SysML: Build Diagrams": build steps 3 and 4 for all requested diagrams in one panel; open and unsaved diagrams (D218)
- [x] 3.2 `sysml diagrams build` sends the request to the running editor and prints one line per diagram
- [x] 3.3 Integration test: build three listed diagrams, change the model, build again; only the affected file changes
- [x] 3.4 `architecture/diagrams.toml` from the existing diagrams; `sysml diagrams check` in CI for it

## 4. Skill, documentation and first measurement
Touches: `src/skills/sysml-modeling/SKILL.md`, `bundle.generated.ts` (generated), `README.md`, `docs/`, `test/benchmark/layout/`.
- [x] 4.1 The skill teaches the short way: list, build, look only at `FAIL` lines
- [x] 4.2 Document `diagrams.toml` and the commands
- [x] 4.3 One run of each benchmark task; record in the pull request which calls are left and whether groups 5 to 9 can remove them

## 5. Group format (Rust and TypeScript)
Touches: `crates/sysml-core/src/diagram/mod.rs`, `diagram/check.rs`, `src/shared/diagram-format.ts`, `src/diagram/edits.ts`, `docs/diagram-format.md`, tests.
- [x] 5.1 `groups` and `style.layoutStrategy`: read, validate, write; an older reader keeps them (D210)
- [x] 5.2 The warnings of D212
- [x] 5.3 Removing a node updates its group; rename and model delete leave groups alone (D211)

## 6. Group levels and algorithms (webview)
Touches: `src/webview/diagram/layout.ts`, `layout-groups.ts` (new), tests.
- [x] 6.1 Groups as levels of the recursion; lifting of deeper members (D212, D213)
- [x] 6.2 `columns` (D215)
- [x] 6.3 `tree`, `radial` and `stress` with the conditions of D215 and the fallback to `layered`
- [x] 6.4 Tests: nested groups, mixed algorithms, deep members, same result twice, no overlap for each algorithm on a star, a cycle and two components
- [x] 6.5 `row`, `column` and the order inside a group, `given` or `auto` (D210, D215)

## 7. Lines across groups, and node size (webview)
Touches: `src/webview/diagram/channel-router.ts` (new), `layout-lines.ts` (new), `layout-size.ts` (new), `layout.ts`, `layout-groups.ts`, `svg.ts`, tests.
- [x] 7.1 Parallel channels between two groups; no line follows a dashed hull (D214)
- [x] 7.2 Node size from line count, with a hub of 28 lines (D220, #898)
- [x] 7.3 Lines stay inside their container, labels clearly at one line, the lines of a hub in the order of its partners (D214, D220)

## 8. Automatic strategies
Touches: `src/webview/diagram/layout-strategies.ts` (new), `main.ts`, `src/diagram/agent/diagram-tools.ts`, `crates/sysml-core/src/tools/diagram_tools.rs` (schema), parity goldens, tests.
- [x] 8.1 The rules `tree`, `two-sided` and `hub` per level (D216); one test per rule and one for no match
- [x] 8.2 Candidates, their order and their number (D216)
- [x] 8.3 `strategy` and `groups` arguments; `group` argument of `sysml_add_to_diagram` (D211, D217); goldens updated by hand
- [x] 8.4 Test on the 30 benchmark diagrams: from scratch, 30 of 30 meet the bar and none is worse than today
- [x] 8.5 A generated SV-1 with a hub meets the bar (#586)

## 9. Groups in the editor
Touches: `src/diagram/commands.ts`, `package.json`, `src/webview/diagram/renderer.ts`, `interaction.ts`, Properties view, tests.
- [x] 9.1 Group for Layout, Add to and Remove from Group, Ungroup, Rename Group, Set Group Layout, Set Layout Strategy (D217)
- [x] 9.2 Draw the dashed hull and title; show the group in Properties

## 10. Result
Touches: `test/benchmark/layout/result.json`.
- [x] 10.1 Run both tasks three times on v0.14.0 and commit `result.json` with the ratios: two runs each; 6 and 7 % of the calls, 18 % of the tokens
- [x] 10.2 Open an issue for each kind of diagram that misses the target: none misses it

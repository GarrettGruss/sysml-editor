# Tasks

Each numbered group is sized for one agent PR and names the files it touches, so groups can run in parallel where the dependency note allows. Group 1 first; 2 to 4 depend on 1; 5 depends on 2 to 4; 6 depends on 1 to 3 and can run beside 4 and 5; 7 has no code dependency and goes first or in parallel; 8 depends on all.

## 1. Group format and validation (Rust, no layout)
Touches: `crates/sysml-core/src/diagram/mod.rs`, `diagram/check.rs`, `diagram/tests.rs`, `docs/diagram-format.md`, `src/diagram/` format reader if still present in the extension host.
- [ ] 1.1 Add `groups` to the v1 and v2 diagram structs; writer key order `... edges, groups, style`; round trip with an older reader (D210)
- [ ] 1.2 Validation: unknown member key, overlap, cycle, empty group, over-cap size (D211, D212, D219); diagnostics in `sysml check`
- [ ] 1.3 Drop a removed node's key from groups inside diagram edits (remove from diagram, delete with impact); model edits leave groups unchanged (D211); tests for rename, delete, new element
- [ ] 1.4 `docs/diagram-format.md`: the `groups` section and the `style.layoutStrategy` key

## 2. Layout engine: groups and algorithms (webview)
Touches: `src/webview/diagram/layout.ts`, new `src/webview/diagram/layout-groups.ts`, `layout-score.ts`, `layout.test.ts`, `layout-groups.test.ts`.
- [ ] 2.1 Resolve groups to levels: lowest common container lift, overlap rule (D212)
- [ ] 2.2 ELK compound mapping and `hierarchyHandling` (D213); fixed random seed (D216)
- [ ] 2.3 Algorithms `tree`, `radial`, `stress`, `grid` through ELK; own `columns` with barycentre ordering (D215)
- [ ] 2.4 Tests: nested groups, mixed algorithms, members at different levels, determinism

## 3. Router for group-crossing lines (webview)
Touches: `src/webview/diagram/routing.ts`, `crossings.ts`, `routing.test.ts`, `crossings.test.ts`.
- [ ] 3.1 Lines that cross a group border: gates, obstacles, bundles (D214)
- [ ] 3.2 Strategies without orthogonal routing use `edgeRoute`/`mazeRoute`; crossings counted across groups
- [ ] 3.3 Node size from edge count, with a 28-edge hub test (D220, #898); `sizeOf` in `layout.ts` (coordinate with group 2: separate function `edgeNeed` in a new file `layout-size.ts`)

## 4. Presets, defaults and the tool
Touches: `src/webview/diagram/layout-presets.ts` (new), `src/diagram/agent/diagram-tools.ts`, `crates/sysml-core/src/tools/diagram_tools.rs`, `src/diagram/` editor host layout call, tests, `crates/sysml-core/tests/tools_parity.rs`.
- [ ] 4.1 Presets `hub`, `bipartite`, `lanes`, `tree`, `flow`, `states` and the selection rules per kind (D216)
- [ ] 4.2 `sysml_layout_diagram` arguments `strategy`, `groups`, `maxNodes`; answer with candidates, kept, size (D217, D219)
- [ ] 4.3 Editor commands: Group Selected Nodes, Ungroup, Set Group Layout, Set Diagram Strategy; Properties shows the group
- [ ] 4.4 `sysml_diagram_view` and `sysml_read_diagram` describe groups; parity goldens updated by hand and listed in the PR
- [ ] 4.5 DoDAF generator: generated views get kind defaults on first open; SV-1 crossing test (#586)

## 5. Diagram list and commands
Touches: `crates/sysml-core/src/diagram_list.rs` (new), `crates/sysml-cli/src/diagrams_cmd.rs` (new), `src/extension/` command and `sysml_build_diagrams` tool, `architecture/diagrams.toml`, `architecture/allocations.sysml` if the architecture check asks for it.
- [ ] 5.1 Parse and validate `diagrams.toml` (D218); resolve `elements` patterns against the model
- [ ] 5.2 `sysml diagrams check` and the headless part of `build` and `refresh`: create the file, add and drop nodes, report size and saved crossings; exit code
- [ ] 5.3 Editor part: `sysml_build_diagrams` runs layout per diagram in the open editor, saves, and reports; "Build All Diagrams" command
- [ ] 5.4 Write `architecture/diagrams.toml` from the existing diagrams

## 6. Drill-down tie and size report
Touches: `src/webview/diagram/` size notice, `src/diagram/agent/diagram-tools.ts`, setting in `package.json`.
- [ ] 6.1 Setting `sysml.diagram.maxNodes` (default 20, TBR); the tool reports `size` and `suggestedSplit` (D219)
- [ ] 6.2 Coordinate with the #877 change: a group with its own owner is offered as the detail diagram; no code from #877 is duplicated

## 7. Benchmark
Touches: `test/benchmark/layout/` only (files already written by this change; the task is to run it).
- [ ] 7.1 Run both tasks on the v0.13.0 build and commit `baseline.json` (D221)
- [ ] 7.2 After group 5, run on the v0.14.0 build and commit `result.json`; check the 20% targets
- [ ] 7.3 If a target is missed, record which kinds missed and open an issue per kind

## 8. Docs and skill
Touches: `src/skills/sysml-modeling/SKILL.md` (and `bundle.generated.ts` by the build), `README.md`, `docs/`.
- [ ] 8.1 Teach the short path: call `sysml_layout_diagram` with no arguments first; groups only for what it reports
- [ ] 8.2 Document `diagrams.toml` and `sysml diagrams`

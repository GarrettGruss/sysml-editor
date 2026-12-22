# Design

## Context

Decision numbers continue the shared sequence; this change uses D210 to D221 and `add-action-swimlanes` uses D222 to D229.

### What the code does today (read for this change)

- `src/webview/diagram/layout.ts` (939 lines). `layoutDiagram` runs `layoutForward` (a memoised ELK wrapper) then `layoutFull`/`layoutOnce`. Directions `left` and `up` are the `right` and `down` layouts mirrored. Every kind except sequence uses `elk.algorithm: layered` with `elk.edgeRouting: ORTHOGONAL` (`layout.ts:659`); a level with no lines uses `rectpacking` (`:660`). Containers are ELK compound nodes: each nested node level is laid out with its own options (`downAt(pid)`, `flowsDown`), lines between nested nodes are lifted onto their containers (#238, `:575-631`), and nodes already placed are kept: "others at that level are laid out by ELK and placed beside the stored ones" (file header).
- Dense levels (a state machine, a hub) try a candidate list of ELK option sets (`:536-555`: crossing minimisation, cycle breaking, network simplex, wrapping) and keep the best by score (`layout-score.ts`, `crossings.ts`). Beyond that there are post-passes: grid for flat levels, turning a tall result (`aspectOf`, `MAX_ASPECT`).
- `src/webview/diagram/routing.ts` (1452 lines) is our own router: `routeOrthogonal`, `mazeRoute`, `edgeRoute` (keeps a stored route if valid), `spreadEnds`, `separateChannels`, `uncrossLegs`, `fanColumns`, `lengthenStubs`, label placement. It runs after ELK for every line and replaces ELK's route where it fails the intent checks.
- `crossings.ts` counts crossings of drawn routes (`findCrossings`); `sysml_read_diagram` reports them (`crossings: { count, lines, measuredWhileOpen }`), and `crates/sysml-core/src/tools/diagram_tools.rs` `saved_crossings` counts the crossings of stored routes without the editor.
- `.sysmld`: `crates/sysml-core/src/diagram/mod.rs` has `Diagram` (v2) and `V1Diagram`, both with `#[serde(flatten)] extra` so unknown top-level, node and edge keys survive a round trip (also stated in `docs/diagram-format.md`). Layout direction is `style.layoutDirection`. The architecture diagrams are version 1 (`ref`, `id`).
- Tools: `sysml_layout_diagram` (`src/diagram/agent/diagram-tools.ts:340`) takes `path`, `direction`, `force`, answers `layout { crossingsBefore, crossingsAfter, kept, note }` and keeps the previous layout when the new one has more crossings. In Rust (`diagram_tools.rs:1318`) it only refuses when the diagram is not open: the core never lays out. `sysml_diagram_view` changes visibility, fade, pin, style, frame and banner; none of it is layout strategy.
- The benchmark source: `architecture/diagrams/` on this branch has 178 files (the issue says 130, the number at the v0.12.0 run): structure interconnection 46, satisfaction requirements 40, flows 30 (15 action flow, 15 sequence), allocation general 28, requirements 23, interfaces general 7, states 3, context 1. Median nodes: structure 7, allocation 17, satisfaction 20, requirements 15, action flow 13. Max: allocation 30, requirements 27, action flow 25.

## Decisions

### D210: Groups are view data in the `.sysmld` file
A new optional top-level key `groups` (array), written after `edges`:
```json
"groups": [
  { "id": "g1", "title": "Core", "members": ["n3","n4","g2"], "layout": { "algorithm": "layered", "direction": "right" }, "hull": "none" },
  { "id": "g2", "members": ["n5","n6","n7"], "layout": { "algorithm": "columns" } }
]
```
- `members` lists node keys and group ids. A group id as a member is nesting. A node is a direct member of at most one group.
- `layout.algorithm` is one of D215, `direction` as `style.layoutDirection`. Absent `layout` inherits the parent's, or the diagram's.
- `hull`: `none` (default, an invisible region), `dashed` (drawn, optional `title` in a tab) or `header` (a lane, used by swimlanes, D222).
- `style.layoutStrategy` (new, next to `layoutDirection`) names the diagram's preset (D216), or `"auto"`.
- The format version is not bumped (as D165): the Rust and TypeScript readers keep unknown keys, so an older editor loads, draws and re-saves the file with `groups` intact but ignores them. A reader that rewrites a file through the typed structs only (none exists today) must carry `extra`; a test pins this.
- Groups are layout, like positions: set by tools and commands as an undoable edit, in memory until the user saves the diagram; a model edit never writes them (CLAUDE.md rule). They carry no model meaning, so deleting a group deletes no element.

### D211: Membership by node key; rename, delete, new elements
Members are diagram node keys (v2 `key`, v1 `id`), not element names, so a rename changes nothing in `groups`: the existing rename update rewrites the node's element reference only. A model delete leaves the node in the diagram as unresolved (current behaviour), still a group member, drawn dashed; it leaves the group when the node is removed from the diagram (a diagram edit, which also removes the key from `groups` and drops a group left empty, and a group with one member and no children is kept but reported). A new element added to the diagram (by tool or drag) joins the group chosen by: the explicit `group` argument of `sysml_add_to_diagram`; else the group of the node it is connected to when all its lines go to one group; else none (it lays out beside the groups at the diagram level and the tool answer lists `ungrouped`). Auto groups (D216) are not stored, so a new element needs no group bookkeeping under the defaults.

### D212: Members at different nesting levels, overlap
A diagram already has a node tree (`parent`). A group is a layout region inside one container. Rules:
1. The group's container is the lowest common ancestor (LCA) of its members' nodes (the diagram root if the members have no common container).
2. A member deeper than a direct child of the LCA is represented in the group by its ancestor that is a direct child of the LCA (the ancestor moves into the group whole; the member keeps its place inside that ancestor). The tool answer reports each lift as `lifted: [{ member, to }]`.
3. A node and its ancestor cannot both be direct members; the deeper one is dropped from `members` with a diagnostic `group-redundant-member`.
4. Two groups that share a node, or a group that contains one of its own ancestors, are `group-overlap` and `group-cycle` errors; layout ignores the later group and reports it.
5. A group whose lifted members are all the children of one container is the container's own layout: its `layout` replaces the container's default options (this is how a user changes the layout inside a part).
Rationale: ELK compounds form a tree; a node cannot be inside a group and inside a different container at once, so the only consistent reading is to lift to the LCA. The alternative (reject) loses the agent's intent; the alternative (reparent the node) would change the diagram's nesting, which is model-shaped data.

### D213: Mapping onto ELK compound nodes
- Each group at a level becomes an ELK child node `grp:<id>` of the container's ELK node, holding its members as children, with `layoutOptions` from `layout` (`elk.algorithm`, `elk.direction`, spacing, padding `[top=12,left=12,bottom=12,right=12]`; 0 when `hull: none` and 8 px gutter kept by the parent spacing). Nested groups nest the same way. This is the machinery containers already use (`layout.ts:659`), so a group is an unnamed, header-less container.
- `elk.hierarchyHandling`: `INCLUDE_CHILDREN` on the container when the group and all its ancestors up to that container use `layered` (one pass sees the cross-border lines and gives the best crossing minimisation, ELK's documented limit: only `layered` supports it); `SEPARATE_CHILDREN` otherwise.
- With `SEPARATE_CHILDREN` (any group with `tree`, `radial`, `stress`, `grid`, `columns`): the group is laid out first in isolation, its size measured, then the parent level treats `grp:<id>` as one node of that size. A line from outside to a member is given to the parent level as a line to the group node (the existing lifting of lines onto containers, #238), which orders the groups; the real end points are resolved afterwards (D214). Lines inside the group are laid out by the group's own algorithm.
- Ports: group nodes have no ports. ELK hierarchical ports are not used; border crossing points are chosen by the router (D214).
- Per-level cost: ELK is run once per group in isolation plus once per parent level; the candidate memo in `layoutForward` caches identical graphs. A 30-node diagram with 4 groups is 5 to 6 ELK runs per candidate.
- Determinism: `elk.randomSeed` fixed to 1 and node order given by the diagram's order, so the same input gives the same output (needed by the benchmark).

### D214: What our router does for lines that cross group borders
ELK routes only lines whose both ends are inside one hierarchy-including pass. The router (`routing.ts`) therefore draws every other line, and every line is checked after the pass:
1. Ends are the real member boxes (or ports), not the group boxes.
2. A line leaving a group crosses its border once, at a gate: the border point nearest the other end on the side facing it, snapped to the grid pitch. Lines of the same pair of groups that run the same way share a channel (`separateChannels`), so a bundle crosses a border in parallel runs, not in a fan.
3. Obstacles are all nodes except the two ends and their ancestors; group borders are not obstacles. A hull drawn `dashed` or `header` is: a line may cross it but not run along it for more than 12 px (TBR) (extension of `alongBorder`).
4. `edgeRoute` first keeps a stored route that still passes its checks, else `routeOrthogonal`, else `mazeRoute` on a bounding box that is the common container. `spreadEnds`, `uncrossLegs`, `lengthenStubs` and `fanColumns` run over all lines as today.
5. Layouts without orthogonal routing (`stress`, `radial`, `tree` with `elk.edgeRouting` UNDEFINED/POLYLINE) give only node positions; every line in them goes through steps 1 to 4. `layered` groups keep ELK's routes for their inner lines (the existing `LayoutResult` routes) and the router for the rest.
6. `findCrossings` counts over all routes in the diagram, inside and across groups, so `crossingsBefore/After` and the benchmark bar cover them. A line that cannot be routed without crossing a node is reported as `unrouted` and fails the bar.
Tests: lines between two groups of different algorithms; between nested groups; to a member lifted by D212; a stored route kept after a move inside a group.

### D215: Algorithms offered, and why
| Name | ELK id | Use | Why this one |
|---|---|---|---|
| `layered` | `layered`, orthogonal | flows, hierarchies, anything with a direction | Today's strategy; the only one with orthogonal routing and hierarchical edges |
| `tree` | `mrtree` | generalisation and composition forests, one root | Compact, no crossings on a tree by construction |
| `radial` | `radial` | a hub with neighbours, context diagrams | Centres the hub, spreads neighbours evenly; deterministic |
| `stress` | `stress` | general connected graphs with no direction (interface maps) | Distance-based; far fewer crossings than layered on dense non-directed graphs; deterministic with a seed |
| `grid` | `rectpacking` | members with no lines among them (lists, legends) | Today's fallback for edgeless levels; compact |
| `columns` | own (`layout-groups.ts`) | one node, or one column, with many lines to a column of nodes (allocation, satisfaction) | A sweep over columns ordered by barycentre of their neighbours; this is the 257-crossing case of #764 that no ELK algorithm handles well |
Not offered: `force` (nondeterministic across ELK versions, and `stress` does the same job), `disco` (it packs disconnected components; ELK `layered` does this already via `elk.separateConnectedComponents`), `box`, `fixed` (positions are stored in the file already). The set can grow later; the key is a string and unknown values fall back to the diagram's algorithm with a diagnostic.

### D216: Presets and defaults by diagram kind
A preset expands to groups and options at layout time. It is not written into `groups`, so a model change re-expands it correctly; `style.layoutStrategy: "auto"` (the default) selects one by the rules below, an explicit name overrides. When the user saves groups by hand, they win and presets apply only to ungrouped nodes.
| Kind and shape | Preset | Expansion |
|---|---|---|
| Interconnection or general with a hub (a node with degree at least 8, TBR) | `hub` | Hub in the middle; its neighbours split in two `columns` groups (left, right) by barycentre; other nodes `layered` beside; the remainder radial if the hub has more than 16 neighbours (TBR). Closes #760. |
| Context diagram (one system of interest, external parts) | `hub` with `radial` | System node largest (D220); externals on a ring |
| Allocation, satisfaction, any two-sided diagram where at least 80% of lines join a node of set A to a node of set B (TBR) | `bipartite` | Two `columns` groups, A and B, one of them centred; each ordered by barycentre of the other |
| State machine | `states` | `layered` DOWN with feedback edges, DEPTH_FIRST cycle breaking (today's variants); if a state has degree at least 6 (TBR): that state and its neighbours in a `radial` group, the rest `layered` |
| Action flow | `flow` | `layered` DOWN; with `swimlanes` on, lane groups (D222) |
| Generalisation forest, tree-shaped general view | `tree` | `tree` per root; roots in a row |
| Interconnection without a hub | `flow` | `layered` RIGHT per level as today |
| Sequence | none | Not laid out by ELK (unchanged) |
Selection by candidates: `sysml_layout_diagram` without `strategy` builds the candidate list: the preset the rules pick, the diagram's stored strategy, and today's `layered` result, at most 3 (TBR), plus the direction alternative of D216's `flow`. It scores each by crossings, then lines through nodes, then area, then aspect (`layout-score.ts`), and applies the best. A user strategy named in the call is the only candidate.

### D217: Tool surface and answer
`sysml_layout_diagram` gains optional arguments; with none, it runs the defaults (the usual call):
- `strategy`: a preset name, an algorithm name (applies to the whole diagram) or `auto`; stored in `style.layoutStrategy`.
- `groups`: an array in the format of D210 (replace the stored groups), or `{ "add": [...], "remove": [ids] }`.
- `maxNodes`: override of the size limit for the answer (D219).
- existing `direction`, `force`, `full`.
The answer keeps `layout { crossingsBefore, crossingsAfter, kept, note }` and adds `strategy` (what ran), `groups` (the groups in force, with `source: "stored" | "auto"` and `lifted`, `ungrouped`, `ignored`), `candidates: [{ strategy, crossings, area, aspect }]`, `size` (D219) and `unrouted`. It keeps the previous layout when the best candidate has more crossings than the current one, unless `force` (existing rule, #769). A diagram that is not open still refuses and changes nothing (existing rule, #741). `sysml_diagram_view` and `sysml_read_diagram` list `groups` and the stored strategy. `sysml_add_to_diagram` gains `group`.
Editor commands (D217 for completeness of "every feature reachable from the extension"): Group Selected Nodes, Ungroup, Set Group Layout... (algorithm and direction), Set Diagram Strategy..., and Properties shows the group of the selection. Every command is an undoable, unsaved layout edit.

### D218: Diagram list and the build command
A committed `diagrams.toml` at the project root (next to `sysml.toml`; one more file the project owns) replaces the agent session per diagram:
```toml
[defaults]
maxNodes = 20

[[diagram]]
path = "diagrams/structure/L3_Mcp_McpServer.sysmld"
kind = "interconnection"
root = "SysMLEditorComponents::McpServer"
elements = ["SysMLEditorComponents::McpServer::*"]   # qualified names or globs, relative to root
exclude = []
strategy = "auto"                                     # optional
groups = []                                           # optional, D210 format by member element name
```
Commands (same logic in the core, CLI and editor; the CLI works on a project, `-d DIR`):
- `sysml diagrams check` (headless, CI): every listed file exists, `root` and `elements` resolve, the file's nodes equal the resolved set, the saved crossings (`saved_crossings`) are at most the bar, no diagram over the size limit, every diagram has positions. Exit non-zero otherwise.
- `sysml diagrams build [--only GLOB]` and `refresh`: step 1 (headless): create the file when missing, add nodes for new elements, remove nodes of elements no longer resolved, drop their keys from groups; no positions are written. Step 2 (needs the editor): for each diagram changed or without a valid layout, run `sysml_layout_diagram` defaults in the open editor, save the diagram, and report crossings and size. `refresh` leaves a diagram alone when step 1 changed nothing and its saved crossings meet the bar; it keeps the stored positions of existing nodes and lays out only the new ones, falling back to a full layout when the bar fails.
- Where the editor part runs: CLAUDE.md allows layout only in the webview. `sysml diagrams build` without an editor finishes step 1, prints `layout pending: N diagrams` and exits with code 3; with the editor connected (the same bridge the MCP uses) it asks the extension to run step 2 through one tool, `sysml_build_diagrams` (arguments `only`, `refresh`), which opens each diagram in a hidden webview panel, lays it out, saves and closes it. The editor command "Build All Diagrams" runs the same tool.
- What never runs headless: positions, routes, label placement and crossing measurement of a fresh layout. What runs headless: the list, node sets, group bookkeeping, size, saved crossings, existence.
- The list is hand-written and reviewed like code. `sysml diagrams init` writes it from existing `.sysmld` files (kind, root, node elements) as a starting point.

### D219: Size limit tied to drill-down
The maintainer found the v0.12.0 diagrams too large to follow. A limit on nodes per view, default 20 (TBR; the architecture medians are 7 to 20, the maxima 25 to 30), set by `sysml.diagram.maxNodes`, `[defaults] maxNodes` in `diagrams.toml` or the diagram's `style.maxNodes`, in that order. Only nodes drawn count (hidden ones and parameter pins do not; nested nodes do). `sysml_layout_diagram` and `sysml diagrams check` report `size: { nodes, cap, over, groups: [{ id, nodes }], suggestedSplit: [{ owner, nodes }] }`. `suggestedSplit` lists owners (and groups) with at least 5 nodes (TBR) whose contents could be a detail diagram: with drill-down (#877) a node that has such a diagram opens it (Open Inside, Enter) and its members are drawn there; here it is only a report, no diagram is created or split by the tool, and no cap blocks layout. Over the cap is a warning (`diagram-too-large`) and counts in the benchmark as a separate measure, not as a readability failure.

### D220: Node size from edge count (#898)
`sizeOf` takes the largest of content, nested nodes, port rows and stored size. Add an edge need per side: with N line ends on the node, the sides facing the flow carry about `ceil(N / 2)` each (estimate before placement; a second pass after placement uses the actual sides, once), and the node's length along that side is at least `ends * 16 px + 2 * 8 px` (pitch 16 as in #898, margin TBR). A node with few edges keeps its size; a size the user set by hand is never made smaller (stored `w`, `h` of a non-auto node win); a hub grows in both directions up to a 2.5 times factor over its content size (TBR). In `layout-size.ts` (new), called from `sizeOf`. Test: a hub with 28 edges has at least 16 px between line ends on every side.

### D221: Benchmark
Files under `test/benchmark/layout/` (written with this change): `README.md` (how to run), `diagrams.json` (30 diagrams), `edits.json` (the fixed model edits), `readability-bar.md`, `prompt-build.md` and `prompt-refresh.md` (the exact prompts), `record.schema.json` (what to record). It must run unchanged on the v0.13.0 build and on v0.14.0.
- Subset: 30 of the 178 diagrams, chosen by kind and by node count (smallest, median, largest of each kind), fixed by path: structure 7, allocation 5, satisfaction 4, action flow 4, requirements 3, sequence 2, states 2, interfaces 2, context 1. The architecture project is pinned to the git commit recorded in `diagrams.json` (`modelCommit`), so the benchmark does not drift when the architecture changes.
- Tasks: (1) full build from the list, with the starting files deleted of positions; (2) refresh after the six model edits of `edits.json`.
- Bar: `readability-bar.md`: no more than 10 crossings; no line or label outside the frame; no line through a node it does not end on; no node overlap; every node and line resolved; a state machine over 10 only with a written reason; size reported, not a failure.
- On v0.13.0, only the existing tools exist: the measuring agent uses `sysml_create_diagram`, `sysml_add_to_diagram`, `sysml_layout_diagram` (direction), `sysml_diagram_view`, `sysml_read_diagram`. On v0.14.0 the prompt is the same text; the agent also has the new arguments and `sysml diagrams`, and is told nothing about them beyond the tool descriptions (the skill is updated by group 8). The v0.14.0 run uses `diagrams.toml` built from `diagrams.json` (`sysml diagrams init --from test/benchmark/layout/diagrams.json`).
- Record, per run: tool calls (count of tool-use blocks in the transcript), input plus output tokens (the API usage sums), wall time, diagrams passing the bar, diagrams over the size cap, retries (a layout call on a diagram already passing). Three runs, median reported (nondeterminism of the agent). The target is each of tool calls and tokens at most 20% of the v0.13.0 baseline with the bar met on at least 29 of 30.
- Model: Sonnet at high effort (as in the issue and the memory rule for acceptance builders); the same model for baseline and result.

## Open questions (recommended default)
1. Where `diagrams.toml` lives: project root (default) or inside `sysml.toml` as `[[diagram]]`. Default: separate file, because it is long and generated.
2. Cap value: 20 nodes (default), or 15.
3. Whether `hub` degree thresholds (8, 6) are right: tune on the benchmark; defaults stand until then.
4. Whether to store auto-chosen strategy after a successful layout. Default: no, so the choice re-runs when the model changes; the user can pin by naming a strategy.
5. Whether `sysml diagrams build` may start VS Code when none is connected. Default: no; exit code 3 and a message.

## Risks / Trade-offs
- ELK `INCLUDE_CHILDREN` limits mixed-algorithm groups to separate passes; lines across mixed groups are routed by us, so crossing quality there depends on the router (D214).
- Candidate trying raises layout time (up to 3 candidates, each several ELK runs); bounded by the existing memo and a time budget of 5 s per diagram (TBR).
- Auto presets may pick badly on an unusual diagram; the answer lists candidates so an agent can name a strategy in one more call.

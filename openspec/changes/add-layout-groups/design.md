# Design

## Context

Decision numbers continue the shared sequence: D210 to D221 here, D222 to D229 in `add-action-swimlanes`.

### Where the effort goes

The goal is 80% less agent effort on diagram layout (#775). Two measurements on the 30 benchmark diagrams (D221), made while reviewing this change with the v0.13.0 code run outside VS Code, decide the priorities:

| Measurement | Result |
|---|---|
| v0.13.0 auto layout from scratch, one call per diagram, listed lines only | 28 of 30 meet the bar |
| The two that miss it | `DiagramDocumentLifecycle` (11 crossings), `SysMLEditorSystemContext` (a label outside the drawing) |
| Layout time | 2 to 600 ms per diagram |

So since the candidate search of v0.13.0 (#760, #773) one layout call is mostly good enough. What is left is the work around the call. For each diagram an agent creates the file, adds the elements that create does not take (steps of an action flow), removes lines it does not want, opens the diagram, lays it out, saves, and reads it back to check it. That is at least five calls, 30 times, and a read returns the whole diagram. Better algorithms alone cannot reach the goal. The parts that do are, in this order:

1. One command that builds every listed diagram and saves it (D218).
2. One short answer per diagram that says whether it meets the bar and what is wrong, so nothing has to be read back (D217).
3. A layout call that needs no options and no open diagram (D216, D217).
4. Groups and more algorithms (D210 to D215), for the diagrams that are still wrong or too large, and for people.

### What the code does today

- `src/webview/diagram/layout.ts` lays a diagram out bottom-up, one level at a time. Each level is its own flat ELK graph (`ElkGraph.children` has no children). A container is laid out first and is then one sized node in its parent's graph. There are no ELK compound nodes.
- A level with lines uses `layered` with orthogonal routes; a level without lines uses `rectpacking`. A line between nested nodes is lifted onto their containers for ELK, and its ELK route is dropped (#286).
- A dense level (6 lines or more on 5 nodes or more, and a state machine or a node with 6 lines) tries other ELK settings and keeps the best by `routedCrossings` (`layout-score.ts`). A hub order is among them.
- `routing.ts` draws every line that has no valid stored or ELK route. In 6 of the 24 benchmark diagrams that have lines, ELK routes none of them.
- `autoLayout` in `main.ts` sends the host only the ELK routes. `layoutVerdict` and `savedCrossings` count only saved routes, so they do not see a line that the router drew. Example: `AllocationTsRequirements` has 8 crossings when drawn and 0 in `sysml diagram check`.
- `sysml_layout_diagram` on a closed diagram clears the saved positions and lays nothing out.
- `.sysmld`: the Rust structs (`crates/sysml-core/src/diagram/mod.rs`) and the TypeScript format (`src/shared/diagram-format.ts`) both keep unknown keys. The TypeScript writer puts unknown top-level keys after the known ones, with sorted keys.
- `sysml.diagram.maxElements` (default 20) already warns about a diagram with too many elements.
- The DoDAF export opens a short-lived render-only panel for a diagram file (`renderOnly` in `diagram-editor.ts`); it writes no files today.
- The CLI reaches a running editor through the language server's reverse request `sysml/uiTool` (`crates/sysml-ls/src/hub.rs`).

## Decisions

### D210: Groups are view data in the `.sysmld` file
A new optional top-level key `groups`:
```json
"groups": [
  { "id": "g1", "title": "Core", "members": ["n3", "n4", "g2"], "layout": { "algorithm": "layered", "direction": "right" }, "hull": "none" },
  { "id": "g2", "members": ["n5", "n6", "n7"], "layout": { "algorithm": "columns" } }
]
```
- `members` lists node keys (version 2 `key`, version 1 `id`) and group ids. A group id as a member is nesting. A node or group is a member of at most one group.
- `layout.algorithm` is one of D215; `direction` takes the values of `style.layoutDirection`. Absent: the parent group's, else the diagram's.
- `layout.order` is `given` (members stand in the listed order) or `auto` (the layout orders them so that fewer lines cross). #775 asks for both. Absent: the parent group's, else `given` for `row`, `column` and `grid` and `auto` for the others.
- `hull`: `none` (default, nothing drawn) or `dashed` (a dashed border with the title).
- `style.layoutStrategy` names a strategy of D216 when an agent or user chose one. Absent: automatic.
- The format version stays. An older editor draws the diagram without groups and keeps the key; a test in each language pins this.
- Groups are layout: an undoable edit, in memory until the diagram is saved, never written by a model edit.

### D211: Rename, delete, new elements
Members are node keys, so a rename changes nothing in `groups`. A node whose element was deleted stays a member until the node leaves the diagram; removing the node removes its key, and a group left empty is removed. A node added to the diagram joins the group named in the `group` argument of `sysml_add_to_diagram`; else the group that holds all its line partners, if there is one; else no group.

### D212: Members at different nesting levels
A group is a region inside one container.
1. The container is the lowest common container of the members (the canvas if they have none).
2. A deeper member is replaced for layout by its ancestor that lies directly in that container. The answer reports it in `lifted`.
3. A node listed together with its ancestor is ignored (`group-redundant-member`).
4. A group that shares a member with an earlier group (`group-overlap`) or contains itself (`group-cycle`) is ignored. All three are warnings of `sysml diagram check`.
5. A group that holds all children of a container sets the layout of that container.

### D213: A group is one more level of the existing recursion
- For layout, a group is inserted in the node tree as a container without header or border: its members become its children, and it becomes a child of the container of D212. The bottom-up pass then lays the group out as its own flat ELK graph and gives the parent level one node of the resulting size. Padding is 0, or 12 px with a dashed hull. Boxes are converted back to the real parent at the end, so the saved file does not change shape.
- Lines are lifted onto group nodes by the code that lifts them onto containers.
- `elk.hierarchyHandling: INCLUDE_CHILDREN` is not used. It works only when every level uses `layered`, and the current code has no nested graph to give it. The cost is that a group does not see the lines that enter it, which the existing hidden order edges (#298) reduce.
- `elk.randomSeed` is 1 and nodes are given in diagram order, so the same input gives the same layout.

### D214: Lines across group borders, and counting what is drawn
- In a diagram with groups the layout routes all lines together (`channel-router.ts`, called by `layout-lines.ts`), after all nodes have a place. The renderer draws these routes as they are, and also the saved lines of a diagram with groups. Routing them one by one, and then moving them with the passes of `buildSvg`, left crossings and lines outside the frame.
- Lines stay out of nodes and inside the container that holds both ends. On the canvas they run at most 16 px outside the nodes, and that costs extra. A crossing costs 600 px of detour (TBR). A group without a hull is no obstacle; the border of a container or a dashed hull may be crossed but not followed.
- Lines between the same two nodes, in either direction, are one bundle and run side by side, 16 px apart. Every line is taken out and routed again among the others, and crossing lines are tried in another order, while the sum of the costs falls. The work is limited by a number of steps, not by time.
- A label gets a place where its own line is at least 6 px (TBR) nearer than any other line; the other lines keep off it.
- A group's level does not see the lines that cross its border, so it leaves them no room. When a line still crosses another or runs outside, or a label is unclear, the layout also tries groups without inner lines as columns side by side (only groups that name no algorithm), and 24 and 48 px (TBR) more space round every node and inside the frame. The result with the fewest such problems is kept. Above 150 nodes plus lines only the first is made.
- Not routed this way: a line with a saved or hand-made route, a message, a self-transition, a line between a node and what stands in it, a flow drawn on its succession, and specializations that share a trunk.
- The layout answer, the choice between candidates and the rule that keeps the previous layout all use the routes as drawn: the webview runs `buildSvg` on each candidate and counts with `drawnCrossings`. `routedCrossings` stays only for the search inside a level.
- The layout edit saves the drawn route of every line, stored lines in `edges` and derived lines in `derivedEdges`. A saved file can then be checked without the editor, and it opens as it was graded.

### D215: Algorithms

| Name | How | For |
|---|---|---|
| `layered` | ELK `layered`, as today with its search | flows, hierarchies, most diagrams |
| `row`, `column` | own code: all members in one row (left to right) or one column | a sequence in the given order |
| `columns` | own code | many lines between a few sets: allocation, satisfaction, hubs |
| `tree` | ELK `mrtree` | specialization and composition trees |
| `radial` | ELK `radial` | one node with neighbours all round |
| `stress` | ELK `stress`, then `sporeOverlap` | connected graphs without a direction |
| `grid` | ELK `rectpacking`, as today | nodes without lines |

Trials with the bundled `elkjs` set these conditions:
- `radial` lays out only a tree whose edges leave the centre. With 12 edges into the centre it put 13 boxes on 3 places, and on a cycle it throws. We give it the breadth-first tree from the node with the most lines, all edges outward; the other lines are only routed.
- `stress` ignores box sizes: 26 overlaps among 13 boxes. We give it an edge length of the mean box width plus 70 px and run `sporeOverlap` after it, which left no overlap in the trials.
- An algorithm that fails or leaves overlaps falls back to `layered`, and the answer says so.

`columns`: each set is one column, or one row when the direction is down. The order inside a column starts as the diagram order. Four sweeps, alternating left to right and right to left, sort each column by the mean position of the line partners in the column before it; ties keep their order. Columns are centred on each other. The gap between columns is 70 px plus the widest label of the lines crossing it.

Order `auto` (D210): a group is laid out before the groups round it, so it cannot see where its members' partners stand. When all groups have a place, each group with the order `auto` in turn is sorted by the mean position of the partners outside it and the diagram is laid out again, at most 8 times (TBR). The run with the fewest crossings is kept, then the one with the shortest lines; the first run is among them. Above 150 nodes plus lines (TBR) the crossings are counted between node centres only. Which side of a node a line leaves from, and its channel, is left to the router (D214).

The root of a `tree` is the unit that no line enters and that reaches the most units.

A group's own direction, and a `row` or `column`, hold also in a diagram that runs left or up. A level with its own direction is not turned or wrapped into a grid.

`force`, `disco`, `box` and `random` are not offered: `stress` and `layered` do the same with fewer overlaps or more control.

### D216: The automatic layout
`sysml_layout_diagram` without `strategy`, the toolbar button and the build command all do this, and store nothing about the choice, so it is made again when the model changes. A named strategy is stored in `style.layoutStrategy` and is then the only candidate; it is refused on a diagram with groups, which would win over it, and new groups clear it.

1. Candidate A is today's layout with its search.
2. Each level (the canvas or one container) is tested against the rules below, in this order; the first match gives the strategy for that level. Candidate B lays the diagram out with these strategies. Without a match there is no B.
3. When nothing meets the bar yet, a state machine or action flow is also tried with its lines routed together (D214), and then every candidate in the other direction (right for down; never up or left, which only mirror). A stored direction is changed only by an agent's layout that did not ask for a direction; the toolbar button and a build whose list entry gives a direction keep it. The direction of the layout that is kept is stored in `style.layoutDirection` in the same edit, so the toolbar and the next layout start from what is drawn; the answer says so.
4. Each candidate is drawn as the saved file will be, and measured (D214). The best has the fewest bar problems other than crossings, then the fewest crossings, then the smallest area. When both meet the bar and their crossings differ by 3 or less (TBR), a later candidate wins only with less than 65% (TBR) of the area, so a good diagram keeps the look people know.
5. The search ends with a candidate that meets the bar with at most 2 crossings (TBR), or with an arrangement that meets it and beats A. The number of candidates is limited by the nodes plus lines (10 up to 60, 4 up to 100, 2 up to 150, else 1; TBR), never by time: the same diagram gets the same layout on every machine.

| Rule | Strategy | Layout of the level |
|---|---|---|
| Sequence view | none | computed from message order, as today |
| Action flow with swimlanes on | `lanes` | `add-action-swimlanes` D224 |
| State machine or action flow | none | candidate A only |
| All lines are specializations or compositions, and each node has at most one parent | `tree` | `tree` |
| Nodes with lines split in two sets, with at least 80% (TBR) of the lines between the sets | `two-sided` | `columns` with the two sets; a set of more than 12 nodes (TBR) facing one of at most half its size is split into two columns, one on each side of the small set |
| A node with at least 6 lines (the threshold in today's code) to at least 5 nodes, and at least 40% (TBR) of the lines of the level | `hub` | `columns`: partners, hub, partners. Partners with lines only into the hub go left, only out of it right, the rest to the shorter side; then nodes move from the end of the longer column until the heights differ by less than one node. Nodes with no line to the hub form an outer column beside their partners |
| Otherwise | none | candidate A only |

The two sets are found by breadth-first two-colouring from the first node; a line that joins two nodes of one colour counts against the 80%. For allocations and satisfactions the line direction already gives the sets (all sources, all targets). Nodes without lines go in a `grid` below. A context diagram needs no rule of its own: it is a `hub`.

### D217: Tools and answers
`sysml_layout_diagram` needs only `path`. Optional: `strategy` (a strategy of D216, an algorithm of D215 or `auto`, which clears a stored one), `groups` (replaces the stored groups, format of D210; `[]` clears them), `replacePlaced` (below), and the existing `direction`, `force`, `full`.

- **Closed diagram, editor running**: the diagram is laid out in a render-only panel and the file is written with positions and routes (`applied: "file"`). Today this call only clears the positions, which costs the agent an open, a second layout, a save and a read. Without an editor the call is refused, as today.
- **Open diagram**: as today, an undoable edit that stays in memory until the user saves.
- **Positions placed by hand**: a node that the user moves, resizes, aligns or arranges in the editor gets `placed: true` in the diagram file, next to `pinned`. The tool and the build keep the box of such a node, as they keep a pinned one, and lay out the rest around it. `replacePlaced: true` lays these nodes out too and removes the mark; a pinned node stays even then. The answer gives the number kept in `placedKept`. The toolbar button "Auto-layout" replaces placed nodes, as today, because there the user asks for it. Files from before v0.14.0 have no mark, so their positions count as automatic, unless pinned.
- **Answer**: `layout` keeps `crossingsBefore`, `crossingsAfter`, `kept`, `note` and gains `meetsBar`, `problems` (`[{ code, items, message }]`, at most 10), `strategy`, `size` (D219), and `candidates` (`[{ strategy, crossings, problems, width, height }]`). `groups` with `lifted` and `ignored` appear only when the diagram has groups. The node and edge lists stay out unless `full` is true.
- `problems` uses the rules of the bar: `crossings` (more than 10, or `max-crossings` of the list), `line-through-node`, `node-overlap`, `label-over-node`, `outside`, `unresolved`. One function in the webview computes them, `src/webview/diagram/bar.ts`. `sysml_read_diagram` and `sysml_diagram_check` report the same codes; for a closed file the Rust core computes them from the saved boxes and routes, without the two label rules.
- The previous layout is kept when it is better by the order of D216 step 4, unless `force`.

Editor commands: Group for Layout (Ctrl/Cmd+G), Add to Group, Remove from Group, Ungroup (Ctrl/Cmd+Shift+G), Rename Group, Set Group Layout, Set Layout Strategy. Group for Layout asks nothing: it makes a row in the order selected, and Properties, which shows the group of the selected nodes, changes its title, arrangement, order, direction and outline. Set Layout Strategy (command, View menu, Properties with nothing selected) offers automatic, `layered`, `tree`, `two-sided` and `hub` (D216) and lays the whole diagram out at once, nodes placed by hand too, as the toolbar does; it is refused with the reason while groups, swimlanes or pinned nodes are in the way. A group made or changed clears a stored strategy.

A group change in the editor lays out only the groups that changed, each where it stands (a new one at its first member). Every other node keeps its place, also one the layout placed; one that is in the way of a group moves by the shortest way, a pinned one never. A title or a dissolved group moves nothing. A drawn outline has 12 px round its members and the outlines in it, and a line of 16 px (TBR) for its title, at every nesting level; the layout keeps this room only for outlines that are always drawn.

### D218: Diagram list and build command
`diagrams.toml` at the project root, next to `sysml.toml`. It is its own file because it is long.
```toml
[defaults]
max-elements = 20
max-crossings = 10

[[diagram]]
path = "diagrams/allocation/AllocationCoreTools.sysmld"
kind = "general"
root = "PhysicalModel"
elements = ["StructureCore::*ToolHandlers", "PhysicalModel::crates__sysml_core__tools__*"]
exclude = []                  # optional, same patterns
lines = ["allocation"]        # optional, line kinds or single lines "KIND SOURCE -> TARGET"; default: every line the view draws
exclude-lines = []            # optional, lines to leave out, written as in `lines`
direction = "down"            # optional
strategy = "hub"              # optional
```
- `elements` holds qualified names or patterns; `*` matches within one name segment. Default: what the view of `root` draws by itself (its direct members, or the steps, states or participants it owns). The start and end nodes of a behaviour have no name of their own: they come with their owner, and `elements` and `exclude` can name them as `start of OWNER` and `done of OWNER`.
- In a new `general` or `requirements` diagram with `elements`, the root is drawn only when `elements` names it. In the other kinds it is the frame. An existing file with or without its root is accepted as it is, unless `elements` names the root.
- `lines` takes the line kinds of the view model (`allocation`, `interface`, `satisfy`, `dependency` and so on). Without it, a diagram of allocated code modules also gets every import between the modules: 83 more lines in `AllocationCoreTools`. Those imports are lines stored in the file, so leaving them out of the file is enough to keep them away. Lines that the view derives from the model (allocations, compositions, specializations, typings and the like) are not stored and cannot be left out; a line that is drawn although `lines` or `exclude-lines` leaves it out is reported as the warning `derived-line`. A single line in `lines` that the diagram cannot draw is the problem `missing-line`.
- The rename, move and delete tools update exact names in the list as they update the names in diagram files. A name that does not resolve is an error with the closest names.

Commands:
- `sysml diagrams build [PATTERN...] [--force] [--remove-surplus] [--replace-placed] [--all]`: brings the listed diagrams up to date and saves them. For each diagram: (1) create the file, or add the missing nodes and lines and remove those that are gone from the model and the lines of a kind that `lines` leaves out; (2) when nothing changed and the saved diagram meets the bar, leave the file byte for byte as it is; (3) else place the new nodes and keep the others; (4) when that misses the bar, or nothing had a position, run the automatic layout (D216). Pinned nodes and nodes placed by hand keep their place (D217); `--replace-placed` lays the latter out too. `--force` runs step 4 for every diagram. There is no separate refresh command: a build after a model edit is the refresh.
- A build does not silently undo what a user drew. Other nodes and lines that the entry does not list are kept and named (`kept-node`, `kept-line`); `--remove-surplus` removes them. Everything a build removes is named (`removed-node`, `removed-line`). A node inside a removed one stays where it is drawn. The frame, banner, style and sizes are not touched, except the layout direction when the entry gives one. A file whose kind or root is not that of its entry is reported (`other-diagram`) and left alone.
- With a syntax error anywhere in the model, `build`, `check` and `init` stop with the file, line and message of the first error of each file: elements of a half-read file would look deleted.
- `sysml diagrams check`: no editor needed. Fails when a listed file is missing, its nodes or lines differ from the list (missing or surplus), a node has no saved position, or the saved diagram has a bar problem. More elements than `max-elements` is a warning.
- `sysml diagrams init [FOLDER]`: writes the list from existing diagram files, and names the files it left out. `lines` or `exclude-lines` is written only for a file that shows fewer lines than its elements have. `sysml diagrams init --from FILE` takes the entries from a JSON list instead (an array, or an object with it as `diagrams`, with the same keys); entries of an existing list with other paths stay.

The answer of `check`, and of `build --all`, is one line per diagram; `build` prints only those that are not ok or from which something was kept or removed, and the sum of the others. A line is `ok` or `FAIL`, path, nodes, crossings, what was done (`created`, `updated`, `laid out`, `unchanged`, `skipped`, `failed`), and the problems. The JSON form has the same fields. The exit code is 0 only when every diagram meets the bar.

Where it runs: the list, the node sets, `check` and `init` are Rust in `sysml-core`. Steps 3 and 4 need the webview. The CLI sends the request to the running editor of the project through the reverse request `sysml/uiTool`; the extension takes the diagrams one after the other, each written and then laid out in a render-only panel, so a build that is cancelled leaves the rest untouched and the next build goes on there. Two builds run one after the other. A diagram that is open in an editor is changed there and saved, unless it has unsaved changes: then it is skipped and reported. The tool `sysml_build_diagrams` (`paths`, `force`, `replacePlaced`, `removeSurplus`) and the command "SysML: Build Diagrams" do the same.

`sysml diagrams build` never starts VS Code. With no editor running for the project it does steps 1 and 2, writes no positions, prints `N diagrams need layout: open the project in VS Code and run this again`, and exits with code 3.

### D219: Size limit
The limit is the existing setting `sysml.diagram.maxElements`, default 20 (TBR), counted as the existing lint counts it; `max-elements` in the list overrides it for listed diagrams. There is no second setting. `size` in the layout answer is `{ elements, max, over, split }`. `split` lists up to 5 containers or groups with at least 5 elements (TBR) that could become a detail diagram (`add-diagram-drill-down`, #877). Nothing is split automatically and the layout is always applied.

### D220: Node size from line count (#898)
A side with more line ends than fit at 16 px (`(ends - 1) * 16` is more than the content needs) gets a length of `ends * 16 + 16` px; a node with few lines keeps its size. Only lines that end on the node itself count, not those of its ports or of nodes inside it. Before placement the sides are not known: half the lines (rounded up) are counted on each of the two sides facing the flow. After placement the real sides are counted and the level is laid out once more if a side is too short; a side that is full passes the other ends to the second side facing the partner. A node that already has a place keeps its size, and a size the user set is never made smaller. The computed length is capped at 2.5 times the larger side of the content (TBR): with the shorter side as the measure, a hub with 28 lines got only 8 px between its ends. Above the cap the ends are closer together. The code is in `layout-size.ts`.

In a diagram without groups, the lines of a node that grew are also routed together (D214), so its ends stand in the order of the partners and opposite flows are neighbours. The result is used only when it has fewer crossings, unclear labels and lines outside than the usual routes. Where the partners stand does not change: putting them on two or four sides of the hub is the strategy `hub` (D216).

### D221: Benchmark
`test/benchmark/layout/` holds 30 of the 178 architecture diagrams at a fixed commit, eight model edits as one patch, the bar, two prompts, a grading script and a recording script. `README.md` there is the procedure. It uses only what v0.13.0 has.
- The grader draws the saved file with the code of the build under test and counts with the crossing detector of `modelCommit`, so a change to our own counting cannot improve the score.
- The agent gets the same prompt, model and effort on both builds. It is told nothing about new tools beyond what the build itself ships.
- Tokens are new input (uncached and cache writes) plus output; cache reads are recorded separately.
- Target: tool calls and tokens at most 20% of the baseline in each task, with at least 29 of 30 diagrams meeting the bar.

## Decided by the lead
- `diagrams.toml` is its own file at the project root (D218).
- The size limit is 20 (TBR) (D219).
- The automatically chosen strategy is not stored (D216).
- `sysml diagrams build` never starts VS Code and exits with a message (D218).
- `sysml_layout_diagram` lays out and saves a closed diagram. An open one stays unsaved until the user saves, and positions placed by hand are kept unless the caller asks to replace them (D217).

Values marked TBR are tuned on the benchmark diagrams with the grading script, which needs no agent and no VS Code.

## Risks / Trade-offs
- The refresh task is the harder target. Few diagrams change, so the baseline is small, while reading the list, the bar and the tool descriptions costs the same on both builds.
- Saving every drawn route makes diagram files longer and their diffs larger. In return a saved diagram can be checked in CI and looks the same after reopening.
- A layout per group does not see the lines that enter the group, so crossings at group borders depend on the router.
- Nodes placed by hand stay where they are, so a diagram with many of them can miss the bar. The answer then gives `placedKept`, and the caller can ask to replace them.
- Up to three candidates make a layout slower. Today's slowest benchmark diagram takes 0.6 s; the limit is 5 s per diagram (TBR), after which the best result so far is used.

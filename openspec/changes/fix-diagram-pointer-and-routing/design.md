# Design

## Context

Diagrams are laid out, routed and drawn only in the webview (`src/webview/diagram/`); the host receives layout changes over postMessage and keeps them in memory until the user saves. Anchors for line ends are computed per shape in the router (`routing.ts`, `connect.ts`). Selection and gestures start in `renderer.ts` (`beginHandle`, `beginLineGesture`, pointerdown at about line 799) and `interaction.ts`. UI tests and the agent `sysml_ui_diagram` driver dispatch synthetic events straight to the SVG. `src/diagram/lint.ts` runs in the host from stored positions; `DiagramMetrics` (`src/diagram/protocol.ts`) is computed in the webview but never published. Decision numbers continue after D137.

## Goals / Non-Goals

**Goals:**
- Real mouse input works for double-click, multi-select, handles, drag, and a regression fails CI.
- One snap-point mechanism for all line ends; one crossing detector for hops and lint.

**Non-Goals:**
- Host-side routing or a second renderer.
- Storing hops, or saving layout on a model edit.
- New diagram kinds or model-editing features.

## Decisions

### D138: Real pointer tests (#461, #466, #468, #469)
UI tests send real input from the integration host through Chrome DevTools Protocol `Input.dispatchMouseEvent` (or Electron `webContents.sendInputEvent`), so the browser itself builds the pointerdown, pointerup, click and dblclick sequence. A helper in `test/integration/pointer.ts` offers `click`, `doubleClick`, `modClick` (Ctrl, Shift), `hoverThenMove` (small steps) and `drag` in webview coordinates, translating from the SVG's screen rect. It is used for double-click, Ctrl/Shift+click, hover then move to a handle then drag, and node, line and handle drags. The synthetic `dblclick` and select driver gestures stay for agents but are no longer the only test. The `dblclick` driver gesture (`renderer.ts` near line 1733) sends pointerdown, pointerup and click twice, so it no longer skips the sequence. Cases run with Lasso mode on and off and on a freshly opened diagram. If the host cannot reach the webview target, the helper fails loudly instead of falling back to synthetic events.

### D139: Double-click from pointer timing (#468)
`renderer.ts` detects a double-click itself: two pointerdowns on the same node id within 500 ms and 4 px. It then runs the same action the DOM `dblclick` ran (name area opens the rename editor, description area the description editor, as before) and the DOM `dblclick` handler is removed, so one gesture cannot fire twice. The first click still selects; because selection re-renders the node's SVG, timing is kept in renderer state keyed by node id, not by element. A drag beyond 4 px cancels the pending double-click. Lasso mode does not change the result on a node.

### D140: Ctrl and Shift click toggle nodes and lines (#466)
The root cause is found first, with a failing real-pointer test on a freshly opened diagram (focus consumed by the first gesture, state set up only by the lasso, or `setPointerCapture` retargeting). The fix makes Ctrl, Cmd or Shift pointerdown on a node or a line toggle it in the selection before any drag, handle or line gesture starts; with a modifier held, `beginHandle` and `beginLineGesture` do not claim the event, and the line is hit-tested in the same path as nodes. A plain drag of a selected line or node still works; a modifier click that does not move toggles. Mixed node and line selections are allowed.

### D141: Quick-connect handles stay while the pointer travels (#469)
`hoverHandles` keeps the handles while the pointer is inside the node box grown by the handle offset plus size (a hover margin), or inside a handle square (`sideAt`). The squares also overlap the node edge by 1 px so no gap exists. A short grace delay (200 ms) before hiding covers diagonal moves. The test moves the real pointer from the node centre to each of the four squares in 2 px steps and then drags to start a transition or succession.

### D142: Outside click confirms a transition (#461)
Confirming a dragged transition route listens on the whole canvas, not on the enclosing frame node: any pointerdown on empty canvas, inside or outside the part def frame, ends the edit with the new route kept. Escape still cancels. One undo step is recorded, and the diagram stays unsaved. Test: real click outside the frame after a route drag.

### D143: Context menu stays on screen (#464)
`menu.ts` measures the menu after it is built and shifts it so it fits the view: it opens upward when the space below is too small, and shifts left at the right edge, never above the top or left of the view. If the menu is taller than the view it scrolls inside a max height. This applies to node, line, canvas and palette menus.

### D144: Ctrl+drag pins (#463)
Dragging a node while holding Ctrl (Cmd on macOS) drops it and sets `style.pinned` (#381), so auto layout leaves it. A plain drag keeps its current behaviour (it moves the node and does not pin it). Pinned nodes show the existing pin badge, and Unpin clears the flag and restores normal layout. Pin is in-memory style until the user saves, and one undo step covers move and pin.

### D145: Connection snap points (#465, #470, #471)
Each shape defines connection snap points, as in Cameo, in `src/webview/diagram/snap.ts` (`snapPointsOf(shape, box): SnapPoint[]`, each with `side` and `index`). Decide and merge diamonds: the four vertices. Rectangles (actions, states, parts): the middle of each side plus evenly spaced points along longer sides. Ellipses (use cases) and start and done circles: the four quadrant points on the outline. Fork and join bars: evenly spaced points along the long sides. This replaces the per-shape anchor maths in the router. Auto routing picks one snap point per line end: it prefers the point facing the other end, keeps alternatives on distinct points (opposite vertices for a diamond), and spreads lines over free points on a side. A line end is stored as a side and an index in the layout; that field is diagram layout, written to the `.sysmld` file only when the user saves the diagram. Existing files without it route automatically. With three or more branches at a decide node (or inputs at a merge) each end takes its own vertex while one is free, and only a fifth end shares one. A stored route that ends off a snap point is kept: its end moves to the snap point and the last segment follows.

### D146: Decide and merge branches, drag and re-snap (#470, #471)
For a decide node with two outgoing branches the router uses opposite vertices (top and bottom, or left and right), picking the pair that faces the targets best, with the incoming succession on a remaining vertex. A merge does the same for incoming alternatives. With three or more branches, distinct vertices are used before any is shared. Each guard label sits next to its own branch near its vertex, and each line ends exactly on a vertex. Dragging any node, control nodes included, goes through the same reroute path: each attached line keeps its snap point or re-picks the best one, then reroutes. Dragging a line end snaps it to the nearest snap point and shows the points while dragging; a modifier (Alt) allows a free point on the outline.

### D147: Hops are drawn at render time (#472)
A crossing detector in `src/webview/diagram/crossings.ts` finds, from the routed paths, the points where two segments cross at an angle. Overlapping stretches and meetings at a node or an end point are not crossings. The line higher in z-order draws a semicircular hop of about 6 px at zoom 1, scaled with zoom, kept clear of line ends and labels; ties go to the later line in draw order, or to the horizontal line. Hops are only a drawing effect on the path (`svg.ts`): nothing is stored in the `.sysmld` file or the model, and exports and screenshots show them because there is one renderer. A View-menu option "Line hops" (default on) turns them off for dense diagrams; it is view state, not saved with the model.

### D148: Crossing lint from webview metrics (#474)
The webview counts crossings with the D147 detector after each layout, adds `edgeCrossings` and the crossing pairs to `DiagramMetrics`, and posts them to the host. `src/diagnostics/diagram-publisher.ts` publishes one warning per diagram with the existing ones, for example `3 line crossings: callFlow x incidentReportFlow, ...; rearrange nodes or run auto layout.` The code is `edge-crossings`. Severity is set by `sysml.diagram.lint.crossings` (`off`, `info`, `warning`, default `warning`) and the minimum count by `sysml.diagram.lint.crossingsMin` (default 1). Nothing is routed in the host: for a diagram that is not open, the last count is kept and the message says it was measured when last open. Selecting the diagnostic highlights the crossings (the existing highlight overlay). `sysml_validate` and `sysml_read_diagram` return the crossings. `lint.ts` stays `vscode`-free and takes the metrics as input.

### D149: Composition lines start at their row (#473)
For definition trees in `layout.ts`, each compartment row gets an ELK port on the owner's right side in row order (`portConstraints: FIXED_ORDER`), and the composition line starts at its row, where the diamond already sits. Target model order is the index of the first row pointing to the block; blocks no row reaches keep declaration order. If keeping `forceNodeModelOrder` still produces crossings, it is dropped for row-reached blocks so ELK minimises against the fixed ports. The compartment and the `.sysml` text are unchanged. Remaining crossings (a block referenced from two owners, nested targets, manual layouts) get hops and the lint warning. The row ports are an input to the router, so this shares the snap-point code with D145 only where the start point is chosen.

## Risks / Trade-offs

- [CDP input needs the webview target and focus] -> the helper fails loudly; run on the existing single-instance integration host (no parallel runs).
- [Pointer timing tests are flaky] -> use the browser's own click count and fixed small steps; no sleeps over 50 ms between events except for the 500 ms double-click bound tests.
- [Snap points change many existing route snapshots] -> update snapshots once in task B1; later tasks keep them stable.
- [Hops disagree with the lint count] -> one detector, tested once, used by both.
- [Row ports could slow ELK on big owners] -> only for owners with at most 50 rows; larger keep the old order.

## Settled decisions

- Real-pointer tests do not replace the agent gestures (D138).
- A plain drag does not pin (D144).
- Per-shape snap points as in Cameo, from the #471 comment (D145).
- Hops are drawn only, never stored (D147).
- Crossings lint comes from webview metrics, not host routing (D148).
- Targets are moved to match the compartment, not the reverse (D149).

## Open Questions

None.

# Tasks

Three independent workstreams, built in parallel. A is the pointer work, B is routing, C is crossings and layout. C depends on B only where it shares the router (C1 and C3 read line ends and start points; C2 needs C1). Each task is one PR; run integration suites one at a time.

## A. Pointer

- [ ] A1 Real-pointer test helper (D138): `test/integration/pointer.ts` with click, doubleClick, modClick, hoverThenMove and drag over CDP `Input.dispatchMouseEvent`; verified by a smoke test in `test/integration/pointer-smoke.ts` that clicks a node and sees the selection.
- [ ] A2 Double-click from pointer timing (#468, D139): `src/webview/diagram/renderer.ts` (pointerdown state, remove `dblclick` handler, driver gesture near line 1733) and `interaction.ts`; verified by a unit test of the timing rule in `src/webview/diagram/double-click.test.ts` and a real-pointer test in `test/integration/diagram-interaction.ts` (Lasso on and off, name and description).
- [ ] A3 Ctrl/Shift multi-select on nodes and lines (#466, D140): `renderer.ts` (`beginHandle`, `beginLineGesture`) and `interaction.ts` near line 411; first a failing real-pointer test on a fresh diagram, then the fix; verified in `test/integration/diagram-interaction.ts` for Ctrl and Shift on nodes and on a transition.
- [ ] A4 Quick-connect handles hover margin (#469, D141): `renderer.ts` `hoverHandles` and `connect.ts` `handleBoxesOf` and `sideAt`; verified by a unit test of the margin in `src/webview/diagram/connect.test.ts` and a real-pointer hover-then-drag test per square in `test/integration/behavior.ts`.
- [ ] A5 Outside click confirms a transition (#461, D142): `renderer.ts` and `route-edit.ts`; verified by a real click outside the part def frame in `test/integration/behavior.ts`.
- [ ] A6 Context menu clamping (#464, D143): `src/webview/diagram/menu.ts`; verified by a unit test of the placement function in `src/webview/diagram/menu.test.ts` (bottom, right, taller than view) and a real right-click near the lower edge.
- [ ] A7 Ctrl+drag pins (#463, D144): `renderer.ts`, `interaction.ts`, pin badge in `svg.ts`; verified by a unit test that a Ctrl drag sets `style.pinned` and a plain drag does not, and a real-pointer test that auto layout keeps the node.

## B. Routing

- [x] B1 Snap points (#471, D145): new `src/webview/diagram/snap.ts`, used by `routing.ts` and `connect.ts` in place of the per-shape anchor maths; line-end side and index in the layout types in `src/diagram/protocol.ts` and `src/diagram/format.ts` (saved only on user save); verified by `src/webview/diagram/snap.test.ts` per shape, a format round-trip test in `src/diagram/diagram.test.ts`, and updated route snapshots.
- [x] B2 Ellipse and circle anchors (#465): shapes in `snap.ts` for use cases and start/done; verified by a unit test that a line between side-by-side ellipses is horizontal at the centre line, and a render snapshot.
- [x] B3 Decide and merge branches, drag reroute (#470, #471, D146): `routing.ts`, `layout.ts`, `renderer.ts` drag path; guard labels near their vertex; verified by a layout unit test with a decide node and two targets (opposite vertices), a test that each end lies on the diamond outline after a drag, and a real-pointer drag test in `test/integration/behavior.ts`.
- [x] B4 Line-end drag snapping (D146): `route-edit.ts` shows snap points while dragging, Alt allows a free point; verified by a unit test of nearest-point choice and a real-pointer drag test.
- [x] B5 Reset Position on a transition (#462): `src/webview/diagram/menu.ts` and the layout message in `src/diagram/protocol.ts`; verified by a unit test that route, label and snap points are dropped, one undo step, diagram left unsaved.

## C. Crossings and layout

- [ ] C1 Crossing detection and hops (#472, D147): new `src/webview/diagram/crossings.ts`, hop drawing in `svg.ts`, View-menu "Line hops" option in `main.ts`; verified by `src/webview/diagram/crossings.test.ts` (perpendicular, oblique, overlapping, touching) and a render snapshot of two crossing lines.
- [ ] C2 Crossing metrics and lint (#474, D148): `edgeCrossings` and pairs in `DiagramMetrics` (`src/diagram/protocol.ts`, `src/webview/diagram/metrics.ts`), `src/diagram/lint.ts`, `src/diagnostics/diagram-publisher.ts`, settings `sysml.diagram.lint.crossings` and `crossingsMin` in `package.json`; highlight on select; verified by a host test in `src/diagram/lint.test.ts` that metrics with crossings produce the warning, a publisher test, and a UI test on a diagram with a known crossing in `test/integration/diagram-interaction.ts`.
- [ ] C3 Agent crossings output (D148): `sysml_validate` and `sysml_read_diagram` in `src/diagram/agent-service.ts`; verified by a tool test in `src/diagram/agent-guards.test.ts` style next to it.
- [ ] C4 Row ports and target ordering (#473, D149): `src/webview/diagram/layout.ts` near line 492 (row ports with `FIXED_ORDER`, target model order by first row); verified by a layout test in `src/webview/diagram/layout.test.ts` asserting zero crossings for a part def with five or more composition lines to distinct types in shuffled order, using the C1 detector.

## D. Close-out

- [ ] D1 Update `docs/editing-coverage.md` and the `sysml-ui-testing` skill notes for the real-pointer helper and the Alt and Ctrl modifiers; verified by `npm run typecheck`, `npm test`, and one serial `npm run test:integration`.

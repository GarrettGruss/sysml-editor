## Why

The v0.8.0 acceptance run (#446) showed that the diagram editor passes its UI tests but fails under a real mouse: double-click, Ctrl/Shift+click and the quick-connect handles do nothing, because the tests dispatch synthetic events that skip the browser's pointer sequence. It also showed routing faults (lines attach to bounding boxes, not shape outlines; decide-node branches run parallel) and unreadable crossings. v0.8.1 fixes these together because the pointer fixes share one test helper, and the routing, hop and lint fixes share one anchor model and one crossing detector.

## What Changes

- Pointer (workstream A): a real-pointer test helper; double-click detected from pointer-down timing (#468); Ctrl/Shift+click multi-select on nodes and lines, including before the lasso is used (#466); quick-connect handles survive the pointer's path to them (#469); a click outside the enclosing frame confirms a dragged transition (#461); context menus stay inside the window (#464); Ctrl+drag pins a node (#463).
- Routing (workstream B): per-shape connection snap points replace the per-shape anchor maths (#471); use case ellipses attach at their outline (#465); dragging a decide, merge or other control node reroutes its lines (#470); Reset Position on a transition (#462).
- Crossings and layout (workstream C): hops drawn where lines cross (#472) with a View option; one warning `edge-crossings` from the same detection, published to the Problems panel (#474); composition lines start at their compartment row and targets are ordered by row (#473).

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `diagram-editor`: pointer gestures, snap points, hops, context menu placement, layout ordering, Reset Position.
- `diagram-files`: stored line-end snap point (side and index), saved only when the user saves.
- `agent-integration`: `sysml_validate` and `sysml_read_diagram` report crossings; the `dblclick` driver gesture sends the real sequence.

## Impact

- Touches `src/webview/diagram/` (`renderer.ts`, `interaction.ts`, `connect.ts`, `routing.ts`, `layout.ts`, `menu.ts`, `svg.ts`, `metrics.ts`), `src/diagram/` (`protocol.ts`, `format.ts`, `lint.ts`, `agent-service.ts`), `src/diagnostics/diagram-publisher.ts`, `package.json` (settings), `test/integration/`.
- Layout, style, snap points and pins stay in memory until the user saves the diagram; model edits never save them. Hops are a drawing effect and store nothing. Nothing is routed in the host; the host only publishes the webview's counts.
- Decisions D138 to D149. Source issues: #461 to #466, #468 to #474 (milestone v0.8.1).

## Out of scope

- A second renderer or host-side routing.
- Moving or reordering parts in the compartment, or the `.sysml` text, to cure crossings (#473 rejected this).
- Changing what a plain drag does to a node (#463 keeps it).
- Lint for closed diagrams beyond keeping the last count.

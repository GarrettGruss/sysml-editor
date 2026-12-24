## Why

The v0.8.1 quick-connect handles (four boxes on a node, first on hover, State Transition and Action Flow only) were accepted but are thin. A drag to empty canvas reuses the generic quick bar, a click does nothing, there is no keyboard path, and Sequence and the other behavior views have no handles. Building a small activity or sequence diagram still needs the palette for every node.

## What Changes

- A handle drag to empty canvas opens a type picker beside the drop point, ordered by what usually follows the source node; choosing creates the node and the line as one edit and one undo step.
- A handle drag onto an existing node connects, as now, and valid targets are highlighted while dragging.
- A click on a handle creates and connects a default successor in that direction, placed one grid step away, and selects its name for rename.
- Keyboard: with a node selected, Alt+Arrow creates the default successor on that side; Alt+Shift+Arrow opens the picker; Tab moves among the picker items, Enter chooses, Escape cancels.
- Handles extend to Action Flow kinds action, decision, merge, fork, join and final, and to Sequence View lifelines (handle down creates a message to a new or existing lifeline, in time order).
- Handles show on the one selected node, by mouse or keyboard, and not on hover (#1036); the 200 ms hover grace is gone.

## Capabilities

### Modified Capabilities
- `diagram-editor`: refines Quick-connect handles; adds handle click, picker, keyboard and Sequence handle requirements.

## Impact

- Touches `src/webview/diagram/` (handle zone, `connect.ts`, renderer quick bar, keyboard) and the pure picker ordering in `src/diagram/palette.ts`. Model edits go through the existing edit planner. No second renderer.
- Open questions in design.md. Decisions D150 to D154. Mockup: `docs/mockups/quick-handles.html`.

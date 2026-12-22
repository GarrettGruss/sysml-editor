## Why

To see inside an element, users nest everything in one diagram, and diagrams grow too large to read (maintainer feedback on the v0.12.0 architecture model). There is no way up, and Show in Diagram is not in the diagram's own menu. Issue #877; the maintainer approved the mockup (`docs/mockups/drill-down.html`) and its four decisions on 2026-12-21.

## What Changes

- **Open Inside** on a node opens the diagram whose root is that element, or the diagram of its definition when it is a usage without one. Several diagrams: a chooser with each diagram's kind and a New diagram entry. None: a new, unsaved diagram, Interconnection for parts, Action Flow for actions, State Transition for states, otherwise General of the element itself; a usage shows its inherited members, read-only as today. Looking inside never writes a file (D182, D183).
- **Ways in:** Enter on the selected node, the first item of the node menu, a button above the canvas, the model tree, and a marker on nodes that have a diagram. The marker is left out of every export. Double-click stays rename (D184, D187).
- **Go Up:** Shift+Enter, a menu item, a button or the path. The parent diagram opens with the element the user came from selected and in view (D186).
- **Path** above the canvas: the way the user came, or the owners of the diagram's root. A level that has a diagram is a button (D185).
- **Properties** in the diagram editor says what is inside the selected element and lists what it is connected to and its flows, including ends outside the diagram (D188).
- **Shown In…** joins the node menu.
- **Agents** get the same steps through `sysml_ui_diagram` and `sysml_ui_state` (D189).
- **Markdown preview** is read-only: no marker, no keys (D190).

## Capabilities

### Modified Capabilities
- `diagram-editor`: drill-down requirements added; "Real pointer gestures" is unchanged (double-click stays rename).

## Impact

- `src/diagram/` (`diagram-index.ts`, `create.ts`, `commands.ts`, `diagram-editor.ts`, `protocol.ts`, new `inside.ts`, `origins.ts`, `connections.ts`), `src/webview/diagram/` (`renderer.ts`, `main.ts`, `menu.ts`, `tools.ts`, `diagram.css`, new `marker.ts`, `path-strip.ts`), `src/extension.ts`, `src/ui-gestures.ts`, `src/agent-ui-driver.ts`, `src/agent-tools/`, `package.json` (commands, menus, tool descriptions), `src/skills/sysml-ui-testing/SKILL.md`, `docs/`, `architecture/`.
- Done before `add-accessibility-requirements`, which owns the full key map (D191).
- Decisions D182 to D191. Milestone v0.14.0. No change to the diagram file format and no change to the Rust core.

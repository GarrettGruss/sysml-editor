## Why

To see inside an element, users nest everything in one diagram, and diagrams grow too large to read (maintainer feedback on the v0.12.0 architecture model). There is no way up, and Show in Diagram is not in the diagram's own menu. Issue #877; the maintainer approved the mockup (`docs/mockups/drill-down.html`) and its four decisions on 2026-12-21.

## What Changes

- **Open Inside** on a node opens the diagram whose root is that element, or the diagram of its definition when it is a usage. Several diagrams: a chooser with each diagram's kind and a New diagram entry. None: a new, unsaved diagram of a suitable kind. Looking inside never writes a file (D182, D183).
- **Ways in:** Enter on the selected node, the first item of the node menu, and a marker on nodes that have a diagram. The marker is left out of every export. Double-click stays rename (D184, D187).
- **Go Up:** Shift+Enter, a menu item or the breadcrumb. The parent diagram opens with the element the user came from selected and in view (D186).
- **Breadcrumb** above the canvas: the owners of the diagram's root; a level that has a diagram is a button. When a definition's diagram opened for a usage, the path shows the usage the user came from (D185).
- **Properties** lists what the selected element connects to, including ends outside the diagram (D188).
- **Agents** get the same steps through `sysml_ui_diagram` and `sysml_ui_state` (D189).
- **Markdown preview** is read-only: no marker, no keys (D190).
- The index of which diagram has which root reuses the existing diagram file index and its file watcher; the open command builds on `showInDiagram`, `openNew` and `openAndSelect`. No parallel path (D182).

## Capabilities

### Modified Capabilities
- `diagram-editor`: drill-down requirements added; "Real pointer gestures" is unchanged (double-click stays rename).

## Impact

- `src/diagram/diagram-index.ts` (roots), `src/diagram/commands.ts`, `src/diagram/diagram-editor.ts`, `src/diagram/nav-history.ts`, `src/diagram/protocol.ts`, `src/webview/diagram/{renderer,svg,interaction,menu,main,tools}.ts`, `src/webview/diagram/diagram.css`, `src/agent-tools/ui-tools.ts`, `package.json` (commands, keybinding context, tool descriptions), `src/skills/sysml-ui-testing/SKILL.md`, `docs/mockups/`.
- The key map shares Enter and Shift+Enter with `add-accessibility-requirements` (D191); with a palette tool active, Enter places the element instead.
- Decisions D182 to D190. Milestone v0.14.0. No change to the diagram file format and no change to the Rust core.

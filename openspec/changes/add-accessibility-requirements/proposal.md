## Why

The only written accessibility requirement is "Theme and accessibility" in the diagram editor spec, and nothing checks accessibility automatically. A code review against the diagram editor (see the floorplan comparison for #797, concepts only) found lines unreachable by keyboard, silent selection and refusals, a selection that can lie off screen, no text version of a diagram, fixed panels, and 8 px handles. Issues #881, #875, #876, #878, #879, #880, #882.

## What Changes

- A new capability `accessibility`: WCAG 2.2 AA for the diagram editor, requirements editor, Properties and Markdown preview, with known exceptions documented, one requirement per theme and testable scenarios (D192).
- Every diagram canvas action by keyboard, lines in the Tab order, and one key map that keeps Enter and Shift+Enter for drill-down (D191, D193, D194).
- One polite live region per webview for selection, edits and refusals; the selection is kept in view without marking the diagram changed; the tutor callout is named; `sysml_ui_*` reports the last announcement (D195, D196).
- A diagram outline as text, in its own "Diagram Outline" view (D197).
- Properties in the diagram editor lists an element's relationships as buttons (D198).
- The palette and properties panel can be hidden and resized; 200% zoom stays usable; reduced motion; 24 px targets and no drag-only action (D194, D199, D200).
- Loading and empty messages and a "Diagram: Keyboard Shortcuts" command (D201).
- Exported SVGs and the Markdown preview get a name, description and text summary; requirements editor gaps closed (D202).
- axe-core as a development dependency (MPL-2.0, confirmed from package metadata), run in the integration suite in all four theme kinds, plus one keyboard-only scenario (D203, D204).
- Screen-reader behaviour is tested by a person with NVDA and Orca; facts nobody has tested are marked TBR (D205).

## Capabilities

### New Capabilities
- `accessibility`: conformance target, keyboard operation, announcements, text alternatives, contrast and themes, alternatives to dragging, panels, reduced motion, status messages, automated checks.

### Modified Capabilities
- `diagram-editor`: "Theme and accessibility" refers to the new capability and keeps its keyboard-delete scenario.

## Impact

- `src/webview/diagram/*`, `src/webview/shared/*`, `src/webview/requirements/*`, `src/webview/markdown/preview.ts`, `src/diagram/{outline,connections,commands,protocol,diagram-editor}.ts`, `src/tree/`, `src/agent-tools/ui-tools.ts`, `package.json` (commands, view, devDependency), `test/integration/`, `docs/`, `media/walkthroughs/`.
- Depends on `add-diagram-drill-down` for Enter and Shift+Enter and for the Connected to and Flows groups of Properties.
- Decisions D192 to D205. Milestone v0.14.0. No change to file formats or the Rust core.

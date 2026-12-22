# Tasks

`add-diagram-drill-down` is finished first. Then do the groups in this order, one PR each; each starts after the previous one is merged, because several share files. Decisions D192 to D205 are in design.md. Every group that changes code: unit tests for what it adds, and `architecture/` regenerated and new modules traced (CI fails without it).

## 1. Conformance record
Files: `docs/accessibility.md`
- [x] 1.1 Known exceptions to WCAG 2.2 A and AA with reason and alternative (D192)
- [x] 1.2 A test sheet for NVDA and Orca: Tab selection, an edit, a refusal, browse mode (D205)
- [x] 1.3 **A person with NVDA or Orca, not an agent:** run the sheet and record the result (D205). Blocks no other group; claims that depend on it stay TBR until then, and the result may change `announce.ts` later (not done: moved to docs/accessibility.md, "For one person and one screen reader", which stays open; the change is archived without it)

## 2. Announcements
Files: new `src/webview/shared/announce.ts` (+ test), `src/webview/shared/highlight.ts`, `src/webview/diagram/{main,renderer,tools}.ts`, `src/webview/requirements/main.ts`, `src/webview/properties/main.ts`, `src/diagram/protocol.ts`, `src/requirements/protocol.ts`, `src/agent-tools/ui-tools.ts`, `src/agent-ui-driver.ts`, `package.json` (tool description)
- [x] 2.1 Live region and text rules; selection, edit results, refusals and notices (D195)
- [x] 2.2 Tutor callout name and announcement; canvas description
- [x] 2.3 Last announcement in `sysml_ui_state`

## 3. Key map, lines in the Tab order, selection in view
Files: new `src/webview/diagram/keymap.ts` (+ test), `src/webview/diagram/{interaction,renderer,menu,svg,view-input}.ts` (+ tests and snapshots)
- [x] 3.1 Key table in code; one handler that stops propagation of the keys it uses (D193)
- [x] 3.2 Lines in `tabOrder`, names of lines, Home and End, menu of a line and of several nodes by key (D194)
- [x] 3.3 Zoom and fit keys
- [x] 3.4 Selection in view clear of the panels, for Tab, Home, End and the model tree (D196)

## 4. Add to the selection by keyboard
Files: `src/webview/diagram/{interaction,renderer,menu,keymap}.ts` (+ tests), `src/webview/diagram/diagram.css`
- [x] 4.1 Shift+Space, moving without selecting, focus ring of the current item (D193)
- [x] 4.2 "Add to Selection" and "Remove from Selection" in the menus of nodes and lines

## 5. Place and connect by Enter
Files: `src/webview/diagram/{renderer,connect,keymap}.ts` (+ tests)
- [x] 5.1 Enter places with a palette tool (D193)
- [x] 5.2 Enter chooses source and target with a connection tool

## 6. Modes in place of dragging
Files: new `src/webview/diagram/key-modes.ts` (+ test), `src/webview/diagram/{renderer,menu,route-edit,labels,keymap}.ts`
- [x] 6.1 Pick modes: Reconnect Source, Reconnect Target, Nest Into… (D194)
- [x] 6.2 Arrow modes: Resize, Bend, Move Label, Resize Label (D194)

## 7. Outline
Files: new `src/diagram/outline.ts` (+ test), new `src/tree/outline-view.ts`, `src/extension.ts` (registration), `src/diagram/diagram-editor.ts` (event for the active view model), `package.json` (view)
- [x] 7.1 Outline content without `vscode` (D197)
- [x] 7.2 The view; a row selects and brings into view

## 8. Relationships in Properties
Files: `src/webview/diagram/tools.ts`, `src/diagram/connections.ts` (+ tests), `src/diagram/protocol.ts`, `src/diagram/diagram-editor.ts`
- [x] 8.1 Groups Typed by, Satisfies and Shown in after the Connected to and Flows of `add-diagram-drill-down` (D198)

## 9. Panels and targets
Files: new `src/webview/diagram/panels.ts` (+ test), `src/webview/diagram/{main,tools,renderer}.ts`, `src/webview/diagram/diagram.css`, `src/diagram/commands.ts`, `src/diagram/protocol.ts`, `package.json` (commands)
- [x] 9.1 Toggle buttons, edges that resize, commands; notices visible with Properties hidden (D199)
- [x] 9.2 24 px targets, reduced motion (D200)

## 10. Loading, empty and shortcut list
Files: `src/webview/diagram/main.ts`, new `src/webview/diagram/shortcuts.ts` (+ test), `src/webview/diagram/diagram.css`, `src/diagram/commands.ts`, `src/diagram/protocol.ts`, `package.json` (command), `media/walkthroughs/`, new `docs/diagram-keyboard.md`
- [x] 10.1 "Laying out…" and the empty message (D201)
- [x] 10.2 `sysml.diagram.showShortcuts` and `?`, from the table of `keymap.ts`; docs page and the test that compares them

## 11. Exports, preview and requirements editor
Files: `src/webview/diagram/svg.ts` (`wrapStandalone`, + tests and snapshots), `src/webview/markdown/preview.ts`, `src/webview/markdown/preview.css`, `src/webview/requirements/{matrix-view,doc-menu,main}.ts`, `src/webview/requirements/requirements.css`
- [x] 11.1 SVG role, title and description; preview name and summary from `outline.ts` (D202)
- [x] 11.2 Matrix: `aria-current` in place of `aria-selected` (also in `matrixMetrics`), filter count announced
- [x] 11.3 Document view: Nest, Un-nest, focusable handle (D202)

## 12. Automated checks in CI
Files: `package.json` and `package-lock.json` (devDependency `axe-core`), new `test/integration/accessibility.ts`, `test/integration/index.ts`, `test/integration/pointer.ts` (shared DevTools client), `THIRD-PARTY-NOTICES.md`
- [x] 12.1 axe-core as a development dependency, licence recorded (D203)
- [x] 12.2 Checker in each webview and theme kind (D204)
- [x] 12.3 Keyboard-only scenario (D204)
- [x] 12.4 The scenarios of the spec that need focus, a layout or time, in a headless browser (`test/page/diagram.page.test.ts`, `test/page/requirements.page.test.ts`)

# Tasks

Each group is one agent PR. Order matters where a file is shared: 1 before 2, 3 and 6; 2 before 5; `add-diagram-drill-down` groups 3 and 4 before this change's groups 2 and 5 (same files). Decisions D192 to D205 are in design.md.

## 1. Screen reader test and conformance record (no code)
Files: `docs/accessibility.md`
- [ ] 1.1 Test the current build with NVDA and Orca: Tab selection, an edit, a refusal; record results (D205)
- [ ] 1.2 List the known WCAG 2.2 exceptions and alternatives (D192)

## 2. Announcer, selection in view, state
Files: new `src/webview/shared/announce.ts` (+ test), `src/webview/shared/highlight.ts`, `src/webview/diagram/main.ts`, `src/webview/diagram/svg.ts` (names only), `src/diagram/protocol.ts` (`announcement` field), `src/agent-tools/ui-tools.ts`, `src/agent-tools/ui-support.ts`
- [ ] 2.1 Live region and text rules; wire to selection, edit results and refusals (D195)
- [ ] 2.2 Tutor callout name and announcement; `sysml_ui_state` `announcement`
- [ ] 2.3 `ensureVisible` and its use by Tab, tree selection and Find (D196); test that the diagram is not dirty (touches `src/webview/diagram/renderer.ts` lines for selection only)

## 3. Keyboard canvas and lines
Files: `src/webview/diagram/{interaction,renderer,menu,connect,svg}.ts`, new `src/webview/diagram/keymap.ts` (+ tests), `src/webview/diagram/interaction.test.ts`
- [ ] 3.1 Key map table in code, lines in `tabOrder`, line names, Home/End, Shift+Space (D193, D194)
- [ ] 3.2 Menu commands Reconnect, Bend, Move label, Resize with keyboard modes
- [ ] 3.3 Palette placement and connect by Enter; zoom and fit keys
- [ ] 3.4 Requirements Document: Nest and Un-nest menu items and keys, focusable drag handle (`src/webview/requirements/doc-menu.ts`, `main.ts`)

## 4. Outline
Files: new `src/diagram/outline.ts` (+ test), new `src/tree/outline-view.ts`, `src/extension.ts` (registration), `package.json` (view and commands), `src/webview/markdown/preview.ts`
- [ ] 4.1 Outline model without `vscode` (D197); unresolved items
- [ ] 4.2 Tree view, row selects item and calls `ensureVisible`
- [ ] 4.3 Markdown preview text summary

## 5. Properties relationships
Files: `src/webview/diagram/tools.ts`, `src/diagram/related.ts`, `src/tree/related.ts` (+ tests)
- [ ] 5.1 Groups and row buttons (D198); builds on the Connections group of `add-diagram-drill-down`

## 6. Panels, targets, empty and loading, shortcut list
Files: `src/webview/diagram/main.ts`, `src/webview/diagram/diagram.css`, `src/diagram/commands.ts`, `package.json` (commands), `media/walkthroughs/`, `docs/diagram-keyboard.md`
- [ ] 6.1 Toggle buttons, splitter and commands; state not saved to the file (D199)
- [ ] 6.2 24 px hit areas, reduced motion (D200)
- [ ] 6.3 Loading and empty messages; `sysml.diagram.showShortcuts` and the docs page (D201)

## 7. Exports and requirements editor semantics
Files: `src/webview/diagram/export-map.ts`, `src/diagram/` export code that builds the SVG root, `src/webview/requirements/matrix-view.ts`, `src/webview/requirements/main.ts` (notices only)
- [ ] 7.1 SVG role, title and description (D202)
- [ ] 7.2 Remove `aria-selected` from plain rows; announce filter results; announce notices

## 8. Automated checks in CI
Files: `package.json` and `package-lock.json` (devDependency `axe-core`), new `test/integration/accessibility.ts`, `test/integration/index.ts`, `THIRD-PARTY-NOTICES.md`
- [ ] 8.1 Add axe-core as a development dependency; record the MPL-2.0 licence (D203)
- [ ] 8.2 axe run in each webview in four theme kinds; one keyboard-only scenario (D204); known exceptions in an allow-list that cites `docs/accessibility.md`

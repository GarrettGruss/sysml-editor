# Tasks

Do the groups in this order, one PR each; each starts after the previous one is merged, because several share files. Decisions D182 to D191 are in design.md. Every group: unit tests for what it adds, and `architecture/` regenerated and new modules traced (CI fails without it).

## 1. Which diagrams are inside an element (no `vscode` import)
Files: `src/diagram/diagram-index.ts`, `src/diagram/lazy-index.test.ts`, new `src/diagram/inside.ts`, new `src/diagram/inside.test.ts`
- [ ] 1.1 `DiagramFileIndex.rootedAt`: the diagrams whose root resolves to an element, with the open documents replacing the files (D182). Tests: two files that declare the same qualified name; an unsaved open diagram; an unparsed file
- [ ] 1.2 `insideOf(element)`: candidates with their kinds, own before the definition's; kind of a new diagram; nothing inside (D183). Tests: every row of the D183 tables
- [ ] 1.3 Path and parent as pure functions of the root, the remembered origin and `rootedAt` (D185, D186)

## 2. Inherited members in a new diagram (no `vscode` import)
Files: `src/diagram/create.ts`, `src/diagram/inherited-view.test.ts`, `src/diagram/behavior.test.ts`
- [ ] 2.1 Option `inherited` of `createDiagram` for General, Interconnection, Action Flow and State Transition Views (D183). Tests: usage with nothing of its own, with own members, with a redefinition, typed by a library definition; without the option the result is unchanged

## 3. Open Inside command (extension host)
Files: `src/diagram/commands.ts`, `src/agent-tools/ui-support.ts` (`TREE_NODE_COMMANDS`), `package.json` (command, tree menu)
- [ ] 3.1 Take the part of `newDiagram` that names, creates and opens the unsaved document into a shared helper; `newDiagram` keeps its behaviour
- [ ] 3.2 `sysml.diagram.openInside`, the chooser through `deps.diagrams.ui.pick`, and the model tree menu item (D183, D184)

## 4. Go Up and the state for the webview (extension host)
Files: `src/diagram/commands.ts`, `src/diagram/diagram-editor.ts`, new `src/diagram/origins.ts`, new `src/diagram/origins.test.ts`, `src/diagram/protocol.ts`, `src/extension.ts`, `src/webview/diagram/main.ts`, `src/webview/diagram/renderer.ts` (reveal and focus only), `package.json` (command)
- [ ] 4.1 Remembered origins (D185) and `sysml.diagram.goUp` (D186)
- [ ] 4.2 `select` gets optional `reveal` and `focus` fields: the node comes into view and the canvas has focus (D186)
- [ ] 4.3 Back and Forward reach a diagram that is open and unsaved: `navigate` treats an open document as existing (D186)
- [ ] 4.4 `DiagramFiles` reports changes; the provider sends the `inside` message after the first drawing and on every change (D187)

## 5. Keys, node menu and marker (webview)
Files: `src/webview/diagram/{renderer,main,menu}.ts`, `src/webview/diagram/diagram.css`, new `src/webview/diagram/marker.ts` (+ test), `src/diagram/protocol.ts`, `src/diagram/diagram-editor.ts` (new message cases only)
- [ ] 5.1 Enter and Shift+Enter with the guards of D184
- [ ] 5.2 Node menu: Open Inside first, Go Up, Shown In…; key labels and disabled items in `menu.ts`
- [ ] 5.3 Marker in the overlay layer (D187); tests that `toSvgString("light")` and the Markdown preview have none

## 6. Strip above the canvas (webview)
Files: `src/webview/diagram/main.ts`, new `src/webview/diagram/path-strip.ts` (+ test), `src/webview/diagram/diagram.css`, `src/diagram/protocol.ts`, `src/diagram/diagram-editor.ts` (new message cases only)
- [ ] 6.1 Path as a `nav`, Go Up and Open Inside buttons (D185); the canvas, toolbar and panels start below the strip
- [ ] 6.2 Unsaved notice with Save (D183)
- [ ] 6.3 The editor screenshot (`windowSvg`) includes the strip, the notice and the markers; the image exports do not

## 7. Properties: Inside, Connected to and Flows
Files: `src/webview/diagram/tools.ts`, `src/diagram/protocol.ts`, `src/diagram/diagram-editor.ts`, new `src/diagram/connections.ts` (+ test; uses `relatedElements` of `src/diagram/related.ts`)
- [ ] 7.1 The host answers a selection with a `relations` message; groups Inside, Connected to, Flows (D188)
- [ ] 7.2 Rows as buttons; with nothing selected, the outside connections of the diagram's element or of the remembered usage

## 8. Agent surface, integration test and docs
Files: `src/ui-gestures.ts`, `src/agent-tools/ui-tools.ts`, `src/agent-tools/ui-driver.ts`, `src/agent-ui-driver.ts`, `package.json` (tool descriptions), `src/skills/sysml-ui-testing/SKILL.md`, `src/skills/bundle.generated.ts` (generated), `test/integration/`, `docs/`
- [ ] 8.1 Gestures openInside, goUp, breadcrumb, marker; result and state fields (D189)
- [ ] 8.2 Integration test: inside, further inside, up twice; new unsaved diagram closed without a file; chooser; preview without marker (D190)
- [ ] 8.3 User docs for Open Inside and Go Up

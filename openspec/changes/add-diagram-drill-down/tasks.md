# Tasks

Do the groups in this order, one PR each; each starts after the previous one is merged, because several share files. Decisions D182 to D191 are in design.md. Every group: unit tests for what it adds, and `architecture/` regenerated and new modules traced (CI fails without it).

## 1. Which diagrams are inside an element (no `vscode` import)
Files: `src/diagram/diagram-index.ts`, `src/diagram/lazy-index.test.ts`, new `src/diagram/inside.ts` and `src/diagram/inside.test.ts`
- [ ] 1.1 `DiagramFileIndex.rootedAt`: the diagrams whose root resolves to an element, with the open documents replacing the files (D182). Tests: two files that declare the same qualified name; an unsaved open diagram; an unparsed file
- [ ] 1.2 `insideOf(element)`: candidates with their kinds, own before the definition's; root and kind of a new diagram; nothing inside (D183). Tests: every row of the D183 tables
- [ ] 1.3 Path and parent as pure functions of the root, the remembered origin and `rootedAt` (D185, D186)

## 2. Commands Open Inside and Go Up (extension host)
Files: `src/diagram/commands.ts`, `src/diagram/diagram-editor.ts`, new `src/diagram/origins.ts` (+ test), `src/diagram/protocol.ts`, `src/extension.ts`, `src/webview/diagram/main.ts` (messages only), `src/agent-tools/ui-support.ts` (`TREE_NODE_COMMANDS`), `package.json` (commands, tree menu)
- [ ] 2.1 Take the part of `newDiagram` that names, creates and opens the unsaved document into a shared helper; `newDiagram` keeps its behaviour
- [ ] 2.2 `sysml.diagram.openInside` and `sysml.diagram.goUp`, the chooser through `deps.diagrams.ui.pick`, and the model tree menu item (D183, D184)
- [ ] 2.3 Remembered origins (D185); Go Up selects, brings into view and focuses the canvas (D186): `select` gets optional `reveal` and `focus` fields
- [ ] 2.4 Back and Forward reach a diagram that is open and unsaved: `navigate` treats an open document as existing (D186)
- [ ] 2.5 `DiagramFiles` reports changes; the provider sends the `inside` message after the first drawing and on every change (D187)

## 3. Keys, node menu and marker (webview)
Files: `src/webview/diagram/{renderer,main,menu}.ts`, `src/webview/diagram/diagram.css`, new `src/webview/diagram/marker.ts` (+ test), `src/diagram/protocol.ts`, `src/diagram/diagram-editor.ts` (new message cases only)
- [ ] 3.1 Enter and Shift+Enter with the guards of D184
- [ ] 3.2 Node menu: Open Inside first, Go Up, Shown In…; key labels and disabled items in `menu.ts`
- [ ] 3.3 Marker in the overlay layer (D187); tests that `toSvgString("light")` and the Markdown preview have none

## 4. Strip above the canvas (webview)
Files: `src/webview/diagram/main.ts`, new `src/webview/diagram/path-strip.ts` (+ test), `src/webview/diagram/diagram.css`, `src/diagram/protocol.ts`, `src/diagram/diagram-editor.ts` (new message cases only)
- [ ] 4.1 Path as a `nav`, Go Up and Open Inside buttons (D185); the canvas, toolbar and panels start below the strip
- [ ] 4.2 Unsaved notice with Save (D183)
- [ ] 4.3 The editor screenshot (`windowSvg`) includes the strip, the notice and the markers; the image exports do not

## 5. Properties: Inside, Connections and Flows
Files: `src/webview/diagram/tools.ts`, `src/diagram/protocol.ts`, `src/diagram/diagram-editor.ts`, new `src/diagram/connections.ts` (+ test; uses `relatedElements` of `src/diagram/related.ts`)
- [ ] 5.1 The host answers a selection with a `relations` message; groups Inside, Connections, Flows (D188)
- [ ] 5.2 Rows as buttons; with nothing selected, the outside connections of the diagram's element or of the remembered usage

## 6. Agent surface, integration test and docs
Files: `src/ui-gestures.ts`, `src/agent-tools/ui-tools.ts`, `src/agent-tools/ui-driver.ts`, `src/agent-ui-driver.ts`, `package.json` (tool descriptions), `src/skills/sysml-ui-testing/SKILL.md`, `src/skills/bundle.generated.ts` (generated), `test/integration/`, `docs/`
- [ ] 6.1 Gestures openInside, goUp, breadcrumb, marker; result and state fields (D189)
- [ ] 6.2 Integration test: inside, further inside, up twice; new unsaved diagram closed without a file; chooser; preview without marker (D190)
- [ ] 6.3 User docs for Open Inside and Go Up

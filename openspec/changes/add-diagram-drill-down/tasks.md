# Tasks

Each group is one agent PR. Groups touch disjoint files except where noted; 2 depends on 1, 3 and 4 on 2, 5 on 2 and 3. Decisions D182 to D191 are in design.md.

## 1. Index of diagram roots (host, no vscode import)
Files: `src/diagram/diagram-index.ts`, `src/diagram/diagram-index.test.ts`, new `src/diagram/inside.ts` and `inside.test.ts`
- [ ] 1.1 Map from root qualified name to diagram URIs, kept current with set, delete and the open-document overlay (D182)
- [ ] 1.2 `diagramsInside(element)`: own diagrams, else the definition's, with the kind of each (D183); tests for one, several, none, usage, unsaved overlay

## 2. Open Inside and Go Up commands (host)
Files: `src/diagram/commands.ts`, `src/diagram/diagram-editor.ts`, `src/diagram/nav-history.ts` (+ tests), `package.json` (commands and menus only)
- [ ] 2.1 `sysml.diagram.openInside` and `sysml.diagram.goUp` reusing `openAndSelect` and `openNew`; chooser with kinds and New diagram; default kind (D183)
- [ ] 2.2 Via entries in memory beside `NavHistory` (D185); Go Up selects and scrolls to the node without a dirty mark (D186)
- [ ] 2.3 Tree: Open Inside on elements in the model tree context menu (same command)

## 3. Webview: marker, keys, menu, breadcrumb
Files: `src/webview/diagram/{renderer,svg,interaction,menu,main}.ts`, `src/webview/diagram/diagram.css`, `src/diagram/protocol.ts` (+ webview tests)
- [ ] 3.1 Enter and Shift+Enter with the guards of D184; node menu items
- [ ] 3.2 Marker drawn as chrome, named, absent from export (`export-map`) (D187); `hasDiagram` ids in the render message
- [ ] 3.3 Breadcrumb `nav` above the canvas (D185); scroll selected node into view on request

## 4. Properties: connections outside
Files: `src/webview/diagram/tools.ts`, `src/diagram/related.ts` (reuse; extend only if needed) (+ tests)
- [ ] 4.1 "Connected to" group with "outside this diagram" rows as buttons (D188)

## 5. Agent surface and docs
Files: `src/agent-tools/ui-tools.ts`, `src/agent-tools/ui-support.ts`, `src/diagram/protocol.ts` (state fields only), `package.json` (tool descriptions only), `src/skills/sysml-ui-testing/SKILL.md`, `src/skills/bundle.generated.ts`, `docs/`
- [ ] 5.1 Steps openInside, goUp, breadcrumb, marker; state fields (D189)
- [ ] 5.2 Markdown preview: confirm no marker or key (D190); integration test in `test/integration/`
- [ ] 5.3 User docs for Open Inside and Go Up; architecture model regenerated (`architecture/`)

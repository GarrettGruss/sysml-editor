# Design

## Context

Decision numbers D230 to D259 are reserved for the three v0.14.0 changes (`add-formatter` D230 to D241, `add-project-servers` D242 to D250, `add-web-viewer` D251 to D259).

### What exists

- `src/webview/markdown/preview.ts` draws diagrams read-only in a browser page without a VS Code API: it parses a `ViewModel`, calls `layoutDiagram(vm, elk, measure)` and `buildSvg(...)`. Its bundle is 1.60 MB (0.48 MB gzip), nearly all of it ELK, and contains neither `acquireVsCodeApi` nor `vscode`. It is the model for the viewer.
- `src/webview/diagram/renderer.ts` (2 552 lines) is the interactive editor surface: dragging, inline editors, palettes, connect handles, edit intents. It has no read-only mode. `main.ts` calls `acquireVsCodeApi`.
- `buildSvg` has two modes: with a palette, colours are attributes (exports, Markdown preview); without one, elements have CSS classes and `diagram.css` colours them (the editor). Node colours the user chose are data attributes set by `applyNodeStyles`, because the CSP forbids inline styles. `diagram.css` reads about 40 `--vscode-*` variables, many without a fallback, so without definitions text and lines have no colour.
- `buildViewModel` (`src/diagram/view-model.ts`) is plain TypeScript without DOM or `vscode`. It runs in the extension host today. It copies positions stored in the `.sysmld` file and computes none. `resolveLinkedDiagram` (`src/markdown/resolve.ts`) runs the whole path from a diagram file to its view model.
- `sysml model documents` prints what the language server's `model/documents` answers. `test/support/model.ts` feeds it to a `ServerIndex`, the `ModelReader` of the extension, in plain Node.
- The gallery: `scripts/gallery-add.ts` copies a run's `.sysml` and `.sysmld` files, document and images to `docs/gallery/<version>/<case>/`, but not `.sysml/ids.json`, which the view model needs for `@Allocation` lines. `gallery-build.ts` copies every file of a case and writes its page. The release job runs it with `npx tsx`, without `npm ci` and without a `sysml` binary, so nothing can be computed there.
- Published diagram files are version 1 (v0.13.0) or 2; version 1 has no element IDs. The key of a node or edge is unique in every diagram file.

## Decisions

### D251: Shared drawing code, one new entry
`src/webview/viewer/main.ts` uses `layout.ts`, `svg.ts`, `geometry.ts`, `scene.ts` (hit testing), `find.ts`, `view-input.ts` and `cull.ts` of the diagram webview. It does not import `main.ts` or `renderer.ts`; pan, zoom and selection are a small controller of its own, because the editor's is bound to editing. No second layout and no second drawing. A test reads the bundle and fails when it contains `acquireVsCodeApi`.

CLAUDE.md allows drawing only in the webview and names the extension as the only user interface. The viewer is webview code in a page of the published gallery, it draws no differently, and all it offers exists in the extension.

### D252: What a reader can do
Pan (drag, arrow keys), zoom (wheel, pinch, `+`, `-`), fit (`0`), select a node or line (click, tap, Tab), read its details, find by label. No editing, no context menu, nothing is saved.

### D253: Data computed when the gallery is prepared (decided by the lead: a Node script)
`npx tsx scripts/viewer-data.ts <runDir> <caseDir>` runs once, beside `gallery-add`, in the PR that adds the case. It needs the built `sysml` binary and the run folder with its `.sysml/ids.json`.
1. It reads the model with `sysml model documents --library` into a `ServerIndex`. `test/support/model.ts` and the script share this code.
2. It builds the view model of each `.sysmld` file with `resolveLinkedDiagram` and the ID resolver of `allocation-lines.ts`.
3. It writes to `<caseDir>/viewer/`: `manifest.json` (`formatVersion`, case, and per diagram its id, title, kind and root), `diagrams/<id>.json` (view model) and `details/<id>.json` (per node and edge key: name, kind, qualified name, type, multiplicity, documentation, owner, relationships). Output is sorted, so the same input gives the same bytes.
A diagram that cannot be built stops the script with its name. Unresolved nodes are drawn as unresolved, as in the editor.

This keeps the rule that diagrams are laid out and drawn only in webview code: the script computes what to draw, as the extension host does today; the browser computes positions, routes and SVG.

### D254: Addresses (decided by the lead: hash addresses)
`<site>/<version>/viewer/index.html#/<case>/<diagram>[/<item>]`. `<diagram>` is the path of the file below the case's `model/` folder without its extension, percent-encoded as one segment. `<item>` is the key of the node or edge in the diagram file, not an element ID, because older files have none; keys never change within a frozen release.
- Opening another diagram adds a history entry. Selecting an item replaces the current entry, so Back goes to the previous diagram and not through every click. A copied or bookmarked address always has the selection.
- `#/<case>` lists the case's diagrams. An unknown case, diagram or item shows "This link does not match this release" with that list, or a link to the gallery index when the case is unknown. The case must look like a gallery case name before it is used in a request.

### D255: One level per view
The rules are those of `add-diagram-drill-down` (#877): the marker, Enter and Shift+Enter, the definition's diagram for a usage, the chooser and the breadcrumb. Which element has which diagrams comes from its `diagramsInside` (`src/diagram/inside.ts`), run by `viewer-data` and stored in the manifest with the owners of each root. Differences in the viewer:
- An element with no diagram inside shows its details; no diagram is created.
- "Open inside" and "Go up" are also buttons outside the drawing, because the marker is smaller than a touch target.
- The usage a reader came through is kept in the history entry, not in the address; a shared link shows the path of the diagram's own root.

### D256: Outline as a text version
The outline is an HTML list beside the drawing, in one column with the list of diagrams so that the drawing keeps more than half of a 1280 px window; below the drawing on a narrow screen, and before it in reading order. Its content comes from `src/diagram/outline.ts` of `add-accessibility-requirements` (D197), which builds it from the view model without `vscode`, so the browser calls it directly and no outline file is published. Rows are buttons in nested lists. Selecting a row selects the item in the drawing and brings it into view, and the focus stays on the row; selecting in the drawing marks the row and brings it into view in the list. Whether the outline is hidden is kept while the page is open and not stored.

### D257: Appearance and access
- The viewer draws with CSS classes (no palette) and uses `diagram.css`. `viewer.css` defines every `--vscode-*` variable that file reads, for light and dark, by `prefers-color-scheme` and a toggle. A test lists the variables in `diagram.css` and fails when one is not defined. Changing the theme needs no new layout.
- With forced colours, text, lines, selection and focus use system colours, node colours of the author are not applied, and selection is also a thicker outline.
- Controls outside the drawing are at least 44 by 44 CSS px. Nodes, lines and markers in the drawing are exempt; each has a row in the outline.
- The theme choice is stored if the browser allows it. Every storage access is guarded; a failure only means the choice is forgotten.
- Text from the model is inserted as text, never as HTML.

### D258: Versions and older galleries
- `scripts/gallery-viewer.ts <version>` builds the bundle (`index.html`, `viewer.js`, `viewer.css`) and copies it to `docs/gallery/<version>/viewer/`, in the PR that adds the version's gallery. It is committed and never rebuilt, like the rest of `docs/gallery`, and is not part of the extension package: `npm run build` does not build it, because everything in `dist/` is packaged.
- `gallery-build` copies `<version>/viewer/` (case folders are copied whole already). When a case has `viewer/manifest.json` its page gets a "Diagrams" list that links to the viewer. It stops with an error when a case has viewer data and its version has no viewer. This needs only Node built-ins, so the release job does not change.
- Galleries of v0.9.0 to v0.13.0 have no viewer data. Their pages come out byte for byte as before, with no viewer link. No data is added to them later: their runs' ID files were not kept, so allocation lines would be missing.
- The viewer reads only its own `formatVersion` and otherwise shows a message.
- Documents (DoDAF and requirements) are not shown in the viewer (decided by the lead); the case page keeps them.

### D259: Size and requests
- The script is at most 2 MB and 600 KB gzip, `viewer.css` at most 60 KB. The base is the Markdown preview bundle (1.60 MB, 0.48 MB gzip) and `diagram.css` (14 KB). A test fails above it.
- One diagram's view model and details together are at most 1 MB (TBR). The data of a case is at most 20 MB (TBR); v0.12.0's architecture case has 194 diagrams. `viewer-data` prints the sizes; the first run sets the limits.
- No requests to other origins, checked in a test page with a request log. `index.html` has a CSP meta tag: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'`.
- The page needs HTTP. `index.html` holds a static line that says so, which the script removes; opened as a local file, where browsers block the requests, the reader sees that line.

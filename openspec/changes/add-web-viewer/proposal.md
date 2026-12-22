## Why

The acceptance gallery on GitHub Pages shows each diagram as a static SVG. Readers cannot pan, zoom, select an element or read its details, and cannot link to one diagram or element (#593). The diagram code that lays out and draws diagrams already runs in a browser (the diagram webview, and the Markdown preview which draws read-only diagrams from a view model), so a read-only viewer can reuse it and add no second renderer (CLAUDE.md).

## What Changes

- A standalone browser bundle of the diagram drawing code, with no VS Code API, read-only: pan, zoom, selection, element details, find (D251, D252).
- Data computed at publish time: a script run by `gallery-build` asks the `sysml` CLI for the model facts of a case and builds each diagram's view model with the existing `buildViewModel`; the viewer loads these JSON files and has no language server (D253).
- Links to a diagram and to an element in the address (`#/<case>/<diagram>/<element>`), so Back, Forward and bookmarks work (D254).
- One level per view with a breadcrumb, following `add-diagram-drill-down` (#877): Open Inside, Go Up and the path, without creating diagrams (D255).
- The outline of the open diagram as an HTML text version beside the drawing, from the content function of #876 (D256).
- Light, dark and forced colours; 44 px touch targets; keyboard use; works with browser storage blocked (D257).
- One pinned viewer version per release, frozen with that release's gallery; older galleries keep working; a bundle size budget (TBR); no third-party requests at run time (D258, D259).

## Capabilities

### New Capabilities
- `web-viewer`: the standalone read-only diagram viewer, its data, links, levels, outline, appearance and accessibility, versioning and size.

## Impact

- New `src/webview/viewer/` (entry, theme, shell), `esbuild.mjs` (a viewer target), a publish script under `scripts/`, `scripts/gallery-build.ts` and `gallery-lib.ts`, `.github/workflows/release.yml` (no new Pages trigger), `docs/gallery/` layout (viewer data and bundle per version), and the content function of #876 (`src/diagram/describe.ts` neighbour) which stays free of `vscode`.
- No change to the diagram webview's behaviour in the editor; shared modules (`layout.ts`, `svg.ts`, `renderer.ts`, `scene.ts`) are reused as they are.
- Depends on `add-diagram-drill-down` (levels, breadcrumb, Open Inside rules) and on the outline content function of #876 (planned as part of v0.14.0's accessibility work).
- Decisions D251 to D259. Milestone v0.14.0. Fixes #593.

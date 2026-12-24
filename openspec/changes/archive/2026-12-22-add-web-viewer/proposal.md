## Why

The acceptance gallery on GitHub Pages shows diagrams as static images. Readers cannot pan, zoom, select an element, read its details, or link to a diagram (#593). The code that lays out and draws diagrams already runs in a plain browser page (the Markdown preview), so a read-only viewer can reuse it without a second renderer.

## What Changes

- A read-only viewer page built from the diagram webview's layout and drawing code, without the VS Code API: pan, zoom, selection, details, find (D251, D252).
- Its data is computed by a Node script when a case is added to the gallery; the page has no language server and no parser (D253).
- Addresses for diagrams and their items after `#`, so Back, Forward and bookmarks work (D254).
- One level per view with a breadcrumb, as in `add-diagram-drill-down` (#877) (D255), and the diagram outline of #876 as a text version (D256).
- Light, dark and forced colours, 44 px controls, keyboard use, no need for browser storage (D257).
- Each release's gallery keeps the viewer it was published with. Galleries up to v0.13.0 stay as they are, without a viewer (D258). No requests to other sites, and a size limit (D259).
- DoDAF and requirements documents stay on the case page and are not shown in the viewer (D258).

## Capabilities

### New Capabilities
- `web-viewer`: the read-only diagram viewer of the gallery, its data, links, levels, outline, appearance, versions and size.

## Impact

- New `src/webview/viewer/`, `scripts/viewer-data.ts` and `scripts/gallery-viewer.ts`; changes in `scripts/gallery-build.ts`, `test/support/model.ts` and `docs/acceptance.md`. The release workflow does not change. Playwright becomes a dev dependency for the page test.
- The repository grows by the bundle (about 1.7 MB) and the data of each new gallery release.
- The shared drawing modules and the editor's behaviour do not change.
- Depends on `add-diagram-drill-down` and `add-accessibility-requirements` for levels and outline; the other parts can be built before them.
- Decisions D251 to D259. Milestone v0.14.0. Fixes #593.

## For the maintainer

CLAUDE.md says "The VS Code extension is the only user interface." The published viewer page is a second place where a person looks at diagrams. Proposed sentence to add after it: "The one exception is the read-only diagram viewer in the published acceptance gallery, which reuses the webview's layout and drawing code and offers nothing the extension does not." This change does not edit CLAUDE.md.

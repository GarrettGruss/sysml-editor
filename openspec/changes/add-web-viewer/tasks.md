# Tasks

Each numbered group is sized for one agent PR and names the files it touches. Groups 1 and 2 can run in parallel; 3 depends on 1 and 2; 4 and 5 depend on 3 and do not overlap each other; 6 depends on all. Group 5 depends on `add-diagram-drill-down` (the level and breadcrumb rules) and on the outline content function of #876. Decisions D251 to D259 are in design.md.

## 1. Publish-time data (`scripts/`)
- [ ] 1.1 `scripts/viewer-data.ts`: run the `sysml` CLI on a case, build view models with `buildViewModel` over a `ModelReader` of the CLI's facts, write `viewer/manifest.json` (with `formatVersion`), `viewer/diagrams/`, `viewer/details/` chunks, level data for drill-down (D253); tests with a small fixture case
- [ ] 1.2 `viewer/outline/<id>.json` from the content function of #876 (`src/diagram/` neighbour of `describe.ts`, no `vscode`)

## 2. Viewer bundle (`src/webview/viewer/`, `esbuild.mjs`)
- [ ] 2.1 `src/webview/viewer/main.ts` entry: load manifest and a diagram, draw with `layoutDiagram` and `buildSvg`, pan, zoom, fit, selection, find (D251, D252); `esbuild.mjs` target `dist/viewer/viewer.js`; test that the output contains no `acquireVsCodeApi` or `vscode`
- [ ] 2.2 `src/webview/viewer/details.ts` and `viewer.css`: details panel, theme variables mapped to the names `diagram.css` reads, light, dark and forced colours, 44 px controls, keyboard and focus (D257)

## 3. Addresses and shell (`src/webview/viewer/`)
- [ ] 3.1 `router.ts`: hash addresses, history entries, stale-address message with diagram list, no storage access without guard (D254, D257); `index.html` template with the CSP meta tag (D259); tests including storage that throws

## 4. Gallery integration (`scripts/gallery-build.ts`, `scripts/gallery-lib.ts`, `.github/workflows/release.yml`)
- [ ] 4.1 `gallery-build` copies `docs/gallery/<v>/viewer/` bundle and per-case `viewer/` data unchanged, links diagrams from case pages and report images to the viewer, writes nothing new for old versions (D258); `scripts/gallery-viewer.ts` to build and freeze a version's bundle into `docs/gallery/<v>/viewer/`
- [ ] 4.2 `release.yml` runs the viewer data check before deploy; test that two builds of the same release give identical files and that an older release folder is unchanged

## 5. Levels and outline (`src/webview/viewer/`) , after `add-diagram-drill-down`
- [ ] 5.1 `levels.ts`: Open inside, Go up, marker, chooser, breadcrumb from the manifest's level data, definition fallback for usages, details-only for elements with no diagram (D255)
- [ ] 5.2 `outline.ts`: the outline list beside or below the drawing, selection both ways, keyboard order (D256)

## 6. Budget, requests, docs
- [ ] 6.1 Size budget test and request-interceptor test (no other origin, no `eval`) in `src/webview/viewer/*.test.ts` (D259); record the measured sizes in the PR
- [ ] 6.2 README and `docs/acceptance.md` (how a gallery release gets its viewer), architecture model regeneration (`architecture/physical/`, `architecture/.sysml/ids.json`, `architecture/allocations.sysml`)

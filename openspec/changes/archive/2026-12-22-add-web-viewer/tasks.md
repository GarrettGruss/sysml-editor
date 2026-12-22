# Tasks

Each numbered group is one agent PR and names the files it touches. Do them in the stated order. Group 5 needs `add-diagram-drill-down` group 1 (`src/diagram/inside.ts`), group 6 needs `add-accessibility-requirements` group 4 (`src/diagram/outline.ts`); 5 and 6 do not depend on each other. Decisions D251 to D259 are in design.md. Every PR regenerates `architecture/physical/` and `architecture/.sysml/ids.json`, with new modules allocated in `architecture/allocations.sysml`.

## 1. Data script (`scripts/`)
- [x] 1.1 Move the code that turns `sysml model documents` into a `ServerIndex` from `test/support/model.ts` to a module both use
- [x] 1.2 `scripts/viewer-data.ts`: manifest, view models, details, sizes, errors (D253); tests on a small case, with an allocation line, a version 1 file and two equal runs

## 2. Drawing page (`src/webview/viewer/`, `scripts/gallery-viewer.ts`)
- [x] 2.1 `main.ts`, `view.ts`: load a manifest and a diagram, draw, pan, zoom, fit (D251, D252); `scripts/gallery-viewer.ts` builds the page into a given folder, not into `dist/` (D258)
- [x] 2.2 `index.html`, `viewer.css`: themes, forced colours, CSP, the static line (D257, D259); tests for the variables, the bundle content and the size

## 3. Selection, details, find and addresses (`src/webview/viewer/`)
- [x] 3.1 `select.ts`, `details.ts`: selection by pointer and keyboard, details panel, find (D252)
- [x] 3.2 `router.ts`: addresses, history, unknown links, list of diagrams (D254); tests, also with storage that throws

## 4. Gallery (`scripts/`, `test/gallery/`, `docs/acceptance.md`)
- [x] 4.1 `gallery-viewer.ts <version>` writes to `docs/gallery/<version>/viewer/`; `gallery-build.ts` copies the viewer and links it (D258)
- [x] 4.2 Tests: pages of versions without viewer data unchanged, error when the bundle is missing, two equal builds
- [x] 4.3 Steps for a release in `docs/acceptance.md`

## 5. Levels (`src/webview/viewer/levels.ts`, `scripts/viewer-data.ts`)
- [x] 5.1 Level data in the manifest from `insideCandidates`, `pathOf` and `parentOf` of `src/diagram/inside.ts` (D255)
- [x] 5.2 Marker, Open inside, Go up, chooser, breadcrumb; tests

## 6. Outline (`src/webview/viewer/outline.ts`)
- [x] 6.1 The list, selection both ways, order and names (D256); tests

## 7. Page test and docs
- [x] 7.1 Test of the built page in headless Chromium (Playwright as a new dev dependency, run in CI): no other origin, keyboard only, forced colours, 44 px controls, a touch size (D257, D259)
- [x] 7.2 (README and docs/acceptance.md; the repo has no CHANGELOG, PR titles are the changelog) README and CHANGELOG

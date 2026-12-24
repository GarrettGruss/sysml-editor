# Agent acceptance testing

An acceptance run checks that agents can design a DoDAF 2.02 model from a starting point (a one-line prompt, a writeup or a CONOPS) using the editor's MCP tools, then generate the document with `sysml_dodaf_generate`. Scores are information only. Human review of the built models is required only before the deploy branch is merged into `main`.

Everything runs with VS Code open on each run's workspace. There is no standalone mode.

## Cases

A case is a GitHub issue made from the template `Agent acceptance case` (label `acceptance`), or a folder under `test/acceptance/cases/` with `case.md` (starting input, must-contain list, runs, models) and optional source files. `fixtures/` is read-only, so cases do not live there. Seeds: `one-liner`, `one-page-writeup`.

## Running a case

In your own interactive Claude Code session, in this repository, ask the lead to use the maintainer skill `.claude/skills/sysml-acceptance`, for example:

    Use the sysml-acceptance skill on issue #<n>
    Use the sysml-acceptance skill on test/acceptance/cases/one-liner

The lead sets up one workspace folder per run (with `INPUT.md` and a seed `model.sysml` holding `package Model;`, because the extension activates only on a folder with a `.sysml` file), starts one VS Code per run with `npx tsx test/acceptance/launch-host.ts <runFolder>` (after `npm run build`; it holds the machine-wide VS Code lock, so only one runs at a time, which matters on a 7 GB WSL machine) and stops it with `npx tsx test/acceptance/launch-host.ts --stop <pid>`, dispatches a builder subagent that never sees the must-contain list, then a grader subagent, and publishes. It then files each deficiency as a bug issue, fixes it on the deploy branch and runs the case again, until the builder and grader report none. You review the final run before merging the deploy branch into `main`; the acceptance issue closes on your verdict.

The skill is not run by a GitHub Action: subscription terms forbid automated, non-human access except through an API key. A label-restricted CI variant using an API key or Vertex/Bedrock workload identity federation is possible later and is out of scope.

The host window is titled `ACCEPTANCE HOST` (do not close it by hand); `--headless` forces xvfb-run, and the launcher records the folder in `~/.sysml-editor/acceptance-target` so the bridge prefers it when several editors are live. Builders run at high or xhigh effort (seeds use `sonnet, high`); the grader uses `opus, low`.

Acceptance hosts run with sysml.agent.uiControl on, by maintainer decision on 2026-11-30, so builders can run UI commands such as Add DoDAF Library; the profile is discarded after the run.

## Scoring layers

1. Deterministic, by `npx tsx test/acceptance/grade-cli.ts <workspace> [docFolder]` (set `SYSML_LIBRARY` to the built `dist/sysml.library` for name resolution): files parse, zero unresolved names, all 17 views with non-empty sections in the generated document (found by its first-line marker), every link and image resolves and is non-empty. The grader also calls `sysml_validate` and reads the gap count from `sysml_dodaf_generate` with `plan: true`.
2. Coverage: the grader looks up each must-contain item with `sysml_get_element_tree`, `sysml_get_element` and `sysml_read_requirements_document`, and records found, partly found or missing with the element path.
3. Rubric judge: traceability to the source, decomposition sanity, cross-view consistency, each 0 to 5 with a reason.

## Publication

The lead posts one issue comment with the score table, medians, gaps and deficiencies, the extension commit and the versions of the `sysml-*` skills, and commits artifacts to branch `acceptance/<issue>-<date>` (never merged).

## Gallery

The final step of a version's acceptance copies the median run into `docs/gallery/<version>/<case>/` through a PR into the deploy branch:

    npx tsx scripts/gallery-add.ts <version> <case> <runDir> <reportPath>

It copies `report.md`, the model (`.sysml`, `.sysmld`) and the generated document with its `images/*.svg` (from `<runDir>/docs/dodaf`). It refuses a document with no SVG images (the headless CLI cannot draw them; use a VS Code run) or one that links missing images. The raw per-run records stay on the `acceptance/<case>-<date>` branches.

For a version with a diagram viewer (v0.14.0 on), the same PR also adds the viewer and the data it reads. The release job has no `sysml` binary and no `npm ci`, so all of it is prepared and committed here, after `gallery-add` and from the repository root (`<version>` without the `v`, `<runDir>` the same folder as above):

    npm ci
    cargo build -p sysml-cli
    npx tsx scripts/viewer-data.ts <runDir> docs/gallery/<version>/<case>
    npx tsx scripts/gallery-viewer.ts <version>

`viewer-data` writes `<case>/viewer/` (manifest, view models, details) from the run folder with its `.sysml/ids.json`; it stops and names the file when a diagram cannot be built. Without that ID file the allocation lines are missing, so do not run it on the copy in `docs/gallery`. `gallery-viewer` writes `<version>/viewer/` (`index.html`, `viewer.js`, `viewer.css`). Then build the gallery as the release job does and look at it over HTTP:

    npx tsx scripts/gallery-build.ts /tmp/gallery-site
    python3 -m http.server --directory /tmp/gallery-site 8000

Open `http://localhost:8000/`, the case, and a diagram from its list; the outline beside the drawing lists the same items for keyboard and screen reader users. `npm run test:page` checks the built page in a browser (see the README). Commit `docs/gallery/<version>/` whole (`git status --ignored docs/gallery` must list nothing as ignored). `gallery-build` copies the viewer and adds a "Diagrams" list to each case page that has data, and stops with an error when a case has data but its version has no viewer, or when a file named in the manifest is missing; `npm test` builds the gallery too, so CI finds this in the PR and not at the release. Earlier versions have no viewer data and are never given any: their pages stay byte for byte as they were. A published viewer and its data are never rebuilt.

Links into the viewer are `<version>/viewer/index.html#/<case>/<diagram>/<item>`. `<diagram>` is the path of the `.sysmld` file and `<item>` a key inside that file (such as `n2`), not an element ID. If a case is built again from another run, a diagram may be gone and a key may mean another element, and nothing warns the reader about the second. This is why a released version stays as it is; before the release, do not share links to items.

Size: the v0.12.0 architecture case (194 diagrams) gives 4.8 MB of viewer data, and the viewer itself is about 1.6 MB. GitHub Pages allows 1 GB for the whole site, which holds all versions.

On the `v*` tag, the Release workflow runs `npx tsx scripts/gallery-build.ts <outDir>` and deploys the static site to GitHub Pages (release index, one page per case with the rendered document, report and downloads, and a score trend across releases). An empty `docs/gallery/` builds and deploys nothing. Pages must be enabled with source "GitHub Actions" in the repository settings.

Expected `report.md` format for the trend: a Markdown table whose header's first cell is `Metric` (first such table wins), one row per metric, a numeric `Median` column (else the last numeric cell of the row is used):

    | Metric | Run 1 | Run 2 | Median |
    |---|---|---|---|
    | Traceability | 3 | 5 | 4 |

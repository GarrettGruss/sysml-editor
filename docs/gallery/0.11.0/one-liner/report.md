# One-liner acceptance, v0.11.0

Starting input: "Design a DoDAF 2.02 architecture for an emergency dispatch system that takes 911 calls and sends responders to incidents."

Builder sonnet high (CLI only, text-first, Rust core), grader opus low. The editor host ran on deploy/v0.11.0. New for v0.11.0: the builder set the folder up as a project (`sysml init`, `sysml add dodaf`, `sysml lock`, `sysml sync --locked`) with the DoDAF library only as a dependency, then exported a `.kpar` and imported it into a new folder.

## Run 1 (3f50543)
Generate refused: the `dodaf` dependency was invisible to `check`, `query` and generate (#704). Document only after copying the library in; not graded.

## Run 2 (44188ec, with #705)
Checks and plan resolved the dependency; live generate in the extension still refused (extension index dropped dependency documents). Not graded.

## Run 3 (63e8495, with #707)
- grade-cli 5/5 (parses, unresolved-zero, views-17, links-resolve, sv1-structure); `check --strict` and `check --dodaf --strict` 0 errors, 0 warnings; validate 0 problems; plan gaps 0.
- Must-contain: 10 found, 0 partly, 0 missing (incident report reaches the dispatcher through a call taker).
- Manifest: `sysml.toml` with `dodaf = "^2.2.0"`, `sysml.lock`, `sync --locked` up to date, no DoDAF copy in the workspace; `.kpar` export and import, imported copy 0 errors, 0 warnings.
- REQ-2 "within 60 s (TBR) after the call is answered"; REQ-3/REQ-4 sub-budgets 30 s and 5 s (TBR) derived from REQ-2; REQ-1 10 s (TBR); REQ-5 20 (TBR) simultaneous calls; no TBDs.
- 10 SVG diagrams linked from the document; AV-1, CV-1, SV-5a filled; StdV-1 empty by comment.
- Builder: about 30 `sysml` CLI calls, no MCP, no errors.
- Grader deficiencies: flow `incidentCreated` carries IncidentRecord where OV-5b carries CallData; status report has no SV-4 function; no caller-side system for SV-2; exchanges written as both flow and message; plan needs an explicit `root`; plan lists 18 entries (SV-1 has two diagrams).

| Metric | Run 3 | Median |
|---|---|---|
| Traceability | 5 | 5 |
| Decomposition | 4 | 4 |
| Cross-view | 4 | 4 |

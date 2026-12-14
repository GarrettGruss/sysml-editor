# One-liner acceptance, v0.10.0

Starting input: "Design a DoDAF 2.02 architecture for an emergency dispatch system that takes 911 calls and sends responders to incidents."

Builder sonnet high (CLI only, text-first, `sysml.core` = rust default), grader opus low. The editor host ran on deploy/v0.10.0.

## Run 1 (221aeb1)
Blocked: every new-file create through the live server was refused (#664). No document.

## Run 2 (ee3215b)
Document and 10 diagrams written, no images drawn from the CLI; regenerate refused (#668).

## Run 3 (4c60d4c)
Images drawn; AV-1, CV-1 and SV-5a tables empty, false derivation gap, plan stale after a write (#670).

## Run 4 (a8ae20b)
- grade-cli 5/5 (parses, unresolved-zero, views-17, links-resolve, sv1-structure); validate 0 errors, 0 warnings; plan gaps 0; generate gaps 0.
- Must-contain: 10 found, 0 partly, 0 missing (incident report reaches the dispatcher through a call taker).
- REQ-1 "within 60 s (TBR) after the call taker answers the call"; REQ-2..4 sub-budgets 20/10/5 s (TBR) derived from REQ-1; REQ-5 20 (TBR) simultaneous calls; no TBDs.
- 10 SVG diagrams linked from the document; AV-1, CV-1, SV-5a filled; StdV-1 empty by comment.
- Builder: 11 `sysml` CLI calls, no MCP, no errors.
- Grader deficiencies: status report exchange has no producing activity/function; caller-to-system exchange absent from SV-2; CV-2 is a taxonomy; REQ-1 satisfied by the abstract parent system; no performer-to-system allocation.

| Metric | Run 4 | Median |
|---|---|---|
| Traceability | 5 | 5 |
| Decomposition | 4 | 4 |
| Cross-view | 4 | 4 |

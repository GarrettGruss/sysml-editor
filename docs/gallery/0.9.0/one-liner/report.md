## Run 5

Deploy/v0.9.0 commit 0fc6ef3 (after #603 skill fixes, #604). Builder sonnet high, grader opus low. Output in `run5/`.

- grade-cli 5/5, validate 0 diagnostics, plan gaps 0.
- Must-contain: 8 found, 2 partly, 0 missing. Partly: capability names differ from the case wording, meaning matches.
- End-to-end requirement REQ-2 "within 60 s (TBR) after the call taker answers" found.
- Requirements: 5, all "shall", all (TBR) with rationale; no TBDs.
- Scores: traceability 5, decomposition 4, cross-view 5.
- Builder: about 125 `sysml` CLI calls and 5 MCP calls; no tool errors.

## Five-run summary

| Metric | Run 1 | Run 2 | Run 3 | Run 4 | Run 5 | Median |
|---|---|---|---|---|---|---|
| Traceability | 4 | 4 | 4 | 4 | 5 | 4 |
| Decomposition | 4 | 4 | 4 | 5 | 4 | 4 |
| Cross-view | 4 | 5 | 4 | 4 | 5 | 4 |

Commits: run 2 4e2db33, run 3 3c9fa3e, run 4 8bba71a, run 5 0fc6ef3.

# Tasks

## 1. Instrument the phases

- [x] 1.1 Add a `vscode`-free phase timer and log `model_ms`, `resolve_ms`, `layout_ms`, `webview_ms` and `total_ms` on `diagram.open webview-ready`; the webview `ready` message carries the layout time; unit test for the line format and that the phases sum to `total_ms`
- [x] 1.2 Reproduce #395 (20 nodes, no stored positions, about 700 elements) and record which phase dominates

## 2. Fix the slow phase

- [x] 2.1 Fix the dominant phase found in 1.2 until a 100-node diagram with a parsed model opens within 500 ms (Result: no phase of the open path is slow in a clean VS Code, so no code fix; the log now shows host lag and visibility so a slow open in a busy host is explained)
- [x] 2.2 Re-measure the 20-node case from #395 and record the new `total_ms` in the PR

## 3. Regression test

- [x] 3.1 Add the budget test from D105 for a 20-node diagram with no stored positions and a 100-node diagram; it fails if `total_ms` exceeds 500
- [x] 3.2 Add a test that the debug log shows the per-phase breakdown and `total_ms`

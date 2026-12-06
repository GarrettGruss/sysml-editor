# Performance budgets

Measured on a WSL2 development machine (Node 22, 2 vitest workers). The unit tests run under `npm test` without VS Code and fail when a budget is broken; the times are printed with `npx vitest run <file> --silent=false`.

| What | Test | Budget | Recorded |
|---|---|---|---|
| About 10 MB, 150,000 elements over 50 files: parse and index once | `src/model/scale-large.test.ts` | under 20 s | about 3.5 s |
| Edit: re-parse one file of that model | same | under 1 s | about 60 ms |
| Name lookup, tree search (`buildElementFilter`) on that model | same | incremental, no budget asserted | 0.1 ms, 70 to 120 ms |
| 1,000-element diagram: resolve and view model (host side) | `src/diagram/large-diagram.test.ts` | under 1.5 s | about 10 ms |
| Workspace of 2,000 diagrams: stored and listed without parsing any | `src/diagram/lazy-index.test.ts` | under 0.5 s | about 2 ms; parsing all on demand about 6 ms |
| Diagram of up to 100 nodes, model parsed: ready and drawn | `test/integration/open-budget.ts` | 500 ms (750 ms on hosted CI) | 100 nodes: ready about 225 ms, drawn about 380 ms |
| 1,000-node diagram drawn in the webview | `test/integration/open-budget.ts` | under 10 s, off-screen nodes culled | opens ready in about 370 ms, drawn in about 640 ms; culling confirmed when zoomed in |

## How the limits are kept

- A diagram of 300 nodes or more draws only the nodes near the visible area (`src/webview/diagram/cull.ts`); pan and zoom update the set. Hit testing uses the scene, so culling never changes what can be selected.
- Diagram files are read at start but parsed only when their content is needed (`DiagramFileIndex.setLazy`): listing 2,000 diagrams parses none of them. "Shown In" and "Show in Diagram" parse each file once.
- Diagnostics from the specification rules run on the idle pass, off the open path.

## Diagram open time (D104 to D106)

The open budget is unchanged. Comparing the phases of `open budget: 100 nodes` on the commit that added the budget (60f60b8) and on the v0.8.0 tip showed the same shape: model 0 ms, resolve 2 to 6 ms, layout about 77 ms, render about 25 ms, and a webview start of about 200 ms (the 1.7 MB bundle, mostly the layout engine). The v0.8.0 features add 1 to 2 percent to the bundle and 10 to 25 ms to the webview start on this machine. The hosted-runner failure of that test (run 47637782813) shows every phase about twice as slow, webview start 504 ms against 210 ms, and the same code passes on the next run, so it was a slow runner and not a code regression.

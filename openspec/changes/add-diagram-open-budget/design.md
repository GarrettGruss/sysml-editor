# Design

## Context

Opening a diagram logs `diagram.open start` and, when the webview reports ready, `diagram.open webview-ready ... total_ms=N` (#350). Issue #395 measured 6,602 ms for a 20-node diagram with no stored positions, so it auto-lays out on open. The open path waits for the model, resolves the diagram's `root` and `sources` against the index, sends the diagram to the webview (which lays it out and draws it), and receives `ready`. Decision numbers continue after D103.

## Goals / Non-Goals

**Goals:**
- Make the slow phase visible in the debug log.
- Hold 500 ms for up to 100 nodes with the model already parsed, and keep it held with a test.

**Non-Goals:**
- Parse or warm-up speed (#357), SysON-scale models (#392), and render speed beyond the budget (#296).

## Decisions

### D104: Phase timing in the debug log
The open path records a monotonic timestamp at each boundary and logs one line per open when the webview is ready: `diagram.open webview-ready id=.. file=.. model_ms=.. resolve_ms=.. layout_ms=.. webview_ms=.. total_ms=..`. The phases are: model ready (open request until the model index is available for the diagram's sources), resolved (diagram resolved against the index), layout (automatic layout in the webview, reported in its `ready` message), webview ready (remaining time to `ready`). The phases sum to `total_ms`. The timing helper is `vscode`-free so it can be unit tested; the existing `diagram.open start` and `total_ms` stay.

Implementation note: the webview posts `ready` before it lays out (so a set-up error is reported), so `ready` cannot carry the layout time. The line carries `model_ms`, `resolve_ms`, `post_ms`, `webview_ms`, `total_ms`, `lag_ms` (longest event-loop delay in the extension host while the open was pending) and `visible`; the webview's `rendered` message follows the first drawing and is logged as `diagram.open rendered layout_ms render_ms total_ms`.

### D105: How the budget is measured in an automated test
A test builds a workspace in memory with a 20-node diagram without stored positions and a 100-node diagram, parses the model first, then times the open from the open request to the `ready` message, using the same timing helper as D104 so the test and the log agree. The host-side phases (model ready, resolved) are asserted in a Vitest unit test without `vscode`. Layout and webview ready run in the existing webview test environment, or in an integration test under `@vscode/test-electron` if the layout cannot run without a browser. The assertion is `total_ms <= 500`, with a warm-up open discarded and the median of three runs used to cut noise. Integration runs are serialised.

### D106: What "model already parsed" means
The sources of the diagram are indexed and the index revision is current at the open request: no parse, warm-up or index rebuild is pending for them. Time spent waiting for the parse is outside the budget and is reported as `model_ms` so it stays visible. If a pending parse makes `model_ms` large, that is a warm-up problem (#357), not an open-path one.

## Risks / Trade-offs

- A wall-clock threshold can be flaky on a slow CI machine. The median of three runs and the logged phases keep a failure explainable; the threshold stays 500 ms.
- The fix depends on which phase is slow; if it is layout, the fix stays in the webview.

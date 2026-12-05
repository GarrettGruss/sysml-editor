## Why

Opening a `.sysmld` diagram can be slow with no visible cause. In #395 a 20-node general diagram with no edges and no stored positions took 6,602 ms from `diagram.open start` to `diagram.open webview-ready`, in a workspace of 10 `.sysml` files (about 700 elements). At that size rendering cannot be the cost (#296 brought a 72-node `buildSvg` to about 0.6 s), so the time is in the open path. The `total_ms` logged since #350 shows the total but not which phase is slow, and nothing checks it in CI.

## What Changes

- The debug log reports a per-phase breakdown on open: model ready, diagram resolved, layout, webview ready, plus `total_ms`.
- The slow phase or phases are found from that breakdown and fixed.
- A diagram of up to 100 nodes whose model is already parsed opens within 500 ms, checked by an automated test.

## Capabilities

### Modified Capabilities
- `diagram-editor`: a diagram open time requirement.

## Impact

- Touches the open path in `src/diagram/diagram-editor.ts`, resolution and layout in `src/diagram/`, and the debug log. Serialization and resolution stay `vscode`-free; layout stays in the webview (no second renderer in the host).
- Related: #296 (render time), #357 (warm-up), #392 (SysON-scale performance).
- Decisions D104 to D106. Source issue: #395.

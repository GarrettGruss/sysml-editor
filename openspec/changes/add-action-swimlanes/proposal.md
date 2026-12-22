## Why

An Action Flow view does not show which part performs each action. In the v0.12.0 architecture model, builders coloured the steps of 15 flow views by performer and wrote a colour legend into the frame; colours did not even show in the editor (#791). SysML v2 defines swimlanes for this. Separately, a general view that shows a variation with its variants, or an occurrence with its time slices and snapshots, draws no line or compartment that ties them together (#865).

## What Changes

- Action Flow views can show swimlanes: one lane per performing part, side by side, each holding its performer's actions; a per-diagram setting and tool arguments turn them on and off (D222 to D226).
- A swimlane is a layout group of the `add-layout-groups` change with a visible header, so both features share one mechanism: group storage, ELK compound mapping and the router for lines across borders (D222).
- Notation for variation and variant, and for time slice, snapshot and the portion relationship, taken from the graphical BNF; what the standard leaves open is listed (D227, D228).
- A static mockup `docs/mockups/swimlanes.html` (one flow, three performers, before and after).

## Capabilities

### New Capabilities
- `diagram-swimlanes`: swimlanes in Action Flow views; variant and time slice notation.

## Impact

- `src/webview/diagram/layout.ts` and `renderer.ts` (lanes via groups), `src/diagram/agent/diagram-tools.ts` and `crates/sysml-core/src/tools/diagram_tools.rs` (arguments), `crates/sysml-core/src/diagram/` (style key), the diagram view model (variant and portion lines), `docs/diagram-format.md`, `docs/mockups/`.
- Depends on `add-layout-groups` (groups with `hull: "header"`, group layout `lanes`); tasks that need it say so.
- Decisions D222 to D229. Milestone v0.14.0. Fixes #791 and #865.

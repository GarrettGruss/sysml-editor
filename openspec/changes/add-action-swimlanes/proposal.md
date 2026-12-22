## Why

An Action Flow view does not show which part performs each action. In the v0.12.0 architecture model, builders coloured the steps of 15 flow views by performer and explained the colours in the frame (#791). SysML v2 has swimlanes for this. Also, a general view that shows a variation with its variants, or an occurrence with its time slices and snapshots, draws nothing that ties them together (#865), although the standard has a symbol for both.

## What Changes

- Action Flow views can show swimlanes: one lane per performer, taken from the model (D222 to D224). Dragging an action to another lane does not change the model (D225).
- Swimlanes are on for new Action Flow views with 2 to 6 performers (TBR) and can be turned on or off for any flow from the editor, the tools and the diagram list (D226).
- Variants: a `variants` compartment and the variant membership line of the standard (D227).
- Time slices and snapshots: their compartments and the portion line of the standard (D228).

## Capabilities

### New Capabilities
- `diagram-swimlanes`: swimlanes in Action Flow views; variant, time slice and snapshot notation.

## Impact

- Webview: new `swimlanes.ts`; `layout.ts`, `svg.ts`, `interaction.ts`, `legend.ts`.
- Extension host: `view-model.ts`, `create.ts`, `agent/diagram-tools.ts`, a command and a toolbar button.
- Rust: `crates/sysml-core/src/tools/diagram_model.rs` and `diagram_tools.rs`, with parity goldens.
- `docs/diagram-format.md`, the `sysml-modeling` skill, `docs/mockups/swimlanes.html`.
- Swimlanes need groups 6 and 7 of `add-layout-groups` (levels and lines across them). The notation of #865 needs nothing.
- Decisions D222 to D229. Milestone v0.14.0. Fixes #791 and #865.

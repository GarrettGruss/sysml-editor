# Readability bar

A diagram meets the bar when all of these hold, measured on the saved file (or the open diagram, which must equal the saved file) with `sysml_read_diagram`:

1. Every node and line is resolved (`unresolved` is empty) and the diagram is saved.
2. At most 10 line crossings (`crossings.count`). A state machine may exceed 10 only with a written reason in the diagram's frame legend (TBR: at most 20).
3. No line and no label lies outside the diagram's frame or outside the canvas extent of the nodes plus 40 px.
4. No line passes through a node it does not start or end on.
5. No two nodes overlap; no label overlaps a node.
6. Every node of `elements` in `diagrams.json` is drawn (none dropped by layout) and no other element is.
7. Sequence diagrams: lifelines in the order of first message, no message line crossing another lifeline's box.

Size is not part of the bar. Record it: nodes per view, and how many of the 30 diagrams have more than 20 nodes (TBR cap, change `add-layout-groups` D219).

The count in step 2 is the one the editor reports. On v0.13.0 that is `crossings.count` of `sysml_read_diagram` for a diagram the editor has open (`measuredWhileOpen: true`).

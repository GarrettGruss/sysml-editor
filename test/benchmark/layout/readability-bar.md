# Readability bar

A diagram meets the bar when its saved file meets all of these:

1. It shows every element of its `elements` list and no other. The diagram's root may also be drawn.
2. It draws every line of its `lines` list and no other. Every node and line resolves to a model element.
3. The position and size of every node are saved in the file (a sequence diagram has none to save).
4. At most 10 line crossings.
5. No line passes through a node that it does not start or end on, other than a node that contains one of its ends.
6. No two nodes overlap, other than a node and the nodes inside it.
7. No line label overlaps a node, other than one that contains the label.
8. No line and no label lies more than 40 px outside the area covered by the nodes.

Rules 5 and 7 do not apply to sequence diagrams. Differences of up to 5 px do not count in rules 5 to 7.

# SysON parity acceptance, v0.13.0

Starting input: a DoDAF 2.02 architecture for an emergency dispatch system, plus 14 numbered tasks that exercise the editor: action flow, state machine, ports and interfaces, variation, expressions, requirement parts, use cases, duplicate, delete with impact, visibility, a deliberate rule violation, queries, selections and diagram styling. The case is `test/acceptance/cases/syson-parity/case.md` (43 must-contain items).

Builder Sonnet, high effort, text first, in VS Code with the Rust core. Grader Opus, low effort, working only from the model, the diagram files and the tools. The model and document published here are from final run 2.

**Result: both final runs meet the pass threshold.**

| Metric | Final run 1 | Final run 2 | Median |
|---|---|---|---|
| Must-contain found (of 43) | 42 | 43 | 42.5 |
| Must-contain partly | 1 | 0 | 0.5 |
| Must-contain missing | 0 | 0 | 0 |
| DoDAF gaps | 0 | 0 | 0 |
| Traceability | 5 | 5 | 5 |
| Decomposition | 4 | 4 | 4 |
| Cross-view | 4 | 4 | 4 |
| Construct fidelity | 4 | 4 | 4 |
| Diagram evidence | 4 | 4 | 4 |
| Tool agreement | 4 | 5 | 4.5 |
| Largest diagram (nodes) | 13 | 16 | 14.5 |

All deterministic checks pass in both runs: the files parse, nothing is unresolved, the document has its 17 views, every link resolves and the linked diagrams parse. The only problem `sysml check` reports is the rule violation the case asks for (`validateMultiplicityBounds` in the RuleCheck package).

## All runs

Six runs were made while the defects they found were being fixed. Only the final two count.

| Run | Build | Found / partly / missing | Construct fidelity | Threshold |
|---|---|---|---|---|
| 1 | 1e8a54d0 | 39 / 4 / 0 | 4 | not used: defects open |
| 2 | 1e8a54d0 | 42 / 1 / 0 | 4 | not used: defects open |
| Rerun 1 | 15e80694 | 42 / 1 / 0 | 3 | not met |
| Rerun 2 | 15e80694 | 40 / 3 / 0 | 3 | not met |
| Final run 1 | b1c700e2 | 42 / 1 / 0 | 4 | met |
| Final run 2 | b1c700e2 | 43 / 0 / 0 | 4 | met |

The final runs differ from the earlier ones in more than the fixes. The modelling guide gained advice on constraints and interfaces, and the builder was asked to review its own model once before finishing.

## What is not perfect in the published model

- The requirement's own time and location features are not bound to a call, and the 90-second limit has no unit.
- The dispatcher appears as two unrelated usages.
- Variants have no line to their variation (#865), and a binding line runs through a port label (#873).
- The SV-1 structure diagram is busy. In the HandleCall flow, the lines into and out of the merge overlap.
- `Ambulance_copy` is there because the case asks for a duplicate that keeps its given name.

## Defects found and fixed in v0.13.0

- #853 to #858: deleting an element left it on closed diagrams, selections were not recorded, requirement views returned no rows, DoDAF checks covered untagged packages, and several diagram tool gaps.
- #871: an unknown member in an expression was accepted silently.
- #872: clicking a selected requirement was not recorded, and matrix rows had no text. The text half was still missing in both final runs and is fixed after them (#894).
- #874: tools edited old text after an agent wrote the file.
- #886: the open editor lost lines between files after one of them changed.

## Open for v0.14.0

#862, #865, #873, #887, #888, #889, #892, #895 and #896.

Skills: sysml-modeling e4d9b5a6, sysml-dodaf daaa18b7.

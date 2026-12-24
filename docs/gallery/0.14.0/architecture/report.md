# v0.14.0 acceptance: architecture of this repository, built again from nothing

Case: `test/acceptance/cases/architecture/case.md`. The run repeats the v0.12.0 exercise (#591): the logical and physical decomposition of this repository and the mapping of its requirements. The builders started from an empty `architecture/` and did not see the old model. The result replaces it and is checked in CI.

**Start here:** the diagram [*What the SysML Editor is*](../viewer/index.html#/architecture/context%2Fc0-what-it-is) (`context/c0-what-it-is`), first in the list of the viewer. Everything else is reached from it with Open Inside.

## Result

| Metric | v0.12.0 | v0.14.0 |
|---|---:|---:|
| Completeness | 5 | 5 |
| Decomposition | 5 | 4.5 |
| Interface consistency | 5 | 4.5 |
| Functions and their place in the code | – | 4.5 |
| User flows, truth | – | 4.5 |
| State machines | – | 5 |
| Requirements completeness | 5 | 5 |
| Requirements satisfaction | 4.5 | 5 |
| Diagram readability | 4 | 4 |
| Diagram navigation | – | 4.5 |
| Clear to a newcomer | – | 4.5 |

Graded by independent Opus agents in several rounds: structure (3 rounds), requirements (3), flows and states (4), diagrams (2). The graders differ from v0.12.0 and were asked to be stricter, so equal numbers do not mean equal quality; the counts below compare directly.

| | v0.12.0 | v0.14.0 |
|---|---:|---:|
| Subsystems / components | 11 / 155 | 11 / 110 |
| Functions, each with its place in the code | 183 | 666 |
| User flows (action flow with lanes) | 15 | 58 |
| Steps in them | 196 | 654 |
| Requirements (with the 23 constraints of CLAUDE.md) / acceptance criteria | 303 / 525 | 515 / 831 |
| `satisfy` links (70 of the 979 are derived sums per subsystem) | 684 | 979 |
| Inventory entries (CLI, agent tools, VS Code, LSP, page messages, formats) | 288 | 475 |
| Allocations to code | 818 | 1514 |
| Diagrams | 194 | 281 |
| Diagrams with more than 20 elements (old model as of v0.13.0) | 37 of 178 | **0** |
| Largest diagram (elements) | 30 | 18 |

## Diagrams: the point the maintainer raised

"Some VERY large diagrams and is difficult to follow" was the verdict on v0.12.0. This time each diagram answers one question, none has more than 18 elements, and a detail is a diagram of its own behind the box that opens it.

- All 281 diagrams were drawn by **one command in 2 minutes 31 seconds**; all met the readability bar at the first attempt. Nobody moved a box.
- In v0.12.0 the diagrams took about 45 % of the agents' time. Here they took 14 %: 76 minutes of planning what to show, 7 minutes of grading.
- A person who knows nothing of the product can answer six questions from the first page by drill-down in 0 to 4 steps (who uses it, which programs run where, what happens on a rename, which code draws a line, what is required about the keyboard, what an agent needs without VS Code).

## Mechanical checks

- `sysml check --strict`: 89 files, 0 errors, 0 warnings
- `sysml physical extract --check`: up to date (6532 elements)
- `sysml physical check`: 0 errors, 0 warnings (every code module belongs to one component, and every dependency between components runs over an interface of the model)
- `sysml diagrams check`: 281 diagrams, 0 failing
- Every requirement and scenario of `openspec/specs` is in the model exactly once, word for word; every implemented requirement is satisfied

## What the run found in the product

The exercise is also a test of the editor. Two dress rehearsals, looked at picture by picture, found faults that no test had shown. All of these are fixed in v0.14.0:

- steps performed by parts inside an action had no lanes and partly no lines (#1009)
- names over boxes, parameters shown twice, whole paths in titles (#1011)
- names beside the wrong line (#1014); lines on top of each other or too close to tell apart (#1016)
- missing allocation lines for patterns with braces (#1015); requests drawn as replies, transitions both listed and drawn (#1017); outlines of layout groups hidden (#1019); a deleted file not written again (#1020)

The graders of the last round also found two requirements of the specification that contradicted each other (how a succession flow looks) and an attribute and a flow of the same name in the model (one line drawn twice). Both have been corrected.

Filed for later: #1013 (dashed or solid successions), #1018, #1022, #1024.

## Requirements: sample of the last round

50 `satisfy` links that had not been looked at before, 20 of them from new requirements, compared with the code: 47 right, 2 right but with a part missing, 1 wrong. The three have been corrected. About 640 of the 979 links have never been opened by a grader.

## Effort

| | Agents | Tool calls | Active time | Output tokens | New input tokens |
|---|---:|---:|---:|---:|---:|
| Model: building | 20 | 2071 | 486 min | 2.4 M | 13.3 M |
| Model: grading | 4 | 291 | 40 min | 0.2 M | 3.5 M |
| Diagrams: planning | 1 | 247 | 76 min | 0.3 M | 1.8 M |
| Diagrams: grading | 1 | 152 | 7 min | 0.04 M | 0.8 M |
| Diagrams: drawing | 0 | 1 command | 2.5 min | – | – |

Builders: Sonnet 5.5, high effort. Graders: Opus, low effort. Several agents worked at the same time; from the empty folder to the frozen model it took five hours.

## Known limits

- One requirements tree per capability is only partly there: the views show the requirements of a theme with the parts that satisfy them; containment and scenarios are in the documents.
- 42 flows are wider than 1600 px, because each person or part has a lane of its own.
- The two large state machines are crowded (20 transitions each).
- Tests are out of scope of the model (maintainer decision, 2026-12-18).

## What is in this folder

- `model/`: the project as committed in `architecture/` (without its scripts), with all diagrams
- `svg/`: every diagram as a picture
- `requirements/`: a document and a satisfaction matrix for each capability, and an overview of who satisfies what
- the interactive viewer opens the same diagrams with pan, zoom, search and drill-down

## After the grading

Changes of the review that came after the grading: the frame text moved to the top, below the title tab (#1035); the path above the canvas ends with the title of the diagram when an element has several (#1032); every compartment row and the description can be selected (#1034, with #1029 for the frame and layout groups, #1033 and #1036 for Open Inside and the quick create handles); the marker names "Open Inside" (#1031); screen readers no longer hear the internal id of a layout group (#1030); the empty notice box is gone (#1027); the file icon of `.sysmld` (#1038). The pictures, the model copy, the requirements documents and the viewer data in this folder were built again from the architecture of this branch; the graded numbers above are unchanged. The model now has 518 requirements (with the 23 constraints of CLAUDE.md) and 845 acceptance criteria, in 24 documents.

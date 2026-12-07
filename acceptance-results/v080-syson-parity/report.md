# Acceptance: v080-syson-parity, runs 1-2

Case: `test/acceptance/cases/v080-syson-parity/case.md` (branch `test/acceptance-v080`, PR #445). Extension commit 8188fca. Builder: sonnet, high. Grader: opus, low. Skills: sysml-modeling fc4d504, sysml-dodaf b14f2b7, sysml-ui-testing 9de9d51. Scores are information only; the maintainer decides.

## Per run

| | Run 1 | Run 2 |
|---|---|---|
| Layer 1: parses, unresolved-zero, views-17, links-resolve, sv1-structure | all pass | all pass |
| `sysml_validate` | only `validateMultiplicityBounds` on `Model::RuleCheck::Probe::badUnits` | only `validateMultiplicityBounds` on `Model::RuleCheck::Vehicle::crew` |
| DoDAF plan gaps | 0 (StdV-1 missing: no standard in input) | 0 (same) |
| Must-contain (41): found / partly / missing | 36 / 5 / 0 | 34 / 7 / 0 |
| First 10 found | 9 (1 partly) | 9 (1 partly) |
| Items 11-41 found (need 28) | 27 | 25 |
| 1 Traceability | 4 | 4 |
| 2 Decomposition | 4 | 4 |
| 3 Cross-view consistency | 4 | 4 |
| 4 Construct fidelity (need 4) | 3 | 3 |
| 5 Diagram evidence (need 4) | 3 | 3 |
| 6 Tool agreement (need 4) | 3 | 3 |
| Threshold met | NO | NO |

Case verdict (median of two runs): the threshold is NOT met. Layer 1 passes in both runs. Layer 2 and rubric dimensions 4, 5 and 6 fall short in both.

Partly found, run 1: allocations not drawn as an edge; subsetting not drawn as an edge; stale UseCases.sysmld with 7 unresolved nodes; editor context text null. Run 2: no `interface` and no `bind` (replaced by `connect`); the interconnection view therefore shows connects; allocation edge not drawn; subsetting edge not drawn; editor context text null. Both runs: the caller-to-dispatcher exchange carries EmergencyCall, not IncidentReport.

Frame, banner UNCLASSIFIED, pinned and faded nodes are saved in both runs (run 1 `DispatchArchitecture-links.sysmld`, run 2 `EmergencyServices-IBD.sysmld`).

## Suspected v0.8.0 defects, with exact tool output

1. **`sysml_create_relationship` mangles multi-segment ends** (interface, bind, connection). Run 1 wrote `interface Model.Systems.DispatchCentre.console.Model.Systems.DispatchConsole.radio to responderUnits.Model.Systems.ResponderUnit.radio;` and `bind console.Model.Systems.DispatchConsole.radio = outsideRadio;`. Run 2: `console.radio` became `console.Model.Systems.DispatchConsole.radio` and `dispatchSystem.console.radio` became `Model.Systems.DispatchSystem.console.Model.Systems.DispatchConsole.radio`; `::` and dotted spellings give the same. `sysml_validate` reports nothing; `sysml_related_elements` shows the end unresolved. Run 2 deleted them and used the diagram connect gesture, which writes a correct chain but only as `connect`. In run 1 the interface edge was drawn between parts (console to responderUnits), not port to port.
2. **No allocation or subsetting edge drawn** on any diagram in either run; SV-4 nests the functions in the systems instead. The interconnection diagram draws no subsetting.
3. **`sysml_export_package` leaves diagrams stale.** `UseCases.sysmld` keeps root `Model::DispatchUseCases`. Run 1: all 7 nodes unresolved, and neither `sysml_validate` nor grade-cli reports it; `sysml_list_diagrams` still says `parses: true`. Run 2: repaired by remove/add, root still stale. No tool deletes a .sysmld.
4. **Export clashes with the library:** "A top-level package named UseCases already exists, so the exported package would clash with it. No files were changed." No such package exists in the workspace, so the library `UseCases` is probably the cause. Both builders renamed to `DispatchUseCases`. `sysml_rename_element` did update the diagram.
5. **Use case diagram has no edges** (actors, subject, include are nodes only; `sysml_create_diagram` with `elements` dropped nested members).
6. **Editor context after item 13:** `{"tree":[{"qualifiedName":"Model::Systems::ResponderUnit","kind":"part def"}],"requirements":[{"qualifiedName":"Model::Requirements::DispatchWithinLimit","kind":"requirement"}],"text":null,"lastSurface":"requirements"}`. `sysml.goToDefinition` on a tree node opens model.sysml but records no text selection, and it overwrites the tree selection (so `tree` reads ResponderUnit, not Dispatcher). No tool places the cursor in the text. The diagram step works: `selected` lists the node and `lastSurface` is `diagram`.
7. **`sysml_ui_command sysml.goToDefinition` with a qualified-name argument:** "Cannot read properties of undefined (reading 'split')". `sysml.openDiagram`: "The command "sysml.openDiagram" does not exist in this extension. Did you mean: sysml.newDiagram, sysml.showInDiagram, ..."
8. **`sysml_related_elements(IncidentReport)` incomplete.** referencedBy is only `Model::Systems (import)`, `Model::Behavior (import)` and `HandleCall::incidentReport (type)`; it omits the flows and message typed by IncidentReport (run 1 incidentReportFlow, incidentReportMsg, recordToSelect; run 2 incidentToDispatch, reportToAssign, reportToDispatch, incidentMsg).
9. **`sysml_delete_impact` incomplete.** IncidentReport: `"danglingReferences":1, "unjudged":5` (run 2 unjudged 6), indirect none, missing the same flows. ResponderUnit: `"danglingReferences":7` but lists 5 locations (run 1 omits `badUnits` line 328). Its diagram list agrees with `sysml_shown_in`.
10. **`sysml_ui_requirements`:** click on `tr[data-qn="Model::Requirements::DispatchWithinLimit"]` failed: "The action failed: gesture click failed in the webview: no element matches tr[data-qn="Model::Requirements::DispatchWithinLimit"]". Table view returns empty `items` and `outline`; document view and matrix view work. In run 2 the click registered despite the empty return.
11. **`sysml_create_element` kind `done`** writes `then done;` after the last node at that moment, leaving an unguarded decide-to-done succession when created before the successions. No warning.
12. **`sysml_list_files` right after host launch** returned `model.sysml` with `hasSyntaxErrors: true, rootPackages: []` (both runs, first call). It recovered on the next call. Startup race.
13. **`sysml_ui_diagram` connect** allows no `interface` relation: "gesture connect.relation must be one of specialization, dependency, satisfy, verify, derivation, succession, transition, message, flow."
14. **`sysml_ui_tree`** ids with spaces need `%20`: "Unknown node: list the tree first and use an id from the result."
15. **Smaller:** `sysml_create_element` offers no plain `constraint` kind; `sysml_read_diagram` does not show frame, banner, pin or fade; `sysml_duplicate_element` copy carries DoDAF tags (`#System`, `#OperationalPerformer`) so it appears in AV-2; `sysml_ui_diagram` contextmenu on an edge: "no node e2"; `sysml_relationship_kinds` rejects a port path: "No source element with qualified name ... Use sysml_get_element_tree to find qualified names."

## Builder-reported (information only)

- Port direction change: console `radio` created and then changed (run 1 `out` to `inout`; run 2 `in` to `out`).
- Invalid expression: run 1 "The edit would leave a syntax error in model.sysml at 223:54 (extraneous input 'then'); nothing was changed. No files were changed." Run 2 "... at 347:65 (mismatched input '<='); nothing was changed."
- Pager: deletion impact was taken before the delete; no dangling reference remains.
- Shown-in and related answers the builders gave match the graders' probes, except the incomplete `referencedBy` above.

Per-run detail: `run1/grade.md`, `run2/grade.md`, `LOG.md` in each run folder.

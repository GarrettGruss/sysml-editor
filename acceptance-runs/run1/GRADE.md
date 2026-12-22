## Grade: syson-parity v0.13.0 run 1

| Metric | Run 1 |
|---|---|
| Layer-1 checks pass (grade-cli 6, sysml check, diagram check, sysml_validate) | 9/9 |
| Must-contain found | 39 |
| Must-contain partly | 4 |
| Must-contain missing | 0 |
| DoDAF gaps (plan) | 0 |
| Traceability | 4 |
| Decomposition sanity | 4 |
| Cross-view consistency | 4 |
| Construct fidelity | 4 |
| Diagram evidence | 5 |
| Tool agreement | 3 |
| Diagrams over 25 nodes | 0 |

Layer 1: grade-cli parses, unresolved-zero, views-17, links-resolve, diagram-links-parse and sv1-structure all pass. `sysml check --format json`: 1 error, validateMultiplicityBounds at model.sysml:249 (`RuleCheck::units [5..2]`), nothing else. `sysml diagram check`: 16 diagrams, 0 errors, 0 warnings. `sysml_validate`: the same single RuleCheck problem with rule and element. `sysml_dodaf_generate plan`: 17 views, gaps [] (StdV-1 empty by design). Node counts: CV-2 2, OV-1 4, OV-2 4, OV-5b 10, OV-6c 4, SV-1 5, SV-1-Structure 12, SV-2 5, SV-4 10, SV-10c 5, radio 7, Dispatcher-equipment 1, Fleet-kinds 15, HandleCall-actionflow 10, usecases 5, states 5. Max 15.

Meets pass threshold: layer 1 yes; layer 2 yes (0 missing, 39/43 = 91% found); layer 3 no (tool agreement 3 < 4, and that comes from editor defects, not the model).

| Item | Result | Evidence |
|---|---|---|
| capability: Receive emergency calls | partly | only `EmergencyResponse` ("Respond to emergencies reported by 911 calls"); no capability for receiving calls |
| capability: Dispatch responders | found | `EmergencyDispatch::Dispatching` |
| performer Caller / Dispatcher / Responder | found (3) | `Caller`, `Dispatcher`, `ResponderUnit` (#OperationalPerformer) |
| exchange: incident report caller to dispatcher | partly | `Exchanges::callData` carries `CallData`, not IncidentReport; IncidentReport only flows callSystem to centre |
| exchange: dispatch order dispatcher to responder | found | `Exchanges::orderFlow` of DispatchOrder |
| system: call handling system | found | `CallSystem`, `DispatchSystem` |
| SV-1 structure with composition and specialisation edges | found | EmergencyDispatch-SV-1-Structure.sysmld (derived composition and specialization edges) |
| requirement 90 s | found | `DispatchWithin90s` (REQ-1) |
| action flow: start, done, 3+ steps, successions | found | `HandleCall` (5 actions, 9 successions) |
| action flow: decide with guarded successions | found | `locationCheck`, guards `incidentReport.locationKnown` / `== false` |
| action items in/out | found | `HandleCall::incidentReport` in, `dispatchOrder` out |
| view: action flow | found | diagrams/HandleCall-actionflow.sysmld; image shows items compartment, pins, guards, start, done |
| state life cycle with triggers | found | `ResponderLifeCycle` available/enRoute/onScene, `entry; then available`, 3 accept triggers |
| state entry/do/exit | found | `available` markReady / awaitOrder / leaveStation |
| exhibit state | found | `ResponderUnit::lifecycle` |
| view: state transition | found | diagrams/ResponderLifeCycle-states.sysmld; image shows entry/do/exit and triggers |
| ports with direction | found | `DispatchConsole::radio`, `ResponderUnit::radio` (inout) |
| interface usage | found | `DispatchSystem`: `interface centre.console.radio to responder.radio` |
| binding | found | `DispatchCentre`: `bind console.radio = outsideRadio` |
| allocation, drawn | found | 6 function-to-system `allocate` statements; 2 allocation edges in diagrams/Fleet-kinds.sysmld |
| subsetting, drawn | found | `Fleet::ambulances :> responders`; derived subsetting edge in Fleet-kinds |
| view: interconnection with interface and bind | found | diagrams/DispatchSystem-radio.sysmld e2 (interface), e5 (bind) |
| occurrence timeslice and snapshot | found | `Incident::dispatchPhase`, `Incident::dispatchMoment` |
| variation with 3 variants | found | `ResponderKind` (ambulance, fireEngine, policeCar) |
| configuration picks a variant | found | `exampleConfiguration`: `:>> primaryResponder = primaryResponder::ambulance` |
| expression: 90 s value | found | `maxDispatchTime = 90 [s]` |
| require and assume constraints | partly | `dispatchInTime { dispatchTime <= maxDispatchTime }`; assume `callHasLocation { true }` is a placeholder that refers to nothing |
| stakeholders caller and dispatcher | found | `callerStakeholder ::> caller`, `dispatcherStakeholder ::> dispatcher` |
| frame concern | found | `responseSpeed` |
| use case with actors, subject, include | found | `DispatchUseCases::ReportEmergency` |
| view: use cases | found | diagrams/ReportEmergency-usecases.sysmld (derived include and associations) |
| export to own file | found | DispatchUseCases.sysml, top-level `package DispatchUseCases` |
| duplicate `_copy` | found | `Fleet::unitAlpha_copy` (same type and members) |
| delete pager | found | no "pager" in any .sysml or .sysmld; unresolved-zero |
| visibility private | found | `DispatchCentre::queue` |
| validation RuleCheck | found | validateMultiplicityBounds on `RuleCheck::units` |
| model passes check except RuleCheck | found | 1 error only |
| diagram size ≤ 25 | found | max 15 |
| query | found | Dispatcher shown in SV-1-Structure (n13) and Dispatcher-equipment (n1), both confirmed; IncidentReport has 5 referencedBy |
| editor context | partly | tree OK; requirements click failed (table empty); `text` null after goToDefinition; diagram select gave `selected` n3 and `lastSurface: diagram` |
| view: frame, banner, pin, fade saved | found | DispatchSystem-radio.sysmld frame "Dispatch radio links", banner UNCLASSIFIED, n2 pinned, n4 faded |

Rubric: Traceability 4: every numbered item traces, but there is no "receive calls" capability and the caller-to-dispatcher exchange carries CallData, not the incident report. Decomposition 4: the structure is sound; `Psap` is unused and `allocate Dispatcher to DispatchCentre` allocates a performer, not a function. Cross-view 4: names and items match across views; in the radio view, console (n4) is drawn outside the centre. Construct fidelity 4: one minor gap, the assume constraint is the literal `true`. Diagram evidence 5: every requested view exists, parses and shows its constructs, and the frame, banner, pin and fade are saved. Tool agreement 3: shown_in, related_elements, delete_impact and validate agree with the model; the requirements editor and the text-selection context did not.

Editor deficiencies (my own observations):
- `sysml_ui_requirements open` (package EmergencyDispatch, also file model.sysml), view table: returned `items: []`. Expected the REQ-1 row, which `sysml_read_requirements_document` lists. As a result, clicking `tr[data-qn="EmergencyDispatch::DispatchWithin90s"]` failed with "no element matches".
- `sysml_ui_tree command sysml.goToDefinition` on ResponderUnit returned completed, but `sysml_get_editor_context` then gave `text: null`, `lastSurface: null`. Expected the text editor with the cursor on ResponderUnit and `lastSurface: text`.
- `sysml_read_diagram` on diagrams/ReportEmergency-usecases.sysmld reports `sources: ["model.sysml"]` after the use cases moved to DispatchUseCases.sysml. Expected the new file.
- `sysml_delete_impact` on IncidentReport reports "2 mentions could not be checked" (unjudged) and no diagram nodes, although the HandleCall action flow draws IncidentReport (the in pin and the flow label). Expected a judged count, or the derived pin listed.
- Model tree labels `variation part def ResponderKind` as plain "part def". Expected the variation to show.

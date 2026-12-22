## syson-parity v0.13.0, run 2 (grader: Opus, low)

| Metric | Run 2 |
|---|---|
| Layer-1 checks passed | 4 of 5 confirmed (grade-cli printed nothing, see deficiencies; check, diagram check, validate and DoDAF plan pass) |
| Must-contain found | 42 |
| Must-contain partly | 1 |
| Must-contain missing | 0 |
| DoDAF gaps | 0 |
| Traceability | 5 |
| Decomposition sanity | 4 |
| Cross-view consistency | 4 |
| Construct fidelity | 4 |
| Diagram evidence | 5 |
| Tool agreement | 3 |
| Diagrams over 25 nodes | 0 (largest: EmergencyDispatch-SV-1-Structure.sysmld, 16) |

Layer 1 details: `sysml check --format json` reports 1 error, validateMultiplicityBounds on rulecheck.sysml line 4 (RuleCheck::broken [5..2]), and nothing else. `sysml diagram check`: 19 diagrams, 0 errors, 0 warnings. `sysml_validate` gives the same single problem (rule and element present). `sysml_dodaf_generate plan:true`: 18 view entries, `gaps: []`, `missing: {}`, StdV-1 deliberately empty with a reason. Node counts: CV-2 3, OV-1 7, OV-2 4, OV-5b-HandleCall 9, OV-5b-RespondToOrder 4, OV-6c 4, SV-1-Structure 16, SV-1 3, SV-10c 3, SV-2 3, SV-4 9, Allocations 7, Dispatcher 1, HandleCall-actionflow 9, RadioLinks 7, ResponderFleet 5, ResponderKinds 9, ResponderLifecycle-states 5, UseCases 6.

Meets the pass threshold: yes, provisionally. Layer 2 and layer 3 meet it. Layer 1 cannot be fully confirmed until grade-cli produces output.

### Must-contain

| Item | Result | Evidence |
|---|---|---|
| capability Receive emergency calls | found | EmergencyDispatch::CallHandling (#Capability) |
| capability Dispatch responders | found | EmergencyDispatch::ResponderDispatching |
| performer Caller / Dispatcher / Responder | found | Caller, Dispatcher, ResponderUnit (#OperationalPerformer) |
| exchange incident report caller to dispatcher | found | OperationalExchanges::callData, reportIncident |
| exchange dispatch order dispatcher to responder | found | OperationalExchanges::orderData, sendOrder |
| system call handling system | found | CallSystem (#System) |
| SV-1 structure with composition and specialisation | found | EmergencyDispatch-SV-1-Structure.sysmld (derived composition edges, specialisation Ambulance to ResponderUnit) |
| requirement 90 s | found | DispatchWithin90s (REQ-1) |
| action flow start/done/steps/successions | found | HandleCall: start, done, 5 actions, 8 successions |
| decide with guards | found | HandleCall::severityCheck, `if incidentReport.severity >= 3` / `< 3` |
| action items in/out | found | HandleCall::incidentReport (in), dispatchOrder (out) |
| action flow view | found | diagrams/HandleCall-actionflow.sysmld (9 nodes, guarded successions); image not inspected |
| state life cycle with triggers | found | ResponderLifecycle: available, enRoute, onScene, entry start, 4 transitions with accept triggers |
| entry/do/exit | found | ResponderLifecycle::available |
| exhibit state | found | ResponderUnit::lifecycle |
| state transition view | found | diagrams/ResponderLifecycle-states.sysmld |
| radio ports with direction | found | DispatchConsole `out port radio`, ResponderUnit `inout port radio` |
| interface | found | DispatchOperations::radioLink |
| bind | found | DispatchCentre `bind console.radio = outsideRadio` |
| allocation, edges drawn | found | 5 function-to-system allocates; diagrams/Allocations.sysmld (5 allocation edges) |
| subsetting edge | found | ResponderFleet::ambulances subsets responderUnits; diagrams/ResponderFleet.sysmld derived subsetting edge |
| interconnection view | found | diagrams/RadioLinks.sysmld (interface e1, bind e2) |
| timeslice and snapshot | found | Incident::dispatchPhase, dispatchMoment |
| variation with 3 variants | found | ResponderKinds::kind |
| configuration chooses variant | found | exampleConfig `part :>> kind = kind::ambulance` |
| 90 s attribute value | found | Performance::dispatchTimeLimit = 90 [s] |
| require and assume constraints | found | DispatchWithin90s::dispatchTimeOk, callHasLocation |
| stakeholders | found | DispatchWithin90s::caller : Caller, dispatcher : Dispatcher |
| frame concern | found | DispatchWithin90s::responseSpeed |
| use case with actors, subject, include | found | DispatchUseCases::ReportEmergency (usecases.sysml) |
| use case view | found | diagrams/UseCases.sysmld (include and actor edges derived) |
| export to its own file | found | usecases.sysml, top-level package DispatchUseCases; no use case under EmergencyDispatch |
| duplicate | found | ResponderFleet::unit1_copy matches unit1 (type, callSign, crew) |
| delete pager | found | no "pager" in any .sysml or .sysmld file; 0 unresolved |
| private member | found | CallSystem::callQueue, DispatchSystem::dispatchLogic |
| RuleCheck violation | found | RuleCheck::broken, validateMultiplicityBounds |
| no other errors | found | check and validate |
| no diagram over 25 nodes | found | max 16 |
| query | found | Dispatcher shown on SV-1-Structure and Dispatcher.sysmld; IncidentReport has 9 referencedBy |
| editor context | partly | Repeated: tree, requirements and diagram selections (lastSurface `diagram`) are correct. After goToDefinition, `text` was null and lastSurface stayed `requirements`. |
| frame, banner, pin, fade | found | diagrams/RadioLinks.sysmld: frame "Radio links", banner UNCLASSIFIED, centre pinned, responder faded |

### Rubric

1. Traceability, 5: every request traces to an element, and 90 s appears in the requirement text, the attribute value and the constraint.
2. Decomposition, 4: sound overall. Dispatcher.sysmld is a one-node padding diagram, and ResponderUnit is tagged both performer and system.
3. Cross-view consistency, 4: names agree across views. However, IncidentReport, the central exchange item, is shown on no diagram (`sysml_shown_in` returns []).
4. Construct fidelity, 4: everything is valid. RadioPort declares only `in item voice`, yet the console's port is `out` and not conjugated.
5. Diagram evidence, 5: all requested kinds exist and parse, none has unresolved nodes, and frame, banner, pin and fade are saved.
6. Tool agreement, 3: shown_in, related, delete_impact and validate agree with the model. grade-cli produced no output, the editor-context text surface failed, and the requirements table view reported no items.

### Editor deficiencies (observed by the grader)

- `npx tsx test/acceptance/grade-cli.ts <ws>` (also `node --import tsx`), with SYSML_LIBRARY set: exit 0 and no stdout or stderr. Expected: the JSON and the formatted grade.
- `sysml_ui_requirements` view `table` and click on `tr[data-qn="EmergencyDispatch::DispatchWithin90s"]`: `items: []`, even though the matrix lists the requirement. Expected: the requirement row.
- `sysml_ui_tree` command `sysml.goToDefinition` on ResponderUnit returned `completed: true`, but `sysml_get_editor_context` then gave `text: null` and lastSurface `requirements`. Expected: the text cursor on ResponderUnit and lastSurface `text`.
- `sysml_delete_impact` on ResponderUnit counts a RadioLinks.sysmld node that shows the usage DispatchOperations::responder, not the definition. Arguable, but it differs from `sysml_shown_in` semantics.

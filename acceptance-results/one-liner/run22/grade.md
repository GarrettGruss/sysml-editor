# Grade: one-liner run 22

## Automated
| Check | Result |
|---|---|
| grade-cli parses / unresolved-zero / views-17 / links-resolve / sv1-structure | pass (0 problems) |
| docs/dodaf/images | all 10 linked SVGs present |

grade-cli output (summary table):

| Check | Result | Problems |
|---|---|---|
| parses | pass | 0 |
| unresolved-zero | pass | 0 |
| views-17 | pass | 0 |
| links-resolve | pass | 0 |
| sv1-structure | pass | 0 |

## Must-contain
| Item | Status | Evidence |
|---|---|---|
| capability: Receive emergency calls | found | Capabilities::CallHandling ("answer emergency calls and capture caller, location and nature"), specialises EmergencyResponse |
| capability: Dispatch responders | found | IncidentDispatch; plus FieldResponse |
| performer: Caller | found | Caller, EmergencyOperations::caller |
| performer: Dispatcher | found | Dispatcher, in Psap and EmergencyOperations |
| performer: Responder | found | Responder, ResponderAgency::responder[*] |
| exchange: incident report caller -> dispatcher | partly | callReport (EmergencyCall) caller -> callTaker, then incidentHandoff (IncidentRecord) callTaker -> dispatcher; mediated by CallTaker, realistic |
| exchange: dispatch order dispatcher -> responder | found | dispatchInstruction (DispatchOrder) dispatcher -> responder |
| system: call handling system | found | CallSystem (NENA i3), usage DispatchSystems::callSystem |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 3 compositions DispatchSystems -> systems, 3 specialisations -> EmergencySystem |
| requirement: dispatch within stated time after call answered | found | REQ-2 DispatchWithinSixtySeconds ("recommend responder units within 60 seconds of incident creation"), satisfied by CadSystem; REQ-1, REQ-3 satisfied by CallSystem, RadioSystem |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 3 | Every function allocated to a system and an activity; 3 requirements with Ids, each satisfied; standards NENA i3 and APCO P25 cited. Capabilities still not linked to activities/systems; receiveCallData allocated to two activities. |
| Decomposition sanity | 4 | Caller, CallTaker, Dispatcher, Responder; Psap and ResponderAgency; Call/CAD/Radio systems under one parent - radio gap from run 21 closed, status now has trackUnitStatus. OV-5b still linear, no status feedback loop. |
| Cross-view consistency | 4 | OV-2/OV-6c identical 4 exchanges; SV-2/SV-10c identical 3 flows, types match SV-4 (EmergencyCall, DispatchOrder, UnitStatus). OV-5b has no activity exchanging UnitStatus although OV-2 statusReport does. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes; clean shared-trunk specialisation |
| OV-1 | 5 | weak: connector chain only (generator default), U layout |
| OV-2 | 5 | yes; flows only (accepted); L layout leaves top-right quadrant (x 499-734, y 110-366) empty |
| OV-5b-HandleEmergency | 7 | yes; snake: down the left column, across, then two upward arrows on the right (y390 -> 314, 246 -> 178); 868x504 |
| OV-6c | 5 | yes; clean, 778 wide |
| SV-1 | 4 | yes |
| SV-1-Structure | 5 | yes; no crossings; composition verticals at x257 and x267 only 10 px apart near the diamonds |
| SV-2 | 4 | yes; single column 368x683, edges 157 and 174 px long |
| SV-4 | 8 | weak: callToIncident runs along y222, 2 px under CallSystem's bottom border (y220), into CadSystem's frame and across the trackUnitStatus flow (x640) |
| SV-10c | 4 | yes; clean |

## Deficiencies (tool, generator, document, diagrams)
1. **SV-4 edge routing (tool).** callToIncident (177.5,210 -> 177.5,222 -> 815,222 -> 815,210) hugs CallSystem's bottom border, enters the CadSystem frame under trackUnitStatus and crosses the trackUnitStatus -> recommendUnits flow. Builder note confirmed.
2. **OV-5b snake layout (tool, minor).** Six actions in two columns with upward arrows on the right; reading order is not top-down. Builder note confirmed. Merged succession/flow arrows are accepted.
3. **Layout whitespace (tool, minor).** OV-2 L-shape leaves an empty quadrant; SV-2 is a tall single column with long edges. Confirmed; readable.
4. **SV-1-Structure composition clutter (tool, minor).** Composition edges leave the diamonds as close parallel verticals (x257/x267). Confirmed, no crossings.
5. **create_element accepts a keyword name (tool).** Builder reports `state` was accepted and silently quoted; should warn. Not verifiable from outputs; reported by builder.
6. **dodaf refresh gap labelled "AV-1" (tool/generator).** Builder reports a gap about keeping an open diagram reported under view AV-1. Not in the final document; reported by builder.
7. **sysml_ui_screenshot ignores zoom (tool).** Builder report; not verifiable from outputs.
8. **OV-1 as generated (generator).** Connector chain only, no concept content (unchanged).
9. **DIV-2 ordering (document, not reproduced).** Entities are alphabetical, attributes in declaration order; consistent with AV-2. Builder note not a defect.
10. **Capabilities not traced (model).** CallHandling/IncidentDispatch/FieldResponse have no links to activities, systems or requirements.
11. **No status in OV-5b (model).** statusReport in OV-2 has no producing/consuming activity.

Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; OV-5b merges succession and flow into one «succession flow» arrow (accepted).

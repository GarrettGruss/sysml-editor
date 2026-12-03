# Grade: one-liner run 25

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
| capability: Receive emergency calls | found | CallHandling :> EmergencyResponse |
| capability: Dispatch responders | found | IncidentDispatch; plus ResponderCoordination |
| performer: Caller | found | Caller, EmergencyOperations::caller |
| performer: Dispatcher | found | Dispatcher, in Psap and EmergencyOperations |
| performer: Responder | found | FieldResponder, ResponderAgency::unit, EmergencyOperations::responder |
| exchange: incident report caller -> dispatcher | partly | callData (EmergencyCall) caller -> callTaker, then incidentData (IncidentReport) callTaker -> dispatcher; mediated by CallTaker, realistic |
| exchange: dispatch order dispatcher -> responder | found | orders (DispatchOrder); statusReport feedback responder -> dispatcher |
| system: call handling system | found | CallHandlingSystem (NENA i3), DispatchSystems::callSystem |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 4 compositions DispatchSystems -> systems; all 4 systems :> EmergencySystem |
| requirement: dispatch within stated time after call answered | partly | REQ-3 DispatchWithinSixtySeconds (60 s from incident creation, not call answered); plus REQ-1 10 s, REQ-2 30 s locate. INPUT gives no number (pending decision) |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | 5 functions each allocated to a system and an activity (SV-5a); 4 requirements with Ids and measurable bounds, each satisfied; NENA i3 and OASIS CAP cited. Capabilities not linked to activities/systems; selectUnit has no system function. |
| Decomposition sanity | 4 | Caller, CallTaker, Dispatcher, FieldResponder; Psap and ResponderAgency; CallHandling/Cad/Radio/Mapping under one parent, all specialise EmergencySystem; status loop modelled. Activity chain is linear (no decision/start node). |
| Cross-view consistency | 5 | OV-2/OV-6c same 4 exchanges and types; SV-2/SV-10c same 5 flows/messages; SV-4 flows match SV-2 types (callToRecord = callRecord); OV-5b flow types match OV-2/SV-4. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes; children left-to-right ResponderCoordination, CallHandling, IncidentDispatch (not model order); root at x56..309, not centred over children; 802x286 |
| OV-1 | 5 | weak: connector chain only (generator default) |
| OV-2 | 5 | yes; flows only (accepted); 756x328 |
| OV-5b-HandleEmergency | 7 | yes; second column runs upward (pending decision); column x 94/53/50 and 414/449/407 (centres aligned 158 / 535.5); 722x488 |
| OV-6c | 5 | yes; 4 messages in order, no crossings; 844 wide |
| SV-1 | 5 | yes; mapping -> cad enters cad's left edge at y154, 8 px above its bottom corner (162) |
| SV-1-Structure | 6 | yes; generalisation bus at x714, 35-51 px from the system right edges; compositions staggered, no crossings; 1025x504 |
| SV-2 | 5 | yes; labels locationRequest and unitOrder (middle-anchored, ~170/137 px wide) touch their own vertical lines by ~5 px |
| SV-4 | 9 | readable but untidy: one crossing, two detached/overlapping labels, edge near corner; 853x552 |
| SV-10c | 5 | yes; lifelines callSystem, mapping, cad, radio (message order); callRecordMsg crosses mapping lifeline (unavoidable) |

## Deficiencies (tool, generator, document, diagrams)
1. **SV-4 crossing (tool).** transmitToTrack (542,372 -> 303,372) crosses locationToRecord's vertical at (416,372). Builder said "three flows cross": only this one crossing exists. Partly confirmed.
2. **SV-4 callToRecord route (tool).** Routed 50,144 -> 8,144 -> 8,480 -> 50,480, down the canvas edge at x8, outside both system boxes (left 20). Label centred (89,212.9), spans ~14..164, beside the line rather than on it. Route confirmed; "detached" only mildly.
3. **SV-4 locationToRecord (tool).** Leaves resolveLocation at (542,170), 8 px above its bottom-left corner; runs in the gap at x416 (between CadSystem right 333 and RadioSystem left 512), not "past RadioSystem". Label centred (490.5,216) spans ~410..570 and lies across its own vertical segment at x416. Confirmed as label overlap; route description partly wrong.
4. **SV-4 transmitToTrack label (tool, minor).** Wraps at the word boundary into "transmitToTrack" / ": StatusUpdate", baselines y354/366, 6 px above the line at y372; it sits on top of the line, does not cross it. Builder note mostly wrong.
5. **CV-2 child order (tool, minor).** Children not in model order and root not centred over them. Confirmed.
6. **SV-2 label touching lines (tool, minor).** Two flow labels overlap their vertical lines by a few px. New.
7. **OV-5b column alignment (tool, known #286 item 5).** Different box widths, centres aligned. Cosmetic.
8. **SV-1 near-corner entry (tool, known #286 item 5).** mapping -> cad at 8 px from cad's bottom-left corner.
9. **OV-5b snake (tool, known/pending decision).** Second column runs upward.
10. **OV-1 as generated (generator).** Connector chain only, no concept content.
11. **Dispatch time anchor (model/pending decision).** REQ-3 measures from incident creation; INPUT gives no number.
12. **Capabilities not traced (model).** CallHandling/IncidentDispatch/ResponderCoordination have no links to activities, systems or requirements.
13. **selectUnit has no system function (model).** 6 activities, 5 functions.

Not a defect: SV-1-Structure bus is 35-51 px from CadSystem/RadioSystem right edges, adequate (builder note not confirmed). OV-2 omits connector lines where flows exist; SV-2 draws flows only; OV-5b merges succession and flow into one «succession flow» arrow; screenshots render the fitted view (accepted).

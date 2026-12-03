# Grade: one-liner run 24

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
| performer: Caller | found | Caller, DispatchOperations::caller |
| performer: Dispatcher | found | Dispatcher, in Psap and DispatchOperations |
| performer: Responder | found | ResponderUnit, ResponseAgency, DispatchOperations::responder |
| exchange: incident report caller -> dispatcher | partly | callReport (EmergencyCall) caller -> callTaker, then incidentHandoff (IncidentRecord) callTaker -> dispatcher; mediated by CallTaker, realistic |
| exchange: dispatch order dispatcher -> responder | found | dispatchInstruction (DispatchOrder); statusReport feedback responder -> dispatcher |
| system: call handling system | found | CallSystem (NENA i3), DispatchSystems::callSystem |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 4 compositions DispatchSystems -> systems; all 4 systems :> EmergencySystem |
| requirement: dispatch within stated time after call answered | partly | REQ-3 DispatchWithinSixtySeconds (60 s from incident creation, not call answered); plus REQ-1 10 s answer, REQ-4 5 s delivery. INPUT gives no number (pending decision) |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | 5 functions each allocated to a system and an activity (SV-5a); 4 requirements with Ids and measurable bounds, each satisfied; NENA i3, P25, EDXL cited. Capabilities not linked to activities/systems. |
| Decomposition sanity | 4 | Caller, CallTaker, Dispatcher, ResponderUnit; Psap and ResponseAgency; Call/Location/CAD/Radio under one parent, all specialise EmergencySystem. Status loop modelled. createIncident has no system function (CAD covers only recommendUnits). |
| Cross-view consistency | 4 | OV-2/OV-6c same 4 exchanges; SV-2/SV-10c same 4 flows, types match SV-4; OV-5b flows carry the same item types. OV-5b status flow notifyUnits -> trackUnits is internal, not from a responder. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes; 865x286 |
| OV-1 | 5 | weak: connector chain only (generator default) |
| OV-2 | 5 | yes; flows only (accepted); 846x328 |
| OV-5b-HandleEmergencyCall | 7 | yes; second column runs upward (pending decision); column x offsets 50/76/51 and 499/507/514; no start node (model has none); 822x520 |
| OV-6c | 5 | yes; 824 wide |
| SV-1 | 5 | yes; callSystem -> cad enters cad's left edge at y170, 8 px above its bottom corner |
| SV-1-Structure | 6 | yes; 1058x520 |
| SV-2 | 5 | yes; cad/radio opposite flows 32 px apart, labels clear |
| SV-4 | 9 | weak: edge ends misplaced, crossing, mid-word label wrap; 1223x485 |
| SV-10c | 5 | readable; lifeline order callSystem, cad, locationService, radio; dispatchOrdersMsg crosses locationService |

## Deficiencies (tool, generator, document, diagrams)
1. **SV-4 edge anchoring (tool).** locationToRecommend starts at (177.5,223), the bottom of receiveCall in CallSystem, not at resolveLocation (60..315, 363..447); callToRecommend starts at (305,365), at resolveLocation's top-right, not at receiveCall. The two edges cross at (345,243). Ends look swapped or stale. Builder said "along LocationService's bottom border"; it actually runs in the gap at y243 below CallSystem. Partly confirmed, worse than reported.
2. **SV-4 label placement (tool).** callToRecommend label centred at (430,289), ~85 px from its vertical segment at x345, and overlapping it. Confirmed.
3. **SV-4 mid-word wrap (tool).** "statusToRecommen" / "d : UnitStatus". Confirmed.
4. **SV-10c lifeline order (tool).** Lifelines at x 126 callSystem, 363 cad, 600 locationService, 837 radio: neither model order (callSystem, locationService, cad, radio) nor alphabetical. dispatchOrdersMsg cad -> radio crosses locationService's lifeline. Builder note: crossing confirmed; "alphabetical" is wrong.
5. **OV-5b column alignment (tool, minor).** Left column x 51/76/50, right 514/507/499; arrows still vertical because centres align. Confirmed; cosmetic.
6. **SV-1 near-corner entry (tool, minor).** callSystem -> cad ends at (367,170), 8 px from cad's bottom-left corner (178). Mostly confirmed (near, not at, the corner).
7. **OV-5b snake (tool, known/pending decision).** Second column runs upward. Recorded, not new.
8. **OV-1 as generated (generator).** Connector chain only, no concept content (unchanged).
9. **Dispatch time anchor (model/pending decision).** REQ-3 measures from incident creation, not call answer; INPUT gives no number.
10. **Capabilities not traced (model).** CallHandling/IncidentDispatch/ResponderCoordination have no links to activities, systems or requirements.
11. **No OV-5b start node (model).** Builder chose not to model a start; not a tool defect.

Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; OV-5b merges succession and flow into one «succession flow» arrow; screenshots render the fitted view (accepted).

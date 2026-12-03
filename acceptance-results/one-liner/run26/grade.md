# Grade: one-liner run 26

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
| capability: Receive emergency calls | found | CallIntake :> EmergencyResponse |
| capability: Dispatch responders | found | ResponderDispatch; plus IncidentManagement, UnitStatusTracking :> ResponderDispatch |
| performer: Caller | found | Caller, EmergencyOperations::caller |
| performer: Dispatcher | found | Dispatcher, in Psap and EmergencyOperations |
| performer: Responder | found | FieldResponder, ResponderAgency::fieldResponder, EmergencyOperations::responder |
| exchange: incident report caller -> dispatcher | partly | callReport (CallerReport) caller -> callTaker, then incidentHandoff (IncidentRecord) callTaker -> dispatcher; mediated by CallTaker, realistic |
| exchange: dispatch order dispatcher -> responder | found | dispatchOrders (DispatchOrder); statusReports feedback responder -> dispatcher |
| system: call handling system | found | CallHandlingSystem (NENA), DispatchSystems::callHandling |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 5 compositions DispatchSystems -> systems; all 5 systems :> EmergencySystem |
| requirement: dispatch within stated time after call answered | partly | REQ-003 DispatchWithinSixtySeconds (60 s); INPUT gives no number (pending decision) |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | 7 functions each allocated to a system; every activity has an allocated function (selectUnit -> recommendUnit, gap from run 25 closed); 5 requirements with Ids, each satisfied by a system; NENA/TIA-102/OASIS CAP cited. Capabilities still not linked to activities/systems. |
| Decomposition sanity | 4 | Caller, CallTaker, Dispatcher, FieldResponder, Supervisor; Psap and ResponderAgency; 5 systems under one parent, all specialise EmergencySystem; status loop terminal -> radio -> cad. Activity chain linear; Supervisor has no exchanges; closeIncident has no incoming flow. |
| Cross-view consistency | 5 | OV-2 4 exchanges match OV-5b item types; SV-2 6 flows match SV-4 function flows (EmergencyCall, LocationFix, DispatchOrder, UnitStatus); OV-5b/SV-4 types align. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 5 | yes; root centred over children (centre x432); children tops y174/174/182 (not one baseline, builder confirmed); 861x456 |
| OV-1 | 5 | weak: connector chain only (generator default); only one edge enters dispatcher (bottom, x435.5), builder's "two edges a few px apart" not confirmed |
| OV-2 | 5 | yes but untidy; dispatchOrders/statusReports verticals at x711/x727 (16 px apart), statusReports' y274 leg crosses x711 vertical; statusReports label centred x795.5 beyond container right edge 784, canvas grown to 884 |
| OV-5b-HandleEmergency | 7 | yes; second column runs upward (pending decision); labels CallerReport (371.5) and UnitStatus (650.5) sit between a column-link vertical (x320.5 / x599.5) and an in-column edge (x462.5 / x752), ambiguous which edge they label |
| OV-6c | 5 | yes; 844 wide |
| SV-1 | 5 | yes |
| SV-1-Structure | 7 | yes; 1084x660 |
| SV-2 | 6 | yes; flows only (accepted) |
| SV-4 | 12 | readable but poor: 1492x621; two flows routed outside all system boxes (179,558 -> y605 -> 974.5; 1326.5,408 -> y619 -> x13 -> 55,131, round bottom and left of whole diagram) |
| SV-10c | 6 | yes; 1239 wide |

## Deficiencies (tool, generator, document, diagrams)
1. **SV-4 perimeter routes (tool).** reportStatus/relayStatus -> receiveCall-side flow runs 1326.5,408 -> 1326.5,619 -> 13,619 -> 13,131 -> 55,131, round the bottom and left of the whole diagram; a second flow drops to y605 under the boxes (179 -> 974.5). Labels outside system boxes. Confirmed; worse than run 25. Linked to known crossing-aware routing item.
2. **SV-4 width (tool/layout).** 1492 px wide, systems placed in one long row-pair; confirmed.
3. **OV-2 parallel loop edges (tool).** dispatchOrders and statusReports both detour right at x711/x727, crossing each other at (711,274) near the arrowheads at x683/x701. Confirmed.
4. **OV-2 label outside container (tool).** statusReports label centred x795.5, past EmergencyOperations right edge (784), on its line. Confirmed.
5. **OV-5b label placement (tool, minor).** CallerReport and UnitStatus labels sit between two edges, ambiguous ownership. Partly confirmed (ambiguous, not clearly wrong).
6. **CV-2 baseline (tool, minor).** IncidentManagement's top at y182 vs 174 for siblings (different heights, centred). Confirmed; root now centred (run 25 item fixed).
7. **OV-5b snake (tool, known/pending decision).** Second column runs upward.
8. **OV-1 as generated (generator).** Connector chain only. Builder's double entry into dispatcher not confirmed.
9. **Tool API inconsistency (tool, minor).** sysml_rename_element takes `newName`, sysml_set_element_properties takes `name`. Reported by builder, not verified here.
10. **Dispatch time anchor (model/pending decision).** REQ-003 60 s; INPUT gives no number.
11. **Capabilities not traced (model).** No links from capabilities to activities, systems or requirements.
12. **Supervisor unused (model, minor).** In OV-2 with no exchanges.

Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; OV-5b merges succession and flow into one «succession flow» arrow; screenshots render the fitted view (accepted).

# Grade: one-liner run 18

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
| capability: Receive emergency calls | found | Model::CallHandling ("answer 911 calls and capture what the caller reports") |
| capability: Dispatch responders | found | Model::ResponderDispatch; both (plus IncidentTracking) specialise EmergencyResponse |
| performer: Caller | found | Model::Caller |
| performer: Dispatcher | found | Model::Dispatcher |
| performer: Responder | found | Model::ResponderUnit |
| exchange: incident report caller -> dispatcher | partly | callIn (EmergencyCall) caller -> callTaker, then incidentHandoff (IncidentReport) callTaker -> dispatcher. CallTaker mediation again (runs 11-17). |
| exchange: dispatch order dispatcher -> responder | found | DispatchOperations::orders (DispatchOrder) dispatcher -> responder |
| system: call handling system | found | Model::CallSystem ("Receives 911 calls..."), usage DispatchSystems::callSystem "The call handling system in use" |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 4 derived compositions DispatchSystems -> systems, 4 specialisations -> EmergencySystem (full taxonomy, run 17 gap fixed) |
| requirement: dispatch within stated time after call answered | partly | REQ-2 DispatchWithinSixtySeconds: "within 60 seconds of incident creation for priority 1 incidents" - stated time, but anchored on incident creation and limited to priority 1 |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | SV-5a complete (every activity has a function, LocateCaller+ReceiveCall on answerCall), both requirements carry Ids and are satisfied by systems. Capabilities still not linked to activities/systems; requirements not traced to activities; no requirement for tracking/status. |
| Decomposition sanity | 4 | Sensible 4-system set (call, CAD, radio, location), PSAP/agency orgs, NENA i3 + APCO P25 standards, 5-step OV-5b. CallTaker inserted again; CollectStatus allocated to RadioSystem although it "updates the incident" (CAD job). |
| Cross-view consistency | 4 | OV-2/OV-6c same 4 exchanges; SV-1/SV-2/SV-10c consistent. SV-4 flows match SV-2 mostly, but OV-5b flow sendDispatch -> trackStatus carries StatusUpdate (status comes from responder, not from the dispatch step), and SV-4 has no TransmitOrder -> CollectStatus or order-to-unit path; fnStatusToIncident goes Radio -> CAD consistent with statusData. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes; clean |
| OV-1 | 5 | weak: connector chain only (generator default) |
| OV-2 | 5 | yes; dispatcher<->responder connector, orders and statusReports run as three parallel lines into dispatcher's right edge |
| OV-5b-HandleEmergency | 6 | yes; succession and flow now drawn as one arrow per pair (run 17 duplicate fixed); very tall single column |
| OV-6c | 5 | yes; clean |
| SV-1 | 5 | yes; clean |
| SV-1-Structure | 6 | yes; minor crowding at EmergencySystem (see 5) |
| SV-2 | 5 | yes; orderData/statusData parallel into dispatchSystem right edge, readable |
| SV-4 | 10 | mostly; crossing and long routes (see 4) |
| SV-10c | 5 | yes; locationDataMsg spans across dispatch and radio lifelines (lifeline order) |

## Deficiencies (tool, generator, document, diagrams)
1. **Requirement timing anchor.** REQ-2 DispatchWithinSixtySeconds is "within 60 seconds of incident creation for priority 1 incidents", not after the call is answered as the case requires.
2. **Caller -> dispatcher incident report mediated by CallTaker** (callIn caller->callTaker, incidentHandoff callTaker->dispatcher); same as runs 11-17.
3. **OV-5b StatusUpdate flow is semantically wrong.** `flow of StatusUpdate from sendDispatch to trackStatus` - status reports come from the responder, not the dispatch step; label "StatusUpdate" sits on the sendDispatch->trackStatus arrow.
4. **SV-4 routing.** fnCallToIncident leaves ReceiveCall from its left side at y~246, runs down x~840 and enters CreateIncident from the right; fnOrderToTransmit (RecommendUnit -> TransmitOrder) runs up x~855 parallel to it and crosses fnStatusToIncident at (855,827); fnStatusToIncident label sits ~50 px above its edge; fnOrderToTransmit label at (990,977) floats in empty space ~60 px below RadioSystem.
5. **SV-1-Structure fan-in.** Four specialisation arrowheads stack on EmergencySystem's left edge (y~97-183) with three vertical risers at x~1098-1128 running side by side; CallSystem and RadioSystem specialisations leave their right edges at mid-height. RadioSystem composition diamond sits on DispatchSystems at the items compartment (y~465), not near the radioSystem part line.
6. **OV-1 as generated** is only the OV-2 connector chain (generator default, unchanged since run 11).
7. **OV-2 bunching.** dispatcher<->responder connector, orders and statusReports run as three parallel lines along y~724-792 into dispatcher's right edge; orders label sits below the frame line area at y~811.
8. **SV-4 incomplete order/status path.** TransmitOrder has no outgoing flow (order to unit ends there) and CollectStatus no incoming flow, so the order/status loop of OV-2 has no function-level counterpart; CollectStatus allocated to RadioSystem though it "updates the incident".
9. **Capabilities not traced.** CallHandling, ResponderDispatch and IncidentTracking have no link to activities, systems or requirements.
10. **SV-10c lifeline order.** locationService placed rightmost although it sends the first message, so locationDataMsg crosses both dispatch and radio lifelines.

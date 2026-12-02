# Grade: one-liner run 19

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
| capability: Receive emergency calls | found | Capabilities::CallHandling ("receive 911 calls and capture the caller's location and need") |
| capability: Dispatch responders | found | Capabilities::ResponderDispatch; both specialise EmergencyResponse |
| performer: Caller | found | Operational::Caller |
| performer: Dispatcher | found | Operational::Dispatcher |
| performer: Responder | found | Operational::ResponderUnit |
| exchange: incident report caller -> dispatcher | partly | callReport (EmergencyCall) caller -> callTaker, then incidentHandoff (IncidentRecord) callTaker -> dispatcher. CallTaker mediation again (runs 11-18). |
| exchange: dispatch order dispatcher -> responder | found | DispatchOperations::assignment (DispatchOrder) dispatcher -> responder |
| system: call handling system | found | Systems::CallIntakeSystem ("Receives 911 calls, presents caller location and records the call"), usage DispatchSystems::intake |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 4 derived compositions DispatchSystems -> systems, 4 specialisations -> EmergencySystem |
| requirement: dispatch within stated time after call answered | partly | REQ-2 DispatchWithinSixtySeconds: "within 60 seconds of the call taker completing the incident record" - stated time, but anchored on record completion, not call answer |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | SV-5a complete (all 5 activities allocated to a function; RecommendUnits covers classify+select), REQ-1/REQ-2 with Ids satisfied by systems. Capabilities not linked to activities/systems; requirements not traced to activities; no requirement for tracking. |
| Decomposition sanity | 4 | Sensible 4 systems (intake, CAD, tracking, radio), PSAP/FieldResponders orgs, NENA i3 + P25, 5-step OV-5b. CallTaker inserted again; IssueDispatchOrder allocated to RadioSystem although CAD "assigns units"; SV-4 TrackUnits feeds RecommendUnits but nothing tracks status after dispatch. |
| Cross-view consistency | 4 | OV-2/OV-6c identical 4 exchanges; SV-1/SV-2/SV-10c consistent. OV-5b trackInput StatusReport flows from dispatchUnits (status comes from the responder); SV-4 has no function receiving status after dispatch, and OV-2 unitStatus has no SV-2 counterpart into radio/tracking. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 3 | yes; clean |
| OV-1 | 5 | weak: connector chain only (generator default) |
| OV-2 | 5 | yes; unitStatus/connector/assignment run as three parallel lines into dispatcher right edge |
| OV-5b-HandleEmergency | 6 | yes; one arrow per pair; trackIncident placed top-right so dispatchUnits->trackIncident is a long L back up |
| OV-6c | 5 | yes; clean |
| SV-1 | 5 | yes; intake->cad connector routes around the outside left edge |
| SV-1-Structure | 6 | yes; specialisation fan-in crowding at EmergencySystem (see 4) |
| SV-2 | 5 | yes; callData routed around left edge, readable |
| SV-4 | 8 | yes; clean, much improved over run 18 (3 flows, no crossings) |
| SV-10c | 5 | yes; ordersMsg crosses tracking lifeline (lifeline order) |

## Deficiencies (tool, generator, document, diagrams)
1. **Requirement timing anchor.** REQ-2 is "within 60 seconds of the call taker completing the incident record", not after the call is answered as the case requires.
2. **Caller -> dispatcher incident report mediated by CallTaker** (callReport caller->callTaker, incidentHandoff callTaker->dispatcher); same as runs 11-18.
3. **OV-5b StatusReport flow is semantically wrong.** `flow trackInput of StatusReport from dispatchUnits to trackIncident` - status comes from the responder, not the dispatch step (same pattern as run 18).
4. **SV-1-Structure fan-in.** Four specialisation arrowheads stack on EmergencySystem's left edge (y~350-460) with risers at x~1124-1140 side by side; DispatchSystem and UnitTrackingSystem risers run parallel ~16 px apart. RadioSystem composition diamond attaches at DispatchSystems' header (y~135), not at the radio part line.
5. **OV-1 as generated** is only the OV-2 connector chain (generator default, unchanged since run 11).
6. **OV-2 bunching.** unitStatus (y~724), dispatcher-responder connector (y~758) and assignment (y~808) run as three parallel lines into dispatcher's right edge; unitStatus leaves responder from its bottom-left corner at x~992.
7. **SV-4 status loop missing.** No function consumes status after dispatch; IssueDispatchOrder has no outgoing flow and TrackUnits only feeds RecommendUnits. Order allocated to RadioSystem while DispatchSystem's doc says it "assigns units".
8. **Capabilities not traced.** CallHandling and ResponderDispatch have no link to activities, systems or requirements.
9. **SV-10c lifeline order.** tracking placed between cad and radio, so ordersMsg cad->radio crosses the tracking lifeline.
10. **SV-1/SV-2 routing.** intake->cad connector and callData flow leave intake's left edge and run down the frame margin at x~80 into cad's left edge instead of a direct vertical; callData label floats at (90,410) next to tracking.
11. **OV-5b layout.** trackIncident placed top-right, so dispatchUnits->trackIncident is a ~630 px horizontal plus ~680 px vertical back-route; trackInput label sits mid-riser.

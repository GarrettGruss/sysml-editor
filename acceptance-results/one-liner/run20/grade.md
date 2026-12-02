# Grade: one-liner run 20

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
| capability: Receive emergency calls | found | Model::CallHandling ("receive, locate and triage 911 calls"), specialises EmergencyResponse |
| capability: Dispatch responders | found | Model::ResponderDispatch |
| performer: Caller | missing | No Caller performer anywhere; performers are CallTaker, Dispatcher, Responder only. Caller appears only in attribute docs (callerNumber). |
| performer: Dispatcher | found | Model::Dispatcher, OperationalNodes::dispatcher |
| performer: Responder | found | Model::Responder |
| exchange: incident report caller -> dispatcher | partly | OperationalNodes::incidentData (IncidentReport) callTaker -> dispatcher; no caller end at all |
| exchange: dispatch order dispatcher -> responder | found | OperationalNodes::orderData (DispatchOrder) dispatcher -> responder |
| system: call handling system | found | Model::CallSystem ("Telephony and call-handling system that receives 911 calls"), usage DispatchSystems::callSystem |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 3 derived compositions DispatchSystems -> systems, 3 specialisations -> EmergencySystem |
| requirement: dispatch within stated time after call answered | found | REQ-1 DispatchWithinSixtySeconds: "issue a dispatch order within 60 seconds of call answer for priority 1 incidents"; satisfied by CadSystem |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 3 | SV-5a complete 1:1 (4 activities, 4 functions); REQ-1 with Id satisfied by CadSystem. Capabilities not linked to activities/systems; only one requirement; DeliverOrder allocated to respondToIncident (delivery is not the response). |
| Decomposition sanity | 3 | Small but sensible 3 systems (call, CAD, mobile terminal), PSAP/FieldServices orgs, NENA i3. Caller missing entirely; no radio/AVL/tracking despite ResponderDispatch vision "track it to completion"; OV-5b is a pure linear chain with no status feedback. |
| Cross-view consistency | 4 | OV-2/OV-6c identical 3 exchanges; SV-1/SV-2/SV-10c consistent. StatusUpdate exists in OV-2/SV-2 but no OV-5b activity or SV-4 function produces/consumes it. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 3 | yes; clean shared-trunk specialisation |
| OV-1 | 4 | weak: connector chain only (generator default) |
| OV-2 | 4 | yes; connector and two flows run as three parallel lines between dispatcher and responder |
| OV-5b-HandleEmergency | 5 | yes; clean, one arrow per pair (flows and successions merged) |
| OV-6c | 4 | yes; clean |
| SV-1 | 4 | yes; clean straight connectors |
| SV-1-Structure | 5 | yes; specialisations merged on one trunk; composition diamonds misordered vs part lines |
| SV-2 | 4 | yes; clean |
| SV-4 | 8 | yes; fnCallFlow takes a long detour around the left frame margin |
| SV-10c | 4 | yes; clean |

## Deficiencies (tool, generator, document, diagrams)
1. **Caller performer missing.** No `Caller` part def or usage; the operational chain starts at CallTaker. The case requires a Caller performer and a caller -> dispatcher incident report.
2. **Incident report from callTaker, not caller.** `flow incidentData of IncidentReport from callTaker to dispatcher`; the CallTaker mediation seen in runs 11-19 now replaces the caller altogether.
3. **No status handling in behaviour views.** StatusUpdate flows responder->dispatcher (OV-2) and mobileTerminal->cadSystem (SV-2), but OV-5b (answerCall->recordIncident->assignResponder->respondToIncident) and SV-4 (ReceiveCallData->CreateIncident->RecommendUnit->DeliverOrder) have no activity/function producing or consuming status; DeliverOrder has no outgoing flow.
4. **Thin system decomposition.** Only CallSystem, CadSystem, MobileTerminal; no radio or unit-tracking/AVL, although ResponderDispatch's vision says "track it to completion" and Dispatcher's doc says "monitors them".
5. **Questionable allocation.** `allocate DeliverOrder to HandleEmergency.respondToIncident` - delivering the order to the terminal is part of assignment, not the responder travelling/resolving.
6. **Capabilities not traced.** CallHandling and ResponderDispatch have no link to activities, systems or requirements (same as run 19).
7. **SV-1-Structure composition order.** Diamonds on DispatchSystems: mobileTerminal at header (y~68), cadSystem at y~214, callSystem at y~262 - callSystem's diamond is lowest though callSystem is the first part line (y~202), so the cad and call edges cross order; callSystem edge drops via x~450 riser beside the cadSystem riser at x~465 (~15 px apart).
8. **SV-4 fnCallFlow detour.** Leaves ReceiveCallData's left edge at y~238, runs out to the image margin x~20 and down ~500 px into CreateIncident's left edge, instead of a direct vertical; label sits at (310,222) far from both ends.
9. **OV-2 bunching.** statusData (y~151, entering dispatcher's top-right corner), connector (y~182) and orderData (y~214) run as three parallel lines between dispatcher and responder; incidentData and its connector likewise parallel at y~189/221.
10. **OV-1 as generated** is only the OV-2 connector chain (generator default, unchanged since run 11).
11. **Single requirement.** Only REQ-1; no requirement for call answer time, location capture or status tracking.

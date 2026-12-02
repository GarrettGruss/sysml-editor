# Grade: one-liner run 16

## Automated
| Check | Result |
|---|---|
| grade-cli parses / unresolved-zero / views-17 / links-resolve / sv1-structure | pass (0 problems) |
| docs/dodaf/images | all 13 linked SVGs present |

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
| capability: Receive emergency calls | found | Model::CallHandling ("answer and locate 911 callers and record their emergencies") |
| capability: Dispatch responders | found | Model::ResponderDispatch; both specialise EmergencyResponse |
| performer: Caller | found | Model::Caller |
| performer: Dispatcher | found | Model::Dispatcher |
| performer: Responder | found | Model::Responder |
| exchange: incident report caller -> dispatcher | partly | emergencyCall caller -> callTaker, then incidentReport (IncidentReport) callTaker -> dispatcher. CallTaker mediation again (runs 11-15). |
| exchange: dispatch order dispatcher -> responder | found | OperationalNodes::dispatchOrder (DispatchOrder) |
| system: call handling system | found | Model::CallHandlingSystem, typed by DispatchSystems::callSystem |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 4 derived compositions DispatchSystems -> systems, 2 specialisations -> EmergencySystem |
| requirement: dispatch within stated time after call answered | found | DispatchWithinSixtySeconds: "send a dispatch order to a responder within 60 seconds of call answer for 90 percent of priority 1 incidents", satisfied by CadSystem |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | Functions allocated to systems and activities (SV-5a full); both requirements satisfied by systems. Capabilities still not linked to activities/systems; requirements not traced to activities; requirement Id column empty. |
| Decomposition sanity | 4 | Sensible 4-system chain (call handling, CAD, radio, mobile terminal; responder-side terminal now present), PSAP/agency orgs, NENA i3. CallTaker again inserted; operational activities have no sub-steps (OV-5b empty); only 2 of 4 systems specialise EmergencySystem. |
| Cross-view consistency | 4 | OV-2/OV-6c same 4 exchanges; SV-2/SV-10c same 5 flows and agree. SV-4 lacks the StatusUpdate return (ReportStatus only receives DispatchOrder), so status flow in SV-2/SV-10c has no function-level counterpart. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 3 | yes; clean, stray flow loops of run 15 gone |
| OV-1 | 5 | weak: connector chain only |
| OV-2 | 5 | yes; left-to-right chain, readable |
| OV-5b (x4) | 1 each | no: each is a single action def box, no contents |
| OV-6c | 5 | yes |
| SV-1 | 5 | yes |
| SV-1-Structure | 6 | yes, minor: 4 composition diamonds stacked on one edge, labels far from targets |
| SV-2 | 5 | yes; clean |
| SV-4 | 9 | yes, but tall (800x994 view) with long detours |
| SV-10c | 5 | yes; clean, no label/lifeline overlap |

## Deficiencies (tool, generator, document, diagrams)
1. **OV-5b diagrams are empty.** Model-OV-5b-ReceiveCall/CreateIncident/AssignResponder/TrackResponse.sysmld each contain one node (the action def itself, n1) and no edges; SVGs 292-307 x 132. The four operational activities have no sub-actions or successions, so the OV-5b section shows four lone boxes; no top-level activity sequences them. Builder should model a parent activity with steps, or generator should flag/skip childless activities.
2. **OV-1 as generated** is only the OV-2 connector chain (generator default, unchanged since run 11).
3. **Caller -> dispatcher incident report mediated by CallTaker** (emergencyCall caller->callTaker, incidentReport callTaker->dispatcher); same as runs 11-15.
4. **SV-4 missing status return.** SV-4 flows: callToIncident, incidentToUnit, unitToOrder, orderToStatus (DispatchOrder TransmitOrder -> ReportStatus). No StatusUpdate flow from ReportStatus back to CAD, while SV-2/SV-10c carry statusData terminal->radio and statusRelay radio->cad.
5. **SV-4 routing/size.** EmergencyCall leaves AnswerCall leftward to x ~25 and runs ~500 px down to StoreIncident; DispatchOrder RecommendUnit->TransmitOrder drops outside CadSystem and enters TransmitOrder from the right; TransmitOrder->ReportStatus exits left through RadioSystem's border. Large empty bands between system boxes.
6. **SV-1-Structure crowding.** All four composition diamonds stack on DispatchSystems' right edge (y ~48-193); radio composition kinks at x ~565; role labels (callSystem, terminal) sit near the source trunk, far from target boxes. Callhandling specialisation runs up along x ~1115 past CadSystem.
7. **Incomplete system taxonomy.** Only CallHandlingSystem and CadSystem specialise EmergencySystem; RadioSystem and MobileTerminal are #System defs without it.
8. **Requirement Id column empty** in the SV-5a requirements table (requirements have no declared id).
9. **Capabilities not traced.** CallHandling, ResponderDispatch have no link to activities, systems or requirements.

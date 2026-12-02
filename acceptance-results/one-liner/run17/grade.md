# Grade: one-liner run 17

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
| capability: Receive emergency calls | found | Model::CallHandlingCapability ("answer, locate and triage emergency calls") |
| capability: Dispatch responders | found | Model::ResponderDispatchCapability; both specialise EmergencyResponseCapability |
| performer: Caller | found | Model::Caller |
| performer: Dispatcher | found | Model::Dispatcher |
| performer: Responder | found | Model::FieldResponder |
| exchange: incident report caller -> dispatcher | partly | reportEmergency (EmergencyCall) caller -> callTaker, then handOffIncident (IncidentRecord) callTaker -> dispatcher. CallTaker mediation again (runs 11-16). |
| exchange: dispatch order dispatcher -> responder | found | OperationalContext::assignUnit (DispatchOrder) |
| system: call handling system | found | Model::CallIntakeSystem ("Call handling system that receives 911 calls"), typed by DispatchSystems::callIntake |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 4 derived compositions DispatchSystems -> systems, 3 specialisations -> EmergencySystem |
| requirement: dispatch within stated time after call answered | partly | REQ-2 DispatchWithinSixtySeconds: "within 60 seconds of triage completion" - stated time, but measured from triage completion, not call answer |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | SV-5a full (every activity has a function), all 3 requirements satisfied by systems and now carry Ids (REQ-1..3). Capabilities still not linked to activities/systems; requirements not traced to activities. |
| Decomposition sanity | 4 | Sensible 4-system chain (call intake, location, CAD, mobile terminal), PSAP/agency orgs, NENA i3 + CAP. OV-5b now has a real parent activity with 4 steps (run 16 gap fixed). CallTaker again inserted; MobileTerminal does not specialise EmergencySystem. |
| Cross-view consistency | 4 | OV-2/OV-6c same 4 exchanges; SV-2/SV-10c same 4 flows; SV-4 now has StatusUpdate ReportStatus->TrackUnit (run 16 gap fixed). But SV-4 has no DispatchOrder flow from SendOrder (CAD) to ReportStatus (terminal), while SV-2 carries orderData cad->terminal; sentToTrack stays inside CAD. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 3 | yes; clean |
| OV-1 | 5 | weak: connector chain only |
| OV-2 | 5 | yes, but connector, assignUnit and reportStatus run as three parallel lines into dispatcher's right side |
| OV-5b-HandleEmergency | 5 | yes; 4 steps, successions and item flows; each succession and flow drawn as duplicate parallel arrows |
| OV-6c | 5 | yes; clean |
| SV-1 | 5 | yes; callIntake->cad connector detours along left frame |
| SV-1-Structure | 6 | yes, minor crowding (see 6) |
| SV-2 | 5 | yes; incidentData hugs left frame, label floats below location |
| SV-4 | 10 | mostly; label placement poor (see 3) |
| SV-10c | 5 | yes; clean |

## Deficiencies (tool, generator, document, diagrams)
1. **Requirement timing anchor.** REQ-2 DispatchWithinSixtySeconds is measured "within 60 seconds of triage completion", not after the call is answered as the case requires.
2. **Caller -> dispatcher incident report mediated by CallTaker** (reportEmergency caller->callTaker, handOffIncident callTaker->dispatcher); same as runs 11-16.
3. **SV-4 edge labels misplaced.** "locatedToRecommend : IncidentRecord" sits at ~(1300,409) on the RecommendUnit->SendOrder edge, directly under "recommendToSend : DispatchOrder", although its own edge runs LocateCaller->RecommendUnit at y ~398 and enters RecommendUnit from below. "callToLocate : EmergencyCall" sits below CallIntakeSystem at y ~495, ~90 px from its edge (y ~404). "statusToTrack" label sits below MobileTerminal, away from its edge. statusToTrack exits through MobileTerminal's right border.
4. **SV-4 missing order to terminal.** No DispatchOrder flow SendOrder -> ReportStatus; SV-2/SV-10c carry orderData cad->terminal, so that interface has no function-level counterpart. sentToTrack (DispatchOrder SendOrder->TrackUnit) is internal to CAD instead.
5. **Incomplete system taxonomy.** MobileTerminal is a #System def without :> EmergencySystem (SV-1-Structure shows 3 of 4 specialisations).
6. **SV-1-Structure crowding.** All four composition diamonds stack on DispatchSystems' right edge (y ~126-318); CallIntakeSystem specialisation runs up along x ~1107 past LocationService and MobileTerminal; DispatchSystem specialisation leaves its right edge then drops. Role labels sit at the target end, acceptable.
7. **OV-1 as generated** is only the OV-2 connector chain (generator default, unchanged since run 11).
8. **OV-5b duplicate arrows.** Each step pair has a solid succession and a dashed flow drawn side by side (receive->triage, triage->dispatch, dispatch->monitor), doubling the edges; no flow carries StatusUpdate into monitor.
9. **OV-2 bunching.** dispatcher<->responder connector, assignUnit and reportStatus run as three parallel lines along y ~756-824 into dispatcher's right edge, labels between them.
10. **Capabilities not traced.** CallHandlingCapability and ResponderDispatchCapability have no link to activities, systems or requirements.

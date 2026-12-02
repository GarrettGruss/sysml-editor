# Grade: one-liner run 15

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
| capability: Receive emergency calls | found | Model::CallHandling ("answer 911 calls and capture the nature and location of the emergency") |
| capability: Dispatch responders | found | Model::ResponderDispatch; both specialise EmergencyResponse |
| performer: Caller | found | Model::Caller |
| performer: Dispatcher | found | Model::Dispatcher |
| performer: Responder | found | Model::Responder |
| exchange: incident report caller -> dispatcher | partly | emergencyCall (EmergencyCall) caller -> callTaker, then incidentRecord (IncidentRecord) callTaker -> dispatcher. CallTaker mediation again (runs 11-14). |
| exchange: dispatch order dispatcher -> responder | found | OperationalNodes::dispatchOrder (DispatchOrder) |
| system: call handling system | partly | Model::CallSystem, "Telephony system that receives 911 calls and caller location"; matches in role, but named and scoped as telephony only (run 14 had CallHandlingSystem). |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 4 derived compositions DispatchSystems -> systems and 4 specialisations -> EmergencySystem (fixed since run 14). |
| requirement: dispatch within stated time after call answered | partly | R-2 DispatchTime: "recommend a responder within 10 seconds of incident creation" - recommend, not dispatch; clock starts at incident creation, not call answer. |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | Functions allocated to systems and to activities (SV-5a full); requirements now satisfied by systems (R-1..R-3). Capabilities not linked to activities or systems; no requirement traces to an operational activity. |
| Decomposition sanity | 4 | Sensible 4-system SoS (telephony, CAD, GIS, radio) with an EmergencySystem generalisation, PSAP/agency orgs, NENA i3 standard, 4-step HandleEmergency. CallTaker again inserted between caller and dispatcher; no responder-side system (vehicle terminal). |
| Cross-view consistency | 4 | OV-2/OV-6c carry the same 4 exchanges; SV-2/SV-10c the same 4 flows; SV-4 now carries a StatusReport flow. But SV-4 sends status to PlotPositions (MappingSystem) while SV-2/SV-10c send status radio -> dispatchSystem and have no radio/dispatch -> mapping status path; SV-2 sends IncidentRecord dispatch -> mapping, SV-4 has no such function flow. CV-2 shows the SV-4 function flows as loops on the Model package. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | partly: 2 clean specialisations, but 4 stray dashed flow loops (StatusReport, IncidentRecord, EmergencyCall, DispatchOrder) drawn from Model to itself around the frame |
| OV-1 | 5 | weak: connector chain only |
| OV-2 | 5 | partly: responder placed left of dispatcher, flows double back |
| OV-5b-HandleEmergency | 7 | yes; clean vertical flow |
| OV-6c | 5 | yes |
| SV-1 | 5 | yes |
| SV-1-Structure | 6 | partly: composition and specialisation both present, crowded routing |
| SV-2 | 5 | yes, minor label/routing issues |
| SV-4 | 9 | yes, but very tall (1600x2501) with long detours |
| SV-10c | 5 | yes; two labels crossed by lifelines |

## Deficiencies (tool, generator, document, diagrams)
1. **CV-2 shows stray flow edges.** Model-CV-2.sysmld edges e1-e4 are the package-level SV-4 flows (callToRecord, recordToRecommend, recommendToTransmit, transmitToPlot) with source = target = n1 (Model package), drawn as dashed loops around the package frame labelled StatusReport (top), IncidentRecord (left), EmergencyCall (right), DispatchOrder (bottom). They have nothing to do with the capability taxonomy. The flows' ends are action defs not on the diagram, so they were collapsed onto the package. Generator or diagram should drop flows whose ends are not shown.
2. **OV-2 layout.** Responder (x ~645-940, y 150-237) sits left of dispatcher (x ~1232-1528), so the dispatcher->responder DispatchOrder flow runs right-to-left and the StatusReport and DispatchOrder edges share a vertical jog at x ~1088 between y 165-228; the "DispatchOrder" label (1118-1200, 195) sits between the two lines, unclear which it names. The callTaker->dispatcher connector and IncidentRecord flow climb from y 335/355 to dispatcher's lower-left with two parallel jogs at x ~1153 and ~1173.
3. **SV-1-Structure crowding.** All four composition diamonds stack on DispatchSystems' right edge (y 60-132); the radioSystem composition has a kink at (565, 98-108) and rides over the RadioSystem box's top area to EmergencySystem's line at x 1105; the radioSystem->EmergencySystem specialisation and the composition share the x 1105 trunk, so the radio composition reads as ending at EmergencySystem. Labels "mappingSystem" (282-388, 367) and "dispatchSystem" (422-527, 305) sit far from their target boxes (MappingSystem at y 613-738). Four specialisation arrowheads stack on EmergencySystem's left edge (y 257-333).
4. **SV-4 size and detours.** 1600x2501 px; the EmergencyCall flow leaves AnswerAndLocate leftward to x ~20 and runs down ~700 px to RecordIncident; DispatchOrder runs from RecommendUnit down past RadioSystem's right edge and enters TransmitOrders from the right; StatusReport exits TransmitOrders left through RadioSystem's border. Large empty bands between system boxes (y ~330-570, ~890-1130).
5. **SV-2 routing.** Radio sits left of dispatch, so DispatchOrder runs right-to-left; DispatchOrder/StatusReport double edges both jog at x ~483, with "StatusReport" label (370-448, 222) between the two lines. EmergencyCall edge enters dispatchSystem's lower-left at y 252 just under the StatusReport arrowhead at y 230.
6. **SV-10c label overlap.** "orderDataMsg : DispatchOrder" and "statusDataMsg : StatusReport" labels centred at x ~1004 are crossed by the mappingSystem lifeline (x 1004).
7. **OV-1 as generated** is only the OV-2 connector chain, no flows or concept graphic (generator default, unchanged since run 11).
8. **Caller -> dispatcher incident report** mediated by an added CallTaker (runs 11-14 same).
9. **Dispatch-time requirement** is "recommend a responder within 10 seconds of incident creation": recommend not dispatch, and the clock starts at incident creation rather than call answer.
10. **Call handling system** is CallSystem, scoped as telephony only; incident recording lives in DispatchSystem.
11. **System views disagree on status and mapping flows.** SV-4: StatusReport TransmitOrders -> PlotPositions (radio -> mapping); SV-2/SV-10c: statusData radio -> dispatch, no radio -> mapping interface or connector (SV-1 has connectors call-dispatch, dispatch-mapping, dispatch-radio only). SV-2's IncidentRecord dispatch -> mapping has no SV-4 function flow.
12. **Capabilities not traced.** CallHandling and ResponderDispatch have no link to activities, systems or requirements (no CV-6/CV-5 type trace).

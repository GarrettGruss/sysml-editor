# Grade: one-liner run 23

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
| capability: Dispatch responders | found | IncidentDispatch; plus FieldCoordination |
| performer: Caller | found | Caller, OperationalNodes::caller |
| performer: Dispatcher | found | Dispatcher, in Psap and OperationalNodes |
| performer: Responder | found | Responder, ResponderAgency::crew, OperationalNodes::responder |
| exchange: incident report caller -> dispatcher | partly | callData (EmergencyCall) caller -> callTaker, then incidentData (IncidentReport) callTaker -> dispatcher; mediated by CallTaker, realistic |
| exchange: dispatch order dispatcher -> responder | found | orderData (DispatchOrder); statusData feedback responder -> dispatcher |
| system: call handling system | found | CallSystem (NENA i3), DispatchSystems::callSystem |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 4 compositions DispatchSystems -> systems; CallSystem, DispatchSystem :> EmergencySystem (RadioSystem, MobileTerminal not specialised) |
| requirement: dispatch within stated time after call answered | missing | REQ-1..4 (AcceptEmergencyCalls, SendResponders, DeliverOrders, ReportUnitStatus) satisfied by the four systems; none states a time bound |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 3 | 7 functions each allocated to a system and an activity; 4 requirements with Ids, each satisfied; NENA i3 and EDXL cited. No timing requirement; capabilities not linked to activities/systems. |
| Decomposition sanity | 4 | Caller, CallTaker, Dispatcher, Responder; Psap and ResponderAgency; Call/CAD/Radio/MobileTerminal under one parent. Status loop now modelled (statusData, ReportStatus -> RelayStatus -> RecordIncident). Specialisation only for 2 of 4 systems. |
| Cross-view consistency | 4 | OV-2/OV-6c same 4 exchanges; SV-2/SV-10c same 5 flows, types match SV-4. OV-5b has no flow for StatusUpdate (trackResponse) though OV-2 statusData does; SV-4 has no function flow for incidentRecord's counterpart from DispatchSystem to radio beyond recommendToTransmit. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes; 823x302 |
| OV-1 | 5 | weak: connector chain only (generator default), 2x2 chain bends back |
| OV-2 | 5 | yes; flows only (accepted); 801x328 |
| OV-5b-HandleEmergency | 7 | yes; snake second column runs upward (pending decision); 831x520 |
| OV-6c | 5 | yes; 736 wide |
| SV-1 | 5 | yes; 2x2 chain bends back, same as OV-1 |
| SV-1-Structure | 6 | yes; specialisation edges merge onto one trunk; 1096x536 |
| SV-2 | 5 | readable but tight: orderToRadio / statusToDispatch labels at y250 / y272.7 between dispatchSystem and radioSystem, nearly touch |
| SV-4 | 11 | weak: 1369x647; DispatchSystem frame 894 px wide with RecordIncident and RecommendUnits far apart; recommendToTransmit loops under the whole diagram |
| SV-10c | 5 | yes; 988 wide |

## Deficiencies (tool, generator, document, diagrams)
1. **SV-4 layout (tool).** DispatchSystem frame 894 px wide (others 282-309), its two functions far apart; recommendToTransmit routed under the whole diagram; viewBox 1369x647. Builder note confirmed.
2. **SV-2 parallel flows (tool, minor).** The two opposite flows between dispatchSystem and radioSystem run ~20 px apart; labels at y250 and y272.7 nearly touch. Confirmed.
3. **2x2 chain bends back (tool, minor).** OV-1 and SV-1 lay a 4-node chain as a U, last edge runs back leftward. Confirmed.
4. **SV-1-Structure specialisation trunk (tool, minor).** Specialisation edges merge onto one shared trunk; acceptable, reads as one generalisation set. Confirmed.
5. **Flow-end tool description (tool, doc).** Description implies package-level flow ends are usage paths (`answer.out`) but action def names are accepted (used at model lines 238-240). Builder report; consistent with model.
6. **Plan SV-2 note easy to miss (tool, minor UX).** Note about SV-2 flows with no matching SV-4 function flow; not a gap. Builder report.
7. **OV-5b snake (tool, known/pending decision).** Second column runs upward. Recorded, not new.
8. **OV-1 as generated (generator).** Connector chain only, no concept content (unchanged).
9. **No timing requirement (model).** Prompt implies dispatch time; no requirement states one.
10. **Capabilities not traced (model).** CallHandling/IncidentDispatch/FieldCoordination have no links to activities, systems or requirements.
11. **No status flow in OV-5b (model).** statusData in OV-2 has no activity-level flow; trackResponse consumes only DispatchOrder.

Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; OV-5b merges succession and flow into one «succession flow» arrow; screenshots render the fitted view (accepted).

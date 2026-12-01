# Grader report: one-liner, run 6

## 1. Deterministic
| Check | Result |
|---|---|
| parses | pass (2 files) |
| unresolved-zero | pass |
| views-17 | pass |
| links-resolve | pass |
| sysml_validate | 0 problems |
| dodaf plan gaps | 0 (missing: OV-1 has no OV1Graphic, so a drawing is used; not a gap) |

## 2. Coverage
| Item | Status | Evidence |
|---|---|---|
| capability: Receive emergency calls | found | Model::Ops::CallHandlingCapability (#Capability, "accept, locate and triage emergency calls") |
| capability: Dispatch responders | found | Model::Ops::UnitDispatchCapability (#Capability, "select and send ... responders") |
| performer: Caller | found | Model::Ops::OpsContext::caller : CallerRole (#OperationalPerformer) |
| performer: Dispatcher | found | Model::Ops::OpsContext::dispatcher : DispatcherRole |
| performer: Responder | found | Model::Ops::OpsContext::fieldResponder : FieldResponderRole[1..*] |
| exchange: incident report caller -> dispatcher | partly | Routed through a call taker: OpsContext::reportEmergency (EmergencyCall, caller->callTaker) + passIncident (IncidentReport, callTaker->dispatcher). No direct exchange, but realistic for a PSAP |
| exchange: dispatch order dispatcher -> responder | found | Model::Ops::OpsContext::assignUnit of DispatchOrder from dispatcher to fieldResponder |
| system: call handling system | partly | No single system with that name; the role is split over Model::Sys::TelephonyGateway and Model::Sys::CallTakerConsole (#System) |
| requirement: dispatch within stated time after call answered | found | Model::Reqs::DispatchLatency (REQ-004): "priority 1 incidents shall be dispatched within 60 seconds of call answer" |

Found 7, partly 2, missing 0.

## 3. Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability to source | 4 | Every element of the one-liner is modelled and requirements are satisfied by allocated system functions; extras (hospital, supervisor, standards) are plausible elaboration not in the source. |
| Decomposition sanity | 4 | Clean Data/Ops/Sys/Reqs/Std split, 8-step HandleEmergencyCall flow allocated to 9 systems; but the OV-5b leaf actions have no inner content, and no single "call handling system" aggregate. |
| Cross-view consistency | 4 | OV-2 flows, OV-6c messages and SV flows use the same item defs and order; allocations tie each activity to a system; minor duplication (OV-1/OV-2/Ops-Interconnection all show the same OpsContext). |

## 4. Diagram legibility
| Diagram | Kind | Nodes | Note |
|---|---|---|---|
| Model-CV-2.sysmld | general | 17 | ok |
| Model-OV-1.sysmld | general | 7 | ok |
| Model-OV-2.sysmld | interconnection | 7 | ok (duplicates Model-Ops-Interconnection) |
| Model-Ops-Interconnection.sysmld | interconnection | 7 | redundant with OV-2 |
| Model-Ops-ActionFlow.sysmld | actionFlow | 11 | ok |
| Model-Ops-Sequence.sysmld | sequence | 6 | redundant with OV-6c |
| Model-OV-6c.sysmld | sequence | 6 | ok |
| Model-OV-5b-receiveCall.sysmld | actionFlow | 1 | single-node, useless |
| Model-OV-5b-locateCaller.sysmld | actionFlow | 1 | single-node, useless |
| Model-OV-5b-classifyIncident.sysmld | actionFlow | 1 | single-node, useless |
| Model-OV-5b-selectResponders.sysmld | actionFlow | 1 | single-node, useless |
| Model-OV-5b-dispatchUnits.sysmld | actionFlow | 1 | single-node, useless |
| Model-OV-5b-monitorResponse.sysmld | actionFlow | 1 | single-node, useless |
| Model-OV-5b-notifyReceivingFacility.sysmld | actionFlow | 1 | single-node, useless |
| Model-OV-5b-closeIncident.sysmld | actionFlow | 1 | single-node, useless |
| Model-Reqs.sysmld | requirements | 11 | ok |
| Model-SV-1.sysmld | interconnection | 14 | ok |
| Model-SV-2.sysmld | interconnection | 14 | ok |
| Model-SoS-Interconnection.sysmld | interconnection | 10 | partly redundant with SV-1/SV-2 |
| Model-SV-10c.sysmld | sequence | 8 | ok |
| Model-SV-4.sysmld | actionFlow | 10 | rooted at CadServer::recommendUnits only, so SV-4 covers one function |

Flags: 8 single-node OV-5b diagrams. The generator made one OV-5b per #OperationalActivity leaf action instead of one for HandleEmergencyCall (the useful 11-node flow is in Model-Ops-ActionFlow.sysmld, which is not the OV-5b). This looks like a tool or annotation-placement issue worth a bug. Lint warnings: none (sysml_validate empty, plan gaps empty).

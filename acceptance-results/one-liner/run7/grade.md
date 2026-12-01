# Grade: one-liner, run 7

## Automatic checks
grade-cli: parses, unresolved-zero, views-17, links-resolve, sv1-structure all pass (0 problems). sysml_validate: 0 problems. DoDAF plan: 17/17 views planned, **0 gaps**; missing: OV-1 has no OV1Graphic (a drawn diagram is used instead).

## Must-contain
| Item | Result | Evidence |
|---|---|---|
| capability: Receive emergency calls | found | Model::Capabilities::EmergencyCallHandling |
| capability: Dispatch responders | found | Model::Capabilities::ResponderDispatch |
| performer: Caller | found | Model::Operations::DispatchEnterprise::caller : Caller |
| performer: Dispatcher | found | DispatchEnterprise::psap::dispatcher : Dispatcher |
| performer: Responder | found | ResponderUnit (fire.engine, ems.ambulance, police.patrolCar) |
| exchange: incident report caller -> dispatcher | partly | reportEmergency (EmergencyCall, caller -> callTaker), then handOffIncident (IncidentReport, callTaker -> dispatcher); goes through a call taker |
| exchange: dispatch order dispatcher -> responder | found | dispatchFire/dispatchEms/dispatchPolice of DispatchOrder |
| system: call handling system | found | Model::Systems::EmergencyDispatchSystem (with TelephonyGateway, ComputerAidedDispatch) |
| view: SV-1 structure with composition and specialisation | partly | Model-SV-1-Structure.sysmld shows 7 system defs; composition from EmergencyDispatchSystem parts, but the model has no specialisation (:>) at all |
| requirement: dispatch within stated time after call answered | partly | Requirements::DispatchLatency (REQ-2): 60 s from incident *classified*, not from call answered; REQ-1 covers answer time |

Score: 7 found, 3 partly, 0 missing.

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability to source | 4 | Every element ties to "911 calls -> responders"; requirements satisfied by functions, functions allocated to activities; capabilities are not linked to activities or systems. |
| Decomposition sanity | 4 | Clean ops/systems/data/standards split, sensible org->role nesting and 7-step activity/function chains; no specialisation hierarchy (e.g. ResponderUnit kinds are only usages). |
| Cross-view consistency | 4 | OV-5b 7 activities map 1:1 via allocation to SV-4's 7 functions; OV-2/OV-6c and SV-1/SV-10c share the same flows/messages; SV-4 diagram root is an odd choice (answer instead of DispatchFunctionalFlow). |

## Diagrams (nodes / edges)
| Diagram | Kind | Root | Nodes | Edges |
|---|---|---|---|---|
| CV-2 | general | Capabilities | 4 | 0 |
| OV-1 | general | DispatchEnterprise | 11 | 0 |
| OV-2 | interconnection | DispatchEnterprise | 11 | 8 |
| OV-5b-HandleEmergency | actionFlow | HandleEmergency | 10 | 8 |
| OV-6c | sequence | DispatchEnterprise | 5 | 4 |
| SV-1 | interconnection | EmergencyDispatchSystem | 6 | 4 |
| SV-1-Structure | general | Systems | 7 | 0 stored |
| SV-2 | interconnection | EmergencyDispatchSystem | 6 | 3 |
| SV-4 | actionFlow | DispatchFunctionalFlow::answer | 7 | 6 |
| SV-10c | sequence | EmergencyDispatchSystem | 5 | 4 |

Purpose: **OV-5b** clear (start -> 7 activities -> done). **SV-4** clear (7 chained system functions) though rooted on `answer`. **SV-1-Structure** weak: system defs and the composite only, no specialisation, so it adds little beyond SV-1.

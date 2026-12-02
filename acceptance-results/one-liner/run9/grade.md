# Grade: one-liner run 9

## Automatic checks
grade-cli: parses, unresolved-zero, views-17, links-resolve, sv1-structure all pass. sysml_validate: 0 problems. dodaf plan: 0 gaps; missing only OV1Graphic (OV-1 is drawn instead).

## Must-contain
| Item | Result | Evidence |
|---|---|---|
| capability Receive emergency calls | found | Model::EmergencyDispatch::CallHandlingCapability (#Capability, vision "Calls are answered...") |
| capability Dispatch responders | found | Model::EmergencyDispatch::ResponderDispatchCapability |
| performer Caller | found | Model::EmergencyDispatch::Caller |
| performer Dispatcher | found | Model::EmergencyDispatch::Dispatcher |
| performer Responder | found | Model::EmergencyDispatch::FieldResponder |
| exchange incident report caller to dispatcher | partly | DispatchOperations::callFlow (EmergencyCall, caller to callTaker) + incidentFlow (IncidentReport, callTaker to dispatcher); report goes via a CallTaker |
| exchange dispatch order dispatcher to responder | found | DispatchOperations::orderFlow (DispatchOrder, dispatcher to responder) |
| system call handling system | found | Model::EmergencyDispatch::CallHandlingSystem |
| view SV-1 structure with composition and specialisation | partly | EmergencyDispatch-SV-1-Structure.sysmld: 4 composition edges from DispatchSystems; no specialisation, since no system definition specialises another |
| requirement dispatch within stated time after answer | found | Model::EmergencyDispatch::DispatchWithinSixtySeconds (R2, 60 s from call answer, priority 1) |

## Scores
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | Four requirements, each satisfied by a system function. Functions are allocated to systems and to operational activities. R2 is satisfied by RecommendUnits rather than SendDispatchOrder. |
| Decomposition sanity | 4 | The capability taxonomy, the 5-step activity chain, 4 performers, 3 organizations and 4 systems are coherent. There is no system specialisation. |
| Cross-view consistency | 5 | The OV-2 flows match the OV-6c messages. The SV-2 flows match the SV-10c messages. The SV-4 functions are allocated to the SV-1 parts. Exchange item types are reused across views. |

## Diagrams (node counts)
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes, capability taxonomy |
| OV-1 | 5 | weak: general view of the performers, a stand-in for a concept graphic |
| OV-2 | 5 | yes |
| OV-5b HandleEmergency | 6 | yes |
| OV-6c | 5 | yes |
| SV-1 (interconnection) | 5 | yes |
| SV-1-Structure | 6 | yes, but composition only |
| SV-2 | 5 | yes; it largely duplicates SV-1 (same root and parts) |
| SV-4 | 9 | yes |
| SV-10c | 5 | yes |

## Deficiencies (tool, not modelling)
- grade-cli `sv1-structure` passes although the SV-1 structure diagram has no specialisation edges. The check does not enforce the "composition and specialisation" requirement.
- SV-1 (interconnection) and SV-2 are generated with the same root and contents, so the two views are near-duplicates.
- Otherwise none observed: all 10 diagram images were rendered and linked, and there are no gaps.

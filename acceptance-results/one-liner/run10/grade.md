# Grade: one-liner, run 10

## Mechanical checks
| Check | Result |
|---|---|
| grade-cli: parses / unresolved-zero / views-17 / links-resolve / sv1-structure | all pass (0 problems) |
| sysml_validate | 0 problems |
| dodaf_generate plan: gaps | 0 (missing: OV-1 `OV1Graphic` only) |

## Must-contain
| Item | Status | Evidence |
|---|---|---|
| capability: Receive emergency calls | found | Model::Capabilities::CallHandling |
| capability: Dispatch responders | found | Model::Capabilities::IncidentDispatch |
| performer: Caller | found | Model::Operational::Caller |
| performer: Dispatcher | found | Model::Operational::Dispatcher |
| performer: Responder | found | Model::Operational::Responder |
| exchange: incident report caller -> dispatcher | partly | via CallTaker: EmergencyResponseOperations::reportEmergency (caller->callTaker), ::handOffIncident (callTaker->dispatcher) |
| exchange: dispatch order dispatcher -> responder | found | EmergencyResponseOperations::sendDispatch of DispatchOrder |
| system: call handling system | found | Model::Systems::CallHandlingSystem |
| view: SV-1 structure with composition and specialisation | partly | Model-SV-1-Structure.sysmld: 5 composition edges, no specialisation (no system generalisation in model) |
| requirement: dispatch within stated time after answer | found | Model::Needs::DispatchTime (REQ-002, 60 s of call answer) |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | Ops activities <- system functions, functions -> systems, requirements satisfied by systems; requirements not tied to capabilities, MobileDataTerminal has no function. |
| Decomposition sanity | 4 | Clean capability tree, PSAP/agency orgs, 5-part system with 1..* terminals; HandleEmergency is a sensible linear flow. |
| Cross-view consistency | 4 | OV-2 flows match OV-6c messages, SV-2 matches SV-10c except updateUnitStatus (unitLocation->dispatch) has no SV-10c message. |

## Diagrams
| Diagram | Nodes / edges | Clear purpose |
|---|---|---|
| CV-2 | 5 / 3 specialisation | yes |
| OV-1 | 5 / 0 | weak: same parts as OV-2 without flows |
| OV-2 | 5 / 4 flows | yes |
| OV-5b HandleEmergency | 9 (incl. start/done) / 7 successions | yes |
| OV-6c | 4 lifelines / 4 messages | yes |
| SV-1 | 8 / 0 | partly: parts and items only, no interfaces |
| SV-1-Structure | 7 / 5 composition | yes |
| SV-2 | 6 / 5 flows | yes |
| SV-4 | 11 / 11 (flows + allocations) | yes |
| SV-10c | 5 lifelines / 4 messages | yes |

SVGs render legibly; no overlaps found in SV-1-Structure.

## Deficiencies (tool, not builder)
- OV-1 fallback with no `OV1Graphic` is a plain parts box with no edges, nearly a copy of OV-2 minus the exchanges; it adds nothing as a high-level concept graphic.
- SV-1 interconnection diagram has no edges (SV-1 and SV-2 show the same parts, SV-1 without connections), so SV-1 and SV-2 overlap with little difference.
- Package frame label ("Systems", "Capabilities") is drawn centred in the body below the tab, not in the name tab (SV-1-Structure, CV-2, SV-4).

# Grade: one-liner, run 8

## Automated checks
grade-cli: parses pass, unresolved-zero pass, views-17 pass, links-resolve pass, **sv1-structure FAIL** (no composition edge in the SV-1 structure diagram).
sysml_validate: 0 problems. sysml_dodaf_generate plan: **0 gaps**; missing: OV-1 -> OV1Graphic (a drawing is used instead).

## Must-contain
| Item | Result | Evidence |
|---|---|---|
| capability: Receive emergency calls | found | Model::Capabilities::EmergencyCallHandling |
| capability: Dispatch responders | found | Model::Capabilities::ResponderDispatch |
| performer: Caller | found | Model::Operational::Caller |
| performer: Dispatcher | found | Model::Operational::Dispatcher |
| performer: Responder | found | Model::Operational::ResponderUnit |
| exchange: incident report caller -> dispatcher | partly | DispatchOperations::handOffIncident (IncidentReport) runs callTaker -> dispatcher; caller sends EmergencyCall to callTaker (reportEmergency) |
| exchange: dispatch order dispatcher -> responder | found | DispatchOperations::assignResponders |
| system: call handling system | found | Model::Systems::CallAnsweringSystem (inside EmergencyDispatchSystem) |
| view: SV-1 structure with composition + specialisation edges | missing | Model-SV-1-Structure.sysmld has 6 nodes, 0 edges; EmergencyDispatchSystem (the composite) is not shown; no specialisation exists in the model |
| requirement: dispatch within stated time after answer | found | Model::Needs::DispatchPromptly (REQ-2, 60 s after call answered, 90% high-severity) |

## Scores
| Criterion | Score | Reason |
|---|---|---|
| Traceability to source | 4 | All prompt concepts present with docs; satisfy links for 3 reqs and 5 OV-5->SV-4 allocations; capabilities not linked to activities/systems. |
| Decomposition sanity | 4 | Clean EmergencyDispatchSystem with 5 subsystems and a 5-step activity flow; no specialisation; unused attribute defs in Standards. |
| Cross-view consistency | 4 | OV-2/OV-6c and SV-2/SV-10c carry the same exchanges in matching order; SV-1 structure view does not show the composition defined in the model. |

## Diagrams
| Diagram | Nodes | Purpose |
|---|---|---|
| Model-CV-2 (general) | 4 | Capability taxonomy; flat (3 caps, no hierarchy) - weak |
| Model-OV-1 (general) | 5 | Concept of operations; clear |
| Model-OV-2 (interconnection) | 5 | Operational performer flows; clear |
| Model-OV-5b-HandleEmergency (action flow) | 8 | Activity sequence; clear |
| Model-OV-6c (sequence) | 5 | Event trace; clear |
| Model-SV-1-Structure (general) | 6 | System structure; unclear - no edges, composite missing |
| Model-SV-1 (interconnection) | 6 | Systems interfaces; clear but near-duplicate of SV-2 |
| Model-SV-2 (interconnection) | 6 | Resource flows; same root/nodes as SV-1 |
| Model-SV-4 (action flow) | 5 | System functions + flows; clear |
| Model-SV-10c (sequence) | 5 | System event trace; clear |

## Deficiencies (editor / generator / document / diagrams)
1. Generator: SV-1 structure diagram (root Model::Systems) shows only the #System-tagged part defs and omits the untagged composite EmergencyDispatchSystem, so the composition it defines (5 part usages) yields no edges; diagram has 0 edges and fails the sv1-structure check.
2. Generator: SV-1 interconnection and SV-2 are created with the same kind, root and node set, so the two views are visually near-identical.
3. Generator: CV-2 with no capability specialisation renders as a flat box of 3 nodes with no edges, and the plan reports no gap or warning for it (likewise none for the edge-less SV-1 structure).

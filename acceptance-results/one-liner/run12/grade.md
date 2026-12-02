# Grade: one-liner run 12

## Automated
| Check | Result |
|---|---|
| grade-cli parses / unresolved-zero / views-17 / links-resolve | pass (0 problems) |
| grade-cli sv1-structure | FAIL (1): "no composition edge in the SV-1 structure diagram" |
| docs/dodaf/images | all 10 linked SVGs present (run 11 broken-image defect fixed) |

## Must-contain
| Item | Status | Evidence |
|---|---|---|
| capability: Receive emergency calls | found | Model::CallHandling ("answer, locate and triage 911 calls") |
| capability: Dispatch responders | found | Model::IncidentDispatch |
| performer: Caller | found | Model::Caller |
| performer: Dispatcher | found | Model::Dispatcher |
| performer: Responder | found | Model::Responder |
| exchange: incident report caller -> dispatcher | partly | Caller sends EmergencyCall to CallTaker (reportEmergency); IncidentReport goes callTaker -> dispatcher (handOffIncident). Intermediate CallTaker again. |
| exchange: dispatch order dispatcher -> responder | found | operations::sendOrder (DispatchOrder) |
| system: call handling system | found | Model::CallSystem |
| view: SV-1 structure with composition and specialisation | missing | Model-SV-1-Structure.sysmld shows 4 unconnected system part defs; no composition and no specialisation edges (no system-of-systems part def exists; dispatchSystems is an untyped part usage) |
| requirement: dispatch within stated time after call answered | found | REQ-2 DispatchWithinSixtySeconds: "within 60 seconds of call answer for high-priority incidents" (limited to high priority) |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | Functions allocated to activities and to systems; requirements satisfied by systems. Capabilities not linked to activities/systems; requirements not linked to functions. |
| Decomposition sanity | 3 | Clean capability taxonomy and PSAP/agency orgs, but no system-of-systems definition: systems only appear as parts of an untyped `dispatchSystems` usage, so SV-1 structure is empty of edges. |
| Cross-view consistency | 4 | OV-2/OV-6c and SV-2/SV-4 agree. SV-10c omits vehicleLocator/positionData that SV-2 and SV-4 show. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes, 2 specialisation edges |
| OV-1 | 5 | weak: connector chain only, same as OV-2 without flows |
| OV-2 | 5 | partly: flows and connectors overlap, labels hard to attribute |
| OV-5b-HandleEmergency | 8 (5 actions + start/done) | yes, large empty band at top |
| OV-6c | 5 | yes |
| SV-1 | 5 | yes (connectors only) |
| SV-1-Structure | 5 | no: four boxes, no edges |
| SV-2 | 5 | yes |
| SV-4 | 10 | yes, functions nested in allocated systems |
| SV-10c | 4 | yes, but vehicleLocator left out |

## Deficiencies (tool, generator, document, diagrams)
1. **SV-1 structure has no edges.** Model-SV-1-Structure.sysmld (and images/SV-1-Structure.svg) shows CallSystem, CadSystem, RadioSystem, VehicleLocator as loose boxes; `edges: []`. grade-cli sv1-structure fails. The builder never defined a system-of-systems part def composing the systems, and the generator/skill did not warn that the SV-1 structure view would be empty of composition (dodaf plan reported no gap for it).
2. **OV-2 rendering.** Flow edges run on top of the connector edges for the same pairs. The DispatchOrder label floats above the responder/dispatcher gap away from its line; the DispatchOrder and UnitStatus edges between responder and dispatcher run in parallel within a few pixels with crossing arrowheads; the IncidentReport edge is routed down the same vertical channel as the dispatcher/responder edges; "EmergencyCall" label touches the callTaker box border.
3. **SV-4 rendering.** Wide image with small text; the UnitStatus edge (ReportUnitPosition -> RecommendUnit) is routed through the CadSystem doc text ("responder assignments." is struck through by the line and the label sits on it).
4. **OV-5b layout.** About 200 px of empty space between the doc text and the first nodes; the final node sits higher than the actions it ends.
5. **OV-1 as generated** is only the connector chain of the OV-2 parts, no flows or concept graphic (generator default, unchanged from run 11).
6. **SV-10c incomplete vs SV-2.** positionData (vehicleLocator -> cadSystem) appears in SV-2/SV-1/SV-4 but has no message in dispatchSystems, so SV-10c omits vehicleLocator; nothing flags the mismatch.
7. **Caller -> dispatcher incident report** is again mediated by an added CallTaker (same pattern as run 11); acceptable domain-wise but not the literal exchange asked for.

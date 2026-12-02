# Grade: one-liner run 13

## Automated
| Check | Result |
|---|---|
| grade-cli parses / unresolved-zero / views-17 / links-resolve | pass (0 problems) |
| grade-cli sv1-structure | pass (0 problems); run 12 failure fixed |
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
| capability: Receive emergency calls | found | Model::CallHandling ("answer 911 calls and capture the caller's location") |
| capability: Dispatch responders | found | Model::ResponderDispatch |
| performer: Caller | found | Model::Caller |
| performer: Dispatcher | found | Model::Dispatcher |
| performer: Responder | found | Model::Responder |
| exchange: incident report caller -> dispatcher | partly | reportEmergency (EmergencyReport) caller -> callTaker, then handOffIncident (IncidentRecord) callTaker -> dispatcher. Mediated by an added CallTaker again (runs 11, 12). |
| exchange: dispatch order dispatcher -> responder | found | OperationalNodes::sendOrder (DispatchOrder) |
| system: call handling system | found | Model::CallSystem |
| view: SV-1 structure with composition and specialisation | partly | Model-SV-1-Structure.sysmld now shows 3 derived composition edges DispatchSystems -> CallSystem/DispatchSystem/MobileTerminal; no specialisation edges (no system specialises another; the model has no system generalisation at all). |
| requirement: dispatch within stated time after call answered | partly | R2 DispatchWithinSixtySeconds: "within 60 seconds of the incident record being completed" - time measured from record completion, not from call answer. |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | Functions allocated to systems and to operational activities (SV-5a complete); requirements satisfied by systems. Capabilities not linked to activities or systems; requirements not linked to functions or activities. |
| Decomposition sanity | 4 | DispatchSystems system-of-systems composes the three systems (run 12 gap fixed); clean capability taxonomy, PSAP/agency orgs, 5-step HandleEmergency. No system specialisation; CallTaker inserted between caller and dispatcher. |
| Cross-view consistency | 5 | OV-2/OV-6c carry the same four exchanges; SV-2/SV-10c carry the same three flows (run 12 SV-10c omission gone); SV-4 functions/allocations match SV-5a. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes, 2 specialisation edges |
| OV-1 | 5 | weak: connector chain only |
| OV-2 | 5 | partly: overlapping flow labels and edges |
| OV-5b-HandleEmergency | 8 | yes; snake layout, done node at top right |
| OV-6c | 5 | yes |
| SV-1 | 4 | yes (connectors only) |
| SV-1-Structure | 5 | yes, 3 composition edges; labels crowded |
| SV-2 | 4 | partly: overlapping labels |
| SV-4 | 9 | yes, functions nested in systems; small text |
| SV-10c | 4 | yes |

## Deficiencies (tool, generator, document, diagrams)
1. **SV-1 structure lacks specialisation.** Edges are only the 3 derived compositions; the case asks for specialisation too. The model has no system generalisation and neither the skill nor generator prompted for one.
2. **OV-2 label overlap.** "StatusUpdate" and "DispatchOrder" labels are drawn on top of each other (around x 870-1010, y 440) and IncidentRecord sits just below; the handOffIncident, sendOrder and reportStatus flows and two connectors all share one vertical channel at x ~845-870 with arrowheads stacked at the dispatcher's left edge; "EmergencyReport" label sits outside the OperationalNodes frame below the caller edge.
3. **SV-2 label overlap.** "StatusUpdate" and "DispatchOrder" labels overlap each other at about (480-640, 388); the three flows bunch into one channel at x ~540 with arrowheads 10 px apart on dispatchSystem's left edge.
4. **SV-1-Structure crowding.** All three composition diamonds stack on DispatchSystems' right edge; "mobileTerminal" label sits on the DispatchSystems border; dispatchSystem edge takes a long detour down the full height with its label far from the target.
5. **SV-4 label placement.** StatusUpdate label floats at (455, 355) below the edge it names, outside both MobileTerminal and DispatchSystem; wide image (1600 px) with small text.
6. **OV-5b layout.** Final node placed at the top right, above the actions it ends, with the track -> done edge running upward; start node not aligned to the top.
7. **OV-1 as generated** is only the OV-2 connector chain, no flows or concept graphic (generator default, unchanged since run 11).
8. **Caller -> dispatcher incident report** mediated by an added CallTaker (same as runs 11 and 12).
9. **Dispatch-time requirement** measured from incident record completion, not from call answer as the case states.

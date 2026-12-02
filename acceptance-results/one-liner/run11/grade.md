# Grade: one-liner run 11

## Automated
| Check | Result |
|---|---|
| grade-cli parses / unresolved-zero / views-17 / links-resolve / sv1-structure | all pass (0 problems) |
| sysml_validate | 0 problems |
| dodaf plan gaps | 0 (missing: none) |

## Must-contain
| Item | Status | Evidence |
|---|---|---|
| capability: Receive emergency calls | found | Model::Capabilities::CallHandling |
| capability: Dispatch responders | found | Model::Capabilities::IncidentDispatch |
| performer: Caller | found | Model::Operational::Caller |
| performer: Dispatcher | found | Model::Operational::Dispatcher |
| performer: Responder | found | Model::Operational::FieldResponder |
| exchange: incident report caller -> dispatcher | partly | IncidentReport goes callTaker -> dispatcher (DispatchOperations::incidentHandoff); caller sends EmergencyCall to callTaker (callRequest). An intermediate CallTaker was added. |
| exchange: dispatch order dispatcher -> responder | found | DispatchOperations::dispatchInstruction (DispatchOrder) |
| system: call handling system | found | Model::Systems::CallSystem |
| view: SV-1 structure with composition and specialisation | partly | Model-SV-1-Structure.sysmld shows 5 composition edges; there are no specialisation edges because no system specialises another |
| requirement: dispatch within stated time after call answered | partly | Requirements::DispatchTime (REQ-2): 60 s, counted from when the incident record is completed, not from when the call is answered, and only for priority 1 |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | Functions are allocated to systems and to OV-5b activities, and requirements are satisfied by systems and functions. Capabilities are not linked to activities or systems. |
| Decomposition sanity | 4 | Capability taxonomy, PSAP/agency organizations and system-of-systems parts are clean. TrackUnits is allocated to MobileTerminal and statusToTrack comes out of TransmitOrder, both odd. |
| Cross-view consistency | 3 | SV-10c routes the call callSystem -> gis -> cad, but SV-2/SV-1 send callData callSystem -> cad, and GIS produces the IncidentReport. OV views agree with each other. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 5 | yes, generalisation taxonomy |
| OV-1 | 5 | weak: the same as OV-2 without the flows (connectors only), no concept graphic |
| OV-2 | 5 | yes |
| OV-5b-HandleEmergency | 9 (6 actions + start/done) | yes |
| OV-6c | 5 | yes |
| SV-1 | 10 | yes (parts, standards items, connectors) |
| SV-1-Structure | 7 | yes |
| SV-2 | 5 | mostly. gis is left out (it has no flow) |
| SV-4 | 12 | yes, functions nested in their allocated systems |
| SV-10c | 6 | yes |

## Deficiencies (tool, generator, document, diagrams)
1. **Broken image links in the generated document.** docs/dodaf/Model.md links images/OV-2.svg, OV-5b-HandleEmergency.svg, OV-6c.svg, SV-1.svg, SV-1-Structure.svg, SV-2.svg, SV-4.svg and SV-10c.svg, but docs/dodaf/images contains only CV-2.svg and OV-1.svg. Eight of the ten diagram images are missing, and the document does not say so. grade-cli `links-resolve` passed anyway, so that check does not cover image links.
2. **sysml_read_diagram reports no edges for some diagrams.** It returns `edges: []` for Model-SV-1-Structure.sysmld and Model-CV-2.sysmld, while the rendered images show 5 composition edges and 3 specialisation edges.
3. **OV-2 and SV-2 rendering.** Flow edges run on top of connector edges between the same pairs. In OV-2 the UnitStatus label floats far from its edge, and the UnitStatus and DispatchOrder edges between responder and dispatcher overlap. In SV-2 the two DispatchOrder labels and UnitStatus crowd the terminal/radio gap, so you cannot tell which label belongs to which edge.
4. **SV-1-Structure rendering.** The five composition diamonds stack on one point of EmergencyDispatchSystem, and the role labels ("cad", "callSystem") sit far from their lines and are easy to attribute to the wrong edge.
5. **SV-4 rendering.** The image is very wide with small text. The UnitStatus feedback edge (TrackUnits -> RecommendUnits) is routed over the MobileTerminal header and crosses the text of its doc.
6. **OV-1 as generated** is just a connector chain of the OV-2 parts with no flows or graphic, so it adds little beyond OV-2. This is a generator default, not something the builder chose.

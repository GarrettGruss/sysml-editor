# Grade: one-liner run 29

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
| capability: Dispatch responders | found | ResponderDispatch, IncidentTracking :> EmergencyResponse |
| performer: Caller | found | Caller |
| performer: Dispatcher | found | Dispatcher, CallTaker |
| performer: Responder | found | Responder |
| exchange: incident report caller -> dispatcher | partly | emergencyCall (EmergencyCall) caller -> callTaker, incidentRecord (IncidentRecord) callTaker -> dispatcher; mediated, realistic |
| exchange: dispatch order dispatcher -> responder | found | dispatchOrder (DispatchOrder); statusUpdate (StatusUpdate) back |
| system: call handling system | found | CallSystem |
| view: SV-1 structure with composition and specialisation | found | 3 compositions DispatchSystems -> systems; 3 systems :> EmergencySystem |
| requirement: a dispatch requirement, timed if the input gives a number | found | REQ-2 DispatchWithinSixtySeconds ("within 60 seconds ... priority 1"), satisfied by CadSystem; INPUT gives no number |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | 5 functions allocated to systems and to activities (attendScene has none, correctly); 3 requirements with Ids, each satisfied by one system. Capabilities still not linked to activities/systems. |
| Decomposition sanity | 4 | 4 performers + 2 organisations, 3 systems under one parent, linear chains with status return. Only 3 systems (no responder-side terminal); SV-2 has no callSystem path to responders, acceptable for scope. |
| Cross-view consistency | 5 | OV-2, OV-5b, OV-6c, SV-2, SV-4 use the same 4 item types (EmergencyCall, IncidentRecord, DispatchOrder, StatusUpdate). |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes; 833x286 |
| OV-1 | 5 | yes; generator connector drawing (accepted); 2x2 wrapped chain |
| OV-2 | 5 | yes; incidentRecord label under its own edge, grazes callTaker box (see 1) |
| OV-5b-HandleEmergency | 6 | yes; single column, labels beside own edges |
| OV-6c | 4 | yes |
| SV-1 | 4 | yes |
| SV-1-Structure | 5 | yes; compositions plus tree bus with one head at (810,165); 1053x396 |
| SV-2 | 4 | yes, flows only (accepted); single column, labels beside own edges |
| SV-4 | 9 | good; 810x619; no crossing found |
| SV-10c | 3 | yes |

## SV-4 verdict
Reads well. Functions in flow order: receiveCall -> createIncident across the top (y139), IncidentRecord straight down x592 to recommendUnit, DispatchOrder left along y372 to transmitOrder, StatusUpdate to trackStatus at bottom right. All straight or single-bend routes; no crossing (run 28's #302 item 3 crossing not reproduced here). Labels sit on their own edges.

## Deficiencies (tool, generator, document, diagrams)
1. **OV-2 incidentRecord label grazes callTaker (tool, cosmetic).** Edge 256,272 -> 380,272 -> 380,144 -> 504,144 is a short Z (46+128+124 px), not a long detour. Label centred (342.8,285), about x250-436, sits just under its own first segment; left end overlaps callTaker's right edge (x256) by about 6 px. Not ambiguous: no other edge nearby. Builder's "long detour / ambiguous" not confirmed; slight box overlap confirmed.
2. **sysml_dodaf_generate returns two entries with view id "SV-1" (tool, API, minor, NEW).** SV-1 and its structure diagram share the id; the document handles it (SV-1 section with "SV-1 structure" subsection), but a caller cannot address them by id. Builder report, not re-run.
3. **SV-1-Structure composition routes bunched (tool, cosmetic).** Three diamonds stacked 16 px apart at x277 (y130/146/162) with risers at x390, x317, x301; readable, no crossings. "Cramped" confirmed only as tight spacing.
4. **OV-1 callTaker -> dispatcher Z connector (tool, accepted).** 256,272 -> 302.5 -> 144 -> 349: the accepted 2x2 wrapped chain and generator drawing; not a long detour. Builder's note not confirmed as a defect.
5. **Capabilities not traced to activities/systems (model).**
6. **Exchange caller -> dispatcher mediated by CallTaker (model choice, acceptable).**

Known open: buildSvg speed (#296); #302 item 3 SV-4 crossing (not present this run).
Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; wrapped chains read top to bottom; SV-4 functions follow flow order; OV-5b merges succession and flow into one «succession flow» arrow; OV-1 is the generator's connector drawing; specialisations on one tree bus with one arrowhead; screenshots need the diagram opened first and show the editor.

## Verdict
New tool defects remaining: one minor API issue (duplicate "SV-1" view id in sysml_dodaf_generate output) and one cosmetic label overlap of about 6 px in OV-2. Neither affects the generated document's correctness. No new diagram-routing defects.

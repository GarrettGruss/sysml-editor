# Grade: one-liner run 27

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
| capability: Dispatch responders | found | IncidentDispatch, ResponderCoordination :> EmergencyResponse |
| performer: Caller | found | Caller, EmergencyOperations::caller |
| performer: Dispatcher | found | Dispatcher, CallTaker |
| performer: Responder | found | Responder, EmergencyOperations::responder |
| exchange: incident report caller -> dispatcher | partly | reportEmergency (EmergencyCall) caller -> callTaker, incidentHandoff (IncidentReport) callTaker -> dispatcher; mediated, realistic |
| exchange: dispatch order dispatcher -> responder | found | sendUnit (DispatchOrder); reportStatus (StatusUpdate) back |
| system: call handling system | found | CallSystem |
| view: SV-1 structure with composition and specialisation | found | 4 compositions DispatchSystems -> systems; 4 systems :> EmergencySystem (UnitTerminal included; SVG is current, not stale) |
| requirement: dispatch within stated time after call answered | partly | REQ-2 60 s, but anchored to "incident record being created", not call answered; INPUT gives no number (pending decision) |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | 6 functions allocated to systems and to activities; 4 requirements with Ids, each satisfied by a system. UnitTerminal satisfies none; capabilities not linked to activities/systems. |
| Decomposition sanity | 4 | 4 performers, 4 systems under one parent; linear chain with status loop. Smaller than run 26 (no supervisor, no organisations used in OV-2). |
| Cross-view consistency | 5 | OV-2, OV-5b, OV-6c use the same 4 item types (EmergencyCall, IncidentReport, DispatchOrder, StatusUpdate); SV-4 flows match. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes; 883x298 |
| OV-1 | 5 | weak: connector chain only (generator default); 4-node U |
| OV-2 | 5 | yes; 4-node U; sendUnit/reportStatus verticals at x598.5/x630.5 (32 px, no crossing); reportStatus label (centre 702.5) reaches the container right edge 773 |
| OV-5b-HandleEmergency | 6 | yes; U fold, second column runs upward (pending decision); labels sit beside their own edges, unambiguous this run |
| OV-6c | 5 | yes; lifeline headers at y0 (viewBox starts -24, so 24 px margin, not clipped); first label centred x191 spans to about x285, touching the arrowhead |
| SV-1 | 5 | yes |
| SV-1-Structure | 6 | yes; specialisations merge into one tree bus at x763 with one head (intended tree style, no crossings); one composition crossing at (206.75,350); 1060x548 |
| SV-2 | 5 | yes; flows only (accepted) |
| SV-4 | 10 | readable, mediocre: 1102x608 (down from 1492); trackStatus above createIncident; displayOrder -> trackStatus loop runs outside the boxes at x401, crossing two flows |
| SV-10c | 5 | yes |

## SV-4 verdict
Usable as a document figure: all 5 flows can be followed, labels are 10 px, no route goes around the whole diagram (run 26's perimeter routes are gone). Biggest remaining problem: function placement inside DispatchSystem ignores flow order. trackStatus sits top-left above createIncident, so the StatusUpdate return flow (e5) leaves displayOrder, runs in the 12 px gap at x401 between the system boxes, crosses e1 (y251) and e3 (y372), and enters trackStatus from the left; DispatchSystem is 665x304 with its top-right quarter empty. Its StatusUpdate label (449.5,339.5) sits in the gap under DispatchSystem, not on e5 (x401), so it is ambiguous.

## Deficiencies (tool, generator, document, diagrams)
1. **SV-4 function ordering (tool/layout).** trackStatus placed above createIncident/recommendUnit against flow order; drives items 2 and 3. Confirmed.
2. **SV-4 return loop (tool/routing).** e5 displayOrder -> trackStatus: 443,495 -> 401,495 -> 401,147 -> 443,147, outside both containers, crossing two flows. Builder said x577; actual x401. Confirmed in substance.
3. **SV-4 label placement (tool).** StatusUpdate label off its edge; DispatchOrder label (618,366) on e3's y372 run, fine. Labels 10 px, not tiny.
4. **SV-4 recommendUnit -> transmitOrder (tool, minor).** Leaves DispatchSystem bottom, runs along y372 then x318 between RadioSystem and UnitTerminal; long but not round the diagram. Confirmed, minor.
5. **OV-6c first label touches arrowhead (tool, minor).** Confirmed by estimate.
6. **OV-2 label at container edge (tool, minor).** reportStatus label reaches x~777 vs edge 773.
7. **SV-1-Structure composition crossing (tool, minor).** One crossing; builder's "stale SVG missing UnitTerminal" and "crossing bus" not confirmed.
8. **4-node chains folded into U (tool, known/pending decision).** OV-1/OV-2/SV-1/SV-2/OV-5b.
9. **OV-1 as generated (generator).** Connector chain only.
10. **Dispatch time anchor (model/pending decision).** REQ-2 60 s from incident creation, not call answer.
11. **Capabilities not traced; UnitTerminal satisfies no requirement (model).**

Known open: OV-5b label ambiguity (#292 item 3, not seen this run); buildSvg speed (#296).
Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; OV-5b merges succession and flow into one «succession flow» arrow; screenshots render the fitted view; AV-2 omits untagged flows.

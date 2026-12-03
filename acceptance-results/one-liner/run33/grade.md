# Grade: one-liner run 33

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
| capability: Receive emergency calls | found | CallTaking :> EmergencyDispatch |
| capability: Dispatch responders | found | ResponderDispatch :> EmergencyDispatch |
| performer: Caller | found | caller : Caller |
| performer: Dispatcher | found | dispatcher : Dispatcher (plus callTaker : CallTaker) |
| performer: Responder | found | responder : Responder |
| exchange: incident report caller -> dispatcher | partly | emergencyCall caller -> callTaker, incident callTaker -> dispatcher; mediated, realistic |
| exchange: dispatch order dispatcher -> responder | found | dispatchOrder; no status return |
| system: call handling system | found | CallSystem (plus DispatchSystem) |
| view: SV-1 structure with composition and specialisation | found | DispatchSystems parts; CallSystem, DispatchSystem :> EmergencySystem |
| requirement: a dispatch requirement, timed if the input gives a number | missing | no requirement in model; SV-5a says "The model has no requirements to trace."; INPUT gives no number |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 3 | Functions allocated to systems and to activities (SV-5a complete). No requirements, no standards, no organisations; capabilities not linked to activities/systems. |
| Decomposition sanity | 3 | 4 performers, 2 activities, only 2 systems and 2 functions; no responder-side/notification system, no status return, no organisations (OV-4 empty). Thin but coherent. |
| Cross-view consistency | 5 | Incident flows consistently through OV-2, OV-5b, OV-6c, SV-2, SV-4, SV-10c; SV-4 table and SV-5a match allocations. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 3 | yes; 501x270 |
| OV-1 | 5 | yes |
| OV-2 | 5 | yes; connectors omitted where flows exist (accepted); all 3 labels sit beside their edge segment (run 32 defect 1 fixed) |
| OV-5b-HandleEmergency | 3 | yes; 324x354 |
| OV-6c | 4 lifelines | yes |
| SV-1 | 3 | yes |
| SV-1-Structure | 4 | yes; 1045x236; shared trunk into EmergencySystem (accepted) |
| SV-2 | 3 | yes; flows only (accepted); label above the edge in the gap (run 32 defect 2 fixed) |
| SV-4 | 4 (2 systems, 2 functions) | yes; 593x200 |
| SV-10c | 2 lifelines | yes |

## SV-4 verdict
Two system lanes (CallSystem with ReceiveCall, DispatchSystem with SendResponders); incidentFunctionFlow between them, label centred in the 30 px gap. Function table matches allocations.

## Deficiencies (tool, generator, document, diagrams)
TOOL:
1. **DIV-2 silently empty (generator, minor, verified).** Model has item defs EmergencyCall, Incident, DispatchOrder (all without attributes). plan.ts:133 marks DIV-2 empty unless an item def has a named attribute, and Model.md shows only "_No model elements for this view._" with no gap/note saying item defs exist but lack attributes. Builder claim (1) confirmed.

Checked, not defects:
- SV-5a rows alphabetical (sendResponders before takeCall): builder claim (2) is accurate, but matrix.ts sorts rows with `cmp` deliberately, consistent with AV-2 and the other tables. Design choice; activity order would read better (suggestion only).
- SV-1-Structure generalisation overlap: builder claim (3). Edges 701,59 -> 803,59 and 733,174 -> 768,174 -> 768,59 -> 803,59 share the last segment and arrowhead into EmergencySystem; accepted shared trunk, not misleading. Composition edges (y=126->66, y=142->174) and labels callSystem (471.5,60) / dispatchSystem (427.5,168) sit on their own segments with no overlap.
- OV-2 labels: emergencyCall at x=169 beside vertical x=159; incident start-anchored at x=388.5 beside vertical x=378.5; dispatchOrder end-anchored at x=581 beside vertical x=599. All attached.
- SV-2 (judged from images/SV-2.svg): boxes 60-219 and 360-577 at y 94-162, edge 219,128 -> 360,128, label centred 289.5,y=122 (approx. 232-347) above the line inside the gap.

Builder choices:
2. **No requirements created (model).** Fails the must-contain requirement item.
3. **No organisations (OV-4 empty), no standards (StdV-1 empty) (model).** Not in INPUT; acceptable rather than inventing.
4. **Item defs without attributes (model)** leave DIV-2 empty.
5. **Capabilities not traced to activities/systems (model).**
6. **Exchange caller -> dispatcher mediated by CallTaker (model choice, acceptable).**

Known open: buildSvg speed (#296); SV-1-Structure diamond spacing (#305 item 3).
Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; wrapped chains read top to bottom; SV-4 functions follow flow order; SV-1-Structure shared specialisation trunk.

## Verdict
Document passes all automated checks; run 32 OV-2 and SV-2 label-placement defects are fixed in this output. Only new tool issue is the minor silent DIV-2 empty view (no gap for attribute-less item defs). Main shortfall is modelling: no requirement, small decomposition.

# Grade: one-liner run 32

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
| capability: Dispatch responders | found | ResponderDispatching :> EmergencyDispatch |
| performer: Caller | found | caller : Caller |
| performer: Dispatcher | found | dispatcher, callTaker (Psap org) |
| performer: Responder | found | responder : Responder (ResponderAgency org) |
| exchange: incident report caller -> dispatcher | partly | emergencyCall caller -> callTaker, incidentReport callTaker -> dispatcher; mediated, realistic |
| exchange: dispatch order dispatcher -> responder | found | dispatchOrder; no status return |
| system: call handling system | found | CallSystem (plus DispatchSystem, ResponderNotificationSystem) |
| view: SV-1 structure with composition and specialisation | found | DispatchSystems parts; 3 systems :> EmergencySystem |
| requirement: a dispatch requirement, timed if the input gives a number | missing | no requirement in model; Model.md SV-5a says "The model has no requirements to trace."; INPUT gives no number |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 3 | Functions allocated to systems and to activities (SV-5a complete); 1 standard cited (invented). No requirements; capabilities not linked to activities/systems. |
| Decomposition sanity | 4 | 4 performers in 2 organisations; 3 systems under one parent with call -> dispatch -> notification chain; no radio/network or status return. |
| Cross-view consistency | 5 | Same items (EmergencyCall, IncidentReport, DispatchOrder) across OV-2, OV-5b, OV-6c, SV-2, SV-10c; SV-4 table matches allocations. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 3 | yes; 601x286 |
| OV-1 | 5 | yes |
| OV-2 | 5 | partly; connectors omitted where flows exist (accepted); incidentReport label poorly placed (defect 1) |
| OV-5b-HandleEmergency | 5 | yes; 403x630 |
| OV-6c | 4 | yes |
| SV-1 | 4 | yes |
| SV-1-Structure | 5 | yes; 1112x348 |
| SV-2 | 4 | partly; flows only (accepted); labels on box borders (defect 2) |
| SV-4 | 7 (3 systems, 4 functions) | yes; 743x649 |
| SV-10c | 3 | yes |

## SV-4 verdict
Three system lanes (CallSystem with ReceiveCall/LogIncident, DispatchSystem, ResponderNotificationSystem); flow order kept (accepted). Function table matches allocations.

## Deficiencies (tool, generator, document, diagrams)
TOOL:
1. **OV-2 edge label placement (diagram layout, moderate, verified in images/OV-2.svg as generated).** All three labels at y=211.5. e5 routes 261,272 -> 368,272 -> 368,144 -> 475,144; its label "incidentReport : IncidentReport" is centred at x=447 (approx. 362-532 wide), so the vertical segment at x=368 crosses its left end and the label sits ~80 px right of its own edge in open space, reading as unattached.
2. **SV-2 flow labels on box borders (diagram layout, moderate, verified).** Boxes at y 94-162, 182-250, 270-338: gaps are 20 px, not ~40 as claimed. Labels at y=190.5 and 278.5 sit 8.5 px inside the top border of the target box (x approx. 217-358 / 220-345, overlapping the box right half), not in the gap beside the edge.
3. **AV-2 sort is case-sensitive (generator, minor, verified).** CallTaking before Caller, DispatchSystem before Dispatcher, lowercase flows (dispatchOrder...) listed last.
4. **"#### SV-1 structure" skips heading level 3 (generator, minor, verified).** Model.md line 103 under "## SV-1".
5. **No requirements: SV-5a states "The model has no requirements to trace."** Run 31 deficiency 2 fixed.

Builder choices:
6. **No requirements created (model).** Fails the must-contain requirement item.
7. **Invented standard NenaI3 / NENA-STA-010 (model).** Not in INPUT.md. The skill's step 4 ("Do not invent content to silence a gap; ask the user") should have stopped it; real-world plausible but still invention.
8. **Capabilities not traced to activities/systems (model).**
9. **Organisations Psap/ResponderAgency not used as context of DispatchOperations parts (model).**
10. **Exchange caller -> dispatcher mediated by CallTaker (model choice, acceptable).**

Known open: buildSvg speed (#296); SV-1-Structure diamond spacing (#305 item 3).
Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; wrapped chains read top to bottom; SV-4 functions follow flow order.

## Verdict
Document passes all automated checks and the run 31 "silent no requirements" defect is fixed. Tool issues are layout quality in OV-2 (stray incidentReport label) and SV-2 (labels on box borders), plus minor AV-2 sort and heading-level defects. Main shortfall is modelling: no requirement, and an invented standard.

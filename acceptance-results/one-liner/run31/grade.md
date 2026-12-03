# Grade: one-liner run 31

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
| capability: Dispatch responders | found | ResponderDispatch :> EmergencyResponse |
| performer: Caller | found | caller : Caller |
| performer: Dispatcher | found | dispatcher, callTaker (Psap org) |
| performer: Responder | found | responder : Responder (ResponderAgency org) |
| exchange: incident report caller -> dispatcher | partly | emergencyCall caller -> callTaker, incidentReport callTaker -> dispatcher; mediated, realistic |
| exchange: dispatch order dispatcher -> responder | found | dispatchOrder; no status return |
| system: call handling system | found | CallSystem (plus DispatchSystem, MobileTerminal) |
| view: SV-1 structure with composition and specialisation | found | DispatchSystems parts; 3 systems :> EmergencySystem |
| requirement: a dispatch requirement, timed if the input gives a number | missing | no requirement def/usage in model; INPUT gives no number |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 3 | Functions allocated to systems and to activities (SV-5a complete); 1 standard cited. No requirements at all; capabilities not linked to activities/systems. |
| Decomposition sanity | 4 | 4 performers in 2 organisations, 3 systems under one parent with call -> dispatch -> terminal chain; no radio/network or status return. |
| Cross-view consistency | 5 | Same items (Call, IncidentReport, DispatchOrder) across OV-2, OV-5b, OV-6c, SV-2, SV-4, SV-10c; OV-1 diagram carries all 3 connects. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 3 | yes; 590x286 |
| OV-1 | 4 | yes; 3 connects drawn (run 30 stale-OV-1 defect not reproduced) |
| OV-2 | 4 | yes; connector lines omitted where flows exist (accepted) |
| OV-5b-HandleEmergency | 4 | yes; 371x646 |
| OV-6c | 4 | yes |
| SV-1 | 3 | yes |
| SV-1-Structure | 5 | yes; 1083x380; specialisations on shared trunk (accepted) |
| SV-2 | 3 | yes, flows only (accepted) |
| SV-4 | 4 functions in 3 lanes | yes; 771x457 |
| SV-10c | 3 | yes |

## SV-4 verdict
Three system swimlanes (CallSystem, DispatchSystem with 2 functions, MobileTerminal) with flow order kept (accepted). Function table matches allocations. No crossings reported.

## Deficiencies (tool, generator, document, diagrams)
1. **refresh reports diagramCreated:true for every diagram, no reloaded/updated flag (tool, cosmetic/API, builder-reported).** Agent cannot tell a fresh diagram from a refreshed one; files exist and are current, so no data impact. Not verified beyond builder report.
2. **No requirements view content when model has no requirements (generator, minor).** No SV-5a/requirements section signals "no requirements traced"; a silent omission hides a modelling gap. Builder report; document itself is otherwise consistent. Consider an explicit "none" line.
3. **StdV-1 "Cited by" now plain name (CallSystem)** - run 30 qualified-name defect fixed.
4. **AV-1 Architecture field shows package name "Model" (generator/model).** Repeat of run 30; builder named the package "Model".
5. **No requirements created (model).** Builder choice; fails the must-contain requirement item.
6. **Capabilities not traced to activities/systems (model).**
7. **Psap/ResponderAgency organisations not used as the context of EmergencyOperations parts (model).** OV-4 parts and OV-2 parts are separate usages.
8. **Exchange caller -> dispatcher mediated by CallTaker (model choice, acceptable).**

Known open: buildSvg speed (#296); SV-1-Structure diamond spacing (#305 item 3).
Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; wrapped chains read top to bottom; SV-4 functions follow flow order; specialisations on one tree bus/shared trunk; OV-1 is the generator's connector drawing.

## Verdict
Document passes all automated checks; run 30's functional defects (stale OV-1, qualified names in StdV-1) not reproduced. Only minor tool issues: refresh always reporting diagramCreated:true, and silence when no requirements exist. Main shortfall is modelling: no requirement, so the requirement must-contain item fails.

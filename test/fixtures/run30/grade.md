# Grade: one-liner run 30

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
| performer: Caller | found | caller : Caller |
| performer: Dispatcher | found | dispatcher, callTaker, supervisor |
| performer: Responder | found | responder : Responder |
| exchange: incident report caller -> dispatcher | partly | emergencyCall caller -> callTaker, incidentReport callTaker -> dispatcher; mediated, realistic |
| exchange: dispatch order dispatcher -> responder | found | dispatchOrder; statusUpdate back |
| system: call handling system | found | CallSystem (plus CadSystem, RadioNetwork, MobileTerminal) |
| view: SV-1 structure with composition and specialisation | found | DispatchSystems parts; 4 systems :> EmergencySystem |
| requirement: a dispatch requirement, timed if the input gives a number | found | REQ-2 DispatchWithinSixtySeconds satisfied by CadSystem; INPUT gives no number |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | 4 requirements with Ids, each satisfied by one system; functions allocated; 2 standards cited by systems. Capabilities still not linked to activities/systems. |
| Decomposition sanity | 5 | 5 performers, 4 systems under one parent with a full call -> CAD -> radio -> terminal chain and status return. |
| Cross-view consistency | 4 | Same 4 item types across OV-2, OV-5b, SV-2, SV-4; but OV-1 diagram is stale against the model (3 connects missing). |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes |
| OV-1 | 6 | partly; only the 2 supervisor connects drawn (Model-OV-1.sysmld has 2 edges, SVG 1 path group); caller->callTaker, callTaker->dispatcher, dispatcher->responder missing |
| OV-2 | 6 | yes; builder-reported border-hugging lines / far incidentReport label / supervisor route not measured |
| OV-5b-HandleEmergency | 6 | yes |
| OV-6c | 4 | yes |
| SV-1 | 4 | yes |
| SV-1-Structure | 6 | yes; 1076x504; builder-reported bus crossing CadSystem not measured |
| SV-2 | 4 | yes, flows only (accepted) |
| SV-4 | 13 | mostly; 751x630; builder-reported fnStatusToRadio through RadioNetwork not measured |
| SV-10c | 4 | yes |

## SV-4 verdict
Four system swimlanes with allocated functions, flow order kept (accepted). One builder-reported crossing (fnStatusToRadio through the RadioNetwork box); not re-measured, treat as open cosmetic routing issue in the #302 family.

## Deficiencies (tool, generator, document, diagrams)
1. **OV-1 stale after model edit; no tool can close/reload an open diagram (tool, NEW, functional).** Model has connects caller->callTaker, callTaker->dispatcher, dispatcher->responder; Model-OV-1.sysmld and OV-1.svg carry only the two supervisor edges. refresh:true reused the open in-memory diagram. Confirmed.
2. **Partial `views` call overwrote Model.md with only those views (tool, NEW, functional).** Builder report; final Model.md has all 17 views (regenerated), so document is correct now.
3. **OV-2 routing: lines along container border, incidentReport label far from its line, odd supervisor route (tool, cosmetic).** Builder report, not verified by coordinates.
4. **SV-1-Structure specialisation bus crosses CadSystem (tool, cosmetic).** Builder report, not verified; related to known #305.
5. **SV-4 fnStatusToRadio through RadioNetwork box (tool, cosmetic).** Builder report, not verified.
6. **StdV-1 "Cited by" shows qualified names (Model::CallSystem) (generator, cosmetic, NEW).** Confirmed.
7. **AV-1 Architecture field shows package name "Model" (generator/model).** Confirmed; the generator uses the package name, builder named the package "Model". Mainly a modelling choice.
8. **Capabilities not traced to activities/systems (model).**
9. **Exchange caller -> dispatcher mediated by CallTaker (model choice, acceptable).**

Known open: buildSvg speed (#296); SV-1-Structure diamond spacing (#305 item 3).
Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; wrapped chains read top to bottom; SV-4 functions follow flow order; OV-5b «succession flow» arrow; OV-1 is the generator's connector drawing; specialisations on one tree bus; screenshots need the diagram opened first. Diagram text Arial-first.

## Verdict
New tool defects remain: two functional (OV-1 cannot be refreshed after a model change because an open diagram cannot be closed; a partial `views` call overwrites Model.md) and one cosmetic generator issue (qualified names in StdV-1 "Cited by"). Routing reports (OV-2, SV-1-Structure, SV-4) are builder-reported cosmetic issues, unverified here. Model content is good; document passes all automated checks.

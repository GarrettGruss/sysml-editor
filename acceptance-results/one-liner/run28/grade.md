# Grade: one-liner run 28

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
| performer: Caller | found | Caller |
| performer: Dispatcher | found | Dispatcher, CallTaker |
| performer: Responder | found | Responder |
| exchange: incident report caller -> dispatcher | partly | reportCall (EmergencyCall) caller -> callTaker, incidentHandoff (IncidentRecord) callTaker -> dispatcher; mediated, realistic |
| exchange: dispatch order dispatcher -> responder | found | sendUnit (DispatchOrder); unitUpdate (StatusReport) back |
| system: call handling system | found | CallSystem |
| view: SV-1 structure with composition and specialisation | found | 4 compositions EmergencyDispatchSystems -> systems; 4 systems :> DispatchSystem |
| requirement: a dispatch requirement, timed if the input gives a number | found | REQ-3 DispatchWithinSixtySeconds ("within 60 seconds of call answer"), satisfied by CadSystem; INPUT gives no number |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | 6 functions allocated to systems and to activities; 4 requirements with Ids, every system satisfies one (fixes run 27's UnitTerminal gap). Capabilities still not linked to activities/systems. |
| Decomposition sanity | 4 | 4 performers + 2 organisations, 4 systems under one parent, linear chain with status loop. TransmitOrder -> TrackUnit has no flow (SV-4 has two chains). |
| Cross-view consistency | 5 | OV-2, OV-5b, OV-6c, SV-2, SV-4 use the same 4 item types (EmergencyCall, IncidentRecord, DispatchOrder, StatusReport). |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes; 791x282 |
| OV-1 | 5 | weak: generator connector drawing (accepted) |
| OV-2 | 5 | yes, but incidentHandoff label misplaced (see 1) |
| OV-5b-HandleEmergency | 6 | yes; labels beside own edges |
| OV-6c | 4 | yes |
| SV-1 | 5 | yes |
| SV-1-Structure | 6 | yes; specialisations on one tree bus with one head at (812,189), intended tree style; 1082x532 |
| SV-2 | 5 | yes, flows only (accepted); locatedIncident label misplaced (see 2) |
| SV-4 | 10 | good; 765x658 (was 1102x608); one crossing |
| SV-10c | 4 | yes |

## SV-4 verdict
Now reads well as a document figure. Functions follow flow order clockwise: AnswerCall -> LocateCaller across the top, IncidentRecord down the gap to AssignUnit at bottom right, DispatchOrder left to TransmitOrder, StatusReport TrackUnit -> CloseIncidentRecord across the middle. No perimeter or outside-the-box loops. Remaining blemish: e2 IncidentRecord is a 378 px vertical at x411 (453,178 -> 411,178 -> 411,556 -> 453,556) crossed once by e4 StatusReport (y420). The StatusReport label (centre 354.3,414, about x321-387) does not overlap e2 at x411; e3 DispatchOrder (y590) does not cross it (e2 ends at y556). Builder's note confirmed only in part.

## Deficiencies (tool, generator, document, diagrams)
1. **OV-2 incidentHandoff label off its edge (tool).** e5 vertical at x376.5; label centred (459,195.5), about x371-547, sits under sendUnit's label (524,180.5) and reads as belonging to e6 at x598.5. Confirmed.
2. **SV-2 locatedIncident label off its edge (tool).** Same pattern: e5 at x386.5, label centred 468 (about x380-556) under radioOrder's label (531,180.5). Confirmed.
3. **SV-4 long IncidentRecord route with one crossing (tool, minor).** See verdict; label-overlap part not confirmed.
4. **4-node chains folded into U (tool, accepted).** OV-2/SV-1/SV-2/OV-5b; read top to bottom per column.
5. **Diagrams open at zoom 1 in a large panel (tool, editor only, not verified).** Builder report; does not affect SVGs.
6. **Capabilities not traced; TransmitOrder -> TrackUnit missing (model).**
7. **Exchange caller -> dispatcher mediated by CallTaker (model choice, acceptable).**

Not confirmed: SV-1-Structure "one visible arrowhead" is the intended tree-bus head, not a defect.
Known open: buildSvg speed (#296).
Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; wrapped chains read top to bottom; SV-4 functions follow flow order; OV-5b merges succession and flow into one «succession flow» arrow; OV-1 is the generator's connector drawing; screenshots need the diagram opened first and render the fitted view.

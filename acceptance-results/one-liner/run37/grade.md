# Grade: one-liner run 37

## Automated
| Check | Result |
|---|---|
| grade-cli parses / unresolved-zero / links-resolve | pass (0 problems) |
| grade-cli views-17 | pass (SV-10c generated) |
| grade-cli sv1-structure | pass (composition and specialisation edges present) |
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
| capability: Receive emergency calls | found | EmergencyCallHandling ("Ability to take 911 calls and capture the incident they report.") |
| capability: Dispatch responders | found | ResponderDispatch; CV-2 shows 2 capabilities, no parent |
| performer: Caller | found | caller : Caller |
| performer: Dispatcher | found | dispatcher : Dispatcher (plus callTaker : CallTaker) |
| performer: Responder | found | responder : Responder |
| exchange: incident report caller -> dispatcher | found | emergencyCall caller -> callTaker, incidentReport callTaker -> dispatcher (OV-2, OV-6c) |
| exchange: dispatch order dispatcher -> responder | found | dispatchOrder : DispatchOrder dispatcher -> responder (OV-2, OV-6c) |
| system: call handling system | found | CallHandlingSystem, DispatchSystem :> EmergencySystem, composed by EmergencyDispatchSystem |
| view: SV-1 structure with composition and specialisation | found | SV-1-Structure: 2 composition edges (callHandling, dispatch) and specialisation trunk into EmergencySystem |
| requirement: a dispatch requirement, timed if the input gives a number | missing | no requirement in model; SV-5a says "The model has no requirements to trace."; INPUT gives no number |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 3 | SV-5a complete (4 activities to 4 functions, 1:1); functions allocated to 2 subsystems. No requirements, standards or organisations. |
| Decomposition sanity | 4 | 4 performers, 1 activity with 4 steps, 2 capabilities, 4 system defs (parent, 2 subsystems, composite), 4 functions; system split follows the functions. Capabilities have no parent. |
| Cross-view consistency | 4 | EmergencyCall/IncidentReport/DispatchOrder consistent across OV-2, OV-5b, OV-6c, SV-2, SV-4, SV-10c; SV-4 table matches lanes; AV-2 complete. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 2 | yes; 272x236, two unrelated capabilities stacked |
| OV-1 | 5 (container + 4) | yes; 551x304, captioned as drawn from the model, 3 connectors on borders |
| OV-2 | 5 (container + 4) | yes; 3 flows, connectors omitted (accepted); labels start-anchored beside verticals, clear of boxes |
| OV-5b-HandleEmergency | 5 (container + 4) | yes; 390x626, chain top to bottom, merged succession flow labels right of lines |
| OV-6c | 4 lifelines | yes; 792x270, 3 messages |
| SV-1 | 3 | yes; container + 2 subsystems, connector 269,144 -> 339,144 on borders |
| SV-1-Structure | 4 | yes; 1082x256, 2 compositions with role labels, shared specialisation trunk (accepted) |
| SV-2 | 3 | yes; flows only (accepted); incidentReport 269 -> 459, label centred 364 above line |
| SV-4 | 6 (2 systems, 4 functions) | yes; 1417x228 |
| SV-10c | 2 lifelines | yes; 1 message incidentReportMsg |

## SV-4 verdict
Two lanes: CallHandlingSystem (20,28, 598x168) with AcceptCall (50,118, 172x68) and LogIncident (387,118, 201x68); DispatchSystem (705,20, 688x184) with SelectResponder (735,118, 236x68) and IssueDispatchOrder (1136,110, 227x84). Edges callData 222 -> 387, loggedIncident 588 -> 735 (crosses the 618-705 lane gap), selection 971 -> 1136: every start and arrow tip on a function border, y within both boxes. Labels centred between endpoints above the line; "loggedIncident / : IncidentReport" wraps to two lines inside the 87 px lane gap. Function table matches lanes. Lanes differ in height and top (168 at y=28 vs 184 at y=20) because of the 2-line IssueDispatchOrder description: cosmetic.

## Deficiencies (tool, generator, document, diagrams)
Verified clean:
- (a) Tool-facing text: only the HTML comment on line 1 (not rendered); no `:>`, backticks or tool names in Model.md.
- (b) Every empty view has a reader sentence: OV-4, StdV-1, SV-5a requirements.
- (c) Labels and line ends: OV-1, OV-2, OV-5b, OV-6c, SV-1, SV-1-Structure, SV-2, SV-4, SV-10c: line ends on box borders, labels next to their lines, crossing no line and overlapping no box.
- (d) Box text: no node text exceeds its box width (12 px Arial estimate).
- #341: final SV-1 structure caption reads "the system definitions and how they specialise, compose and type one another." - correct.

TOOL, document wording:
1. **AV-2 Kind "item def" (known, #336).** DispatchOrder, EmergencyCall, IncidentReport.

TOOL, UI (builder report, not verified by grader):
2. **ctrl+z key gesture did not undo; undo command did.** Reported by the builder; no evidence in the workspace. Needs a reproduction before filing.

Builder nits, not defects:
- SV-4 lanes of unequal height (description length).
- CV-2 capabilities not related to each other (no parent capability).

Builder choices:
3. **No requirements (model).** Fails the requirement must-contain item.
4. **No organisations (OV-4), no standards (StdV-1).** Not in INPUT; explained for readers.

Known open: #334, #336, #341 (final caption correct here).
Not a defect: OV-2 omits connector lines where flows exist; SV-2 flows only; chains top to bottom; SV-4 functions in flow order; SV-1-Structure shared trunk; SV-5a/AV-2/CV-1 alphabetical.

## Comparison with runs 34 and 36
| View | Run 34 | Run 36 | Run 37 |
|---|---|---|---|
| CV-2 | 1 capability | 3 (parent + 2, trunk) | 2, no parent |
| OV-1 | 3 performers, uncaptioned, unequal widths | 3 performers, captioned | 4 performers, captioned, connectors drawn |
| OV-2 | 3 performers, 2 flows | 3 performers, 2 flows | 4 performers, 3 flows, labels clear |
| OV-5b | 2 steps | 2 steps | 4 steps, 3 succession flows |
| OV-6c | 3 lifelines | 3 lifelines, 2 messages | 4 lifelines, 3 messages |
| SV-1 | 3 nodes | 1 box (now FAIL under stricter rule) | 3 nodes, subsystems connected |
| SV-2 | 3 nodes, flows only | 1 box (FAIL) | 3 nodes, 1 flow |
| SV-4 | 2 systems, 2 functions | 1 system, 2 functions | 2 systems, 4 functions |

Run 37 is the richest of the three: it matches run 34's system decomposition, adds specialisation, a callTaker performer and full SV-10c, and keeps run 36's reader-facing text fixes. Requirement is still missing in all three.

## Verdict
All five automated checks pass. Under the stricter rule SV-1 and SV-2 pass (two subsystems composed by EmergencyDispatchSystem). Only must-contain miss is the requirement (builder choice). No new tool defects confirmed in the document or exported diagrams; known #336 recurs. The builder-reported ctrl+z undo failure is unverified and needs reproduction.

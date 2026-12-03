# Grade: one-liner run 21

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
| capability: Receive emergency calls | found | Model::EmergencyCallHandling ("answer 911 calls, locate the caller and record the incident"), specialises EmergencyResponse |
| capability: Dispatch responders | found | Model::ResponderDispatch |
| performer: Caller | found | Model::Caller, OperationalNodes::caller (fixed since run 20) |
| performer: Dispatcher | found | Model::Dispatcher, OperationalNodes::dispatcher |
| performer: Responder | found | Model::FieldResponder |
| exchange: incident report caller -> dispatcher | partly | emergencyCall (EmergencyCall) caller -> callTaker, then incidentReport callTaker -> dispatcher; mediated by CallTaker, which is realistic |
| exchange: dispatch order dispatcher -> responder | found | OperationalNodes::dispatchOrder dispatcher -> fieldResponder |
| system: call handling system | found | Model::CallHandlingSystem, usage DispatchSystems::callHandling |
| view: SV-1 structure with composition and specialisation | found | Model-SV-1-Structure.sysmld: 3 compositions DispatchSystems -> systems, 3 specialisations -> EmergencySystem |
| requirement: dispatch within stated time after call answered | found | REQ-2 DispatchWithinSixtySeconds ("within 60 seconds of the incident record being completed"), satisfied by DispatchSystem; plus REQ-1 AnswerWithinTenSeconds by CallHandlingSystem |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 3 | SV-5a 1:1 (4 functions, 4 activities); two requirements with Ids each satisfied; standards (NENA i3, CAP) cited by systems. Capabilities still not linked to activities/systems; DeliverOrder allocated to resolveIncident. |
| Decomposition sanity | 4 | Caller now present; PSAP and ResponderAgency orgs; 3 systems with shared parent. Still no radio/AVL despite "tracked until closed"; OV-5b linear with no status feedback. |
| Cross-view consistency | 4 | OV-2/OV-6c identical 4 exchanges; SV-1/SV-2/SV-10c identical 3. StatusUpdate in OV-2/SV-2 has no producing activity/function in OV-5b/SV-4; SV-4 first flow typed EmergencyCall while SV-2 callData is IncidentReport. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 3 | yes; clean shared-trunk specialisation |
| OV-1 | 5 | weak: connector chain only (generator default), laid out as a U (caller top-left, down, across, up to fieldResponder) |
| OV-2 | 5 | yes; flows only (accepted); dispatchOrder/statusUpdate parallel at y 400/423, labels clear of lines |
| OV-5b-HandleEmergency | 5 | yes; one arrow per pair (succession and flow merged), tall 441x868 |
| OV-6c | 5 | yes; but 1094 px wide, text small when scaled into the document |
| SV-1 | 4 | yes; clean |
| SV-1-Structure | 5 | yes; no edge crossings; callHandling composition leaves the header (y41) not its part line (y110) |
| SV-2 | 4 | yes; but single row 1300 px wide, 12 px text shrinks to ~6 px at document width |
| SV-4 | 8 | yes |
| SV-10c | 4 | yes; clean |

## Deficiencies (tool, generator, document, diagrams)
1. **Wide single-row layouts (tool).** SV-2 (1300x200) and OV-6c (1094x324) put all lifelines/parts in one row; at document width text is about half size. Confirmed builder note.
2. **OV-5b merged arrows (tool, minor).** Succession and flow on the same pair are drawn as one arrow with the flow label, so the control-flow edge is not distinguishable; tall 868 px column. Builder's "overlap" is this merge, not a rendering fault.
3. **OV-1 as generated (generator).** Only the OV-2 connector chain, as a 2x2 U; readable but no concept content (unchanged since run 11).
4. **SV-1-Structure composition anchor (tool, minor).** callHandling edge starts at DispatchSystems' header, the other two near their part lines. Builder's "trunk crossing" not reproduced: no crossings in the SVG.
5. **Guide gap (document).** sysml-dodaf guide does not say where a `ref item` for StdV-1 may live; builder's package-owned attempt was rejected and it settled on system defs.
6. **No status handling in behaviour views (model).** StatusUpdate flows in OV-2/SV-2 but no OV-5b activity or SV-4 function produces/consumes it.
7. **Type mismatch SV-4 vs SV-2 (model).** callToIncident carries EmergencyCall, SV-2 callData carries IncidentReport.
8. **Questionable allocation (model).** DeliverOrder -> resolveIncident.
9. **Capabilities not traced (model).** EmergencyCallHandling/ResponderDispatch have no links to activities, systems or requirements.
10. **Thin decomposition (model).** No radio or unit tracking/AVL.

Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only (accepted). OV-2 dispatchOrder label (y394) sits above its line (y400), not on it - builder note not reproduced.

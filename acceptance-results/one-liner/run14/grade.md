# Grade: one-liner run 14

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
| capability: Receive emergency calls | found | Model::CallHandling ("answer 911 calls, locate the caller and record the emergency") |
| capability: Dispatch responders | found | Model::ResponderDispatch |
| performer: Caller | found | Model::Caller |
| performer: Dispatcher | found | Model::Dispatcher |
| performer: Responder | found | Model::Responder |
| exchange: incident report caller -> dispatcher | partly | reportEmergency (EmergencyReport) caller -> callTaker, then handOffIncident (IncidentRecord) callTaker -> dispatcher. CallTaker mediation again (runs 11-13). |
| exchange: dispatch order dispatcher -> responder | found | DispatchOperations::sendUnit (DispatchOrder) |
| system: call handling system | found | Model::CallHandlingSystem |
| view: SV-1 structure with composition and specialisation | partly | Model-SV-1-Structure.sysmld: 4 derived composition edges DispatchSystems -> 4 systems; no specialisation edges (model has no system generalisation). |
| requirement: dispatch within stated time after call answered | partly | R2 DispatchWithinSixtySeconds: "within 60 seconds of incident creation for priority 1 incidents" - measured from incident creation, not call answer, and limited to priority 1. |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 4 | Functions allocated to systems and to activities (SV-5a); requirements satisfied by functions. Capabilities not linked to activities/systems; TrackResponse traced only via ReportUnitStatus; RelayOrder allocation appended at file end. |
| Decomposition sanity | 4 | Sensible 4-system SoS (call handling, CAD, radio, vehicle terminal) plus NENA i3 standard, PSAP/agency orgs, 4-step HandleEmergency. No system specialisation; CallTaker inserted between caller and dispatcher. |
| Cross-view consistency | 4 | OV-2/OV-6c carry the same 4 exchanges; SV-2/SV-10c the same 5 flows. SV-4 function flows stop at the order: no status flow back from ReportUnitStatus although SV-2/SV-10c carry StatusUpdate. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 4 | yes, 2 specialisation edges |
| OV-1 | 5 | weak: connector chain only |
| OV-2 | 5 | partly: crossing edges, labels detached |
| OV-5b-HandleEmergency | 7 | yes; clean vertical flow, start top, done bottom (run 13 issue fixed) |
| OV-6c | 5 | yes |
| SV-1 | 6 | yes (connectors + standard item) |
| SV-1-Structure | 6 | partly: 4 compositions, crowded routing |
| SV-2 | 5 | yes, minor label tightness |
| SV-4 | 10 | yes; wide, small text |
| SV-10c | 5 | yes |

## Deficiencies (tool, generator, document, diagrams)
1. **SV-1 structure lacks specialisation.** Only the 4 derived compositions; the case asks for specialisation too. No system generalisation in the model; skill/generator did not prompt for one (same as run 13).
2. **OV-2 layout.** Responder placed top-middle left of dispatcher, so the dispatcher<->responder flows run backwards and cross; the callTaker->dispatcher connector and handOffIncident flow climb a shared channel at x ~995-1025 through the responder/dispatcher gap; two arrowheads stack on dispatcher's left edge at y ~292 and ~320; labels "DispatchOrder", "IncidentRecord", "StatusUpdate" are stacked at x ~1035-1220, y 344-413, away from their edges; "EmergencyReport" floats at (465-603, 348) well above the caller->callTaker edge (y 467).
3. **SV-1-Structure crowding.** All four composition diamonds stack on DispatchSystems' right edge (y 241-337); edges share channels at x ~630-680 with jogs; radio edge has a stray kink at (680, 292-305); labels "terminal", "callSystem", "cad" sit far from their targets (e.g. "cad" at (600, 719) beside a line ending at y 1100).
4. **SV-2 label tightness.** "EmergencyReport" label overlaps the callSystem box's top-right corner (x 375-490, y 178); "DispatchOrder"/"StatusUpdate" label pairs stacked above the double edges between cad/radio and radio/terminal, not clearly tied to each direction.
5. **SV-4 incomplete and small.** 1600 px wide with ~9 px text; no StatusUpdate function flow (ReportUnitStatus -> CAD) though SV-2/SV-10c carry status; labels "EmergencyReport" and "DispatchOrder" sit on box borders between systems.
6. **OV-1 as generated** is only the OV-2 connector chain, no flows or concept graphic (generator default, unchanged since run 11).
7. **Caller -> dispatcher incident report** mediated by an added CallTaker (runs 11-13 same).
8. **Dispatch-time requirement** measured from incident creation, not call answer, and scoped to priority 1 only.
9. **Requirements satisfied by functions, not systems**: `satisfy ... by PresentCall` / `by RecommendUnit` (action defs); no system-level satisfy.

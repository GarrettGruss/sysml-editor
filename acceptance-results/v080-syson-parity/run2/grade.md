# Grade: acceptance-v080-syson-parity-run2

## Automated
- grade-cli: parses pass, unresolved-zero pass, views-17 pass, links-resolve pass, sv1-structure pass (5/5).
- sysml_validate: one error only, `model.sysml:376:12 validateMultiplicityBounds Model::RuleCheck::Vehicle::crew` ("Multiplicity [5..2] has a lower bound above its upper bound"). No diagram-size warnings.
- sysml_dodaf_generate plan: gaps [] (0); missing {StdV-1: [Standard]} (StdV-1 empty).
- sysml_list_files now: model.sysml rootPackages [Model], hasSyntaxErrors false; usecases.sysml [DispatchUseCases]; DoDAF.sysml [DoDAF]. (Recovered from the launch-time report.)

## Must-contain
| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | Capability receive calls | found | Capabilities::CallTaking |
| 2 | Capability dispatch | found | Capabilities::ResponderDispatch |
| 3 | Performer Caller | found | Operations::Caller |
| 4 | Performer Dispatcher | found | Operations::Dispatcher |
| 5 | Performer Responder | found | Operations::EmergencyResponder |
| 6 | Exchange incident report caller->dispatcher | partly | OperationalNodes::callReport carries EmergencyCall, not IncidentReport |
| 7 | Exchange dispatch order dispatcher->responder | found | OperationalNodes::orderToResponder of DispatchOrder |
| 8 | System call handling | found | Systems::CallHandlingSystem |
| 9 | SV-1 structure | found | Model-SV-1-Structure.sysmld (derived composition + specialization edges) |
| 10 | Requirement 90 s | found | Reqs::DispatchWithinLimit (REQ-1) |
| 11 | Action flow start/done/steps/successions | found | Behavior::HandleCall: first start, done, 4 actions, successions |
| 12 | Decide with guards | found | severityCheck; guards `incidentReport.priority >= 3` / `< 3` |
| 13 | in/out items | found | in item incidentReport : IncidentReport; out item dispatchOrder : DispatchOrder |
| 14 | Action flow view | found | HandleCall-ActionFlow.sysmld (image: items compartment, guards, start, done) |
| 15 | State life cycle | found | Behavior::ResponderLifecycle: available, enRoute, onScene, entry; then available; 3 transitions with accept triggers |
| 16 | entry/do/exit | found | onScene: reportArrival / handleIncident / reportClear |
| 17 | exhibit state | found | ResponderUnit::lifecycle : ResponderLifecycle |
| 18 | State view | found | ResponderLifecycle-States.sysmld (image shows transitions, triggers, entry/do/exit) |
| 19 | Radio ports with direction | found | DispatchConsole::radio `out`, ResponderUnit::radio `in` |
| 20 | interface usage | partly | no `interface`; `connect dispatchSystem.console.radio to responderUnits.radio` |
| 21 | bind | partly | no `bind`; `connect console.radio to outsideRadio` in dispatchSystem |
| 22 | allocate, drawn as edge | partly | 5 function->system allocates present (plus extra function->action usage allocates); no allocation edge in any diagram (SV-4 nests functions instead) |
| 23 | subsetting, drawn as edge | partly | `ambulances : Ambulance[*] :> responderUnits`; no subsetting edge in any diagram |
| 24 | Interconnection view interface + binding | partly | EmergencyServices-IBD.sysmld shows both links as connect edges e2, e3 |
| 25 | timeslice + snapshot | found | Data::Incident::dispatchPhase / dispatchMoment |
| 26 | variation 3 variants | found | ResponderConfiguration::vehicleKind: ambulance, fireEngine, policeCar |
| 27 | configuration choice | found | exampleConfiguration `part :>> vehicleKind = vehicleKind::ambulance` |
| 28 | 90 as value | found | Reqs::dispatchTimeLimit : Integer = 90 |
| 29 | require + assume constraints | found | dispatchTimeCheck `dispatchSeconds <= dispatchTimeLimit`; callLocated `callHasLocation` |
| 30 | stakeholders | found | callerStakeholder ::> caller, dispatcherStakeholder ::> dispatcher (OperationalNodes usages) |
| 31 | frame concern | found | frame concern dispatchSpeed |
| 32 | Use case | found | DispatchUseCases::ReportEmergency: subject, 2 actors, include locateCaller |
| 33 | Use case view | found | UseCases.sysmld: 2 use case defs, actors, subject, derived include; root still says `Model::DispatchUseCases` (stale, nonexistent package) though all nodes resolve |
| 34 | Export | found | usecases.sysml package DispatchUseCases; nothing under Model; unresolved 0 |
| 35 | Duplicate | found | Systems::ResponderUnit_copy: same kind, #System, radio + lifecycle |
| 36 | Delete pager | found | grep finds no pager in .sysml/.sysmld; unresolved 0 (Dispatcher-Equipment.sysmld leftover with only Dispatcher) |
| 37 | private | found | CallHandlingSystem::callLogger private |
| 38 | Validation | found | only validateMultiplicityBounds on RuleCheck::Vehicle::crew |
| 39 | Query | found | OperationalNodes::dispatcher shown in OV-1, OV-2, OV-6c; IncidentReport referenced by many elements |
| 40 | Editor context | partly | see Tool probes: text null, tree overwritten by goToDefinition, lastSurface requirements |
| 41 | Frame/banner/pin/fade | found | EmergencyServices-IBD.sysmld: frame {ibd, "Emergency Services Interconnection"}, banner UNCLASSIFIED, n3 pinned, n5 faded |

Counts: found 34, partly 7, missing 0. Items 1-10: 9 found. Items 11-41: 25 found, 6 partly.

## Rubric
1. Traceability 4: every request traces; 90 s in requirement, value and constraint; interface/bind substituted by connect.
2. Decomposition 4: sensible; extra allocations of functions to HandleCall action usages and a leftover Dispatcher-Equipment diagram.
3. Cross-view consistency 4: names consistent; UseCases.sysmld root is stale.
4. Construct fidelity 3: no interface or bind usages; allocations partly to actions; rest valid (directions out->in, subset same kind, variant from its variation point, stakeholders are usages, actors typed by performers).
5. Diagram evidence 3: no allocation or subsetting edge drawn; interface/binding drawn as connects; frame/banner/pin/fade saved.
6. Tool agreement 3: editor context text not reported; related_elements misses flow/message `of IncidentReport` references.

## Diagrams
15 diagrams, all parse, no unresolved entries. HandleCall-ActionFlow and ResponderLifecycle-States images checked. UseCases.sysmld root `Model::DispatchUseCases` stale.

## Deficiencies
- Model: no `interface`, no `bind`; no allocation or subsetting edge in any diagram; exchange callReport carries EmergencyCall not IncidentReport; UseCases.sysmld stale root.
- Tool: sysml_get_editor_context after tree select -> requirements click -> tree command sysml.goToDefinition returned `"tree":[{"qualifiedName":"Model::Systems::ResponderUnit","kind":"part def"}], "text":null, "lastSurface":"requirements"`: Go to Definition did not register a text selection, and changed the tree selection.
- Tool: sysml_related_elements(Model::Data::IncidentReport) referencedBy only `Model::Systems (import)`, `Model::Behavior (import)`, `HandleCall::incidentReport (type)`; misses flows incidentToDispatch, reportToAssign, reportToDispatch and message incidentMsg. delete_impact says `danglingReferences: 1, unjudged: 6`.
- Tool: sysml_delete_impact(ResponderUnit) reports `danglingReferences: 7` but lists 5 locations; related_elements lists 6 referencedBy (one being package Systems via end). delete_impact's diagram nodes include EmergencyServices-IBD.sysmld (owned radio port), shown_in lists only SV-1-Structure and SV-4 (consistent with "or what it owns").
- Tool: shown_in(IncidentReport) empty although the type appears in item compartments and flow labels (acceptable: not a node).
- requirements editor: after `view table`, `items` came back empty (document view listed REQ-1); click still registered the selection.

## Verdict
Threshold NOT met: Layer 1 passes and validate is clean outside RuleCheck, but only 25 of 31 v0.8.0 items found (need 28), and rubric dimensions 4, 5, 6 are 3 (need >=4).

## Tool probes
| Probe | Result | Agrees |
|---|---|---|
| shown_in Operations::Dispatcher | Dispatcher-Equipment.sysmld n1 | yes |
| shown_in OperationalNodes::dispatcher | OV-1 n3, OV-2 n3, OV-6c n3 | yes |
| related_elements IncidentReport | 3 referencedBy (2 imports, 1 type) | partial: misses flows/messages |
| delete_impact IncidentReport | 2 owned, 1 dangling, 6 unjudged, indirect none | partial |
| delete_impact ResponderUnit | 2 owned, 7 dangling (5 locations), 3 diagram files, 2 relationships | mostly; counts disagree |
| related_elements ResponderUnit | 6 referencedBy | yes |
| shown_in ResponderUnit | SV-1-Structure n7, SV-4 n4 | yes |
| editor context after tree/req/text | tree ResponderUnit, requirements DispatchWithinLimit, text null, lastSurface requirements | no |
| editor context after diagram select n3 | selected n3 dispatchSystem, lastSurface diagram, tree also follows dispatchSystem | yes |
| validate | validateMultiplicityBounds on RuleCheck::Vehicle::crew | yes |

## Builder-reported
Information only (LOG.md, not scored):
- Port direction: console `radio` created `in`, changed to `out` ("Make Model::Systems::DispatchConsole::radio out"). Confirmed now: `out`.
- Expression change: dispatchTimeCheck `<` changed to `<=` and read back. Invalid expression `dispatchSeconds <= <= > ((` refused: "The edit would leave a syntax error in model.sysml at 347:65 (mismatched input '<='); nothing was changed."
- Pager deletion impact (before delete): LegacyPager "1 reference elsewhere will no longer resolve. 1 diagram node in 1 diagram file are removed"; legacyPager "no reference elsewhere will dangle".
- Shown-in / related: Dispatcher def shown only in Dispatcher-Equipment.sysmld n1; IncidentReport referencedBy two imports + HandleCall::incidentReport; flows omitted (builder D6, matches my probe).
- Builder D1: create_relationship interface/binding/connection mangle multi-segment feature chains (e.g. `console.Model.Systems.DispatchConsole.radio`) with no validate problem; diagram connect gesture offers only `connect`. This explains items 20, 21, 24.

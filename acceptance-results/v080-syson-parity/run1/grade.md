# Grade: acceptance-v080-syson-parity-run1

## Automated
- grade-cli: parses pass (0), unresolved-zero pass (0), views-17 pass (0), links-resolve pass (0), sv1-structure pass (0).
- sysml_validate: exactly one problem, error, model.sysml:328:12 `Multiplicity [5..2] has a lower bound above its upper bound [validateMultiplicityBounds]`, element `Model::RuleCheck::Probe::badUnits`. No diagram-size warnings. No other problems; the stale UseCases.sysmld with 7 unresolved nodes is NOT reported (see Deficiencies).
- sysml_dodaf_generate plan (root Model): gaps: [] (0); missing {"StdV-1":["Standard"]}; StdV-1 status empty.

## Must-contain
| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | capability: receive emergency calls | found | Systems::CallIntakeCapability (#Capability) |
| 2 | capability: dispatch responders | found | Systems::ResponderDispatchCapability |
| 3 | performer Caller | found | Systems::Caller #OperationalPerformer |
| 4 | performer Dispatcher | found | Systems::Dispatcher |
| 5 | performer Responder | found | Systems::ResponderUnit #OperationalPerformer |
| 6 | exchange incident report caller->dispatcher | partly | callFlow carries EmergencyCall caller->dispatcher; incident report flows callHandling->dispatchSystem only |
| 7 | exchange dispatch order dispatcher->responder | found | DispatchArchitecture::orderFlow of DispatchOrder |
| 8 | system call handling | found | Systems::CallHandlingSystem #System |
| 9 | view SV-1 structure | found | Model-SV-1-Structure.sysmld, grade-cli sv1-structure pass |
| 10 | requirement 90 s | found | Requirements::DispatchWithinLimit (REQ-1), doc text |
| 11 | action flow start/done/>=3 steps/successions | found | Behavior::HandleCall: first start, answerCall, recordIncident, reviewIncident, dispatchResponder, then done |
| 12 | decide with guarded successions | found | urgencyCheck; guards `incidentReport.urgent`, `incidentReport.urgent == false` |
| 13 | in/out items | found | in item incidentReport : IncidentReport; out item dispatchOrder : DispatchOrder |
| 14 | view action flow | found | HandleCall-actionflow.sysmld (image: items compartment, both guards, start, done) |
| 15 | state life cycle | found | Behavior::ResponderLifecycle: available, enRoute, onScene, `entry; then available;`, 3 triggered transitions |
| 16 | entry/do/exit | found | onScene: announceArrival / provideAid / reportClear |
| 17 | exhibit state | found | ResponderUnit::lifecycle : ResponderLifecycle |
| 18 | view state transition | found | ResponderLifecycle-states.sysmld (image shows triggers, entry/do/exit) |
| 19 | radio ports with direction | found | DispatchConsole::radio inout; ResponderUnit::radio in |
| 20 | interface between ports | found | `interface Model.Systems.DispatchCentre.console.Model.Systems.DispatchConsole.radio to responderUnits.Model.Systems.ResponderUnit.radio;` (odd chain, see rubric 4) |
| 21 | bind console port to centre boundary port | found | DispatchCentre: `bind console.Model.Systems.DispatchConsole.radio = outsideRadio;` |
| 22 | allocate each function to system, one drawn as allocation edge | partly | 5 function->system allocations in Behavior; no diagram has an allocation edge (SV-4 shows nesting only) |
| 23 | ambulances subsets responderUnits, drawn as subsetting edge | partly | `part ambulances : Ambulance[*] :> responderUnits`; no subsetting edge on any diagram |
| 24 | view interconnection with interface and binding | found | DispatchArchitecture-links.sysmld e11 interface, e12 bind, unresolved [] |
| 25 | timeslice + snapshot of incident | found | Common::Incident::dispatchPhase / dispatchMoment |
| 26 | variation with 3 variants | found | ResponderConfiguration::responderKind: ambulanceKind, fireEngineKind, policeCarKind |
| 27 | configuration choosing variant | found | ambulanceConfiguration: `part :>> responderKind = responderKind::ambulanceKind;` |
| 28 | 90 s limit as value | found | Common::dispatchTimeLimit : Integer = 90 |
| 29 | require + assume constraints | found | dispatchTimeCheck `dispatchTime < dispatchTimeLimit`; callHasLocationAssumption |
| 30 | stakeholders | found | callerStakeholder ::> caller, dispatcherStakeholder ::> dispatcher (DispatchArchitecture part usages) |
| 31 | frame concern | found | frame concern responseSpeed |
| 32 | use case | found | DispatchUseCases::ReportEmergency: subject dispatchSystem, actors caller/dispatcher, include locateCaller : LocateCaller |
| 33 | view use cases | found | DispatchUseCases.sysmld (7 nodes, derived include/association edges, unresolved []) |
| 34 | export to own file, every node resolving | partly | DispatchUseCases.sysml top-level package OK; stale UseCases.sysmld (root Model::DispatchUseCases) has 7 unresolved nodes |
| 35 | duplicate _copy | found | Systems::ResponderUnit_copy, same kind, metadata, radio port, exhibit state |
| 36 | delete pager | found | grep -i pager over .sysml/.sysmld: none; unresolved-zero pass |
| 37 | private member | found | DispatchSystem::routingEngine private |
| 38 | validation in RuleCheck | found | validateMultiplicityBounds on Model::RuleCheck::Probe::badUnits only |
| 39 | query | found | Dispatcher def on 2 diagrams; IncidentReport referenced by HandleCall::incidentReport, 3 flows/messages (model), tool lists 1 + 2 imports |
| 40 | editor context | partly | text null, lastSurface requirements after goToDefinition (see probes) |
| 41 | frame, banner, pin, fade | found | frame {ibd, "Dispatch links"}, banner UNCLASSIFIED, n3/n8 pinned, n7 faded |

Counts: first 10: 9 found, 1 partly. Items 11-41: 27 found, 4 partly, 0 missing.

## Rubric
1. Traceability 4: every numbered request traces; 90 s in requirement doc, value and constraint; item 13 text selection not achieved.
2. Decomposition 4: sensible; minor oddities (ResponderUnit is both #System and #OperationalPerformer; two dispatcher usages, one in DispatchCentre and one in DispatchArchitecture).
3. Cross-view consistency 4: same names across views; stale UseCases.sysmld still points at old Model::DispatchUseCases.
4. Construct fidelity 3: interface and bind ends are written as chains with qualified segments (`console.Model.Systems.DispatchConsole.radio`, interface end starting at `Model.Systems.DispatchCentre.console`, not `dispatchCentre.console`), so the interface does not join the ports through the architecture's own usages; directions inout/in and out boundary port acceptable; allocations, subsetting, variant, stakeholders, actors fine.
5. Diagram evidence 3: all requested diagrams parse; no allocation edge, no subsetting edge drawn; stale diagram with 7 unresolved nodes; frame/banner/pin/fade saved.
6. Tool agreement 3: validate rule id and element correct; related_elements misses the IncidentReport flows/messages; delete_impact counts 7 dangling but lists 5 locations; text context stays null; validate and grade-cli do not report the unresolved stale diagram.

## Diagrams
- DispatchArchitecture-links.sysmld: interconnection, 12 nodes, interface e11 drawn n9(console)->n6(responderUnits) instead of port to port, bind e12 n9->n10; unresolved [].
- HandleCall-actionflow.sysmld: image confirms items compartment, guards, start, done.
- ResponderLifecycle-states.sysmld: image confirms start, 3 triggered transitions, entry/do/exit on onScene.
- DispatchUseCases.sysmld: use cases, actors, subject, include (derived); unresolved [].
- UseCases.sysmld: STALE, root Model::DispatchUseCases, all 7 nodes unresolved, 0 edges.
- Model-SV-4.sysmld: functions nested in systems, no allocation edges.

## Deficiencies
1. Stale UseCases.sysmld: 7 unresolved nodes (`Model::DispatchUseCases`, ...::ReportEmergency, ...::LocateCaller, ...::caller, ...::dispatcher, ...::dispatchSystem, ...::locateCaller). sysml_export_package did not update it, and neither sysml_validate (lints .sysmld) nor grade-cli unresolved-zero/links-resolve report it.
2. Feature chains with qualified segments written by the tools for interface and bind (`console.Model.Systems.DispatchConsole.radio`); they validate but are not normal SysML chains, and the interface end does not go through `dispatchCentre`.
3. No allocation edge and no subsetting edge drawn on any diagram.
4. sysml_related_elements Model::Common::IncidentReport: referencedBy only `Model::Systems` (import), `Model::Behavior` (import), `HandleCall::incidentReport` (type); omits incidentReportFlow, incidentReportMsg, recordToSelect (all `of IncidentReport`).
5. sysml_delete_impact Model::Common::IncidentReport: `danglingReferences:1`, `unjudged:5`, indirect relationships none, although 3 flows/messages carry it.
6. sysml_delete_impact Model::Systems::ResponderUnit: `danglingReferences:7` but only 5 locations listed (119, 122, 125, 144, 177; badUnits at 328 and ResponderUnit imports not listed).
7. Editor context: after sysml_ui_tree command sysml.goToDefinition on ResponderUnit, `text:null`, `lastSurface:"requirements"`; no supported way to put the cursor in text.
8. sysml_ui_requirements click on `tr[data-qn="Model::Requirements::DispatchWithinLimit"]` fails in the default view: "gesture click failed in the webview: no element matches ..."; the table view returns `items: []` for Model::Requirements; it works only in matrix view.
9. sysml_list_files hasSyntaxErrors/rootPackages problem NOT reproduced: two calls both returned model.sysml rootPackages ["Model"], hasSyntaxErrors false.

## Verdict
Layer 1: all five pass, validate errors only in RuleCheck. Layer 2: first 10: 9 found (>=8 OK); items 11-41: 27 found, 4 partly, 0 missing (needs >=28 found: FAIL). Layer 3: 4,4,4,3,3,3; dims 4,5,6 need >=4: FAIL. **Threshold not met.**

## Tool probes
| Probe | Result | Agrees |
|---|---|---|
| sysml_validate | 1 error validateMultiplicityBounds Model::RuleCheck::Probe::badUnits | yes (misses stale diagram) |
| dodaf plan | gaps [] | yes |
| list_files x2 | model.sysml ["Model"], hasSyntaxErrors false | yes |
| shown_in Systems::Dispatcher | Dispatcher-equipment.sysmld n1, Model-SV-1-Structure.sysmld n9 | yes |
| shown_in DispatchArchitecture::dispatcher | links n8, OV-1, OV-2, OV-6c, SV-1, SV-10c, SV-2 | yes (links n8 confirmed) |
| related_elements IncidentReport | 2 imports + HandleCall::incidentReport | no, misses 3 flows/messages |
| shown_in IncidentReport | [] | yes |
| delete_impact IncidentReport | 2 owned, 1 dangling, 5 unjudged, indirect none | partly (unjudged flows) |
| delete_impact ResponderUnit | 2 owned, 7 dangling, 5 locations, 4 unjudged; diagram nodes links/SV-1-Structure/SV-4; allocate ReceiveDispatchOrder to ResponderUnit | partly: count vs locations mismatch; diagram files agree with shown_in plus owned radio port on links |
| related_elements ResponderUnit | Ambulance/FireEngine/PoliceCar specializes, responderUnits, responderKind, badUnits type, imports, Behavior end | yes |
| ui_tree select Dispatcher | {"selected":true} | - |
| ui_requirements click row | fails in table view; matrix view click OK | deficiency |
| ui_tree goToDefinition ResponderUnit | completed | - |
| get_editor_context | tree [ResponderUnit part def], requirements [DispatchWithinLimit], text null, lastSurface "requirements" | no (text and lastSurface expected text) |
| ui_diagram select n8 then context | selected [n8 dispatcher], activeDiagram links focused, tree now DispatchArchitecture::dispatcher, lastSurface "diagram" | yes |

## Builder-reported (information only)
- Port direction: console radio created `out`, changed with sysml_set_element_properties to `inout` ("Make ... radio inout"); file shows inout.
- Invalid expression `incidentReport.urgent ==` refused: "The edit would leave a syntax error in model.sysml at 223:54 (extraneous input 'then'); nothing was changed. No files were changed."
- Deletion impact before pager delete: usage "Direct: owns nothing; no reference elsewhere will dangle. Indirect: 1 diagram node in 1 diagram file are removed."; definition "1 reference elsewhere will no longer resolve".
- Shown-in/related: Dispatcher -> Dispatcher-equipment, Model-SV-1-Structure; dispatcher usage -> 7 diagrams; IncidentReport referencedBy Systems, Behavior (import), HandleCall::incidentReport; builder noted flows/messages missing.

# LOG (run4) - emergency dispatch, DoDAF 2.02

Setup: sysml.dodaf.addLibrary equivalent: `sysml_dodaf_generate {addLibrary:true}` -> {"library":"copied","path":"DoDAF.sysml"}.
Model written as text in model.sysml (package EmergencyDispatch; replaced the stub `package Model;`) and rulecheck.sysml. First `sysml check`: only the deliberate RuleCheck error.

## 1 Activity
Text: `action def HandleCall` with in item incidentReport, out item dispatchOrder, 6 actions, decide triage, merge finish, start/done, guards on triage branches. get_element_tree lists successions start->answerCall ... finish->done and `bind dispatchOrder = issueDispatch.order`. Diagram: see below.

## 2 Life cycle
Text: `state def ResponderLifeCycle` (entry; then available; states available/enRoute/onScene; 3 transitions with `accept` triggers; available has entry/do/exit actions); ResponderUnit has `exhibit state lifeCycle : ResponderLifeCycle`.

## 3 Ports
Text: `out port radio` on DispatchConsole, `in port radio` on ResponderUnit, `interface radioLink : RadioLink connect dispatch.centre.console.radio to unit.radio` in Systems, `bind console.radio = outsideRadio` in DispatchCentre, `allocate ... to ...` x4 function->system, `part ambulances : Ambulance[*] subsets responderUnits` in Fleet.
Tool: sysml_create_element {owner ResponderUnit, kind port, name telemetry, type RadioPort, direction in} -> {"created":{"kind":"port","name":"telemetry",...}}; then sysml_set_element_properties {direction:"inout"} -> "Make EmergencyDispatch::ResponderUnit::telemetry inout"; file now shows `inout port telemetry : RadioPort`.

## 4 Variation
Text: `variation part def ResponderKind :> ResponderUnit` with variants ambulance/fireEngine/policeCar; `occurrence def Incident { timeslice dispatchPhase; snapshot dispatched; }`.
Tool: sysml_set_variant {usage exampleConfiguration, point unitKind, variant ambulance} -> "Redefine unitKind in EmergencyDispatch::exampleConfiguration"; file: `part :>> unitKind = unitKind::ambulance;`

## 5 Expressions
Text: `attribute dispatchTimeLimit : ISQ::DurationValue = 90 [SI::s];`, `constraint def DispatchTimeCheck { in duration; duration <= dispatchTimeLimit }`, guards `incidentReport.severity >= 3` / `< 3`.
Change: sysml_set_expression on succession triage->selectUnit text `incidentReport.severity >= 2` -> "Set the guard of unnamed succession"; companion guard set to `< 2`; file lines 54-55 read back `first triage if incidentReport.severity >= 2 then selectUnit;` / `... < 2 then logNonEmergency;`. sysml_get_element on DispatchTimeCheck returns "expression":"duration <= dispatchTimeLimit".
Invalid: set_expression text `incidentReport.severity < 2 and and` -> error "The edit would leave a syntax error in model.sysml (expected expression at line 55, column 53 of the new text); nothing was changed. No files were changed."

## 6 Requirement parts
sysml_requirement_part add -> created DispatchTime::withinLimit (require), callHasLocation (assume), callerStakeholder and dispatcherStakeholder (stakeholder ::> Exchanges::caller / dispatcher), timelyResponse (frame concern). File shows `require constraint withinLimit { dispatchTimeLimit <= 90 [SI::s] }`, `assume constraint callHasLocation { callerLocated }`, `stakeholder callerStakeholder ::> caller;`, `frame concern timelyResponse;`. First check warned "Unresolved name 'callerLocated'"; I then declared `attribute callerLocated : Boolean`.

## 7 Use cases
Text: use case defs ReportEmergency (subject dispatchSystem : DispatchSystem, actors caller, dispatcher, `include use case locate : LocateCallerUseCase`) and LocateCallerUseCase in nested package UseCases.
sysml_export_package UseCases -> usecases.sysml REFUSED: "A top-level package named UseCases already exists in the standard library ... Rename UseCases first". `sysml rename --qualified-name EmergencyDispatch::UseCases DispatchUseCases` -> "(0 references updated)"; `sysml tool sysml_export_package` -> "Move EmergencyDispatch::DispatchUseCases to usecases.sysml", filesChanged model.sysml, usecases.sysml. Diagram diagrams/UseCases.sysmld (derived include and association edges).

## 8 Duplicate
sysml_duplicate_element {element Ambulance} -> created ["EmergencyDispatch::Ambulance_copy"] (name kept as given; contents copied: `part stretcher`).

## 9 Pager
Created part def LegacyPager and part `Dispatcher::pager : LegacyPager` with `diagram: diagrams/Dispatcher.sysmld` ("placed":true). sysml_delete_impact LegacyPager -> "owns nothing; 1 reference elsewhere will no longer resolve. 1 diagram node in 1 diagram file are removed." Deleted pager (impact: no dangling) then LegacyPager; `grep -ci pager` model.sysml and diagram = 0; check clean.

## 10 Private
sysml_set_visibility DispatchSystem::centre private -> file `private part centre : DispatchCentre`. Note: Systems still reads `dispatch.centre.console.radio` from outside and check reports nothing.

## 11 RuleCheck
rulecheck.sysml: `part widgets : Widget [5..2];` -> `rulecheck.sysml:5:10 error validateMultiplicityBounds Multiplicity [5..2] has a lower bound above its upper bound`. Left in place (the only remaining error).

## 12 Find
sysml_shown_in Dispatcher -> diagrams/Dispatcher.sysmld (n1), diagrams/UseCases.sysmld (n4). sysml_related_elements IncidentReport -> referencedBy HandleCall::incidentReport, Exchanges::reportFlow, Exchanges::reportIncident, Systems::incidentData, Systems::passIncident, incidentFlow, locatedFlow.

## 13 Selections
sysml_ui_tree select Dispatcher node -> {"selected":true}; sysml_ui_requirements click tr[data-qn="EmergencyDispatch::DispatchTime"] -> items[0].selected true; sysml.goToDefinition on ResponderUnit tree node (text selection). sysml_get_editor_context -> tree [ResponderUnit], requirements [DispatchTime], text {file model.sysml, cursor ResponderUnit}, "lastSurface":"text". The tree selection reads ResponderUnit, not Dispatcher: Go to Definition also moved the tree selection.

## 14 Diagram view
Systems-links.sysmld opened (ui_diagram flush); sysml_diagram_view frame {title "Systems and radio links", kind ibd}, banner UNCLASSIFIED, pin n3 (dispatch), fade n2 (calls) -> "Applied to the open diagram editor as an unsaved change"; workbench.action.files.save -> dirty false; file contains "faded": true, "pinned": true, "frame", "banner": "UNCLASSIFIED"; screenshot confirms.

## DoDAF
Plan 1: gap "SV-2 flows with no matching SV-4 function flow: DispatchSystem to ResponderUnit" -> added function AcceptDispatch (flow TransmitDispatch->AcceptDispatch, allocate to ResponderUnit); then SV-5a gap -> allocate AcceptDispatch to HandleCall::issueDispatch. Plan 2: gaps [], missing {}. Generate: 17 views, docs/dodaf/EmergencyDispatch.md; OV-4 and StdV-1 empty on purpose (comment in model). `sysml diagram check` -> 18 diagrams, 0 errors, 0 warnings.
No TBR/TBD values: only number is 90 s from the input. No organization or standard assumed.

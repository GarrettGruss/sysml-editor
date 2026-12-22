# Acceptance log: EmergencyDispatch (run6)

Setup: `sysml_dodaf_generate {addLibrary:true}` (CLI `sysml tool`) -> `{"library":"copied","path":"DoDAF.sysml"}`. Model written as text in model.sysml (package EmergencyDispatch, replaces the stub `package Model;`), `sysml check` -> `2 files, 0 errors, 0 warnings`.

## 1 Call handling activity
Text: `#OperationalActivity action def HandleCall` with `in item incidentReport`, `out item dispatchOrder`, actions answerCall, recordIncident, requestLocation, selectUnit, sendOrder, merge `reentry`, decide `locationCheck`, `first start then answerCall;` ... `first sendOrder then done;`, guards `if locationKnown` / `if not locationKnown`. check: 0 errors. Diagram: see below.

## 2 Responder life cycle
Text: `state def ResponderLifeCycle` (`entry; then available;`, states available/enRoute/onScene, enRoute has `entry action startNavigation; do action reportPosition; exit action stopNavigation;`, three `transition ... accept ... then ...`), `exhibit state lifecycle : ResponderLifeCycle;` in ResponderUnit. check clean.

## 3 Ports, interface, binding, allocation, subset
- `sysml_create_element {owner: ResponderUnit, kind: port, name: radio, type: RadioPort, direction: out}` -> `created: EmergencyDispatch::ResponderUnit::radio`
- `sysml_set_element_properties {element: ...::radio, direction: inout}` -> `"description":"Make EmergencyDispatch::ResponderUnit::radio inout"`
- Text: `inout port radio` in DispatchConsole, `inout port outsideRadio` in DispatchCentre, `bind console.radio = outsideRadio;`, `part def RadioNetwork { ... interface radioLink connect centre.console.radio to unit.radio; }`, `allocate AnswerCall to CallSystem;` ... (6 functions to systems, 6 to activity steps), `part ambulances : Ambulance [0..*] :> responderUnits;` in ResponderFleet. check clean.

## 4 Variation, configuration, time slice, snapshot
- First attempt: `variation part def ResponderKind :> ResponderUnit { variant part ... }` checked clean but `sysml_set_variant {usage: responseExample, point: ambulanceKind, variant: ambulanceKind}` -> error `EmergencyDispatch::responseExample does not inherit a variation point 'ambulanceKind'. No files were changed.` (variation def with variants is not seen as a variation point by the tool).
- Rewrote as `part def ResponseConfiguration { variation part responder : ResponderUnit { variant part ambulanceKind : Ambulance; variant part fireEngineKind : FireEngine; variant part policeCarKind : PoliceCar; } }` and `part responseExample : ResponseConfiguration`.
- `sysml_set_variant {usage: responseExample, point: responder, variant: ambulanceKind}` -> `"description":"Redefine responder in EmergencyDispatch::responseExample"`.
- Text: `occurrence def Incident { timeslice dispatchPhase; snapshot dispatchMoment; }`.

## 5 Value, constraint, expressions
- Text: `attribute dispatchLimitSeconds : Real = 90;`, `constraint dispatchTimeCheck { dispatchTimeSeconds <= dispatchLimitSeconds }` in DispatchTiming; guards of item 1. `sysml_get_element ...dispatchLimitSeconds` -> `"expression":"90"`.
- `sysml_set_expression {statement:{owner: HandleCall, kind: succession, ends:[locationCheck, selectUnit]}, text:"locationKnown == true"}` -> `"expression":"locationKnown == true"`; read back from file: `first locationCheck if locationKnown == true then selectUnit;`
- Invalid 1: text `locationKnown ===== ` -> `The edit would leave a syntax error in model.sysml (expected expression at line 103, column 45 of the new text); nothing was changed.`
- Invalid 2: text `noSuchFlag` -> `The expression names 'noSuchFlag', which does not resolve from unnamed succession; nothing was changed.`

## 6 Requirement parts
`requirement <'REQ-DISP-1'> DispatchTime` (doc: 90 s, given by the input, not an estimate). `sysml_requirement_part add`: require `dispatchWithinLimit`, assume `callHasLocation`, stakeholder `callerStakeholder`, stakeholder `dispatcherStakeholder`, concern `responseTime` (ResponseTimeConcern) -> each `created: EmergencyDispatch::DispatchTime::<name>`. Result text: `require constraint dispatchWithinLimit {...}`, `assume constraint callHasLocation {...}`, `stakeholder callerStakeholder ::> caller;` `frame concern responseTime : ResponseTimeConcern;`. First `sysml check` flagged `unresolved-name 'callerLocationKnown'` (warning) -> I added requirement-owned attributes; stakeholder refs rewritten to `operationalExchanges.caller` and `psap.dispatcher` (the tool wrote bare `caller`, `dispatcher`, which were not visible from the requirement but check did not warn). Final check clean.

## 7 Use cases
Text: `use case def ReportEmergency { subject dispatchSystem : DispatchCentre; actor caller : Caller; actor dispatcher : Dispatcher; include use case locate : LocateCaller; }` in nested package `UseCases`.
- `sysml_export_package {package: EmergencyDispatch::UseCases, file: UseCases.sysml}` -> REFUSED: `A top-level package named UseCases already exists in the standard library, so exporting UseCases ... would clash with UseCases. Rename UseCases first, then export it.`
- `sysml_rename_element {element: ...::UseCases, name: DispatchUseCases}` -> `Rename ... (0 references updated)`.
- `sysml_export_package {package: EmergencyDispatch::DispatchUseCases, file: DispatchUseCases.sysml}` -> `"filesChanged":["model.sysml","DispatchUseCases.sysml"]`.

## 8 Duplicate
`sysml_duplicate_element {element: EmergencyDispatch::Ambulance}` -> `created: ["EmergencyDispatch::Ambulance_copy"]` (kept that name; it contains a copy of medicalKit).

## 9 Pager
Created diagrams/Dispatcher.sysmld (general, root Dispatcher), `sysml_create_element part def LegacyPager`, `sysml_create_element part pager : LegacyPager` in Dispatcher with `diagram` -> `"placed":true`; `sysml_add_to_diagram` LegacyPager -> nodeCount 4.
`sysml_delete_impact pager` -> `no reference elsewhere will dangle. Indirect: 1 diagram node in 1 diagram file are removed.`; `sysml_delete_impact LegacyPager` -> `1 reference elsewhere will no longer resolve` (the pager usage's type). Deleted the usage first, impact on the def then `no reference elsewhere will dangle`, deleted def: both `deleted:` with `diagramFilesChanged: [diagrams/Dispatcher.sysmld]`. grep for pager in *.sysml: no matches.

## 10 Private part
`sysml_set_visibility {element: CallSystem::callLog, visibility: private}` -> `Set the visibility of ...callLog to private`.

## 11 RuleCheck
RuleCheck.sysml: `part wheels : Wheel [5..2];` (all names resolve). `sysml check` -> `RuleCheck.sysml:6:10 error validateMultiplicityBounds Multiplicity [5..2] has a lower bound above its upper bound`. Left in place.

## Diagrams drawn (each once, then read back with sysml_read_diagram includeImage)
diagrams/HandleCall.sysmld (actionFlow, item 1; guards `[locationKnown == true]`, `[not locationKnown]` drawn), diagrams/ResponderLifeCycle.sysmld (stateTransition, item 2; `entry / startNavigation`, `do / reportPosition`, `exit / stopNavigation`), diagrams/RadioNetwork.sysmld (interconnection, item 3; after `sysml_add_to_diagram` of the ports: edges `interface radioLink` and `bind console.radio, outsideRadio`), diagrams/Allocations.sysmld (6 `allocation` edges), diagrams/ResponderFleet.sysmld (`<<subsets>>`, specialization edges), diagrams/ResponseConfiguration.sysmld (variation + variants + example), diagrams/Incident.sysmld (`<<timeslice>> dispatchPhase`, `<<snapshot>> dispatchMoment`), diagrams/UseCases.sysmld (`<<subject>>`, actors, `<<include>>`), diagrams/Dispatcher.sysmld. `sysml_diagram_check {strict:true}` -> `{"diagnostics":[],"files":20,"ok":true,"summary":{"errors":0,"warnings":0}}`.

## DoDAF
`sysml check --dodaf` -> 0 errors (RuleCheck excluded, item 11). `sysml_dodaf_generate {root, plan:true}` -> `"gaps":[],"missing":{}`; an earlier plan (CLI, right after I edited the file on disk) still showed 2 stale gaps that `check --dodaf` no longer showed; a re-run a few seconds later agreed. Generated: `sysml_dodaf_generate {root: EmergencyDispatch}` -> 17 views written (StdV-1 `empty`: "no standard is named by the source."), docs/dodaf/EmergencyDispatch.md and 11 images. Assumption reported: organization PublicSafetyAnsweringPoint (911 call centre). No numeric TBR/TBD: the only quantity (90 s) is given by INPUT.

## 12 Where used
`sysml_shown_in {element: EmergencyDispatch::Dispatcher}` -> `diagrams: EmergencyDispatch-SV-1-Structure.sysmld (n11), diagrams/Dispatcher.sysmld (n1)` (other diagrams show the usages `dispatcher`, not the definition).
`sysml_related_elements {element: EmergencyDispatch::IncidentReport}` -> referencedBy HandleCall::incidentReport, HandleCall, DispatchSystems::incidentFlow, ::passIncident, OperationalExchanges::callReport, ::reportEmergency, locationFlow, answeredFlow, recordedFlow.

## 13 Selection
1. `sysml_ui_tree {op: select, nodes:[...|part%20def:Dispatcher:0]}` -> `{"selected":true}`.
2. `sysml_ui_requirements {action: open, package: EmergencyDispatch, view: matrix}` then `click tr[data-qn="EmergencyDispatch::DispatchTime"]` -> item `"selected":true`.
3. `sysml_ui_command sysml.goToDefinition ["EmergencyDispatch::ResponderUnit"]` -> `completed:true`.
`sysml_get_editor_context` -> `"tree":[{"qualifiedName":"EmergencyDispatch::ResponderUnit"}], "requirements":[{"qualifiedName":"EmergencyDispatch::DispatchTime"}], "text":{"file":"model.sysml","cursor":{"qualifiedName":"EmergencyDispatch::ResponderUnit"}...}, "lastSurface":"text"`. Note: `tree` reports ResponderUnit, not the dispatcher I selected first: goToDefinition also revealed/selected the element in the Model tree, overwriting the tree selection.

## 14 Frame, banner, pin, fade, save (diagrams/RadioNetwork.sysmld)
Opened it with `sysml_ui_diagram {gesture:{kind:flush}}`. `sysml_diagram_view {frame:{title:"Radio link between dispatch console and responder unit", kind:"ibd"}, banner:"UNCLASSIFIED", pin:[n2], fade:[n3]}` -> `"applied":"editor"... unsaved change`; `sysml_ui_state` dirty:true; `sysml_ui_command workbench.action.files.save` -> `completed:true`; dirty:false; file now has `"frame":{"kind":"ibd","title":...}`, `"banner":"UNCLASSIFIED"`, node n2 `"style":{"pinned":true}`, n3 `"faded":true`; screenshot shows the frame, UNCLASSIFIED above and below, pin badge on centre, faded unit.

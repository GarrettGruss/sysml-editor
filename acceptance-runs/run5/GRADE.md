## syson-parity v0.13.0, final run 1 (grader: Opus, low)

| Metric | Final run 1 |
|---|---|
| Layer-1 checks passed | 5 of 5 (plus diagram-links-parse) |
| Must-contain found | 42 of 43 (97.7 %) |
| Must-contain partly | 1 |
| Must-contain missing | 0 |
| DoDAF gaps | 0 |
| Traceability | 5 |
| Decomposition sanity | 4 |
| Cross-view consistency | 4 |
| Construct fidelity | 4 |
| Diagram evidence | 4 |
| Tool agreement | 4 |
| Diagrams over 25 nodes | 0 (largest: EmergencyDispatch-SV-1-Structure.sysmld, 13) |

Build: b1c700e2 (#893). The model and diagram files had the same checksums before and after grading.

Layer 1 details: grade-cli passes parses, unresolved-zero, views-17, links-resolve, diagram-links-parse and sv1-structure. `sysml check --format json`: 1 error, validateMultiplicityBounds at rulecheck.sysml:6:10, 0 warnings. `sysml diagram check`: 21 diagrams, 0 errors, 0 warnings. `sysml_validate`: the same single problem, element RuleCheck::Cart::wheels. `sysml_dodaf_generate plan:true`: 18 view entries, `gaps: []`, `missing: {}`, StdV-1 empty on purpose.

Meets the pass threshold: yes.

### Must-contain

| Item | Result | Evidence |
|---|---|---|
| capability Receive emergency calls | found | EmergencyDispatch::CallHandling |
| capability Dispatch responders | found | EmergencyDispatch::Dispatching |
| performer Caller | found | Caller (#OperationalPerformer) |
| performer Dispatcher | found | Dispatcher (#OperationalPerformer) |
| performer Responder | found | ResponderCrew (#OperationalPerformer) |
| exchange incident report | found | OperationalExchanges::emergencyCall, caller to dispatcher |
| exchange dispatch order | found | OperationalExchanges::dispatchInstruction, dispatcher to crew |
| system call handling | found | CallSystem (#System) |
| SV-1 structure | found | EmergencyDispatch-SV-1-Structure.sysmld: 12 composition and 5 specialization edges |
| requirement 90 s | found | DispatchTime (REQ-1) |
| action flow start, done, steps | found | HandleCall: start, done, 5 actions, successions |
| decide with guards | found | checkLocation: `locationKnown`, `not locationKnown` |
| action items | found | HandleCall::incidentReport (in), dispatchOrder (out) |
| action flow view | found | diagrams/HandleCall-ActionFlow.sysmld; the image shows items, pins and both guards |
| state life cycle | found | ResponderLifecycle: available, enRoute, onScene, start, 3 triggered transitions |
| entry, do, exit | found | ResponderLifecycle::enRoute |
| exhibit state | found | ResponderUnit::lifecycle |
| state view | found | diagrams/ResponderLifecycle-States.sysmld; the image shows entry/do/exit and triggers |
| radio ports with direction | found | DispatchConsole::radio and ResponderUnit::radio, both inout |
| interface | found | Systems: `interface dispatchSystem.console.radio to unit.radio` |
| binding | found | DispatchSystem: `bind console.radio = outsideRadio` |
| allocation | found | 7 function-to-system allocates, 7 edges in diagrams/Allocations.sysmld |
| subsetting | found | Fleet::ambulances :> responderUnits, edge in diagrams/Fleet.sysmld |
| interconnection view with interface and binding | partly | Split over two diagrams: the interface is only on Systems-Interconnection.sysmld (e9, from a loose port n6), the bind only on DispatchSystem-Interconnection.sysmld (e1) |
| timeslice and snapshot | found | Incident::dispatchPhase, dispatchMoment |
| variation with 3 variants | found | ResponderKind::ambulance, fireEngine, policeCar |
| configuration | found | exampleConfig: `part :>> responder = responder::ambulance` |
| 90 s value | found | dispatchLimitSeconds, expression `90` |
| require and assume | found | DispatchTime::withinLimit, callHasLocation |
| stakeholders | found | callerRole ::> caller, dispatcherRole ::> dispatcher (part usages) |
| frame concern | found | DispatchTime::timelyResponse : TimelyResponse |
| use case | found | DispatchUseCases::ReportEmergency |
| use case view | found | diagrams/UseCases.sysmld: include, 2 actor lines, 1 subject line |
| export | found | usecases.sysml, top-level DispatchUseCases; none left in EmergencyDispatch |
| duplicate | found | Ambulance_copy: same kind, supertype and members as Ambulance |
| delete pager | found | no "pager" in any .sysml or .sysmld file |
| private member | found | DispatchSystem::assignmentEngine |
| RuleCheck violation | found | RuleCheck::Cart::wheels, validateMultiplicityBounds |
| no other errors | found | check and validate |
| diagram size | found | max 13 |
| query | found | Dispatcher usage (OperationalExchanges::dispatcher) on OV-1, OV-2 and OV-6c; the definition only on Dispatcher.sysmld. IncidentReport has 15 referencedBy entries |
| editor context | found | see Tool probes |
| frame, banner, pin, fade | found | Systems-Interconnection.sysmld: frame "Systems and radio link", UNCLASSIFIED, n3 pinned, n2 faded |

### Rubric

1. Traceability, 5: every request traces to an element; 90 s is in the requirement text, the value and the constraints.
2. Decomposition, 4: sound overall, but Dispatcher.sysmld is a one-node diagram and call handling has no internal parts.
3. Cross-view consistency, 4: names and items agree. The HandleCall item parameters are not connected to any step.
4. Construct fidelity, 4: valid and used for their purpose. `elapsedSeconds` is not bound to anything in DispatchSystem::dispatchTimeCheck.
5. Diagram evidence, 4: every kind exists, parses and resolves. The interface and binding are split over two diagrams, and the interface starts at a loose port.
6. Tool agreement, 4: shown_in, related, delete_impact, context and rule id agree with the model. The matrix view returns empty requirement text.

### Diagrams

- Action flow: readable, with one flaw. recordReport to the decision and the [locationKnown] branch share one vertical line, so they look like a single two-headed arrow.
- State view: clearly readable; no overlaps.
- DispatchSystem-Interconnection: the binding runs through the outsideRadio label.
- UseCases: the caller line runs through the package description.

### Tool probes

| Probe | Result | Agrees |
|---|---|---|
| shown_in Dispatcher | Dispatcher.sysmld n1 | yes |
| shown_in OperationalExchanges::dispatcher | OV-1, OV-2, OV-6c, all n3 (OV-1 read and confirmed) | yes |
| related IncidentReport | 15 referencedBy, matching the text | yes |
| delete_impact IncidentReport | 15 dangling references, 3 owned, no diagram nodes (shown_in is empty) | yes |
| delete_impact ResponderUnit | 10 dangling references: 7 typings/specializations, 2 allocates, 1 `unit.radio` chain. 7 nodes in 5 files; shown_in lists 4, the fifth shows the owned port | yes, as documented |
| editor context: tree | Dispatcher, lastSurface tree | yes |
| editor context: requirements, already selected row | DispatchTime, lastSurface requirements (matrix `tr` and document `[data-testid=item]`) | yes, #872 part 1 fixed |
| editor context: goToDefinition | text model.sysml, ResponderUnit, lastSurface text | yes |
| editor context: diagram select n3 | selected n3, lastSurface diagram | yes |
| validate | rule and element given | yes |

### Fixes to verify

**#872 part 2 (matrix text): not fixed.** `sysml_ui_requirements`, package EmergencyDispatch:
- `{action: open}`, `{action: open, view: matrix}`, `{action: view, view: matrix}`: view matrix, item DispatchTime `"text":""`.
- `{action: open, view: document}`, `{action: view, view: document}`: `"text":"The dispatch system shall dispatch a responder unit within 90 s ..."`.
- `open` shows the last used view, so it is empty after matrix and filled after document.
- Cause: src/agent-ui-driver.ts:419 hard-codes `text: ""` for matrix items. #893 filled the text up to there (view-model.ts `r.text`, matrix-view.ts:125 `data-text`, matrix-view.ts:160 metrics `text`) but did not change the driver. Fix: use `r.text`, cut to 300 characters as on line 420.

**#886 (actor lines): works now.** Live and CLI `sysml_read_diagram {"path":"diagrams/UseCases.sysmld"}` both return 4 edges: include n3-n2, association n3-n4, n3-n5, n3-n6. The image draws them. n4 is ReportEmergency::caller and n5 ReportEmergency::dispatcher: actor usages placed outside their use case, so each should get a plain association line. n6 is the subject and gets one labelled «subject». The builder's include-only reading did not reproduce. The original trigger (a file reload while the diagram is open) was not exercised, because grading is read-only.

### Verdicts

- (a) Loose DispatchConsole::radio: real defect, part of #889. New: it also happens with the definition's port name, and the tool then attaches the usage-level interface `dispatchSystem.console.radio` to that definition port. The model could avoid it by showing the console inside dispatchSystem.
- (b) `rename --dry-run` note: real defect, wording only. Nothing is written (checksums unchanged).
- (c) shown_in Dispatcher without the use case diagram: by design. The tool lists nodes that show the element itself; the actor is a separate usage.

### Editor deficiencies

1. `sysml_ui_requirements {action: open, package: EmergencyDispatch, view: matrix}`: `"text":""`. Expected: the doc text (#872 part 2, still open).
2. `sysml rename --dry-run --format json --qualified-name EmergencyDispatch::MedicalKit MedKit`: `"dryRun":true` together with `"note":"The .sysml files were changed and saved. ..."`. The text format is right ("Dry run, nothing written"). Cause: crates/sysml-core/src/tools/service.rs:481 always adds the note and `render` in crates/sysml-cli/src/verbs.rs:209 keeps it.
3. `sysml_ui_requirements {action: open or view, view: table}`: answers `view: matrix` without saying the table view is no longer offered. Minor; the schema still lists `table`.
4. Action flow and interconnection layout: overlapping succession lines, and a binding drawn through a port label (see Diagrams). Minor.

### Builder-reported (not scored)

Port direction changed from out to inout; the invalid expression `locationKnown ==== (` was refused as a syntax error and `undefinedName > 3` as unresolved; the pager impact was 1 diagram node, and LegacyPager 1 reference; shown-in and related answers match the grader's.

### Verdict

Meets the threshold: Layer 1 passes, 97.7 % found with none missing, every rubric dimension is at least 4.

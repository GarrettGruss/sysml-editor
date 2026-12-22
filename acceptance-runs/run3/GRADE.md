## syson-parity v0.13.0, rerun 1 (grader: Opus, low)

| Metric | Rerun 1 |
|---|---|
| Layer-1 checks passed | 6 of 6 (grade-cli); check, diagram check, validate and DoDAF plan as expected |
| Must-contain found | 42 of 43 |
| Must-contain partly | 1 |
| Must-contain missing | 0 |
| DoDAF gaps | 0 |
| Traceability | 5 |
| Decomposition sanity | 4 |
| Cross-view consistency | 4 |
| Construct fidelity | 3 |
| Diagram evidence | 4 |
| Tool agreement | 4 |
| Diagrams over 25 nodes | 0 (largest: EmergencyDispatch-SV-1-Structure.sysmld, 14) |

Meets the pass threshold: no, on one point. Layers 1 and 2 meet it (98 percent found, none missing); construct fidelity is 3 and the case asks for 4. That score is a judgement on three small gaps (see Rubric 4), so it is the one to review.

### Automated

- `grade-cli.ts`: parses, unresolved-zero, views-17, links-resolve, diagram-links-parse, sv1-structure all pass, 0 problems.
- `sysml check --format json`: 1 error, validateMultiplicityBounds, rulecheck.sysml:5:10; 0 warnings.
- `sysml_validate`: the same single problem, element RuleCheck::Axle::wheels. No diagram-size warnings.
- `sysml diagram check`: 18 diagrams, 0 errors, 0 warnings.
- `sysml_dodaf_generate` with `plan: true`: 18 view entries, `gaps: []`, `missing: {}`; StdV-1 empty with a reason.

### Must-contain

All names are under EmergencyDispatch unless a root is given.

| Item | Result | Evidence |
|---|---|---|
| capability Receive emergency calls | found | CallHandling (#Capability) |
| capability Dispatch responders | found | Dispatching (#Capability) |
| performer Caller | found | Caller |
| performer Dispatcher | found | Dispatcher |
| performer Responder | found | ResponderUnit (#OperationalPerformer) |
| exchange incident report | found | Operations::callData, caller to dispatcher; edge e2 in OV-2 |
| exchange dispatch order | found | Operations::orderData, dispatcher to unit; edge e3 in OV-2 |
| system call handling | found | CallTakingSystem (#System) |
| SV-1 structure view | found | EmergencyDispatch-SV-1-Structure.sysmld: 14 composition edges, 1 specialisation (Ambulance to ResponderUnit) |
| requirement 90 s | found | Requirements::DispatchWithin90s (REQ-1) |
| action flow, start, done, steps | found | HandleEmergencyCall: 4 actions, 7 successions, start and done |
| decide with guards | found | chooseUrgency; toPriority `severity > 2`, toRoutine `severity <= 2` |
| action items in/out | found | in incidentReport : IncidentReport, out dispatchOrder : DispatchOrder |
| action flow view | found | diagrams/HandleEmergencyCall-ActionFlow.sysmld; image shows items, start, done, guards |
| state life cycle | found | ResponderLifeCycle: available, enRoute, onScene, start, 3 transitions with accept triggers |
| entry, do, exit | found | ResponderLifeCycle::enRoute |
| exhibit state | found | ResponderUnit::lifeCycle |
| state transition view | found | diagrams/ResponderLifeCycle-States.sysmld; image shows entry/do/exit and triggers |
| radio ports with direction | found | DispatchConsole::radio and ResponderUnit::radio, both inout |
| interface | found | RadioNetwork: centre.console.radio to unit.radio |
| binding | found | DispatchCentre: bind console.radio = outsideRadio |
| allocation, drawn | found | all 4 system functions allocated to systems; 3 allocation edges in diagrams/Fleet-Allocations.sysmld |
| subsetting, drawn | found | Fleet::ambulances subsets responderUnits; edge in the same diagram |
| interconnection view | found | diagrams/RadioNetwork-Links.sysmld (interface e1, bind e2) |
| timeslice and snapshot | found | Incident::dispatchPhase, Incident::dispatchMoment |
| variation with 3 variants | found | Deployment::responderKind |
| configuration | found | exampleDeployment, `:>> responderKind = responderKind::ambulance` |
| 90 s attribute value | found | maxDispatchTime = 90 [s] |
| require and assume constraints | partly | dispatchTimeLimit is real (`dispatchTimeCheck.elapsed <= maxDispatchTime`); callHasLocation is only `true`, a placeholder that states no condition, although IncidentReport::locationKnown exists |
| stakeholders | found | callerRole references Operations::caller (sysml_related_elements); dispatcherRole references Operations::dispatcher (model text) |
| frame concern | found | DispatchWithin90s::timelyHelp (name only, no concern definition or text) |
| use case | found | DispatchUseCases::ReportEmergency: 2 actors, subject dispatchSystem, include locate : LocateCaller |
| use case view | found | diagrams/ReportEmergency-UseCases.sysmld (include, subject and 2 actor edges) |
| export | found | usecases.sysml, top-level DispatchUseCases; no use case left in model.sysml; nothing unresolved |
| duplicate | found | Ambulance_copy: same kind, supertype and member (stretcher) as Ambulance |
| delete | found | no "pager" in any .sysml or .sysmld file; nothing dangling |
| private member | found | DispatchCentre::callQueue, `visibility: private` |
| RuleCheck violation | found | RuleCheck::Axle::wheels, validateMultiplicityBounds |
| no other errors | found | check and validate |
| no diagram over 25 nodes | found | maximum 14 |
| query | found | Dispatcher on 2 diagrams; IncidentReport has 7 referencedBy |
| editor context | found | repeated by the grader, see Tool probes |
| frame, banner, pin, fade | found | saved in RadioNetwork-Links.sysmld: frame "Radio network links", UNCLASSIFIED, unit pinned, console faded |

### Rubric

1. Traceability, 5: every request traces to an element; 90 s is in the requirement text and the value, and the constraint refers to the value.
2. Decomposition, 4: sound overall; ResponderUnit is tagged both performer and system.
3. Cross-view consistency, 4: names and items agree across views; SV-1-Structure shows Ambulance as a specialisation but omits FireEngine and PoliceCar.
4. Construct fidelity, 3: three gaps. The assumed constraint is `true`; `elapsed` is never bound to a time of the call or dispatch; RadioLink is defined but the interface does not use it. Everything else is valid and used for its purpose.
5. Diagram evidence, 4: every diagram exists, resolves and shows its constructs, with frame, banner, pin and fade saved; one guarded line in the action flow is badly drawn.
6. Tool agreement, 4: shown_in, related, delete_impact and the rule id agree with the model; two small disagreements (deficiencies 2 and 3).

### Diagrams

Node counts: CV-2 3, OV-1 4, OV-2 4, OV-5b-HandleEmergencyCall 8, OV-5b-RespondToOrder 3, OV-6c 4, SV-1 4, SV-1-Structure 14, SV-2 4, SV-4 7, SV-10c 4, Deployment-Variants 8, Dispatcher-Equipment 2, Fleet-Allocations 8, HandleEmergencyCall-ActionFlow 8, RadioNetwork-Links 7, ReportEmergency-UseCases 5, ResponderLifeCycle-States 5.

- Action flow: readable, except that the line into dispatchPriority runs along the top edge of the box and its arrowhead points sideways.
- State view: readable; no overlaps, all triggers labelled.
- Also viewed: Fleet-Allocations and use cases readable; RadioNetwork-Links has the bind line through the outsideRadio label and across the faded console; SV-1-Structure is dense but legible.

### Tool probes

| Probe | Result | Agrees |
|---|---|---|
| shown_in Dispatcher | SV-1-Structure n10, Dispatcher-Equipment n1 | yes, both nodes confirmed with read_diagram |
| related_elements IncidentReport | 7 referencedBy | yes, checked against the model text |
| delete_impact IncidentReport | 7 dangling, 3 owned, 0 diagram nodes, 2 unjudged | yes; related lists 7, shown_in lists none |
| delete_impact ResponderUnit | 11 dangling, 2 owned, 5 nodes in 4 files, 2 relationships | yes; the nodes beyond shown_in's 3 are the owned radio port and ExecuteOrder nested in the SV-4 node, as the tool documents |
| editor context, tree | Dispatcher, lastSurface tree | yes |
| editor context, requirements | DispatchWithin90s, lastSurface requirements | yes, but not when the row was already selected (deficiency 2) |
| editor context, text | model.sysml, cursor ResponderUnit, lastSurface text | yes |
| editor context, diagram | node n3 (unit) selected, lastSurface diagram | yes |

### Builder-reported points checked

- (a) Unknown member in a feature chain: real defect (deficiency 1).
- (b) Empty `text` in `sysml_ui_requirements` items: minor tool defect (deficiency 4). It happens in the matrix view only; the document view returns the full text.
- (c) Go to Definition moves the tree selection: not a defect. The tree follows the text cursor by design (setting `sysml.tree.followCursor`, on by default), and lastSurface correctly stays `text`.

### Deficiencies

1. Unknown chain member accepted. On a scratch copy, `sysml tool sysml_set_expression` on toRoutine with `incidentReport.noSuchField < 3` returned `ok: true` and wrote the file; `sysml check --strict` then gave 0 warnings. By contrast `bogus < 3` is refused by the tool, and check warns `unresolved-name` when it is written as text. Expected: the same for a later chain member whose owner type is known.
2. Clicking an already selected requirement does not update lastSurface. After a tree selection, `sysml_ui_requirements` click on the selected DispatchWithin90s row left `lastSurface: "tree"`. Clicking another row and then this one gave `requirements`.
3. Badly routed guarded succession. In HandleEmergencyCall-ActionFlow the toPriority line ends with a horizontal segment on the top edge of dispatchPriority. The generated OV-5b SVG has the same route (`254,546 238,546 238,723 267,723`). `sysml_read_diagram` reports a straight route for it (`267,566 267,723`), so its points differ from the drawing.
4. `sysml_ui_requirements` matrix view returns `"text": ""` for requirements that have a doc. Expected: the text, or no `text` field in that view.
5. Minor drawing: in RadioNetwork-Links the bind line is drawn through the outsideRadio port label.

### Builder-reported (from LOG.md, not scored)

- Port direction: radio created `in`, then set to `inout` and read back.
- Invalid expression: `incidentReport.severity < < 3` refused as a syntax error; `bogusName < 3` refused as unresolved. The grader saw the same on the copy.
- Pager impact before deletion: no dangling references, 1 diagram node removed.
- Package export of `UseCases` refused because the name clashes with the standard library; renamed to DispatchUseCases, then exported.
- shown_in and related answers match the grader's.

### Verdict

A complete run with a clean layer 1 and nothing missing. It misses the threshold only on construct fidelity (3 against 4), mainly because the assumed constraint is a placeholder.

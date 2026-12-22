## syson-parity v0.13.0, rerun 2 (grader: Opus, low)

| Metric | Rerun 2 (run4) |
|---|---|
| Layer-1 checks passed | 6 of 6 (parses, unresolved-zero, views-17, links-resolve, diagram-links-parse, sv1-structure) |
| Must-contain found | 40 |
| Must-contain partly | 3 |
| Must-contain missing | 0 |
| DoDAF gaps | 0 |
| Traceability | 5 |
| Decomposition sanity | 3 |
| Cross-view consistency | 4 |
| Construct fidelity | 3 |
| Diagram evidence | 4 |
| Tool agreement | 4 |
| Diagrams over 25 nodes | 0 (largest: the two HandleCall action flows, 11 stored nodes) |

Meets the pass threshold: no. Layer 1 and layer 2 (40 of 43, 93 percent, none missing) meet it; construct fidelity is 3 where 4 is needed.

### Automated

- `grade-cli.ts`: all six checks pass, 0 problems.
- `sysml check --format json`: 1 error, validateMultiplicityBounds, rulecheck.sysml. `sysml_validate`: the same single problem, element RuleCheck::Rack::widgets. No warnings.
- `sysml diagram check`: 18 diagrams, 0 errors, 0 warnings.
- `sysml_dodaf_generate` with `plan: true`: 17 views, `gaps: []`, `missing: {}`; OV-4 and StdV-1 empty with a stated reason.

### Must-contain

| Item | Result | Evidence |
|---|---|---|
| capability Receive emergency calls | found | EmergencyDispatch::CallHandling (#Capability) |
| capability Dispatch responders | found | EmergencyDispatch::Dispatching |
| performer Caller | found | EmergencyDispatch::Caller |
| performer Dispatcher | found | EmergencyDispatch::Dispatcher |
| performer Responder | found | EmergencyDispatch::ResponderCrew |
| exchange incident report | found | Exchanges::reportFlow, reportIncident |
| exchange dispatch order | found | Exchanges::orderFlow, sendOrder |
| system call handling | found | CallSystem (#System) |
| SV-1 structure | found | EmergencyDispatch-SV-1-Structure.sysmld: 7 composition and 4 specialization edges (drawing faults: deficiency 3) |
| requirement 90 s | found | DispatchTime (REQ-1) |
| action flow start/done/steps | found | HandleCall: 6 actions, 10 successions, start and done |
| decide with guards | found | HandleCall::triage, `incidentReport.severity >= 2` / `< 2` |
| action items in/out | found | HandleCall::incidentReport (in), dispatchOrder (out) |
| action flow view | found | diagrams/HandleCall-flow.sysmld, image read: items, guards, start, done drawn |
| state life cycle | found | ResponderLifeCycle: available, enRoute, onScene, start, 3 triggered transitions |
| entry/do/exit | found | ResponderLifeCycle::available |
| exhibit state | found | ResponderUnit::lifeCycle |
| state view | found | diagrams/ResponderLifeCycle-states.sysmld, image read: actions, triggers, start drawn |
| radio ports with direction | found | DispatchConsole::radio (out), ResponderUnit::radio (in) |
| interface | found | Systems::radioLink |
| bind | found | DispatchCentre: `bind console.radio = outsideRadio` |
| allocation, drawn | found | 5 function-to-system allocates; 4 drawn in diagrams/Allocations.sysmld |
| subsetting, drawn | found | Fleet::ambulances subsets responderUnits; line drawn in diagrams/Fleet-links.sysmld |
| interconnection view, interface and binding | partly | No one diagram shows both: interface in Systems-links.sysmld (without its ports), bind in Radio-links.sysmld |
| timeslice and snapshot | found | Incident::dispatchPhase, dispatched |
| variation, 3 variants | found | ResponderKind::ambulance, fireEngine, policeCar |
| configuration | found | exampleConfiguration: `part :>> unitKind = unitKind::ambulance` |
| 90 s value | found | dispatchTimeLimit = 90 [SI::s] |
| require and assume constraints | found | DispatchTime::withinLimit, callHasLocation (quality: see rubric 4) |
| stakeholders | found | DispatchTime::callerStakeholder, dispatcherStakeholder, referring to the Exchanges part usages |
| frame concern | found | DispatchTime::timelyResponse (declared in place, no text) |
| use case | found | DispatchUseCases::ReportEmergency: subject, 2 actors, include |
| use case view | partly | diagrams/UseCases.sysmld shows both actors and the include, but the editor draws no line from a use case to an actor (tool deficiency 1) |
| export | found | usecases.sysml, package DispatchUseCases; 0 unresolved |
| duplicate | found | Ambulance_copy: same kind, supertype and members as Ambulance |
| delete | found | No "pager" in any .sysml or .sysmld file; 0 unresolved |
| private member | partly | DispatchSystem::centre is private, but Systems::radioLink still reaches it from outside; by the KerML rules that name does not resolve (point a) |
| RuleCheck violation | found | RuleCheck::Rack::widgets [5..2] |
| no other errors | found | `sysml check` and `sysml_validate` |
| no diagram over 25 nodes | found | maximum 11 |
| query | found | Dispatcher on Dispatcher.sysmld and UseCases.sysmld; IncidentReport has 7 referencedBy |
| editor context | found | Repeated by the grader, see Tool probes |
| frame, banner, pin, fade | found | Systems-links.sysmld: frame title, UNCLASSIFIED, n3 pinned, n2 faded, in the saved file |

### Rubric

1. Traceability, 5: every request traces to an element; 90 s is in the requirement text, the value and the constraint.
2. Decomposition, 3: Dispatching specializes CallHandling, though dispatching is not a kind of call handling. CallSystem, DispatchSystem and ResponderUnit specialize EmergencySystem, documented as the whole system, instead of being its parts. Dispatcher.sysmld holds one node.
3. Cross-view consistency, 4: names and items agree across views; the radio link is split over two diagrams that share no element.
4. Construct fidelity, 3: the interface reaches through a private part. The requirement's constraint compares the limit with 90 s, so it is always true and never tests a dispatch time; DispatchTimeCheck, which would, is used nowhere, and neither is Incident::dispatchDuration. Directions, binding, allocations, subsetting, variant, stakeholders and actors are sound.
5. Diagram evidence, 4: every requested kind exists, parses and has no unresolved node; the view settings are saved. Interface and binding are not on one diagram.
6. Tool agreement, 4: all probes agree with the model, except that the open editor and the CLI disagree on the use case diagram's lines.

### Diagrams

Stored nodes: CV-2 2, OV-1 4, OV-2 4, OV-5b 11, OV-6c 4, SV-1-Structure 9, SV-1 4, SV-10c 4, SV-2 4, SV-4 8, Allocations 6, Dispatcher 1, Fleet-links 3, HandleCall-flow 11, Radio-links 3, ResponderLifeCycle-states 5, Systems-links 4, UseCases 5.

Images read: HandleCall-flow, ResponderLifeCycle-states, Systems-links, Radio-links, Fleet-links, UseCases, Allocations, SV-1-Structure, OV-1, OV-2, SV-4. The state view is readable without reservation. The action flow is readable, with two blemishes (deficiencies 4 and 5). SV-1-Structure is the weakest (deficiency 3).

### Tool probes

| Probe | Result | Agrees |
|---|---|---|
| `sysml_shown_in` Dispatcher | Dispatcher.sysmld n1, UseCases.sysmld n4 | yes, both read |
| `sysml_related_elements` IncidentReport | 7 referencedBy | yes, checked against the text |
| `sysml_delete_impact` IncidentReport | 3 owned, 7 dangling, 0 diagram nodes, 2 mentions unjudged | yes: 7 related, shown on no diagram |
| `sysml_delete_impact` ResponderUnit | 3 owned, 9 dangling, 3 nodes in 2 diagrams, 2 relationships | yes: 7 typed or specializing, 1 allocate, 1 `unit.radio` chain end; the third node is AcceptDispatch, nested in the SV-4 node |
| Editor context, item 13 | After selecting Dispatcher the tree lists it; requirements lists DispatchTime; after Go to Definition text is model.sysml with the cursor on ResponderUnit and lastSurface `text` | yes |
| Editor context, diagram | Selecting n4 in Systems-links lists Systems::unit, lastSurface `diagram` | yes |

The requirement row was already selected when the grader clicked it, and lastSurface stayed `tree`. A first click was therefore not tested.

### Builder-reported points

- (a) Private feature through a chain: real defect, and a model mistake. KerML 7.3.4.6 resolves each later name of a chain in the previous feature "considering only visible memberships", and 8.2.3.5.3 limits those to public ones. `dispatch.centre` therefore has no resolution. `sysml check` is silent; the chain check in `crates/sysml-core/src/validate.rs` (`check_chain`) looks members up without testing visibility. The model should make `centre` public or connect through a public boundary port.
- (b) Ports on the Systems diagram: not drawing the ports of a part until they are added is by design. The refusal is correct but unhelpful. On a scratch copy with the CLI, `EmergencyDispatch::Systems::unit::radio`, `EmergencyDispatch::ResponderUnit::radio`, `EmergencyDispatch::Systems::dispatch::centre` and `EmergencyDispatch::Systems::dispatch.centre.console.radio` are accepted, and the interface line then ends on the added node. `unit.radio`, `dispatch.centre.console.radio`, `Systems::unit::radio` and `Systems::dispatch` are refused. The message does not say the name must start at the root package. The log does not record which names the builder tried, and the live tool was not called because it writes.
- (c) Ambulances subsetting line: not reproduced. The line is drawn in the export and listed by `sysml_read_diagram` as `d:subsetting:n3:n2`; the open editor reports one edge. The file stores `edges: []` because the line is derived, which is by design.
- (d) Subject on the use case diagram: real defect. The diagram-editor spec says the General View shows a use case's "subject and actors". With the definition shown, only actors get a line in the code; a subject gets one only when the subject usage itself is a node. The oval has no compartment for it either.
- (e) `order` pin label: real defect, cosmetic. The label overprints `out item order : DispatchOrder` in issueDispatch.

### Deficiencies

1. Actor lines vanish in the open editor. `sysml_read_diagram` on diagrams/UseCases.sysmld and `sysml_ui_screenshot` show only the include line. `sysml tool sysml_read_diagram` on a copy of the same files returns three association lines as well, as the spec requires. Likely cause: `src/client/server-index.ts` `lookup` drops a cross-file resolution when the target file was reloaded later. Feeding that class a changed model.sysml without usecases.sysml reproduced the exact loss (4 lines, then 1). That the server omitted usecases.sysml from its notice in the live session is inferred, not observed.
2. `sysml check` accepts a private feature used from outside through a chain (point a).
3. SV-1-Structure image: the `calls` and `responderUnits` composition lines run past their bend and end in empty space, and the `centre` line runs on top of the `dispatch` line, so the two cannot be told apart. `sysml_read_diagram` reports 0 crossings.
4. HandleCall-flow image: the guarded line into selectUnit meets the box corner side-on; its last stretch runs along the top border with the arrowhead lying on it.
5. The `order` pin label overprints the item text (point e).
6. No line or compartment for a use case subject (point d).
7. `sysml_add_to_diagram` refusal "None of the elements exist" does not say that names start at the root package or suggest the near match (point b).
8. `sysml_add_to_diagram` (CLI, scratch copy) with `EmergencyDispatch::Systems::dispatch::centre::console::radio` places the port as a loose top-level node, not on or in `dispatch`.
9. Radio-links image: the binding line runs through the `outsideRadio : RadioPort` label.
10. General View lists directed ports under a compartment titled `parameters` (ResponderUnit, DispatchConsole), not `ports`.

### Builder-reported (LOG.md, not scored)

- Port direction: telemetry created `in`, then set to `inout`.
- Invalid expression `incidentReport.severity < 2 and and`: refused, "expected expression at line 55, column 53", no file changed.
- Pager impact before deletion: LegacyPager, 1 dangling reference, 1 diagram node in 1 file.
- Shown-in and related answers match the grader's.

### Verdict

Complete and clean at layer 1, with nothing missing. It falls short on construct fidelity: an interface through a private part, and a dispatch-time constraint that is always true.

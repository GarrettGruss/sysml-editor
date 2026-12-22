## syson-parity v0.13.0, final run 2 (grader: Opus, low)

| Metric | Final run 2 |
|---|---|
| Layer-1 checks passed | 6 of 6 (parses, unresolved-zero, views-17, links-resolve, diagram-links-parse, sv1-structure) |
| Must-contain found | 43 |
| Must-contain partly | 0 |
| Must-contain missing | 0 |
| DoDAF gaps | 0 |
| Traceability | 5 |
| Decomposition sanity | 4 |
| Cross-view consistency | 4 |
| Construct fidelity | 4 |
| Diagram evidence | 4 |
| Tool agreement | 5 |
| Diagrams over 25 nodes | 0 of 20 (largest: EmergencyDispatch-SV-1-Structure.sysmld, 16) |

Meets the pass threshold: yes.

Layer 1 details: `sysml check --format json` and `sysml_validate` report one error, validateMultiplicityBounds on RuleCheck.sysml line 6 (`RuleCheck::Axle::wheels` [5..2]), and nothing else. `sysml diagram check --strict`: 20 diagrams, 0 errors, 0 warnings. `sysml_dodaf_generate plan:true`: `gaps: []`, `missing: {}`; StdV-1 deliberately empty with a reason. Node counts: CV-2 3, OV-1 4, OV-2 4, OV-5b-HandleCall 10, OV-5b-RespondToOrder 2, OV-6c 4, SV-1-Structure 16, SV-1 4, SV-10c 4, SV-2 4, SV-4 9, Allocations 9, Dispatcher 2, HandleCall 10, Incident 3, RadioNetwork 7, ResponderFleet 7, ResponderLifeCycle 5, ResponseConfiguration 6, UseCases 6.

### Must-contain

Names are under `EmergencyDispatch::` unless given in full.

| Item | Result | Evidence |
|---|---|---|
| capability Receive emergency calls | found | CallHandling (#Capability) |
| capability Dispatch responders | found | Dispatching (#Capability) |
| performer Caller | found | Caller |
| performer Dispatcher | found | Dispatcher |
| performer Responder | found | ResponderUnit |
| exchange incident report | found | OperationalExchanges::callReport, caller to dispatcher |
| exchange dispatch order | found | OperationalExchanges::orderFlow, dispatcher to responder |
| system call handling system | found | CallSystem (#System) |
| SV-1 structure | found | EmergencyDispatch-SV-1-Structure.sysmld: 16 composition edges, Ambulance specialises ResponderUnit |
| requirement 90 s | found | DispatchTime (REQ-DISP-1) |
| action flow start, done, steps | found | HandleCall: start, done, 5 actions, 9 successions |
| decide with guards | found | HandleCall::locationCheck, `locationKnown == true` / `not locationKnown` |
| action items | found | HandleCall::incidentReport (in), dispatchOrder (out) |
| view action flow | found | diagrams/HandleCall.sysmld; image shows start, done, items, both guards |
| state life cycle | found | ResponderLifeCycle: start to available, 3 transitions with accept triggers |
| entry, do, exit | found | ResponderLifeCycle::enRoute |
| exhibit state | found | ResponderUnit::lifecycle |
| view state transition | found | diagrams/ResponderLifeCycle.sysmld; image shows triggers and entry/do/exit |
| radio ports with direction | found | DispatchConsole::radio, ResponderUnit::radio (inout) |
| interface | found | RadioNetwork::radioLink |
| binding | found | DispatchCentre `bind console.radio = outsideRadio` |
| allocation | found | 6 functions to systems; 6 allocation edges in diagrams/Allocations.sysmld |
| subsetting | found | ResponderFleet::ambulances subsets responderUnits; edge in diagrams/ResponderFleet.sysmld |
| view interconnection | found | diagrams/RadioNetwork.sysmld, interface e1 and bind e2 |
| timeslice and snapshot | found | Incident::dispatchPhase, dispatchMoment |
| variation, 3 variants | found | ResponseConfiguration::responder |
| configuration | found | responseExample, `:>> responder = responder::ambulanceKind` |
| 90 s as a value | found | DispatchTiming::dispatchLimitSeconds, expression 90 |
| require and assume | found | DispatchTime::dispatchWithinLimit, callHasLocation |
| stakeholders | found | callerStakeholder ::> operationalExchanges.caller, dispatcherStakeholder ::> psap.dispatcher |
| frame concern | found | DispatchTime::responseTime |
| use case | found | DispatchUseCases::ReportEmergency: subject, 2 actors, include locate |
| view use cases | found | diagrams/UseCases.sysmld |
| export | found | DispatchUseCases.sysml; none left in model.sysml |
| duplicate | found | Ambulance_copy: same kind, supertype and member (medicalKit) as Ambulance |
| delete | found | no "pager" in any .sysml or .sysmld file |
| visibility | found | CallSystem::callLog private |
| RuleCheck violation | found | RuleCheck::Axle::wheels, validateMultiplicityBounds |
| no other errors | found | check and validate |
| no diagram over 25 nodes | found | largest 16 |
| query | found | Dispatcher on 2 diagrams; IncidentReport has 9 referencedBy |
| editor context | found | see Tool probes |
| frame, banner, pin, fade | found | diagrams/RadioNetwork.sysmld: frame title, UNCLASSIFIED, n2 pinned, n3 faded, saved |

### Rubric

1. Traceability, 5: every request traces to an element; 90 s is in the requirement text and the value, and the constraints refer to that value.
2. Decomposition, 4: small and sound. RespondToOrder has one step, and ResponderUnit is both performer and system.
3. Cross-view consistency, 4: names and items agree across the views. The dispatcher exists as two unrelated usages (`psap.dispatcher`, `operationalExchanges.dispatcher`), and the stakeholders draw on both contexts.
4. Construct fidelity, 4: all constructs are used for their purpose. The requirement's own `dispatchTimeSeconds` and `callerLocationKnown` are bound to nothing, so its constraints do not test the system's values. The limit has no unit.
5. Diagram evidence, 4: every requested diagram exists, resolves and is readable. The variants float with no line to their variation (#865), and the bind line runs through a port label (#873).
6. Tool agreement, 5: every probe named in the rubric agrees with the model.

### Readability

- HandleCall: readable, no line crossings. The start node is at mid-height on the right instead of the top, and the line out of the merge overlaps the line into it, so that part of the order is hard to follow.
- ResponderLifeCycle: clear. The transitions are listed in a compartment and also drawn.
- RadioNetwork: readable except for the bind line through the `outsideRadio` label.
- SV-1-Structure: usable but busy, with many line jumps between the left and middle columns.

### Tool probes

| Probe | Result | Agrees |
|---|---|---|
| `sysml_shown_in` Dispatcher | SV-1-Structure n11, Dispatcher.sysmld n1 | yes |
| `sysml_related_elements` IncidentReport | 9 referencedBy | yes |
| `sysml_delete_impact` IncidentReport | 9 dangling, no diagram nodes | yes |
| `sysml_delete_impact` ResponderUnit | 11 dangling: the 10 related elements plus `unit.radio` in the interface; 6 nodes in 5 diagrams, which include nested nodes and the owned port | yes |
| editor context, tree | Dispatcher, lastSurface tree | yes |
| editor context, requirements (matrix view) | DispatchTime, lastSurface requirements | yes |
| editor context, text | model.sysml, ResponderUnit, lastSurface text | yes |
| editor context, diagram | n4 selected, lastSurface diagram | yes |
| `sysml_validate` | rule and element present | yes |

### Verdicts on the builder's reports

- (a) Not a defect as reported. Call, on a scratch copy without the two imports and stakeholders: `sysml_requirement_part {op: add, requirement: EmergencyDispatch::DispatchTime, part: stakeholder, name: s_caller, partUsage: EmergencyDispatch::OperationalExchanges::caller}`. It writes `stakeholder s_caller ::> caller;` and also `private import EmergencyDispatch::OperationalExchanges::caller;` at the top of the package, so the name resolves and check is right to report nothing. With `::> noSuchThing` check does warn (unresolved-name). Both imports are still in model.sysml, unused after the builder's rewrite. The builder's dotted form is the better model, because it names the caller in a context.
- (b) By design, with an unclear refusal. `variation part def` with variants is legal SysML v2 (official training 36, VehicleVariabilityModel). The tool supports it when a feature is typed by it: with `part def Config { part unit : UnitKind; } part cfg : Config;`, point `unit` and variant `amb` writes `part :>> unit = unit::amb;`. It refuses a usage typed directly by the variation definition, since there is no feature to redefine; the builder also passed a variant name as the point. The refusal should say so and suggest `part x : UnitKind = UnitKind::amb;`, which check accepts.
- (c) Real defect, low severity. `sysml tool` goes through the running editor's server when `.sysml/server.json` names a live one. That server learns of disk edits only from the editor's file watcher, while `sysml check` always reads the disk. Reproduced on a scratch copy with my own `sysml server --stdio`: after removing one allocate on disk the plan still gave no gaps, and after the watch event it gave 2.
- (d) By design and documented: a closed diagram has no layout engine, so positions are cleared and it is laid out when next opened or rendered. The result note says so. Judged from the code and the tool description; not run, because it writes.

### Editor deficiencies (observed by the grader)

- `sysml tool sysml_dodaf_generate --args '{"root":"EmergencyDispatch","plan":true}'` right after a disk edit, with a live server: answers from the old text. Expected: changed files are re-read first, or the result says it may be stale.
- `sysml_get_element` on HandleCall: the two guarded successions are listed with ends only, no guard. Expected: `expression`, as the tool description says. `sysml_read_diagram` does give the guards.
- `sysml_get_element` on ResponseConfiguration::responder and its variants: kind `part`, nothing marks a variation or variant. Expected: `variation part`, `variant part`, as the diagram draws them.
- `sysml_diagram_check` and `sysml_read_diagram` on EmergencyDispatch-SV-1-Structure.sysmld (closed, no stored positions): 0 warnings and `crossings.count: 0`, while the image has many crossings. This is documented for diagrams without routes, but reads as clean. Expected: "not measured".
- `sysml_read_diagram` on diagrams/UseCases.sysmld: one include gives two «include» lines, to the include usage (n5) and to LocateCaller (n6), when both are shown. Expected: one.
- HandleCall image: the line from merge `reentry` to `recordIncident` leaves on top of the line coming in from `answerCall`.

### Builder-reported (information only, from LOG.md)

- Port direction: `out`, then changed to `inout`.
- Invalid expressions: `locationKnown =====` refused as a syntax error; `noSuchFlag` refused as unresolved.
- Pager impact: 1 diagram node for the usage, 1 reference for the definition; both then deleted.
- Shown-in and related answers match the grader's.

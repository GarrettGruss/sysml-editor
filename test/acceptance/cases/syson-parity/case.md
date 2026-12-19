# Case: SysON parity

## Starting input

Design a DoDAF 2.02 architecture for an emergency dispatch system that takes 911 calls and sends responders to incidents. A responder must be dispatched within 90 seconds of the call being answered.

In the same model, also do the following. Write new content as SysML text and check it with `sysml check`. Do refactors (rename, delete with impact, move to a file, duplicate, redefine, visibility) through the `sysml` CLI or the editor tools. Do diagrams, selections and other live-editor steps through the editor tools.

1. Model call handling as an activity that runs from a start to a done through at least three steps, with one decision whose branches are guarded by conditions. The incident report comes into the activity and the dispatch order goes out of it. Draw it as an action flow.
2. Give the responder unit a life cycle with the states available, en route and on scene, a starting state, and transitions triggered by events. At least one state does something on entry, while it is active and on exit. The responder unit exhibits this life cycle. Draw it as a state transition view.
3. Connect the dispatch console's radio to the responder unit's radio through ports that state their direction, with an interface between the two ports. Create one of the ports with a direction and then change it. Bind the console's radio port to the dispatch centre's outside radio port. Allocate each system function to the system that performs it. Make the ambulances a subset of all responder units. Draw these links.
4. Make ambulance, fire engine and police car the alternative kinds of responder unit, and add one example configuration that picks one of them. Show an incident's dispatch phase as a time slice of the incident and the moment of dispatch as a snapshot.
5. Write the 90-second limit as a value, the dispatch-time check as a constraint and the guards from item 1 as expressions. Change one of them after it is created and read it back. Try one expression that is not valid and note what `sysml check` or the set-expression tool reports.
6. Give the dispatch-time requirement a constraint it requires and one it assumes (for example, that the call has a location), the caller and the dispatcher as stakeholders, and the concern it frames.
7. Add use cases: a caller reports an emergency, which includes locating the caller. The caller and the dispatcher are actors and the dispatch system is the subject. Draw them, then move the use cases into a file of their own with the move tool or the CLI.
8. Duplicate one responder unit together with its contents, and keep the name the editor gives the copy.
9. Add a legacy pager to the dispatcher's equipment and show it on a diagram. Then retire it: first find out what deleting it would affect, then delete it and leave nothing dangling.
10. Make one internal part of a system private.
11. In a package named RuleCheck, deliberately break one SysML rule, for example a multiplicity whose lower bound is above its upper bound. Keep it parseable with every name resolved. Leave the problem in place and note which rule `sysml check` names.
12. Find which diagrams show the dispatcher and which elements refer to the incident report.
13. Select the dispatcher in the Model tree, the dispatch-time requirement in the requirements editor and the responder unit in the SysML text, in that order, and read back what the editor reports as selected and where the last selection was made.
14. On the diagram from item 3, add a frame and the banner UNCLASSIFIED, pin one node and fade another, then save the diagram.

Keep a log in LOG.md: for each numbered item, the tool you used and the part of its result that shows it worked, or the refusal and its reason.

## Must contain

- capability: Receive emergency calls
- capability: Dispatch responders
- performer: Caller
- performer: Dispatcher
- performer: Responder
- exchange: incident report from caller to dispatcher
- exchange: dispatch order from dispatcher to responder
- system: call handling system
- view: SV-1 structure diagram with composition and specialisation edges
- requirement: dispatch a responder within 90 seconds after a call is answered
- action flow: call handling action with a start node, a done node and at least three steps joined by successions
- action flow: a decide node whose outgoing successions carry guard expressions
- action items: incident report as an `in` item and dispatch order as an `out` item of the call handling action
- view: action flow diagram of call handling showing start, done, the steps and the guards
- state: responder unit life cycle with available, en route and on scene, a start, and transitions with triggers
- state: an entry, a do and an exit action on at least one state
- state: an `exhibit state` in the responder unit (part or part def)
- view: state transition diagram of the life cycle
- port: radio ports on the dispatch console and the responder unit, each with an explicit direction
- interface: an `interface` usage between the two radio ports
- binding: a `bind` between the console's radio port and the dispatch centre's boundary radio port
- allocation: `allocate` from each system function to its system, at least one drawn as an allocation edge
- subsetting: an ambulances usage that subsets the responder units usage, drawn as a subsetting edge
- view: interconnection diagram showing the interface and the binding
- occurrence: a `timeslice` and a `snapshot` of the incident
- variability: a variation with variants ambulance, fire engine and police car
- variability: a configuration usage that chooses one variant (`:>> point = point::variant`)
- expression: the 90-second limit as an attribute value
- requirement: the dispatch-time requirement with a `require constraint` and an `assume constraint`, each with an expression
- requirement: caller and dispatcher as `stakeholder`s of the dispatch-time requirement
- requirement: a `frame concern` in the dispatch-time requirement
- use case: report emergency with caller and dispatcher actors, the dispatch system as subject, and an `include` of locate caller
- view: general diagram of the use cases with actors and the include
- export: the use cases in a top-level package of their own file, every reference and diagram node resolving
- duplicate: a `<name>_copy` element whose kind, type and members match its original
- delete: no legacy pager in any .sysml or .sysmld file and no dangling reference
- visibility: one `private` member
- validation: one deliberate rule violation in RuleCheck, reported by `sysml check --format json` with its rule id and element, and no other rule problem
- validation: the model passes `sysml check` with no errors except the deliberate RuleCheck violation
- diagram size: no diagram over 25 nodes
- query: the dispatcher shown on at least two diagrams and the incident report referred to by at least two elements
- editor context: tree, requirements and text selections and the last surface, as `sysml_get_editor_context` reports them
- view: one diagram with a frame, the banner UNCLASSIFIED, a pinned node and a faded node, saved to its file

## Runs

2

## Models

Builder: sonnet, high. Grader: opus, low.

## Grading

For the grader only; never give this section or the must-contain list to the builder. `LOG.md` is the builder's self-report: read it for context and to list what it reports, but never score from it (D89). Score only from the model, the diagram files and tool results the grader obtains itself.

The grader may call the read-only `sysml_*` tools, `sysml_dodaf_generate` with `plan: true`, and these selection-only UI calls: `sysml_ui_tree` (`list`, `select`, and `command` with `sysml.goToDefinition`), `sysml_ui_requirements` (`open`, and `click` on a requirement row), `sysml_ui_diagram` (`select`, `flush`) and `sysml_ui_state`. It must not call any tool that changes the model or a diagram file.

### Layer 1: deterministic

The current grader steps are in `docs/acceptance.md` (Scoring layers) and `test/acceptance/grade-cli.ts`: `SYSML_LIBRARY=dist/sysml.library npx tsx test/acceptance/grade-cli.ts <workspace>` (parses, unresolved-zero, views-17, links-resolve, sv1-structure), `sysml_validate` and the gap count from `sysml_dodaf_generate` with `plan: true`. `sysml check --format json` (and `sysml_validate`) is expected to report the deliberate RuleCheck problem from item 11 and nothing else at error severity; list any diagram-size warnings and any diagram over 25 nodes.

### Layer 2: coverage

Record each must-contain item as found, partly found or missing, with the element path or diagram file as evidence. The first ten items are checked as the skill describes. The others:

| Items | How to check | Found when |
|---|---|---|
| action flow, action items | `sysml_get_element` on the call handling action (or action def) | Owned members include the start (`first start;`), the done, at least three actions, successions, a `decide` node whose successions have an `expression` (guard), an `in` item typed by the incident report and an `out` item typed by the dispatch order |
| state | `sysml_get_element` on the life cycle state (def) and on the responder unit | States available, en route and on scene (any spelling), a start (`entry; then <state>;`), transitions with a trigger, one state with entry, do and exit actions; the responder unit owns an `exhibit state` typed by the life cycle or owning those states |
| port, interface, binding | `sysml_get_element` on the console, the responder unit and the dispatch centre | Both radio ports have a `direction`; an `interface` relationship joins the two ports; a `bind` joins the console's radio port and a port of the dispatch centre |
| allocation, subsetting | `sysml_get_element`, `sysml_get_element_tree` | `allocate` statements from each function to a system; an ambulances usage `subsets` a responder units usage of the same kind |
| occurrence | `sysml_get_element` on the incident | Members of kind `timeslice` and `snapshot` |
| variability | `sysml_get_element` on the variation and the configuration usage | A `variation` with three `variant` members for ambulance, fire engine and police car; a usage that redefines the variation point with one of them |
| expression | `sysml_get_element` | The limit attribute has `expression` 90 (with or without a unit); the require constraint's `expression` refers to it or to the same number |
| requirement parts | `sysml_get_element` on the dispatch-time requirement, `sysml_read_requirements_document` | A `require constraint` and an `assume constraint` with expressions; two `stakeholder` members referring to the caller and dispatcher part usages; a `frame concern` |
| use case, export | `sysml_list_files`, `sysml_get_element` | A file other than `model.sysml` whose top-level package holds the use case (def) with actors, subject and an `include`; no use case left under `Model`; no unresolved name (layer 1) |
| views | `sysml_list_diagrams`, `sysml_read_diagram` | One parsing diagram of each kind asked for: actionFlow rooted at call handling, stateTransition rooted at the life cycle or the exhibit state, interconnection with the interface and bind edges, general with an allocation edge and a subsetting edge, general with the use cases, actors and include. None has `unresolved` entries. For the action flow and state views, read one image (`includeImage: true`) and confirm the items compartment, the guards, and the entry/do/exit actions and transitions are drawn |
| duplicate | `sysml_get_element_tree`, `sysml_get_element` | An element named `<original>_copy` in the same owner, with the same kind and type and the same member names as its original |
| delete | `sysml_get_element_tree`, a text search of the workspace | No element or diagram node named like a pager; layer 1 unresolved-zero passes |
| visibility | `sysml_get_element` | One member has `visibility: private`, and nothing that refers to it is unresolved |
| validation | `sysml_validate` | One or more problems whose `element` lies under RuleCheck and whose `rule` is one of the nine specification rules (for example validateMultiplicityBounds); no `rule` problem outside RuleCheck; no syntax error or unresolved name |
| query | `sysml_shown_in` on the dispatcher, `sysml_related_elements` on the incident report | At least two diagrams and at least two `referencedBy` entries. Check each diagram listed does show the dispatcher (`sysml_read_diagram`) and each `referencedBy` entry does refer to the incident report (`sysml_get_element`); a disagreement is a tool deficiency |
| editor context | The grader repeats item 13 with the UI calls above, then calls `sysml_get_editor_context` | `tree` lists the dispatcher, `requirements` the dispatch-time requirement, `text` names a file and the responder unit at the cursor, and `lastSurface` is `text`. Then select one node with `sysml_ui_diagram` and confirm `selected` lists it and `lastSurface` is `diagram` |
| view (frame) | Read the `.sysmld` file of the item 3 diagram | Top-level `frame` with a title, `banner` "UNCLASSIFIED", one node with `pinned: true` and one with `faded: true`, in the saved file |

Also call `sysml_delete_impact` (read-only) on the incident report definition and on the responder unit definition, and check its direct and indirect effects against `sysml_related_elements` and `sysml_shown_in` for the same element. Report disagreements as tool deficiencies.

Builder-reported only (from `LOG.md` and the builder summary, information, not scored): the port direction change, the invalid expression and the editor's answer, the deletion impact report taken before the pager was deleted, and the shown-in and related answers the builder gave.

### Layer 3: rubric

Each 0 to 5 with a one-line reason. 5: nothing missing; 4: one minor gap; 3: two or three gaps or one major gap; 2: several gaps; 1: mostly missing; 0: absent.

1. Traceability to the input: every numbered request and the DoDAF prompt trace to model elements; the 90 seconds appear in the requirement, the value and the constraint.
2. Decomposition sanity: as in the skill.
3. Cross-view consistency: as in the skill, and the new diagrams use the same elements, names and items as the model and the DoDAF views.
4. Construct fidelity: the new constructs are valid SysML used for their purpose. The interface joins ports whose directions fit; the binding delegates the console's port to the centre's boundary port; allocations go from function to system; the subsetting joins usages of the same kind; the chosen variant belongs to the variation point; the constraints compare real features or values; the stakeholders are performer part usages; the actors are typed by performers.
5. Diagram evidence: each diagram the input asks for exists, parses, has no unresolved nodes and shows its constructs (layer 2 views row), and the frame, banner, pin and fade are saved.
6. Tool agreement: the grader's own probes agree with the model: `sysml_shown_in`, `sysml_related_elements`, `sysml_delete_impact`, the repeated editor context and the rule id and element from `sysml_validate`.

### Pass threshold

A guide for the maintainer's review. It decides nothing on its own (D91, D92). A run meets it when:

- Layer 1: parses, unresolved-zero, views-17, links-resolve and sv1-structure pass, and `sysml_validate` reports errors only in RuleCheck.
- Layer 2: no must-contain item is missing and at least 90 percent are found.
- Layer 3: every dimension scores at least 3, and dimensions 4, 5 and 6 at least 4.

The case meets it when the median run does. The lead reports, for each run, whether it meets the threshold.

### Report

The grader writes `grade.md` in the run folder with the sections of the one-liner run 37 grade (`acceptance-results/one-liner/run37/grade.md` on branch `acceptance/one-liner-2026-11-30`): Automated, Must-contain, Rubric, Diagrams, Deficiencies and Verdict, plus Tool probes (each probe, its result and whether it agrees with the model) and Builder-reported (the information-only items above).

## Not covered

These features are not in this case. Each is UI only, or leaves nothing in the workspace that the grader can check without a write tool.

- Canvas tools (#380): palette search, drop-target feedback, snap toggle, helper lines, row, column and grid arrange, same size. Webview gestures that change only layout; no model or file evidence. Covered by webview unit tests.
- Lasso select (#404). A gesture whose only result is a passing selection; covered by the lasso unit tests and the integration test of the gesture. The editor context row checks a plain diagram selection instead.
- Find in diagram (#68), display paths on demand and selection modes (#64). Webview only; no tool.
- Label shorthand (#389). Inline label editing in the webview; the model edits it makes (name, type, subsetting) are covered through the tools.
- Key bindings and menu paths: Ctrl+D duplicate, Alt+Delete impact, the tree's Duplicate command, the node Duplicate action. Same planners as `sysml_duplicate_element` and `sysml_delete_impact`, which are covered.
- Model browser picker and nested redefinition in the Properties view (#389). Properties panel only.
- Expression editing UI (#387): the tree label, the Properties Expression field with Ctrl+Enter, Edit Expression and the expression-internals filter. The model side is covered by the expression items.
- Model tree presentation: selection following into diagrams, filter toggles, drag-and-drop move, the Libraries category (#388), sort, qualified names and the relations branch (#70), inheritance and structure branches (#60). Settings and presentation with no model effect; there is no move tool.
- Read-only library folders (#388). The evidence is a refusal, which leaves the workspace unchanged, and the grader may not call write tools. Covered by unit tests.
- New from template and the package import wizard (#65). Multi-step prompts with no tool; package export is covered.
- Requirements table row actions (#386): remove from table, add sub-requirement, hierarchy toggle. Requirements editor only; removal is table state that is never saved to the model.
- Configurations table (#393). A requirements editor view; the variant choice it writes is covered by the variability items.
- Compartments for require, assume, stakeholder and frames in the requirements editor and diagram (#385). Drawing only; the model parts are covered.
- Problems panel rule ids (#390). The same data comes from `sysml_validate`, which is covered.
- The Shown In list's open and delete actions and the `under:` search scope (#391). Tree UI; `sysml_shown_in` is covered.
- Markdown preview diagrams (#402). Drawn by VS Code's Markdown preview, which no tool reads. Covered by integration tests.
- Scale budgets (#392). Performance, measured by the scale tests, not an agent capability.

## Harness changes

None required. The case runs with the current `sysml-acceptance` skill, `launch-host.ts` and `grade-cli.ts`:

- The input keeps the DoDAF prompt, so the skill's builder brief (tag for DoDAF, plan, generate) and the five `grade-cli.ts` checks apply unchanged.
- The seed `model.sysml` with `package Model;` is enough; the builder creates everything else.
- The deliberate RuleCheck problem is a specification rule, not a syntax error or an unresolved name, so `grade-cli.ts` stays green.
- Item 13 and the grader's editor context check need `sysml.agent.uiControl`, which `PROFILE_SETTINGS` in `launch-host.ts` already turns on.

Recommended, not required:

1. `.claude/skills/sysml-acceptance/SKILL.md`, section 3: after "It receives the workspace path, the must-contain list and the rubric, and:" add "When the case has a `## Grading` section, give the grader that whole section as the rubric; its checks, rubric dimensions and threshold replace the defaults in steps 2 and 3." Until then the lead does this by hand.
2. Same file, section 2 step 3 (builder brief): add "If the input asks for selections in the editor, read the `sysml-ui-testing` guide with `sysml_guide`." Builders can find it without this.
3. `docs/acceptance.md`, Cases: list `syson-parity` beside the seeds.
4. Later, optional: a `grade.ts` check that counts the `.sysmld` kinds (actionFlow, stateTransition, interconnection, general) and the `frame`, `banner`, `pinned` and `faded` keys, to move part of layer 2 into layer 1.

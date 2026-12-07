# Design

## Context

Planners in `src/edit/` return a `PlanResult` that `src/model-service/service.ts` applies, saves at once and records for undo. Diagrams are `.sysmld` files; the webview lays out and draws; the host receives `ModelIntent` messages over postMessage. Inherited features come from `src/model/inherited.ts`. Decision numbers continue after D106.

## Goals / Non-Goals

**Goals:**
- Close the SysON gaps that fit a single-user VS Code extension.
- Reuse existing planners and one protocol path per feature; every capability also exists as an agent tool.

**Non-Goals:**
- Server, multi-user or sharing features.
- A second renderer in the host, or saving layout on a model edit.

## Decisions

### D107: Where UI lives
Anything about how a diagram looks (palette search, snap, helper lines, arrange, hide/fade/pin, find, paths, frame, banner, style) is webview state sent to the host only as a layout change, kept in memory until the user saves. Anything that changes SysML text is a `ModelIntent` handled by a planner. Element fields go in the Properties view (visibility, expressions); structure and navigation go in the tree. Each feature gets its UI in exactly one of these three places, plus an agent tool.

### D108: Duplicate is a copy planner (#379)
`planDuplicate(index, ids, { owner, withContents, withReferences })` in `src/edit/duplicate.ts` copies the declaration text, picks a unique name (`name_copy`, `name_copy2`), copies owned members, and keeps the copy's own outgoing references (its type, redefinitions and targets). Connections to elements outside the copy are not duplicated (settled). Name clashes or a forbidden owner refuse the whole plan. A diagram node duplicate (palette and Ctrl+D) runs the planner and adds a node for the new element near the original; a multi-selection is one merged plan and one undo step. Tool: `sysml_duplicate_element`.

### D109: Shorthand labels and deletion impact (#389)
`parseShorthand` in `src/edit/shorthand.ts` parses `name <short> :> sub : Type [0..*]` and `:>> redefined` into the existing set-type, multiplicity, subsetting and redefinition planners; it reports the offending token and applies nothing on error. `planDeleteImpact` returns direct (owned members, references that would dangle) and indirect (diagram nodes, relationships, requirements satisfied) effects; Alt+Delete on a node or edge and the tree Delete open it before confirming. Visibility is a `public|private|protected` prefix set through the Properties view. A model browser is a quick-pick tree over the index used wherever a reference is picked. Nested redefinition `engine.power` inserts `:>> engine.power` in the usage, resolving each segment through `inheritedMembers`; inherited features are still never changed from the usage, only redefined.

### D110: Expressions are text spans (#387)
Expression text is the source slice of the expression node: attribute value, `constraint` body, succession guard, transition `if`. The tree and Properties show it as a one-line label; a tree filter hides expression internals (the default). `planSetExpression` replaces only that slice. The editor applies with Ctrl+Enter or Update; text is validated by re-parsing the edited file (`validatePlan`), and a parse or resolution error blocks the save and is shown. Tools: `sysml_set_expression`, and `sysml_get_element` returns the text.

### D111: Canvas tools are webview-only (#380, #381, #68, #64)
Snap toggle, helper lines, row/column/grid arrange, same size, palette search and drop feedback are webview code. Drop feedback uses the same nesting rules as `Nest by dropping`. Hide, fade and pin are per-node flags in the diagram view-model; pinned nodes are skipped by auto layout. The filter menu selects by kind or state and applies collapse, expand, show, hide, fade or pin. "Expose" stores `expose: <package>` and `recursive` on the diagram, so the view is the package's members (all nested ones when recursive); it is stored in the `.sysmld` file and does not edit the model. Find in diagram is a webview search box over node labels with next/previous and a centred highlight. Display paths on demand adds the edges between selected nodes; selection modes are by kind and by owner. None of these save the diagram or edit text.

### D112: Frame, banner and style (#63)
The diagram file stores an optional `frame` (title, kind) and `banner` (text) and per-node `style` (fill, line, font). They are drawn by the webview only, and written only when the user saves the diagram. A model edit never writes the file.

### D113: New diagram element kinds map to SysML v2 text (#382, #383, #384, #393)
- Action flow: `first start;` and `done` nodes become the `start`/`done` actions; an items compartment lists `in item`/`out item` usages and adds one with an item picker. Succession guards remain `if` on `then`.
- States: a state start is the entry transition `entry; then s;` and done is `then done;` (`start` and `done` are library actions, not keywords); entry, do, exit are `entry action a;`, `do action a;`, `exit action a;` members of the state; a transition compartment lists `transition t first a accept e if g then b;` and creates them; exhibit state is `exhibit state s;` in a part.
- Connectors: port direction is `in|out|inout port p`; an interface between ports is `interface a to b;`, a binding is `bind a = b;` (grammar `bindingConnectorAsUsage`, `BIND connectorEndMember EQ connectorEndMember`; `connect a = b` is invalid and is never written); `allocate a to b` and subsetting `:>` get their own edge styles; redefinition `:>>` edges are drawn distinct.
- Occurrences: `timeslice t;` and `snapshot s;` members of an occurrence, item or part usage or definition, drawn with a dashed border and a keyword label, listed in the tree.
All go through planners (saved at once); node positions and compartment visibility stay in memory.

### D114: Connectors are bounded (#384)
Only the pairs the SysML spec permits are offered, through the existing relationship-kind table: connection, interface usage and binding between ports or features; allocation between any two usages or definitions; subsetting between usages of compatible kind. Anything else is refused with the same message form as D96. Interface usage typing to an interface definition is optional, picked afterwards. No interface-definition authoring is added.

### D115: State authoring is bounded (#383)
In scope: start/done, entry/do/exit as named or inline `action`, transitions with trigger, guard, effect, and exhibit states. Out of scope: parallel regions beyond `parallel` keyword toggle, `send`/`accept` payload editing beyond text, and state-definition inheritance redefinition. Entry/do/exit edit via the Properties view and the node; each is one planner call.

### D116: Occurrences and variability are bounded (#393)
Timeslices and snapshots (grammar `portionUsage`, `portionKind`): create `timeslice t;`/`snapshot s;` members of an occurrence, item or part, optionally typed. Variability: `variation part def X { variant part a; variant part b; }` and `variation part x { variant ... }`; the editor creates a `variation`, adds `variant` members, and marks a usage a variant. The configurations table (requirements-editor surface) has one row per feature path of a chosen root and columns for each variation and its variants, shows configurable attributes, and edits only variant choice via `sysml_set_variant` style planners (a `:>>` redefinition choosing a variant). Constraint solving, the Individual and Time roles, `portion`, and full `occurrence` temporal ordering (`then` between timeslices) are out of scope; the table's layout stays in memory until saved.

### D117: Requirements parts (#385, #386)
`require constraint { ... }` and `assume constraint { ... }` are members of a requirement, shown in compartments and creatable from the requirements editor or diagram; a stakeholder is `stakeholder s : Part;` referencing an existing part usage (the picker lists only part usages); `frame concern c;` is created from a requirement and shown in a frames compartment. Each can be removed. Table row actions: "Remove from table" hides the row in table state (in memory until saved, never edits the model), "Add sub-requirement" creates a nested `requirement` in the row's requirement, and a hierarchy toggle nests rows by ownership. Delete from model keeps its confirmation.

### D118: Tree changes (#388, #60, #70, #65, #391)
Selection follows into every open diagram that shows the element (selection only; never saves layout). Filter toggles (memberships, standard libraries, user libraries, root namespaces, expression internals) are view settings. Drag a tree element onto another moves its declaration through the existing move planner; invalid targets refuse with a message. A Libraries category groups standard and user libraries, read-only: edit commands on them are refused with a message, and a folder import records the dependency in a workspace setting, not in the model. The definition tree lists specializations and usages; the usage tree lists the type chain and inherited features; "Related elements" lists referencing and referenced elements. Settings: sort alphabetical or source, qualified names, and a Relations branch. Package export moves or copies a package to its own file and rewrites imports so references resolve; new-from-template creates a file from a bundled template; an import wizard adds a package from another file via `import`. Search scoped to a selection adds `under:<element>` to `kind:`, `in:` and `doc:`; "Shown In" lists diagrams and tables that show the element and can open or delete a diagram file (confirmation; only the `.sysmld` is removed).

### D119: Validation and performance (#390, #392)
`src/diagnostics/spec-rules.ts` (`vscode`-free) implements a documented list of specification constraints (for example validateFeatureTypingType, validateRedefinitionDirectionConformance, validateMultiplicityBounds); each diagnostic carries the element and rule id. An incomplete redefinition (a redefinition with no resolved target) raises one error and suppresses dependent rules for that element until fixed. Rules are run per file on index revision. The library fixtures must yield no diagnostics; any rule that produces a false positive there is dropped or narrowed. For scale, a generated model of about 10 MB and 150,000 elements joins the unit scale tests with recorded parse, index and edit times; budgets: parse and index under 20 s once, an edit plan under 1 s, tree expansion and search incremental. A 1,000-element diagram uses viewport culling in the webview, and a workspace of 2,000 `.sysmld` files is listed lazily without parsing every file. Hot paths found are fixed, or filed as follow-up issues.

### D120: Markdown preview renders linked diagrams (#402)
A new `markdown-preview` capability. The extension contributes a markdown-it plugin (`markdown.markdownItPlugins`, `extendMarkdownIt`) that marks links ending in `.sysmld` with a data attribute and a placeholder, and a preview script (`markdown.previewScripts`) that asks the host for each marked link by postMessage. The host (`vscode` allowed only in the thin preview glue) resolves the file relative to the Markdown file, parses it, resolves it against the workspace model like the diagram editor, and sends the resolved diagram data; it never renders SVG. The script reuses the webview renderer in a read-only mode (no palette, selection editing or drag; pan and zoom stay) and uses the saved layout, auto-laying out in memory when there is none. A missing file, parse failure or model errors shows a short inline message under the link, and the rest of the preview renders. The host re-sends on model or `.sysmld` change. Fenced `sysmld` blocks are not supported. Budget: a 20-node diagram draws within the open budget of #395.

### D121: Use case construct creation (#378)
Text forms, each checked against the grammar: `use case def U { subject s : S; actor a : A; }` (`useCaseDefinition`, `subjectUsage`, `actorUsage`), `use case u : U;` (`useCaseUsage`), and `include use case i : U;` (`includeUseCaseUsage`). `sysml_create_element` gains `use case def` and `use case`; a new `sysml_add_case_member` adds `actor` or `subject`; `sysml_create_relationship` gains `include`, and `sysml_relationship_kinds` reports it where the target is a use case. The diagram palette gets use case, actor and include items, all saved at once through the existing planners; the sysml-modeling guide is updated.

### D122: Editor context reports every selection (#403)
`sysml_get_editor_context` gains additive fields: `tree` (selected tree elements with qualified names, read without `sysml.agent.uiControl` because it only reads selection), `requirements` (selected requirements or sections), `text` (the element at the cursor of a focused `.sysml` editor, and the element(s) of the selected range), and `lastSurface` (`diagram|tree|requirements|text`) set from the most recent selection event so "the selected X" resolves to the latest. Existing fields and the output schema entries stay unchanged. The host keeps the selection state in the service next to `editorState()`; the handler stays `vscode`-free.

### D123: Lasso select (#404)
Existing gestures: click, Shift/Ctrl-click, plain drag on empty canvas is a rubber band that selects only nodes fully inside, Space-drag pans. The lasso is a toolbar toggle plus Alt-drag on empty canvas, so no existing gesture changes. The loop is a freehand polygon; `src/webview/diagram/lasso.ts` is a pure module testing polygon against node rectangle, ellipse and edge polyline (intersects counts, not containment). Shift adds to the selection; Esc cancels. The result goes through the ordinary selection path, so the context tool reports it at once. Selection only; no model or layout change, no save.

## Agent tools

New tools: `sysml_duplicate_element`, `sysml_delete_impact`, `sysml_set_expression`, `sysml_set_visibility`, `sysml_diagram_view` (hide/fade/pin/expose/frame/banner/style), `sysml_create_timeslice`, `sysml_create_variation`, `sysml_requirement_part` (constraint, stakeholder, concern), `sysml_export_package`, `sysml_related_elements`, `sysml_shown_in`, `sysml_add_case_member`; `sysml_validate` returns the rule diagnostics; `sysml_search` accepts `under:`. Each is tested with a handler unit test; none imports `vscode`.

## Risks / Trade-offs

- [Scope: #393 variability and #383 states could expand] -> bounded in D115 and D116; extras filed as follow-ups.
- [False positives from specification rules] -> fixtures gate; rules start narrow.
- [Performance work may change index structures] -> done last in the task order and verified with existing scale tests.

## Settled decisions

- Duplicate keeps the copy's outgoing references; only owned members are copied (D108).
- Read-only libraries: editor and agent edits to library files are refused with a message; the files stay writable on disk (D118).
- Binding connectors are written `bind a = b;` everywhere (D113).
- First validation rule set, about ten core rules (D119): validateFeatureTypingType, validateFeatureTypingMultiplicity, validateRedefinitionDirectionConformance, validateRedefinitionFeaturingTypes, validateRedefinitionMultiplicityConformance, validateSubsettingMultiplicityConformance, validateMultiplicityBounds, validatePortUsageNestedPorts, validateFeatureDirectionConjugation (port direction), validateConnectorEnds.
- The configurations table chooses a variant only; no solver, no `portion`, no temporal ordering (D116).

## Open Questions

None.

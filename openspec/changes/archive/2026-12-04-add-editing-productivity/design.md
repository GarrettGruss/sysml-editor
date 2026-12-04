# Design

## Context

Editing today: planners in `src/edit/` return a `PlanResult` (text edits plus a description) that `src/model-service/service.ts` applies, saves at once and records for undo. `connect.ts` has `planConnect`, `planFlow`, `planAllocate`, `planSatisfy`, `planDependency`; `specialize.ts` has `planSpecialize`; `rename.ts` has `planRename` (renames the declaration and every resolving reference, refuses clashes, updates diagrams); `props.ts` has `planSetType`, `planSetMultiplicity`, `planSetShortName`, `planSetDocumentation`. The diagram webview has a properties panel (`PropertyChanges` in `src/diagram/protocol.ts`, intent `setProperties`) for the selected node only. Inherited features come from `src/model/inherited.ts` (`inheritedMembers`) and are drawn dashed and muted in diagrams (`inherited` on nodes); `src/edit/insert.ts` refuses to insert a member whose name is already inherited ("redefinition is not offered"). The tree context menu (`package.json`, `sysml.tree.*`) offers rename, convert, replace reference, reverse, delete. Decision numbers continue after D95.

## Goals / Non-Goals

**Goals:**
- One relationship-creation path shared by diagram, tree and agents, offering only valid kinds.
- One properties panel that works for any element and any selection source.
- Safe bulk replace with a preview and one undo step.
- Redefinition from a usage without touching the definition.

**Non-Goals:**
- Regular-expression replace, or replace in comments other than documentation.
- Redefining features from a definition, or editing diagram files' text in find-and-replace beyond what rename already updates.

## Decisions

### D96: One relationship-kind table in the edit layer
A `vscode`-free module `src/edit/relationship-kinds.ts` returns, for a (source, target) pair, the valid kinds (specialization, satisfy, verify, derivation, allocate, dependency, connect, flow, succession, transition) with the planner for each and a reason for each refused kind. It reuses the checks the planners already make and adds no new rules. Diagram, tree and agents all call it, so they cannot disagree. Refusal text: "A <kind> cannot go from <A> to <B>: <reason>".

### D97: Create Relationship from a selection and from the tree
In the diagram, selecting two nodes adds "Create Relationship..." to the context menu; the webview sends a `ModelIntent` `{ kind: "relate", sourceId, targetId, relation? }` over postMessage. The host asks the table (D96), shows a pick of valid kinds (or uses `relation`), and runs the planner as a model edit: saved at once, one undo entry on the diagram (as `connect` does). Layout is untouched; the new edge gets automatic routing and stays in memory until the diagram is saved. In the tree, `sysml.tree.createRelationship` on one element asks for the other end with a picker filtered to valid pairs and uses the same host path.

### D98: Properties panel is a view driven by one selection
The panel becomes a webview view "Properties" in the SysML container, driven by one selection: the tree selection, the diagram selection or the text cursor. The host owns the state and sends it by postMessage; the webview renders and sends `setProperties` and `navigate`. Fields: name, short name, kind (read-only), documentation, type, multiplicity, and a relationships list (kind, other end, click to go to it). Edits call the existing planners (saved at once, one undo step). It refreshes on every index revision and shows "removed" when the element disappears. The diagram's own panel keeps working and shares the message types. Decided by the maintainer: the panel is a view in the SysML sidebar (not only the diagram side panel, not a bottom tab).

### D99: Inherited features are read-only in the panel
On a usage the panel lists `inheritedMembers` in a read-only section with the declaring definition and a "Redefine" button where D100 allows it. Inputs are disabled with a reason, and the planners refuse such edits too, so a stale panel cannot change the definition.

### D100: Redefinition inserts a `:>>` member in the usage
`planRedefine(index, usage, inheritedMember, spec?)` in `src/edit/redefine.ts` inserts `attribute :>> mass;` (kind keyword and direction copied from the inherited feature) into the usage's body, creating the body when the usage ends with `;`. Redefine is offered on usages only, not on a definition's inherited features (maintainer decision). Optional `spec` adds a type, multiplicity or value. The plan never edits the definition's file; `validatePlan` checks it parses and resolution is preserved. Refused with a reason (and no UI action) when the feature is a library or read-only member, is already redefined, cannot be redefined (for example a connection end), or the file is untrusted or has syntax errors. Afterwards `inheritedMembers` hides the redefined name and the tree shows the redefinition. The `insert.ts` refusal stays for accidental name clashes.

### D101: Find and replace is a plan built from existing planners
`planFindReplace(index, { find, replace, scope: "names" | "documentation" | "both", matchCase, wholeWord })` in `src/edit/find-replace.ts` returns a preview (element, old text, new text, file, line) and, on apply, one merged `PlanOk`. The scope defaults to `names`; documentation is opt-in (maintainer decision). Names reuse `planRename` for each match (declaration, references, diagram updates), merging edits; if any rename fails or two results would clash with each other or an existing sibling, the whole replace is refused and the clashes listed. Documentation changes only the text inside documentation comments, never keywords or delimiters, and `*/` in the replacement is escaped as `comment.ts` does. Read-only and library files are skipped and counted.

### D102: Preview, then apply as one step
"Find and Replace in Model..." asks for find, replace and options, shows the checkable preview (count in the title), and "Apply" runs the plan as one edit and one undo entry, saved at once. If the index changed since the preview, it is rebuilt and the user told.

### D103: Agent capabilities
- `sysml_relationship_kinds { source, target }`: read-only, returns valid kinds and refusal reasons (D96). `sysml_create_relationship` is unchanged.
- `sysml_find_replace { find, replace, scope, matchCase?, wholeWord?, apply? }`: preview by default, applies with `apply: true`, refuses on clashes.
- `sysml_redefine_feature { usage, feature, type?, multiplicity?, value? }`.
- `sysml_get_element` also reports relationships and inherited features (with `declaredIn`).
- No tool for the panel itself: `sysml_set_element_properties` already edits the same fields.

## Risks / Trade-offs

- One failed rename refuses a whole bulk replace; strict but safe, and the preview says why.
- A second properties surface could drift from the diagram's; both share message types.
- Redefinition syntax varies by feature kind; the planner writes `:>>` and is tested on the fixtures.

## Open Questions

None. The maintainer decided: the Properties panel is a sidebar view (D98), find-and-replace defaults to names with documentation opt-in (D101), and Redefine is for usages only (D100).

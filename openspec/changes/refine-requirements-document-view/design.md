# Design

## Context

The Document view (`src/webview/requirements/main.ts`, `itemView`) draws each requirement with a collapse button, drag handle, id and name inputs, a row of move and delete buttons, a status badge, a trace row, a row of "Add require / assume / stakeholder / framed concern" buttons and nested `.children` with a left border. Decision numbers continue after D149. The approved mockup is [`mockups/requirements-document.html`](mockups/requirements-document.html).

## Goals / Non-Goals

**Goals:**
- One place for requirement actions, reachable by mouse and keyboard.
- A calm layout where the status colour reads at a glance.

**Non-Goals:**
- The Matrix view, the table, section (package) actions, and dragging to move or nest (the drag handle stays).
- Adding stakeholders and framed concerns from the Document view: the palette lists exactly the issue's items. They stay available through the diagram palette and `sysml_requirement_part`; existing parts and their remove buttons still show.

## Decisions

### D150: Action palette on a requirement
Right-clicking a requirement (its head, text or trace line) opens a menu at the pointer with groups Add (Child requirement, Sibling requirement, Assume constraint, Require constraint, Subject, Attribute), Trace (Satisfied by, Verified by, Derive from), Hide children / Show children, Move up, Move down, Rename, Reveal in Model view, Delete. Items reuse existing intents: `addRequirement` (child: `ownerQn` the requirement; sibling: the same owner, placed after it, through inline id and name inputs under the requirement), `addRequirementPart` (require, assume), `addSatisfy`, `addVerify`, `addDerivedFrom`, `moveRequirement`, `navigate` to `tree`, `deleteRequirement`. Rename focuses the name input. The one new intent is `addRequirementMember` (subject, attribute): the host asks for a name and calls `addElement`; `subject` is allowed in a requirement by `allowedChildKinds`. Items that do not apply are disabled (hide or show children of a leaf, move at the ends, anything on a read-only requirement). The existing background palette (Requirement, Child Requirement, Package with ghost) is unchanged.

### D151: Keyboard access
The palette is a `role=menu` of buttons; the first enabled item takes focus, Arrow keys move, Enter activates, Escape closes and returns focus. The context-menu key and Shift+F10 on a focused requirement open it at the requirement. The Alt+Up and Alt+Down shortcuts stay.

### D152: Hide and show children are view state
Hide children and Show children toggle the requirement in the existing in-memory `collapsed` set (kept in webview state, never written to the model or a file). A hidden subtree is not drawn; there are no expand markers, so a requirement with hidden children shows a muted "N hidden" suffix on its title row.

### D153: Tree lines and spacing
Each level adds a 16 px gutter column: a vertical line for an ancestor with later siblings, a branch for a requirement with later siblings, an elbow for the last. Number, ID and title are separated by a uniform 6 px gap; the description is a paragraph aligned under the ID, not under the number.

### D154: Status tint and legend
`ItemVM.status` maps to a class on the whole requirement block (title row and text, not its children): `not satisfied` red, `partly satisfied` amber, `no verification` blue, `covered` none. The tint is a 12 % background with a 3 px inset left border; the block starts at the list's left edge, so the border is flush there and the tree gutter is inside the block. The separate status badge is removed; the status stays in the metrics for tests. A legend panel at the right of the document names the four states; it can be collapsed and its state is kept in webview state.

## Risks / Trade-offs

- Removing visible buttons hides actions from users who do not right-click; the legend and the hint under the title point to the palette.
- Integration tests that clicked the removed buttons are changed to use the palette (not run locally; CI runs them).

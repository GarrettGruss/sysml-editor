## ADDED Requirements

### Requirement: Requirement action palette
Right-clicking a requirement in the document view, or pressing the context-menu key or Shift+F10 on it, SHALL open a palette of its actions: Add (child, sibling, assume, require, subject, attribute), Trace (satisfied by, verified by, derive from), Hide and Show children, Move up and down, Rename, Reveal in Model view and Delete. The document view SHALL have no inline add handles and no per-requirement action buttons. Items that do not apply SHALL be disabled.

#### Scenario: Add a child from the palette
- **WHEN** the user right-clicks requirement `MFRQ01` and chooses Add, Child requirement
- **THEN** inline inputs for id and name open and the requirement is written inside `MFRQ01` on confirm

#### Scenario: Add an attribute
- **WHEN** the user chooses Add, Attribute on requirement `massLimit` and enters `limit`
- **THEN** `attribute limit;` is saved inside `massLimit`

#### Scenario: Keyboard
- **WHEN** a requirement has focus and the user presses Shift+F10
- **THEN** the palette opens at that requirement and Escape closes it

### Requirement: Hide and show children
Hide children and Show children SHALL hide and reveal the nested requirements of a requirement in the view only; nothing SHALL be written to the model or a file.

#### Scenario: Hide children
- **WHEN** the user chooses Hide children on a requirement that owns two requirements
- **THEN** the two are not shown and the `.sysml` text is unchanged

### Requirement: Tree lines and spacing
Nesting in the document view SHALL be shown with tree lines (branch, elbow and continuing vertical lines), 16 px per level, with no expand markers. The number, ID and title SHALL be 6 px apart and the description SHALL be aligned under the ID.

#### Scenario: Nested requirements
- **WHEN** `MFRQ01` owns two requirements
- **THEN** they are drawn one level in, with a branch line to the first and an elbow line to the last

### Requirement: Status tint and legend
The trace status of a requirement SHALL be shown as a light tint over its whole block (title row and text) with a 3 px left border flush to the list's left edge: red when not satisfied, amber when partly satisfied, blue when satisfied without verification, and none when covered. There SHALL be no separate "not satisfied" label. A legend panel SHALL explain the colours and be collapsible.

#### Scenario: Not satisfied
- **WHEN** a requirement has no satisfy relationship
- **THEN** its title row and text have the red tint and left border

#### Scenario: Covered
- **WHEN** a requirement is satisfied and verified
- **THEN** it has no tint and no left border

## MODIFIED Requirements

### Requirement: Inline add
Each section SHALL end with an inline "+ requirement" control. The Add Requirement bar SHALL be removed. Requirements SHALL have no inline add handles; adding to a requirement uses its action palette.

#### Scenario: Add at the end
- **WHEN** the user clicks "+ requirement" in a section
- **THEN** inline inputs for id and name open and the requirement is written on confirm

### Requirement: Requirement hierarchy
A requirement that owns requirements SHALL be a heading with its requirements as sub-headings at any depth. Numbers SHALL be computed from nesting and order and never stored. Hide children and Show children SHALL collapse and expand a requirement's subtree, and the TOC SHALL include requirement headings.

#### Scenario: Nested numbering
- **WHEN** `MFRQ01` owns two requirements
- **THEN** they are numbered 1.1 and 1.2 and no number appears in the text

#### Scenario: Collapse
- **WHEN** the user hides the children of a requirement
- **THEN** its sub-headings are hidden

### Requirement: Requirement constraints, stakeholders and concerns
The requirements editor SHALL create and remove `require constraint`, `assume constraint`, `stakeholder` (picking an existing part usage) and `frame concern` members, shown in compartments. The document view SHALL add require and assume constraints from the action palette; stakeholders and framed concerns are added from the diagram palette and the agent tool.

#### Scenario: Add stakeholder
- **WHEN** the user picks part usage `owner` for a requirement
- **THEN** a `stakeholder` member referencing it is saved

#### Scenario: Invalid reference
- **WHEN** the picked element is not a part usage
- **THEN** it is refused with a message

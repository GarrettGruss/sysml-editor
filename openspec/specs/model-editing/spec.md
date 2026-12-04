# model-editing Specification

## Purpose
Productivity editing operations on the model, such as redefining features and find and replace.

## Requirements

### Requirement: Valid relationship kinds only
The edit layer SHALL return, for a source and target element, only the relationship kinds that are valid for the pair, and a reason for each refused kind. Invalid pairs SHALL be rejected with a message naming the kinds, the elements and the reason. The module SHALL NOT import `vscode`.

#### Scenario: Two elements offer valid kinds
- **WHEN** a requirement and a part are the selected pair
- **THEN** satisfy is offered, and kinds that need other element types are not

#### Scenario: Invalid pair
- **WHEN** a relationship is requested for an invalid source and target
- **THEN** it is refused with a message and the text is unchanged

### Requirement: Relationship is saved at once and undoable
Creating a relationship SHALL write it to the SysML text, save the file at once, and be undone as one step that restores the text. Diagram layout SHALL stay in memory until the diagram is saved.

#### Scenario: Create and undo
- **WHEN** a relationship is created and then undone
- **THEN** the text equals its state before the creation

### Requirement: Redefine an inherited feature
For a usage and a feature it inherits, the planner SHALL insert a redefinition (`:>>`) into the usage's body and SHALL NOT modify the inherited feature or its file. The result SHALL parse and the redefinition SHALL resolve to the inherited feature. The edit is saved at once.

#### Scenario: Redefine mass
- **WHEN** usage `v : Vehicle` inherits `attribute mass` and the user redefines it
- **THEN** `v` gains `attribute :>> mass;`, the text of `Vehicle` is unchanged, and the file parses

#### Scenario: Definition
- **WHEN** the owner is a definition rather than a usage
- **THEN** no redefine action is offered

#### Scenario: Feature that cannot be redefined
- **WHEN** the feature is already redefined, is a library member or cannot be redefined
- **THEN** no redefine action is offered and a direct request is refused with a reason

### Requirement: Find and replace with preview
Find and replace over names and documentation SHALL first list every planned edit. Name replacement SHALL reuse the rename planner and update references. Documentation replacement SHALL edit only documentation text. All edits SHALL be applied as one edit, saved at once and undone in one step. A replace that would create a name clash SHALL be refused.

#### Scenario: Preview lists edits
- **WHEN** the user searches `Engine` and replaces it with `Motor`
- **THEN** every matching name and reference is listed before anything is changed

#### Scenario: Default scope is names
- **WHEN** no scope is given
- **THEN** only names and their references are replaced and documentation is unchanged

#### Scenario: Documentation only
- **WHEN** the user opts in to the documentation scope
- **THEN** names, keywords and comment delimiters are unchanged

#### Scenario: Undo as one step
- **WHEN** a replace changed several files and is undone once
- **THEN** all files return to their earlier text

#### Scenario: Name clash
- **WHEN** a replacement would give two siblings the same name
- **THEN** the replace is refused, nothing is changed, and the clashes are listed

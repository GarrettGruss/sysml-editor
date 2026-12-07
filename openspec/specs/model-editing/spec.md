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

### Requirement: Duplicate an element
The editor SHALL duplicate an element into a chosen owner with a unique name, copying owned members and keeping its own outgoing references (type, redefinitions, targets) but not connections to outside elements, and SHALL refuse a duplicate that breaks a rule. Duplicating SHALL NOT copy connections to elements outside the copy.

#### Scenario: Name clash
- **WHEN** duplicating into an owner where the copy name exists
- **THEN** a unique name is chosen

#### Scenario: References kept
- **WHEN** a part typed `Engine` is duplicated
- **THEN** the copy is typed `Engine` and a connection to an outside element is not copied

#### Scenario: Forbidden owner
- **WHEN** the chosen owner cannot hold the element
- **THEN** the duplicate is refused and nothing changes

### Requirement: Label shorthand
A label SHALL accept shorthand for name, short name, type, multiplicity, subsetting and redefinition, and report the invalid part without applying anything.

#### Scenario: Valid shorthand
- **WHEN** the user enters `mass :> m : Real [0..*]`
- **THEN** subsetting, type and multiplicity are written at once

### Requirement: Visibility and model browser
Properties SHALL edit visibility as public, private or protected, and a model browser SHALL pick referenced elements.

#### Scenario: Set private
- **WHEN** the user sets visibility to private
- **THEN** the `private` keyword is written at once

### Requirement: Nested redefinition
Redefinition SHALL accept a nested path such as `engine.power` from a usage or diagram node, without changing the definition.

#### Scenario: Nested path
- **WHEN** the user redefines `engine.power` in a usage
- **THEN** `:>> engine.power` is inserted in the usage only

### Requirement: Edit expressions
The editor SHALL create and edit expressions, apply them with Ctrl+Enter or Update, and refuse invalid text with a message.

#### Scenario: Invalid expression
- **WHEN** the text does not parse
- **THEN** it is reported and not saved

### Requirement: Export a package
The editor SHALL move or copy a package to its own file with references valid, and create a file from a template.

#### Scenario: Export
- **WHEN** a package is exported to a new file
- **THEN** references to it still resolve

### Requirement: Variability and requirement parts
The editor SHALL create `variation` and `variant` members, `require constraint` and `assume constraint`, `stakeholder` and `frame concern` members, each saved at once.

#### Scenario: Variant
- **WHEN** the user adds a variant to a variation
- **THEN** a `variant` member is saved

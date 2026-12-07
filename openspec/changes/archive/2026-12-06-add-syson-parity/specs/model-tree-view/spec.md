## ADDED Requirements

### Requirement: Selection follows into open diagrams
Selecting a tree item SHALL select its node in each open diagram that shows it, without saving layout.

#### Scenario: Follow selection
- **WHEN** the user selects `engine` in the tree and a diagram shows it
- **THEN** its node is selected in that diagram

### Requirement: Tree filters and Libraries
The tree SHALL offer toggles for standard libraries, user libraries, root namespaces, memberships and expression internals, and a Libraries category whose elements are read-only.

#### Scenario: Edit in library refused
- **WHEN** the user renames an element under Libraries
- **THEN** a message explains it is read-only and nothing changes, and an agent edit to the same file is refused the same way

### Requirement: Drag and drop move
Dragging a tree element onto another SHALL move its declaration when valid, saved at once, and refuse invalid targets with a message.

#### Scenario: Invalid target
- **WHEN** a package is dropped into its own child
- **THEN** a message is shown and nothing changes

### Requirement: Inheritance and structure trees
The tree SHALL show a definition's specializations and usages, a usage's type chain and inherited features, and a Related Elements submenu that navigates to the text.

#### Scenario: Specializations
- **WHEN** a definition has two specializations
- **THEN** both are listed under it

### Requirement: Tree options
The tree SHALL offer sort order, qualified names and a relations branch as persisted settings that refresh the tree at once.

#### Scenario: Qualified names
- **WHEN** the user enables qualified names
- **THEN** tree labels show qualified names immediately

### Requirement: Expressions in the tree
The tree SHALL show expression text on attributes, constraints, successions and transitions, and hide expression internals by default.

#### Scenario: Show value
- **WHEN** an attribute has `= 2 + 3`
- **THEN** the tree label shows `2 + 3`

### Requirement: Scoped search and shown-in
Search SHALL accept an `under:` scope, and a Shown In list SHALL list the diagrams and tables showing the selected element and open or delete one with confirmation, removing only the diagram file.

#### Scenario: Delete a diagram
- **WHEN** the user deletes a diagram from the Shown In list and confirms
- **THEN** only the `.sysmld` file is removed

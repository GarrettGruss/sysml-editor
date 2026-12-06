## ADDED Requirements

### Requirement: Canvas tools
The diagram editor SHALL offer palette search, a snap-to-grid toggle, helper lines, drop-target feedback, row, column and grid arrange, and same-size resize. These SHALL change layout in memory only and SHALL NOT edit the model or save the diagram.

#### Scenario: Palette search
- **WHEN** the user types "fork" in the palette search
- **THEN** only tools whose name matches are listed, and clearing the field lists all

#### Scenario: Drop feedback
- **WHEN** the user drags a node over an invalid container and releases
- **THEN** the container was faded while dragging and nothing changes

### Requirement: Visibility controls
The diagram editor SHALL let the user hide, fade and pin nodes, filter by kind or state, toggle icons and inherited members, and expose a package with an optional recursive setting. The state SHALL be stored in the diagram file when saved and SHALL NOT edit the model.

#### Scenario: Pinned node and auto layout
- **WHEN** a pinned node is selected with others and the user runs Auto-layout
- **THEN** the pinned node keeps its position

#### Scenario: Recursive expose
- **WHEN** a package is exposed with recursive set
- **THEN** all nested members of the package are shown

#### Scenario: Agent view or layout change
- **WHEN** an agent changes the view (`sysml_diagram_view`) or the layout (`sysml_layout_diagram`) of a diagram that is closed
- **THEN** the change is written to the diagram file, as the other agent layout tools do, and a pinned node keeps its position
- **WHEN** the diagram is open in an editor
- **THEN** the change is an undoable edit that stays in memory until the user saves the diagram

#### Scenario: Select same owner
- **WHEN** the user selects nodes of the same owner
- **THEN** the nodes whose elements have the same model owner (the qualified name without its last segment) are selected, however the diagram nests them

### Requirement: Find in diagram
The diagram editor SHALL provide a find box that matches node labels, highlights and centres a match, and moves between matches with next and previous, without changing text or layout.

#### Scenario: Find a node
- **WHEN** the user types "engine" and presses Enter twice
- **THEN** the second matching node is highlighted and centred

### Requirement: Display paths and selection modes
The diagram editor SHALL display the relationship paths between selected nodes on demand and select nodes by kind or by owner, with display state in memory only.

#### Scenario: Show paths
- **WHEN** two nodes are selected and the user runs Display Paths
- **THEN** the edges between them are shown and the SysML text is unchanged

### Requirement: Frame, banner and style
A diagram SHALL support a frame, a banner and node style properties (fill, line, font), stored in the diagram file only when the user saves.

#### Scenario: Style restored
- **WHEN** a saved diagram with a node fill is reopened
- **THEN** the node shows that fill

### Requirement: Duplicate nodes
The diagram editor SHALL duplicate selected nodes and their elements from the palette and with Ctrl+D as one saved model edit and one undo step.

#### Scenario: Duplicate with Ctrl+D
- **WHEN** two nodes are selected and the user presses Ctrl+D
- **THEN** two new elements with unique names are saved and shown as new nodes

### Requirement: Action flow start and done nodes
The Action Flow View SHALL create start and done nodes from the palette and an items compartment on an action node that lists and adds items.

#### Scenario: Create done node
- **WHEN** the user picks Done in the palette on a root action
- **THEN** a done node is written to the text at once

### Requirement: State authoring
The State Transition View SHALL create start and done states, entry, do and exit actions, transitions in a transition compartment, and `exhibit state` usages, each saved at once.

#### Scenario: Add entry action
- **WHEN** the user adds an entry action to a state
- **THEN** `entry action` is written inside the state

### Requirement: Connector kinds
The diagram editor SHALL create `in`, `out` or `inout` ports, interface usages and binding connectors between ports, `allocate` relationships and subsetting, each with its own edge style, and SHALL refuse invalid pairs with a message.

#### Scenario: Binding connector
- **WHEN** the user connects two ports and picks binding
- **THEN** a binding connector is written to the text and drawn

### Requirement: Timeslices and snapshots
Occurrence, item and part nodes SHALL offer Add timeslice and Add snapshot, written as `timeslice` and `snapshot` members and drawn distinctly.

#### Scenario: Add snapshot
- **WHEN** the user chooses Add snapshot on a part node
- **THEN** a `snapshot` member is saved and a snapshot node is drawn

### Requirement: Use case palette items
The General View palette SHALL create use cases, actors and include relationships, each saved at once.

#### Scenario: Add actor
- **WHEN** the user picks Actor in the palette on a use case
- **THEN** an `actor` member is written to the text

### Requirement: Lasso select
The diagram editor SHALL select every node and line intersecting a freehand loop drawn with the Lasso toggle or Alt-drag on empty canvas, add to the selection with Shift, cancel with Esc, and change neither model nor layout.

#### Scenario: Intersecting node
- **WHEN** the user draws a loop that crosses a node's corner
- **THEN** that node is selected and `sysml_get_editor_context` reports it

#### Scenario: Cancel
- **WHEN** the user presses Esc during the loop
- **THEN** the selection is unchanged

## MODIFIED Requirements

### Requirement: Delete from model
The editor SHALL provide "Delete from Model", distinct from "Remove from Diagram", which deletes the SysML element and its owned members from the source and removes it from all open diagrams. It SHALL require an explicit command, and confirmation, preceded by a report of direct and indirect effects (also opened by Alt+Delete), when the element has owned members or is referenced elsewhere.

#### Scenario: Delete from model
- **WHEN** the user chooses "Delete from Model" on `engine` and confirms
- **THEN** `part engine ...;` (including its body) is removed from the `.sysml` file and the node disappears from every open diagram

#### Scenario: Delete key does not delete from model
- **WHEN** a node is selected and the user presses Delete
- **THEN** the node is removed from the diagram only and the `.sysml` file is unchanged

#### Scenario: Impact report
- **WHEN** the user presses Alt+Delete on a node that is referenced elsewhere
- **THEN** a report lists the references and relationships that would be affected before confirmation

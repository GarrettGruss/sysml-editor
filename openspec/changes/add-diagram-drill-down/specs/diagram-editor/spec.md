## ADDED Requirements

### Requirement: Open Inside
The diagram editor SHALL open the diagram of the inside of the selected element. The candidates SHALL be the diagrams whose root is the element, and, when the element is a usage with none, the diagrams whose root is its definition. One candidate SHALL open directly. Several SHALL be offered in a list that shows each diagram's kind and ends with a New diagram entry. With none, a new diagram of a suitable kind rooted at the element SHALL open unsaved.

#### Scenario: Own diagram
- **WHEN** the selected part has a diagram whose root is that part and the user presses Enter
- **THEN** that diagram opens

#### Scenario: Definition's diagram for a usage
- **WHEN** the selected usage has no diagram of its own and its definition has one
- **THEN** the definition's diagram opens and the breadcrumb shows the usage the user came from

#### Scenario: Several diagrams
- **WHEN** the element has two diagrams
- **THEN** a list shows each diagram with its kind and a "New diagram" entry, and choosing one opens it

#### Scenario: No diagram
- **WHEN** neither the element nor its definition has a diagram
- **THEN** a new unsaved diagram of a suitable kind opens, no file exists until the user saves, and the tab shows it as unsaved

### Requirement: Looking inside never writes a file
Opening, choosing, going up and closing an unsaved diagram SHALL NOT write any file; a file is written only when the user saves the new diagram. Open Inside SHALL reuse the diagram lookup and opening of Show in Diagram and New Diagram. An element with nothing inside SHALL stay selected and the editor SHALL say so.

#### Scenario: Unsaved close
- **WHEN** the user opens an unsaved diagram by Open Inside and closes it without saving
- **THEN** no file was created

#### Scenario: Nothing inside
- **WHEN** the element owns no members
- **THEN** it stays selected and a message says nothing is inside it

### Requirement: Ways in and Go Up
Enter on one selected node, the first item of the node menu and the marker SHALL each run Open Inside. Shift+Enter, a node menu item and the breadcrumb SHALL run Go Up, which opens the parent diagram with the element the user came from selected and in view, without marking the parent diagram changed. With no parent diagram, Go Up SHALL be disabled. Double-click SHALL still rename.

#### Scenario: Enter then Shift+Enter
- **WHEN** the user selects a part, presses Enter, then Shift+Enter
- **THEN** the first diagram is shown again with that part selected and scrolled into view

#### Scenario: Double-click
- **WHEN** the user double-clicks a node that has a marker
- **THEN** the inline rename opens and no diagram opens

#### Scenario: Palette tool active
- **WHEN** a palette tool is active and the user presses Enter
- **THEN** the element is placed and no diagram opens

### Requirement: Enter and Shift+Enter are not taken from other uses
Enter and Shift+Enter SHALL do nothing while an inline editor, the find box or a menu is open, and with several nodes or a line selected. Enter SHALL place the element instead while a palette tool is active.

#### Scenario: Find box open
- **WHEN** the find box has focus and the user presses Enter
- **THEN** the find box handles it and no diagram opens

### Requirement: Diagram marker
A node whose element has a diagram of its own, or whose definition has one, SHALL show a marker with the accessible name "Open the inside of <name>". The marker SHALL be editor chrome: it SHALL be absent from the diagram file, from PNG and SVG export and from the Markdown preview. It SHALL stay current when diagram files are added, changed or deleted. It SHALL be a shape, not a colour difference.

#### Scenario: Marker follows files
- **WHEN** a diagram rooted at an element is created or deleted while another diagram that shows the element is open
- **THEN** the marker appears or disappears within 2 s (TBR) without reopening the diagram

#### Scenario: Export
- **WHEN** the user exports an image of a diagram whose nodes have markers
- **THEN** the image contains no marker and no breadcrumb

### Requirement: Breadcrumb
The diagram editor SHALL show a navigation landmark above the canvas listing the owners of the diagram's root and the root. A level that has a diagram SHALL be a button; the others SHALL be text; the current level SHALL be marked as the current page. When a definition's diagram was opened for a usage, the path SHALL show the usage, remembered in memory for that tab only and never written to a file.

#### Scenario: Path buttons
- **WHEN** the user opens the inside of `centre` from `dispatchSystem`
- **THEN** the breadcrumb shows `dispatchSystem` as a button, `centre` as the current page, and activating `dispatchSystem` goes up

#### Scenario: Usage remembered
- **WHEN** the definition's diagram opens for the usage `units`
- **THEN** the path ends with `units`, and after closing the tab and opening the same file the path shows the definition

### Requirement: Connections outside the diagram
The Properties panel SHALL list the connections of the selected element, each with the other end, the connector or flow name and, when the other end is not on the diagram, the words "outside this diagram". Each row SHALL be a button that selects the other end, or opens the nearest diagram that shows it with it selected. Nothing outside SHALL be drawn as extra symbols; ports stay on the frame.

#### Scenario: Outside end
- **WHEN** a part is selected whose port connects to a part that is not on the diagram
- **THEN** Properties lists that part marked outside this diagram, and activating the row opens a diagram that shows it with it selected

### Requirement: Drill-down for agents
`sysml_ui_diagram` SHALL offer the steps openInside, goUp, breadcrumb and marker, and its result and `sysml_ui_state` SHALL report the breadcrumb (labels, which are buttons, the current level), the nodes with a marker, whether the open diagram is unsaved, and which diagram a step opened.

#### Scenario: Agent drill-down
- **WHEN** an agent runs openInside on a node and then goUp
- **THEN** the results name each diagram opened, and after goUp the selected ids contain the node it came from

### Requirement: Drill-down in the Markdown preview
The read-only Markdown preview SHALL show no marker and no breadcrumb and SHALL not act on Enter or Shift+Enter.

#### Scenario: Preview
- **WHEN** a Markdown preview draws a diagram whose nodes have diagrams
- **THEN** no marker is drawn and pressing Enter does nothing

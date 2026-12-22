## ADDED Requirements

### Requirement: Open Inside
Open Inside SHALL open the diagram whose root is the selected element. When the element is a usage and no diagram has it as root, Open Inside SHALL open the diagram whose root is its definition.

#### Scenario: Own diagram
- **WHEN** the selected part has one diagram whose root is that part and the user runs Open Inside
- **THEN** that diagram opens

#### Scenario: Definition's diagram for a usage
- **WHEN** the selected usage is the root of no diagram and its definition is the root of one
- **THEN** the definition's diagram opens without a question

#### Scenario: Own diagram before the definition's
- **WHEN** the selected usage and its definition are each the root of one diagram
- **THEN** the usage's diagram opens

### Requirement: Choose between several diagrams
When Open Inside finds more than one diagram, it SHALL offer a list of them that shows the kind of each and ends with a "New diagram…" entry.

#### Scenario: Choose one
- **WHEN** the element is the root of an Interconnection View and a State Transition View and the user runs Open Inside
- **THEN** the list shows both files with their kinds and then "New diagram…", and choosing a file opens it

#### Scenario: Cancel
- **WHEN** the user closes the list without choosing
- **THEN** the diagram stays as it was with the element selected

### Requirement: New unsaved diagram when none exists
When Open Inside finds no diagram and the element has something inside, it SHALL open a new unsaved diagram. The kind SHALL be Interconnection View for a part, item, interface or connection, Action Flow View for an action, State Transition View for a state, and General View for any other element.

#### Scenario: Part without a diagram
- **WHEN** neither the selected part nor its definition is the root of a diagram and the user runs Open Inside
- **THEN** a new Interconnection View opens and its tab is marked unsaved

#### Scenario: Action without a diagram
- **WHEN** the selected action has steps and no diagram and the user runs Open Inside
- **THEN** a new Action Flow View opens

#### Scenario: Opened again before saving
- **WHEN** the unsaved diagram is still open and the user runs Open Inside on the same element again
- **THEN** that unsaved diagram is shown and no second one is made

### Requirement: Root of a new diagram
The root of a new diagram made by Open Inside SHALL be the element that was opened, also when it is a usage.

#### Scenario: Usage without a diagram
- **WHEN** `calls : CallHandlingSystem` and its definition have no diagram and the user runs Open Inside on `calls`
- **THEN** the new diagram has `calls` as its root and shows it as `«part» calls : CallHandlingSystem`

#### Scenario: Saved diagram belongs to the usage
- **WHEN** the user saves that diagram and runs Open Inside on another usage of `CallHandlingSystem`
- **THEN** the diagram of `calls` does not open, and a new unsaved diagram of the other usage does

### Requirement: Inherited members in a new diagram
A new diagram made by Open Inside for a usage SHALL show the members that the usage inherits from its user-defined definition, drawn as inherited, together with the usage's own members and the lines between the members shown.

#### Scenario: Usage without members of its own
- **WHEN** `calls` declares nothing, `CallHandlingSystem` owns `queue` and `recorder` connected by `audio`, and the user runs Open Inside on `calls`
- **THEN** the new diagram shows `queue` and `recorder` as inherited, and the line `audio`

#### Scenario: Action usage
- **WHEN** an action usage declares no steps, its definition owns two steps in succession, and neither has a diagram
- **THEN** the new Action Flow View shows both steps as inherited, and the succession

#### Scenario: Inherited member cannot be changed here
- **WHEN** the user renames the inherited `queue` in the diagram of `calls`
- **THEN** the rename is refused and the refusal offers "Go to Definition"

#### Scenario: New member goes to the usage
- **WHEN** the user places a part `logger` on the empty canvas of the diagram of `calls`
- **THEN** `part logger;` is written in the body of `calls` and `CallHandlingSystem` is unchanged

### Requirement: Unsaved notice
A diagram that has never been saved SHALL show a notice above the drawing that says it is not saved and offers Save.

#### Scenario: Save from the notice
- **WHEN** the user presses Save in the notice
- **THEN** the file is written and the notice disappears

### Requirement: Looking inside never writes a file
Open Inside and Go Up SHALL NOT write any file.

#### Scenario: Close without saving
- **WHEN** Open Inside opens a new diagram and the user closes it and declines to save
- **THEN** no file was created

#### Scenario: Existing diagrams stay clean
- **WHEN** the user goes inside and back up between two saved diagrams
- **THEN** neither diagram is marked changed

### Requirement: Nothing inside
When the element has no diagram and nothing a diagram could show inside it, Open Inside SHALL leave the diagram open with the element selected and say that nothing is inside.

#### Scenario: Empty part
- **WHEN** the selected part has no diagram and neither it nor its definition has members, own or inherited
- **THEN** it stays selected and the message "Nothing is inside map" is shown

#### Scenario: Unresolved node
- **WHEN** the selected node is unresolved and the user runs Open Inside
- **THEN** it stays selected and the message says it cannot be resolved

### Requirement: Ways to open inside
Open Inside SHALL run from Enter on one selected node, the first item of the node menu, a button above the canvas, the node's marker and the model tree's element menu.

#### Scenario: Same result
- **WHEN** the user selects a part and uses each of Enter, the menu item, the button and the marker in turn
- **THEN** each opens the same diagram

#### Scenario: Button without a node
- **WHEN** no node or more than one node is selected
- **THEN** the Open Inside button is disabled

#### Scenario: Double-click
- **WHEN** the user double-clicks the name of a node that has a marker
- **THEN** the inline rename opens and no diagram opens

### Requirement: Shown In from the diagram
The node menu SHALL offer "Shown In…", with the same result as in the model tree.

#### Scenario: Shown In
- **WHEN** the user chooses "Shown In…" on a node whose element is on another diagram
- **THEN** the list names that diagram

### Requirement: Go Up
Go Up SHALL open the parent diagram with the element the user came from selected and in view. The parent SHALL be the diagram from which Open Inside opened this one, and otherwise the diagram of the nearest owner of the root that has one.

#### Scenario: Enter then Shift+Enter
- **WHEN** the user selects a part, presses Enter, then Shift+Enter
- **THEN** the first diagram is shown with that part selected and inside the visible area

#### Scenario: Two levels
- **WHEN** the user opens the inside of `centre`, then of `console`, and goes up twice
- **THEN** the first diagram is shown with `centre` selected

#### Scenario: Diagram opened from the file list
- **WHEN** the diagram of `Vehicle::engine` was opened from the Explorer and `Vehicle` has a diagram that shows `engine`
- **THEN** Go Up opens the diagram of `Vehicle` with `engine` selected

#### Scenario: Element no longer shown
- **WHEN** the parent diagram no longer shows the element
- **THEN** the parent opens with nothing selected and the whole drawing in view

### Requirement: Ways to go up
Go Up SHALL run from Shift+Enter, an item in the node menu and a button above the canvas. With no parent diagram the item and the button SHALL be disabled and Shift+Enter SHALL do nothing.

#### Scenario: Nothing selected
- **WHEN** the canvas has focus, nothing is selected and the user presses Shift+Enter
- **THEN** the parent diagram opens

#### Scenario: Top level
- **WHEN** the diagram was not opened by Open Inside and no owner of its root has a diagram
- **THEN** the Go Up button is disabled

### Requirement: Focus after moving between levels
After Open Inside or Go Up, the canvas of the diagram that opened SHALL have keyboard focus.

#### Scenario: Keys keep working
- **WHEN** the user presses Enter on a part and, once the diagram has opened, Shift+Enter
- **THEN** the first diagram is shown again without a click

### Requirement: When Enter and Shift+Enter do not move between levels
Enter SHALL NOT open the inside, and Shift+Enter SHALL NOT go up, while an inline editor, the find box, the palette search, a menu or a quick bar has focus, or while a palette or connection tool is active. Enter SHALL NOT open the inside while a line, a frame part, a compartment row or several nodes are selected. Holding either key SHALL move one level only.

#### Scenario: Find box
- **WHEN** the find box has focus and the user presses Enter
- **THEN** the next match is selected and no diagram opens

#### Scenario: Palette tool
- **WHEN** a palette tool is active, a node is selected and the user presses Enter
- **THEN** no diagram opens

#### Scenario: Key held down
- **WHEN** the user holds Enter on a part whose inside has further levels
- **THEN** only one diagram opens

### Requirement: Diagram marker
A node SHALL show a marker when its element, or the definition of its usage, is the root of a diagram.

#### Scenario: Definition has a diagram
- **WHEN** `units : ResponderUnit` is drawn and only `ResponderUnit` is the root of a diagram
- **THEN** the node `units` shows the marker

#### Scenario: Marker follows files
- **WHEN** a diagram of an element is created or deleted while another diagram that shows the element is open
- **THEN** the marker appears or disappears within 2 s (TBR) without reopening the diagram

### Requirement: Marker is recognisable without sight or colour
The marker SHALL be a shape, not a colour difference. The marker SHALL have the accessible name "Open the inside of <name>". The accessible name of a node with a marker SHALL say that it has a diagram.

#### Scenario: Names
- **WHEN** the node `part centre : DispatchCentre` has a marker
- **THEN** its accessible name ends with "has a diagram" and the marker is named "Open the inside of centre"

### Requirement: Markers do not slow down opening
Markers and the path SHALL NOT delay the first drawing of a diagram.

#### Scenario: Many diagram files
- **WHEN** a diagram is opened in a workspace with 1,000 diagram files that have not been read yet
- **THEN** the diagram is drawn before the markers are known

### Requirement: Navigation aids are not part of the diagram
The marker, the path, the buttons above the canvas and the unsaved notice SHALL be absent from the diagram file, from saved and copied images and from the images agents read from a diagram.

#### Scenario: Export
- **WHEN** the user saves or copies an image of a diagram whose nodes have markers
- **THEN** the image contains no marker, path, button or notice

#### Scenario: Screenshot of the editor
- **WHEN** an agent takes a screenshot of the diagram editor with `sysml_ui_screenshot`
- **THEN** the screenshot shows the markers and the path, because it shows what the user sees

### Requirement: Breadcrumb
The diagram editor SHALL show the path to the open diagram in a navigation landmark above the canvas. A level that has a diagram SHALL be a button that opens it, every other level SHALL be text, and the last level SHALL be marked as the current page.

#### Scenario: Path of a diagram opened directly
- **WHEN** the diagram of `Fleet::Vehicle::engine` is opened from the Explorer and only `Vehicle` has a diagram
- **THEN** the path shows `Fleet` as text, `Vehicle` as a button and `engine` as the current page

#### Scenario: Go up by the path
- **WHEN** the user opened the inside of `centre` from the diagram of `dispatchSystem` and activates `dispatchSystem` in the path
- **THEN** that diagram opens with `centre` selected and in view

### Requirement: The path shows where the user came from
When a diagram was opened by Open Inside, its path SHALL be the path of the diagram the user came from followed by the element that was opened. This SHALL be remembered in memory only, until the tab is closed.

#### Scenario: Usage remembered
- **WHEN** the diagram of `ResponderUnit` opens for the usage `units` in the diagram of `dispatchSystem`
- **THEN** the path ends with `dispatchSystem / units : ResponderUnit`

#### Scenario: Forgotten after closing
- **WHEN** the user closes that tab and opens the same file from the Explorer
- **THEN** the path ends with `ResponderUnit` under its owners

### Requirement: Connected to and Flows in Properties
The diagram editor's Properties panel SHALL list the connections of the selected element under "Connected to" and its flows under "Flows". Each row SHALL name the other end and the connector or flow, and SHALL say "outside this diagram" when the other end is not on the diagram.

#### Scenario: Outside end
- **WHEN** the selected part is connected by `radioLink` to `units`, which is not on the diagram
- **THEN** a row under "Connected to" shows `units`, `radioLink` and "outside this diagram"

#### Scenario: Nothing drawn outside
- **WHEN** an element inside the frame connects to something outside it
- **THEN** the port stays on the frame and no extra symbol is drawn

### Requirement: Outside connections of the whole diagram
With nothing selected, the Properties panel SHALL list what the diagram's element connects to outside the diagram. When the diagram was opened for a usage, the list SHALL be that of the usage.

#### Scenario: Usage context
- **WHEN** the diagram of `DispatchCentre` was opened for `centre`, which `reportLink` connects to `calls`
- **THEN** with nothing selected Properties lists `calls` via `reportLink` under "Connected to, outside this diagram"

### Requirement: Follow a connection
Activating a connection or flow row SHALL select the other end when it is on the diagram. When it is not, activating the row SHALL open a diagram that shows the other end, with it selected and in view.

#### Scenario: Other end on the parent diagram
- **WHEN** the other end is on the diagram the user came from and the user activates the row
- **THEN** that diagram opens with the other end selected

#### Scenario: Shown nowhere
- **WHEN** no diagram shows the other end
- **THEN** a message says so and nothing opens

### Requirement: What is inside, in Properties
The Properties panel SHALL say, for the selected node, which diagram Open Inside would open, that a new unsaved diagram would open, or that nothing is inside.

#### Scenario: Definition's diagram
- **WHEN** `units` is selected and only its definition has a diagram
- **THEN** Properties names that file and says it is the diagram of its definition

### Requirement: Drill-down for agents
`sysml_ui_diagram` SHALL be able to open the inside of a node, go up, activate a level of the path, and activate a marker. Its result SHALL name the diagram that is open afterwards, whether it is unsaved, its path, the nodes with a marker and any open prompt.

#### Scenario: Agent drill-down
- **WHEN** an agent opens the inside of a node and then goes up
- **THEN** each result names the diagram that opened, and the last one lists the node it came from as selected

#### Scenario: Several diagrams
- **WHEN** an agent opens the inside of an element with two diagrams
- **THEN** the result lists the open prompt with both, and `sysml_ui_answer` chooses one

### Requirement: Drill-down state for agents
`sysml_ui_state` SHALL report, for each open diagram, its path, whether it can go up and whether it is unsaved.

#### Scenario: State read
- **WHEN** an agent reads `sysml_ui_state` after opening an inside
- **THEN** the path of that diagram names each level and says which levels are buttons and which is current

### Requirement: Drill-down in the Markdown preview
The Markdown preview SHALL show no marker and no path, and SHALL NOT act on Enter or Shift+Enter in a drawn diagram.

#### Scenario: Preview
- **WHEN** a Markdown preview draws a diagram whose nodes have diagrams
- **THEN** no marker is drawn, and the link still opens the diagram editor

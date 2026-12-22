## ADDED Requirements

### Requirement: Conformance target
The diagram editor, the requirements editor, the Properties panel and the Markdown preview SHALL meet WCAG 2.2 level A and AA for desktop use in VS Code. Known exceptions SHALL be listed in `docs/accessibility.md` with the criterion, the reason and the alternative offered. The drawn canvas SHALL be exempt from reflow (1.4.10) provided every action and every fact on it is available through the keyboard, Properties and the diagram outline.

#### Scenario: Exceptions documented
- **WHEN** a criterion is not met on a surface
- **THEN** `docs/accessibility.md` names it, the reason and the alternative

### Requirement: Keyboard operation of the diagram
Every diagram action available by pointer SHALL be available by keyboard while the canvas has focus, including selecting nodes and lines, adding to the selection, placing elements from the palette, connecting two chosen nodes, zoom and fit. Single-character keys SHALL act only while the canvas has focus and no text field is open (2.1.4). Keys SHALL NOT replace a VS Code default that the canvas does not need.

#### Scenario: Zoom keys
- **WHEN** the canvas has focus and the user presses `+`, `-`, `0` and `1`
- **THEN** the view zooms in, zooms out, fits the diagram and shows 100%

#### Scenario: Keys in a text field
- **WHEN** the find box or an inline editor has focus and the user presses `+`
- **THEN** the character is typed and the view does not change

#### Scenario: Place from the palette by keyboard
- **WHEN** a palette tool is active, a container is selected and the user presses Enter
- **THEN** the element is placed in that container and its name editor opens

#### Scenario: Connect two chosen nodes by keyboard
- **WHEN** a connection tool is active, the user presses Enter on a node, moves to another with Tab and presses Enter
- **THEN** the connection is created between those two nodes

### Requirement: Keyboard alternatives for line and size edits
Moving, resizing, reconnecting line ends, bending lines and moving labels SHALL each be possible from the keyboard through a menu command that starts a mode driven by arrow keys, committed with Enter and cancelled with Escape.

#### Scenario: Resize by keyboard
- **WHEN** the user chooses Resize from a node's menu, presses Arrow Right twice and Enter
- **THEN** the node is wider by two grid steps, as one undo step

### Requirement: Lines in the Tab order
Lines SHALL join the Tab order after their source node, SHALL have an accessible name, and SHALL have their own context menu opened by Shift+F10 or the menu key. Reconnect, bend, move label and resize SHALL be menu commands that need no dragging and finish with Enter or cancel with Escape (2.5.7).

#### Scenario: Tab reaches a line
- **WHEN** the user presses Tab on a node that has an outgoing line
- **THEN** that line is selected and its name is announced

#### Scenario: Reconnect without dragging
- **WHEN** a line is selected and the user chooses Reconnect Target from its menu, moves to another node with Tab and presses Enter
- **THEN** the line ends at that node, as one undo step

### Requirement: Announcements
Each webview SHALL contain one polite live region that states what was selected (kind, name, position and number of lines) and the result or refusal of an edit, without moving focus (4.1.3). Notices that are shown only visually today SHALL also be announced. The tutor callout SHALL have an accessible name and its text SHALL be announced. `sysml_ui_state` SHALL report the last announcement so tests can check it.

#### Scenario: Selection announced
- **WHEN** the user selects a node with Tab
- **THEN** the live region text names its kind and name, its position in the diagram and the number of lines it has

#### Scenario: Refusal announced
- **WHEN** an edit is refused, such as changing an inherited feature
- **THEN** the live region states the refusal and the reason and focus does not move

#### Scenario: Last announcement for agents
- **WHEN** an agent reads `sysml_ui_state` after a selection
- **THEN** the last announcement text is reported

### Requirement: Selection stays in view
Selecting an item from the keyboard, the tree, the outline or Find SHALL pan the view just enough to show it (2.4.11). Panning SHALL NOT mark the diagram as changed.

#### Scenario: Tab to an off-screen node
- **WHEN** Tab selects a node outside the visible area
- **THEN** the view pans until the node is fully visible and the diagram is not marked dirty

### Requirement: Diagram outline
The editor SHALL offer a native tree that lists the open diagram's nodes as nested, then each node's lines (for example "connects to brakes, via port p1"), listing unresolved items as unresolved. Selecting a row SHALL select the item in the diagram and bring it into view. The function that builds the outline SHALL not import `vscode`, so the Markdown preview can use it.

#### Scenario: Outline row selects
- **WHEN** the user activates a line row in the outline
- **THEN** that line is selected in the diagram and in view

#### Scenario: Unresolved node
- **WHEN** a node cannot be resolved against the model
- **THEN** the outline lists it as unresolved

### Requirement: Relationships in Properties
Below its fields, the Properties panel SHALL group the selected element's relationships (Connections, Flows, Typed by, Satisfies, Shown in). Each row SHALL be a button that selects the other end, or opens a diagram that shows it, and SHALL give a text version of the lines.

#### Scenario: Row opens other end
- **WHEN** the user activates a row whose other end is on another diagram
- **THEN** a diagram that shows it opens with it selected

### Requirement: Colour and contrast
Meaning SHALL NOT be conveyed by colour alone (1.4.1). Text SHALL have contrast of at least 4.5:1 and non-text parts 3:1 (1.4.3, 1.4.11) in the dark, light, high-contrast dark and high-contrast light theme kinds, using VS Code theme colours. Where a user setting fades items, the item SHALL remain identifiable by name.

#### Scenario: Four theme kinds
- **WHEN** the editors are checked in each of the four theme kinds
- **THEN** the automated checker reports no contrast violation

### Requirement: Alternatives to dragging and target size
Every drag SHALL have a single-pointer or keyboard alternative (2.5.7), and every pointer target SHALL be at least 24 by 24 CSS px or have an equivalent control of that size (2.5.8). Nesting and un-nesting in the Requirements Document view SHALL be menu commands, not only dragging, and its drag handle SHALL be focusable.

#### Scenario: Resize handle
- **WHEN** a node is selected at 100% zoom
- **THEN** Resize is available from its menu and its handles or the equivalent control are at least 24 px (TBR for handles scaled with zoom)

#### Scenario: Nest by menu
- **WHEN** the user opens the menu of a requirement and chooses Nest
- **THEN** the requirement moves under the item above it

### Requirement: Panels and zoom
The palette and the Properties panel SHALL each be hidden and shown by a toggle button and a command, and resized by dragging a splitter and by keys. The choice SHALL be view state and never written to the diagram file. At 200% browser zoom the canvas SHALL remain usable (1.4.4, 1.4.10). Animation SHALL honour `prefers-reduced-motion` at every size (2.3.3).

#### Scenario: Hide palette
- **WHEN** the user hides the palette
- **THEN** the canvas widens, the diagram is not marked changed, and showing it again restores its width

#### Scenario: Reduced motion
- **WHEN** the user has asked for reduced motion
- **THEN** no panel or view movement is animated

### Requirement: Loading, empty and shortcut help
A diagram that is still laying out SHALL show "Laying out…" after 160 ms (TBR), not before. An empty diagram SHALL say how to add elements. The command "Diagram: Keyboard Shortcuts" SHALL list the key map, and a page in `docs/` linked from the walkthrough SHALL describe it.

#### Scenario: Empty diagram
- **WHEN** a diagram with no nodes is opened
- **THEN** a message says how to add elements and is available to assistive technology

#### Scenario: Fast layout
- **WHEN** layout finishes within the delay
- **THEN** no loading message is shown

### Requirement: Text alternatives for exports and preview
An exported SVG SHALL have a role, a title and a description. A diagram in the Markdown preview SHALL carry a text summary built from the diagram outline, not only the label "Diagram <path>".

#### Scenario: SVG export
- **WHEN** a diagram is exported as SVG
- **THEN** the root element names the diagram and describes its kind and number of nodes

### Requirement: Requirements editor semantics
Plain rows of the Matrix view SHALL NOT carry `aria-selected`. Filter results SHALL be announced with their count. Notices SHALL be announced.

#### Scenario: Filter result
- **WHEN** the user changes the Matrix filter
- **THEN** the live region states how many requirements are shown

### Requirement: Automated accessibility checks
The integration suite SHALL run the axe-core checker in the real webviews (diagram editor, requirements editor, properties, preview) in all four theme kinds, and SHALL include one keyboard-only scenario. A drawn canvas SHALL additionally be tested directly for names and announcements, because the checker cannot judge it. axe-core SHALL be a development dependency only; its licence (MPL-2.0, confirmed from `npm view axe-core license`) SHALL be recorded in `THIRD-PARTY-NOTICES.md`.

#### Scenario: Checker clean
- **WHEN** the integration suite runs
- **THEN** each webview in each theme kind has no serious or critical violation outside the documented exceptions

#### Scenario: Keyboard-only
- **WHEN** the keyboard-only scenario runs
- **THEN** it opens a diagram, selects a node and a line, places an element, and goes inside and up, without a pointer event

### Requirement: Screen reader record
Behaviour with real screen readers (NVDA on Windows, Orca on Linux) SHALL be tested and recorded in `docs/accessibility.md`. Any statement about screen-reader behaviour that has not been tested SHALL be marked TBR.

#### Scenario: Untested claim
- **WHEN** a document states how a screen reader announces a control and it was not tested
- **THEN** the statement is marked TBR

# accessibility Specification

## Purpose
The accessibility requirements (WCAG 2.2 A and AA) of the diagram editor, requirements editor, Properties view and Markdown preview: keyboard operation, screen reader text, focus and contrast.

## Requirements

### Requirement: Conformance target
The diagram editor, the requirements editor, the Properties view in the sidebar and the Markdown preview SHALL meet WCAG 2.2 level A and AA for desktop use in VS Code, except where `docs/accessibility.md` lists an exception with the criterion, the reason and the alternative.

#### Scenario: Exceptions documented
- **WHEN** a criterion is not met on one of these surfaces
- **THEN** `docs/accessibility.md` names the criterion, the reason and the alternative

### Requirement: Drawn canvas and reflow
The drawn canvas SHALL be exempt from reflow (1.4.10). Every fact it draws SHALL also be available as text in the diagram outline or the Properties panel.

#### Scenario: Fact available as text
- **WHEN** a diagram shows a connection between two parts
- **THEN** the outline names both parts and the connection

### Requirement: Keyboard operation of the diagram
Every action on a diagram that is available by pointer SHALL be available by keyboard (2.1.1), except those that `docs/accessibility.md` lists as an exception.

#### Scenario: Pointer actions covered
- **WHEN** the table of pointer actions in the keyboard help is checked against the actions of the diagram editor
- **THEN** each action has a key, a menu item or a command, or is a listed exception

### Requirement: Keys belong to the canvas
Keys of the diagram that use no Ctrl, Cmd or Alt SHALL act only while the canvas has focus (2.1.4). A key that acts on the canvas SHALL NOT also run a VS Code command.

#### Scenario: Keys in a text field
- **WHEN** the find box or an inline editor has focus and the user presses `+`
- **THEN** the character is typed and the view does not change

#### Scenario: No second effect
- **WHEN** a node with a quick handle on its left is selected and the user presses Alt+Left
- **THEN** the successor is created and VS Code does not navigate back

### Requirement: No keyboard trap
The user SHALL be able to leave the canvas with Tab and Shift+Tab (2.1.2).

#### Scenario: Leave the canvas
- **WHEN** the last item in the Tab order is selected and the user presses Tab
- **THEN** focus moves to the next control outside the canvas

### Requirement: Zoom and fit keys
With the canvas focused, `+` SHALL zoom in, `-` SHALL zoom out, `0` SHALL fit the diagram and `1` SHALL show it at 100%.

#### Scenario: Zoom keys
- **WHEN** the canvas has focus and the user presses `+`, `-`, `0` and `1` in turn
- **THEN** the view zooms in, zooms out, fits the diagram and shows 100%

### Requirement: Lines in the Tab order
Each line SHALL be in the Tab order after its source node. Home SHALL select the first item in the Tab order and End the last.

#### Scenario: Tab reaches a line
- **WHEN** a node with one outgoing line is selected and the user presses Tab
- **THEN** that line is selected

#### Scenario: Home
- **WHEN** the user presses Home on the canvas
- **THEN** the first item in the Tab order is selected

### Requirement: Names of lines
Each line SHALL have an accessible name that states its kind, its source, its target and its label (4.1.2).

#### Scenario: Named line
- **WHEN** the connection `radioLink` from `centre` to `units` is drawn
- **THEN** its accessible name contains "connection", "radioLink", "centre" and "units"

### Requirement: Context menu by keyboard
Shift+F10 and the Menu key SHALL open the context menu of the selected node or line, also when several items are selected.

#### Scenario: Menu of a line
- **WHEN** a line is selected and the user presses Shift+F10
- **THEN** the menu of that line opens

#### Scenario: Menu of several nodes
- **WHEN** three nodes are selected and the user presses Shift+F10
- **THEN** the menu opens with the align commands

### Requirement: Add to the selection by keyboard
Shift+Space SHALL let the user build a selection of several items: after it, Tab SHALL move to other items without changing the selection, and Shift+Space SHALL add or remove the item reached. A menu command SHALL do the same.

#### Scenario: Two chosen nodes
- **WHEN** node A is selected and the user presses Shift+Space, Tab until node B is reached, and Shift+Space
- **THEN** A and B are both selected

#### Scenario: Menu command
- **WHEN** the user does the same with "Add to Selection" from the context menu in place of Shift+Space
- **THEN** A and B are both selected

#### Scenario: End
- **WHEN** the user presses Escape while moving without selecting
- **THEN** the selection is kept and Tab selects again

### Requirement: The current item is visible
While Tab moves without selecting, the item reached SHALL be marked with a focus ring that differs from the mark of a selected item (2.4.7).

#### Scenario: Reached but not selected
- **WHEN** the user has moved to node B without adding it
- **THEN** B has the focus ring and not the selection mark

### Requirement: Place an element by keyboard
With a palette tool active, Enter SHALL place the element in the selected container, or in the diagram's root when nothing is selected.

#### Scenario: In a container
- **WHEN** the Part tool is active, a part definition is selected and the user presses Enter
- **THEN** the element is placed in that definition and its name editor opens

#### Scenario: Container cannot hold it
- **WHEN** the selected node is inherited and the user presses Enter with the Part tool active
- **THEN** nothing is written and the reason is shown

### Requirement: Connect two nodes by keyboard
With a connection tool active, Enter SHALL choose the selected node as the source and then, on another node, as the target.

#### Scenario: Connect
- **WHEN** the Connection tool is active and the user presses Enter on one node, Tab to another and Enter
- **THEN** the connection between those two nodes is written

#### Scenario: Cancel
- **WHEN** the user presses Escape after choosing the source
- **THEN** nothing is written

### Requirement: Alternatives to dragging
Every action that works by dragging SHALL also work without dragging (2.5.7), except those that `docs/accessibility.md` lists as an exception.

#### Scenario: Nest without dragging
- **WHEN** the user chooses "Nest Into…" from a node's menu, moves to a container with Tab and presses Enter
- **THEN** the declaration is moved into that container, as if it had been dropped there

### Requirement: Reconnect a line without dragging
The menu of a line SHALL offer to reconnect its source and its target by choosing another node with Tab and Enter.

#### Scenario: Reconnect target
- **WHEN** the user chooses "Reconnect Target" on a line, moves to another node with Tab and presses Enter
- **THEN** the line ends at that node, as one undo step

#### Scenario: Invalid target
- **WHEN** the node reached cannot be an end of the line and the user presses Enter
- **THEN** the line is unchanged and the reason is shown

### Requirement: Resize, bend and move labels without dragging
The menu SHALL offer Resize for a node, and Bend, Move Label and Resize Label for a line. Each SHALL start a mode in which the arrow keys change the item by one grid step, Enter keeps the result as one undo step and Escape restores the earlier state.

#### Scenario: Resize by keyboard
- **WHEN** the user chooses Resize from a node's menu, presses Arrow Right twice and Enter
- **THEN** the node is wider by two grid steps, and one Undo restores it

#### Scenario: Cancel a bend
- **WHEN** the user chooses Bend, presses an arrow key and then Escape
- **THEN** the route is as it was before

### Requirement: Announce the selection
When the selection changes in a webview that has focus, the webview SHALL announce the kind and name of the item, its position in the order and, for a node, its number of lines, without moving focus (4.1.3).

#### Scenario: Node selected with Tab
- **WHEN** the user selects a node with Tab
- **THEN** the announcement names its kind and name, "3 of 12" and its number of lines

#### Scenario: Selection made elsewhere
- **WHEN** the user selects an element in the model tree and an open diagram follows
- **THEN** the diagram announces nothing, because the tree already does

### Requirement: Announce results and refusals
The result of an edit, a refusal with its reason and every notice shown in a webview SHALL be announced without moving focus (4.1.3).

#### Scenario: Refusal announced
- **WHEN** an edit of an inherited feature is refused
- **THEN** the announcement gives the refusal and the reason, and focus stays where it was

#### Scenario: Notice with the panel hidden
- **WHEN** the Properties panel is hidden and an edit is refused
- **THEN** the notice is still visible and announced

### Requirement: Instructions on the canvas
The accessible description of the canvas SHALL name the main keys and how to open the full list.

#### Scenario: Focus enters the canvas
- **WHEN** the accessibility tree of the canvas is read
- **THEN** its description names Tab, Enter, Shift+F10 and `?`

### Requirement: Tutor callout
The tutor callout SHALL have an accessible name and its text SHALL be announced when it appears.

#### Scenario: Callout shown
- **WHEN** `sysml_ui_highlight` shows a callout
- **THEN** the callout has a name and its text is the last announcement

### Requirement: Last announcement for agents
`sysml_ui_state` SHALL report the last announcement of each open webview.

#### Scenario: Read after a selection
- **WHEN** a node is selected with Tab and an agent reads `sysml_ui_state`
- **THEN** the announcement text of that diagram is reported

### Requirement: Selection stays in view
When an item is selected from the keyboard, the model tree, the outline or Find, the diagram SHALL bring it into the part of the canvas that no panel covers (2.4.11), without marking the diagram changed.

#### Scenario: Tab to an off-screen node
- **WHEN** Tab selects a node outside the visible area that fits in it
- **THEN** the whole node is visible, not under the palette or the Properties panel, and the diagram is not marked changed

#### Scenario: Item already visible
- **WHEN** Tab selects a node that is wholly visible
- **THEN** the view does not move

### Requirement: Diagram outline
The editor SHALL offer a "Diagram Outline" view that lists the nodes of the shown diagram nested as drawn and, under each node, its lines with their other end. The shown diagram is the active one, or else the last active one that is still visible beside another editor.

#### Scenario: Content
- **WHEN** a diagram shows `engine` in `vehicle`, connected to `brakes` through port `p1`
- **THEN** `engine` is listed under `vehicle`, and under it a row says that it connects to `brakes` via port `p1`

#### Scenario: Unresolved node
- **WHEN** a node cannot be resolved against the model
- **THEN** the outline lists it as unresolved

#### Scenario: Diagram changes
- **WHEN** a node is added to the active diagram
- **THEN** the outline lists it without a manual refresh

### Requirement: Select from the outline
Activating a row of the outline SHALL select that node or line in the diagram and bring it into view.

#### Scenario: Line row
- **WHEN** the user activates a line row in the outline
- **THEN** that line is selected in the diagram and in view

### Requirement: Relationships in Properties
Below its fields, the diagram editor's Properties panel SHALL group the relationships of the selected element as Connected to, Flows, Typed by, Satisfies and Shown in, in this order.

#### Scenario: Groups
- **WHEN** the selected part has a connection, a type and satisfies a requirement
- **THEN** the groups Connected to, Typed by, Satisfies and Shown in are listed in this order, and no empty group is

#### Scenario: Row opens the other end
- **WHEN** the user activates a Satisfies row whose requirement is only on another diagram
- **THEN** that diagram opens with the requirement selected

### Requirement: No meaning by colour alone
The editors SHALL NOT convey meaning by colour alone (1.4.1).

#### Scenario: Status tint
- **WHEN** a requirement in the Document view has a status tint
- **THEN** the status is also available as text

### Requirement: Contrast
Text SHALL have a contrast of at least 4.5:1, and controls and drawn shapes at least 3:1, in the dark, light, high contrast dark and high contrast light theme kinds (1.4.3, 1.4.11). Items that the user has faded are exempt.

#### Scenario: Four theme kinds
- **WHEN** the editors are checked in the default theme of each kind
- **THEN** no contrast below these values is found

### Requirement: Target size
Every pointer target SHALL be at least 24 by 24 CSS px at 100% zoom, or have an equivalent control of that size (2.5.8).

#### Scenario: Resize handle
- **WHEN** a node is selected at 100% zoom
- **THEN** each resize handle responds within 24 by 24 px, or Resize is in the node's menu

### Requirement: Nest requirements without dragging
The Document view SHALL offer Nest and Un-nest for a requirement in its menu and by key.

#### Scenario: Nest by menu
- **WHEN** the user opens the menu of a requirement and chooses Nest
- **THEN** the requirement becomes the last child of the requirement above it at the same level

#### Scenario: Un-nest
- **WHEN** the user chooses Un-nest on a nested requirement
- **THEN** it follows its former parent at the parent's level

#### Scenario: Not possible
- **WHEN** no requirement stands above it at the same level
- **THEN** Nest is disabled

### Requirement: Focusable drag handle
The drag handle of a requirement SHALL be reachable by Tab, and Enter or Space on it SHALL open the requirement's menu.

#### Scenario: Handle by keyboard
- **WHEN** the user moves to the handle with Tab and presses Enter
- **THEN** the menu with Move up, Move down, Nest and Un-nest opens

### Requirement: Hide the panels
The palette and the Properties panel of the diagram editor SHALL each be hidden and shown by a toggle button and by a command.

#### Scenario: Hide and show the palette
- **WHEN** the user hides the palette and shows it again
- **THEN** the canvas under it is visible while it is hidden, and it returns with its earlier width

### Requirement: Resize the panels
The palette and the Properties panel SHALL each be resized by dragging their edge and by the arrow keys on that edge.

#### Scenario: Resize by keyboard
- **WHEN** the edge of the Properties panel has focus and the user presses an arrow key
- **THEN** its width changes and is stated by the control

### Requirement: Panel state is view state
The visibility and width of the panels SHALL NOT be written to the diagram file and SHALL NOT mark the diagram changed.

#### Scenario: Diagram stays clean
- **WHEN** the user hides a panel in a saved diagram
- **THEN** the diagram is not marked changed

### Requirement: Usable at 200% zoom
At 200% window zoom in a window 1280 px wide, at least 400 CSS px (TBR) of the canvas width SHALL be free of panels when a diagram is opened (1.4.4).

#### Scenario: Open at 200%
- **WHEN** a diagram is opened at 200% zoom in that window
- **THEN** at least 400 px of canvas width is uncovered and both toggle buttons are visible

### Requirement: Reduced motion
When the user asks for reduced motion, the editors SHALL NOT animate, at every window size.

#### Scenario: Reduced motion
- **WHEN** `prefers-reduced-motion` is set to reduce
- **THEN** no panel or view movement is animated

### Requirement: Loading message
A diagram whose first drawing takes longer than 160 ms (TBR) SHALL show "Laying out…" until it is drawn.

#### Scenario: Slow layout
- **WHEN** the first drawing takes 2 s
- **THEN** the message is shown and announced, and it disappears when the diagram is drawn

#### Scenario: Fast layout
- **WHEN** the first drawing takes less than the delay
- **THEN** no message is shown

### Requirement: Empty message
A diagram without nodes SHALL say how to add elements.

#### Scenario: Empty diagram
- **WHEN** a diagram with no nodes is opened
- **THEN** the message is shown and is in the accessibility tree

### Requirement: Keyboard shortcut list
The command "Diagram: Keyboard Shortcuts" and the key `?` SHALL show the keys of the diagram editor. A page in `docs/`, linked from the walkthrough, SHALL list the same keys.

#### Scenario: Open the list
- **WHEN** the canvas has focus and the user presses `?`
- **THEN** the list is shown and Escape returns focus to the canvas

#### Scenario: List and code agree
- **WHEN** a key is added to the diagram editor and not to the docs page
- **THEN** a test fails

### Requirement: Text alternative of an exported SVG
An exported SVG SHALL have an image role, a title that names the diagram and a description that gives its kind and its number of nodes and lines (1.1.1).

#### Scenario: SVG export
- **WHEN** a diagram is saved as SVG
- **THEN** its root element has the role, the title and the description

### Requirement: Text summary in the Markdown preview
A diagram in the Markdown preview SHALL have an accessible name with the diagram's name and kind, and a text summary with the content of the diagram outline.

#### Scenario: Preview
- **WHEN** a Markdown preview draws a diagram with a connection
- **THEN** the summary under it names the nodes and the connection

### Requirement: Rows of the Matrix view
The current row of the Matrix view SHALL be marked with a state that is valid for a table row, not with `aria-selected`.

#### Scenario: Selected row
- **WHEN** a row of the Matrix view is the current one
- **THEN** it has `aria-current` and no row has `aria-selected`

### Requirement: Announce the Matrix filter
When the filter of the Matrix view changes, the number of requirements shown SHALL be announced.

#### Scenario: Filter result
- **WHEN** the user filters the Matrix to requirements that are not satisfied
- **THEN** the announcement gives the number of requirements shown

### Requirement: Automated accessibility checks
The integration suite SHALL check the diagram editor, the requirements editor (Document and Matrix), the Properties view and the Markdown preview with an accessibility checker in the four theme kinds, and SHALL fail on a serious or critical violation that `docs/accessibility.md` does not list.

#### Scenario: New violation
- **WHEN** a button without a name is added to the diagram editor
- **THEN** the suite fails and names the rule and the element

### Requirement: Names and announcements are tested directly
Names of nodes and lines, and the announcements, SHALL have their own tests, because a checker cannot judge a drawn canvas.

#### Scenario: Line without a name
- **WHEN** a change removes the accessible name of lines
- **THEN** a test fails

### Requirement: Keyboard-only scenario
The integration suite SHALL include a scenario that opens a diagram, selects a node and a line, places an element, connects two nodes, opens an inside and goes up, without a pointer event.

#### Scenario: Runs without a pointer
- **WHEN** the scenario runs
- **THEN** each step succeeds with key events only

### Requirement: Screen reader record
`docs/accessibility.md` SHALL record how the editors behave with NVDA on Windows and Orca on Linux, with the versions and the date. A statement about a screen reader that nobody has tested SHALL be marked TBR.

#### Scenario: Untested claim
- **WHEN** a document says how a screen reader announces a control and it was not tested
- **THEN** the statement is marked TBR

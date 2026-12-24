# diagram-editor Specification

## Purpose
The webview diagram editor: viewing, laying out, authoring, and editing diagrams of the model.

## Requirements

### Requirement: Diagram editor opens diagram files
Opening a `.sysmld` file SHALL open it in a graphical custom editor inside VS Code, which renders its referenced elements using live data from the SysML model. The editor SHALL participate in VS Code's dirty state, save, revert, undo, and redo.

#### Scenario: Open diagram
- **WHEN** the user opens `vehicle.sysmld`
- **THEN** a graphical editor tab shows the stored nodes and edges, labeled with current names and types from the model

### Requirement: Supported diagram kinds
The editor SHALL support at minimum: a General View (definitions, usages, and specialization/composition/typing relationships), an Interconnection View (parts, ports, and connections nested within a part), and a Requirements View (requirements with satisfy, verify, and derivation relationships). Notation SHALL follow the SysML v2 graphical notation for the supported element kinds (compartmented boxes, kind keyword in guillemets, port squares on borders).

#### Scenario: Interconnection View
- **WHEN** an Interconnection View of part `vehicle` is open
- **THEN** nested parts render inside `vehicle`, ports render on their owner's border, and connections render as edges between ports

### Requirement: Layout editing
The user SHALL be able to select (single and multi), move, resize, and auto-lay-out nodes, route edges, and pan and zoom. Layout edits SHALL modify only the diagram file.

#### Scenario: Resize node
- **WHEN** the user resizes a node
- **THEN** the new size persists after save and reopen, and no `.sysml` file changes

### Requirement: Add existing elements
The user SHALL be able to add existing model elements to a diagram by dragging from the tree view onto the diagram or by "Add to Diagram" in the tree's context menu, without changing the model. The diagram toolbar SHALL NOT have a "Show Element…" button.

#### Scenario: Drag from tree
- **WHEN** the user drags part def `Wheel` from the tree onto a diagram of any kind
- **THEN** a `Wheel` node appears at the pointer and only the diagram file changes

#### Scenario: No Show Element button
- **WHEN** the user opens a diagram
- **THEN** the toolbar has no "Show Element…" button

### Requirement: Remove from diagram
The user SHALL be able to remove an element from a diagram without changing the model. The Delete key SHALL perform this action.

#### Scenario: Remove from diagram
- **WHEN** the user chooses "Remove from Diagram" on `engine`
- **THEN** the node is removed from the diagram and the `.sysml` file is unchanged

### Requirement: Theme and accessibility
The editor SHALL use VS Code theme colors, support light, dark, and high-contrast themes, and support keyboard operation for selection and removal. Accessibility requirements beyond these, including the WCAG 2.2 AA target, are in the `accessibility` capability.

#### Scenario: Keyboard delete
- **WHEN** a node is selected and the user presses Delete
- **THEN** "Remove from Diagram" is performed

### Requirement: Auto-layout of the selection
When nodes are selected, Auto-layout SHALL arrange only the selected nodes and the lines between them; unselected nodes SHALL keep their positions, and lines joining a selected and an unselected node SHALL be re-routed. With nothing selected, Auto-layout SHALL arrange the whole diagram.

#### Scenario: Selected nodes only
- **WHEN** three of eight nodes are selected and the user runs Auto-layout
- **THEN** only those three nodes move, keeping their group near its previous position without overlapping unselected nodes, and the other five nodes stay where they were

### Requirement: Dragging lines
Every drawn line with a stored route (for example transitions, successions, flows, connections, satisfy and verify), but not derived lines (composition, typing) or sequence messages, SHALL be adjustable as an orthogonal route, following draw.io conventions. Route changes are layout: they SHALL change only the diagram file and are saved when the user saves the diagram.

#### Scenario: Drag a segment
- **WHEN** the user drags a segment of a line
- **THEN** the segment moves perpendicular to its direction, the adjacent segments stretch to stay orthogonal, and the line stays attached to the borders of its two nodes

#### Scenario: Drag beyond a node
- **WHEN** the user drags an end segment past the edge of the node it connects to
- **THEN** bend points are added so the route goes around the node and still meets its border orthogonally

#### Scenario: Add a bend point
- **WHEN** the user double-clicks on a line, or drags the handle shown at the middle of a segment
- **THEN** a bend point is added there and the route stays orthogonal

#### Scenario: Node moved: the user's route keeps its bends and stays attached
- **WHEN** an end node of a line with a user-shaped route is moved or resized
- **THEN** the route keeps its bends and stays attached: only its end segments are adjusted to meet the node's border orthogonally, and a computed route replaces it only when no valid adjusted route exists

#### Scenario: Remove bend points
- **WHEN** the user drags a segment back into line with its neighbours so that two consecutive segments are collinear
- **THEN** the redundant bend points are removed

### Requirement: Adjustable labels
Labels drawn on lines (names, guards, triggers, effects, keywords such as `«include»`) SHALL be movable and resizable by dragging a handle, and SHALL wrap their text within their width by default. Right-clicking a label handle SHALL offer "Reset Position and Size" and a "Wrap Text" check toggle.

#### Scenario: Label layout is stored as layout
- **WHEN** the user moves, resizes or changes wrapping of a label
- **THEN** only the diagram file changes, the change is saved when the user saves the diagram, and the label's text still comes from the model

#### Scenario: Move and resize a label
- **WHEN** the user drags a transition's label away from the line and widens it
- **THEN** the label stays at the new place and size relative to its line when the line or its nodes move, and after save and reopen

#### Scenario: Reset a label
- **WHEN** the user right-clicks the label's handle and chooses "Reset Position and Size"
- **THEN** the label returns to its computed place and size

#### Scenario: A label is read as the name of its own line only (#1014)
- **WHEN** a diagram has parallel lines whose labels cannot stand beside their lines clearly nearer to them than to any other line
- **THEN** each label stands, in this order, beside its own line and clearly nearer to it than to any other; else on its own line, which the label's background interrupts, where it covers no other line, label or line end, moved sideways on an upright stretch where that keeps it off the lines beside it; else there wrapped after the colon; else on its own line where it covers the least
- **AND** no label stands on a node or nearer to another line than to its own, and a place the user gave a label stays

#### Scenario: Room for the labels of parallel lines (#1014)
- **WHEN** a layout places two nodes that face each other with two or more labelled lines between them
- **THEN** the gap between the nodes is long enough for the labels one above the other, or for the widest label where the lines run sideways
- **AND** two loops on one side of a node stand one above the other, each with its label, where the node is tall enough

#### Scenario: Nothing outside the frame (#1014)
- **WHEN** a line or label of the diagram lies outside the boxes of the nodes
- **THEN** the frame and the picture export contain it

#### Scenario: Turn wrapping off
- **WHEN** the user right-clicks the label's handle and unchecks "Wrap Text"
- **THEN** the label shows its text on one line, ignoring its width

### Requirement: Add elements from palette
The editor SHALL provide a palette of element and relationship kinds valid for the diagram kind. Creating an element from the palette SHALL create the corresponding SysML element in the model (owned by the element the user dropped it into, or the diagram's root element) and place it on the diagram.

#### Scenario: Add part to a part def
- **WHEN** the user drags "Part" from the palette into part def `Vehicle` and names it `engine`
- **THEN** `part engine;` is inserted inside `Vehicle`'s body in the `.sysml` file, and a node for `engine` appears inside `Vehicle` on the diagram

#### Scenario: Add connection
- **WHEN** the user draws a connection between ports `engine.drive` and `transmission.input`
- **THEN** a `connect engine.drive to transmission.input;` declaration is added to the common owner, and an edge appears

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

### Requirement: Inline and property editing
The user SHALL be able to rename elements inline on the diagram and edit common properties (name, short name, type, multiplicity, documentation) in a properties panel; these edits SHALL modify the SysML text.

#### Scenario: Change type
- **WHEN** the user sets the type of `engine` to `Engine` in the properties panel
- **THEN** the declaration becomes `part engine : Engine;`

### Requirement: Inherited features are read-only
When a diagram shows a feature that a usage inherits from its definition, the feature SHALL be drawn as inherited and SHALL NOT be deleted, renamed, or retyped from that usage, by a person or by an agent. The refusal SHALL offer navigation to the definition. Adding a feature inside a usage SHALL add it to that usage only and SHALL NOT change the definition.

#### Scenario: Delete refused
- **WHEN** `part vehicle1 : Vehicle` shows `engine`, which is declared in `Vehicle`, and the user chooses "Delete from Model" on it
- **THEN** nothing is deleted, and a message explains that `engine` is inherited from `Vehicle` and offers "Go to Definition"

#### Scenario: Add goes to the usage
- **WHEN** the user drags "Part" from the palette into `vehicle1` and names it `battery`
- **THEN** `part battery;` is added inside the body of `vehicle1`, `Vehicle` is unchanged, and other usages of `Vehicle` do not show `battery`

#### Scenario: Agent edit refused
- **WHEN** an agent calls delete-element on the inherited `engine` of `vehicle1`
- **THEN** the tool returns an error naming the definition that declares it, and no file changes

### Requirement: Requirement relationships on diagrams
The Requirements View palette SHALL offer satisfy, verify, and derivation relationships, and drawing one SHALL produce the same text as the requirements editor.

#### Scenario: Draw derivation
- **WHEN** the user draws a derivation edge from `massLimit` to `chassisMass` on a Requirements View
- **THEN** a `#derivation connection` is added to the model and the edge appears

### Requirement: Action Flow View
The editor SHALL support an Action Flow View that shows the actions nested in an action, their successions and control nodes (start, done, fork, join, decide, merge), and the flows between their parameters, in SysML v2 graphical notation.

#### Scenario: Succession
- **WHEN** an Action Flow View of an action containing `first start; then action provide; then action deliver;` is open
- **THEN** `provide` and `deliver` are shown as action nodes connected in that order, starting from the start node

#### Scenario: Decision
- **WHEN** the action contains a `decide` node with guarded successions
- **THEN** the decision node is shown with one outgoing edge per branch, labeled with its guard

### Requirement: Steps performed by parts of the action
A new Action Flow View SHALL hold, besides the actions that its root owns, the actions that part usages owned by the root perform, at any depth of part usages, and SHALL place them in the frame of the root with its control nodes, start and done. The same SHALL hold for each action shown in the view that has steps of its own. The performers may be parts, items, actors or occurrences, also as references. Actions performed by a part that the root does not own, and actions that are declared in the definition of a part, SHALL NOT be added by default, and SHALL stand outside the frame of the root when they are listed. An Action Flow View that the editor makes with inherited members SHALL also hold the actions that inherited part usages perform. Diagrams that are stored SHALL NOT get these actions by themselves.

#### Scenario: Performers inside the action
- **WHEN** an Action Flow View is created for an action that owns `part user { perform action press; }` and `part host { perform action save; }`
- **THEN** `press` and `save` stand in the frame of the action, and each is in the lane of its part

#### Scenario: Part in a part
- **WHEN** a part usage inside a part usage of the action performs `scan`
- **THEN** `scan` stands in the frame of the action

#### Scenario: Part beside the action
- **WHEN** a step `open` of a part that the owner of the action holds is listed for the view
- **THEN** `open` stands outside the frame of the action

### Requirement: Flows between steps
An Action Flow View SHALL draw a `flow`, a `succession flow` and a `message` whose ends are steps of the action, or features of these steps, from step to step or from pin to pin, with the item as label. An end that goes through the part usages of the action to an action they own (`user.press`) SHALL be read as that step. A `succession flow` SHALL be a line kind of its own, `succession-flow`; how the two kinds look is said in "Labels of lines keep off boxes and their text". `lines` and `exclude-lines` of a diagram list SHALL treat `flow` and `succession-flow` as two kinds. A `flow` or a `succession flow` between the same two steps as a succession SHALL be drawn on the line of the succession, unless the user routed it. The ends of a `succession flow` SHALL be movable by the same rules as those of a flow.

#### Scenario: Flow between performed steps
- **WHEN** the action holds `flow click of Click from user.press to host.save;`
- **THEN** a solid line labelled `click : Click` runs from `press` to `save`

#### Scenario: Succession and succession flow of one pair
- **WHEN** the action holds `first a then b;` and `succession flow of Item from a to b;`
- **THEN** one dashed line with the label `Item` is drawn from `a` to `b`

#### Scenario: Plain flows left out
- **WHEN** a diagram list has `exclude-lines = ["flow"]` for the view
- **THEN** its flows are left out and its succession flows are drawn

#### Scenario: Move the end of a succession flow
- **WHEN** the user drags the end of a succession flow onto a fork
- **THEN** the move is refused, because flows connect features and not control nodes

### Requirement: State Transition View
The editor SHALL support a State Transition View that shows the states nested in a state, their entry, do, and exit actions, and the transitions between them labeled with trigger, guard, and effect.

#### Scenario: Transition
- **WHEN** a State Transition View of a state containing `transition off_to_on first off accept TurnOn then on;` is open
- **THEN** `off` and `on` are shown as state nodes joined by an edge labeled `TurnOn`

#### Scenario: Nested states
- **WHEN** a state contains nested states
- **THEN** the nested states are drawn inside their owner

### Requirement: Sequence View
The editor SHALL support a Sequence View that shows the parts taking part in an interaction as lifelines and the messages between them in time order.

#### Scenario: Messages in order
- **WHEN** a Sequence View of an occurrence containing two `message` usages ordered by succession is open
- **THEN** each participating part is a lifeline, and the two messages are drawn as arrows between lifelines, the earlier one above the later one

### Requirement: Use cases in the General View
The General View SHALL show use case definitions and usages, their subject and actors, and include relationships, in SysML v2 graphical notation.

#### Scenario: Use case with actor
- **WHEN** a General View shows a use case that declares `actor driver : Driver;`
- **THEN** the use case and the actor are shown, connected to each other

### Requirement: Edit actions from the Action Flow View
The Action Flow View SHALL provide a palette to add actions and control nodes and to draw successions between them, and SHALL allow deleting them from the model. Each edit SHALL be written to the SysML text under the model-synchronization rules.

#### Scenario: Add action
- **WHEN** the user drags "Action" from the palette into action `deliverOrder` and names it `pack`
- **THEN** `action pack;` is inserted in the body of `deliverOrder` and a `pack` node appears

#### Scenario: Draw succession
- **WHEN** the user draws a succession from `pack` to `ship`
- **THEN** `first pack then ship;` is added to the owning action and the edge appears

### Requirement: Edit states from the State Transition View
The State Transition View SHALL provide a palette to add states and to draw transitions between them, SHALL allow editing a transition's trigger, guard, and effect as text in the properties panel, and SHALL allow deleting states and transitions from the model.

#### Scenario: Add state
- **WHEN** the user drags "State" from the palette into state `operating` and names it `idle`
- **THEN** `state idle;` is inserted in the body of `operating` and an `idle` node appears

#### Scenario: Draw transition
- **WHEN** the user draws a transition from `off` to `on` and enters trigger `TurnOn`
- **THEN** a transition declaration `first off accept TurnOn then on` is added to the owning state and the labeled edge appears

#### Scenario: Invalid guard text
- **WHEN** the user enters guard text that is not a valid expression
- **THEN** the edit is refused with the syntax error, and the text is unchanged

### Requirement: Edit messages from the Sequence View
The Sequence View SHALL allow adding a message between two lifelines and deleting a message from the model. The vertical order of messages SHALL always reflect the model's time order.

#### Scenario: Add message
- **WHEN** the user draws a message from lifeline `driver` to lifeline `vehicle`
- **THEN** a `message` declaration from `driver` to `vehicle` is added to the interaction, ordered after the existing messages, and the arrow appears below them

#### Scenario: Time order is not editable by dragging
- **WHEN** the user drags a message above an earlier message
- **THEN** the message returns to its position in time order and no file changes

### Requirement: Layout of behaviour diagrams
In the Action Flow, State Transition, and Sequence views the user SHALL be able to arrange nodes, add existing elements, and remove elements from the diagram without changing the model, as in the other diagram kinds.

#### Scenario: Move a state
- **WHEN** the user moves a state node and saves
- **THEN** only the `.sysmld` file changes

### Requirement: Segment drag routes around nodes
Dragging a line segment past a node SHALL route the line around the side of that node and keep it orthogonal. This is a layout edit, saved with the diagram.

#### Scenario: Drag past a state
- **WHEN** the user drags the horizontal segment of `test` to `Packaged` below `test`
- **THEN** the route goes around the side of `test` and does not reset to the computed route

### Requirement: Bend drag flips the corner
Dragging a bend SHALL move the corner to the pointer, move its two adjacent segments with it, and flip the corner when the pointer crosses to the other side. The route SHALL stay a simple orthogonal path attached to the node border. This is a layout edit.

#### Scenario: Corner beside the end node
- **WHEN** the user drags the lower-left corner down and right beside `test`
- **THEN** the route has no extra segments, does not cross itself, and leaves `test` from the nearer side

### Requirement: No flicker on release
After a drag of a line, node, or label is released, the preview SHALL stay drawn until the host confirms or rejects the edit. On rejection the last committed state SHALL be restored.

#### Scenario: Release a line drag
- **WHEN** the user releases a dragged line
- **THEN** the old route is never drawn again between release and confirmation

### Requirement: Click a label selects its line
A click on a label's drawn text box SHALL select the label's line and show the label handles at once. Only the enlarged handle area SHALL need the line to be selected. Labels SHALL be drawn above nodes.

#### Scenario: Resize in one go
- **WHEN** the user clicks the label of an unselected transition and then resizes it
- **THEN** the label is selected by the first click and resized without selecting the line first

### Requirement: Selected line highlight
A selected line SHALL be drawn with a wide translucent stroke in the selection colour behind it, in light, dark, and high-contrast themes. Handles SHALL stay above the highlight.

#### Scenario: Select a straight line
- **WHEN** the user selects a straight transition
- **THEN** a highlight runs along the whole line

### Requirement: Labels do not overlap after Auto-layout
Auto-layout SHALL wrap each label to a default width, reserve space for it, give each self-transition its own loop, and place each label beside its own loop or segment. The number of labels overlapping other labels SHALL be 0.

#### Scenario: Many self-transitions
- **WHEN** the user runs Auto-layout on a state with many self-transitions that have long labels
- **THEN** no two labels overlap and no label runs past the frame

### Requirement: Transitions between nested states
Drawing a transition or succession SHALL work when an end is a state or action nested below the owner. The text SHALL use a dotted path and the owner SHALL be the nearest common ancestor. When an end is unreachable the message SHALL say why. This is a model edit, saved at once.

#### Scenario: Nested end
- **WHEN** the user draws a transition from `idle` to `operating.high`
- **THEN** `transition first idle then operating.high;` is written and no "out of date" message is shown

#### Scenario: Unnamed control node
- **WHEN** the user draws a succession from an action to an unnamed `fork`, `join`, `decide` or `merge`
- **THEN** the node is named with the next free name of its kind in its owner (`fork;` becomes `fork fork1;`, keeping the statements and comments after it) and the succession is written with that name, as one edit and one undo step, and the node stays drawn in place; where naming is impossible the message says why

#### Scenario: Unreachable end
- **WHEN** an end cannot be reached from the owner
- **THEN** the message names the end and the reason

### Requirement: Directed features
The model SHALL record the direction of `in`, `out`, and `inout` features. Compartments SHALL show them as "parameters" with the direction.

#### Scenario: Directed feature compartment
- **WHEN** a part definition has `in scanCommand : ShipCommand;`
- **THEN** its "parameters" compartment shows `in scanCommand : ShipCommand`

### Requirement: Diagram root rules
"New Diagram…" SHALL offer only the kinds that fit the root: Interconnection needs a part, item, interface, or connection definition or usage. Opening a diagram with an invalid root SHALL show a message with the actions "Change root" and "Convert to General".

#### Scenario: Package root
- **WHEN** the user opens an Interconnection diagram rooted at a package
- **THEN** a message explains that it needs a part definition or usage, with "Change root" and "Convert to General"

#### Scenario: Kind choice
- **WHEN** the user runs "New Diagram…" on a package
- **THEN** Interconnection is not offered

### Requirement: Fit on first open
A diagram with no stored view SHALL be fitted to the window on open. A stored zoom and pan SHALL be kept.

#### Scenario: New diagram
- **WHEN** the user opens a diagram with no stored view
- **THEN** all content is visible and centered

### Requirement: Canvas focus indicator
The canvas SHALL NOT show a focus border on mouse focus. Keyboard focus SHALL show a thin inset line that does not look like a selection. The requirements editor SHALL be checked for the same border.

#### Scenario: Click the canvas
- **WHEN** the user clicks the canvas
- **THEN** no blue border is drawn

### Requirement: Less detail when zoomed out
Below the zoom at which names would be smaller than about 7 px on screen (TBR), a diagram SHALL hide compartments, documentation and line and pin labels, and SHALL draw the names larger inside the same boxes. This SHALL change neither the file, nor the layout, nor exported images. The View menu and the setting `sysml.diagram.zoomDetail` SHALL switch it off.

#### Scenario: See the whole of a large diagram
- **WHEN** the user fits a diagram of 30 parts into the window and the names would be smaller than 7 px
- **THEN** the boxes show enlarged names without compartments, and a name that is cut shows in full in its tooltip

#### Scenario: Save while zoomed out
- **WHEN** the user saves the diagram in that state
- **THEN** the file is the same as when saved at full zoom

### Requirement: Focus on the selected element
With "Focus on Selected Element" switched on in the View menu, the selected elements, their lines and the elements at the other ends SHALL stay as drawn, with their owners up to the frame, and all others SHALL be dimmed. In the high contrast themes nothing SHALL be dimmed and what stays SHALL get a thicker outline. This SHALL be view state that is not saved in the file.

#### Scenario: Follow the lines of one part
- **WHEN** focus is on and the user selects a part with two connections
- **THEN** the part, both lines and both connected parts stay as drawn and the rest is dimmed

#### Scenario: Nothing selected
- **WHEN** focus is on and nothing is selected
- **THEN** nothing is dimmed

### Requirement: Wheel zoom speed
The wheel zoom per step SHALL be 1.5 times the earlier exponent, symmetric for zoom in and out. Toolbar zoom steps and panning speed SHALL not change.

#### Scenario: Zoom in and out
- **WHEN** the user scrolls one step in and one step out
- **THEN** the zoom returns to its start value

### Requirement: Arrow keys pan
When the canvas has focus and nothing is selected, the arrow keys SHALL pan the view by 40 px per press (larger with Shift), repeating while held. With a selection, arrow keys SHALL nudge as before. Escape SHALL clear the selection. Panning SHALL NOT happen while a text input has focus. Panning is a view change, not saved as a model edit.

#### Scenario: Pan with nothing selected
- **WHEN** the user presses the left arrow with nothing selected
- **THEN** the view pans 40 px

#### Scenario: Nudge with selection
- **WHEN** a node is selected and the user presses an arrow key
- **THEN** the node is nudged and the view does not pan

### Requirement: Ghost line for connection tools
Every connection tool SHALL show a dashed orthogonal preview with an arrowhead from the source to the pointer, highlight a valid target and snap to its border, show the not-allowed cursor over an invalid target, and cancel on Escape or right-click. The preview is on screen only.

#### Scenario: Valid target
- **WHEN** the user starts a succession and moves over a valid action
- **THEN** that action is highlighted and the preview snaps to its border

#### Scenario: Cancel
- **WHEN** the user presses Escape while connecting
- **THEN** the preview is removed and nothing is written

### Requirement: Quick-connect handles
A state or an Action Flow node SHALL show a small box at the middle of each side while it is the one selected node, by mouse or keyboard, wherever the pointer is; the pointer over another node SHALL show nothing, and a press on a node that is not selected SHALL select it and never start a line. No handles SHALL show with several nodes, a line, a compartment row, the frame or a group selected, while a palette tool is active, or when quick handles are off. A handle and a resize handle of the same node SHALL stay apart, and a press SHALL reach the one it is on, also when zoomed out. On a selected lifeline the handle SHALL follow the pointer's height while the pointer is over the lifeline. Dragging from one SHALL start a connection leaving from that side with the ghost line. Dropping on a node SHALL write the transition or succession like the palette tool. This is a model edit, saved at once.

#### Scenario: Handle to another state
- **WHEN** the user drags from the right handle of `idle` onto `running`
- **THEN** `transition first idle then running;` is written and the route leaves from the right side

### Requirement: Lines to empty space
Releasing a connection over empty canvas SHALL cancel it, except that a succession and a transition SHALL keep the ghost line and show a quick bar at its end with the node kinds valid for the diagram and line. Choosing one SHALL create the node and the line as one model edit and one undo step. Escape or a click elsewhere SHALL cancel. A line without a target SHALL never be written.

#### Scenario: Message to empty space
- **WHEN** the user releases a message drawn from a lifeline's handle over empty canvas
- **THEN** a list asks which part to add as a lifeline, and the message to it is written

#### Scenario: Action Flow succession
- **WHEN** the user releases a succession over empty canvas and chooses Fork
- **THEN** the fork and the succession to it are written together

#### Scenario: Cancel
- **WHEN** the user presses Escape with the quick bar open
- **THEN** nothing is written

### Requirement: Reconnect line ends
A selected line SHALL show a handle at each end. Dragging one SHALL show the ghost line and highlight valid targets. Dropping on a valid node SHALL rewrite that end in the text and keep the rest of the statement. Dropping on empty canvas or an invalid node SHALL snap back. This is a model edit, saved at once.

#### Scenario: Retarget a succession
- **WHEN** the user drags the target end of `detectThreat` to `engageDefenses` onto a fork
- **THEN** the `then` target is rewritten and the rest of the statement is unchanged

#### Scenario: Flow to a fork
- **WHEN** the user drags an item flow end onto a fork
- **THEN** the not-allowed cursor shows a tooltip saying flows connect features

### Requirement: Palette ghost and inline naming
Choosing a palette tool SHALL show a ghost with a default name following the pointer. Clicking the canvas SHALL place it and open an inline input with the name selected. Enter or a click elsewhere SHALL write the element with the typed name as one model edit saved at once. Escape SHALL cancel and write nothing. The quick input box SHALL NOT be used. Unnamed elements (Fork, Join, Decide, Merge) SHALL be placed without the input. Name errors SHALL show under the input.

#### Scenario: Place a state
- **WHEN** the user picks State, clicks the canvas, types `idle`, and presses Enter
- **THEN** `state idle;` is written in the owner

#### Scenario: Duplicate name
- **WHEN** the typed name already exists in the owner
- **THEN** an error shows under the input and nothing is written

#### Scenario: Escape
- **WHEN** the user presses Escape in the input
- **THEN** nothing is written and the ghost is removed

### Requirement: Inline rename
Double-clicking an element's name SHALL open an inline input with the name selected. Enter or a click outside SHALL save a model rename with references updated; Escape SHALL cancel. Inherited elements SHALL NOT offer the input and SHALL have a tooltip saying why.

#### Scenario: Click outside saves
- **WHEN** the user edits the name and clicks outside
- **THEN** the rename is saved

### Requirement: Show documentation on nodes
A node SHALL show the first `doc` of its element in a description area below the name, wrapped and clipped with an ellipsis, with the full text in the tooltip. Inherited elements are read-only.

#### Scenario: Long doc
- **WHEN** a doc is longer than the node
- **THEN** it is clipped with an ellipsis and the tooltip shows the full text

### Requirement: Edit documentation inline
Double-clicking the description SHALL open a multi-line inline input: Enter or a click outside saves, Shift+Enter adds a line, Escape cancels. Saving SHALL rewrite or add the `doc` comment (model edit, saved at once); an empty result removes it; `*/` is stored as `*\/`. Elements without a doc SHALL have "Add Description" in the context menu. A per-diagram toggle SHALL show or hide descriptions, stored as diagram style (layout edit).

#### Scenario: Edit a doc
- **WHEN** the user double-clicks the description, types text, and presses Enter
- **THEN** the element's `doc /* … */` has the new text

#### Scenario: Empty removes
- **WHEN** the user clears the text and presses Enter
- **THEN** the `doc` is removed

#### Scenario: Hide descriptions
- **WHEN** the user turns the toggle off
- **THEN** descriptions are hidden, the `.sysml` file is unchanged, and the diagram is marked changed

### Requirement: Nest by dropping
Dropping a state, action, or part onto a node of a kind that can own it SHALL move its declaration into that node (model edit, saved at once, undoable), only after a deliberate drop. Moving a node out SHALL move it one level up, to its parent's owner. References SHALL be rewritten to still resolve or the move SHALL be refused with a reason. Inherited elements SHALL NOT be movable from a usage.

#### Scenario: Nest a state
- **WHEN** the user drops `test` onto the state `big`
- **THEN** the declaration of `test` is inside `big` and moving `big` moves `test`

#### Scenario: Deliberate drop
- **WHEN** the pointer is at least 12 px inside the target and the target has been highlighted for 400 ms
- **THEN** the drop nests, and the highlight appeared only then

#### Scenario: Move out
- **WHEN** the whole box of a nested node ends outside its parent (a small overshoot stays a clamped layout move)
- **THEN** the declaration moves to the parent's owner, or the move is refused when there is none

#### Scenario: Edge of a sibling
- **WHEN** the user releases a state with the pointer within 12 px of another state's border, or before the target has been highlighted for 400 ms
- **THEN** nothing is nested and the move is a layout edit

#### Scenario: Refused move
- **WHEN** a reference cannot be rewritten
- **THEN** the move is refused and the message gives the reason

### Requirement: Parameter pins
In Action Flow, an action's directed features (own and inherited) SHALL be drawn as pins on its border, inputs left or top and outputs right or bottom, labelled with the name and with the type in the tooltip. Item flows SHALL connect pin to pin with the item type as label. New and reconnected flows SHALL be able to target a pin and write the dotted feature path. Pins SHALL be placed by ELK as ports and be slidable along the border (layout edit). Inherited pins SHALL be read-only.

#### Scenario: Pin to pin flow
- **WHEN** the user drags a flow from pin `scanReport` of `detectThreat` to pin `report` of `engageDefenses`
- **THEN** `flow from detectThreat.scanReport to engageDefenses.report;` is written

#### Scenario: Slide a pin
- **WHEN** the user slides a pin along the border
- **THEN** only the diagram changes

### Requirement: Show and hide parts and ports
A node command SHALL list the direct parts and ports of the selected element, own and inherited, with a tick for each one drawn. Ticking adds the node and its lines; unticking removes only the node and its lines from the diagram. This is a layout edit; the model text SHALL NOT change.

#### Scenario: Show ports
- **WHEN** the user selects `Frigate`, opens Show/Hide Parts and Ports and ticks `radarPort`
- **THEN** `radarPort` is drawn on the border of `Frigate` and the `.sysml` text is unchanged

#### Scenario: Hide a part
- **WHEN** the user unticks `engine`
- **THEN** `engine` and its lines leave the diagram and stay in the model

### Requirement: Display related elements
A node command SHALL ask for relation kinds among those present for the selected element (connections, flows, specialization, typing, satisfy, verify, derivation, ownership) and add the related nodes and lines not yet drawn, laid out near the source. This is a layout edit.

#### Scenario: Pick a kind
- **WHEN** the user chooses Display Related Elements on `Frigate` and picks only specialization
- **THEN** its general and specific definitions and the lines between them are added

#### Scenario: Nothing to add
- **WHEN** every related element is already drawn
- **THEN** a message says so and nothing changes

### Requirement: Copy and paste nodes
Copy SHALL put references to the selected nodes and the lines among them on a clipboard shared by all open diagrams; paste SHALL add nodes for the same elements, offset from the copied position, skipping elements already drawn. Pasting SHALL NOT create model elements. Paste into a diagram whose kind cannot show an element SHALL skip it and report how many.

#### Scenario: Copy to another diagram
- **WHEN** the user copies two nodes in diagram A and pastes in diagram B
- **THEN** B shows nodes for the same two elements and the model is unchanged

#### Scenario: Already drawn
- **WHEN** the user pastes into a diagram that already shows one of them
- **THEN** only the missing one is added

### Requirement: Align and distribute
With two or more nodes selected, commands SHALL align left, right, top, bottom, centre and middle, and distribute horizontally and vertically (three or more). Nodes inside a selected parent SHALL move with it. This is a layout edit and one undo step.

#### Scenario: Align left
- **WHEN** the user selects three nodes and chooses Align Left
- **THEN** their left edges equal the leftmost edge

#### Scenario: Distribute needs three
- **WHEN** two nodes are selected
- **THEN** the node menu does not offer the distribute commands

### Requirement: Compartment visibility
A node with attribute, port, part, or doc compartments SHALL offer a menu to show or hide each compartment. The choice is diagram style, held in memory until the diagram is saved; hidden compartments SHALL shrink the node. Inherited features follow the same rule.

#### Scenario: Hide attributes
- **WHEN** the user hides the attributes compartment of `Frigate`
- **THEN** the compartment is gone, the node is smaller, and the model text is unchanged

### Requirement: Legend
A diagram SHALL offer a toggle for a legend listing each node kind and line kind currently drawn with its symbol. The legend SHALL update as content changes and SHALL appear in image exports. The toggle is diagram style.

#### Scenario: Show legend
- **WHEN** the user turns the legend on in a diagram with parts and connections
- **THEN** a box lists Part and Connection with their symbols

### Requirement: Aspects
The user SHALL be able to save the currently drawn nodes as a named aspect of the diagram, apply an aspect, and delete one. Applying an aspect SHALL hide the nodes not in it; clearing SHALL show all again. Aspects are diagram style and never change the model.

#### Scenario: Apply
- **WHEN** an aspect `Power` lists three nodes and the user applies it
- **THEN** only those nodes and the lines among them are drawn

#### Scenario: Clear
- **WHEN** the user clears the aspect
- **THEN** every node is drawn again

### Requirement: Specialization and dependency tools
The general diagram SHALL offer relationship tools for specialization and dependency, with the click-source-then-target flow and the ghost line. Each SHALL write the language text (`:>` on the source, or a `dependency` statement) as a model edit saved at once, and draw the line. Invalid pairs (kind mismatch, cycle, inherited source) SHALL be refused with a reason.

#### Scenario: Specialize
- **WHEN** the user connects part def `Frigate` to part def `Ship` with the specialization tool
- **THEN** `part def Frigate :> Ship` is written and a specialization line is drawn

#### Scenario: Cycle
- **WHEN** the user connects `Ship` to `Frigate` after that
- **THEN** nothing is written and a reason is shown

### Requirement: Diagram navigation history
Each editor group SHALL keep a back and forward history of the diagrams opened in it, with commands and title buttons. Back reopens the previous diagram in the same group; opening a new diagram clears forward entries. A diagram whose file is gone SHALL be skipped.

#### Scenario: Back and forward
- **WHEN** the user opens diagram A, then B in the same editor group, then runs Back
- **THEN** A is shown, and Forward shows B

### Requirement: Highlight overlay and dismissal
The diagram and requirements webviews SHALL draw highlights only on request from the host over `postMessage`. Esc and a close button on the callout SHALL clear all highlights. A highlight SHALL clear when its target disappears (node deleted, menu closed, view switched). Highlights SHALL not block input to the target and SHALL not change the model or diagram state.

#### Scenario: Esc clears
- **WHEN** a highlight is shown and the user presses Esc
- **THEN** all highlights are removed

#### Scenario: Close button
- **WHEN** the user presses the callout's close button
- **THEN** that highlight is removed

#### Scenario: Target disappears
- **WHEN** the highlighted node is deleted
- **THEN** the highlight is cleared

### Requirement: Walkthroughs
The extension SHALL contribute two walkthroughs: "First Steps" (browse the model tree, create a file, open the requirements editor) and "Diagram Basics" (create a diagram, place an element, connect elements, save). A step that names a command SHALL complete when that command runs.

#### Scenario: Step completes
- **WHEN** the user runs the command a step names
- **THEN** the step shows as completed

### Requirement: Decisions sit between their neighbours
In an Action Flow View, Auto-layout SHALL place each `decide` node in a layer after its incoming succession source and before its targets, so no succession out of a decision points upward.

#### Scenario: Review action
- **WHEN** the user runs Auto-layout on the Action Flow View of `Review` (`inspect`, decision, `approve`, `deny`)
- **THEN** the decision is below `inspect` and above `approve` and `deny`

### Requirement: Layout direction
A diagram SHALL accept `"style": { "layoutDirection": "down" | "right" | "up" | "left" }`. Auto-layout SHALL use it for every diagram kind that has a direction; when absent it SHALL use the default (down for action flow and state transition, right otherwise). The toolbar SHALL offer a Direction button that steps through the four directions in memory; it is saved with the diagram like other layout style.

#### Scenario: Parts tree downward
- **WHEN** a General View has `layoutDirection` `down` and the user runs Auto-layout on `Vehicle`, `engine`, `wheels`
- **THEN** `engine` and `wheels` are below `Vehicle`

### Requirement: Actor definition association
In the General View, when a use case has an `actor` usage that is typed by a definition shown on the diagram and the usage is not shown, an `association` edge SHALL be drawn from the use case to that definition. Several use cases SHALL share one actor node.

#### Scenario: One operator
- **WHEN** `Operator`, `StartJob` and `StopJob` are shown and each use case has `actor operator : Operator`
- **THEN** one association edge joins `StartJob` to `Operator` and one joins `StopJob` to `Operator`

### Requirement: Requirement containment edges
The Requirements View SHALL accept the style `containment: true`. With it, an owned requirement usage shown as its own node (not nested) SHALL be joined to its owner by a derived `composition` edge drawn with the containment symbol.

#### Scenario: Top requirement
- **WHEN** `top`, `top::child1`, `top::child2` are shown as separate nodes with `containment` on
- **THEN** two containment edges run from `top`

### Requirement: Interface edges
An interface usage SHALL be drawn with the `connection` edge style and its name as the label. Edges between the same two ends SHALL be routed apart and their labels SHALL NOT overlap after Auto-layout.

#### Scenario: Two interfaces
- **WHEN** `statusApi` and `dataApi` both connect `client.output` to `server.input` and the user runs Auto-layout
- **THEN** two connection edges have different routes and their labels do not overlap

### Requirement: Alternatives in the Sequence View
The Sequence View SHALL draw alternative messages as a frame labelled `alt` with a guard for each branch, separated by dashed lines. Two or more messages that each follow the same message by a succession, and that the model leaves unordered against each other, SHALL be the branches: the guard of the first is its name, that of the others `else`. Reply messages SHALL be drawn with a dashed line: a message is a reply when a request the other way is still open, and it closes the newest such request; any other message is a request and stays open until answered, and a reply opens nothing. A message to oneself SHALL NOT be a reply. An alternative to a reply answers the same request and closes no other. The drawing, the outline and the spoken text SHALL use this one rule.

#### Scenario: Ok or error
- **WHEN** the view of `RequestSequence` has `first request then ok;` and `first request then error;` and no order between `ok` and `error`
- **THEN** one `alt` frame holds `ok` under its guard and `error` under an `else` guard, and both are dashed

#### Scenario: A request after a reply
- **WHEN** a sequence has `a` to `b`, then `b` to `a`, then `a` to `b`
- **THEN** only the second message is dashed

#### Scenario: Nested calls
- **WHEN** `a` calls `b`, `b` calls `a`, and the calls are answered in the reverse order
- **THEN** each answer is dashed and closes the newest open call it answers

### Requirement: Create relationship from a selection
Selecting two diagram elements SHALL offer "Create Relationship..." listing only the valid kinds. The webview SHALL send the request to the host by message. The relationship SHALL be written to the text and saved at once; diagram layout SHALL stay in memory until the diagram is saved. Undo SHALL restore the text.

#### Scenario: Two selected elements
- **WHEN** the user selects two elements and chooses Create Relationship
- **THEN** only valid kinds are offered, the chosen one is written to the text, and the diagram file is not saved by this edit

#### Scenario: Invalid pair
- **WHEN** the pair has no valid kind or the chosen kind is refused
- **THEN** a message says why and the text is unchanged

#### Scenario: Undo
- **WHEN** the user undoes the creation
- **THEN** the text before the creation is restored

### Requirement: Properties panel for any element
The properties panel SHALL be a view in the SysML sidebar and SHALL show, for any selected element (from the diagram, the tree or the text cursor), name, kind, documentation, type, multiplicity and relationships. Edits SHALL go through the edit planner and be saved at once. On a usage, inherited features SHALL be shown read-only. The panel SHALL update when the text changes. It SHALL talk to the host only by message.

#### Scenario: Show an element
- **WHEN** the user selects a part usage
- **THEN** its name, kind, documentation, type, multiplicity and relationships are shown

#### Scenario: Edit a field
- **WHEN** the user changes the multiplicity
- **THEN** the text changes and is saved at once

#### Scenario: Inherited feature on a usage
- **WHEN** the selected usage inherits `mass`
- **THEN** `mass` is listed read-only with its definition, and its inputs are disabled

#### Scenario: Text changes
- **WHEN** the element is renamed in the text editor
- **THEN** the panel shows the new name without a reselect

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
The diagram editor SHALL display the relationship paths between selected nodes on demand, by adding the relationship lines not yet drawn as one undoable edit of the diagram that is saved when the user saves it, and select nodes by kind or by owner.

#### Scenario: Show paths
- **WHEN** two nodes are selected and the user runs Display Paths
- **THEN** the edges between them are shown and the SysML text is unchanged

### Requirement: Frame, banner and style
A diagram SHALL support a frame, a banner and node style properties (fill, line, font), stored in the diagram file only when the user saves.

#### Scenario: Style restored
- **WHEN** a saved diagram with a node fill is reopened
- **THEN** the node shows that fill

### Requirement: Duplicate nodes
The diagram editor SHALL duplicate selected nodes and their elements from the node menu, the Duplicate command and with Ctrl+D as one saved model edit and one undo step.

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
The General View palette SHALL offer Timeslice and Snapshot for occurrence, item and part nodes, written as `timeslice` and `snapshot` members and drawn distinctly.

#### Scenario: Add snapshot
- **WHEN** the user picks Snapshot in the palette and places it in a part node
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

### Requirement: Real pointer gestures
The diagram editor SHALL respond to real mouse input: double-click on a node, Ctrl, Cmd or Shift click, hover then move to a quick-connect handle, and drag. A double-click SHALL be two pointer-downs on the same node within 500 ms and 4 px, and SHALL NOT depend on the DOM `dblclick` event. Automated UI tests SHALL send real input events for these gestures.

#### Scenario: Double-click renames
- **WHEN** the user double-clicks the name of a node, with Lasso on or off
- **THEN** the inline rename editor opens, and on the description the description editor opens

#### Scenario: Selection re-render
- **WHEN** the first click selects a node and re-renders it
- **THEN** the second click within 500 ms still completes the double-click

### Requirement: Multi-select with modifiers
Ctrl, Cmd or Shift click SHALL add an unselected node or line to the selection and remove a selected one, on a freshly opened diagram and with or without the lasso used.

#### Scenario: Ctrl+click on a fresh diagram
- **WHEN** the user clicks one node and Ctrl+clicks another
- **THEN** both are selected, and Ctrl+click on one of them removes it

#### Scenario: Shift+click on a transition
- **WHEN** a node is selected and the user Shift+clicks a transition
- **THEN** the transition is added to the selection, and a second Shift+click removes it

### Requirement: Quick-connect handles stay reachable
The quick-connect squares of the selected node SHALL stay visible while the pointer moves from the node to a square or anywhere else, and dragging one SHALL start a transition or succession.

#### Scenario: Select, then drag
- **WHEN** a state is selected, the pointer moves from its centre to a square in small steps and drags
- **THEN** the squares stay visible during the move and a transition is started

#### Scenario: Hover shows nothing
- **WHEN** the pointer rests over a state that is not selected
- **THEN** no square is shown, and a press there selects the state and starts no line

### Requirement: Outside click confirms a route
After a route or handle drag on a transition, a click on empty canvas, inside or outside the enclosing frame, SHALL confirm the new route.

#### Scenario: Click outside the part def
- **WHEN** the user drags a transition's route and clicks the canvas outside the enclosing part def
- **THEN** the new route is kept as one undo step

### Requirement: Context menu stays visible
A context menu SHALL be fully visible: it opens upward or shifts at the lower and right edges of the view, and scrolls if taller than the view.

#### Scenario: Near the bottom edge
- **WHEN** the user right-clicks a node near the lower edge
- **THEN** every item of the menu is within the view

### Requirement: Ctrl+drag pins a node
Dragging a node with Ctrl or Cmd held SHALL place it and set `style.pinned`, shown on the node, and Unpin SHALL restore normal layout. A plain drag SHALL NOT pin.

#### Scenario: Pin by drag
- **WHEN** the user Ctrl+drags a part and runs Auto-layout
- **THEN** the part stays where it was dropped

### Requirement: Connection snap points
Each shape SHALL define connection snap points and every line end SHALL attach to one: the four vertices of a decide or merge diamond, the middle and evenly spaced points of each side of a rectangle, the four quadrant points of an ellipse or circle, and evenly spaced points along the long sides of a fork or join bar.

#### Scenario: Line meets the outline
- **WHEN** a line ends at a decide node
- **THEN** the end lies exactly on one of the diamond's four vertices

### Requirement: Snap point choice and dragging
Auto routing SHALL prefer the snap point facing the other end, keep alternatives on distinct points, and spread lines over free points. Dragging a line end SHALL snap to the nearest point and show the points, and Alt SHALL allow a free point on the outline.

#### Scenario: Line end drag
- **WHEN** the user drags a line end near a rectangle's side
- **THEN** the points show and the end snaps to the nearest one

#### Scenario: Use case ellipses side by side
- **WHEN** a line joins two ellipses that sit side by side
- **THEN** it is horizontal and meets each ellipse at its horizontal centre line

#### Scenario: Decide node branches
- **WHEN** a decide node has two outgoing successions
- **THEN** they leave opposite vertices, the incoming one uses another vertex, and each guard label sits beside its own branch

#### Scenario: Drag a decide node
- **WHEN** the user drags a decide node
- **THEN** every attached line ends on a vertex of the diamond at its new place

### Requirement: Reset position of a transition
The context menu of a transition SHALL offer Reset Position, which drops the stored route, label position and snap points so the line is routed automatically. It SHALL be one undo step and leave the diagram unsaved.

#### Scenario: Reset
- **WHEN** the user chooses Reset Position on a hand-routed transition
- **THEN** the line is auto-routed and the diagram shows unsaved changes

### Requirement: Line hops
Where two lines cross at an angle, the line higher in z-order SHALL draw a hop of about 6 px at zoom 1, scaled with zoom and clear of end points and labels. Overlapping lines and lines that meet at a node SHALL get no hop. Hops SHALL appear in exports and screenshots, SHALL be stored nowhere, and a View option SHALL turn them off.

#### Scenario: Perpendicular crossing
- **WHEN** a horizontal line crosses a vertical one drawn earlier
- **THEN** the horizontal line shows a hop over the vertical one

#### Scenario: Hops off
- **WHEN** the user turns Line hops off in the View menu
- **THEN** crossings are drawn without hops

### Requirement: Layout orders targets by compartment rows
Auto layout of a definition tree SHALL start each composition line at its compartment row and order target blocks by the first row that points to each, leaving the compartment and the `.sysml` text unchanged.

#### Scenario: Shuffled declaration order
- **WHEN** a part def has five rows to distinct types declared in another order
- **THEN** auto layout draws the lines with no crossings

### Requirement: Diagram open time
A diagram of up to 100 nodes whose model is already parsed SHALL open, from the open request to the webview reporting ready, within 500 ms. The debug log SHALL report the time of each phase of the open, and the time the server took for the diagram as `server_ms`, which SHALL be under 80 ms for 100 nodes.

#### Scenario: 20-node diagram with no stored positions
- **WHEN** a diagram of 20 nodes with no stored positions is opened and its model is already parsed
- **THEN** it is laid out and the webview reports ready within 500 ms of the open request

#### Scenario: 100-node diagram
- **WHEN** a diagram of 100 nodes is opened and its model is already parsed
- **THEN** the webview reports ready within 500 ms of the open request

#### Scenario: Debug log breakdown
- **WHEN** a diagram is opened with debug logging on
- **THEN** the log shows the time of each phase (`model_ms`, `resolve_ms`, `post_ms`, `webview_ms`), `server_ms` and `total_ms`, and the four phases sum to `total_ms`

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

#### Scenario: Parameter pin
- **WHEN** a parameter pin drawn from the model is selected and the user runs Open Inside
- **THEN** it is handled as the usage it stands for, and the message about a line is said only for a line

### Requirement: Ways to open inside
Open Inside SHALL run from Enter on one selected node, the first item of the node menu, a button above the canvas, the node's marker and the model tree's element menu. The button and the menu item SHALL be disabled when Open Inside has nothing to open for the selected node, as the host answers, and the tooltip of the button SHALL say why. Enter SHALL keep its message.

#### Scenario: Same result
- **WHEN** the user selects a part and uses each of Enter, the menu item, the button and the marker in turn
- **THEN** each opens the same diagram

#### Scenario: Button without a node
- **WHEN** no node or more than one node is selected, or a line
- **THEN** the Open Inside button is disabled

#### Scenario: Nothing to open
- **WHEN** the selected action has nothing inside
- **THEN** the button and the menu item are disabled and the tooltip says "Nothing is inside" and its name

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
The marker SHALL be a shape, not a colour difference. The marker SHALL have the tooltip "Open Inside" and the accessible name "Open Inside <name>". The accessible name of a node with a marker SHALL say that it has a diagram.

#### Scenario: Names
- **WHEN** the node `part centre : DispatchCentre` has a marker
- **THEN** its accessible name ends with "has a diagram" and the marker has the tooltip "Open Inside" and is named "Open Inside centre"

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
The diagram editor SHALL show the path to the open diagram in a navigation landmark above the canvas. A level that has a diagram SHALL be a button that opens it, every other level SHALL be text, and the last level SHALL be marked as the current page. When the element of the open diagram is the root of more than one diagram, the path SHALL end with a level that holds the title of the open diagram (the title of its frame, else its file name without `.sysmld`; the file name when another of those diagrams has the same title), the level of the element SHALL list those diagrams, the open one included, and this SHALL stay so when Open Inside is used from that diagram. An element with one diagram SHALL keep its path. The web viewer SHALL show the same path. When there is not enough room, the title SHALL be shortened before the element in front of it disappears, and the full path is the tooltip.

#### Scenario: Path of a diagram opened directly
- **WHEN** the diagram of `Fleet::Vehicle::engine` is opened from the Explorer and only `Vehicle` has a diagram
- **THEN** the path shows `Fleet` as text, `Vehicle` as a button and `engine` as the current page

#### Scenario: Element with two diagrams
- **WHEN** `Modeler` is the root of the diagrams `Map: the interfaces` and `Map: the behaviour` and the first is open
- **THEN** the path ends with `Context / Modeler / Map: the interfaces`, the title is the current page, and activating `Modeler` lists both diagrams

#### Scenario: Open Inside from one of two diagrams
- **WHEN** the user opens the inside of `SurfaceCli` from `Map: the interfaces`
- **THEN** the path is `Context / Modeler / Map: the interfaces / SurfaceCli`, and activating the title opens exactly that diagram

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

### Requirement: Labels of lines keep off boxes and their text

No label of a line SHALL lie on a node or its text, or on another label. The gap between two swimlanes SHALL be wide enough for the labels of the lines that stand in it (a long label breaks after the colon of `name : Type`); where it is not, the label SHALL go to a free piece of its line. The text of a label SHALL stand on a ground in the colour of what lies behind it, so that no line or border runs through its letters; the ground SHALL NOT cover a node or an arrow head and SHALL take no pointer events. As in the graphical notation (SysML 2.1 beta 2, page 222), a flow SHALL be a solid line and a succession flow a dashed line, both with a filled head; an item flow drawn on the line of a succession is drawn as a succession flow. A succession flow SHALL carry no keyword on its line: its style, its tooltip and the legend say what it is. Stored diagrams keep their nodes, places, routes and lines; only text and the widths that follow from it change, and a box whose width a user has set keeps it.

#### Scenario: A label between two lanes
- **WHEN** a line with the label `saveCommand : UserAction` joins an action of one lane to an action of the next
- **THEN** the label stands in the gap between the two boxes, or wrapped after the colon, and touches neither box

#### Scenario: A succession flow
- **WHEN** an item flows on a succession
- **THEN** the label is the item (`name : Type`) without `«succession flow»`, the tooltip of the line says succession flow and the legend lists Succession flow

### Requirement: A parameter is drawn once

An Action Flow view SHALL draw each parameter of an action as a pin and SHALL NOT list it again in the `items` compartment; the list stays for parameters that have no pin. The label of a pin SHALL NOT lie on other text of the box.

#### Scenario: Two inputs, two outputs and a description
- **WHEN** an action with two `in` and two `out` items and a description is drawn
- **THEN** four pins are drawn, no `items` compartment lists them, and no pin label lies on another text

### Requirement: A diagram shows the last name of a type

Titles, compartments, lane headers, pins and labels of lines SHALL show a type by its last name (`saveDiagram : SaveDiagram`). Where two different types in one diagram have the same last name, each SHALL be shown with the owner before it (`DiagramEditing::SaveDiagram`), but never with more than the model writes. Only types are shortened: names, guards and other expressions SHALL stay as written. The types written after a colon in the actions of a state (`do locate : Pkg::Locate`) and in the effect of a transition SHALL be shortened too; the tooltip keeps the path. Find in the diagram SHALL still find a node by the whole path of its type. A quoted name that contains `::` SHALL stay whole. The tooltip, Properties, the inline editor of the type and the model text SHALL keep what is written; the answers of agent tools keep qualified names.

#### Scenario: A qualified type
- **WHEN** an action is typed by `FnExtensionHostDiagram::DiagramEditing::SaveDiagram`
- **THEN** its title is `saveDiagram : SaveDiagram` and its Properties show the whole name

### Requirement: A description uses the width of its box

The description in a frame or box SHALL use the width of the box, at most three lines, with an ellipsis only when more follows.

#### Scenario: A wide frame
- **WHEN** a frame is much wider than 250 px and holds a description that fits in two lines of that width
- **THEN** the description is two lines, without an ellipsis

### Requirement: A transition that is drawn is not listed
A state machine SHALL NOT list in the `transitions` compartment of a state the transitions that the diagram draws as lines. A transition without a line in the diagram, also because its states are hidden, SHALL stay in the list.

#### Scenario: All transitions drawn
- **WHEN** every transition of a state machine is drawn as a line
- **THEN** its frame has no `transitions` compartment

#### Scenario: One transition not drawn
- **WHEN** the line of one transition is not in the diagram
- **THEN** the compartment lists that transition alone

### Requirement: The outline of a group is seen inside a box
The outline of a layout group that lies inside a box SHALL be drawn above the fill of the boxes its members lie in and below the members of the group and the lines, in the editor, in exports, in the Markdown preview and in the web viewer, in every theme.

#### Scenario: Group inside a part definition
- **WHEN** an Interconnection view shows a part definition as a frame with two groups of parts inside it
- **THEN** the dashed outline of each group is visible on the fill of the frame, and the parts stand above it

### Requirement: The frame border and the outline of a group take the pointer
In the editor, a press within the reach of a line (5 px on screen at any zoom) of the border of the diagram frame SHALL select the frame as a press on its title tab does: it is highlighted, Properties shows it, double-click edits its title and right-click offers Edit Frame and Remove Frame. A press within the same reach of a drawn outline of a layout group, or on its title, SHALL select the group: the outline is highlighted, the members are selected so that a drag of the outline or the title moves the whole group, and Properties shows the Layout group section of that group, also for a group with one member and for a group in a group. Double-click on the title SHALL edit it in place (Enter saves, Escape cancels), and right-click SHALL offer Rename Group and Ungroup. While a group is selected, F2 SHALL edit its title, Ctrl+Shift+G (Cmd+Shift+G) SHALL dissolve that group and no group in it, and a click on one of its members SHALL select only that member. A node, port, line or label under the pointer SHALL win over an outline, an outline SHALL win over the frame border, and of nested outlines the nearest SHALL win. A click on the empty area inside a frame or a group SHALL clear the selection and a drag there SHALL pan or draw the lasso, as before. Exports SHALL NOT change.

#### Scenario: Select the frame by its border
- **WHEN** the user clicks 3 px from the border of the frame
- **THEN** the frame is selected and Properties shows its title

#### Scenario: Select a group by its outline
- **WHEN** the user clicks on the dashed outline of a group with one member
- **THEN** the group is highlighted, its member is selected and Properties shows the Layout group section

#### Scenario: Drag the outline
- **WHEN** the user drags the outline of a group
- **THEN** every member of the group moves

#### Scenario: Nested outlines
- **WHEN** the user clicks on the outline of a group that lies inside another group
- **THEN** the inner group is selected

#### Scenario: A line wins
- **WHEN** a line crosses an outline and the user clicks on the line at that place
- **THEN** the line is selected

### Requirement: Lines of an automatic layout do not lie on one track

In an automatic layout no stretch of one line SHALL lie on the same track (the same x or y, within 1 px) as a stretch of another line over more than 2 px, whatever router, strategy, layout group, swimlane or state diagram produced the route, and also when one line is routed again after a node was moved by hand. Stretches of different lines that run side by side over more than 12 px SHALL keep at least 8 px from each other where there is room for it without a new crossing, without running along another node's border and without two ends on one point. A stretch on another line's track moves to the nearest free track, at least 8 px away where there is room; when it must cross the other line for that, it crosses it. An automatic layout of the whole diagram SHALL store the routes that are drawn the same when the file is opened again. A stored route that fits its ends SHALL NOT be moved for this rule, because the file does not say which routes the user drew; a pass of the drawing that would put it on another line SHALL leave it off that line. Two lines that start or end at one point (a vertex of a decision, a port) may share the first 24 px from it. A route the user is dragging, specialisation branches of one tree and lines drawn as one bundle (`mergeCandidates`) are left as they are. The readability bar SHALL name an overlap that is still left, or two lines less than 4 px apart over more than 24 px, as the problem `line-overlap` with the names of both lines, so that `No further check is needed.` is not printed for a diagram that has one; when choosing between layouts an overlap counts worse than a crossing. `sysml diagrams check` applies the same rule to the stored routes.

#### Scenario: Two lines share a height in the headers of their nodes
- **WHEN** one line ends at the height at which another line starts, over 100 px, in the layout of a requirements diagram
- **THEN** one of them runs at another height, no stretches of two lines overlap by more than 2 px, and the diagram is ok

#### Scenario: An overlap that cannot be removed
- **WHEN** two stored routes run on one track over 40 px
- **THEN** both are drawn as stored, and the bar and `sysml diagrams check` report `line-overlap` with the names of the two lines

#### Scenario: Two lines that look like one
- **WHEN** two lines run 2 px apart over 80 px in an automatic layout
- **THEN** one of them moves so that they are 8 px apart; when both are stored routes they stay and the bar and `sysml diagrams check` report `line-overlap`; at 4 px or more nothing is reported

#### Scenario: More lines than vertices
- **WHEN** two lines leave the same vertex of a decision diamond that has more lines than vertices and part within 24 px
- **THEN** no `line-overlap` is reported; when they would run together farther, one turns off or steps aside there

### Requirement: The frame text stands at the top of the frame
The text of a diagram frame (`frame.legend`) SHALL be drawn below the title tab with room between them, left aligned and before the elements, above every element, line, lane and group outline. The frame SHALL grow upwards for it: no element moves, and a diagram without frame text SHALL be drawn as before. Click, double-click, right-click and Properties on the text SHALL work as before, also with several lines. The banner SHALL stay outside the frame. The editor, exports, the Markdown preview and the web viewer SHALL show it in the same place, and fit SHALL show the whole frame.

#### Scenario: Frame text above the drawing
- **WHEN** a diagram has frame text
- **THEN** the text stands between the title tab and the first element, the frame's lower edge and every element are where they are without the text, and the frame's upper edge is higher by the height of the text

### Requirement: Every compartment row and the description can be selected
A click on a row of any compartment that stands for a named element (parts, attributes, items, ports, actions, states, parameters, decides and the like, and the `entry /`, `do /` and `exit /` rows and the rows of the `transitions` compartment of a state) SHALL select that element as a click on a part row does: a dashed outline, and Properties shows that element with the same locks (inherited, library, read-only). Edits in Properties and Go to Definition SHALL reach that element. A click on the description SHALL outline the description, and Properties SHALL bring the Documentation field of the node into view without taking the focus. A row with no element of its own, or whose name leads to another element (two features with one name), SHALL select the node. While a row is selected, Delete, Alt+Delete, copy, duplicate and Enter SHALL change nothing and say that the row and not the box is selected, and F2 SHALL go to its name in Properties; while the description is selected, Delete and Alt+Delete SHALL do the same and F2 SHALL edit the description. A right-click SHALL select the node, which its menu acts on. A row whose element is renamed SHALL stay selected. Dragging from a row SHALL still move the node. A selected row SHALL be said to a screen reader by kind and name, and `sysml_get_editor_context` SHALL report its element (`selectedPart`). Composition lines SHALL still start only at part rows, and the layout, exports, the Markdown preview and the web viewer SHALL NOT change.

#### Scenario: Attribute row
- **WHEN** the user clicks the row `speed : Real` of the attributes compartment
- **THEN** the row has a dashed outline and Properties shows the attribute `speed`

#### Scenario: Description
- **WHEN** the user clicks the description of a node
- **THEN** the description is outlined, Properties shows the node and its Documentation field is in view, and the focus stays on the canvas

#### Scenario: Delete with a row selected
- **WHEN** the row `speed : Real` is selected and the user presses Delete
- **THEN** the node stays on the diagram and a notice says that a row is selected, not the box

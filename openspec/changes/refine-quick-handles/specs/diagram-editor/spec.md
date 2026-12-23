## MODIFIED Requirements

### Requirement: Quick-connect handles
Selecting (by mouse or keyboard) one state, an Action Flow node (action, decision, merge, fork, join, start, final, subject to its allowed sides) or a Sequence View lifeline SHALL show a small box at each allowed side for as long as it is the one selected node, wherever the pointer is; a pointer over another node SHALL show nothing, and a press on a node that is not selected SHALL select it and never start a line. A handle and a resize handle of the same node SHALL stay apart at every zoom. Dragging from one SHALL start a connection leaving from that side with the ghost line and highlighted valid targets. Dropping on a node SHALL write the relation like the palette tool. Dropping on empty canvas SHALL open a picker of valid node kinds, most likely first; choosing one SHALL create the node and the line as one model edit and one undo step, saved at once. Escape SHALL cancel and write nothing.

#### Scenario: Handle to another state
- **WHEN** the user drags from the right handle of `idle` onto `running`
- **THEN** `transition first idle then running;` is written and the route leaves from the right side

#### Scenario: Handle to empty canvas
- **WHEN** the user drags from the bottom handle of an action to empty canvas and chooses Decision
- **THEN** the decision and the succession to it are written together and one undo removes both

## ADDED Requirements

### Requirement: Quick handle click and keyboard
Clicking a handle SHALL create the first picker item one grid step away in that direction, connected, with its name selected for rename. With one node selected, Alt+Arrow SHALL do the same for that side and Alt+Shift+Arrow SHALL open the picker; in the picker Up, Down and Tab SHALL move, Enter SHALL choose and Escape SHALL cancel. Focus SHALL move to the new node.

#### Scenario: Keyboard chain
- **WHEN** an action is selected and the user presses Alt+Down, then Alt+Shift+Down and chooses Final
- **THEN** a second action follows the first, then a final node follows it, each connected

### Requirement: Sequence View quick handles
A lifeline SHALL show handles; dragging one down to empty canvas SHALL offer a lifeline to add and write a message to it ordered after the previous message; dropping on another lifeline SHALL write a message to it; a click SHALL write a message to the nearest lifeline on that side. The vertical order of messages SHALL always reflect the model's time order.

#### Scenario: Message to a new lifeline
- **WHEN** the user drags from the handle of lifeline `driver` to empty canvas and chooses part `vehicle`
- **THEN** `vehicle` is shown as a lifeline and a message from `driver` to `vehicle` is written after the previous message

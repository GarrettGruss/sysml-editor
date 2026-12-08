## ADDED Requirements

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
The quick-connect squares SHALL stay visible while the pointer moves from the node to a square, and dragging one SHALL start a transition or succession.

#### Scenario: Hover then drag
- **WHEN** the pointer moves from a state's centre to a square in small steps and drags
- **THEN** the squares stay visible during the move and a transition is started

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

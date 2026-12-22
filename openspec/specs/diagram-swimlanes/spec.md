# diagram-swimlanes Specification

## Purpose
Swimlanes in action diagrams: how actions are grouped into lanes by the part that performs them, and how lanes are drawn, edited and stored.

## Requirements

### Requirement: One lane per performer
An Action Flow view with swimlanes on SHALL draw one lane for each part that performs a drawn action. Each lane SHALL hold the actions of its performer and SHALL have a header with `«performer»` and the performer's name. Lanes SHALL stand side by side, touch each other, and share their top and bottom edge.

#### Scenario: Three performers
- **WHEN** a flow has actions performed by three parts and swimlanes are on
- **THEN** three lanes are drawn and each action is inside the lane of its performer

#### Scenario: Performer inside a performer
- **WHEN** `part1` of `part0` performs an action
- **THEN** its lane is headed `part0.part1` and is not drawn inside another lane

#### Scenario: Performers owned by the flow
- **WHEN** the root action owns the two parts that perform its steps, and it has a decision, start and done
- **THEN** each step is in the lane of its part, the decision is in the lane of a neighbour, and the frame of the root is drawn around the lanes

### Requirement: Nodes without a performer
An action that no part performs SHALL be in a lane headed with the name of the view's root. Start and done nodes SHALL stand outside the lanes. When no part performs any drawn action, no lane SHALL be drawn.

#### Scenario: Action without a performer
- **WHEN** one of four actions has no performer
- **THEN** it is in the root's lane and the other three are in their performers' lanes

#### Scenario: No performer at all
- **WHEN** swimlanes are on and no part performs any of the drawn actions
- **THEN** the flow is drawn without lanes, and the summary says that no part performs the actions

### Requirement: Lanes come from the model
Lanes SHALL follow the model each time the diagram is drawn. The diagram file SHALL hold only whether swimlanes are on.

#### Scenario: Performer renamed
- **WHEN** a performing part is renamed
- **THEN** its lane shows the new name and the diagram file needs no change for the lane

#### Scenario: Action moved to another performer
- **WHEN** a `perform action` is moved to another part in the model text
- **THEN** the action is drawn in the other part's lane

### Requirement: Flow order in lanes
Laying out a flow with lanes SHALL place an action level with or below the action it follows, except where the flow loops back. Lines between lanes SHALL count as crossings where they cross other lines.

#### Scenario: Four actions, two performers
- **WHEN** `part1` performs the first and last and `part2` the second and third of four consecutive actions
- **THEN** the first two actions stand in one row and the last two in the row below

### Requirement: Dragging does not change the performer
Dropping an action in another lane SHALL NOT change the model. The action SHALL return to its performer's lane and the editor SHALL say why.

#### Scenario: Drop in another lane
- **WHEN** the user drops an action in the lane of another performer
- **THEN** the action is back in its own lane, a message says that the performer comes from the model, and the model text is unchanged

### Requirement: Swimlane setting
Each Action Flow diagram SHALL have a setting that turns swimlanes on or off, which a user and an agent can change. The change SHALL be undoable and unsaved until the diagram is saved. Turning swimlanes off SHALL draw the flow without lanes.

#### Scenario: Agent turns lanes on
- **WHEN** an agent turns swimlanes on for an open diagram
- **THEN** the diagram is laid out in lanes, the answer lists each lane with its actions, and the diagram is marked unsaved

### Requirement: Default of the setting
Swimlanes SHALL be on in a new Action Flow view whose actions have 2 to 6 performers (TBR), and off in other new views. An existing diagram without the setting SHALL be drawn without lanes.

#### Scenario: New view
- **WHEN** a user creates an Action Flow view of a flow with three performers
- **THEN** it opens with three lanes

#### Scenario: One performer
- **WHEN** a user creates an Action Flow view of a flow with one performer
- **THEN** it opens without lanes

#### Scenario: Existing diagram
- **WHEN** an Action Flow diagram saved by v0.13.0 is opened
- **THEN** it is drawn without lanes and is not marked unsaved

### Requirement: Flows with many performers
When a tool creates an Action Flow view with more than 6 performers (TBR), its answer SHALL say that swimlanes are off for that reason and SHALL suggest splitting the flow or using a detail diagram. A user and an agent SHALL still be able to turn swimlanes on.

#### Scenario: Nine performers
- **WHEN** an agent creates an Action Flow view of a flow with nine performers
- **THEN** the view has no lanes, and the answer gives the number of performers and the suggestion

#### Scenario: Turned on anyway
- **WHEN** the user turns swimlanes on for that view
- **THEN** nine lanes are drawn

### Requirement: Variants are tied to their variation
A variation SHALL list the variants that are not drawn as nodes in a `variants` compartment. A variant drawn as a node SHALL be joined to its drawn variation by the variant membership line of the standard: solid, with a circled plus at the variation.

#### Scenario: Variants as nodes
- **WHEN** a variation `engine` and its variants `engine4cyl` and `engine6cyl` are drawn
- **THEN** a line with a circled plus at `engine` joins each variant to it

#### Scenario: Variants not drawn
- **WHEN** only `engine` is drawn
- **THEN** its `variants` compartment lists `engine4cyl` and `engine6cyl`

### Requirement: Time slices and snapshots are tied to their occurrence
An occurrence SHALL list the time slices and snapshots that are not drawn as nodes in `timeslices` and `snapshots` compartments. One drawn as a node SHALL be joined to its drawn direct owner by the portion line of the standard: solid, with a notched disc at the owner.

#### Scenario: Snapshot of a time slice
- **WHEN** an individual, its time slice and a snapshot of that time slice are drawn
- **THEN** a portion line joins the time slice to the individual and another joins the snapshot to the time slice

### Requirement: Derived lines are reported, not stored
Reading a diagram with a tool SHALL list the variant and portion lines with their kind. They SHALL NOT be saved in the diagram file as elements of the diagram.

#### Scenario: Agent reads the diagram
- **WHEN** an agent reads a diagram with a variation and two drawn variants
- **THEN** the answer has two lines of the kind `variant`, marked as derived

### Requirement: A step that belongs to the root is added inside the root's frame
Adding a step to an Action Flow view (the tools, a drop from the tree, Expose) SHALL place it in the node of its nearest shown owning action, else in the root's frame, when the root owns or inherits the step, directly or through part usages: the rule by which a new view places it. A step of a part that the root does not own SHALL stay outside the root. Adding SHALL NOT move nodes already on the diagram.

#### Scenario: Step added later
- **WHEN** a step performed by a part usage the root owns is added to a view that does not show it
- **THEN** it stands inside the root's frame, in the lane of its performer when lanes are on

#### Scenario: Step of a part outside the root
- **WHEN** a step of a part that the root does not own is added
- **THEN** it stands outside the root's frame

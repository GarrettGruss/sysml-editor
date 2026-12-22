## ADDED Requirements

### Requirement: Swimlanes in Action Flow views
An Action Flow view SHALL be able to show one swimlane for each performing part, side by side, each headed with the performer's name (and type when it has one), each holding the actions that performer performs, all lanes touching on vertical edges and aligned along the top and bottom. An action with no performer SHALL be in a lane for the view's root.

#### Scenario: Three performers
- **WHEN** a flow has actions performed by three parts and swimlanes are on
- **THEN** three lanes are drawn, each action is in its performer's lane, and the lanes share their top and bottom edge

#### Scenario: No performer
- **WHEN** an action has no performer
- **THEN** it is in the lane of the view's root

### Requirement: Lanes come from the model
Lane assignment SHALL come from the model each time the diagram is shown. A model edit that renames or changes a performer SHALL change the lanes without any change to the diagram file.

#### Scenario: Performer renamed
- **WHEN** a performing part is renamed
- **THEN** its lane header shows the new name and no diagram edit is needed

### Requirement: Layout in lanes
Each action SHALL stay inside its lane. Actions in a lane SHALL be ordered by succession. Lines between lanes SHALL be drawn and counted in the diagram's crossings.

#### Scenario: Stays in lane
- **WHEN** the diagram is laid out
- **THEN** the box of every action is inside the box of its lane

### Requirement: Dragging across lanes
Dragging an action to another lane SHALL NOT change the model; the action SHALL return to its performer's lane.

#### Scenario: Drop in another lane
- **WHEN** the user drops an action in a lane of a different performer
- **THEN** the action returns to its own lane and the model text is unchanged

### Requirement: Swimlane setting
A diagram setting SHALL turn swimlanes on and off. It SHALL be set from the editor and from `sysml_diagram_view` and `sysml_layout_diagram`, SHALL be a layout edit that is unsaved until the diagram is saved, and SHALL leave existing saved diagrams unchanged until it is set.

#### Scenario: Agent turns lanes on
- **WHEN** an agent calls `sysml_layout_diagram` with `swimlanes: true`
- **THEN** the diagram is laid out in lanes and the answer lists each lane's performer and actions

### Requirement: Swimlanes share the group mechanism
Swimlanes SHALL be stored and laid out as layout groups with a visible header, so that group storage, nesting, and the routing of lines across group borders are the same for swimlanes and other groups.

#### Scenario: Older reader
- **WHEN** an editor that does not know groups opens a diagram saved with lanes
- **THEN** the diagram opens and is drawn without lanes, and the saved file keeps the lane data

### Requirement: Variation and variant notation
A variation SHALL be drawn with the keyword `«variation»` and a variant with `«variant»`. A variation SHALL show its variants in a variants compartment. When a variant is drawn as a node, a derived line SHALL join it to its variation. The line SHALL NOT be stored.

#### Scenario: Two variants
- **WHEN** a variation `engine` with variants `engine4cyl` and `engine6cyl` is shown with both variants as nodes
- **THEN** a line joins each variant to `engine`

### Requirement: Time slice and snapshot notation
A time slice and a snapshot SHALL be drawn with `«timeslice»` and `«snapshot»`. An occurrence SHALL be able to list its time slices and snapshots in compartments. A derived portion relationship line SHALL join each drawn time slice or snapshot to its occurrence and SHALL NOT be stored.

#### Scenario: Time slice
- **WHEN** an occurrence and one of its time slices are drawn
- **THEN** a portion line joins them

### Requirement: Open points of the standard are listed
The change's design SHALL list every choice not given by the standard's text, and the tool and editor documentation SHALL describe the notation drawn.

#### Scenario: Documentation
- **WHEN** a user reads the diagram documentation
- **THEN** it describes the swimlane, variant and portion notation

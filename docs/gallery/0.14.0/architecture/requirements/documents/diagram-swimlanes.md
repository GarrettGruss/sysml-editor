_Exported from package `ReqDiagramSwimlanes` on 2026-12-23T21:34:45Z. A snapshot: regenerate it to refresh._

# ReqDiagramSwimlanes <!-- qn: ReqDiagramSwimlanes -->

1 **DSW DiagramSwimlanesCapability** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability -->

Swimlanes in action diagrams: how actions are grouped into lanes by the part that performs them, and how lanes are drawn, edited and stored.

- Satisfied by: ExtensionHost, DiagramWebview, RustCore

1.1 **DSW-01 OneLanePerPerformer** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::OneLanePerPerformer -->

An Action Flow view with swimlanes on SHALL draw one lane for each part that performs a drawn action. Each lane SHALL hold the actions of its performer and SHALL have a header with `«performer»` and the performer's name. Lanes SHALL stand side by side, touch each other, and share their top and bottom edge.

- Satisfied by: Renderer, DiagramViewModel

1.1.1 **DSW-01.1 ThreePerformers** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::OneLanePerPerformer::ThreePerformers -->

WHEN a flow has actions performed by three parts and swimlanes are on THEN three lanes are drawn and each action is inside the lane of its performer

1.1.2 **DSW-01.2 PerformerInsideAPerformer** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::OneLanePerPerformer::PerformerInsideAPerformer -->

WHEN `part1` of `part0` performs an action THEN its lane is headed `part0.part1` and is not drawn inside another lane

1.1.3 **DSW-01.3 PerformersOwnedByTheFlow** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::OneLanePerPerformer::PerformersOwnedByTheFlow -->

WHEN the root action owns the two parts that perform its steps, and it has a decision, start and done THEN each step is in the lane of its part, the decision is in the lane of a neighbour, and the frame of the root is drawn around the lanes

1.2 **DSW-02 NodesWithoutAPerformer** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::NodesWithoutAPerformer -->

An action that no part performs SHALL be in a lane headed with the name of the view's root. Start and done nodes SHALL stand outside the lanes. When no part performs any drawn action, no lane SHALL be drawn.

- Satisfied by: DiagramViewModel, Renderer

1.2.1 **DSW-02.1 ActionWithoutAPerformer** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::NodesWithoutAPerformer::ActionWithoutAPerformer -->

WHEN one of four actions has no performer THEN it is in the root's lane and the other three are in their performers' lanes

1.2.2 **DSW-02.2 NoPerformerAtAll** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::NodesWithoutAPerformer::NoPerformerAtAll -->

WHEN swimlanes are on and no part performs any of the drawn actions THEN the flow is drawn without lanes, and the summary says that no part performs the actions

1.3 **DSW-03 LanesComeFromTheModel** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::LanesComeFromTheModel -->

Lanes SHALL follow the model each time the diagram is drawn. The diagram file SHALL hold only whether swimlanes are on.

- Satisfied by: DiagramViewModel, DiagramState

1.3.1 **DSW-03.1 PerformerRenamed** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::LanesComeFromTheModel::PerformerRenamed -->

WHEN a performing part is renamed THEN its lane shows the new name and the diagram file needs no change for the lane

1.3.2 **DSW-03.2 ActionMovedToAnotherPerformer** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::LanesComeFromTheModel::ActionMovedToAnotherPerformer -->

WHEN a `perform action` is moved to another part in the model text THEN the action is drawn in the other part's lane

1.4 **DSW-04 FlowOrderInLanes** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::FlowOrderInLanes -->

Laying out a flow with lanes SHALL place an action level with or below the action it follows, except where the flow loops back. Lines between lanes SHALL count as crossings where they cross other lines.

- Satisfied by: AutoLayout, EdgeRouting

1.4.1 **DSW-04.1 FourActionsTwoPerformers** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::FlowOrderInLanes::FourActionsTwoPerformers -->

WHEN `part1` performs the first and last and `part2` the second and third of four consecutive actions THEN the first two actions stand in one row and the last two in the row below

1.5 **DSW-05 DraggingDoesNotChangeThePerformer** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::DraggingDoesNotChangeThePerformer -->

Dropping an action in another lane SHALL NOT change the model. The action SHALL return to its performer's lane and the editor SHALL say why.

- Satisfied by: Gestures

1.5.1 **DSW-05.1 DropInAnotherLane** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::DraggingDoesNotChangeThePerformer::DropInAnotherLane -->

WHEN the user drops an action in the lane of another performer THEN the action is back in its own lane, a message says that the performer comes from the model, and the model text is unchanged

1.6 **DSW-06 SwimlaneSetting** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::SwimlaneSetting -->

Each Action Flow diagram SHALL have a setting that turns swimlanes on or off, which a user and an agent can change. The change SHALL be undoable and unsaved until the diagram is saved. Turning swimlanes off SHALL draw the flow without lanes.

- Satisfied by: DiagramState, DiagramCommands

1.6.1 **DSW-06.1 AgentTurnsLanesOn** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::SwimlaneSetting::AgentTurnsLanesOn -->

WHEN an agent turns swimlanes on for an open diagram THEN the diagram is laid out in lanes, the answer lists each lane with its actions, and the diagram is marked unsaved

1.7 **DSW-07 DefaultOfTheSetting** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::DefaultOfTheSetting -->

Swimlanes SHALL be on in a new Action Flow view whose actions have 2 to 6 performers (TBR), and off in other new views. An existing diagram without the setting SHALL be drawn without lanes.

- Satisfied by: DiagramState, DiagramTools

1.7.1 **DSW-07.1 NewView** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::DefaultOfTheSetting::NewView -->

WHEN a user creates an Action Flow view of a flow with three performers THEN it opens with three lanes

1.7.2 **DSW-07.2 OnePerformer** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::DefaultOfTheSetting::OnePerformer -->

WHEN a user creates an Action Flow view of a flow with one performer THEN it opens without lanes

1.7.3 **DSW-07.3 ExistingDiagram** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::DefaultOfTheSetting::ExistingDiagram -->

WHEN an Action Flow diagram saved by v0.13.0 is opened THEN it is drawn without lanes and is not marked unsaved

1.8 **DSW-08 FlowsWithManyPerformers** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::FlowsWithManyPerformers -->

When a tool creates an Action Flow view with more than 6 performers (TBR), its answer SHALL say that swimlanes are off for that reason and SHALL suggest splitting the flow or using a detail diagram. A user and an agent SHALL still be able to turn swimlanes on.

- Satisfied by: DiagramTools

1.8.1 **DSW-08.1 NinePerformers** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::FlowsWithManyPerformers::NinePerformers -->

WHEN an agent creates an Action Flow view of a flow with nine performers THEN the view has no lanes, and the answer gives the number of performers and the suggestion

1.8.2 **DSW-08.2 TurnedOnAnyway** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::FlowsWithManyPerformers::TurnedOnAnyway -->

WHEN the user turns swimlanes on for that view THEN nine lanes are drawn

1.9 **DSW-09 VariantsAreTiedToTheirVariation** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::VariantsAreTiedToTheirVariation -->

A variation SHALL list the variants that are not drawn as nodes in a `variants` compartment. A variant drawn as a node SHALL be joined to its drawn variation by the variant membership line of the standard: solid, with a circled plus at the variation.

- Satisfied by: DiagramViewModel, Renderer

1.9.1 **DSW-09.1 VariantsAsNodes** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::VariantsAreTiedToTheirVariation::VariantsAsNodes -->

WHEN a variation `engine` and its variants `engine4cyl` and `engine6cyl` are drawn THEN a line with a circled plus at `engine` joins each variant to it

1.9.2 **DSW-09.2 VariantsNotDrawn** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::VariantsAreTiedToTheirVariation::VariantsNotDrawn -->

WHEN only `engine` is drawn THEN its `variants` compartment lists `engine4cyl` and `engine6cyl`

1.10 **DSW-10 TimeSlicesAndSnapshotsAreTiedToTheirOccurrence** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::TimeSlicesAndSnapshotsAreTiedToTheirOccurrence -->

An occurrence SHALL list the time slices and snapshots that are not drawn as nodes in `timeslices` and `snapshots` compartments. One drawn as a node SHALL be joined to its drawn direct owner by the portion line of the standard: solid, with a notched disc at the owner.

- Satisfied by: DiagramViewModel, Renderer

1.10.1 **DSW-10.1 SnapshotOfATimeSlice** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::TimeSlicesAndSnapshotsAreTiedToTheirOccurrence::SnapshotOfATimeSlice -->

WHEN an individual, its time slice and a snapshot of that time slice are drawn THEN a portion line joins the time slice to the individual and another joins the snapshot to the time slice

1.11 **DSW-11 DerivedLinesAreReportedNotStored** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::DerivedLinesAreReportedNotStored -->

Reading a diagram with a tool SHALL list the variant and portion lines with their kind. They SHALL NOT be saved in the diagram file as elements of the diagram.

- Satisfied by: DiagramTools

1.11.1 **DSW-11.1 AgentReadsTheDiagram** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::DerivedLinesAreReportedNotStored::AgentReadsTheDiagram -->

WHEN an agent reads a diagram with a variation and two drawn variants THEN the answer has two lines of the kind `variant`, marked as derived

1.12 **DSW-12 AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame -->

Adding a step to an Action Flow view (the tools, a drop from the tree, Expose) SHALL place it in the node of its nearest shown owning action, else in the root's frame, when the root owns or inherits the step, directly or through part usages: the rule by which a new view places it. A step of a part that the root does not own SHALL stay outside the root. Adding SHALL NOT move nodes already on the diagram.

- Satisfied by: DiagramState, DiagramTools

1.12.1 **DSW-12.1 StepAddedLater** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame::StepAddedLater -->

WHEN a step performed by a part usage the root owns is added to a view that does not show it THEN it stands inside the root's frame, in the lane of its performer when lanes are on

1.12.2 **DSW-12.2 StepOfAPartOutsideTheRoot** (requirement) <!-- qn: ReqDiagramSwimlanes::DiagramSwimlanesCapability::AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame::StepOfAPartOutsideTheRoot -->

WHEN a step of a part that the root does not own is added THEN it stands outside the root's frame

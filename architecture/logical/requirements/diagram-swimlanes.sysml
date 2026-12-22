package ReqDiagramSwimlanes {
    private import Arch::*;
    requirement <'DSW'> DiagramSwimlanesCapability {
        doc /* Swimlanes in action diagrams: how actions are grouped into lanes by the part that performs them, and how lanes are drawn, edited and stored. */
        @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'DSW-01'> OneLanePerPerformer {
            doc /* An Action Flow view with swimlanes on SHALL draw one lane for each part that performs a drawn action. Each lane SHALL hold the actions of its performer and SHALL have a header with `«performer»` and the performer's name. Lanes SHALL stand side by side, touch each other, and share their top and bottom edge. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "One lane per performer"; }
            @Status { value = "implemented"; }
            requirement <'DSW-01.1'> ThreePerformers {
                doc /* WHEN a flow has actions performed by three parts and swimlanes are on THEN three lanes are drawn and each action is inside the lane of its performer */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "One lane per performer: Three performers"; }
            }
            requirement <'DSW-01.2'> PerformerInsideAPerformer {
                doc /* WHEN `part1` of `part0` performs an action THEN its lane is headed `part0.part1` and is not drawn inside another lane */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "One lane per performer: Performer inside a performer"; }
            }
            requirement <'DSW-01.3'> PerformersOwnedByTheFlow {
                doc /* WHEN the root action owns the two parts that perform its steps, and it has a decision, start and done THEN each step is in the lane of its part, the decision is in the lane of a neighbour, and the frame of the root is drawn around the lanes */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "One lane per performer: Performers owned by the flow"; }
            }
        }
        requirement <'DSW-02'> NodesWithoutAPerformer {
            doc /* An action that no part performs SHALL be in a lane headed with the name of the view's root. Start and done nodes SHALL stand outside the lanes. When no part performs any drawn action, no lane SHALL be drawn. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Nodes without a performer"; }
            @Status { value = "implemented"; }
            requirement <'DSW-02.1'> ActionWithoutAPerformer {
                doc /* WHEN one of four actions has no performer THEN it is in the root's lane and the other three are in their performers' lanes */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Nodes without a performer: Action without a performer"; }
            }
            requirement <'DSW-02.2'> NoPerformerAtAll {
                doc /* WHEN swimlanes are on and no part performs any of the drawn actions THEN the flow is drawn without lanes, and the summary says that no part performs the actions */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Nodes without a performer: No performer at all"; }
            }
        }
        requirement <'DSW-03'> LanesComeFromTheModel {
            doc /* Lanes SHALL follow the model each time the diagram is drawn. The diagram file SHALL hold only whether swimlanes are on. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Lanes come from the model"; }
            @Status { value = "implemented"; }
            requirement <'DSW-03.1'> PerformerRenamed {
                doc /* WHEN a performing part is renamed THEN its lane shows the new name and the diagram file needs no change for the lane */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Lanes come from the model: Performer renamed"; }
            }
            requirement <'DSW-03.2'> ActionMovedToAnotherPerformer {
                doc /* WHEN a `perform action` is moved to another part in the model text THEN the action is drawn in the other part's lane */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Lanes come from the model: Action moved to another performer"; }
            }
        }
        requirement <'DSW-04'> FlowOrderInLanes {
            doc /* Laying out a flow with lanes SHALL place an action level with or below the action it follows, except where the flow loops back. Lines between lanes SHALL count as crossings where they cross other lines. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Flow order in lanes"; }
            @Status { value = "implemented"; }
            requirement <'DSW-04.1'> FourActionsTwoPerformers {
                doc /* WHEN `part1` performs the first and last and `part2` the second and third of four consecutive actions THEN the first two actions stand in one row and the last two in the row below */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Flow order in lanes: Four actions, two performers"; }
            }
        }
        requirement <'DSW-05'> DraggingDoesNotChangeThePerformer {
            doc /* Dropping an action in another lane SHALL NOT change the model. The action SHALL return to its performer's lane and the editor SHALL say why. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Dragging does not change the performer"; }
            @Status { value = "implemented"; }
            requirement <'DSW-05.1'> DropInAnotherLane {
                doc /* WHEN the user drops an action in the lane of another performer THEN the action is back in its own lane, a message says that the performer comes from the model, and the model text is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Dragging does not change the performer: Drop in another lane"; }
            }
        }
        requirement <'DSW-06'> SwimlaneSetting {
            doc /* Each Action Flow diagram SHALL have a setting that turns swimlanes on or off, which a user and an agent can change. The change SHALL be undoable and unsaved until the diagram is saved. Turning swimlanes off SHALL draw the flow without lanes. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Swimlane setting"; }
            @Status { value = "implemented"; }
            requirement <'DSW-06.1'> AgentTurnsLanesOn {
                doc /* WHEN an agent turns swimlanes on for an open diagram THEN the diagram is laid out in lanes, the answer lists each lane with its actions, and the diagram is marked unsaved */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Swimlane setting: Agent turns lanes on"; }
            }
        }
        requirement <'DSW-07'> DefaultOfTheSetting {
            doc /* Swimlanes SHALL be on in a new Action Flow view whose actions have 2 to 6 performers (TBR), and off in other new views. An existing diagram without the setting SHALL be drawn without lanes. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Default of the setting"; }
            @Status { value = "implemented"; }
            requirement <'DSW-07.1'> NewView {
                doc /* WHEN a user creates an Action Flow view of a flow with three performers THEN it opens with three lanes */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Default of the setting: New view"; }
            }
            requirement <'DSW-07.2'> OnePerformer {
                doc /* WHEN a user creates an Action Flow view of a flow with one performer THEN it opens without lanes */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Default of the setting: One performer"; }
            }
            requirement <'DSW-07.3'> ExistingDiagram {
                doc /* WHEN an Action Flow diagram saved by v0.13.0 is opened THEN it is drawn without lanes and is not marked unsaved */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Default of the setting: Existing diagram"; }
            }
        }
        requirement <'DSW-08'> FlowsWithManyPerformers {
            doc /* When a tool creates an Action Flow view with more than 6 performers (TBR), its answer SHALL say that swimlanes are off for that reason and SHALL suggest splitting the flow or using a detail diagram. A user and an agent SHALL still be able to turn swimlanes on. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Flows with many performers"; }
            @Status { value = "implemented"; }
            requirement <'DSW-08.1'> NinePerformers {
                doc /* WHEN an agent creates an Action Flow view of a flow with nine performers THEN the view has no lanes, and the answer gives the number of performers and the suggestion */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Flows with many performers: Nine performers"; }
            }
            requirement <'DSW-08.2'> TurnedOnAnyway {
                doc /* WHEN the user turns swimlanes on for that view THEN nine lanes are drawn */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Flows with many performers: Turned on anyway"; }
            }
        }
        requirement <'DSW-09'> VariantsAreTiedToTheirVariation {
            doc /* A variation SHALL list the variants that are not drawn as nodes in a `variants` compartment. A variant drawn as a node SHALL be joined to its drawn variation by the variant membership line of the standard: solid, with a circled plus at the variation. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Variants are tied to their variation"; }
            @Status { value = "implemented"; }
            requirement <'DSW-09.1'> VariantsAsNodes {
                doc /* WHEN a variation `engine` and its variants `engine4cyl` and `engine6cyl` are drawn THEN a line with a circled plus at `engine` joins each variant to it */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Variants are tied to their variation: Variants as nodes"; }
            }
            requirement <'DSW-09.2'> VariantsNotDrawn {
                doc /* WHEN only `engine` is drawn THEN its `variants` compartment lists `engine4cyl` and `engine6cyl` */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Variants are tied to their variation: Variants not drawn"; }
            }
        }
        requirement <'DSW-10'> TimeSlicesAndSnapshotsAreTiedToTheirOccurrence {
            doc /* An occurrence SHALL list the time slices and snapshots that are not drawn as nodes in `timeslices` and `snapshots` compartments. One drawn as a node SHALL be joined to its drawn direct owner by the portion line of the standard: solid, with a notched disc at the owner. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Time slices and snapshots are tied to their occurrence"; }
            @Status { value = "implemented"; }
            requirement <'DSW-10.1'> SnapshotOfATimeSlice {
                doc /* WHEN an individual, its time slice and a snapshot of that time slice are drawn THEN a portion line joins the time slice to the individual and another joins the snapshot to the time slice */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Time slices and snapshots are tied to their occurrence: Snapshot of a time slice"; }
            }
        }
        requirement <'DSW-11'> DerivedLinesAreReportedNotStored {
            doc /* Reading a diagram with a tool SHALL list the variant and portion lines with their kind. They SHALL NOT be saved in the diagram file as elements of the diagram. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Derived lines are reported, not stored"; }
            @Status { value = "implemented"; }
            requirement <'DSW-11.1'> AgentReadsTheDiagram {
                doc /* WHEN an agent reads a diagram with a variation and two drawn variants THEN the answer has two lines of the kind `variant`, marked as derived */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "Derived lines are reported, not stored: Agent reads the diagram"; }
            }
        }
        requirement <'DSW-12'> AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame {
            doc /* Adding a step to an Action Flow view (the tools, a drop from the tree, Expose) SHALL place it in the node of its nearest shown owning action, else in the root's frame, when the root owns or inherits the step, directly or through part usages: the rule by which a new view places it. A step of a part that the root does not own SHALL stay outside the root. Adding SHALL NOT move nodes already on the diagram. */
            @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "A step that belongs to the root is added inside the root's frame"; }
            @Status { value = "implemented"; }
            requirement <'DSW-12.1'> StepAddedLater {
                doc /* WHEN a step performed by a part usage the root owns is added to a view that does not show it THEN it stands inside the root's frame, in the lane of its performer when lanes are on */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "A step that belongs to the root is added inside the root's frame: Step added later"; }
            }
            requirement <'DSW-12.2'> StepOfAPartOutsideTheRoot {
                doc /* WHEN a step of a part that the root does not own is added THEN it stands outside the root's frame */
                @SpecRef { spec = "openspec/specs/diagram-swimlanes/spec.md"; title = "A step that belongs to the root is added inside the root's frame: Step of a part outside the root"; }
            }
        }
    }
    satisfy DiagramSwimlanesCapability::OneLanePerPerformer by DiagramWebviewStructure::Renderer;
    satisfy DiagramSwimlanesCapability::OneLanePerPerformer by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramSwimlanesCapability::NodesWithoutAPerformer by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramSwimlanesCapability::NodesWithoutAPerformer by DiagramWebviewStructure::Renderer;
    satisfy DiagramSwimlanesCapability::LanesComeFromTheModel by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramSwimlanesCapability::LanesComeFromTheModel by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramSwimlanesCapability::FlowOrderInLanes by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramSwimlanesCapability::FlowOrderInLanes by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramSwimlanesCapability::DraggingDoesNotChangeThePerformer by DiagramWebviewStructure::Gestures;
    satisfy DiagramSwimlanesCapability::SwimlaneSetting by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramSwimlanesCapability::SwimlaneSetting by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramSwimlanesCapability::DefaultOfTheSetting by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramSwimlanesCapability::DefaultOfTheSetting by RustCoreEditStructure::DiagramTools;
    satisfy DiagramSwimlanesCapability::FlowsWithManyPerformers by RustCoreEditStructure::DiagramTools;
    satisfy DiagramSwimlanesCapability::VariantsAreTiedToTheirVariation by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramSwimlanesCapability::VariantsAreTiedToTheirVariation by DiagramWebviewStructure::Renderer;
    satisfy DiagramSwimlanesCapability::TimeSlicesAndSnapshotsAreTiedToTheirOccurrence by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramSwimlanesCapability::TimeSlicesAndSnapshotsAreTiedToTheirOccurrence by DiagramWebviewStructure::Renderer;
    satisfy DiagramSwimlanesCapability::DerivedLinesAreReportedNotStored by RustCoreEditStructure::DiagramTools;
    satisfy DiagramSwimlanesCapability::AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramSwimlanesCapability::AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame by RustCoreEditStructure::DiagramTools;
    // derived from 8 of 12 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy DiagramSwimlanesCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 6 of 12 requirements (leaves of DiagramWebview satisfy them); not a judgement of its own
    satisfy DiagramSwimlanesCapability by DiagramWebviewStructure::DiagramWebview;
    // derived from 4 of 12 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy DiagramSwimlanesCapability by RustCoreStructure::RustCore;
}

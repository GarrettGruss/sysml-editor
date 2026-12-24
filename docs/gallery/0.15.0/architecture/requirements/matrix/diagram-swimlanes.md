_Exported from package `ReqDiagramSwimlanes` on 2026-12-24T15:24:46Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | DSW | DiagramSwimlanesCapability | ExtensionHost; DiagramWebview; RustCore |  |  | no verification |
| 1.1 | DSW-01 | OneLanePerPerformer | Renderer; DiagramViewModel |  |  | no verification |
| 1.1.1 | DSW-01.1 | ThreePerformers | Renderer (via DSW-01 OneLanePerPerformer); DiagramViewModel (via DSW-01 OneLanePerPerformer) |  |  | no verification |
| 1.1.2 | DSW-01.2 | PerformerInsideAPerformer | Renderer (via DSW-01 OneLanePerPerformer); DiagramViewModel (via DSW-01 OneLanePerPerformer) |  |  | no verification |
| 1.1.3 | DSW-01.3 | PerformersOwnedByTheFlow | Renderer (via DSW-01 OneLanePerPerformer); DiagramViewModel (via DSW-01 OneLanePerPerformer) |  |  | no verification |
| 1.2 | DSW-02 | NodesWithoutAPerformer | DiagramViewModel; Renderer |  |  | no verification |
| 1.2.1 | DSW-02.1 | ActionWithoutAPerformer | DiagramViewModel (via DSW-02 NodesWithoutAPerformer); Renderer (via DSW-02 NodesWithoutAPerformer) |  |  | no verification |
| 1.2.2 | DSW-02.2 | NoPerformerAtAll | DiagramViewModel (via DSW-02 NodesWithoutAPerformer); Renderer (via DSW-02 NodesWithoutAPerformer) |  |  | no verification |
| 1.3 | DSW-03 | LanesComeFromTheModel | DiagramViewModel; DiagramState |  |  | no verification |
| 1.3.1 | DSW-03.1 | PerformerRenamed | DiagramViewModel (via DSW-03 LanesComeFromTheModel); DiagramState (via DSW-03 LanesComeFromTheModel) |  |  | no verification |
| 1.3.2 | DSW-03.2 | ActionMovedToAnotherPerformer | DiagramViewModel (via DSW-03 LanesComeFromTheModel); DiagramState (via DSW-03 LanesComeFromTheModel) |  |  | no verification |
| 1.4 | DSW-04 | FlowOrderInLanes | AutoLayout; EdgeRouting |  |  | no verification |
| 1.4.1 | DSW-04.1 | FourActionsTwoPerformers | AutoLayout (via DSW-04 FlowOrderInLanes); EdgeRouting (via DSW-04 FlowOrderInLanes) |  |  | no verification |
| 1.5 | DSW-05 | DraggingDoesNotChangeThePerformer | Gestures |  |  | no verification |
| 1.5.1 | DSW-05.1 | DropInAnotherLane | Gestures (via DSW-05 DraggingDoesNotChangeThePerformer) |  |  | no verification |
| 1.6 | DSW-06 | SwimlaneSetting | DiagramState; DiagramCommands |  |  | no verification |
| 1.6.1 | DSW-06.1 | AgentTurnsLanesOn | DiagramState (via DSW-06 SwimlaneSetting); DiagramCommands (via DSW-06 SwimlaneSetting) |  |  | no verification |
| 1.7 | DSW-07 | DefaultOfTheSetting | DiagramState; DiagramTools |  |  | no verification |
| 1.7.1 | DSW-07.1 | NewView | DiagramState (via DSW-07 DefaultOfTheSetting); DiagramTools (via DSW-07 DefaultOfTheSetting) |  |  | no verification |
| 1.7.2 | DSW-07.2 | OnePerformer | DiagramState (via DSW-07 DefaultOfTheSetting); DiagramTools (via DSW-07 DefaultOfTheSetting) |  |  | no verification |
| 1.7.3 | DSW-07.3 | ExistingDiagram | DiagramState (via DSW-07 DefaultOfTheSetting); DiagramTools (via DSW-07 DefaultOfTheSetting) |  |  | no verification |
| 1.8 | DSW-08 | FlowsWithManyPerformers | DiagramTools |  |  | no verification |
| 1.8.1 | DSW-08.1 | NinePerformers | DiagramTools (via DSW-08 FlowsWithManyPerformers) |  |  | no verification |
| 1.8.2 | DSW-08.2 | TurnedOnAnyway | DiagramTools (via DSW-08 FlowsWithManyPerformers) |  |  | no verification |
| 1.9 | DSW-09 | VariantsAreTiedToTheirVariation | DiagramViewModel; Renderer |  |  | no verification |
| 1.9.1 | DSW-09.1 | VariantsAsNodes | DiagramViewModel (via DSW-09 VariantsAreTiedToTheirVariation); Renderer (via DSW-09 VariantsAreTiedToTheirVariation) |  |  | no verification |
| 1.9.2 | DSW-09.2 | VariantsNotDrawn | DiagramViewModel (via DSW-09 VariantsAreTiedToTheirVariation); Renderer (via DSW-09 VariantsAreTiedToTheirVariation) |  |  | no verification |
| 1.10 | DSW-10 | TimeSlicesAndSnapshotsAreTiedToTheirOccurrence | DiagramViewModel; Renderer |  |  | no verification |
| 1.10.1 | DSW-10.1 | SnapshotOfATimeSlice | DiagramViewModel (via DSW-10 TimeSlicesAndSnapshotsAreTiedToTheirOccurrence); Renderer (via DSW-10 TimeSlicesAndSnapshotsAreTiedToTheirOccurrence) |  |  | no verification |
| 1.11 | DSW-11 | DerivedLinesAreReportedNotStored | DiagramTools |  |  | no verification |
| 1.11.1 | DSW-11.1 | AgentReadsTheDiagram | DiagramTools (via DSW-11 DerivedLinesAreReportedNotStored) |  |  | no verification |
| 1.12 | DSW-12 | AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame | DiagramState; DiagramTools |  |  | no verification |
| 1.12.1 | DSW-12.1 | StepAddedLater | DiagramState (via DSW-12 AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame); DiagramTools (via DSW-12 AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame) |  |  | no verification |
| 1.12.2 | DSW-12.2 | StepOfAPartOutsideTheRoot | DiagramState (via DSW-12 AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame); DiagramTools (via DSW-12 AStepThatBelongsToTheRootIsAddedInsideTheRootSFrame) |  |  | no verification |

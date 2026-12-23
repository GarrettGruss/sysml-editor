_Exported from package `ReqDiagramLayout` on 2026-12-22T23:40:27Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | DLY | DiagramLayoutCapability | RustCore; ExtensionHost; DiagramWebview; Cli |  |  | no verification |
| 1.1 | DLY-01 | ReadabilityBar | DiagramCheck; EdgeRouting; DiagramList |  |  | no verification |
| 1.1.1 | DLY-01.1 | DiagramThatMissesTheBar | DiagramCheck (via DLY-01 ReadabilityBar); EdgeRouting (via DLY-01 ReadabilityBar); DiagramList (via DLY-01 ReadabilityBar) |  |  | no verification |
| 1.2 | DLY-02 | CrossingsAreCountedAsDrawn | EdgeRouting; DiagramCheck |  |  | no verification |
| 1.2.1 | DLY-02.1 | DerivedLinesCross | EdgeRouting (via DLY-02 CrossingsAreCountedAsDrawn); DiagramCheck (via DLY-02 CrossingsAreCountedAsDrawn) |  |  | no verification |
| 1.2.2 | DLY-02.2 | SavedDiagram | EdgeRouting (via DLY-02 CrossingsAreCountedAsDrawn); DiagramCheck (via DLY-02 CrossingsAreCountedAsDrawn) |  |  | no verification |
| 1.3 | DLY-03 | LayoutWithoutOptions | AutoLayout; DiagramAgentService |  |  | no verification |
| 1.3.1 | DLY-03.1 | Hub | AutoLayout (via DLY-03 LayoutWithoutOptions); DiagramAgentService (via DLY-03 LayoutWithoutOptions) |  |  | no verification |
| 1.3.2 | DLY-03.2 | TwoSidedDiagram | AutoLayout (via DLY-03 LayoutWithoutOptions); DiagramAgentService (via DLY-03 LayoutWithoutOptions) |  |  | no verification |
| 1.3.3 | DLY-03.3 | ModelChangesLater | AutoLayout (via DLY-03 LayoutWithoutOptions); DiagramAgentService (via DLY-03 LayoutWithoutOptions) |  |  | no verification |
| 1.4 | DLY-04 | AWorseLayoutIsNotApplied | AutoLayout; DiagramAgentService |  |  | no verification |
| 1.4.1 | DLY-04.1 | CurrentLayoutIsBetter | AutoLayout (via DLY-04 AWorseLayoutIsNotApplied); DiagramAgentService (via DLY-04 AWorseLayoutIsNotApplied) |  |  | no verification |
| 1.5 | DLY-05 | LayoutOfAClosedDiagram | DiagramAgentService; DiagramTools |  |  | no verification |
| 1.5.1 | DLY-05.1 | ClosedDiagram | DiagramAgentService (via DLY-05 LayoutOfAClosedDiagram); DiagramTools (via DLY-05 LayoutOfAClosedDiagram) |  |  | no verification |
| 1.5.2 | DLY-05.2 | NoEditor | DiagramAgentService (via DLY-05 LayoutOfAClosedDiagram); DiagramTools (via DLY-05 LayoutOfAClosedDiagram) |  |  | no verification |
| 1.6 | DLY-06 | LayoutOfAnOpenDiagramStaysUnsaved | DiagramEditorPanel; DiagramAgentService |  |  | no verification |
| 1.6.1 | DLY-06.1 | OpenDiagram | DiagramEditorPanel (via DLY-06 LayoutOfAnOpenDiagramStaysUnsaved); DiagramAgentService (via DLY-06 LayoutOfAnOpenDiagramStaysUnsaved) |  |  | no verification |
| 1.7 | DLY-07 | PositionsPlacedByHandAreKept | AutoLayout; DiagramAgentService |  |  | no verification |
| 1.7.1 | DLY-07.1 | TwoNodesPlacedByHand | AutoLayout (via DLY-07 PositionsPlacedByHandAreKept); DiagramAgentService (via DLY-07 PositionsPlacedByHandAreKept) |  |  | no verification |
| 1.7.2 | DLY-07.2 | CallerAsksToReplace | AutoLayout (via DLY-07 PositionsPlacedByHandAreKept); DiagramAgentService (via DLY-07 PositionsPlacedByHandAreKept) |  |  | no verification |
| 1.8 | DLY-08 | LayoutAnswer | DiagramAgentService |  |  | no verification |
| 1.8.1 | DLY-08.1 | DiagramMeetsTheBar | DiagramAgentService (via DLY-08 LayoutAnswer) |  |  | no verification |
| 1.9 | DLY-09 | DiagramList | DiagramList |  |  | no verification |
| 1.9.1 | DLY-09.1 | OnlySomeLines | DiagramList (via DLY-09 DiagramList) |  |  | no verification |
| 1.9.2 | DLY-09.2 | LineThatCannotBeLeftOut | DiagramList (via DLY-09 DiagramList) |  |  | no verification |
| 1.9.3 | DLY-09.3 | Rename | DiagramList (via DLY-09 DiagramList) |  |  | no verification |
| 1.9.4 | DLY-09.4 | UnknownName | DiagramList (via DLY-09 DiagramList) |  |  | no verification |
| 1.10 | DLY-10 | BuildAllListedDiagrams | DiagramAgentService; DiagramListCommands; DiagramCommands |  |  | no verification |
| 1.10.1 | DLY-10.1 | FirstBuild | DiagramAgentService (via DLY-10 BuildAllListedDiagrams); DiagramListCommands (via DLY-10 BuildAllListedDiagrams); DiagramCommands (via DLY-10 BuildAllListedDiagrams) |  |  | no verification |
| 1.10.2 | DLY-10.2 | ElementPatternGainsAnElement | DiagramAgentService (via DLY-10 BuildAllListedDiagrams); DiagramListCommands (via DLY-10 BuildAllListedDiagrams); DiagramCommands (via DLY-10 BuildAllListedDiagrams) |  |  | no verification |
| 1.10.3 | DLY-10.3 | OpenDiagramWithUnsavedChanges | DiagramAgentService (via DLY-10 BuildAllListedDiagrams); DiagramListCommands (via DLY-10 BuildAllListedDiagrams); DiagramCommands (via DLY-10 BuildAllListedDiagrams) |  |  | no verification |
| 1.11 | DLY-11 | BuildChangesOnlyWhatMustChange | DiagramTools; AutoLayout |  |  | no verification |
| 1.11.1 | DLY-11.1 | RefreshAfterAModelEdit | DiagramTools (via DLY-11 BuildChangesOnlyWhatMustChange); AutoLayout (via DLY-11 BuildChangesOnlyWhatMustChange) |  |  | no verification |
| 1.12 | DLY-12 | ABuildKeepsWhatTheUserAdded | DiagramTools |  |  | no verification |
| 1.12.1 | DLY-12.1 | NodeAddedByHand | DiagramTools (via DLY-12 ABuildKeepsWhatTheUserAdded) |  |  | no verification |
| 1.12.2 | DLY-12.2 | CallerAsksToRemove | DiagramTools (via DLY-12 ABuildKeepsWhatTheUserAdded) |  |  | no verification |
| 1.12.3 | DLY-12.3 | ElementDeletedFromTheModel | DiagramTools (via DLY-12 ABuildKeepsWhatTheUserAdded) |  |  | no verification |
| 1.12.4 | DLY-12.4 | SyntaxErrorInTheModel | DiagramTools (via DLY-12 ABuildKeepsWhatTheUserAdded) |  |  | no verification |
| 1.13 | DLY-13 | BuildWithoutAnEditor | DiagramListCommands; DiagramTools |  |  | no verification |
| 1.13.1 | DLY-13.1 | NoEditor | DiagramListCommands (via DLY-13 BuildWithoutAnEditor); DiagramTools (via DLY-13 BuildWithoutAnEditor) |  |  | no verification |
| 1.14 | DLY-14 | CheckWithoutAnEditor | DiagramListCommands; DiagramTools |  |  | no verification |
| 1.14.1 | DLY-14.1 | DiagramOutOfDate | DiagramListCommands (via DLY-14 CheckWithoutAnEditor); DiagramTools (via DLY-14 CheckWithoutAnEditor) |  |  | no verification |
| 1.14.2 | DLY-14.2 | NodeThatIsNotListed | DiagramListCommands (via DLY-14 CheckWithoutAnEditor); DiagramTools (via DLY-14 CheckWithoutAnEditor) |  |  | no verification |
| 1.15 | DLY-15 | LayoutGroups | AutoLayout; DiagramFile |  |  | no verification |
| 1.15.1 | DLY-15.1 | TwoAlgorithms | AutoLayout (via DLY-15 LayoutGroups); DiagramFile (via DLY-15 LayoutGroups) |  |  | no verification |
| 1.15.2 | DLY-15.2 | MembersInDifferentContainers | AutoLayout (via DLY-15 LayoutGroups); DiagramFile (via DLY-15 LayoutGroups) |  |  | no verification |
| 1.15.3 | DLY-15.3 | OverlappingGroups | AutoLayout (via DLY-15 LayoutGroups); DiagramFile (via DLY-15 LayoutGroups) |  |  | no verification |
| 1.16 | DLY-16 | GroupsAreViewData | DiagramFile; DiagramState |  |  | no verification |
| 1.16.1 | DLY-16.1 | OlderEditor | DiagramFile (via DLY-16 GroupsAreViewData); DiagramState (via DLY-16 GroupsAreViewData) |  |  | no verification |
| 1.16.2 | DLY-16.2 | MemberRenamed | DiagramFile (via DLY-16 GroupsAreViewData); DiagramState (via DLY-16 GroupsAreViewData) |  |  | no verification |
| 1.16.3 | DLY-16.3 | NewNode | DiagramFile (via DLY-16 GroupsAreViewData); DiagramState (via DLY-16 GroupsAreViewData) |  |  | no verification |
| 1.17 | DLY-17 | ChoiceOfAlgorithm | AutoLayout; DiagramLayoutCommands |  |  | no verification |
| 1.17.1 | DLY-17.1 | LinesInACircle | AutoLayout (via DLY-17 ChoiceOfAlgorithm); DiagramLayoutCommands (via DLY-17 ChoiceOfAlgorithm) |  |  | no verification |
| 1.17.2 | DLY-17.2 | GroupTheSelection | AutoLayout (via DLY-17 ChoiceOfAlgorithm); DiagramLayoutCommands (via DLY-17 ChoiceOfAlgorithm) |  |  | no verification |
| 1.18 | DLY-18 | SizeLimit | DiagramLint; DiagramList; DiagramAgentService |  |  | no verification |
| 1.18.1 | DLY-18.1 | OverTheLimit | DiagramLint (via DLY-18 SizeLimit); DiagramList (via DLY-18 SizeLimit); DiagramAgentService (via DLY-18 SizeLimit) |  |  | no verification |
| 1.19 | DLY-19 | NodeSizeFollowsItsLines | AutoLayout |  |  | no verification |
| 1.19.1 | DLY-19.1 | ManyLines | AutoLayout (via DLY-19 NodeSizeFollowsItsLines) |  |  | no verification |
| 1.20 | DLY-20 | LayoutBenchmark | out of scope |  |  | no verification |
| 1.20.1 | DLY-20.1 | CompareTwoVersions | out of scope |  |  | no verification |

Not satisfied by a part of the system, on purpose:

- **DLY-20** (out of scope): Test tooling: the benchmark of 30 diagrams is test/benchmark/layout, outside the shipped code.

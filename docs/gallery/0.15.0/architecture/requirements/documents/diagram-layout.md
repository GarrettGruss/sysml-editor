_Exported from package `ReqDiagramLayout` on 2026-12-24T15:24:01Z. A snapshot: regenerate it to refresh._

# ReqDiagramLayout <!-- qn: ReqDiagramLayout -->

1 **DLY DiagramLayoutCapability** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability -->

The goal is 80% less agent effort on layout. The capability covers automatic layout, groups, answers, diagram list, size limit, node size, benchmark.

- Satisfied by: DiagramWebview, ExtensionHost, RustCore, Cli

1.1 **DLY-01 ReadabilityBar** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::ReadabilityBar -->

The system SHALL judge a laid-out diagram by one set of rules: every node and line resolves, at most 10 line crossings, no line through a node it does not end on, no overlapping nodes, no label over a node, and no line or label outside the drawing. The crossing limit SHALL be adjustable per project.

- Satisfied by: DiagramCheck, EdgeRouting, DiagramList

1.1.1 **DLY-01.1 DiagramThatMissesTheBar** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::ReadabilityBar::DiagramThatMissesTheBar -->

WHEN a laid-out diagram has 14 crossings and a line that runs through a node THEN it is reported as not meeting the bar, with both problems and the lines concerned

1.2 **DLY-02 CrossingsAreCountedAsDrawn** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::CrossingsAreCountedAsDrawn -->

Line crossings SHALL be counted on every line the diagram draws, including lines derived from the model.

- Satisfied by: EdgeRouting, DiagramCheck

1.2.1 **DLY-02.1 DerivedLinesCross** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::CrossingsAreCountedAsDrawn::DerivedLinesCross -->

WHEN two allocation lines that are not stored in the diagram file cross in the drawing THEN the reported count includes that crossing

1.2.2 **DLY-02.2 SavedDiagram** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::CrossingsAreCountedAsDrawn::SavedDiagram -->

WHEN a diagram is laid out and saved, and then checked without the editor THEN the check reports the same number of crossings as the editor

1.3 **DLY-03 LayoutWithoutOptions** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutWithoutOptions -->

A layout request that names only the diagram SHALL choose the layout from the diagram's kind and shape and SHALL apply the best of the layouts it tried. The choice SHALL NOT be stored in the diagram.

- Satisfied by: AutoLayout, DiagramAgentService

1.3.1 **DLY-03.1 Hub** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutWithoutOptions::Hub -->

WHEN an interconnection diagram has a part with ten interfaces to ten other parts and is laid out without options THEN the part stands between two columns of its partners and the diagram meets the bar

1.3.2 **DLY-03.2 TwoSidedDiagram** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutWithoutOptions::TwoSidedDiagram -->

WHEN a diagram of 7 components and 18 code modules joined by allocations is laid out without options THEN the components and the modules stand in separate columns and the diagram meets the bar

1.3.3 **DLY-03.3 ModelChangesLater** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutWithoutOptions::ModelChangesLater -->

WHEN the hub loses most of its interfaces and the diagram is laid out again without options THEN the layout is chosen again from the new shape

1.4 **DLY-04 AWorseLayoutIsNotApplied** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::AWorseLayoutIsNotApplied -->

When every new layout is worse than the current one, the system SHALL keep the current layout and say so, unless the request forces the new one.

- Satisfied by: AutoLayout, DiagramAgentService

1.4.1 **DLY-04.1 CurrentLayoutIsBetter** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::AWorseLayoutIsNotApplied::CurrentLayoutIsBetter -->

WHEN a diagram has 2 crossings and the best new layout has 5 THEN the diagram is unchanged and the answer says that the layout was kept

1.5 **DLY-05 LayoutOfAClosedDiagram** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutOfAClosedDiagram -->

With the editor running, a layout request for a diagram that is not open SHALL lay it out and save it. Without an editor the request SHALL be refused and change nothing.

- Satisfied by: DiagramAgentService, DiagramTools

1.5.1 **DLY-05.1 ClosedDiagram** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutOfAClosedDiagram::ClosedDiagram -->

WHEN an agent asks for the layout of a closed diagram THEN the file holds the new positions and routes, and no editor tab was opened

1.5.2 **DLY-05.2 NoEditor** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutOfAClosedDiagram::NoEditor -->

WHEN an agent asks for a layout and no editor is running THEN the request is refused and the file is unchanged

1.6 **DLY-06 LayoutOfAnOpenDiagramStaysUnsaved** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutOfAnOpenDiagramStaysUnsaved -->

A layout request for a diagram that is open in an editor SHALL change only the open diagram, as one undoable step. The file SHALL NOT change until the user saves.

- Satisfied by: DiagramEditorPanel, DiagramAgentService

1.6.1 **DLY-06.1 OpenDiagram** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutOfAnOpenDiagramStaysUnsaved::OpenDiagram -->

WHEN an agent asks for the layout of a diagram that is open in an editor THEN the editor shows the new layout and marks the diagram unsaved, and the file is unchanged

1.7 **DLY-07 PositionsPlacedByHandAreKept** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::PositionsPlacedByHandAreKept -->

A layout request from an agent and a build SHALL keep the position and size of every node that the user placed by hand, unless the caller asks to replace them. The answer SHALL say how many were kept.

- Satisfied by: AutoLayout, DiagramAgentService

1.7.1 **DLY-07.1 TwoNodesPlacedByHand** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::PositionsPlacedByHandAreKept::TwoNodesPlacedByHand -->

WHEN the user moved two nodes, saved and closed the diagram, and an agent asks for its layout THEN the two nodes are where the user put them, the others are laid out around them, and the answer says that two were kept

1.7.2 **DLY-07.2 CallerAsksToReplace** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::PositionsPlacedByHandAreKept::CallerAsksToReplace -->

WHEN the agent asks for the layout again and asks to replace the positions placed by hand THEN all nodes that are not pinned are laid out

1.8 **DLY-08 LayoutAnswer** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutAnswer -->

The answer to a layout request SHALL say whether the diagram meets the bar, list its problems, give the number of turns of the lines, and name the layout used. It SHALL NOT include the lists of nodes and lines unless asked for.

- Satisfied by: DiagramAgentService

1.8.1 **DLY-08.1 DiagramMeetsTheBar** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutAnswer::DiagramMeetsTheBar -->

WHEN a diagram with 25 nodes is laid out and meets the bar THEN the answer says so without listing the nodes

1.9 **DLY-21 FewerTurnsInLaidOutLines** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::FewerTurnsInLaidOutLines -->

After a layout, each line that the layout engine drew SHALL be compared with routes of fewer turns, with every side of its two nodes and several places along each side. The route with fewer turns SHALL replace it when it is no worse in the router's first six goals, adds no crossing, does not run through the space inside a self loop, ends at least 18 px from another end on the same side of a node (the distance below which the drawing spreads ends), runs no nearer than 8 px beside another line (16 px beside a line between the same two nodes, TBR), and keeps its 16 px at both ends. Labels are placed after the lines: no more labels than before SHALL touch another line, the label of a self loop SHALL stay beside its loop, and a route that breaks this SHALL be given up. A tree of lines that share a stem, a self loop and an end that is fixed (a port, a pin, a lifeline, a row of the parts compartment) SHALL stay as they are. A diagram of more than 120 lines (TBR) SHALL keep the lines of the layout engine. Of two layouts that meet the bar with about the same crossings, the one with clearly fewer turns SHALL win (4 turns and a fifth, TBR), and fewer crossings SHALL win unless they cost more than 4 turns each (TBR). The router SHALL also compare a first route that has no fault with routes of fewer bends.

- Satisfied by: AutoLayout, EdgeRouting

1.9.1 **DLY-21.1 ALineWithNeedlessTurns** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::FewerTurnsInLaidOutLines::ALineWithNeedlessTurns -->

WHEN a diagram is laid out and a line between two boxes that face each other runs with two turns where a straight line fits and meets all the rules above THEN the line is drawn straight, and the number of turns of the diagram is lower than the layout engine's routes had

1.9.2 **DLY-21.2 TheSimplerRouteWouldCrossAnotherLine** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::FewerTurnsInLaidOutLines::TheSimplerRouteWouldCrossAnotherLine -->

WHEN the only route with fewer turns for a line crosses a line that the first route does not cross THEN the line keeps its route

1.10 **DLY-22 RoutesDrawnByHandStay** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::RoutesDrawnByHandStay -->

A line whose route the user drew by hand (a dragged segment, an added or moved bend, an end point moved to another place, or the same by a gesture of an agent) SHALL carry a mark in the diagram file, optional, so that older files stay valid and the released v0.14.0 opens a file with it. Auto layout, the layout and build tools, the line that follows a moved node, commands that only align or size nodes, and a drag that is cancelled or changes nothing SHALL NOT set the mark. Auto layout SHALL place the nodes as if no line were marked and SHALL take each marked route along to the new places of its two nodes: it leaves and enters on the same sides, with as many bends in the same order, and its legs keep their relation to the nodes. The line SHALL keep its route and its mark when the result meets the rules of the router (ends on the borders, through no node, setback, distance to nodes and parallel lines, no loop over itself), no worse than the user drew it; otherwise the layout SHALL draw the line again and take the mark away. Automatic lines SHALL keep their rules beside the kept lines, which they may cross. The same SHALL hold for the layout of a selection or a group, also for marked lines that join it to the rest. The message after a layout, the answer of `sysml_layout_diagram` and the note of `sysml_build_diagrams` SHALL say how many lines were kept and how many were drawn again, and when the kept lines bring more crossings or other problems, how many. Reset Route on a line SHALL remove its route and its mark; Undo SHALL give both back.

- Satisfied by: AutoLayout, Renderer, DiagramAgentService

1.10.1 **DLY-22.1 ALayoutKeepsARoute** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::RoutesDrawnByHandStay::ALayoutKeepsARoute -->

WHEN the user drags a segment of a line, adds a node to the diagram and runs Auto Layout, which moves the two nodes of that line apart THEN the line leaves and enters its nodes on the same sides with the same bends, it keeps its mark, and the message says that one line was kept

1.10.2 **DLY-22.2 ALayoutDrawsARouteAgain** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::RoutesDrawnByHandStay::ALayoutDrawsARouteAgain -->

WHEN Auto Layout moves the two nodes of a marked line so that no route of its shape meets the rules THEN the line is routed again without the mark, and the message says that one line was drawn again

1.10.3 **DLY-22.3 ResetRoute** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::RoutesDrawnByHandStay::ResetRoute -->

WHEN the user resets the route of a marked line THEN the line is routed automatically and loses the mark, and Undo gives back the route and the mark

1.11 **DLY-09 DiagramList** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::DiagramList -->

A project SHALL be able to keep a list of its diagrams in `diagrams.toml` at the project root, giving for each the file, kind, root, elements and, optionally, the kinds of line to draw. Elements SHALL be given by qualified name or pattern.

- Satisfied by: DiagramList

1.11.1 **DLY-09.1 OnlySomeLines** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::DiagramList::OnlySomeLines -->

WHEN an entry asks only for allocation lines and its elements also import each other THEN the built diagram shows the allocations and no imports, also when the file already had them

1.11.2 **DLY-09.2 LineThatCannotBeLeftOut** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::DiagramList::LineThatCannotBeLeftOut -->

WHEN an entry leaves out a kind of line that the view derives from the model, and the diagram draws such lines THEN the build and the check warn about them

1.11.3 **DLY-09.3 Rename** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::DiagramList::Rename -->

WHEN a listed element is renamed with the rename tool THEN the list holds the new name

1.11.4 **DLY-09.4 UnknownName** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::DiagramList::UnknownName -->

WHEN an entry names an element that does not exist THEN the build and the check report the entry and the name

1.12 **DLY-10 BuildAllListedDiagrams** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::BuildAllListedDiagrams -->

One command SHALL create the missing diagrams of the list, bring the others up to date with the model, lay out those that need it, save them, and report for each whether it meets the bar. It SHALL be available from the command line, as an agent tool and as an editor command.

- Satisfied by: DiagramAgentService, DiagramListCommands, DiagramCommands

1.12.1 **DLY-10.1 FirstBuild** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::BuildAllListedDiagrams::FirstBuild -->

WHEN a list of 30 diagrams is built and none of the files exists THEN all 30 files are saved with a layout, and the answer has one line per diagram

1.12.2 **DLY-10.2 ElementPatternGainsAnElement** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::BuildAllListedDiagrams::ElementPatternGainsAnElement -->

WHEN a part that matches an entry's pattern was added to the model and the list is built THEN the part is on that diagram

1.12.3 **DLY-10.3 OpenDiagramWithUnsavedChanges** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::BuildAllListedDiagrams::OpenDiagramWithUnsavedChanges -->

WHEN a listed diagram is open with unsaved changes THEN it is left alone and reported as skipped

1.13 **DLY-11 BuildChangesOnlyWhatMustChange** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::BuildChangesOnlyWhatMustChange -->

A build SHALL leave a diagram file unchanged when its nodes and lines match the model and it meets the bar. When it adds a node to a laid-out diagram it SHALL keep the other nodes in place if the result meets the bar. A pinned node SHALL keep its place.

- Satisfied by: DiagramTools, AutoLayout

1.13.1 **DLY-11.1 RefreshAfterAModelEdit** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::BuildChangesOnlyWhatMustChange::RefreshAfterAModelEdit -->

WHEN a step is added to one flow and the list is built THEN only the diagrams that show that flow change

1.14 **DLY-12 ABuildKeepsWhatTheUserAdded** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::ABuildKeepsWhatTheUserAdded -->

A build SHALL keep nodes and lines that the entry does not list and SHALL name them, unless the caller asks to remove them. It SHALL remove what no longer exists in the model and lines of a kind that the entry leaves out, and SHALL name everything it removes. It SHALL NOT change the frame, the banner or the style of a diagram, except a layout direction given in the entry.

- Satisfied by: DiagramTools

1.14.1 **DLY-12.1 NodeAddedByHand** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::ABuildKeepsWhatTheUserAdded::NodeAddedByHand -->

WHEN a user added a node to a listed diagram and the list is built THEN the node is still in its place, and the answer names it as not in the list

1.14.2 **DLY-12.2 CallerAsksToRemove** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::ABuildKeepsWhatTheUserAdded::CallerAsksToRemove -->

WHEN the list is built again with the request to remove what is not listed THEN the node is gone, and the answer names it

1.14.3 **DLY-12.3 ElementDeletedFromTheModel** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::ABuildKeepsWhatTheUserAdded::ElementDeletedFromTheModel -->

WHEN an element shown in a listed diagram was deleted from the model and the list is built THEN its node and lines are removed and named, and the other nodes keep their places

1.14.4 **DLY-12.4 SyntaxErrorInTheModel** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::ABuildKeepsWhatTheUserAdded::SyntaxErrorInTheModel -->

WHEN a model file has a syntax error and the list is built or checked THEN no diagram changes, and the answer names the file

1.15 **DLY-13 BuildWithoutAnEditor** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::BuildWithoutAnEditor -->

Without a running editor the build SHALL update the nodes and lines of the diagrams, SHALL say how many still need a layout and how to finish, and SHALL exit with an error code. It SHALL NOT start VS Code.

- Satisfied by: DiagramListCommands, DiagramTools

1.15.1 **DLY-13.1 NoEditor** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::BuildWithoutAnEditor::NoEditor -->

WHEN `sysml diagrams build` runs and no editor is open on the project THEN it reports the diagrams that need a layout, exits with an error code, and no VS Code window opens

1.16 **DLY-14 CheckWithoutAnEditor** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::CheckWithoutAnEditor -->

`sysml diagrams check` SHALL work without the editor and SHALL fail when a listed diagram is missing, does not match the list, has no saved layout, or misses the bar in a way that can be seen from the saved file.

- Satisfied by: DiagramListCommands, DiagramTools

1.16.1 **DLY-14.1 DiagramOutOfDate** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::CheckWithoutAnEditor::DiagramOutOfDate -->

WHEN a listed diagram lacks an element of its entry THEN the check fails and names the diagram and the element

1.16.2 **DLY-14.2 NodeThatIsNotListed** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::CheckWithoutAnEditor::NodeThatIsNotListed -->

WHEN a listed diagram shows an element that its entry does not list THEN the check fails and names the diagram and the element

1.17 **DLY-15 LayoutGroups** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutGroups -->

A diagram SHALL be able to hold groups of nodes, each with its own algorithm and direction. Groups SHALL be able to contain groups. The same diagram SHALL always get the same layout.

- Satisfied by: AutoLayout, DiagramFile

1.17.1 **DLY-15.1 TwoAlgorithms** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutGroups::TwoAlgorithms -->

WHEN a diagram has a group in columns and a group laid out as a tree, joined by lines THEN each group is laid out its own way, the groups do not overlap, and the lines between them are drawn

1.17.2 **DLY-15.2 MembersInDifferentContainers** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutGroups::MembersInDifferentContainers -->

WHEN a group lists a part and a port owner nested two levels deeper in another part THEN the outer part joins the group and the answer reports it

1.17.3 **DLY-15.3 OverlappingGroups** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutGroups::OverlappingGroups -->

WHEN two groups list the same node THEN the second group is ignored and reported

1.18 **DLY-16 GroupsAreViewData** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::GroupsAreViewData -->

Groups SHALL be saved in the diagram file and SHALL be kept by an editor version that does not know them. A model edit SHALL NOT change groups. Setting groups SHALL be undoable and unsaved until the diagram is saved.

- Satisfied by: DiagramFile, DiagramState

1.18.1 **DLY-16.1 OlderEditor** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::GroupsAreViewData::OlderEditor -->

WHEN an older editor opens, edits and saves a diagram with groups THEN the file still holds the groups

1.18.2 **DLY-16.2 MemberRenamed** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::GroupsAreViewData::MemberRenamed -->

WHEN a member's element is renamed THEN the node is still in its group

1.18.3 **DLY-16.3 NewNode** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::GroupsAreViewData::NewNode -->

WHEN a node is added whose lines all go to nodes of one group THEN it joins that group

1.19 **DLY-17 ChoiceOfAlgorithm** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::ChoiceOfAlgorithm -->

A user and an agent SHALL be able to choose the layout of a diagram or a group: `layered`, `columns`, `tree`, `radial`, `stress` or `grid`. No algorithm SHALL leave nodes overlapping. When the chosen algorithm cannot lay out the nodes, the system SHALL use `layered` and say so.

- Satisfied by: AutoLayout, DiagramLayoutCommands

1.19.1 **DLY-17.1 LinesInACircle** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::ChoiceOfAlgorithm::LinesInACircle -->

WHEN a user chooses `radial` for five nodes joined in a circle THEN the nodes are laid out without overlap

1.19.2 **DLY-17.2 GroupTheSelection** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::ChoiceOfAlgorithm::GroupTheSelection -->

WHEN a user groups three selected nodes and chooses `columns` THEN the three nodes stand in a column and the diagram is marked unsaved

1.20 **DLY-18 SizeLimit** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::SizeLimit -->

The layout answer, the build and the check SHALL warn when a diagram shows more elements than the limit, 20 by default (TBR), and SHALL name containers or groups that could become a diagram of their own. The limit SHALL NOT prevent a layout.

- Satisfied by: DiagramLint, DiagramList, DiagramAgentService

1.20.1 **DLY-18.1 OverTheLimit** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::SizeLimit::OverTheLimit -->

WHEN a diagram with 30 elements, 8 of them in one part, is laid out THEN the layout is applied and the answer warns about the size and names that part

1.21 **DLY-19 NodeSizeFollowsItsLines** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::NodeSizeFollowsItsLines -->

Automatic layout SHALL make a node large enough that line ends on one side are at least 16 px apart (TBR), up to 2.5 times the size its content needs (TBR). It SHALL NOT make a node smaller than the size a user gave it.

- Satisfied by: AutoLayout

1.21.1 **DLY-19.1 ManyLines** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::NodeSizeFollowsItsLines::ManyLines -->

WHEN a part whose box is 300 by 200 px has 28 lines, 14 on each of two sides THEN the line ends on each side are at least 16 px apart

1.22 **DLY-20 LayoutBenchmark** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutBenchmark -->

The repository SHALL hold a benchmark that measures the tool calls, tokens and time an agent needs to build and to refresh 30 fixed diagrams, and grades the result by script. The same files SHALL run on v0.13.0 and on later versions.

1.22.1 **DLY-20.1 CompareTwoVersions** (requirement) <!-- qn: ReqDiagramLayout::DiagramLayoutCapability::LayoutBenchmark::CompareTwoVersions -->

WHEN the benchmark has run on v0.13.0 and on v0.14.0 THEN both records come from the same prompts, diagrams and grading, and the ratio of tool calls and tokens can be read from them

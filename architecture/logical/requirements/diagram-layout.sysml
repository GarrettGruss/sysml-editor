package ReqDiagramLayout {
    private import Arch::*;
    requirement <'DLY'> DiagramLayoutCapability {
        doc /* The goal is 80% less agent effort on layout. The capability covers automatic layout, groups, answers, diagram list, size limit, node size, benchmark. */
        @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'DLY-01'> ReadabilityBar {
            doc /* The system SHALL judge a laid-out diagram by one set of rules: every node and line resolves, at most 10 line crossings, no line through a node it does not end on, no overlapping nodes, no label over a node, and no line or label outside the drawing. The crossing limit SHALL be adjustable per project. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Readability bar"; }
            @Status { value = "implemented"; }
            requirement <'DLY-01.1'> DiagramThatMissesTheBar {
                doc /* WHEN a laid-out diagram has 14 crossings and a line that runs through a node THEN it is reported as not meeting the bar, with both problems and the lines concerned */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Readability bar: Diagram that misses the bar"; }
            }
        }
        requirement <'DLY-02'> CrossingsAreCountedAsDrawn {
            doc /* Line crossings SHALL be counted on every line the diagram draws, including lines derived from the model. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Crossings are counted as drawn"; }
            @Status { value = "implemented"; }
            requirement <'DLY-02.1'> DerivedLinesCross {
                doc /* WHEN two allocation lines that are not stored in the diagram file cross in the drawing THEN the reported count includes that crossing */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Crossings are counted as drawn: Derived lines cross"; }
            }
            requirement <'DLY-02.2'> SavedDiagram {
                doc /* WHEN a diagram is laid out and saved, and then checked without the editor THEN the check reports the same number of crossings as the editor */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Crossings are counted as drawn: Saved diagram"; }
            }
        }
        requirement <'DLY-03'> LayoutWithoutOptions {
            doc /* A layout request that names only the diagram SHALL choose the layout from the diagram's kind and shape and SHALL apply the best of the layouts it tried. The choice SHALL NOT be stored in the diagram. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout without options"; }
            @Status { value = "implemented"; }
            requirement <'DLY-03.1'> Hub {
                doc /* WHEN an interconnection diagram has a part with ten interfaces to ten other parts and is laid out without options THEN the part stands between two columns of its partners and the diagram meets the bar */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout without options: Hub"; }
            }
            requirement <'DLY-03.2'> TwoSidedDiagram {
                doc /* WHEN a diagram of 7 components and 18 code modules joined by allocations is laid out without options THEN the components and the modules stand in separate columns and the diagram meets the bar */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout without options: Two-sided diagram"; }
            }
            requirement <'DLY-03.3'> ModelChangesLater {
                doc /* WHEN the hub loses most of its interfaces and the diagram is laid out again without options THEN the layout is chosen again from the new shape */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout without options: Model changes later"; }
            }
        }
        requirement <'DLY-04'> AWorseLayoutIsNotApplied {
            doc /* When every new layout is worse than the current one, the system SHALL keep the current layout and say so, unless the request forces the new one. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "A worse layout is not applied"; }
            @Status { value = "implemented"; }
            requirement <'DLY-04.1'> CurrentLayoutIsBetter {
                doc /* WHEN a diagram has 2 crossings and the best new layout has 5 THEN the diagram is unchanged and the answer says that the layout was kept */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "A worse layout is not applied: Current layout is better"; }
            }
        }
        requirement <'DLY-05'> LayoutOfAClosedDiagram {
            doc /* With the editor running, a layout request for a diagram that is not open SHALL lay it out and save it. Without an editor the request SHALL be refused and change nothing. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout of a closed diagram"; }
            @Status { value = "implemented"; }
            requirement <'DLY-05.1'> ClosedDiagram {
                doc /* WHEN an agent asks for the layout of a closed diagram THEN the file holds the new positions and routes, and no editor tab was opened */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout of a closed diagram: Closed diagram"; }
            }
            requirement <'DLY-05.2'> NoEditor {
                doc /* WHEN an agent asks for a layout and no editor is running THEN the request is refused and the file is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout of a closed diagram: No editor"; }
            }
        }
        requirement <'DLY-06'> LayoutOfAnOpenDiagramStaysUnsaved {
            doc /* A layout request for a diagram that is open in an editor SHALL change only the open diagram, as one undoable step. The file SHALL NOT change until the user saves. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout of an open diagram stays unsaved"; }
            @Status { value = "implemented"; }
            requirement <'DLY-06.1'> OpenDiagram {
                doc /* WHEN an agent asks for the layout of a diagram that is open in an editor THEN the editor shows the new layout and marks the diagram unsaved, and the file is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout of an open diagram stays unsaved: Open diagram"; }
            }
        }
        requirement <'DLY-07'> PositionsPlacedByHandAreKept {
            doc /* A layout request from an agent and a build SHALL keep the position and size of every node that the user placed by hand, unless the caller asks to replace them. The answer SHALL say how many were kept. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Positions placed by hand are kept"; }
            @Status { value = "implemented"; }
            requirement <'DLY-07.1'> TwoNodesPlacedByHand {
                doc /* WHEN the user moved two nodes, saved and closed the diagram, and an agent asks for its layout THEN the two nodes are where the user put them, the others are laid out around them, and the answer says that two were kept */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Positions placed by hand are kept: Two nodes placed by hand"; }
            }
            requirement <'DLY-07.2'> CallerAsksToReplace {
                doc /* WHEN the agent asks for the layout again and asks to replace the positions placed by hand THEN all nodes that are not pinned are laid out */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Positions placed by hand are kept: Caller asks to replace"; }
            }
        }
        requirement <'DLY-08'> LayoutAnswer {
            doc /* The answer to a layout request SHALL say whether the diagram meets the bar, list its problems, give the number of turns of the lines, and name the layout used. It SHALL NOT include the lists of nodes and lines unless asked for. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout answer"; }
            @Status { value = "implemented"; }
            requirement <'DLY-08.1'> DiagramMeetsTheBar {
                doc /* WHEN a diagram with 25 nodes is laid out and meets the bar THEN the answer says so without listing the nodes */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout answer: Diagram meets the bar"; }
            }
        }
        requirement <'DLY-21'> FewerTurnsInLaidOutLines {
            doc /* After a layout, each line that the layout engine drew SHALL be compared with routes of fewer turns, with every side of its two nodes and several places along each side. The route with fewer turns SHALL replace it when it is no worse in the router's first six goals, adds no crossing, does not run through the space inside a self loop, ends at least 18 px from another end on the same side of a node (the distance below which the drawing spreads ends), runs no nearer than 8 px beside another line (16 px beside a line between the same two nodes, TBR), and keeps its 16 px at both ends. Labels are placed after the lines: no more labels than before SHALL touch another line, the label of a self loop SHALL stay beside its loop, and a route that breaks this SHALL be given up. A tree of lines that share a stem, a self loop and an end that is fixed (a port, a pin, a lifeline, a row of the parts compartment) SHALL stay as they are. A diagram of more than 120 lines (TBR) SHALL keep the lines of the layout engine. Of two layouts that meet the bar with about the same crossings, the one with clearly fewer turns SHALL win (4 turns and a fifth, TBR), and fewer crossings SHALL win unless they cost more than 4 turns each (TBR). The router SHALL also compare a first route that has no fault with routes of fewer bends. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Fewer turns in laid-out lines"; }
            @Status { value = "implemented"; }
            requirement <'DLY-21.1'> ALineWithNeedlessTurns {
                doc /* WHEN a diagram is laid out and a line between two boxes that face each other runs with two turns where a straight line fits and meets all the rules above THEN the line is drawn straight, and the number of turns of the diagram is lower than the layout engine's routes had */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Fewer turns in laid-out lines: A line with needless turns"; }
            }
            requirement <'DLY-21.2'> TheSimplerRouteWouldCrossAnotherLine {
                doc /* WHEN the only route with fewer turns for a line crosses a line that the first route does not cross THEN the line keeps its route */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Fewer turns in laid-out lines: The simpler route would cross another line"; }
            }
        }
        requirement <'DLY-22'> RoutesDrawnByHandStay {
            doc /* A line whose route the user drew by hand (a dragged segment, an added or moved bend, an end point moved to another place, or the same by a gesture of an agent) SHALL carry a mark in the diagram file, optional, so that older files stay valid and the released v0.14.0 opens a file with it. Auto layout, the layout and build tools, the line that follows a moved node, commands that only align or size nodes, and a drag that is cancelled or changes nothing SHALL NOT set the mark. Auto layout SHALL place the nodes as if no line were marked and SHALL take each marked route along to the new places of its two nodes: it leaves and enters on the same sides, with as many bends in the same order, and its legs keep their relation to the nodes. The line SHALL keep its route and its mark when the result meets the rules of the router (ends on the borders, through no node, setback, distance to nodes and parallel lines, no loop over itself), no worse than the user drew it; otherwise the layout SHALL draw the line again and take the mark away. Automatic lines SHALL keep their rules beside the kept lines, which they may cross. The same SHALL hold for the layout of a selection or a group, also for marked lines that join it to the rest. The message after a layout, the answer of `sysml_layout_diagram` and the note of `sysml_build_diagrams` SHALL say how many lines were kept and how many were drawn again, and when the kept lines bring more crossings or other problems, how many. Reset Route on a line SHALL remove its route and its mark; Undo SHALL give both back. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Routes drawn by hand stay"; }
            @Status { value = "implemented"; }
            requirement <'DLY-22.1'> ALayoutKeepsARoute {
                doc /* WHEN the user drags a segment of a line, adds a node to the diagram and runs Auto Layout, which moves the two nodes of that line apart THEN the line leaves and enters its nodes on the same sides with the same bends, it keeps its mark, and the message says that one line was kept */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Routes drawn by hand stay: A layout keeps a route"; }
            }
            requirement <'DLY-22.2'> ALayoutDrawsARouteAgain {
                doc /* WHEN Auto Layout moves the two nodes of a marked line so that no route of its shape meets the rules THEN the line is routed again without the mark, and the message says that one line was drawn again */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Routes drawn by hand stay: A layout draws a route again"; }
            }
            requirement <'DLY-22.3'> ResetRoute {
                doc /* WHEN the user resets the route of a marked line THEN the line is routed automatically and loses the mark, and Undo gives back the route and the mark */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Routes drawn by hand stay: Reset Route"; }
            }
        }
        requirement <'DLY-09'> DiagramList {
            doc /* A project SHALL be able to keep a list of its diagrams in `diagrams.toml` at the project root, giving for each the file, kind, root, elements and, optionally, the kinds of line to draw. Elements SHALL be given by qualified name or pattern. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Diagram list"; }
            @Status { value = "implemented"; }
            requirement <'DLY-09.1'> OnlySomeLines {
                doc /* WHEN an entry asks only for allocation lines and its elements also import each other THEN the built diagram shows the allocations and no imports, also when the file already had them */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Diagram list: Only some lines"; }
            }
            requirement <'DLY-09.2'> LineThatCannotBeLeftOut {
                doc /* WHEN an entry leaves out a kind of line that the view derives from the model, and the diagram draws such lines THEN the build and the check warn about them */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Diagram list: Line that cannot be left out"; }
            }
            requirement <'DLY-09.3'> Rename {
                doc /* WHEN a listed element is renamed with the rename tool THEN the list holds the new name */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Diagram list: Rename"; }
            }
            requirement <'DLY-09.4'> UnknownName {
                doc /* WHEN an entry names an element that does not exist THEN the build and the check report the entry and the name */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Diagram list: Unknown name"; }
            }
        }
        requirement <'DLY-10'> BuildAllListedDiagrams {
            doc /* One command SHALL create the missing diagrams of the list, bring the others up to date with the model, lay out those that need it, save them, and report for each whether it meets the bar. It SHALL be available from the command line, as an agent tool and as an editor command. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Build all listed diagrams"; }
            @Status { value = "implemented"; }
            requirement <'DLY-10.1'> FirstBuild {
                doc /* WHEN a list of 30 diagrams is built and none of the files exists THEN all 30 files are saved with a layout, and the answer has one line per diagram */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Build all listed diagrams: First build"; }
            }
            requirement <'DLY-10.2'> ElementPatternGainsAnElement {
                doc /* WHEN a part that matches an entry's pattern was added to the model and the list is built THEN the part is on that diagram */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Build all listed diagrams: Element pattern gains an element"; }
            }
            requirement <'DLY-10.3'> OpenDiagramWithUnsavedChanges {
                doc /* WHEN a listed diagram is open with unsaved changes THEN it is left alone and reported as skipped */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Build all listed diagrams: Open diagram with unsaved changes"; }
            }
        }
        requirement <'DLY-11'> BuildChangesOnlyWhatMustChange {
            doc /* A build SHALL leave a diagram file unchanged when its nodes and lines match the model and it meets the bar. When it adds a node to a laid-out diagram it SHALL keep the other nodes in place if the result meets the bar. A pinned node SHALL keep its place. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Build changes only what must change"; }
            @Status { value = "implemented"; }
            requirement <'DLY-11.1'> RefreshAfterAModelEdit {
                doc /* WHEN a step is added to one flow and the list is built THEN only the diagrams that show that flow change */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Build changes only what must change: Refresh after a model edit"; }
            }
        }
        requirement <'DLY-12'> ABuildKeepsWhatTheUserAdded {
            doc /* A build SHALL keep nodes and lines that the entry does not list and SHALL name them, unless the caller asks to remove them. It SHALL remove what no longer exists in the model and lines of a kind that the entry leaves out, and SHALL name everything it removes. It SHALL NOT change the frame, the banner or the style of a diagram, except a layout direction given in the entry. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "A build keeps what the user added"; }
            @Status { value = "implemented"; }
            requirement <'DLY-12.1'> NodeAddedByHand {
                doc /* WHEN a user added a node to a listed diagram and the list is built THEN the node is still in its place, and the answer names it as not in the list */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "A build keeps what the user added: Node added by hand"; }
            }
            requirement <'DLY-12.2'> CallerAsksToRemove {
                doc /* WHEN the list is built again with the request to remove what is not listed THEN the node is gone, and the answer names it */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "A build keeps what the user added: Caller asks to remove"; }
            }
            requirement <'DLY-12.3'> ElementDeletedFromTheModel {
                doc /* WHEN an element shown in a listed diagram was deleted from the model and the list is built THEN its node and lines are removed and named, and the other nodes keep their places */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "A build keeps what the user added: Element deleted from the model"; }
            }
            requirement <'DLY-12.4'> SyntaxErrorInTheModel {
                doc /* WHEN a model file has a syntax error and the list is built or checked THEN no diagram changes, and the answer names the file */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "A build keeps what the user added: Syntax error in the model"; }
            }
        }
        requirement <'DLY-13'> BuildWithoutAnEditor {
            doc /* Without a running editor the build SHALL update the nodes and lines of the diagrams, SHALL say how many still need a layout and how to finish, and SHALL exit with an error code. It SHALL NOT start VS Code. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Build without an editor"; }
            @Status { value = "implemented"; }
            requirement <'DLY-13.1'> NoEditor {
                doc /* WHEN `sysml diagrams build` runs and no editor is open on the project THEN it reports the diagrams that need a layout, exits with an error code, and no VS Code window opens */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Build without an editor: No editor"; }
            }
        }
        requirement <'DLY-14'> CheckWithoutAnEditor {
            doc /* `sysml diagrams check` SHALL work without the editor and SHALL fail when a listed diagram is missing, does not match the list, has no saved layout, or misses the bar in a way that can be seen from the saved file. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Check without an editor"; }
            @Status { value = "implemented"; }
            requirement <'DLY-14.1'> DiagramOutOfDate {
                doc /* WHEN a listed diagram lacks an element of its entry THEN the check fails and names the diagram and the element */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Check without an editor: Diagram out of date"; }
            }
            requirement <'DLY-14.2'> NodeThatIsNotListed {
                doc /* WHEN a listed diagram shows an element that its entry does not list THEN the check fails and names the diagram and the element */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Check without an editor: Node that is not listed"; }
            }
        }
        requirement <'DLY-15'> LayoutGroups {
            doc /* A diagram SHALL be able to hold groups of nodes, each with its own algorithm and direction. Groups SHALL be able to contain groups. The same diagram SHALL always get the same layout. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout groups"; }
            @Status { value = "implemented"; }
            requirement <'DLY-15.1'> TwoAlgorithms {
                doc /* WHEN a diagram has a group in columns and a group laid out as a tree, joined by lines THEN each group is laid out its own way, the groups do not overlap, and the lines between them are drawn */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout groups: Two algorithms"; }
            }
            requirement <'DLY-15.2'> MembersInDifferentContainers {
                doc /* WHEN a group lists a part and a port owner nested two levels deeper in another part THEN the outer part joins the group and the answer reports it */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout groups: Members in different containers"; }
            }
            requirement <'DLY-15.3'> OverlappingGroups {
                doc /* WHEN two groups list the same node THEN the second group is ignored and reported */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout groups: Overlapping groups"; }
            }
        }
        requirement <'DLY-16'> GroupsAreViewData {
            doc /* Groups SHALL be saved in the diagram file and SHALL be kept by an editor version that does not know them. A model edit SHALL NOT change groups. Setting groups SHALL be undoable and unsaved until the diagram is saved. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Groups are view data"; }
            @Status { value = "implemented"; }
            requirement <'DLY-16.1'> OlderEditor {
                doc /* WHEN an older editor opens, edits and saves a diagram with groups THEN the file still holds the groups */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Groups are view data: Older editor"; }
            }
            requirement <'DLY-16.2'> MemberRenamed {
                doc /* WHEN a member's element is renamed THEN the node is still in its group */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Groups are view data: Member renamed"; }
            }
            requirement <'DLY-16.3'> NewNode {
                doc /* WHEN a node is added whose lines all go to nodes of one group THEN it joins that group */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Groups are view data: New node"; }
            }
        }
        requirement <'DLY-17'> ChoiceOfAlgorithm {
            doc /* A user and an agent SHALL be able to choose the layout of a diagram or a group: `layered`, `columns`, `tree`, `radial`, `stress` or `grid`. No algorithm SHALL leave nodes overlapping. When the chosen algorithm cannot lay out the nodes, the system SHALL use `layered` and say so. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Choice of algorithm"; }
            @Status { value = "implemented"; }
            requirement <'DLY-17.1'> LinesInACircle {
                doc /* WHEN a user chooses `radial` for five nodes joined in a circle THEN the nodes are laid out without overlap */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Choice of algorithm: Lines in a circle"; }
            }
            requirement <'DLY-17.2'> GroupTheSelection {
                doc /* WHEN a user groups three selected nodes and chooses `columns` THEN the three nodes stand in a column and the diagram is marked unsaved */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Choice of algorithm: Group the selection"; }
            }
        }
        requirement <'DLY-18'> SizeLimit {
            doc /* The layout answer, the build and the check SHALL warn when a diagram shows more elements than the limit, 20 by default (TBR), and SHALL name containers or groups that could become a diagram of their own. The limit SHALL NOT prevent a layout. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Size limit"; }
            @Status { value = "implemented"; }
            requirement <'DLY-18.1'> OverTheLimit {
                doc /* WHEN a diagram with 30 elements, 8 of them in one part, is laid out THEN the layout is applied and the answer warns about the size and names that part */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Size limit: Over the limit"; }
            }
        }
        requirement <'DLY-19'> NodeSizeFollowsItsLines {
            doc /* Automatic layout SHALL make a node large enough that line ends on one side are at least 16 px apart (TBR), up to 2.5 times the size its content needs (TBR). It SHALL NOT make a node smaller than the size a user gave it. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Node size follows its lines"; }
            @Status { value = "implemented"; }
            requirement <'DLY-19.1'> ManyLines {
                doc /* WHEN a part whose box is 300 by 200 px has 28 lines, 14 on each of two sides THEN the line ends on each side are at least 16 px apart */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Node size follows its lines: Many lines"; }
            }
        }
        requirement <'DLY-20'> LayoutBenchmark {
            doc /* The repository SHALL hold a benchmark that measures the tool calls, tokens and time an agent needs to build and to refresh 30 fixed diagrams, and grades the result by script. The same files SHALL run on v0.13.0 and on later versions. */
            @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout benchmark"; }
            @Status { value = "out of scope"; reason = "Test tooling: the benchmark of 30 diagrams is test/benchmark/layout, outside the shipped code."; }
            requirement <'DLY-20.1'> CompareTwoVersions {
                doc /* WHEN the benchmark has run on v0.13.0 and on v0.14.0 THEN both records come from the same prompts, diagrams and grading, and the ratio of tool calls and tokens can be read from them */
                @SpecRef { spec = "openspec/specs/diagram-layout/spec.md"; title = "Layout benchmark: Compare two versions"; }
            }
        }
    }
    satisfy DiagramLayoutCapability::ReadabilityBar by RustCoreStructure::DiagramCheck;
    satisfy DiagramLayoutCapability::ReadabilityBar by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramLayoutCapability::ReadabilityBar by RustCoreStructure::DiagramList;
    satisfy DiagramLayoutCapability::CrossingsAreCountedAsDrawn by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramLayoutCapability::CrossingsAreCountedAsDrawn by RustCoreStructure::DiagramCheck;
    satisfy DiagramLayoutCapability::LayoutWithoutOptions by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramLayoutCapability::LayoutWithoutOptions by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy DiagramLayoutCapability::AWorseLayoutIsNotApplied by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramLayoutCapability::AWorseLayoutIsNotApplied by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy DiagramLayoutCapability::LayoutOfAClosedDiagram by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy DiagramLayoutCapability::LayoutOfAClosedDiagram by RustCoreEditStructure::DiagramTools;
    satisfy DiagramLayoutCapability::LayoutOfAnOpenDiagramStaysUnsaved by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy DiagramLayoutCapability::LayoutOfAnOpenDiagramStaysUnsaved by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy DiagramLayoutCapability::PositionsPlacedByHandAreKept by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramLayoutCapability::PositionsPlacedByHandAreKept by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy DiagramLayoutCapability::LayoutAnswer by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy DiagramLayoutCapability::FewerTurnsInLaidOutLines by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramLayoutCapability::FewerTurnsInLaidOutLines by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramLayoutCapability::RoutesDrawnByHandStay by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramLayoutCapability::RoutesDrawnByHandStay by DiagramWebviewStructure::Renderer;
    satisfy DiagramLayoutCapability::RoutesDrawnByHandStay by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy DiagramLayoutCapability::DiagramList by RustCoreStructure::DiagramList;
    satisfy DiagramLayoutCapability::BuildAllListedDiagrams by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy DiagramLayoutCapability::BuildAllListedDiagrams by CliStructure::DiagramListCommands;
    satisfy DiagramLayoutCapability::BuildAllListedDiagrams by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramLayoutCapability::BuildChangesOnlyWhatMustChange by RustCoreEditStructure::DiagramTools;
    satisfy DiagramLayoutCapability::BuildChangesOnlyWhatMustChange by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramLayoutCapability::ABuildKeepsWhatTheUserAdded by RustCoreEditStructure::DiagramTools;
    satisfy DiagramLayoutCapability::BuildWithoutAnEditor by CliStructure::DiagramListCommands;
    satisfy DiagramLayoutCapability::BuildWithoutAnEditor by RustCoreEditStructure::DiagramTools;
    satisfy DiagramLayoutCapability::CheckWithoutAnEditor by CliStructure::DiagramListCommands;
    satisfy DiagramLayoutCapability::CheckWithoutAnEditor by RustCoreEditStructure::DiagramTools;
    satisfy DiagramLayoutCapability::LayoutGroups by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramLayoutCapability::LayoutGroups by RustCoreStructure::DiagramFile;
    satisfy DiagramLayoutCapability::GroupsAreViewData by RustCoreStructure::DiagramFile;
    satisfy DiagramLayoutCapability::GroupsAreViewData by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramLayoutCapability::ChoiceOfAlgorithm by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramLayoutCapability::ChoiceOfAlgorithm by ExtensionHostDiagramStructure::DiagramLayoutCommands;
    satisfy DiagramLayoutCapability::SizeLimit by ExtensionHostDiagramStructure::DiagramLint;
    satisfy DiagramLayoutCapability::SizeLimit by RustCoreStructure::DiagramList;
    satisfy DiagramLayoutCapability::SizeLimit by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy DiagramLayoutCapability::NodeSizeFollowsItsLines by DiagramWebviewStructure::AutoLayout;
    // derived from 11 of 21 requirements (leaves of DiagramWebview satisfy them); not a judgement of its own
    satisfy DiagramLayoutCapability by DiagramWebviewStructure::DiagramWebview;
    // derived from 11 of 21 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy DiagramLayoutCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 11 of 21 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy DiagramLayoutCapability by RustCoreStructure::RustCore;
    // derived from 3 of 21 requirements (leaves of Cli satisfy them); not a judgement of its own
    satisfy DiagramLayoutCapability by CliStructure::Cli;
}

package ReqAccessibility {
    private import Arch::*;
    requirement <'ACC'> AccessibilityCapability {
        doc /* The accessibility requirements (WCAG 2.2 A and AA) of the diagram editor, requirements editor, Properties view and Markdown preview: keyboard operation, screen reader text, focus and contrast. */
        @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'ACC-01'> ConformanceTarget {
            doc /* The diagram editor, the requirements editor, the Properties view in the sidebar and the Markdown preview SHALL meet WCAG 2.2 level A and AA for desktop use in VS Code, except where `docs/accessibility.md` lists an exception with the criterion, the reason and the alternative. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Conformance target"; }
            @Status { value = "implemented"; }
            requirement <'ACC-01.1'> ExceptionsDocumented {
                doc /* WHEN a criterion is not met on one of these surfaces THEN `docs/accessibility.md` names the criterion, the reason and the alternative */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Conformance target: Exceptions documented"; }
            }
        }
        requirement <'ACC-02'> DrawnCanvasAndReflow {
            doc /* The drawn canvas SHALL be exempt from reflow (1.4.10). Every fact it draws SHALL also be available as text in the diagram outline or the Properties panel. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Drawn canvas and reflow"; }
            @Status { value = "implemented"; }
            requirement <'ACC-02.1'> FactAvailableAsText {
                doc /* WHEN a diagram shows a connection between two parts THEN the outline names both parts and the connection */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Drawn canvas and reflow: Fact available as text"; }
            }
        }
        requirement <'ACC-03'> KeyboardOperationOfTheDiagram {
            doc /* Every action on a diagram that is available by pointer SHALL be available by keyboard (2.1.1), except those that `docs/accessibility.md` lists as an exception. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Keyboard operation of the diagram"; }
            @Status { value = "implemented"; }
            requirement <'ACC-03.1'> PointerActionsCovered {
                doc /* WHEN the table of pointer actions in the keyboard help is checked against the actions of the diagram editor THEN each action has a key, a menu item or a command, or is a listed exception */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Keyboard operation of the diagram: Pointer actions covered"; }
            }
        }
        requirement <'ACC-04'> KeysBelongToTheCanvas {
            doc /* Keys of the diagram that use no Ctrl, Cmd or Alt SHALL act only while the canvas has focus (2.1.4). A key that acts on the canvas SHALL NOT also run a VS Code command. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Keys belong to the canvas"; }
            @Status { value = "implemented"; }
            requirement <'ACC-04.1'> KeysInATextField {
                doc /* WHEN the find box or an inline editor has focus and the user presses `+` THEN the character is typed and the view does not change */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Keys belong to the canvas: Keys in a text field"; }
            }
            requirement <'ACC-04.2'> NoSecondEffect {
                doc /* WHEN a node with a quick handle on its left is selected and the user presses Alt+Left THEN the successor is created and VS Code does not navigate back */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Keys belong to the canvas: No second effect"; }
            }
        }
        requirement <'ACC-05'> NoKeyboardTrap {
            doc /* The user SHALL be able to leave the canvas with Tab and Shift+Tab (2.1.2). */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "No keyboard trap"; }
            @Status { value = "implemented"; }
            requirement <'ACC-05.1'> LeaveTheCanvas {
                doc /* WHEN the last item in the Tab order is selected and the user presses Tab THEN focus moves to the next control outside the canvas */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "No keyboard trap: Leave the canvas"; }
            }
        }
        requirement <'ACC-06'> ZoomAndFitKeys {
            doc /* With the canvas focused, `+` SHALL zoom in, `-` SHALL zoom out, `0` SHALL fit the diagram and `1` SHALL show it at 100%. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Zoom and fit keys"; }
            @Status { value = "implemented"; }
            requirement <'ACC-06.1'> ZoomKeys {
                doc /* WHEN the canvas has focus and the user presses `+`, `-`, `0` and `1` in turn THEN the view zooms in, zooms out, fits the diagram and shows 100% */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Zoom and fit keys: Zoom keys"; }
            }
        }
        requirement <'ACC-07'> LinesInTheTabOrder {
            doc /* Each line SHALL be in the Tab order after its source node. Home SHALL select the first item in the Tab order and End the last. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Lines in the Tab order"; }
            @Status { value = "implemented"; }
            requirement <'ACC-07.1'> TabReachesALine {
                doc /* WHEN a node with one outgoing line is selected and the user presses Tab THEN that line is selected */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Lines in the Tab order: Tab reaches a line"; }
            }
            requirement <'ACC-07.2'> Home {
                doc /* WHEN the user presses Home on the canvas THEN the first item in the Tab order is selected */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Lines in the Tab order: Home"; }
            }
        }
        requirement <'ACC-08'> NamesOfLines {
            doc /* Each line SHALL have an accessible name that states its kind, its source, its target and its label (4.1.2). */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Names of lines"; }
            @Status { value = "implemented"; }
            requirement <'ACC-08.1'> NamedLine {
                doc /* WHEN the connection `radioLink` from `centre` to `units` is drawn THEN its accessible name contains "connection", "radioLink", "centre" and "units" */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Names of lines: Named line"; }
            }
        }
        requirement <'ACC-09'> ContextMenuByKeyboard {
            doc /* Shift+F10 and the Menu key SHALL open the context menu of the selected node or line, also when several items are selected. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Context menu by keyboard"; }
            @Status { value = "implemented"; }
            requirement <'ACC-09.1'> MenuOfALine {
                doc /* WHEN a line is selected and the user presses Shift+F10 THEN the menu of that line opens */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Context menu by keyboard: Menu of a line"; }
            }
            requirement <'ACC-09.2'> MenuOfSeveralNodes {
                doc /* WHEN three nodes are selected and the user presses Shift+F10 THEN the menu opens with the align commands */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Context menu by keyboard: Menu of several nodes"; }
            }
        }
        requirement <'ACC-10'> AddToTheSelectionByKeyboard {
            doc /* Shift+Space SHALL let the user build a selection of several items: after it, Tab SHALL move to other items without changing the selection, and Shift+Space SHALL add or remove the item reached. A menu command SHALL do the same. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Add to the selection by keyboard"; }
            @Status { value = "implemented"; }
            requirement <'ACC-10.1'> TwoChosenNodes {
                doc /* WHEN node A is selected and the user presses Shift+Space, Tab until node B is reached, and Shift+Space THEN A and B are both selected */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Add to the selection by keyboard: Two chosen nodes"; }
            }
            requirement <'ACC-10.2'> MenuCommand {
                doc /* WHEN the user does the same with "Add to Selection" from the context menu in place of Shift+Space THEN A and B are both selected */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Add to the selection by keyboard: Menu command"; }
            }
            requirement <'ACC-10.3'> EndItem {
                doc /* WHEN the user presses Escape while moving without selecting THEN the selection is kept and Tab selects again */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Add to the selection by keyboard: End"; }
            }
        }
        requirement <'ACC-11'> TheCurrentItemIsVisible {
            doc /* While Tab moves without selecting, the item reached SHALL be marked with a focus ring that differs from the mark of a selected item (2.4.7). */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "The current item is visible"; }
            @Status { value = "implemented"; }
            requirement <'ACC-11.1'> ReachedButNotSelected {
                doc /* WHEN the user has moved to node B without adding it THEN B has the focus ring and not the selection mark */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "The current item is visible: Reached but not selected"; }
            }
        }
        requirement <'ACC-12'> PlaceAnElementByKeyboard {
            doc /* With a palette tool active, Enter SHALL place the element in the selected container, or in the diagram's root when nothing is selected. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Place an element by keyboard"; }
            @Status { value = "implemented"; }
            requirement <'ACC-12.1'> InAContainer {
                doc /* WHEN the Part tool is active, a part definition is selected and the user presses Enter THEN the element is placed in that definition and its name editor opens */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Place an element by keyboard: In a container"; }
            }
            requirement <'ACC-12.2'> ContainerCannotHoldIt {
                doc /* WHEN the selected node is inherited and the user presses Enter with the Part tool active THEN nothing is written and the reason is shown */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Place an element by keyboard: Container cannot hold it"; }
            }
        }
        requirement <'ACC-13'> ConnectTwoNodesByKeyboard {
            doc /* With a connection tool active, Enter SHALL choose the selected node as the source and then, on another node, as the target. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Connect two nodes by keyboard"; }
            @Status { value = "implemented"; }
            requirement <'ACC-13.1'> ConnectItem {
                doc /* WHEN the Connection tool is active and the user presses Enter on one node, Tab to another and Enter THEN the connection between those two nodes is written */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Connect two nodes by keyboard: Connect"; }
            }
            requirement <'ACC-13.2'> Cancel {
                doc /* WHEN the user presses Escape after choosing the source THEN nothing is written */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Connect two nodes by keyboard: Cancel"; }
            }
        }
        requirement <'ACC-14'> AlternativesToDragging {
            doc /* Every action that works by dragging SHALL also work without dragging (2.5.7), except those that `docs/accessibility.md` lists as an exception. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Alternatives to dragging"; }
            @Status { value = "implemented"; }
            requirement <'ACC-14.1'> NestWithoutDragging {
                doc /* WHEN the user chooses "Nest Into…" from a node's menu, moves to a container with Tab and presses Enter THEN the declaration is moved into that container, as if it had been dropped there */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Alternatives to dragging: Nest without dragging"; }
            }
        }
        requirement <'ACC-15'> ReconnectALineWithoutDragging {
            doc /* The menu of a line SHALL offer to reconnect its source and its target by choosing another node with Tab and Enter. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Reconnect a line without dragging"; }
            @Status { value = "implemented"; }
            requirement <'ACC-15.1'> ReconnectTarget {
                doc /* WHEN the user chooses "Reconnect Target" on a line, moves to another node with Tab and presses Enter THEN the line ends at that node, as one undo step */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Reconnect a line without dragging: Reconnect target"; }
            }
            requirement <'ACC-15.2'> InvalidTarget {
                doc /* WHEN the node reached cannot be an end of the line and the user presses Enter THEN the line is unchanged and the reason is shown */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Reconnect a line without dragging: Invalid target"; }
            }
        }
        requirement <'ACC-16'> ResizeBendAndMoveLabelsWithoutDragging {
            doc /* The menu SHALL offer Resize for a node, and Bend, Move Label and Resize Label for a line. Each SHALL start a mode in which the arrow keys change the item by one grid step, Enter keeps the result as one undo step and Escape restores the earlier state. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Resize, bend and move labels without dragging"; }
            @Status { value = "implemented"; }
            requirement <'ACC-16.1'> ResizeByKeyboard {
                doc /* WHEN the user chooses Resize from a node's menu, presses Arrow Right twice and Enter THEN the node is wider by two grid steps, and one Undo restores it */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Resize, bend and move labels without dragging: Resize by keyboard"; }
            }
            requirement <'ACC-16.2'> CancelABend {
                doc /* WHEN the user chooses Bend, presses an arrow key and then Escape THEN the route is as it was before */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Resize, bend and move labels without dragging: Cancel a bend"; }
            }
        }
        requirement <'ACC-17'> AnnounceTheSelection {
            doc /* When the selection changes in a webview that has focus, the webview SHALL announce the kind and name of the item, its position in the order and, for a node, its number of lines, without moving focus (4.1.3). */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Announce the selection"; }
            @Status { value = "implemented"; }
            requirement <'ACC-17.1'> NodeSelectedWithTab {
                doc /* WHEN the user selects a node with Tab THEN the announcement names its kind and name, "3 of 12" and its number of lines */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Announce the selection: Node selected with Tab"; }
            }
            requirement <'ACC-17.2'> SelectionMadeElsewhere {
                doc /* WHEN the user selects an element in the model tree and an open diagram follows THEN the diagram announces nothing, because the tree already does */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Announce the selection: Selection made elsewhere"; }
            }
        }
        requirement <'ACC-18'> AnnounceResultsAndRefusals {
            doc /* The result of an edit, a refusal with its reason and every notice shown in a webview SHALL be announced without moving focus (4.1.3). */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Announce results and refusals"; }
            @Status { value = "implemented"; }
            requirement <'ACC-18.1'> RefusalAnnounced {
                doc /* WHEN an edit of an inherited feature is refused THEN the announcement gives the refusal and the reason, and focus stays where it was */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Announce results and refusals: Refusal announced"; }
            }
            requirement <'ACC-18.2'> NoticeWithThePanelHidden {
                doc /* WHEN the Properties panel is hidden and an edit is refused THEN the notice is still visible and announced */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Announce results and refusals: Notice with the panel hidden"; }
            }
        }
        requirement <'ACC-19'> InstructionsOnTheCanvas {
            doc /* The accessible description of the canvas SHALL name the main keys and how to open the full list. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Instructions on the canvas"; }
            @Status { value = "implemented"; }
            requirement <'ACC-19.1'> FocusEntersTheCanvas {
                doc /* WHEN the accessibility tree of the canvas is read THEN its description names Tab, Enter, Shift+F10 and `?` */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Instructions on the canvas: Focus enters the canvas"; }
            }
        }
        requirement <'ACC-20'> TutorCallout {
            doc /* The tutor callout SHALL have an accessible name and its text SHALL be announced when it appears. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Tutor callout"; }
            @Status { value = "implemented"; }
            requirement <'ACC-20.1'> CalloutShown {
                doc /* WHEN `sysml_ui_highlight` shows a callout THEN the callout has a name and its text is the last announcement */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Tutor callout: Callout shown"; }
            }
        }
        requirement <'ACC-21'> LastAnnouncementForAgents {
            doc /* `sysml_ui_state` SHALL report the last announcement of each open webview. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Last announcement for agents"; }
            @Status { value = "implemented"; }
            requirement <'ACC-21.1'> ReadAfterASelection {
                doc /* WHEN a node is selected with Tab and an agent reads `sysml_ui_state` THEN the announcement text of that diagram is reported */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Last announcement for agents: Read after a selection"; }
            }
        }
        requirement <'ACC-22'> SelectionStaysInView {
            doc /* When an item is selected from the keyboard, the model tree, the outline or Find, the diagram SHALL bring it into the part of the canvas that no panel covers (2.4.11), without marking the diagram changed. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Selection stays in view"; }
            @Status { value = "implemented"; }
            requirement <'ACC-22.1'> TabToAnOffScreenNode {
                doc /* WHEN Tab selects a node outside the visible area that fits in it THEN the whole node is visible, not under the palette or the Properties panel, and the diagram is not marked changed */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Selection stays in view: Tab to an off-screen node"; }
            }
            requirement <'ACC-22.2'> ItemAlreadyVisible {
                doc /* WHEN Tab selects a node that is wholly visible THEN the view does not move */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Selection stays in view: Item already visible"; }
            }
        }
        requirement <'ACC-23'> DiagramOutline {
            doc /* The editor SHALL offer a "Diagram Outline" view that lists the nodes of the shown diagram nested as drawn and, under each node, its lines with their other end. The shown diagram is the active one, or else the last active one that is still visible beside another editor. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Diagram outline"; }
            @Status { value = "implemented"; }
            requirement <'ACC-23.1'> Content {
                doc /* WHEN a diagram shows `engine` in `vehicle`, connected to `brakes` through port `p1` THEN `engine` is listed under `vehicle`, and under it a row says that it connects to `brakes` via port `p1` */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Diagram outline: Content"; }
            }
            requirement <'ACC-23.2'> UnresolvedNode {
                doc /* WHEN a node cannot be resolved against the model THEN the outline lists it as unresolved */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Diagram outline: Unresolved node"; }
            }
            requirement <'ACC-23.3'> DiagramChanges {
                doc /* WHEN a node is added to the active diagram THEN the outline lists it without a manual refresh */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Diagram outline: Diagram changes"; }
            }
        }
        requirement <'ACC-24'> SelectFromTheOutline {
            doc /* Activating a row of the outline SHALL select that node or line in the diagram and bring it into view. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Select from the outline"; }
            @Status { value = "implemented"; }
            requirement <'ACC-24.1'> LineRow {
                doc /* WHEN the user activates a line row in the outline THEN that line is selected in the diagram and in view */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Select from the outline: Line row"; }
            }
        }
        requirement <'ACC-25'> RelationshipsInProperties {
            doc /* Below its fields, the diagram editor's Properties panel SHALL group the relationships of the selected element as Connected to, Flows, Typed by, Satisfies and Shown in, in this order. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Relationships in Properties"; }
            @Status { value = "implemented"; }
            requirement <'ACC-25.1'> Groups {
                doc /* WHEN the selected part has a connection, a type and satisfies a requirement THEN the groups Connected to, Typed by, Satisfies and Shown in are listed in this order, and no empty group is */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Relationships in Properties: Groups"; }
            }
            requirement <'ACC-25.2'> RowOpensTheOtherEnd {
                doc /* WHEN the user activates a Satisfies row whose requirement is only on another diagram THEN that diagram opens with the requirement selected */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Relationships in Properties: Row opens the other end"; }
            }
        }
        requirement <'ACC-26'> NoMeaningByColourAlone {
            doc /* The editors SHALL NOT convey meaning by colour alone (1.4.1). */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "No meaning by colour alone"; }
            @Status { value = "implemented"; }
            requirement <'ACC-26.1'> StatusTint {
                doc /* WHEN a requirement in the Document view has a status tint THEN the status is also available as text */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "No meaning by colour alone: Status tint"; }
            }
        }
        requirement <'ACC-27'> Contrast {
            doc /* Text SHALL have a contrast of at least 4.5:1, and controls and drawn shapes at least 3:1, in the dark, light, high contrast dark and high contrast light theme kinds (1.4.3, 1.4.11). Items that the user has faded are exempt. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Contrast"; }
            @Status { value = "implemented"; }
            requirement <'ACC-27.1'> FourThemeKinds {
                doc /* WHEN the editors are checked in the default theme of each kind THEN no contrast below these values is found */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Contrast: Four theme kinds"; }
            }
        }
        requirement <'ACC-28'> TargetSize {
            doc /* Every pointer target SHALL be at least 24 by 24 CSS px at 100% zoom, or have an equivalent control of that size (2.5.8). */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Target size"; }
            @Status { value = "implemented"; }
            requirement <'ACC-28.1'> ResizeHandle {
                doc /* WHEN a node is selected at 100% zoom THEN each resize handle responds within 24 by 24 px, or Resize is in the node's menu */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Target size: Resize handle"; }
            }
        }
        requirement <'ACC-29'> NestRequirementsWithoutDragging {
            doc /* The Document view SHALL offer Nest and Un-nest for a requirement in its menu and by key. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Nest requirements without dragging"; }
            @Status { value = "implemented"; }
            requirement <'ACC-29.1'> NestByMenu {
                doc /* WHEN the user opens the menu of a requirement and chooses Nest THEN the requirement becomes the last child of the requirement above it at the same level */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Nest requirements without dragging: Nest by menu"; }
            }
            requirement <'ACC-29.2'> UnNest {
                doc /* WHEN the user chooses Un-nest on a nested requirement THEN it follows its former parent at the parent's level */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Nest requirements without dragging: Un-nest"; }
            }
            requirement <'ACC-29.3'> NotPossible {
                doc /* WHEN no requirement stands above it at the same level THEN Nest is disabled */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Nest requirements without dragging: Not possible"; }
            }
        }
        requirement <'ACC-30'> FocusableDragHandle {
            doc /* The drag handle of a requirement SHALL be reachable by Tab, and Enter or Space on it SHALL open the requirement's menu. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Focusable drag handle"; }
            @Status { value = "implemented"; }
            requirement <'ACC-30.1'> HandleByKeyboard {
                doc /* WHEN the user moves to the handle with Tab and presses Enter THEN the menu with Move up, Move down, Nest and Un-nest opens */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Focusable drag handle: Handle by keyboard"; }
            }
        }
        requirement <'ACC-31'> HideThePanels {
            doc /* The palette and the Properties panel of the diagram editor SHALL each be hidden and shown by a toggle button and by a command. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Hide the panels"; }
            @Status { value = "implemented"; }
            requirement <'ACC-31.1'> HideAndShowThePalette {
                doc /* WHEN the user hides the palette and shows it again THEN the canvas under it is visible while it is hidden, and it returns with its earlier width */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Hide the panels: Hide and show the palette"; }
            }
        }
        requirement <'ACC-32'> ResizeThePanels {
            doc /* The palette and the Properties panel SHALL each be resized by dragging their edge and by the arrow keys on that edge. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Resize the panels"; }
            @Status { value = "implemented"; }
            requirement <'ACC-32.1'> ResizeByKeyboard {
                doc /* WHEN the edge of the Properties panel has focus and the user presses an arrow key THEN its width changes and is stated by the control */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Resize the panels: Resize by keyboard"; }
            }
        }
        requirement <'ACC-33'> PanelStateIsViewState {
            doc /* The visibility and width of the panels SHALL NOT be written to the diagram file and SHALL NOT mark the diagram changed. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Panel state is view state"; }
            @Status { value = "implemented"; }
            requirement <'ACC-33.1'> DiagramStaysClean {
                doc /* WHEN the user hides a panel in a saved diagram THEN the diagram is not marked changed */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Panel state is view state: Diagram stays clean"; }
            }
        }
        requirement <'ACC-34'> UsableAt200Zoom {
            doc /* At 200% window zoom in a window 1280 px wide, at least 400 CSS px (TBR) of the canvas width SHALL be free of panels when a diagram is opened (1.4.4). */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Usable at 200% zoom"; }
            @Status { value = "implemented"; }
            requirement <'ACC-34.1'> OpenAt200 {
                doc /* WHEN a diagram is opened at 200% zoom in that window THEN at least 400 px of canvas width is uncovered and both toggle buttons are visible */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Usable at 200% zoom: Open at 200%"; }
            }
        }
        requirement <'ACC-35'> ReducedMotion {
            doc /* When the user asks for reduced motion, the editors SHALL NOT animate, at every window size. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Reduced motion"; }
            @Status { value = "implemented"; }
            requirement <'ACC-35.1'> ReducedMotion {
                doc /* WHEN `prefers-reduced-motion` is set to reduce THEN no panel or view movement is animated */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Reduced motion: Reduced motion"; }
            }
        }
        requirement <'ACC-36'> LoadingMessage {
            doc /* A diagram whose first drawing takes longer than 160 ms (TBR) SHALL show "Laying out…" until it is drawn. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Loading message"; }
            @Status { value = "implemented"; }
            requirement <'ACC-36.1'> SlowLayout {
                doc /* WHEN the first drawing takes 2 s THEN the message is shown and announced, and it disappears when the diagram is drawn */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Loading message: Slow layout"; }
            }
            requirement <'ACC-36.2'> FastLayout {
                doc /* WHEN the first drawing takes less than the delay THEN no message is shown */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Loading message: Fast layout"; }
            }
        }
        requirement <'ACC-37'> EmptyMessage {
            doc /* A diagram without nodes SHALL say how to add elements. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Empty message"; }
            @Status { value = "implemented"; }
            requirement <'ACC-37.1'> EmptyDiagram {
                doc /* WHEN a diagram with no nodes is opened THEN the message is shown and is in the accessibility tree */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Empty message: Empty diagram"; }
            }
        }
        requirement <'ACC-38'> KeyboardShortcutList {
            doc /* The command "Diagram: Keyboard Shortcuts" and the key `?` SHALL show the keys of the diagram editor. A page in `docs/`, linked from the walkthrough, SHALL list the same keys. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Keyboard shortcut list"; }
            @Status { value = "implemented"; }
            requirement <'ACC-38.1'> OpenTheList {
                doc /* WHEN the canvas has focus and the user presses `?` THEN the list is shown and Escape returns focus to the canvas */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Keyboard shortcut list: Open the list"; }
            }
            requirement <'ACC-38.2'> ListAndCodeAgree {
                doc /* WHEN a key is added to the diagram editor and not to the docs page THEN a test fails */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Keyboard shortcut list: List and code agree"; }
            }
        }
        requirement <'ACC-39'> TextAlternativeOfAnExportedSVG {
            doc /* An exported SVG SHALL have an image role, a title that names the diagram and a description that gives its kind and its number of nodes and lines (1.1.1). */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Text alternative of an exported SVG"; }
            @Status { value = "implemented"; }
            requirement <'ACC-39.1'> SVGExport {
                doc /* WHEN a diagram is saved as SVG THEN its root element has the role, the title and the description */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Text alternative of an exported SVG: SVG export"; }
            }
        }
        requirement <'ACC-40'> TextSummaryInTheMarkdownPreview {
            doc /* A diagram in the Markdown preview SHALL have an accessible name with the diagram's name and kind, and a text summary with the content of the diagram outline. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Text summary in the Markdown preview"; }
            @Status { value = "implemented"; }
            requirement <'ACC-40.1'> Preview {
                doc /* WHEN a Markdown preview draws a diagram with a connection THEN the summary under it names the nodes and the connection */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Text summary in the Markdown preview: Preview"; }
            }
        }
        requirement <'ACC-41'> RowsOfTheMatrixView {
            doc /* The current row of the Matrix view SHALL be marked with a state that is valid for a table row, not with `aria-selected`. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Rows of the Matrix view"; }
            @Status { value = "implemented"; }
            requirement <'ACC-41.1'> SelectedRow {
                doc /* WHEN a row of the Matrix view is the current one THEN it has `aria-current` and no row has `aria-selected` */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Rows of the Matrix view: Selected row"; }
            }
        }
        requirement <'ACC-42'> AnnounceTheMatrixFilter {
            doc /* When the filter of the Matrix view changes, the number of requirements shown SHALL be announced. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Announce the Matrix filter"; }
            @Status { value = "implemented"; }
            requirement <'ACC-42.1'> FilterResult {
                doc /* WHEN the user filters the Matrix to requirements that are not satisfied THEN the announcement gives the number of requirements shown */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Announce the Matrix filter: Filter result"; }
            }
        }
        requirement <'ACC-43'> AutomatedAccessibilityChecks {
            doc /* The integration suite SHALL check the diagram editor, the requirements editor (Document and Matrix), the Properties view and the Markdown preview with an accessibility checker in the four theme kinds, and SHALL fail on a serious or critical violation that `docs/accessibility.md` does not list. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Automated accessibility checks"; }
            @Status { value = "out of scope"; reason = "Test requirement: the accessibility checker runs in the integration suite, which is outside this model."; }
            requirement <'ACC-43.1'> NewViolation {
                doc /* WHEN a button without a name is added to the diagram editor THEN the suite fails and names the rule and the element */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Automated accessibility checks: New violation"; }
            }
        }
        requirement <'ACC-44'> NamesAndAnnouncementsAreTestedDirectly {
            doc /* Names of nodes and lines, and the announcements, SHALL have their own tests, because a checker cannot judge a drawn canvas. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Names and announcements are tested directly"; }
            @Status { value = "out of scope"; reason = "Test requirement: names and announcements have their own tests; tests are outside this model."; }
            requirement <'ACC-44.1'> LineWithoutAName {
                doc /* WHEN a change removes the accessible name of lines THEN a test fails */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Names and announcements are tested directly: Line without a name"; }
            }
        }
        requirement <'ACC-45'> KeyboardOnlyScenario {
            doc /* The integration suite SHALL include a scenario that opens a diagram, selects a node and a line, places an element, connects two nodes, opens an inside and goes up, without a pointer event. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Keyboard-only scenario"; }
            @Status { value = "out of scope"; reason = "Test requirement: a keyboard-only scenario in the integration suite; tests are outside this model."; }
            requirement <'ACC-45.1'> RunsWithoutAPointer {
                doc /* WHEN the scenario runs THEN each step succeeds with key events only */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Keyboard-only scenario: Runs without a pointer"; }
            }
        }
        requirement <'ACC-46'> ScreenReaderRecord {
            doc /* `docs/accessibility.md` SHALL record how the editors behave with NVDA on Windows and Orca on Linux, with the versions and the date. A statement about a screen reader that nobody has tested SHALL be marked TBR. */
            @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Screen reader record"; }
            @Status { value = "out of scope"; reason = "Process requirement: docs/accessibility.md records screen reader sessions; it is a document, not shipped code."; }
            requirement <'ACC-46.1'> UntestedClaim {
                doc /* WHEN a document says how a screen reader announces a control and it was not tested THEN the statement is marked TBR */
                @SpecRef { spec = "openspec/specs/accessibility/spec.md"; title = "Screen reader record: Untested claim"; }
            }
        }
    }
    // A conformance target that covers four surfaces in three subsystems; each leaf alone would claim only a part of it.
    satisfy AccessibilityCapability::ConformanceTarget by DiagramWebviewStructure::DiagramWebview;
    satisfy AccessibilityCapability::ConformanceTarget by RequirementsWebviewStructure::RequirementsWebview;
    satisfy AccessibilityCapability::ConformanceTarget by MarkdownPreviewStructure::MarkdownPreview;
    satisfy AccessibilityCapability::ConformanceTarget by ExtensionHostStructure::SidebarViews;
    satisfy AccessibilityCapability::DrawnCanvasAndReflow by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy AccessibilityCapability::DrawnCanvasAndReflow by DiagramWebviewStructure::PaletteAndProperties;
    satisfy AccessibilityCapability::KeyboardOperationOfTheDiagram by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::KeyboardOperationOfTheDiagram by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::KeysBelongToTheCanvas by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::KeysBelongToTheCanvas by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::NoKeyboardTrap by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::NoKeyboardTrap by DiagramWebviewStructure::Gestures;
    satisfy AccessibilityCapability::ZoomAndFitKeys by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::ZoomAndFitKeys by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::LinesInTheTabOrder by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::LinesInTheTabOrder by DiagramWebviewStructure::Gestures;
    satisfy AccessibilityCapability::NamesOfLines by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy AccessibilityCapability::NamesOfLines by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::ContextMenuByKeyboard by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::ContextMenuByKeyboard by DiagramWebviewStructure::Gestures;
    satisfy AccessibilityCapability::AddToTheSelectionByKeyboard by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::AddToTheSelectionByKeyboard by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::TheCurrentItemIsVisible by DiagramWebviewStructure::PageEntry;
    satisfy AccessibilityCapability::TheCurrentItemIsVisible by DiagramWebviewStructure::Gestures;
    satisfy AccessibilityCapability::PlaceAnElementByKeyboard by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::PlaceAnElementByKeyboard by DiagramWebviewStructure::PaletteAndProperties;
    satisfy AccessibilityCapability::ConnectTwoNodesByKeyboard by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::ConnectTwoNodesByKeyboard by DiagramWebviewStructure::Gestures;
    satisfy AccessibilityCapability::AlternativesToDragging by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::AlternativesToDragging by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::ReconnectALineWithoutDragging by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::ReconnectALineWithoutDragging by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::ResizeBendAndMoveLabelsWithoutDragging by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::ResizeBendAndMoveLabelsWithoutDragging by DiagramWebviewStructure::EdgeRouting;
    satisfy AccessibilityCapability::AnnounceTheSelection by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::AnnounceTheSelection by DiagramWebviewStructure::WebviewSupport;
    satisfy AccessibilityCapability::AnnounceResultsAndRefusals by DiagramWebviewStructure::WebviewSupport;
    satisfy AccessibilityCapability::AnnounceResultsAndRefusals by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy AccessibilityCapability::InstructionsOnTheCanvas by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::InstructionsOnTheCanvas by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::TutorCallout by DiagramWebviewStructure::WebviewSupport;
    satisfy AccessibilityCapability::LastAnnouncementForAgents by McpServerStructure::EditorUiDriver;
    satisfy AccessibilityCapability::LastAnnouncementForAgents by McpServerStructure::AgentTools;
    satisfy AccessibilityCapability::SelectionStaysInView by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::SelectionStaysInView by ExtensionHostDiagramStructure::DiagramNavigation;
    satisfy AccessibilityCapability::DiagramOutline by ExtensionHostStructure::SidebarViews;
    satisfy AccessibilityCapability::DiagramOutline by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy AccessibilityCapability::SelectFromTheOutline by ExtensionHostStructure::SidebarViews;
    satisfy AccessibilityCapability::SelectFromTheOutline by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy AccessibilityCapability::RelationshipsInProperties by DiagramWebviewStructure::PaletteAndProperties;
    satisfy AccessibilityCapability::RelationshipsInProperties by ExtensionHostDiagramStructure::DiagramState;
    satisfy AccessibilityCapability::NoMeaningByColourAlone by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::NoMeaningByColourAlone by RequirementsWebviewStructure::RequirementsPage;
    satisfy AccessibilityCapability::Contrast by DiagramWebviewStructure::PageEntry;
    satisfy AccessibilityCapability::Contrast by RequirementsWebviewStructure::RequirementsPage;
    satisfy AccessibilityCapability::TargetSize by DiagramWebviewStructure::PageEntry;
    satisfy AccessibilityCapability::TargetSize by DiagramWebviewStructure::PaletteAndProperties;
    satisfy AccessibilityCapability::TargetSize by RequirementsWebviewStructure::RequirementsPage;
    satisfy AccessibilityCapability::NestRequirementsWithoutDragging by RequirementsWebviewStructure::RequirementsPage;
    satisfy AccessibilityCapability::NestRequirementsWithoutDragging by RustCoreEditStructure::RenameMove;
    satisfy AccessibilityCapability::FocusableDragHandle by RequirementsWebviewStructure::RequirementsPage;
    satisfy AccessibilityCapability::HideThePanels by DiagramWebviewStructure::PaletteAndProperties;
    satisfy AccessibilityCapability::HideThePanels by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy AccessibilityCapability::ResizeThePanels by DiagramWebviewStructure::PaletteAndProperties;
    satisfy AccessibilityCapability::PanelStateIsViewState by DiagramWebviewStructure::PaletteAndProperties;
    satisfy AccessibilityCapability::PanelStateIsViewState by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy AccessibilityCapability::UsableAt200Zoom by DiagramWebviewStructure::PaletteAndProperties;
    satisfy AccessibilityCapability::ReducedMotion by DiagramWebviewStructure::PageEntry;
    satisfy AccessibilityCapability::LoadingMessage by DiagramWebviewStructure::PageEntry;
    satisfy AccessibilityCapability::EmptyMessage by DiagramWebviewStructure::PageEntry;
    satisfy AccessibilityCapability::KeyboardShortcutList by DiagramWebviewStructure::Keyboard;
    satisfy AccessibilityCapability::KeyboardShortcutList by ExtensionHostStructure::Activation;
    satisfy AccessibilityCapability::TextAlternativeOfAnExportedSVG by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::TextSummaryInTheMarkdownPreview by DiagramWebviewStructure::Renderer;
    satisfy AccessibilityCapability::TextSummaryInTheMarkdownPreview by MarkdownPreviewStructure::PreviewScript;
    satisfy AccessibilityCapability::RowsOfTheMatrixView by RequirementsWebviewStructure::MatrixTables;
    satisfy AccessibilityCapability::AnnounceTheMatrixFilter by RequirementsWebviewStructure::MatrixTables;
    satisfy AccessibilityCapability::AnnounceTheMatrixFilter by RequirementsWebviewStructure::RequirementsPage;
    // derived from 35 of 42 requirements (leaves of DiagramWebview satisfy them); not a judgement of its own
    satisfy AccessibilityCapability by DiagramWebviewStructure::DiagramWebview;
    // derived from 11 of 42 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy AccessibilityCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 8 of 42 requirements (leaves of RequirementsWebview satisfy them); not a judgement of its own
    satisfy AccessibilityCapability by RequirementsWebviewStructure::RequirementsWebview;
}

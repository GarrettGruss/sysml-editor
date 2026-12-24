_Exported from package `ReqAccessibility` on 2026-12-23T21:32:03Z. A snapshot: regenerate it to refresh._

# ReqAccessibility <!-- qn: ReqAccessibility -->

1 **ACC AccessibilityCapability** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability -->

The accessibility requirements (WCAG 2.2 A and AA) of the diagram editor, requirements editor, Properties view and Markdown preview: keyboard operation, screen reader text, focus and contrast.

- Satisfied by: DiagramWebview, ExtensionHost, RequirementsWebview

1.1 **ACC-01 ConformanceTarget** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ConformanceTarget -->

The diagram editor, the requirements editor, the Properties view in the sidebar and the Markdown preview SHALL meet WCAG 2.2 level A and AA for desktop use in VS Code, except where `docs/accessibility.md` lists an exception with the criterion, the reason and the alternative.

- Satisfied by: DiagramWebview, RequirementsWebview, MarkdownPreview, SidebarViews

1.1.1 **ACC-01.1 ExceptionsDocumented** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ConformanceTarget::ExceptionsDocumented -->

WHEN a criterion is not met on one of these surfaces THEN `docs/accessibility.md` names the criterion, the reason and the alternative

1.2 **ACC-02 DrawnCanvasAndReflow** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::DrawnCanvasAndReflow -->

The drawn canvas SHALL be exempt from reflow (1.4.10). Every fact it draws SHALL also be available as text in the diagram outline or the Properties panel.

- Satisfied by: DiagramViewModel, PaletteAndProperties

1.2.1 **ACC-02.1 FactAvailableAsText** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::DrawnCanvasAndReflow::FactAvailableAsText -->

WHEN a diagram shows a connection between two parts THEN the outline names both parts and the connection

1.3 **ACC-03 KeyboardOperationOfTheDiagram** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::KeyboardOperationOfTheDiagram -->

Every action on a diagram that is available by pointer SHALL be available by keyboard (2.1.1), except those that `docs/accessibility.md` lists as an exception.

- Satisfied by: Keyboard, Renderer

1.3.1 **ACC-03.1 PointerActionsCovered** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::KeyboardOperationOfTheDiagram::PointerActionsCovered -->

WHEN the table of pointer actions in the keyboard help is checked against the actions of the diagram editor THEN each action has a key, a menu item or a command, or is a listed exception

1.4 **ACC-04 KeysBelongToTheCanvas** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::KeysBelongToTheCanvas -->

Keys of the diagram that use no Ctrl, Cmd or Alt SHALL act only while the canvas has focus (2.1.4). A key that acts on the canvas SHALL NOT also run a VS Code command.

- Satisfied by: Keyboard, Renderer

1.4.1 **ACC-04.1 KeysInATextField** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::KeysBelongToTheCanvas::KeysInATextField -->

WHEN the find box or an inline editor has focus and the user presses `+` THEN the character is typed and the view does not change

1.4.2 **ACC-04.2 NoSecondEffect** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::KeysBelongToTheCanvas::NoSecondEffect -->

WHEN a node with a quick handle on its left is selected and the user presses Alt+Left THEN the successor is created and VS Code does not navigate back

1.5 **ACC-05 NoKeyboardTrap** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NoKeyboardTrap -->

The user SHALL be able to leave the canvas with Tab and Shift+Tab (2.1.2).

- Satisfied by: Renderer, Gestures

1.5.1 **ACC-05.1 LeaveTheCanvas** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NoKeyboardTrap::LeaveTheCanvas -->

WHEN the last item in the Tab order is selected and the user presses Tab THEN focus moves to the next control outside the canvas

1.6 **ACC-06 ZoomAndFitKeys** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ZoomAndFitKeys -->

With the canvas focused, `+` SHALL zoom in, `-` SHALL zoom out, `0` SHALL fit the diagram and `1` SHALL show it at 100%.

- Satisfied by: Keyboard, Renderer

1.6.1 **ACC-06.1 ZoomKeys** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ZoomAndFitKeys::ZoomKeys -->

WHEN the canvas has focus and the user presses `+`, `-`, `0` and `1` in turn THEN the view zooms in, zooms out, fits the diagram and shows 100%

1.7 **ACC-07 LinesInTheTabOrder** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::LinesInTheTabOrder -->

Each line SHALL be in the Tab order after its source node. Home SHALL select the first item in the Tab order and End the last.

- Satisfied by: Renderer, Gestures

1.7.1 **ACC-07.1 TabReachesALine** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::LinesInTheTabOrder::TabReachesALine -->

WHEN a node with one outgoing line is selected and the user presses Tab THEN that line is selected

1.7.2 **ACC-07.2 Home** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::LinesInTheTabOrder::Home -->

WHEN the user presses Home on the canvas THEN the first item in the Tab order is selected

1.8 **ACC-08 NamesOfLines** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NamesOfLines -->

Each line SHALL have an accessible name that states its kind, its source, its target and its label (4.1.2).

- Satisfied by: DiagramViewModel, Renderer

1.8.1 **ACC-08.1 NamedLine** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NamesOfLines::NamedLine -->

WHEN the connection `radioLink` from `centre` to `units` is drawn THEN its accessible name contains "connection", "radioLink", "centre" and "units"

1.9 **ACC-09 ContextMenuByKeyboard** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ContextMenuByKeyboard -->

Shift+F10 and the Menu key SHALL open the context menu of the selected node or line, also when several items are selected.

- Satisfied by: Keyboard, Gestures

1.9.1 **ACC-09.1 MenuOfALine** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ContextMenuByKeyboard::MenuOfALine -->

WHEN a line is selected and the user presses Shift+F10 THEN the menu of that line opens

1.9.2 **ACC-09.2 MenuOfSeveralNodes** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ContextMenuByKeyboard::MenuOfSeveralNodes -->

WHEN three nodes are selected and the user presses Shift+F10 THEN the menu opens with the align commands

1.10 **ACC-10 AddToTheSelectionByKeyboard** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AddToTheSelectionByKeyboard -->

Shift+Space SHALL let the user build a selection of several items: after it, Tab SHALL move to other items without changing the selection, and Shift+Space SHALL add or remove the item reached. A menu command SHALL do the same.

- Satisfied by: Keyboard, Renderer

1.10.1 **ACC-10.1 TwoChosenNodes** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AddToTheSelectionByKeyboard::TwoChosenNodes -->

WHEN node A is selected and the user presses Shift+Space, Tab until node B is reached, and Shift+Space THEN A and B are both selected

1.10.2 **ACC-10.2 MenuCommand** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AddToTheSelectionByKeyboard::MenuCommand -->

WHEN the user does the same with "Add to Selection" from the context menu in place of Shift+Space THEN A and B are both selected

1.10.3 **ACC-10.3 EndItem** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AddToTheSelectionByKeyboard::EndItem -->

WHEN the user presses Escape while moving without selecting THEN the selection is kept and Tab selects again

1.11 **ACC-11 TheCurrentItemIsVisible** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::TheCurrentItemIsVisible -->

While Tab moves without selecting, the item reached SHALL be marked with a focus ring that differs from the mark of a selected item (2.4.7).

- Satisfied by: PageEntry, Gestures

1.11.1 **ACC-11.1 ReachedButNotSelected** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::TheCurrentItemIsVisible::ReachedButNotSelected -->

WHEN the user has moved to node B without adding it THEN B has the focus ring and not the selection mark

1.12 **ACC-12 PlaceAnElementByKeyboard** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::PlaceAnElementByKeyboard -->

With a palette tool active, Enter SHALL place the element in the selected container, or in the diagram's root when nothing is selected.

- Satisfied by: Renderer, PaletteAndProperties

1.12.1 **ACC-12.1 InAContainer** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::PlaceAnElementByKeyboard::InAContainer -->

WHEN the Part tool is active, a part definition is selected and the user presses Enter THEN the element is placed in that definition and its name editor opens

1.12.2 **ACC-12.2 ContainerCannotHoldIt** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::PlaceAnElementByKeyboard::ContainerCannotHoldIt -->

WHEN the selected node is inherited and the user presses Enter with the Part tool active THEN nothing is written and the reason is shown

1.13 **ACC-13 ConnectTwoNodesByKeyboard** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ConnectTwoNodesByKeyboard -->

With a connection tool active, Enter SHALL choose the selected node as the source and then, on another node, as the target.

- Satisfied by: Renderer, Gestures

1.13.1 **ACC-13.1 ConnectItem** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ConnectTwoNodesByKeyboard::ConnectItem -->

WHEN the Connection tool is active and the user presses Enter on one node, Tab to another and Enter THEN the connection between those two nodes is written

1.13.2 **ACC-13.2 Cancel** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ConnectTwoNodesByKeyboard::Cancel -->

WHEN the user presses Escape after choosing the source THEN nothing is written

1.14 **ACC-14 AlternativesToDragging** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AlternativesToDragging -->

Every action that works by dragging SHALL also work without dragging (2.5.7), except those that `docs/accessibility.md` lists as an exception.

- Satisfied by: Keyboard, Renderer

1.14.1 **ACC-14.1 NestWithoutDragging** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AlternativesToDragging::NestWithoutDragging -->

WHEN the user chooses "Nest Into…" from a node's menu, moves to a container with Tab and presses Enter THEN the declaration is moved into that container, as if it had been dropped there

1.15 **ACC-15 ReconnectALineWithoutDragging** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ReconnectALineWithoutDragging -->

The menu of a line SHALL offer to reconnect its source and its target by choosing another node with Tab and Enter.

- Satisfied by: Renderer, Keyboard

1.15.1 **ACC-15.1 ReconnectTarget** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ReconnectALineWithoutDragging::ReconnectTarget -->

WHEN the user chooses "Reconnect Target" on a line, moves to another node with Tab and presses Enter THEN the line ends at that node, as one undo step

1.15.2 **ACC-15.2 InvalidTarget** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ReconnectALineWithoutDragging::InvalidTarget -->

WHEN the node reached cannot be an end of the line and the user presses Enter THEN the line is unchanged and the reason is shown

1.16 **ACC-16 ResizeBendAndMoveLabelsWithoutDragging** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ResizeBendAndMoveLabelsWithoutDragging -->

The menu SHALL offer Resize for a node, and Bend, Move Label and Resize Label for a line. Each SHALL start a mode in which the arrow keys change the item by one grid step, Enter keeps the result as one undo step and Escape restores the earlier state.

- Satisfied by: Keyboard, EdgeRouting

1.16.1 **ACC-16.1 ResizeByKeyboard** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ResizeBendAndMoveLabelsWithoutDragging::ResizeByKeyboard -->

WHEN the user chooses Resize from a node's menu, presses Arrow Right twice and Enter THEN the node is wider by two grid steps, and one Undo restores it

1.16.2 **ACC-16.2 CancelABend** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ResizeBendAndMoveLabelsWithoutDragging::CancelABend -->

WHEN the user chooses Bend, presses an arrow key and then Escape THEN the route is as it was before

1.17 **ACC-17 AnnounceTheSelection** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AnnounceTheSelection -->

When the selection changes in a webview that has focus, the webview SHALL announce the kind and name of the item, its position in the order and, for a node, its number of lines, without moving focus (4.1.3).

- Satisfied by: Keyboard, WebviewSupport

1.17.1 **ACC-17.1 NodeSelectedWithTab** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AnnounceTheSelection::NodeSelectedWithTab -->

WHEN the user selects a node with Tab THEN the announcement names its kind and name, "3 of 12" and its number of lines

1.17.2 **ACC-17.2 SelectionMadeElsewhere** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AnnounceTheSelection::SelectionMadeElsewhere -->

WHEN the user selects an element in the model tree and an open diagram follows THEN the diagram announces nothing, because the tree already does

1.18 **ACC-18 AnnounceResultsAndRefusals** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AnnounceResultsAndRefusals -->

The result of an edit, a refusal with its reason and every notice shown in a webview SHALL be announced without moving focus (4.1.3).

- Satisfied by: WebviewSupport, DiagramViewModel

1.18.1 **ACC-18.1 RefusalAnnounced** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AnnounceResultsAndRefusals::RefusalAnnounced -->

WHEN an edit of an inherited feature is refused THEN the announcement gives the refusal and the reason, and focus stays where it was

1.18.2 **ACC-18.2 NoticeWithThePanelHidden** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AnnounceResultsAndRefusals::NoticeWithThePanelHidden -->

WHEN the Properties panel is hidden and an edit is refused THEN the notice is still visible and announced

1.19 **ACC-19 InstructionsOnTheCanvas** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::InstructionsOnTheCanvas -->

The accessible description of the canvas SHALL name the main keys and how to open the full list.

- Satisfied by: Renderer, Keyboard

1.19.1 **ACC-19.1 FocusEntersTheCanvas** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::InstructionsOnTheCanvas::FocusEntersTheCanvas -->

WHEN the accessibility tree of the canvas is read THEN its description names Tab, Enter, Shift+F10 and `?`

1.20 **ACC-20 TutorCallout** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::TutorCallout -->

The tutor callout SHALL have an accessible name and its text SHALL be announced when it appears.

- Satisfied by: WebviewSupport

1.20.1 **ACC-20.1 CalloutShown** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::TutorCallout::CalloutShown -->

WHEN `sysml_ui_highlight` shows a callout THEN the callout has a name and its text is the last announcement

1.21 **ACC-21 LastAnnouncementForAgents** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::LastAnnouncementForAgents -->

`sysml_ui_state` SHALL report the last announcement of each open webview.

- Satisfied by: EditorUiDriver, AgentTools

1.21.1 **ACC-21.1 ReadAfterASelection** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::LastAnnouncementForAgents::ReadAfterASelection -->

WHEN a node is selected with Tab and an agent reads `sysml_ui_state` THEN the announcement text of that diagram is reported

1.22 **ACC-22 SelectionStaysInView** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::SelectionStaysInView -->

When an item is selected from the keyboard, the model tree, the outline or Find, the diagram SHALL bring it into the part of the canvas that no panel covers (2.4.11), without marking the diagram changed.

- Satisfied by: Renderer, DiagramNavigation

1.22.1 **ACC-22.1 TabToAnOffScreenNode** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::SelectionStaysInView::TabToAnOffScreenNode -->

WHEN Tab selects a node outside the visible area that fits in it THEN the whole node is visible, not under the palette or the Properties panel, and the diagram is not marked changed

1.22.2 **ACC-22.2 ItemAlreadyVisible** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::SelectionStaysInView::ItemAlreadyVisible -->

WHEN Tab selects a node that is wholly visible THEN the view does not move

1.23 **ACC-23 DiagramOutline** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::DiagramOutline -->

The editor SHALL offer a "Diagram Outline" view that lists the nodes of the shown diagram nested as drawn and, under each node, its lines with their other end. The shown diagram is the active one, or else the last active one that is still visible beside another editor.

- Satisfied by: SidebarViews, DiagramViewModel

1.23.1 **ACC-23.1 Content** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::DiagramOutline::Content -->

WHEN a diagram shows `engine` in `vehicle`, connected to `brakes` through port `p1` THEN `engine` is listed under `vehicle`, and under it a row says that it connects to `brakes` via port `p1`

1.23.2 **ACC-23.2 UnresolvedNode** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::DiagramOutline::UnresolvedNode -->

WHEN a node cannot be resolved against the model THEN the outline lists it as unresolved

1.23.3 **ACC-23.3 DiagramChanges** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::DiagramOutline::DiagramChanges -->

WHEN a node is added to the active diagram THEN the outline lists it without a manual refresh

1.24 **ACC-24 SelectFromTheOutline** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::SelectFromTheOutline -->

Activating a row of the outline SHALL select that node or line in the diagram and bring it into view.

- Satisfied by: SidebarViews, DiagramEditorPanel

1.24.1 **ACC-24.1 LineRow** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::SelectFromTheOutline::LineRow -->

WHEN the user activates a line row in the outline THEN that line is selected in the diagram and in view

1.25 **ACC-25 RelationshipsInProperties** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::RelationshipsInProperties -->

Below its fields, the diagram editor's Properties panel SHALL group the relationships of the selected element as Connected to, Flows, Typed by, Satisfies and Shown in, in this order.

- Satisfied by: PaletteAndProperties, DiagramState

1.25.1 **ACC-25.1 Groups** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::RelationshipsInProperties::Groups -->

WHEN the selected part has a connection, a type and satisfies a requirement THEN the groups Connected to, Typed by, Satisfies and Shown in are listed in this order, and no empty group is

1.25.2 **ACC-25.2 RowOpensTheOtherEnd** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::RelationshipsInProperties::RowOpensTheOtherEnd -->

WHEN the user activates a Satisfies row whose requirement is only on another diagram THEN that diagram opens with the requirement selected

1.26 **ACC-26 NoMeaningByColourAlone** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NoMeaningByColourAlone -->

The editors SHALL NOT convey meaning by colour alone (1.4.1).

- Satisfied by: Renderer, RequirementsPage

1.26.1 **ACC-26.1 StatusTint** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NoMeaningByColourAlone::StatusTint -->

WHEN a requirement in the Document view has a status tint THEN the status is also available as text

1.27 **ACC-27 Contrast** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::Contrast -->

Text SHALL have a contrast of at least 4.5:1, and controls and drawn shapes at least 3:1, in the dark, light, high contrast dark and high contrast light theme kinds (1.4.3, 1.4.11). Items that the user has faded are exempt.

- Satisfied by: PageEntry, RequirementsPage

1.27.1 **ACC-27.1 FourThemeKinds** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::Contrast::FourThemeKinds -->

WHEN the editors are checked in the default theme of each kind THEN no contrast below these values is found

1.28 **ACC-28 TargetSize** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::TargetSize -->

Every pointer target SHALL be at least 24 by 24 CSS px at 100% zoom, or have an equivalent control of that size (2.5.8).

- Satisfied by: PageEntry, PaletteAndProperties, RequirementsPage

1.28.1 **ACC-28.1 ResizeHandle** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::TargetSize::ResizeHandle -->

WHEN a node is selected at 100% zoom THEN each resize handle responds within 24 by 24 px, or Resize is in the node's menu

1.29 **ACC-29 NestRequirementsWithoutDragging** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NestRequirementsWithoutDragging -->

The Document view SHALL offer Nest and Un-nest for a requirement in its menu and by key.

- Satisfied by: RequirementsPage, RenameMove

1.29.1 **ACC-29.1 NestByMenu** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NestRequirementsWithoutDragging::NestByMenu -->

WHEN the user opens the menu of a requirement and chooses Nest THEN the requirement becomes the last child of the requirement above it at the same level

1.29.2 **ACC-29.2 UnNest** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NestRequirementsWithoutDragging::UnNest -->

WHEN the user chooses Un-nest on a nested requirement THEN it follows its former parent at the parent's level

1.29.3 **ACC-29.3 NotPossible** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NestRequirementsWithoutDragging::NotPossible -->

WHEN no requirement stands above it at the same level THEN Nest is disabled

1.30 **ACC-30 FocusableDragHandle** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::FocusableDragHandle -->

The drag handle of a requirement SHALL be reachable by Tab, and Enter or Space on it SHALL open the requirement's menu.

- Satisfied by: RequirementsPage

1.30.1 **ACC-30.1 HandleByKeyboard** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::FocusableDragHandle::HandleByKeyboard -->

WHEN the user moves to the handle with Tab and presses Enter THEN the menu with Move up, Move down, Nest and Un-nest opens

1.31 **ACC-31 HideThePanels** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::HideThePanels -->

The palette and the Properties panel of the diagram editor SHALL each be hidden and shown by a toggle button and by a command.

- Satisfied by: PaletteAndProperties, DiagramCommands

1.31.1 **ACC-31.1 HideAndShowThePalette** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::HideThePanels::HideAndShowThePalette -->

WHEN the user hides the palette and shows it again THEN the canvas under it is visible while it is hidden, and it returns with its earlier width

1.32 **ACC-32 ResizeThePanels** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ResizeThePanels -->

The palette and the Properties panel SHALL each be resized by dragging their edge and by the arrow keys on that edge.

- Satisfied by: PaletteAndProperties

1.32.1 **ACC-32.1 ResizeByKeyboard** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ResizeThePanels::ResizeByKeyboard -->

WHEN the edge of the Properties panel has focus and the user presses an arrow key THEN its width changes and is stated by the control

1.33 **ACC-33 PanelStateIsViewState** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::PanelStateIsViewState -->

The visibility and width of the panels SHALL NOT be written to the diagram file and SHALL NOT mark the diagram changed.

- Satisfied by: PaletteAndProperties, DiagramEditorPanel

1.33.1 **ACC-33.1 DiagramStaysClean** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::PanelStateIsViewState::DiagramStaysClean -->

WHEN the user hides a panel in a saved diagram THEN the diagram is not marked changed

1.34 **ACC-34 UsableAt200Zoom** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::UsableAt200Zoom -->

At 200% window zoom in a window 1280 px wide, at least 400 CSS px (TBR) of the canvas width SHALL be free of panels when a diagram is opened (1.4.4).

- Satisfied by: PaletteAndProperties

1.34.1 **ACC-34.1 OpenAt200** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::UsableAt200Zoom::OpenAt200 -->

WHEN a diagram is opened at 200% zoom in that window THEN at least 400 px of canvas width is uncovered and both toggle buttons are visible

1.35 **ACC-35 ReducedMotion** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ReducedMotion -->

When the user asks for reduced motion, the editors SHALL NOT animate, at every window size.

- Satisfied by: PageEntry

1.35.1 **ACC-35.1 ReducedMotion** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ReducedMotion::ReducedMotion -->

WHEN `prefers-reduced-motion` is set to reduce THEN no panel or view movement is animated

1.36 **ACC-36 LoadingMessage** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::LoadingMessage -->

A diagram whose first drawing takes longer than 160 ms (TBR) SHALL show "Laying out…" until it is drawn.

- Satisfied by: PageEntry

1.36.1 **ACC-36.1 SlowLayout** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::LoadingMessage::SlowLayout -->

WHEN the first drawing takes 2 s THEN the message is shown and announced, and it disappears when the diagram is drawn

1.36.2 **ACC-36.2 FastLayout** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::LoadingMessage::FastLayout -->

WHEN the first drawing takes less than the delay THEN no message is shown

1.37 **ACC-37 EmptyMessage** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::EmptyMessage -->

A diagram without nodes SHALL say how to add elements.

- Satisfied by: PageEntry

1.37.1 **ACC-37.1 EmptyDiagram** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::EmptyMessage::EmptyDiagram -->

WHEN a diagram with no nodes is opened THEN the message is shown and is in the accessibility tree

1.38 **ACC-38 KeyboardShortcutList** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::KeyboardShortcutList -->

The command "Diagram: Keyboard Shortcuts" and the key `?` SHALL show the keys of the diagram editor. A page in `docs/`, linked from the walkthrough, SHALL list the same keys.

- Satisfied by: Keyboard, Activation

1.38.1 **ACC-38.1 OpenTheList** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::KeyboardShortcutList::OpenTheList -->

WHEN the canvas has focus and the user presses `?` THEN the list is shown and Escape returns focus to the canvas

1.38.2 **ACC-38.2 ListAndCodeAgree** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::KeyboardShortcutList::ListAndCodeAgree -->

WHEN a key is added to the diagram editor and not to the docs page THEN a test fails

1.39 **ACC-39 TextAlternativeOfAnExportedSVG** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::TextAlternativeOfAnExportedSVG -->

An exported SVG SHALL have an image role, a title that names the diagram and a description that gives its kind and its number of nodes and lines (1.1.1).

- Satisfied by: Renderer

1.39.1 **ACC-39.1 SVGExport** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::TextAlternativeOfAnExportedSVG::SVGExport -->

WHEN a diagram is saved as SVG THEN its root element has the role, the title and the description

1.40 **ACC-40 TextSummaryInTheMarkdownPreview** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::TextSummaryInTheMarkdownPreview -->

A diagram in the Markdown preview SHALL have an accessible name with the diagram's name and kind, and a text summary with the content of the diagram outline.

- Satisfied by: Renderer, PreviewScript

1.40.1 **ACC-40.1 Preview** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::TextSummaryInTheMarkdownPreview::Preview -->

WHEN a Markdown preview draws a diagram with a connection THEN the summary under it names the nodes and the connection

1.41 **ACC-41 RowsOfTheMatrixView** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::RowsOfTheMatrixView -->

The current row of the Matrix view SHALL be marked with a state that is valid for a table row, not with `aria-selected`.

- Satisfied by: MatrixTables

1.41.1 **ACC-41.1 SelectedRow** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::RowsOfTheMatrixView::SelectedRow -->

WHEN a row of the Matrix view is the current one THEN it has `aria-current` and no row has `aria-selected`

1.42 **ACC-42 AnnounceTheMatrixFilter** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AnnounceTheMatrixFilter -->

When the filter of the Matrix view changes, the number of requirements shown SHALL be announced.

- Satisfied by: MatrixTables, RequirementsPage

1.42.1 **ACC-42.1 FilterResult** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AnnounceTheMatrixFilter::FilterResult -->

WHEN the user filters the Matrix to requirements that are not satisfied THEN the announcement gives the number of requirements shown

1.43 **ACC-43 AutomatedAccessibilityChecks** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AutomatedAccessibilityChecks -->

The integration suite SHALL check the diagram editor, the requirements editor (Document and Matrix), the Properties view and the Markdown preview with an accessibility checker in the four theme kinds, and SHALL fail on a serious or critical violation that `docs/accessibility.md` does not list.

1.43.1 **ACC-43.1 NewViolation** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::AutomatedAccessibilityChecks::NewViolation -->

WHEN a button without a name is added to the diagram editor THEN the suite fails and names the rule and the element

1.44 **ACC-44 NamesAndAnnouncementsAreTestedDirectly** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NamesAndAnnouncementsAreTestedDirectly -->

Names of nodes and lines, and the announcements, SHALL have their own tests, because a checker cannot judge a drawn canvas.

1.44.1 **ACC-44.1 LineWithoutAName** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::NamesAndAnnouncementsAreTestedDirectly::LineWithoutAName -->

WHEN a change removes the accessible name of lines THEN a test fails

1.45 **ACC-45 KeyboardOnlyScenario** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::KeyboardOnlyScenario -->

The integration suite SHALL include a scenario that opens a diagram, selects a node and a line, places an element, connects two nodes, opens an inside and goes up, without a pointer event.

1.45.1 **ACC-45.1 RunsWithoutAPointer** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::KeyboardOnlyScenario::RunsWithoutAPointer -->

WHEN the scenario runs THEN each step succeeds with key events only

1.46 **ACC-46 ScreenReaderRecord** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ScreenReaderRecord -->

`docs/accessibility.md` SHALL record how the editors behave with NVDA on Windows and Orca on Linux, with the versions and the date. A statement about a screen reader that nobody has tested SHALL be marked TBR.

1.46.1 **ACC-46.1 UntestedClaim** (requirement) <!-- qn: ReqAccessibility::AccessibilityCapability::ScreenReaderRecord::UntestedClaim -->

WHEN a document says how a screen reader announces a control and it was not tested THEN the statement is marked TBR

Not satisfied by a part of the system, on purpose:

- **ACC-43** (out of scope): Test requirement: the accessibility checker runs in the integration suite, which is outside this model.
- **ACC-44** (out of scope): Test requirement: names and announcements have their own tests; tests are outside this model.
- **ACC-45** (out of scope): Test requirement: a keyboard-only scenario in the integration suite; tests are outside this model.
- **ACC-46** (out of scope): Process requirement: docs/accessibility.md records screen reader sessions; it is a document, not shipped code.

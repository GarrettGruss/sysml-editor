_Exported from package `ReqAccessibility` on 2026-12-24T15:20:44Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | ACC | AccessibilityCapability | DiagramWebview; ExtensionHost; RequirementsWebview |  |  | no verification |
| 1.1 | ACC-01 | ConformanceTarget | DiagramWebview; RequirementsWebview; MarkdownPreview; SidebarViews |  |  | no verification |
| 1.1.1 | ACC-01.1 | ExceptionsDocumented | DiagramWebview (via ACC-01 ConformanceTarget); RequirementsWebview (via ACC-01 ConformanceTarget); MarkdownPreview (via ACC-01 ConformanceTarget); SidebarViews (via ACC-01 ConformanceTarget) |  |  | no verification |
| 1.2 | ACC-02 | DrawnCanvasAndReflow | DiagramViewModel; PaletteAndProperties |  |  | no verification |
| 1.2.1 | ACC-02.1 | FactAvailableAsText | DiagramViewModel (via ACC-02 DrawnCanvasAndReflow); PaletteAndProperties (via ACC-02 DrawnCanvasAndReflow) |  |  | no verification |
| 1.3 | ACC-03 | KeyboardOperationOfTheDiagram | Keyboard; Renderer |  |  | no verification |
| 1.3.1 | ACC-03.1 | PointerActionsCovered | Keyboard (via ACC-03 KeyboardOperationOfTheDiagram); Renderer (via ACC-03 KeyboardOperationOfTheDiagram) |  |  | no verification |
| 1.4 | ACC-04 | KeysBelongToTheCanvas | Keyboard; Renderer |  |  | no verification |
| 1.4.1 | ACC-04.1 | KeysInATextField | Keyboard (via ACC-04 KeysBelongToTheCanvas); Renderer (via ACC-04 KeysBelongToTheCanvas) |  |  | no verification |
| 1.4.2 | ACC-04.2 | NoSecondEffect | Keyboard (via ACC-04 KeysBelongToTheCanvas); Renderer (via ACC-04 KeysBelongToTheCanvas) |  |  | no verification |
| 1.5 | ACC-05 | NoKeyboardTrap | Renderer; Gestures |  |  | no verification |
| 1.5.1 | ACC-05.1 | LeaveTheCanvas | Renderer (via ACC-05 NoKeyboardTrap); Gestures (via ACC-05 NoKeyboardTrap) |  |  | no verification |
| 1.6 | ACC-06 | ZoomAndFitKeys | Keyboard; Renderer |  |  | no verification |
| 1.6.1 | ACC-06.1 | ZoomKeys | Keyboard (via ACC-06 ZoomAndFitKeys); Renderer (via ACC-06 ZoomAndFitKeys) |  |  | no verification |
| 1.7 | ACC-07 | LinesInTheTabOrder | Renderer; Gestures |  |  | no verification |
| 1.7.1 | ACC-07.1 | TabReachesALine | Renderer (via ACC-07 LinesInTheTabOrder); Gestures (via ACC-07 LinesInTheTabOrder) |  |  | no verification |
| 1.7.2 | ACC-07.2 | Home | Renderer (via ACC-07 LinesInTheTabOrder); Gestures (via ACC-07 LinesInTheTabOrder) |  |  | no verification |
| 1.8 | ACC-08 | NamesOfLines | DiagramViewModel; Renderer |  |  | no verification |
| 1.8.1 | ACC-08.1 | NamedLine | DiagramViewModel (via ACC-08 NamesOfLines); Renderer (via ACC-08 NamesOfLines) |  |  | no verification |
| 1.9 | ACC-09 | ContextMenuByKeyboard | Keyboard; Gestures |  |  | no verification |
| 1.9.1 | ACC-09.1 | MenuOfALine | Keyboard (via ACC-09 ContextMenuByKeyboard); Gestures (via ACC-09 ContextMenuByKeyboard) |  |  | no verification |
| 1.9.2 | ACC-09.2 | MenuOfSeveralNodes | Keyboard (via ACC-09 ContextMenuByKeyboard); Gestures (via ACC-09 ContextMenuByKeyboard) |  |  | no verification |
| 1.10 | ACC-10 | AddToTheSelectionByKeyboard | Keyboard; Renderer |  |  | no verification |
| 1.10.1 | ACC-10.1 | TwoChosenNodes | Keyboard (via ACC-10 AddToTheSelectionByKeyboard); Renderer (via ACC-10 AddToTheSelectionByKeyboard) |  |  | no verification |
| 1.10.2 | ACC-10.2 | MenuCommand | Keyboard (via ACC-10 AddToTheSelectionByKeyboard); Renderer (via ACC-10 AddToTheSelectionByKeyboard) |  |  | no verification |
| 1.10.3 | ACC-10.3 | EndItem | Keyboard (via ACC-10 AddToTheSelectionByKeyboard); Renderer (via ACC-10 AddToTheSelectionByKeyboard) |  |  | no verification |
| 1.11 | ACC-11 | TheCurrentItemIsVisible | PageEntry; Gestures |  |  | no verification |
| 1.11.1 | ACC-11.1 | ReachedButNotSelected | PageEntry (via ACC-11 TheCurrentItemIsVisible); Gestures (via ACC-11 TheCurrentItemIsVisible) |  |  | no verification |
| 1.12 | ACC-12 | PlaceAnElementByKeyboard | Renderer; PaletteAndProperties |  |  | no verification |
| 1.12.1 | ACC-12.1 | InAContainer | Renderer (via ACC-12 PlaceAnElementByKeyboard); PaletteAndProperties (via ACC-12 PlaceAnElementByKeyboard) |  |  | no verification |
| 1.12.2 | ACC-12.2 | ContainerCannotHoldIt | Renderer (via ACC-12 PlaceAnElementByKeyboard); PaletteAndProperties (via ACC-12 PlaceAnElementByKeyboard) |  |  | no verification |
| 1.13 | ACC-13 | ConnectTwoNodesByKeyboard | Renderer; Gestures |  |  | no verification |
| 1.13.1 | ACC-13.1 | ConnectItem | Renderer (via ACC-13 ConnectTwoNodesByKeyboard); Gestures (via ACC-13 ConnectTwoNodesByKeyboard) |  |  | no verification |
| 1.13.2 | ACC-13.2 | Cancel | Renderer (via ACC-13 ConnectTwoNodesByKeyboard); Gestures (via ACC-13 ConnectTwoNodesByKeyboard) |  |  | no verification |
| 1.14 | ACC-14 | AlternativesToDragging | Keyboard; Renderer |  |  | no verification |
| 1.14.1 | ACC-14.1 | NestWithoutDragging | Keyboard (via ACC-14 AlternativesToDragging); Renderer (via ACC-14 AlternativesToDragging) |  |  | no verification |
| 1.15 | ACC-15 | ReconnectALineWithoutDragging | Renderer; Keyboard |  |  | no verification |
| 1.15.1 | ACC-15.1 | ReconnectTarget | Renderer (via ACC-15 ReconnectALineWithoutDragging); Keyboard (via ACC-15 ReconnectALineWithoutDragging) |  |  | no verification |
| 1.15.2 | ACC-15.2 | InvalidTarget | Renderer (via ACC-15 ReconnectALineWithoutDragging); Keyboard (via ACC-15 ReconnectALineWithoutDragging) |  |  | no verification |
| 1.16 | ACC-16 | ResizeBendAndMoveLabelsWithoutDragging | Keyboard; EdgeRouting |  |  | no verification |
| 1.16.1 | ACC-16.1 | ResizeByKeyboard | Keyboard (via ACC-16 ResizeBendAndMoveLabelsWithoutDragging); EdgeRouting (via ACC-16 ResizeBendAndMoveLabelsWithoutDragging) |  |  | no verification |
| 1.16.2 | ACC-16.2 | CancelABend | Keyboard (via ACC-16 ResizeBendAndMoveLabelsWithoutDragging); EdgeRouting (via ACC-16 ResizeBendAndMoveLabelsWithoutDragging) |  |  | no verification |
| 1.17 | ACC-17 | AnnounceTheSelection | Keyboard; WebviewSupport |  |  | no verification |
| 1.17.1 | ACC-17.1 | NodeSelectedWithTab | Keyboard (via ACC-17 AnnounceTheSelection); WebviewSupport (via ACC-17 AnnounceTheSelection) |  |  | no verification |
| 1.17.2 | ACC-17.2 | SelectionMadeElsewhere | Keyboard (via ACC-17 AnnounceTheSelection); WebviewSupport (via ACC-17 AnnounceTheSelection) |  |  | no verification |
| 1.18 | ACC-18 | AnnounceResultsAndRefusals | WebviewSupport; DiagramViewModel |  |  | no verification |
| 1.18.1 | ACC-18.1 | RefusalAnnounced | WebviewSupport (via ACC-18 AnnounceResultsAndRefusals); DiagramViewModel (via ACC-18 AnnounceResultsAndRefusals) |  |  | no verification |
| 1.18.2 | ACC-18.2 | NoticeWithThePanelHidden | WebviewSupport (via ACC-18 AnnounceResultsAndRefusals); DiagramViewModel (via ACC-18 AnnounceResultsAndRefusals) |  |  | no verification |
| 1.19 | ACC-19 | InstructionsOnTheCanvas | Renderer; Keyboard |  |  | no verification |
| 1.19.1 | ACC-19.1 | FocusEntersTheCanvas | Renderer (via ACC-19 InstructionsOnTheCanvas); Keyboard (via ACC-19 InstructionsOnTheCanvas) |  |  | no verification |
| 1.20 | ACC-20 | TutorCallout | WebviewSupport |  |  | no verification |
| 1.20.1 | ACC-20.1 | CalloutShown | WebviewSupport (via ACC-20 TutorCallout) |  |  | no verification |
| 1.21 | ACC-21 | LastAnnouncementForAgents | EditorUiDriver; AgentTools |  |  | no verification |
| 1.21.1 | ACC-21.1 | ReadAfterASelection | EditorUiDriver (via ACC-21 LastAnnouncementForAgents); AgentTools (via ACC-21 LastAnnouncementForAgents) |  |  | no verification |
| 1.22 | ACC-22 | SelectionStaysInView | Renderer; DiagramNavigation |  |  | no verification |
| 1.22.1 | ACC-22.1 | TabToAnOffScreenNode | Renderer (via ACC-22 SelectionStaysInView); DiagramNavigation (via ACC-22 SelectionStaysInView) |  |  | no verification |
| 1.22.2 | ACC-22.2 | ItemAlreadyVisible | Renderer (via ACC-22 SelectionStaysInView); DiagramNavigation (via ACC-22 SelectionStaysInView) |  |  | no verification |
| 1.23 | ACC-23 | DiagramOutline | SidebarViews; DiagramViewModel |  |  | no verification |
| 1.23.1 | ACC-23.1 | Content | SidebarViews (via ACC-23 DiagramOutline); DiagramViewModel (via ACC-23 DiagramOutline) |  |  | no verification |
| 1.23.2 | ACC-23.2 | UnresolvedNode | SidebarViews (via ACC-23 DiagramOutline); DiagramViewModel (via ACC-23 DiagramOutline) |  |  | no verification |
| 1.23.3 | ACC-23.3 | DiagramChanges | SidebarViews (via ACC-23 DiagramOutline); DiagramViewModel (via ACC-23 DiagramOutline) |  |  | no verification |
| 1.24 | ACC-24 | SelectFromTheOutline | SidebarViews; DiagramEditorPanel |  |  | no verification |
| 1.24.1 | ACC-24.1 | LineRow | SidebarViews (via ACC-24 SelectFromTheOutline); DiagramEditorPanel (via ACC-24 SelectFromTheOutline) |  |  | no verification |
| 1.25 | ACC-25 | RelationshipsInProperties | PaletteAndProperties; DiagramState |  |  | no verification |
| 1.25.1 | ACC-25.1 | Groups | PaletteAndProperties (via ACC-25 RelationshipsInProperties); DiagramState (via ACC-25 RelationshipsInProperties) |  |  | no verification |
| 1.25.2 | ACC-25.2 | RowOpensTheOtherEnd | PaletteAndProperties (via ACC-25 RelationshipsInProperties); DiagramState (via ACC-25 RelationshipsInProperties) |  |  | no verification |
| 1.26 | ACC-26 | NoMeaningByColourAlone | Renderer; RequirementsPage |  |  | no verification |
| 1.26.1 | ACC-26.1 | StatusTint | Renderer (via ACC-26 NoMeaningByColourAlone); RequirementsPage (via ACC-26 NoMeaningByColourAlone) |  |  | no verification |
| 1.27 | ACC-27 | Contrast | PageEntry; RequirementsPage |  |  | no verification |
| 1.27.1 | ACC-27.1 | FourThemeKinds | PageEntry (via ACC-27 Contrast); RequirementsPage (via ACC-27 Contrast) |  |  | no verification |
| 1.28 | ACC-28 | TargetSize | PageEntry; PaletteAndProperties; RequirementsPage |  |  | no verification |
| 1.28.1 | ACC-28.1 | ResizeHandle | PageEntry (via ACC-28 TargetSize); PaletteAndProperties (via ACC-28 TargetSize); RequirementsPage (via ACC-28 TargetSize) |  |  | no verification |
| 1.29 | ACC-29 | NestRequirementsWithoutDragging | RequirementsPage; RenameMove |  |  | no verification |
| 1.29.1 | ACC-29.1 | NestByMenu | RequirementsPage (via ACC-29 NestRequirementsWithoutDragging); RenameMove (via ACC-29 NestRequirementsWithoutDragging) |  |  | no verification |
| 1.29.2 | ACC-29.2 | UnNest | RequirementsPage (via ACC-29 NestRequirementsWithoutDragging); RenameMove (via ACC-29 NestRequirementsWithoutDragging) |  |  | no verification |
| 1.29.3 | ACC-29.3 | NotPossible | RequirementsPage (via ACC-29 NestRequirementsWithoutDragging); RenameMove (via ACC-29 NestRequirementsWithoutDragging) |  |  | no verification |
| 1.30 | ACC-30 | FocusableDragHandle | RequirementsPage |  |  | no verification |
| 1.30.1 | ACC-30.1 | HandleByKeyboard | RequirementsPage (via ACC-30 FocusableDragHandle) |  |  | no verification |
| 1.31 | ACC-31 | HideThePanels | PaletteAndProperties; DiagramCommands |  |  | no verification |
| 1.31.1 | ACC-31.1 | HideAndShowThePalette | PaletteAndProperties (via ACC-31 HideThePanels); DiagramCommands (via ACC-31 HideThePanels) |  |  | no verification |
| 1.32 | ACC-32 | ResizeThePanels | PaletteAndProperties |  |  | no verification |
| 1.32.1 | ACC-32.1 | ResizeByKeyboard | PaletteAndProperties (via ACC-32 ResizeThePanels) |  |  | no verification |
| 1.33 | ACC-33 | PanelStateIsViewState | PaletteAndProperties; DiagramEditorPanel |  |  | no verification |
| 1.33.1 | ACC-33.1 | DiagramStaysClean | PaletteAndProperties (via ACC-33 PanelStateIsViewState); DiagramEditorPanel (via ACC-33 PanelStateIsViewState) |  |  | no verification |
| 1.34 | ACC-34 | UsableAt200Zoom | PaletteAndProperties |  |  | no verification |
| 1.34.1 | ACC-34.1 | OpenAt200 | PaletteAndProperties (via ACC-34 UsableAt200Zoom) |  |  | no verification |
| 1.35 | ACC-35 | ReducedMotion | PageEntry |  |  | no verification |
| 1.35.1 | ACC-35.1 | ReducedMotion | PageEntry (via ACC-35 ReducedMotion) |  |  | no verification |
| 1.36 | ACC-36 | LoadingMessage | PageEntry |  |  | no verification |
| 1.36.1 | ACC-36.1 | SlowLayout | PageEntry (via ACC-36 LoadingMessage) |  |  | no verification |
| 1.36.2 | ACC-36.2 | FastLayout | PageEntry (via ACC-36 LoadingMessage) |  |  | no verification |
| 1.37 | ACC-37 | EmptyMessage | PageEntry |  |  | no verification |
| 1.37.1 | ACC-37.1 | EmptyDiagram | PageEntry (via ACC-37 EmptyMessage) |  |  | no verification |
| 1.38 | ACC-38 | KeyboardShortcutList | Keyboard; Activation |  |  | no verification |
| 1.38.1 | ACC-38.1 | OpenTheList | Keyboard (via ACC-38 KeyboardShortcutList); Activation (via ACC-38 KeyboardShortcutList) |  |  | no verification |
| 1.38.2 | ACC-38.2 | ListAndCodeAgree | Keyboard (via ACC-38 KeyboardShortcutList); Activation (via ACC-38 KeyboardShortcutList) |  |  | no verification |
| 1.39 | ACC-39 | TextAlternativeOfAnExportedSVG | Renderer |  |  | no verification |
| 1.39.1 | ACC-39.1 | SVGExport | Renderer (via ACC-39 TextAlternativeOfAnExportedSVG) |  |  | no verification |
| 1.40 | ACC-40 | TextSummaryInTheMarkdownPreview | Renderer; PreviewScript |  |  | no verification |
| 1.40.1 | ACC-40.1 | Preview | Renderer (via ACC-40 TextSummaryInTheMarkdownPreview); PreviewScript (via ACC-40 TextSummaryInTheMarkdownPreview) |  |  | no verification |
| 1.41 | ACC-41 | RowsOfTheMatrixView | MatrixTables |  |  | no verification |
| 1.41.1 | ACC-41.1 | SelectedRow | MatrixTables (via ACC-41 RowsOfTheMatrixView) |  |  | no verification |
| 1.42 | ACC-42 | AnnounceTheMatrixFilter | MatrixTables; RequirementsPage |  |  | no verification |
| 1.42.1 | ACC-42.1 | FilterResult | MatrixTables (via ACC-42 AnnounceTheMatrixFilter); RequirementsPage (via ACC-42 AnnounceTheMatrixFilter) |  |  | no verification |
| 1.43 | ACC-43 | AutomatedAccessibilityChecks | DiagramWebview (via ACC AccessibilityCapability); ExtensionHost (via ACC AccessibilityCapability); RequirementsWebview (via ACC AccessibilityCapability) |  |  | no verification |
| 1.43.1 | ACC-43.1 | NewViolation | DiagramWebview (via ACC AccessibilityCapability); ExtensionHost (via ACC AccessibilityCapability); RequirementsWebview (via ACC AccessibilityCapability) |  |  | no verification |
| 1.44 | ACC-44 | NamesAndAnnouncementsAreTestedDirectly | DiagramWebview (via ACC AccessibilityCapability); ExtensionHost (via ACC AccessibilityCapability); RequirementsWebview (via ACC AccessibilityCapability) |  |  | no verification |
| 1.44.1 | ACC-44.1 | LineWithoutAName | DiagramWebview (via ACC AccessibilityCapability); ExtensionHost (via ACC AccessibilityCapability); RequirementsWebview (via ACC AccessibilityCapability) |  |  | no verification |
| 1.45 | ACC-45 | KeyboardOnlyScenario | DiagramWebview (via ACC AccessibilityCapability); ExtensionHost (via ACC AccessibilityCapability); RequirementsWebview (via ACC AccessibilityCapability) |  |  | no verification |
| 1.45.1 | ACC-45.1 | RunsWithoutAPointer | DiagramWebview (via ACC AccessibilityCapability); ExtensionHost (via ACC AccessibilityCapability); RequirementsWebview (via ACC AccessibilityCapability) |  |  | no verification |
| 1.46 | ACC-46 | ScreenReaderRecord | DiagramWebview (via ACC AccessibilityCapability); ExtensionHost (via ACC AccessibilityCapability); RequirementsWebview (via ACC AccessibilityCapability) |  |  | no verification |
| 1.46.1 | ACC-46.1 | UntestedClaim | DiagramWebview (via ACC AccessibilityCapability); ExtensionHost (via ACC AccessibilityCapability); RequirementsWebview (via ACC AccessibilityCapability) |  |  | no verification |

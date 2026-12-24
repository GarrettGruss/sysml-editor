_Exported from package `ReqDiagramEditor` on 2026-12-24T15:23:15Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | DED | DiagramEditorCapability | DiagramWebview; ExtensionHost; RustCore; McpServer |  |  | no verification |
| 1.1 | DED-01 | DiagramEditorOpensDiagramFiles | DiagramEditorPanel; DiagramViewModel |  |  | no verification |
| 1.1.1 | DED-01.1 | OpenDiagram | DiagramEditorPanel (via DED-01 DiagramEditorOpensDiagramFiles); DiagramViewModel (via DED-01 DiagramEditorOpensDiagramFiles) |  |  | no verification |
| 1.2 | DED-02 | SupportedDiagramKinds | DiagramViewModel; DiagramCommands |  |  | no verification |
| 1.2.1 | DED-02.1 | InterconnectionView | DiagramViewModel (via DED-02 SupportedDiagramKinds); DiagramCommands (via DED-02 SupportedDiagramKinds) |  |  | no verification |
| 1.3 | DED-03 | LayoutEditing | Gestures; AutoLayout; DiagramState |  |  | no verification |
| 1.3.1 | DED-03.1 | ResizeNode | Gestures (via DED-03 LayoutEditing); AutoLayout (via DED-03 LayoutEditing); DiagramState (via DED-03 LayoutEditing) |  |  | no verification |
| 1.4 | DED-04 | AddExistingElements | DiagramCommands; Renderer |  |  | no verification |
| 1.4.1 | DED-04.1 | DragFromTree | DiagramCommands (via DED-04 AddExistingElements); Renderer (via DED-04 AddExistingElements) |  |  | no verification |
| 1.4.2 | DED-04.2 | NoShowElementButton | DiagramCommands (via DED-04 AddExistingElements); Renderer (via DED-04 AddExistingElements) |  |  | no verification |
| 1.5 | DED-05 | RemoveFromDiagram | DiagramState; Keyboard |  |  | no verification |
| 1.5.1 | DED-05.1 | RemoveFromDiagram | DiagramState (via DED-05 RemoveFromDiagram); Keyboard (via DED-05 RemoveFromDiagram) |  |  | no verification |
| 1.6 | DED-06 | ThemeAndAccessibility | PageEntry; Keyboard |  |  | no verification |
| 1.6.1 | DED-06.1 | KeyboardDelete | PageEntry (via DED-06 ThemeAndAccessibility); Keyboard (via DED-06 ThemeAndAccessibility) |  |  | no verification |
| 1.7 | DED-07 | AutoLayoutOfTheSelection | AutoLayout |  |  | no verification |
| 1.7.1 | DED-07.1 | SelectedNodesOnly | AutoLayout (via DED-07 AutoLayoutOfTheSelection) |  |  | no verification |
| 1.8 | DED-08 | DraggingLines | EdgeRouting |  |  | no verification |
| 1.8.1 | DED-08.1 | DragASegment | EdgeRouting (via DED-08 DraggingLines) |  |  | no verification |
| 1.8.2 | DED-08.2 | DragBeyondANode | EdgeRouting (via DED-08 DraggingLines) |  |  | no verification |
| 1.8.3 | DED-08.3 | AddABendPoint | EdgeRouting (via DED-08 DraggingLines) |  |  | no verification |
| 1.8.4 | DED-08.4 | NodeMovedTheUserSRouteKeepsItsBendsAndStaysAttached | EdgeRouting (via DED-08 DraggingLines) |  |  | no verification |
| 1.8.5 | DED-08.5 | RemoveBendPoints | EdgeRouting (via DED-08 DraggingLines) |  |  | no verification |
| 1.9 | DED-09 | AdjustableLabels | EdgeRouting |  |  | no verification |
| 1.9.1 | DED-09.1 | LabelLayoutIsStoredAsLayout | EdgeRouting (via DED-09 AdjustableLabels) |  |  | no verification |
| 1.9.2 | DED-09.2 | MoveAndResizeALabel | EdgeRouting (via DED-09 AdjustableLabels) |  |  | no verification |
| 1.9.3 | DED-09.3 | ResetALabel | EdgeRouting (via DED-09 AdjustableLabels) |  |  | no verification |
| 1.9.4 | DED-09.5 | ALabelIsReadAsTheNameOfItsOwnLineOnly1014 | EdgeRouting (via DED-09 AdjustableLabels) |  |  | no verification |
| 1.9.5 | DED-09.6 | RoomForTheLabelsOfParallelLines1014 | EdgeRouting (via DED-09 AdjustableLabels) |  |  | no verification |
| 1.9.6 | DED-09.7 | NothingOutsideTheFrame1014 | EdgeRouting (via DED-09 AdjustableLabels) |  |  | no verification |
| 1.9.7 | DED-09.4 | TurnWrappingOff | EdgeRouting (via DED-09 AdjustableLabels) |  |  | no verification |
| 1.10 | DED-10 | AddElementsFromPalette | PaletteAndProperties; DiagramViewModel; ModelService |  |  | no verification |
| 1.10.1 | DED-10.1 | AddPartToAPartDef | PaletteAndProperties (via DED-10 AddElementsFromPalette); DiagramViewModel (via DED-10 AddElementsFromPalette); ModelService (via DED-10 AddElementsFromPalette) |  |  | no verification |
| 1.10.2 | DED-10.2 | AddConnection | PaletteAndProperties (via DED-10 AddElementsFromPalette); DiagramViewModel (via DED-10 AddElementsFromPalette); ModelService (via DED-10 AddElementsFromPalette) |  |  | no verification |
| 1.11 | DED-11 | DeleteFromModel | DiagramEditorPanel; ModelEditHost |  |  | no verification |
| 1.11.1 | DED-11.1 | DeleteFromModel | DiagramEditorPanel (via DED-11 DeleteFromModel); ModelEditHost (via DED-11 DeleteFromModel) |  |  | no verification |
| 1.11.2 | DED-11.2 | DeleteKeyDoesNotDeleteFromModel | DiagramEditorPanel (via DED-11 DeleteFromModel); ModelEditHost (via DED-11 DeleteFromModel) |  |  | no verification |
| 1.11.3 | DED-11.3 | ImpactReport | DiagramEditorPanel (via DED-11 DeleteFromModel); ModelEditHost (via DED-11 DeleteFromModel) |  |  | no verification |
| 1.12 | DED-12 | InlineAndPropertyEditing | Keyboard; PaletteAndProperties; PropertyEdits |  |  | no verification |
| 1.12.1 | DED-12.1 | ChangeType | Keyboard (via DED-12 InlineAndPropertyEditing); PaletteAndProperties (via DED-12 InlineAndPropertyEditing); PropertyEdits (via DED-12 InlineAndPropertyEditing) |  |  | no verification |
| 1.13 | DED-13 | InheritedFeaturesAreReadOnly | DiagramViewModel; ModelService |  |  | no verification |
| 1.13.1 | DED-13.1 | DeleteRefused | DiagramViewModel (via DED-13 InheritedFeaturesAreReadOnly); ModelService (via DED-13 InheritedFeaturesAreReadOnly) |  |  | no verification |
| 1.13.2 | DED-13.2 | AddGoesToTheUsage | DiagramViewModel (via DED-13 InheritedFeaturesAreReadOnly); ModelService (via DED-13 InheritedFeaturesAreReadOnly) |  |  | no verification |
| 1.13.3 | DED-13.3 | AgentEditRefused | DiagramViewModel (via DED-13 InheritedFeaturesAreReadOnly); ModelService (via DED-13 InheritedFeaturesAreReadOnly) |  |  | no verification |
| 1.14 | DED-14 | RequirementRelationshipsOnDiagrams | DiagramViewModel; RequirementEdits |  |  | no verification |
| 1.14.1 | DED-14.1 | DrawDerivation | DiagramViewModel (via DED-14 RequirementRelationshipsOnDiagrams); RequirementEdits (via DED-14 RequirementRelationshipsOnDiagrams) |  |  | no verification |
| 1.15 | DED-15 | ActionFlowView | DiagramViewModel; Renderer |  |  | no verification |
| 1.15.1 | DED-15.1 | SuccessionItem | DiagramViewModel (via DED-15 ActionFlowView); Renderer (via DED-15 ActionFlowView) |  |  | no verification |
| 1.15.2 | DED-15.2 | Decision | DiagramViewModel (via DED-15 ActionFlowView); Renderer (via DED-15 ActionFlowView) |  |  | no verification |
| 1.16 | DED-120 | StepsPerformedByPartsOfTheAction | DiagramState; DiagramTools |  |  | no verification |
| 1.16.1 | DED-120.1 | PerformersInsideTheAction | DiagramState (via DED-120 StepsPerformedByPartsOfTheAction); DiagramTools (via DED-120 StepsPerformedByPartsOfTheAction) |  |  | no verification |
| 1.16.2 | DED-120.2 | PartInAPart | DiagramState (via DED-120 StepsPerformedByPartsOfTheAction); DiagramTools (via DED-120 StepsPerformedByPartsOfTheAction) |  |  | no verification |
| 1.16.3 | DED-120.3 | PartBesideTheAction | DiagramState (via DED-120 StepsPerformedByPartsOfTheAction); DiagramTools (via DED-120 StepsPerformedByPartsOfTheAction) |  |  | no verification |
| 1.17 | DED-121 | FlowsBetweenSteps | DiagramState; ModelReader; BehaviourEdits; DiagramViewModel; Renderer; Gestures |  |  | no verification |
| 1.17.1 | DED-121.1 | FlowBetweenPerformedSteps | DiagramState (via DED-121 FlowsBetweenSteps); ModelReader (via DED-121 FlowsBetweenSteps); BehaviourEdits (via DED-121 FlowsBetweenSteps); DiagramViewModel (via DED-121 FlowsBetweenSteps); Renderer (via DED-121 FlowsBetweenSteps); Gestures (via DED-121 FlowsBetweenSteps) |  |  | no verification |
| 1.17.2 | DED-121.2 | SuccessionAndSuccessionFlowOfOnePair | DiagramState (via DED-121 FlowsBetweenSteps); ModelReader (via DED-121 FlowsBetweenSteps); BehaviourEdits (via DED-121 FlowsBetweenSteps); DiagramViewModel (via DED-121 FlowsBetweenSteps); Renderer (via DED-121 FlowsBetweenSteps); Gestures (via DED-121 FlowsBetweenSteps) |  |  | no verification |
| 1.17.3 | DED-121.3 | PlainFlowsLeftOut | DiagramState (via DED-121 FlowsBetweenSteps); ModelReader (via DED-121 FlowsBetweenSteps); BehaviourEdits (via DED-121 FlowsBetweenSteps); DiagramViewModel (via DED-121 FlowsBetweenSteps); Renderer (via DED-121 FlowsBetweenSteps); Gestures (via DED-121 FlowsBetweenSteps) |  |  | no verification |
| 1.17.4 | DED-121.4 | MoveTheEndOfASuccessionFlow | DiagramState (via DED-121 FlowsBetweenSteps); ModelReader (via DED-121 FlowsBetweenSteps); BehaviourEdits (via DED-121 FlowsBetweenSteps); DiagramViewModel (via DED-121 FlowsBetweenSteps); Renderer (via DED-121 FlowsBetweenSteps); Gestures (via DED-121 FlowsBetweenSteps) |  |  | no verification |
| 1.18 | DED-16 | StateTransitionView | DiagramViewModel; Renderer |  |  | no verification |
| 1.18.1 | DED-16.1 | TransitionItem | DiagramViewModel (via DED-16 StateTransitionView); Renderer (via DED-16 StateTransitionView) |  |  | no verification |
| 1.18.2 | DED-16.2 | NestedStates | DiagramViewModel (via DED-16 StateTransitionView); Renderer (via DED-16 StateTransitionView) |  |  | no verification |
| 1.19 | DED-17 | SequenceView | DiagramViewModel; AutoLayout |  |  | no verification |
| 1.19.1 | DED-17.1 | MessagesInOrder | DiagramViewModel (via DED-17 SequenceView); AutoLayout (via DED-17 SequenceView) |  |  | no verification |
| 1.20 | DED-18 | UseCasesInTheGeneralView | DiagramViewModel; Renderer |  |  | no verification |
| 1.20.1 | DED-18.1 | UseCaseWithActor | DiagramViewModel (via DED-18 UseCasesInTheGeneralView); Renderer (via DED-18 UseCasesInTheGeneralView) |  |  | no verification |
| 1.21 | DED-19 | EditActionsFromTheActionFlowView | BehaviourEdits; PaletteAndProperties |  |  | no verification |
| 1.21.1 | DED-19.1 | AddAction | BehaviourEdits (via DED-19 EditActionsFromTheActionFlowView); PaletteAndProperties (via DED-19 EditActionsFromTheActionFlowView) |  |  | no verification |
| 1.21.2 | DED-19.2 | DrawSuccession | BehaviourEdits (via DED-19 EditActionsFromTheActionFlowView); PaletteAndProperties (via DED-19 EditActionsFromTheActionFlowView) |  |  | no verification |
| 1.22 | DED-20 | EditStatesFromTheStateTransitionView | BehaviourEdits; PaletteAndProperties |  |  | no verification |
| 1.22.1 | DED-20.1 | AddState | BehaviourEdits (via DED-20 EditStatesFromTheStateTransitionView); PaletteAndProperties (via DED-20 EditStatesFromTheStateTransitionView) |  |  | no verification |
| 1.22.2 | DED-20.2 | DrawTransition | BehaviourEdits (via DED-20 EditStatesFromTheStateTransitionView); PaletteAndProperties (via DED-20 EditStatesFromTheStateTransitionView) |  |  | no verification |
| 1.22.3 | DED-20.3 | InvalidGuardText | BehaviourEdits (via DED-20 EditStatesFromTheStateTransitionView); PaletteAndProperties (via DED-20 EditStatesFromTheStateTransitionView) |  |  | no verification |
| 1.23 | DED-21 | EditMessagesFromTheSequenceView | BehaviourEdits; AutoLayout |  |  | no verification |
| 1.23.1 | DED-21.1 | AddMessage | BehaviourEdits (via DED-21 EditMessagesFromTheSequenceView); AutoLayout (via DED-21 EditMessagesFromTheSequenceView) |  |  | no verification |
| 1.23.2 | DED-21.2 | TimeOrderIsNotEditableByDragging | BehaviourEdits (via DED-21 EditMessagesFromTheSequenceView); AutoLayout (via DED-21 EditMessagesFromTheSequenceView) |  |  | no verification |
| 1.24 | DED-22 | LayoutOfBehaviourDiagrams | DiagramState |  |  | no verification |
| 1.24.1 | DED-22.1 | MoveAState | DiagramState (via DED-22 LayoutOfBehaviourDiagrams) |  |  | no verification |
| 1.25 | DED-23 | SegmentDragRoutesAroundNodes | EdgeRouting |  |  | no verification |
| 1.25.1 | DED-23.1 | DragPastAState | EdgeRouting (via DED-23 SegmentDragRoutesAroundNodes) |  |  | no verification |
| 1.26 | DED-24 | BendDragFlipsTheCorner | EdgeRouting |  |  | no verification |
| 1.26.1 | DED-24.1 | CornerBesideTheEndNode | EdgeRouting (via DED-24 BendDragFlipsTheCorner) |  |  | no verification |
| 1.27 | DED-25 | NoFlickerOnRelease | Gestures; Renderer |  |  | no verification |
| 1.27.1 | DED-25.1 | ReleaseALineDrag | Gestures (via DED-25 NoFlickerOnRelease); Renderer (via DED-25 NoFlickerOnRelease) |  |  | no verification |
| 1.28 | DED-26 | ClickALabelSelectsItsLine | Renderer; EdgeRouting |  |  | no verification |
| 1.28.1 | DED-26.1 | ResizeInOneGo | Renderer (via DED-26 ClickALabelSelectsItsLine); EdgeRouting (via DED-26 ClickALabelSelectsItsLine) |  |  | no verification |
| 1.29 | DED-27 | SelectedLineHighlight | Renderer; PageEntry |  |  | no verification |
| 1.29.1 | DED-27.1 | SelectAStraightLine | Renderer (via DED-27 SelectedLineHighlight); PageEntry (via DED-27 SelectedLineHighlight) |  |  | no verification |
| 1.30 | DED-28 | LabelsDoNotOverlapAfterAutoLayout | AutoLayout; EdgeRouting |  |  | no verification |
| 1.30.1 | DED-28.1 | ManySelfTransitions | AutoLayout (via DED-28 LabelsDoNotOverlapAfterAutoLayout); EdgeRouting (via DED-28 LabelsDoNotOverlapAfterAutoLayout) |  |  | no verification |
| 1.31 | DED-29 | TransitionsBetweenNestedStates | BehaviourEdits |  |  | no verification |
| 1.31.1 | DED-29.1 | NestedEnd | BehaviourEdits (via DED-29 TransitionsBetweenNestedStates) |  |  | no verification |
| 1.31.2 | DED-29.2 | UnnamedControlNode | BehaviourEdits (via DED-29 TransitionsBetweenNestedStates) |  |  | no verification |
| 1.31.3 | DED-29.3 | UnreachableEnd | BehaviourEdits (via DED-29 TransitionsBetweenNestedStates) |  |  | no verification |
| 1.32 | DED-30 | DirectedFeatures | ElementModel; DiagramViewModel |  |  | no verification |
| 1.32.1 | DED-30.1 | DirectedFeatureCompartment | ElementModel (via DED-30 DirectedFeatures); DiagramViewModel (via DED-30 DirectedFeatures) |  |  | no verification |
| 1.33 | DED-31 | DiagramRootRules | DiagramCommands; DiagramState |  |  | no verification |
| 1.33.1 | DED-31.1 | PackageRoot | DiagramCommands (via DED-31 DiagramRootRules); DiagramState (via DED-31 DiagramRootRules) |  |  | no verification |
| 1.33.2 | DED-31.2 | KindChoice | DiagramCommands (via DED-31 DiagramRootRules); DiagramState (via DED-31 DiagramRootRules) |  |  | no verification |
| 1.34 | DED-32 | FitOnFirstOpen | Renderer |  |  | no verification |
| 1.34.1 | DED-32.1 | NewDiagram | Renderer (via DED-32 FitOnFirstOpen) |  |  | no verification |
| 1.35 | DED-33 | CanvasFocusIndicator | PageEntry; RequirementsPage |  |  | no verification |
| 1.35.1 | DED-33.1 | ClickTheCanvas | PageEntry (via DED-33 CanvasFocusIndicator); RequirementsPage (via DED-33 CanvasFocusIndicator) |  |  | no verification |
| 1.36 | DED-118 | LessDetailWhenZoomedOut | Renderer; DiagramCommands |  |  | no verification |
| 1.36.1 | DED-118.1 | SeeTheWholeOfALargeDiagram | Renderer (via DED-118 LessDetailWhenZoomedOut); DiagramCommands (via DED-118 LessDetailWhenZoomedOut) |  |  | no verification |
| 1.36.2 | DED-118.2 | SaveWhileZoomedOut | Renderer (via DED-118 LessDetailWhenZoomedOut); DiagramCommands (via DED-118 LessDetailWhenZoomedOut) |  |  | no verification |
| 1.37 | DED-119 | FocusOnTheSelectedElement | Renderer; DiagramCommands |  |  | no verification |
| 1.37.1 | DED-119.1 | FollowTheLinesOfOnePart | Renderer (via DED-119 FocusOnTheSelectedElement); DiagramCommands (via DED-119 FocusOnTheSelectedElement) |  |  | no verification |
| 1.37.2 | DED-119.2 | NothingSelected | Renderer (via DED-119 FocusOnTheSelectedElement); DiagramCommands (via DED-119 FocusOnTheSelectedElement) |  |  | no verification |
| 1.38 | DED-34 | WheelZoomSpeed | Renderer |  |  | no verification |
| 1.38.1 | DED-34.1 | ZoomInAndOut | Renderer (via DED-34 WheelZoomSpeed) |  |  | no verification |
| 1.39 | DED-35 | ArrowKeysPan | Renderer; Keyboard |  |  | no verification |
| 1.39.1 | DED-35.1 | PanWithNothingSelected | Renderer (via DED-35 ArrowKeysPan); Keyboard (via DED-35 ArrowKeysPan) |  |  | no verification |
| 1.39.2 | DED-35.2 | NudgeWithSelection | Renderer (via DED-35 ArrowKeysPan); Keyboard (via DED-35 ArrowKeysPan) |  |  | no verification |
| 1.40 | DED-36 | GhostLineForConnectionTools | Gestures |  |  | no verification |
| 1.40.1 | DED-36.1 | ValidTarget | Gestures (via DED-36 GhostLineForConnectionTools) |  |  | no verification |
| 1.40.2 | DED-36.2 | Cancel | Gestures (via DED-36 GhostLineForConnectionTools) |  |  | no verification |
| 1.41 | DED-37 | QuickConnectHandles | Renderer; Gestures; DiagramViewModel |  |  | no verification |
| 1.41.1 | DED-37.1 | HandleToAnotherState | Renderer (via DED-37 QuickConnectHandles); Gestures (via DED-37 QuickConnectHandles); DiagramViewModel (via DED-37 QuickConnectHandles) |  |  | no verification |
| 1.41.2 | DED-37.2 | HandleToEmptyCanvas | Renderer (via DED-37 QuickConnectHandles); Gestures (via DED-37 QuickConnectHandles); DiagramViewModel (via DED-37 QuickConnectHandles) |  |  | no verification |
| 1.42 | DED-38 | LinesToEmptySpace | DiagramViewModel; Renderer |  |  | no verification |
| 1.42.1 | DED-38.1 | MessageToEmptySpace | DiagramViewModel (via DED-38 LinesToEmptySpace); Renderer (via DED-38 LinesToEmptySpace) |  |  | no verification |
| 1.42.2 | DED-38.2 | ActionFlowSuccession | DiagramViewModel (via DED-38 LinesToEmptySpace); Renderer (via DED-38 LinesToEmptySpace) |  |  | no verification |
| 1.42.3 | DED-38.3 | Cancel | DiagramViewModel (via DED-38 LinesToEmptySpace); Renderer (via DED-38 LinesToEmptySpace) |  |  | no verification |
| 1.43 | DED-39 | ReconnectLineEnds | Gestures; RelationEdits |  |  | no verification |
| 1.43.1 | DED-39.1 | RetargetASuccession | Gestures (via DED-39 ReconnectLineEnds); RelationEdits (via DED-39 ReconnectLineEnds) |  |  | no verification |
| 1.43.2 | DED-39.2 | FlowToAFork | Gestures (via DED-39 ReconnectLineEnds); RelationEdits (via DED-39 ReconnectLineEnds) |  |  | no verification |
| 1.44 | DED-40 | PaletteGhostAndInlineNaming | PaletteAndProperties; Keyboard |  |  | no verification |
| 1.44.1 | DED-40.1 | PlaceAState | PaletteAndProperties (via DED-40 PaletteGhostAndInlineNaming); Keyboard (via DED-40 PaletteGhostAndInlineNaming) |  |  | no verification |
| 1.44.2 | DED-40.2 | DuplicateName | PaletteAndProperties (via DED-40 PaletteGhostAndInlineNaming); Keyboard (via DED-40 PaletteGhostAndInlineNaming) |  |  | no verification |
| 1.44.3 | DED-40.3 | Escape | PaletteAndProperties (via DED-40 PaletteGhostAndInlineNaming); Keyboard (via DED-40 PaletteGhostAndInlineNaming) |  |  | no verification |
| 1.45 | DED-41 | InlineRename | Keyboard; RenameMove |  |  | no verification |
| 1.45.1 | DED-41.1 | ClickOutsideSaves | Keyboard (via DED-41 InlineRename); RenameMove (via DED-41 InlineRename) |  |  | no verification |
| 1.46 | DED-42 | ShowDocumentationOnNodes | Renderer; DiagramViewModel |  |  | no verification |
| 1.46.1 | DED-42.1 | LongDoc | Renderer (via DED-42 ShowDocumentationOnNodes); DiagramViewModel (via DED-42 ShowDocumentationOnNodes) |  |  | no verification |
| 1.47 | DED-43 | EditDocumentationInline | Keyboard; PlanCore |  |  | no verification |
| 1.47.1 | DED-43.1 | EditADoc | Keyboard (via DED-43 EditDocumentationInline); PlanCore (via DED-43 EditDocumentationInline) |  |  | no verification |
| 1.47.2 | DED-43.2 | EmptyRemoves | Keyboard (via DED-43 EditDocumentationInline); PlanCore (via DED-43 EditDocumentationInline) |  |  | no verification |
| 1.47.3 | DED-43.3 | HideDescriptions | Keyboard (via DED-43 EditDocumentationInline); PlanCore (via DED-43 EditDocumentationInline) |  |  | no verification |
| 1.48 | DED-44 | NestByDropping | Gestures; RenameMove |  |  | no verification |
| 1.48.1 | DED-44.1 | NestAState | Gestures (via DED-44 NestByDropping); RenameMove (via DED-44 NestByDropping) |  |  | no verification |
| 1.48.2 | DED-44.2 | DeliberateDrop | Gestures (via DED-44 NestByDropping); RenameMove (via DED-44 NestByDropping) |  |  | no verification |
| 1.48.3 | DED-44.3 | MoveOut | Gestures (via DED-44 NestByDropping); RenameMove (via DED-44 NestByDropping) |  |  | no verification |
| 1.48.4 | DED-44.4 | EdgeOfASibling | Gestures (via DED-44 NestByDropping); RenameMove (via DED-44 NestByDropping) |  |  | no verification |
| 1.48.5 | DED-44.5 | RefusedMove | Gestures (via DED-44 NestByDropping); RenameMove (via DED-44 NestByDropping) |  |  | no verification |
| 1.49 | DED-45 | ParameterPins | DiagramViewModel; Renderer |  |  | no verification |
| 1.49.1 | DED-45.1 | PinToPinFlow | DiagramViewModel (via DED-45 ParameterPins); Renderer (via DED-45 ParameterPins) |  |  | no verification |
| 1.49.2 | DED-45.2 | SlideAPin | DiagramViewModel (via DED-45 ParameterPins); Renderer (via DED-45 ParameterPins) |  |  | no verification |
| 1.50 | DED-46 | ShowAndHidePartsAndPorts | DiagramState; Keyboard |  |  | no verification |
| 1.50.1 | DED-46.1 | ShowPorts | DiagramState (via DED-46 ShowAndHidePartsAndPorts); Keyboard (via DED-46 ShowAndHidePartsAndPorts) |  |  | no verification |
| 1.50.2 | DED-46.2 | HideAPart | DiagramState (via DED-46 ShowAndHidePartsAndPorts); Keyboard (via DED-46 ShowAndHidePartsAndPorts) |  |  | no verification |
| 1.51 | DED-47 | DisplayRelatedElements | DiagramState; Renderer |  |  | no verification |
| 1.51.1 | DED-47.1 | PickAKind | DiagramState (via DED-47 DisplayRelatedElements); Renderer (via DED-47 DisplayRelatedElements) |  |  | no verification |
| 1.51.2 | DED-47.2 | NothingToAdd | DiagramState (via DED-47 DisplayRelatedElements); Renderer (via DED-47 DisplayRelatedElements) |  |  | no verification |
| 1.52 | DED-48 | CopyAndPasteNodes | DiagramLayoutCommands |  |  | no verification |
| 1.52.1 | DED-48.1 | CopyToAnotherDiagram | DiagramLayoutCommands (via DED-48 CopyAndPasteNodes) |  |  | no verification |
| 1.52.2 | DED-48.2 | AlreadyDrawn | DiagramLayoutCommands (via DED-48 CopyAndPasteNodes) |  |  | no verification |
| 1.53 | DED-49 | AlignAndDistribute | Gestures |  |  | no verification |
| 1.53.1 | DED-49.1 | AlignLeft | Gestures (via DED-49 AlignAndDistribute) |  |  | no verification |
| 1.53.2 | DED-49.2 | DistributeNeedsThree | Gestures (via DED-49 AlignAndDistribute) |  |  | no verification |
| 1.54 | DED-50 | CompartmentVisibility | DiagramState; DiagramEditorPanel |  |  | no verification |
| 1.54.1 | DED-50.1 | HideAttributes | DiagramState (via DED-50 CompartmentVisibility); DiagramEditorPanel (via DED-50 CompartmentVisibility) |  |  | no verification |
| 1.55 | DED-51 | Legend | Renderer; DiagramCommands |  |  | no verification |
| 1.55.1 | DED-51.1 | ShowLegend | Renderer (via DED-51 Legend); DiagramCommands (via DED-51 Legend) |  |  | no verification |
| 1.56 | DED-52 | Aspects | DiagramState; DiagramCommands |  |  | no verification |
| 1.56.1 | DED-52.1 | Apply | DiagramState (via DED-52 Aspects); DiagramCommands (via DED-52 Aspects) |  |  | no verification |
| 1.56.2 | DED-52.2 | Clear | DiagramState (via DED-52 Aspects); DiagramCommands (via DED-52 Aspects) |  |  | no verification |
| 1.57 | DED-53 | SpecializationAndDependencyTools | PaletteAndProperties; RelationEdits |  |  | no verification |
| 1.57.1 | DED-53.1 | Specialize | PaletteAndProperties (via DED-53 SpecializationAndDependencyTools); RelationEdits (via DED-53 SpecializationAndDependencyTools) |  |  | no verification |
| 1.57.2 | DED-53.2 | Cycle | PaletteAndProperties (via DED-53 SpecializationAndDependencyTools); RelationEdits (via DED-53 SpecializationAndDependencyTools) |  |  | no verification |
| 1.58 | DED-54 | DiagramNavigationHistory | DiagramNavigation |  |  | no verification |
| 1.58.1 | DED-54.1 | BackAndForward | DiagramNavigation (via DED-54 DiagramNavigationHistory) |  |  | no verification |
| 1.59 | DED-55 | HighlightOverlayAndDismissal | WebviewSupport; EditorUiDriver |  |  | no verification |
| 1.59.1 | DED-55.1 | EscClears | WebviewSupport (via DED-55 HighlightOverlayAndDismissal); EditorUiDriver (via DED-55 HighlightOverlayAndDismissal) |  |  | no verification |
| 1.59.2 | DED-55.2 | CloseButton | WebviewSupport (via DED-55 HighlightOverlayAndDismissal); EditorUiDriver (via DED-55 HighlightOverlayAndDismissal) |  |  | no verification |
| 1.59.3 | DED-55.3 | TargetDisappears | WebviewSupport (via DED-55 HighlightOverlayAndDismissal); EditorUiDriver (via DED-55 HighlightOverlayAndDismissal) |  |  | no verification |
| 1.60 | DED-56 | Walkthroughs | Activation |  |  | no verification |
| 1.60.1 | DED-56.1 | StepCompletes | Activation (via DED-56 Walkthroughs) |  |  | no verification |
| 1.61 | DED-57 | DecisionsSitBetweenTheirNeighbours | AutoLayout |  |  | no verification |
| 1.61.1 | DED-57.1 | ReviewAction | AutoLayout (via DED-57 DecisionsSitBetweenTheirNeighbours) |  |  | no verification |
| 1.62 | DED-58 | LayoutDirection | AutoLayout; DiagramState |  |  | no verification |
| 1.62.1 | DED-58.1 | PartsTreeDownward | AutoLayout (via DED-58 LayoutDirection); DiagramState (via DED-58 LayoutDirection) |  |  | no verification |
| 1.63 | DED-59 | ActorDefinitionAssociation | DiagramViewModel; DiagramTools |  |  | no verification |
| 1.63.1 | DED-59.1 | OneOperator | DiagramViewModel (via DED-59 ActorDefinitionAssociation); DiagramTools (via DED-59 ActorDefinitionAssociation) |  |  | no verification |
| 1.64 | DED-60 | RequirementContainmentEdges | DiagramViewModel; DiagramState |  |  | no verification |
| 1.64.1 | DED-60.1 | TopRequirement | DiagramViewModel (via DED-60 RequirementContainmentEdges); DiagramState (via DED-60 RequirementContainmentEdges) |  |  | no verification |
| 1.65 | DED-61 | InterfaceEdges | AutoLayout; EdgeRouting; DiagramViewModel; Renderer |  |  | no verification |
| 1.65.1 | DED-61.1 | TwoInterfaces | AutoLayout (via DED-61 InterfaceEdges); EdgeRouting (via DED-61 InterfaceEdges); DiagramViewModel (via DED-61 InterfaceEdges); Renderer (via DED-61 InterfaceEdges) |  |  | no verification |
| 1.66 | DED-62 | AlternativesInTheSequenceView | DiagramViewModel; AutoLayout |  |  | no verification |
| 1.66.1 | DED-62.1 | OkOrError | DiagramViewModel (via DED-62 AlternativesInTheSequenceView); AutoLayout (via DED-62 AlternativesInTheSequenceView) |  |  | no verification |
| 1.66.2 | DED-62.2 | ARequestAfterAReply | DiagramViewModel (via DED-62 AlternativesInTheSequenceView); AutoLayout (via DED-62 AlternativesInTheSequenceView) |  |  | no verification |
| 1.66.3 | DED-62.3 | NestedCalls | DiagramViewModel (via DED-62 AlternativesInTheSequenceView); AutoLayout (via DED-62 AlternativesInTheSequenceView) |  |  | no verification |
| 1.67 | DED-63 | CreateRelationshipFromASelection | DiagramCommands; RelationEdits |  |  | no verification |
| 1.67.1 | DED-63.1 | TwoSelectedElements | DiagramCommands (via DED-63 CreateRelationshipFromASelection); RelationEdits (via DED-63 CreateRelationshipFromASelection) |  |  | no verification |
| 1.67.2 | DED-63.2 | InvalidPair | DiagramCommands (via DED-63 CreateRelationshipFromASelection); RelationEdits (via DED-63 CreateRelationshipFromASelection) |  |  | no verification |
| 1.67.3 | DED-63.3 | Undo | DiagramCommands (via DED-63 CreateRelationshipFromASelection); RelationEdits (via DED-63 CreateRelationshipFromASelection) |  |  | no verification |
| 1.68 | DED-64 | PropertiesPanelForAnyElement | SidebarViews; PropertiesState |  |  | no verification |
| 1.68.1 | DED-64.1 | ShowAnElement | SidebarViews (via DED-64 PropertiesPanelForAnyElement); PropertiesState (via DED-64 PropertiesPanelForAnyElement) |  |  | no verification |
| 1.68.2 | DED-64.2 | EditAField | SidebarViews (via DED-64 PropertiesPanelForAnyElement); PropertiesState (via DED-64 PropertiesPanelForAnyElement) |  |  | no verification |
| 1.68.3 | DED-64.3 | InheritedFeatureOnAUsage | SidebarViews (via DED-64 PropertiesPanelForAnyElement); PropertiesState (via DED-64 PropertiesPanelForAnyElement) |  |  | no verification |
| 1.68.4 | DED-64.4 | TextChanges | SidebarViews (via DED-64 PropertiesPanelForAnyElement); PropertiesState (via DED-64 PropertiesPanelForAnyElement) |  |  | no verification |
| 1.69 | DED-65 | CanvasTools | PaletteAndProperties; Gestures |  |  | no verification |
| 1.69.1 | DED-65.1 | PaletteSearch | PaletteAndProperties (via DED-65 CanvasTools); Gestures (via DED-65 CanvasTools) |  |  | no verification |
| 1.69.2 | DED-65.2 | DropFeedback | PaletteAndProperties (via DED-65 CanvasTools); Gestures (via DED-65 CanvasTools) |  |  | no verification |
| 1.70 | DED-66 | VisibilityControls | DiagramState; DiagramLayoutCommands |  |  | no verification |
| 1.70.1 | DED-66.1 | PinnedNodeAndAutoLayout | DiagramState (via DED-66 VisibilityControls); DiagramLayoutCommands (via DED-66 VisibilityControls) |  |  | no verification |
| 1.70.2 | DED-66.2 | RecursiveExpose | DiagramState (via DED-66 VisibilityControls); DiagramLayoutCommands (via DED-66 VisibilityControls) |  |  | no verification |
| 1.70.3 | DED-66.3 | AgentViewOrLayoutChange | DiagramState (via DED-66 VisibilityControls); DiagramLayoutCommands (via DED-66 VisibilityControls) |  |  | no verification |
| 1.70.4 | DED-66.4 | SelectSameOwner | DiagramState (via DED-66 VisibilityControls); DiagramLayoutCommands (via DED-66 VisibilityControls) |  |  | no verification |
| 1.71 | DED-67 | FindInDiagram | Keyboard |  |  | no verification |
| 1.71.1 | DED-67.1 | FindANode | Keyboard (via DED-67 FindInDiagram) |  |  | no verification |
| 1.72 | DED-68 | DisplayPathsAndSelectionModes | DiagramLayoutCommands; DiagramState |  |  | no verification |
| 1.72.1 | DED-68.1 | ShowPaths | DiagramLayoutCommands (via DED-68 DisplayPathsAndSelectionModes); DiagramState (via DED-68 DisplayPathsAndSelectionModes) |  |  | no verification |
| 1.73 | DED-69 | FrameBannerAndStyle | DiagramState; DiagramLayoutCommands |  |  | no verification |
| 1.73.1 | DED-69.1 | StyleRestored | DiagramState (via DED-69 FrameBannerAndStyle); DiagramLayoutCommands (via DED-69 FrameBannerAndStyle) |  |  | no verification |
| 1.74 | DED-70 | DuplicateNodes | DiagramEditorPanel; RenameMove |  |  | no verification |
| 1.74.1 | DED-70.1 | DuplicateWithCtrlD | DiagramEditorPanel (via DED-70 DuplicateNodes); RenameMove (via DED-70 DuplicateNodes) |  |  | no verification |
| 1.75 | DED-71 | ActionFlowStartAndDoneNodes | PaletteAndProperties; BehaviourEdits |  |  | no verification |
| 1.75.1 | DED-71.1 | CreateDoneNode | PaletteAndProperties (via DED-71 ActionFlowStartAndDoneNodes); BehaviourEdits (via DED-71 ActionFlowStartAndDoneNodes) |  |  | no verification |
| 1.76 | DED-72 | StateAuthoring | BehaviourEdits; PaletteAndProperties |  |  | no verification |
| 1.76.1 | DED-72.1 | AddEntryAction | BehaviourEdits (via DED-72 StateAuthoring); PaletteAndProperties (via DED-72 StateAuthoring) |  |  | no verification |
| 1.77 | DED-73 | ConnectorKinds | RelationEdits; PaletteAndProperties |  |  | no verification |
| 1.77.1 | DED-73.1 | BindingConnector | RelationEdits (via DED-73 ConnectorKinds); PaletteAndProperties (via DED-73 ConnectorKinds) |  |  | no verification |
| 1.78 | DED-74 | TimeslicesAndSnapshots | BehaviourEdits; PaletteAndProperties |  |  | no verification |
| 1.78.1 | DED-74.1 | AddSnapshot | BehaviourEdits (via DED-74 TimeslicesAndSnapshots); PaletteAndProperties (via DED-74 TimeslicesAndSnapshots) |  |  | no verification |
| 1.79 | DED-75 | UseCasePaletteItems | BehaviourEdits; PaletteAndProperties |  |  | no verification |
| 1.79.1 | DED-75.1 | AddActor | BehaviourEdits (via DED-75 UseCasePaletteItems); PaletteAndProperties (via DED-75 UseCasePaletteItems) |  |  | no verification |
| 1.80 | DED-76 | LassoSelect | Gestures |  |  | no verification |
| 1.80.1 | DED-76.1 | IntersectingNode | Gestures (via DED-76 LassoSelect) |  |  | no verification |
| 1.80.2 | DED-76.2 | Cancel | Gestures (via DED-76 LassoSelect) |  |  | no verification |
| 1.81 | DED-77 | RealPointerGestures | Renderer |  |  | no verification |
| 1.81.1 | DED-77.1 | DoubleClickRenames | Renderer (via DED-77 RealPointerGestures) |  |  | no verification |
| 1.81.2 | DED-77.2 | SelectionReRender | Renderer (via DED-77 RealPointerGestures) |  |  | no verification |
| 1.82 | DED-78 | MultiSelectWithModifiers | Gestures |  |  | no verification |
| 1.82.1 | DED-78.1 | CtrlClickOnAFreshDiagram | Gestures (via DED-78 MultiSelectWithModifiers) |  |  | no verification |
| 1.82.2 | DED-78.2 | ShiftClickOnATransition | Gestures (via DED-78 MultiSelectWithModifiers) |  |  | no verification |
| 1.83 | DED-79 | QuickConnectHandlesStayReachable | Renderer |  |  | no verification |
| 1.83.1 | DED-79.1 | SelectThenDrag | Renderer (via DED-79 QuickConnectHandlesStayReachable) |  |  | no verification |
| 1.83.2 | DED-79.2 | HoverShowsNothing | Renderer (via DED-79 QuickConnectHandlesStayReachable) |  |  | no verification |
| 1.84 | DED-80 | OutsideClickConfirmsARoute | Renderer; EdgeRouting |  |  | no verification |
| 1.84.1 | DED-80.1 | ClickOutsideThePartDef | Renderer (via DED-80 OutsideClickConfirmsARoute); EdgeRouting (via DED-80 OutsideClickConfirmsARoute) |  |  | no verification |
| 1.85 | DED-81 | ContextMenuStaysVisible | Keyboard |  |  | no verification |
| 1.85.1 | DED-81.1 | NearTheBottomEdge | Keyboard (via DED-81 ContextMenuStaysVisible) |  |  | no verification |
| 1.86 | DED-82 | CtrlDragPinsANode | Gestures; DiagramState |  |  | no verification |
| 1.86.1 | DED-82.1 | PinByDrag | Gestures (via DED-82 CtrlDragPinsANode); DiagramState (via DED-82 CtrlDragPinsANode) |  |  | no verification |
| 1.87 | DED-83 | ConnectionSnapPoints | EdgeRouting |  |  | no verification |
| 1.87.1 | DED-83.1 | LineMeetsTheOutline | EdgeRouting (via DED-83 ConnectionSnapPoints) |  |  | no verification |
| 1.88 | DED-84 | SnapPointChoiceAndDragging | EdgeRouting |  |  | no verification |
| 1.88.1 | DED-84.1 | LineEndDrag | EdgeRouting (via DED-84 SnapPointChoiceAndDragging) |  |  | no verification |
| 1.88.2 | DED-84.2 | UseCaseEllipsesSideBySide | EdgeRouting (via DED-84 SnapPointChoiceAndDragging) |  |  | no verification |
| 1.88.3 | DED-84.3 | DecideNodeBranches | EdgeRouting (via DED-84 SnapPointChoiceAndDragging) |  |  | no verification |
| 1.88.4 | DED-84.4 | DragADecideNode | EdgeRouting (via DED-84 SnapPointChoiceAndDragging) |  |  | no verification |
| 1.89 | DED-85 | ResetPositionOfATransition | Renderer; DiagramState |  |  | no verification |
| 1.89.1 | DED-85.1 | Reset | Renderer (via DED-85 ResetPositionOfATransition); DiagramState (via DED-85 ResetPositionOfATransition) |  |  | no verification |
| 1.90 | DED-86 | LineHops | EdgeRouting; Renderer |  |  | no verification |
| 1.90.1 | DED-86.1 | PerpendicularCrossing | EdgeRouting (via DED-86 LineHops); Renderer (via DED-86 LineHops) |  |  | no verification |
| 1.90.2 | DED-86.2 | HopsOff | EdgeRouting (via DED-86 LineHops); Renderer (via DED-86 LineHops) |  |  | no verification |
| 1.91 | DED-87 | LayoutOrdersTargetsByCompartmentRows | AutoLayout |  |  | no verification |
| 1.91.1 | DED-87.1 | ShuffledDeclarationOrder | AutoLayout (via DED-87 LayoutOrdersTargetsByCompartmentRows) |  |  | no verification |
| 1.92 | DED-88 | DiagramOpenTime | DiagramEditorPanel |  |  | no verification |
| 1.92.1 | DED-88.1 | N20NodeDiagramWithNoStoredPositions | DiagramEditorPanel (via DED-88 DiagramOpenTime) |  |  | no verification |
| 1.92.2 | DED-88.2 | N100NodeDiagram | DiagramEditorPanel (via DED-88 DiagramOpenTime) |  |  | no verification |
| 1.92.3 | DED-88.3 | DebugLogBreakdown | DiagramEditorPanel (via DED-88 DiagramOpenTime) |  |  | no verification |
| 1.93 | DED-89 | OpenInside | DiagramState; DiagramEditorPanel |  |  | no verification |
| 1.93.1 | DED-89.1 | OwnDiagram | DiagramState (via DED-89 OpenInside); DiagramEditorPanel (via DED-89 OpenInside) |  |  | no verification |
| 1.93.2 | DED-89.2 | DefinitionSDiagramForAUsage | DiagramState (via DED-89 OpenInside); DiagramEditorPanel (via DED-89 OpenInside) |  |  | no verification |
| 1.93.3 | DED-89.3 | OwnDiagramBeforeTheDefinitionS | DiagramState (via DED-89 OpenInside); DiagramEditorPanel (via DED-89 OpenInside) |  |  | no verification |
| 1.94 | DED-90 | ChooseBetweenSeveralDiagrams | DiagramState; DiagramEditorPanel |  |  | no verification |
| 1.94.1 | DED-90.1 | ChooseOne | DiagramState (via DED-90 ChooseBetweenSeveralDiagrams); DiagramEditorPanel (via DED-90 ChooseBetweenSeveralDiagrams) |  |  | no verification |
| 1.94.2 | DED-90.2 | Cancel | DiagramState (via DED-90 ChooseBetweenSeveralDiagrams); DiagramEditorPanel (via DED-90 ChooseBetweenSeveralDiagrams) |  |  | no verification |
| 1.95 | DED-91 | NewUnsavedDiagramWhenNoneExists | DiagramState |  |  | no verification |
| 1.95.1 | DED-91.1 | PartWithoutADiagram | DiagramState (via DED-91 NewUnsavedDiagramWhenNoneExists) |  |  | no verification |
| 1.95.2 | DED-91.2 | ActionWithoutADiagram | DiagramState (via DED-91 NewUnsavedDiagramWhenNoneExists) |  |  | no verification |
| 1.95.3 | DED-91.3 | OpenedAgainBeforeSaving | DiagramState (via DED-91 NewUnsavedDiagramWhenNoneExists) |  |  | no verification |
| 1.96 | DED-92 | RootOfANewDiagram | DiagramState |  |  | no verification |
| 1.96.1 | DED-92.1 | UsageWithoutADiagram | DiagramState (via DED-92 RootOfANewDiagram) |  |  | no verification |
| 1.96.2 | DED-92.2 | SavedDiagramBelongsToTheUsage | DiagramState (via DED-92 RootOfANewDiagram) |  |  | no verification |
| 1.97 | DED-93 | InheritedMembersInANewDiagram | DiagramState |  |  | no verification |
| 1.97.1 | DED-93.1 | UsageWithoutMembersOfItsOwn | DiagramState (via DED-93 InheritedMembersInANewDiagram) |  |  | no verification |
| 1.97.2 | DED-93.2 | ActionUsage | DiagramState (via DED-93 InheritedMembersInANewDiagram) |  |  | no verification |
| 1.97.3 | DED-93.3 | InheritedMemberCannotBeChangedHere | DiagramState (via DED-93 InheritedMembersInANewDiagram) |  |  | no verification |
| 1.97.4 | DED-93.4 | NewMemberGoesToTheUsage | DiagramState (via DED-93 InheritedMembersInANewDiagram) |  |  | no verification |
| 1.98 | DED-94 | UnsavedNotice | PaletteAndProperties |  |  | no verification |
| 1.98.1 | DED-94.1 | SaveFromTheNotice | PaletteAndProperties (via DED-94 UnsavedNotice) |  |  | no verification |
| 1.99 | DED-95 | LookingInsideNeverWritesAFile | DiagramState |  |  | no verification |
| 1.99.1 | DED-95.1 | CloseWithoutSaving | DiagramState (via DED-95 LookingInsideNeverWritesAFile) |  |  | no verification |
| 1.99.2 | DED-95.2 | ExistingDiagramsStayClean | DiagramState (via DED-95 LookingInsideNeverWritesAFile) |  |  | no verification |
| 1.100 | DED-96 | NothingInside | DiagramState |  |  | no verification |
| 1.100.1 | DED-96.1 | EmptyPart | DiagramState (via DED-96 NothingInside) |  |  | no verification |
| 1.100.2 | DED-96.2 | UnresolvedNode | DiagramState (via DED-96 NothingInside) |  |  | no verification |
| 1.100.3 | DED-96.3 | ParameterPin | DiagramState (via DED-96 NothingInside) |  |  | no verification |
| 1.101 | DED-97 | WaysToOpenInside | Keyboard; PaletteAndProperties; Renderer |  |  | no verification |
| 1.101.1 | DED-97.1 | SameResult | Keyboard (via DED-97 WaysToOpenInside); PaletteAndProperties (via DED-97 WaysToOpenInside); Renderer (via DED-97 WaysToOpenInside) |  |  | no verification |
| 1.101.2 | DED-97.2 | ButtonWithoutANode | Keyboard (via DED-97 WaysToOpenInside); PaletteAndProperties (via DED-97 WaysToOpenInside); Renderer (via DED-97 WaysToOpenInside) |  |  | no verification |
| 1.101.3 | DED-97.4 | NothingToOpen | Keyboard (via DED-97 WaysToOpenInside); PaletteAndProperties (via DED-97 WaysToOpenInside); Renderer (via DED-97 WaysToOpenInside) |  |  | no verification |
| 1.101.4 | DED-97.3 | DoubleClick | Keyboard (via DED-97 WaysToOpenInside); PaletteAndProperties (via DED-97 WaysToOpenInside); Renderer (via DED-97 WaysToOpenInside) |  |  | no verification |
| 1.102 | DED-98 | ShownInFromTheDiagram | Keyboard; DiagramState |  |  | no verification |
| 1.102.1 | DED-98.1 | ShownIn | Keyboard (via DED-98 ShownInFromTheDiagram); DiagramState (via DED-98 ShownInFromTheDiagram) |  |  | no verification |
| 1.103 | DED-99 | GoUp | DiagramState; DiagramNavigation |  |  | no verification |
| 1.103.1 | DED-99.1 | EnterThenShiftEnter | DiagramState (via DED-99 GoUp); DiagramNavigation (via DED-99 GoUp) |  |  | no verification |
| 1.103.2 | DED-99.2 | TwoLevels | DiagramState (via DED-99 GoUp); DiagramNavigation (via DED-99 GoUp) |  |  | no verification |
| 1.103.3 | DED-99.3 | DiagramOpenedFromTheFileList | DiagramState (via DED-99 GoUp); DiagramNavigation (via DED-99 GoUp) |  |  | no verification |
| 1.103.4 | DED-99.4 | ElementNoLongerShown | DiagramState (via DED-99 GoUp); DiagramNavigation (via DED-99 GoUp) |  |  | no verification |
| 1.104 | DED-100 | WaysToGoUp | Renderer; PaletteAndProperties |  |  | no verification |
| 1.104.1 | DED-100.1 | NothingSelected | Renderer (via DED-100 WaysToGoUp); PaletteAndProperties (via DED-100 WaysToGoUp) |  |  | no verification |
| 1.104.2 | DED-100.2 | TopLevel | Renderer (via DED-100 WaysToGoUp); PaletteAndProperties (via DED-100 WaysToGoUp) |  |  | no verification |
| 1.105 | DED-101 | FocusAfterMovingBetweenLevels | Renderer |  |  | no verification |
| 1.105.1 | DED-101.1 | KeysKeepWorking | Renderer (via DED-101 FocusAfterMovingBetweenLevels) |  |  | no verification |
| 1.106 | DED-102 | WhenEnterAndShiftEnterDoNotMoveBetweenLevels | Renderer |  |  | no verification |
| 1.106.1 | DED-102.1 | FindBox | Renderer (via DED-102 WhenEnterAndShiftEnterDoNotMoveBetweenLevels) |  |  | no verification |
| 1.106.2 | DED-102.2 | PaletteTool | Renderer (via DED-102 WhenEnterAndShiftEnterDoNotMoveBetweenLevels) |  |  | no verification |
| 1.106.3 | DED-102.3 | KeyHeldDown | Renderer (via DED-102 WhenEnterAndShiftEnterDoNotMoveBetweenLevels) |  |  | no verification |
| 1.107 | DED-103 | DiagramMarker | Renderer |  |  | no verification |
| 1.107.1 | DED-103.1 | DefinitionHasADiagram | Renderer (via DED-103 DiagramMarker) |  |  | no verification |
| 1.107.2 | DED-103.2 | MarkerFollowsFiles | Renderer (via DED-103 DiagramMarker) |  |  | no verification |
| 1.108 | DED-104 | MarkerIsRecognisableWithoutSightOrColour | Renderer |  |  | no verification |
| 1.108.1 | DED-104.1 | Names | Renderer (via DED-104 MarkerIsRecognisableWithoutSightOrColour) |  |  | no verification |
| 1.109 | DED-105 | MarkersDoNotSlowDownOpening | DiagramEditorPanel; DiagramViewModel |  |  | no verification |
| 1.109.1 | DED-105.1 | ManyDiagramFiles | DiagramEditorPanel (via DED-105 MarkersDoNotSlowDownOpening); DiagramViewModel (via DED-105 MarkersDoNotSlowDownOpening) |  |  | no verification |
| 1.110 | DED-106 | NavigationAidsAreNotPartOfTheDiagram | Renderer |  |  | no verification |
| 1.110.1 | DED-106.1 | Export | Renderer (via DED-106 NavigationAidsAreNotPartOfTheDiagram) |  |  | no verification |
| 1.110.2 | DED-106.2 | ScreenshotOfTheEditor | Renderer (via DED-106 NavigationAidsAreNotPartOfTheDiagram) |  |  | no verification |
| 1.111 | DED-107 | Breadcrumb | PaletteAndProperties |  |  | no verification |
| 1.111.1 | DED-107.1 | PathOfADiagramOpenedDirectly | PaletteAndProperties (via DED-107 Breadcrumb) |  |  | no verification |
| 1.111.2 | DED-107.3 | ElementWithTwoDiagrams | PaletteAndProperties (via DED-107 Breadcrumb) |  |  | no verification |
| 1.111.3 | DED-107.4 | OpenInsideFromOneOfTwoDiagrams | PaletteAndProperties (via DED-107 Breadcrumb) |  |  | no verification |
| 1.111.4 | DED-107.2 | GoUpByThePath | PaletteAndProperties (via DED-107 Breadcrumb) |  |  | no verification |
| 1.112 | DED-108 | ThePathShowsWhereTheUserCameFrom | DiagramNavigation |  |  | no verification |
| 1.112.1 | DED-108.1 | UsageRemembered | DiagramNavigation (via DED-108 ThePathShowsWhereTheUserCameFrom) |  |  | no verification |
| 1.112.2 | DED-108.2 | ForgottenAfterClosing | DiagramNavigation (via DED-108 ThePathShowsWhereTheUserCameFrom) |  |  | no verification |
| 1.113 | DED-109 | ConnectedToAndFlowsInProperties | PaletteAndProperties; DiagramState |  |  | no verification |
| 1.113.1 | DED-109.1 | OutsideEnd | PaletteAndProperties (via DED-109 ConnectedToAndFlowsInProperties); DiagramState (via DED-109 ConnectedToAndFlowsInProperties) |  |  | no verification |
| 1.113.2 | DED-109.2 | NothingDrawnOutside | PaletteAndProperties (via DED-109 ConnectedToAndFlowsInProperties); DiagramState (via DED-109 ConnectedToAndFlowsInProperties) |  |  | no verification |
| 1.114 | DED-110 | OutsideConnectionsOfTheWholeDiagram | DiagramState |  |  | no verification |
| 1.114.1 | DED-110.1 | UsageContext | DiagramState (via DED-110 OutsideConnectionsOfTheWholeDiagram) |  |  | no verification |
| 1.115 | DED-111 | FollowAConnection | DiagramState; DiagramEditorPanel |  |  | no verification |
| 1.115.1 | DED-111.1 | OtherEndOnTheParentDiagram | DiagramState (via DED-111 FollowAConnection); DiagramEditorPanel (via DED-111 FollowAConnection) |  |  | no verification |
| 1.115.2 | DED-111.2 | ShownNowhere | DiagramState (via DED-111 FollowAConnection); DiagramEditorPanel (via DED-111 FollowAConnection) |  |  | no verification |
| 1.116 | DED-112 | WhatIsInsideInProperties | DiagramState; PaletteAndProperties |  |  | no verification |
| 1.116.1 | DED-112.1 | DefinitionSDiagram | DiagramState (via DED-112 WhatIsInsideInProperties); PaletteAndProperties (via DED-112 WhatIsInsideInProperties) |  |  | no verification |
| 1.117 | DED-113 | DrillDownForAgents | AgentTools; EditorUiDriver |  |  | no verification |
| 1.117.1 | DED-113.1 | AgentDrillDown | AgentTools (via DED-113 DrillDownForAgents); EditorUiDriver (via DED-113 DrillDownForAgents) |  |  | no verification |
| 1.117.2 | DED-113.2 | SeveralDiagrams | AgentTools (via DED-113 DrillDownForAgents); EditorUiDriver (via DED-113 DrillDownForAgents) |  |  | no verification |
| 1.118 | DED-114 | DrillDownStateForAgents | EditorUiDriver; AgentTools |  |  | no verification |
| 1.118.1 | DED-114.1 | StateRead | EditorUiDriver (via DED-114 DrillDownStateForAgents); AgentTools (via DED-114 DrillDownStateForAgents) |  |  | no verification |
| 1.119 | DED-115 | DrillDownInTheMarkdownPreview | PreviewScript |  |  | no verification |
| 1.119.1 | DED-115.1 | Preview | PreviewScript (via DED-115 DrillDownInTheMarkdownPreview) |  |  | no verification |
| 1.120 | DED-122 | LabelsOfLinesKeepOffBoxesAndTheirText | Renderer; EdgeRouting |  |  | no verification |
| 1.120.1 | DED-122.1 | ALabelBetweenTwoLanes | Renderer (via DED-122 LabelsOfLinesKeepOffBoxesAndTheirText); EdgeRouting (via DED-122 LabelsOfLinesKeepOffBoxesAndTheirText) |  |  | no verification |
| 1.120.2 | DED-122.2 | ASuccessionFlow | Renderer (via DED-122 LabelsOfLinesKeepOffBoxesAndTheirText); EdgeRouting (via DED-122 LabelsOfLinesKeepOffBoxesAndTheirText) |  |  | no verification |
| 1.121 | DED-123 | AParameterIsDrawnOnce | DiagramViewModel |  |  | no verification |
| 1.121.1 | DED-123.1 | TwoInputsTwoOutputsAndADescription | DiagramViewModel (via DED-123 AParameterIsDrawnOnce) |  |  | no verification |
| 1.122 | DED-124 | ADiagramShowsTheLastNameOfAType | DiagramViewModel; Keyboard |  |  | no verification |
| 1.122.1 | DED-124.1 | AQualifiedType | DiagramViewModel (via DED-124 ADiagramShowsTheLastNameOfAType); Keyboard (via DED-124 ADiagramShowsTheLastNameOfAType) |  |  | no verification |
| 1.123 | DED-125 | ADescriptionUsesTheWidthOfItsBox | EdgeRouting |  |  | no verification |
| 1.123.1 | DED-125.1 | AWideFrame | EdgeRouting (via DED-125 ADescriptionUsesTheWidthOfItsBox) |  |  | no verification |
| 1.124 | DED-126 | ATransitionThatIsDrawnIsNotListed | DiagramViewModel |  |  | no verification |
| 1.124.1 | DED-126.1 | AllTransitionsDrawn | DiagramViewModel (via DED-126 ATransitionThatIsDrawnIsNotListed) |  |  | no verification |
| 1.124.2 | DED-126.2 | OneTransitionNotDrawn | DiagramViewModel (via DED-126 ATransitionThatIsDrawnIsNotListed) |  |  | no verification |
| 1.125 | DED-127 | TheOutlineOfAGroupIsSeenInsideABox | Renderer |  |  | no verification |
| 1.125.1 | DED-127.1 | GroupInsideAPartDefinition | Renderer (via DED-127 TheOutlineOfAGroupIsSeenInsideABox) |  |  | no verification |
| 1.126 | DED-129 | TheFrameBorderAndTheOutlineOfAGroupTakeThePointer | Renderer; PaletteAndProperties |  |  | no verification |
| 1.126.1 | DED-129.1 | SelectTheFrameByItsBorder | Renderer (via DED-129 TheFrameBorderAndTheOutlineOfAGroupTakeThePointer); PaletteAndProperties (via DED-129 TheFrameBorderAndTheOutlineOfAGroupTakeThePointer) |  |  | no verification |
| 1.126.2 | DED-129.2 | SelectAGroupByItsOutline | Renderer (via DED-129 TheFrameBorderAndTheOutlineOfAGroupTakeThePointer); PaletteAndProperties (via DED-129 TheFrameBorderAndTheOutlineOfAGroupTakeThePointer) |  |  | no verification |
| 1.126.3 | DED-129.3 | DragTheOutline | Renderer (via DED-129 TheFrameBorderAndTheOutlineOfAGroupTakeThePointer); PaletteAndProperties (via DED-129 TheFrameBorderAndTheOutlineOfAGroupTakeThePointer) |  |  | no verification |
| 1.126.4 | DED-129.4 | NestedOutlines | Renderer (via DED-129 TheFrameBorderAndTheOutlineOfAGroupTakeThePointer); PaletteAndProperties (via DED-129 TheFrameBorderAndTheOutlineOfAGroupTakeThePointer) |  |  | no verification |
| 1.126.5 | DED-129.5 | ALineWins | Renderer (via DED-129 TheFrameBorderAndTheOutlineOfAGroupTakeThePointer); PaletteAndProperties (via DED-129 TheFrameBorderAndTheOutlineOfAGroupTakeThePointer) |  |  | no verification |
| 1.127 | DED-128 | LinesOfAnAutomaticLayoutDoNotLieOnOneTrack | EdgeRouting; DiagramCheck; Renderer |  |  | no verification |
| 1.127.1 | DED-128.1 | TwoLinesShareAHeightInTheHeadersOfTheirNodes | EdgeRouting (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack); DiagramCheck (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack); Renderer (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack) |  |  | no verification |
| 1.127.2 | DED-128.2 | AnOverlapThatCannotBeRemoved | EdgeRouting (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack); DiagramCheck (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack); Renderer (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack) |  |  | no verification |
| 1.127.3 | DED-128.4 | TwoLinesThatLookLikeOne | EdgeRouting (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack); DiagramCheck (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack); Renderer (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack) |  |  | no verification |
| 1.127.4 | DED-128.3 | MoreLinesThanVertices | EdgeRouting (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack); DiagramCheck (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack); Renderer (via DED-128 LinesOfAnAutomaticLayoutDoNotLieOnOneTrack) |  |  | no verification |
| 1.128 | DED-130 | TheFrameTextStandsAtTheTopOfTheFrame | Renderer |  |  | no verification |
| 1.128.1 | DED-130.1 | FrameTextAboveTheDrawing | Renderer (via DED-130 TheFrameTextStandsAtTheTopOfTheFrame) |  |  | no verification |
| 1.129 | DED-131 | EveryCompartmentRowAndTheDescriptionCanBeSelected | DiagramViewModel; Renderer; PaletteAndProperties |  |  | no verification |
| 1.129.1 | DED-131.1 | AttributeRow | DiagramViewModel (via DED-131 EveryCompartmentRowAndTheDescriptionCanBeSelected); Renderer (via DED-131 EveryCompartmentRowAndTheDescriptionCanBeSelected); PaletteAndProperties (via DED-131 EveryCompartmentRowAndTheDescriptionCanBeSelected) |  |  | no verification |
| 1.129.2 | DED-131.2 | Description | DiagramViewModel (via DED-131 EveryCompartmentRowAndTheDescriptionCanBeSelected); Renderer (via DED-131 EveryCompartmentRowAndTheDescriptionCanBeSelected); PaletteAndProperties (via DED-131 EveryCompartmentRowAndTheDescriptionCanBeSelected) |  |  | no verification |
| 1.129.3 | DED-131.3 | DeleteWithARowSelected | DiagramViewModel (via DED-131 EveryCompartmentRowAndTheDescriptionCanBeSelected); Renderer (via DED-131 EveryCompartmentRowAndTheDescriptionCanBeSelected); PaletteAndProperties (via DED-131 EveryCompartmentRowAndTheDescriptionCanBeSelected) |  |  | no verification |
| 1.130 | DED-116 | QuickHandleClickAndKeyboard | Renderer; DiagramViewModel |  |  | no verification |
| 1.130.1 | DED-116.1 | KeyboardChain | Renderer (via DED-116 QuickHandleClickAndKeyboard); DiagramViewModel (via DED-116 QuickHandleClickAndKeyboard) |  |  | no verification |
| 1.131 | DED-117 | SequenceViewQuickHandles | Renderer; AutoLayout; BehaviourEdits |  |  | no verification |
| 1.131.1 | DED-117.1 | MessageToANewLifeline | Renderer (via DED-117 SequenceViewQuickHandles); AutoLayout (via DED-117 SequenceViewQuickHandles); BehaviourEdits (via DED-117 SequenceViewQuickHandles) |  |  | no verification |

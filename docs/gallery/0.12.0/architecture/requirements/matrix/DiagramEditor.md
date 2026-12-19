| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | DGE | diagramEditorCapability | diagramCustomEditor (via children); diagramViewModelBuilder (via children); svgNotation (via children); structureLayout (via children); gestureEngine (via children); edgeRouter (via children); treeProvider (via children); diagramAuthoring (via children); diagramCommandBinding (via children); selectionLayout (via children); diagramShell (via children); memberEditor (via children); modelInteraction (via children); deleteImpactAnalyzer (via children); propertyEditor (via children); refactorEditor (via children); modelService (via children); editToolHandlers (via children); toolDispatcher (via children); requirementEditor (via children); sequenceLayout (via children); behaviorEditor (via children); elementGraph (via children); requirementsDocumentView (via children); diagramStyleEditor (via children); imageExporter (via children); connectionEditor (via children); webviewHighlighter (via children); extensionHost (via children); relationshipCreator (via children); propertiesPanelHost (via children); propertiesWebview (via children); gestureReplayer (via children); planClient (via children); planService (via children) [91 of 91 child requirements] |  |  | no verification |  |
| 1.1 | DGE-01 | diagramEditorOpensDiagramFiles | diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | DGE-01.1 | openDiagram | diagramCustomEditor (via DGE-01 diagramEditorOpensDiagramFiles) |  |  | no verification | SpecStatus::implemented |
| 1.2 | DGE-02 | supportedDiagramKinds | diagramViewModelBuilder; svgNotation; structureLayout |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | DGE-02.1 | interconnectionView | diagramViewModelBuilder (via DGE-02 supportedDiagramKinds); svgNotation (via DGE-02 supportedDiagramKinds); structureLayout (via DGE-02 supportedDiagramKinds) |  |  | no verification | SpecStatus::implemented |
| 1.3 | DGE-03 | layoutEditing | gestureEngine; structureLayout; edgeRouter; diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | DGE-03.1 | resizeNode | gestureEngine (via DGE-03 layoutEditing); structureLayout (via DGE-03 layoutEditing); edgeRouter (via DGE-03 layoutEditing); diagramCustomEditor (via DGE-03 layoutEditing) |  |  | no verification | SpecStatus::implemented |
| 1.4 | DGE-04 | addExistingElements | treeProvider; svgNotation; diagramAuthoring; diagramCommandBinding |  |  | no verification | SpecStatus::implemented |
| 1.4.1 | DGE-04.1 | dragFromTree | treeProvider (via DGE-04 addExistingElements); svgNotation (via DGE-04 addExistingElements); diagramAuthoring (via DGE-04 addExistingElements); diagramCommandBinding (via DGE-04 addExistingElements) |  |  | no verification | SpecStatus::implemented |
| 1.4.2 | DGE-04.2 | noShowElementButton | treeProvider (via DGE-04 addExistingElements); svgNotation (via DGE-04 addExistingElements); diagramAuthoring (via DGE-04 addExistingElements); diagramCommandBinding (via DGE-04 addExistingElements) |  |  | no verification | SpecStatus::implemented |
| 1.5 | DGE-05 | removeFromDiagram | diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.5.1 | DGE-05.1 | removeFromDiagram | diagramAuthoring (via DGE-05 removeFromDiagram) |  |  | no verification | SpecStatus::implemented |
| 1.6 | DGE-06 | themeAndAccessibility | svgNotation; gestureEngine |  |  | no verification | SpecStatus::implemented |
| 1.6.1 | DGE-06.1 | keyboardDelete | svgNotation (via DGE-06 themeAndAccessibility); gestureEngine (via DGE-06 themeAndAccessibility) |  |  | no verification | SpecStatus::implemented |
| 1.7 | DGE-07 | autoLayoutOfTheSelection | selectionLayout; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.7.1 | DGE-07.1 | selectedNodesOnly | selectionLayout (via DGE-07 autoLayoutOfTheSelection); diagramAuthoring (via DGE-07 autoLayoutOfTheSelection) |  |  | no verification | SpecStatus::implemented |
| 1.8 | DGE-08 | draggingLines | edgeRouter; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.8.1 | DGE-08.1 | dragASegment | edgeRouter (via DGE-08 draggingLines); diagramAuthoring (via DGE-08 draggingLines) |  |  | no verification | SpecStatus::implemented |
| 1.8.2 | DGE-08.2 | dragBeyondANode | edgeRouter (via DGE-08 draggingLines); diagramAuthoring (via DGE-08 draggingLines) |  |  | no verification | SpecStatus::implemented |
| 1.8.3 | DGE-08.3 | addABendPoint | edgeRouter (via DGE-08 draggingLines); diagramAuthoring (via DGE-08 draggingLines) |  |  | no verification | SpecStatus::implemented |
| 1.8.4 | DGE-08.4 | nodeMovedTheUsersRouteKeepsItsBends | edgeRouter (via DGE-08 draggingLines); diagramAuthoring (via DGE-08 draggingLines) |  |  | no verification | SpecStatus::implemented |
| 1.8.5 | DGE-08.5 | removeBendPoints | edgeRouter (via DGE-08 draggingLines); diagramAuthoring (via DGE-08 draggingLines) |  |  | no verification | SpecStatus::implemented |
| 1.9 | DGE-09 | adjustableLabels | edgeRouter |  |  | no verification | SpecStatus::implemented |
| 1.9.1 | DGE-09.1 | labelLayoutIsStoredAsLayout | edgeRouter (via DGE-09 adjustableLabels) |  |  | no verification | SpecStatus::implemented |
| 1.9.2 | DGE-09.2 | moveAndResizeALabel | edgeRouter (via DGE-09 adjustableLabels) |  |  | no verification | SpecStatus::implemented |
| 1.9.3 | DGE-09.3 | resetALabel | edgeRouter (via DGE-09 adjustableLabels) |  |  | no verification | SpecStatus::implemented |
| 1.9.4 | DGE-09.4 | turnWrappingOff | edgeRouter (via DGE-09 adjustableLabels) |  |  | no verification | SpecStatus::implemented |
| 1.10 | DGE-10 | addElementsFromPalette | diagramShell; diagramAuthoring; diagramCustomEditor; memberEditor |  |  | no verification | SpecStatus::implemented |
| 1.10.1 | DGE-10.1 | addPartToAPartDef | diagramShell (via DGE-10 addElementsFromPalette); diagramAuthoring (via DGE-10 addElementsFromPalette); diagramCustomEditor (via DGE-10 addElementsFromPalette); memberEditor (via DGE-10 addElementsFromPalette) |  |  | no verification | SpecStatus::implemented |
| 1.10.2 | DGE-10.2 | addConnection | diagramShell (via DGE-10 addElementsFromPalette); diagramAuthoring (via DGE-10 addElementsFromPalette); diagramCustomEditor (via DGE-10 addElementsFromPalette); memberEditor (via DGE-10 addElementsFromPalette) |  |  | no verification | SpecStatus::implemented |
| 1.11 | DGE-11 | deleteFromModel | diagramCustomEditor; modelInteraction; deleteImpactAnalyzer; memberEditor |  |  | no verification | SpecStatus::implemented |
| 1.11.1 | DGE-11.1 | deleteFromModel | diagramCustomEditor (via DGE-11 deleteFromModel); modelInteraction (via DGE-11 deleteFromModel); deleteImpactAnalyzer (via DGE-11 deleteFromModel); memberEditor (via DGE-11 deleteFromModel) |  |  | no verification | SpecStatus::implemented |
| 1.11.2 | DGE-11.2 | deleteKeyDoesNotDeleteFromModel | diagramCustomEditor (via DGE-11 deleteFromModel); modelInteraction (via DGE-11 deleteFromModel); deleteImpactAnalyzer (via DGE-11 deleteFromModel); memberEditor (via DGE-11 deleteFromModel) |  |  | no verification | SpecStatus::implemented |
| 1.11.3 | DGE-11.3 | impactReport | diagramCustomEditor (via DGE-11 deleteFromModel); modelInteraction (via DGE-11 deleteFromModel); deleteImpactAnalyzer (via DGE-11 deleteFromModel); memberEditor (via DGE-11 deleteFromModel) |  |  | no verification | SpecStatus::implemented |
| 1.12 | DGE-12 | inlineAndPropertyEditing | diagramShell; modelInteraction; propertyEditor; refactorEditor |  |  | no verification | SpecStatus::implemented |
| 1.12.1 | DGE-12.1 | changeType | diagramShell (via DGE-12 inlineAndPropertyEditing); modelInteraction (via DGE-12 inlineAndPropertyEditing); propertyEditor (via DGE-12 inlineAndPropertyEditing); refactorEditor (via DGE-12 inlineAndPropertyEditing) |  |  | no verification | SpecStatus::implemented |
| 1.13 | DGE-13 | inheritedFeaturesAreReadOnly | modelService; editToolHandlers; toolDispatcher; memberEditor; refactorEditor; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.13.1 | DGE-13.1 | deleteRefused | modelService (via DGE-13 inheritedFeaturesAreReadOnly); editToolHandlers (via DGE-13 inheritedFeaturesAreReadOnly); toolDispatcher (via DGE-13 inheritedFeaturesAreReadOnly); memberEditor (via DGE-13 inheritedFeaturesAreReadOnly); refactorEditor (via DGE-13 inheritedFeaturesAreReadOnly); svgNotation (via DGE-13 inheritedFeaturesAreReadOnly) |  |  | no verification | SpecStatus::implemented |
| 1.13.2 | DGE-13.2 | addGoesToTheUsage | modelService (via DGE-13 inheritedFeaturesAreReadOnly); editToolHandlers (via DGE-13 inheritedFeaturesAreReadOnly); toolDispatcher (via DGE-13 inheritedFeaturesAreReadOnly); memberEditor (via DGE-13 inheritedFeaturesAreReadOnly); refactorEditor (via DGE-13 inheritedFeaturesAreReadOnly); svgNotation (via DGE-13 inheritedFeaturesAreReadOnly) |  |  | no verification | SpecStatus::implemented |
| 1.13.3 | DGE-13.3 | agentEditRefused | modelService (via DGE-13 inheritedFeaturesAreReadOnly); editToolHandlers (via DGE-13 inheritedFeaturesAreReadOnly); toolDispatcher (via DGE-13 inheritedFeaturesAreReadOnly); memberEditor (via DGE-13 inheritedFeaturesAreReadOnly); refactorEditor (via DGE-13 inheritedFeaturesAreReadOnly); svgNotation (via DGE-13 inheritedFeaturesAreReadOnly) |  |  | no verification | SpecStatus::implemented |
| 1.14 | DGE-14 | requirementRelationshipsOnDiagrams | diagramCustomEditor; requirementEditor; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.14.1 | DGE-14.1 | drawDerivation | diagramCustomEditor (via DGE-14 requirementRelationshipsOnDiagrams); requirementEditor (via DGE-14 requirementRelationshipsOnDiagrams); diagramAuthoring (via DGE-14 requirementRelationshipsOnDiagrams) |  |  | no verification | SpecStatus::implemented |
| 1.15 | DGE-15 | actionFlowView | diagramViewModelBuilder; svgNotation; structureLayout |  |  | no verification | SpecStatus::implemented |
| 1.15.1 | DGE-15.1 | successionCase | diagramViewModelBuilder (via DGE-15 actionFlowView); svgNotation (via DGE-15 actionFlowView); structureLayout (via DGE-15 actionFlowView) |  |  | no verification | SpecStatus::implemented |
| 1.15.2 | DGE-15.2 | decision | diagramViewModelBuilder (via DGE-15 actionFlowView); svgNotation (via DGE-15 actionFlowView); structureLayout (via DGE-15 actionFlowView) |  |  | no verification | SpecStatus::implemented |
| 1.16 | DGE-16 | stateTransitionView | diagramViewModelBuilder; svgNotation; structureLayout |  |  | no verification | SpecStatus::implemented |
| 1.16.1 | DGE-16.1 | transitionCase | diagramViewModelBuilder (via DGE-16 stateTransitionView); svgNotation (via DGE-16 stateTransitionView); structureLayout (via DGE-16 stateTransitionView) |  |  | no verification | SpecStatus::implemented |
| 1.16.2 | DGE-16.2 | nestedStates | diagramViewModelBuilder (via DGE-16 stateTransitionView); svgNotation (via DGE-16 stateTransitionView); structureLayout (via DGE-16 stateTransitionView) |  |  | no verification | SpecStatus::implemented |
| 1.17 | DGE-17 | sequenceView | diagramViewModelBuilder; sequenceLayout; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.17.1 | DGE-17.1 | messagesInOrder | diagramViewModelBuilder (via DGE-17 sequenceView); sequenceLayout (via DGE-17 sequenceView); svgNotation (via DGE-17 sequenceView) |  |  | no verification | SpecStatus::implemented |
| 1.18 | DGE-18 | useCasesInTheGeneralView | diagramViewModelBuilder; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.18.1 | DGE-18.1 | useCaseWithActor | diagramViewModelBuilder (via DGE-18 useCasesInTheGeneralView); svgNotation (via DGE-18 useCasesInTheGeneralView) |  |  | no verification | SpecStatus::implemented |
| 1.19 | DGE-19 | editActionsFromTheActionFlowView | diagramCustomEditor; behaviorEditor; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.19.1 | DGE-19.1 | addAction | diagramCustomEditor (via DGE-19 editActionsFromTheActionFlowView); behaviorEditor (via DGE-19 editActionsFromTheActionFlowView); diagramAuthoring (via DGE-19 editActionsFromTheActionFlowView) |  |  | no verification | SpecStatus::implemented |
| 1.19.2 | DGE-19.2 | drawSuccession | diagramCustomEditor (via DGE-19 editActionsFromTheActionFlowView); behaviorEditor (via DGE-19 editActionsFromTheActionFlowView); diagramAuthoring (via DGE-19 editActionsFromTheActionFlowView) |  |  | no verification | SpecStatus::implemented |
| 1.20 | DGE-20 | editStatesFromTheStateTransitionView | diagramCustomEditor; behaviorEditor; modelInteraction |  |  | no verification | SpecStatus::implemented |
| 1.20.1 | DGE-20.1 | addState | diagramCustomEditor (via DGE-20 editStatesFromTheStateTransitionView); behaviorEditor (via DGE-20 editStatesFromTheStateTransitionView); modelInteraction (via DGE-20 editStatesFromTheStateTransitionView) |  |  | no verification | SpecStatus::implemented |
| 1.20.2 | DGE-20.2 | drawTransition | diagramCustomEditor (via DGE-20 editStatesFromTheStateTransitionView); behaviorEditor (via DGE-20 editStatesFromTheStateTransitionView); modelInteraction (via DGE-20 editStatesFromTheStateTransitionView) |  |  | no verification | SpecStatus::implemented |
| 1.20.3 | DGE-20.3 | invalidGuardText | diagramCustomEditor (via DGE-20 editStatesFromTheStateTransitionView); behaviorEditor (via DGE-20 editStatesFromTheStateTransitionView); modelInteraction (via DGE-20 editStatesFromTheStateTransitionView) |  |  | no verification | SpecStatus::implemented |
| 1.21 | DGE-21 | editMessagesFromTheSequenceView | diagramCustomEditor; behaviorEditor; sequenceLayout |  |  | no verification | SpecStatus::implemented |
| 1.21.1 | DGE-21.1 | addMessage | diagramCustomEditor (via DGE-21 editMessagesFromTheSequenceView); behaviorEditor (via DGE-21 editMessagesFromTheSequenceView); sequenceLayout (via DGE-21 editMessagesFromTheSequenceView) |  |  | no verification | SpecStatus::implemented |
| 1.21.2 | DGE-21.2 | timeOrderIsNotEditableByDragging | diagramCustomEditor (via DGE-21 editMessagesFromTheSequenceView); behaviorEditor (via DGE-21 editMessagesFromTheSequenceView); sequenceLayout (via DGE-21 editMessagesFromTheSequenceView) |  |  | no verification | SpecStatus::implemented |
| 1.22 | DGE-22 | layoutOfBehaviourDiagrams | gestureEngine; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.22.1 | DGE-22.1 | moveAState | gestureEngine (via DGE-22 layoutOfBehaviourDiagrams); diagramAuthoring (via DGE-22 layoutOfBehaviourDiagrams) |  |  | no verification | SpecStatus::implemented |
| 1.23 | DGE-23 | segmentDragRoutesAroundNodes | edgeRouter; diagramViewModelBuilder |  |  | no verification | SpecStatus::implemented |
| 1.23.1 | DGE-23.1 | dragPastAState | edgeRouter (via DGE-23 segmentDragRoutesAroundNodes); diagramViewModelBuilder (via DGE-23 segmentDragRoutesAroundNodes) |  |  | no verification | SpecStatus::implemented |
| 1.24 | DGE-24 | bendDragFlipsTheCorner | edgeRouter |  |  | no verification | SpecStatus::implemented |
| 1.24.1 | DGE-24.1 | cornerBesideTheEndNode | edgeRouter (via DGE-24 bendDragFlipsTheCorner) |  |  | no verification | SpecStatus::implemented |
| 1.25 | DGE-25 | noFlickerOnRelease | svgNotation; diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.25.1 | DGE-25.1 | releaseALineDrag | svgNotation (via DGE-25 noFlickerOnRelease); diagramCustomEditor (via DGE-25 noFlickerOnRelease) |  |  | no verification | SpecStatus::implemented |
| 1.26 | DGE-26 | clickALabelSelectsItsLine | edgeRouter; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.26.1 | DGE-26.1 | resizeInOneGo | edgeRouter (via DGE-26 clickALabelSelectsItsLine); svgNotation (via DGE-26 clickALabelSelectsItsLine) |  |  | no verification | SpecStatus::implemented |
| 1.27 | DGE-27 | selectedLineHighlight | svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.27.1 | DGE-27.1 | selectAStraightLine | svgNotation (via DGE-27 selectedLineHighlight) |  |  | no verification | SpecStatus::implemented |
| 1.28 | DGE-28 | labelsDoNotOverlapAfterAutoLayout | edgeRouter; structureLayout |  |  | no verification | SpecStatus::implemented |
| 1.28.1 | DGE-28.1 | manySelfTransitions | edgeRouter (via DGE-28 labelsDoNotOverlapAfterAutoLayout); structureLayout (via DGE-28 labelsDoNotOverlapAfterAutoLayout) |  |  | no verification | SpecStatus::implemented |
| 1.29 | DGE-29 | transitionsBetweenNestedStates | diagramCustomEditor; behaviorEditor |  |  | no verification | SpecStatus::implemented |
| 1.29.1 | DGE-29.1 | nestedEnd | diagramCustomEditor (via DGE-29 transitionsBetweenNestedStates); behaviorEditor (via DGE-29 transitionsBetweenNestedStates) |  |  | no verification | SpecStatus::implemented |
| 1.29.2 | DGE-29.2 | unnamedControlNode | diagramCustomEditor (via DGE-29 transitionsBetweenNestedStates); behaviorEditor (via DGE-29 transitionsBetweenNestedStates) |  |  | no verification | SpecStatus::implemented |
| 1.29.3 | DGE-29.3 | unreachableEnd | diagramCustomEditor (via DGE-29 transitionsBetweenNestedStates); behaviorEditor (via DGE-29 transitionsBetweenNestedStates) |  |  | no verification | SpecStatus::implemented |
| 1.30 | DGE-30 | directedFeatures | elementGraph; propertyEditor; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.30.1 | DGE-30.1 | directedFeatureCompartment | elementGraph (via DGE-30 directedFeatures); propertyEditor (via DGE-30 directedFeatures); svgNotation (via DGE-30 directedFeatures) |  |  | no verification | SpecStatus::implemented |
| 1.31 | DGE-31 | diagramRootRules | diagramAuthoring; diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.31.1 | DGE-31.1 | packageRoot | diagramAuthoring (via DGE-31 diagramRootRules); diagramCustomEditor (via DGE-31 diagramRootRules) |  |  | no verification | SpecStatus::implemented |
| 1.31.2 | DGE-31.2 | kindChoice | diagramAuthoring (via DGE-31 diagramRootRules); diagramCustomEditor (via DGE-31 diagramRootRules) |  |  | no verification | SpecStatus::implemented |
| 1.32 | DGE-32 | fitOnFirstOpen | svgNotation; diagramShell |  |  | no verification | SpecStatus::implemented |
| 1.32.1 | DGE-32.1 | newDiagram | svgNotation (via DGE-32 fitOnFirstOpen); diagramShell (via DGE-32 fitOnFirstOpen) |  |  | no verification | SpecStatus::implemented |
| 1.33 | DGE-33 | canvasFocusIndicator | svgNotation; requirementsDocumentView |  |  | no verification | SpecStatus::implemented |
| 1.33.1 | DGE-33.1 | clickTheCanvas | svgNotation (via DGE-33 canvasFocusIndicator); requirementsDocumentView (via DGE-33 canvasFocusIndicator) |  |  | no verification | SpecStatus::implemented |
| 1.34 | DGE-34 | wheelZoomSpeed | gestureEngine |  |  | no verification | SpecStatus::implemented |
| 1.34.1 | DGE-34.1 | zoomInAndOut | gestureEngine (via DGE-34 wheelZoomSpeed) |  |  | no verification | SpecStatus::implemented |
| 1.35 | DGE-35 | arrowKeysPan | gestureEngine |  |  | no verification | SpecStatus::implemented |
| 1.35.1 | DGE-35.1 | panWithNothingSelected | gestureEngine (via DGE-35 arrowKeysPan) |  |  | no verification | SpecStatus::implemented |
| 1.35.2 | DGE-35.2 | nudgeWithSelection | gestureEngine (via DGE-35 arrowKeysPan) |  |  | no verification | SpecStatus::implemented |
| 1.36 | DGE-36 | ghostLineForConnectionTools | gestureEngine; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.36.1 | DGE-36.1 | validTarget | gestureEngine (via DGE-36 ghostLineForConnectionTools); svgNotation (via DGE-36 ghostLineForConnectionTools) |  |  | no verification | SpecStatus::implemented |
| 1.36.2 | DGE-36.2 | cancel | gestureEngine (via DGE-36 ghostLineForConnectionTools); svgNotation (via DGE-36 ghostLineForConnectionTools) |  |  | no verification | SpecStatus::implemented |
| 1.37 | DGE-37 | quickConnectHandles | gestureEngine; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.37.1 | DGE-37.1 | handleToAnotherState | gestureEngine (via DGE-37 quickConnectHandles); svgNotation (via DGE-37 quickConnectHandles) |  |  | no verification | SpecStatus::implemented |
| 1.37.2 | DGE-37.2 | handleToEmptyCanvas | gestureEngine (via DGE-37 quickConnectHandles); svgNotation (via DGE-37 quickConnectHandles) |  |  | no verification | SpecStatus::implemented |
| 1.38 | DGE-38 | linesToEmptySpace | svgNotation; diagramAuthoring; diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.38.1 | DGE-38.1 | actionFlowSuccession | svgNotation (via DGE-38 linesToEmptySpace); diagramAuthoring (via DGE-38 linesToEmptySpace); diagramCustomEditor (via DGE-38 linesToEmptySpace) |  |  | no verification | SpecStatus::implemented |
| 1.38.2 | DGE-38.2 | cancel | svgNotation (via DGE-38 linesToEmptySpace); diagramAuthoring (via DGE-38 linesToEmptySpace); diagramCustomEditor (via DGE-38 linesToEmptySpace) |  |  | no verification | SpecStatus::implemented |
| 1.39 | DGE-39 | reconnectLineEnds | svgNotation; modelService; diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.39.1 | DGE-39.1 | retargetASuccession | svgNotation (via DGE-39 reconnectLineEnds); modelService (via DGE-39 reconnectLineEnds); diagramCustomEditor (via DGE-39 reconnectLineEnds) |  |  | no verification | SpecStatus::implemented |
| 1.39.2 | DGE-39.2 | flowToAFork | svgNotation (via DGE-39 reconnectLineEnds); modelService (via DGE-39 reconnectLineEnds); diagramCustomEditor (via DGE-39 reconnectLineEnds) |  |  | no verification | SpecStatus::implemented |
| 1.40 | DGE-40 | paletteGhostAndInlineNaming | diagramShell; svgNotation; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.40.1 | DGE-40.1 | placeAState | diagramShell (via DGE-40 paletteGhostAndInlineNaming); svgNotation (via DGE-40 paletteGhostAndInlineNaming); diagramAuthoring (via DGE-40 paletteGhostAndInlineNaming) |  |  | no verification | SpecStatus::implemented |
| 1.40.2 | DGE-40.2 | duplicateName | diagramShell (via DGE-40 paletteGhostAndInlineNaming); svgNotation (via DGE-40 paletteGhostAndInlineNaming); diagramAuthoring (via DGE-40 paletteGhostAndInlineNaming) |  |  | no verification | SpecStatus::implemented |
| 1.40.3 | DGE-40.3 | escape | diagramShell (via DGE-40 paletteGhostAndInlineNaming); svgNotation (via DGE-40 paletteGhostAndInlineNaming); diagramAuthoring (via DGE-40 paletteGhostAndInlineNaming) |  |  | no verification | SpecStatus::implemented |
| 1.41 | DGE-41 | inlineRename | svgNotation; diagramShell; refactorEditor |  |  | no verification | SpecStatus::implemented |
| 1.41.1 | DGE-41.1 | clickOutsideSaves | svgNotation (via DGE-41 inlineRename); diagramShell (via DGE-41 inlineRename); refactorEditor (via DGE-41 inlineRename) |  |  | no verification | SpecStatus::implemented |
| 1.42 | DGE-42 | showDocumentationOnNodes | svgNotation; diagramViewModelBuilder |  |  | no verification | SpecStatus::implemented |
| 1.42.1 | DGE-42.1 | longDoc | svgNotation (via DGE-42 showDocumentationOnNodes); diagramViewModelBuilder (via DGE-42 showDocumentationOnNodes) |  |  | no verification | SpecStatus::implemented |
| 1.43 | DGE-43 | editDocumentationInline | svgNotation; diagramShell; propertyEditor |  |  | no verification | SpecStatus::implemented |
| 1.43.1 | DGE-43.1 | editADoc | svgNotation (via DGE-43 editDocumentationInline); diagramShell (via DGE-43 editDocumentationInline); propertyEditor (via DGE-43 editDocumentationInline) |  |  | no verification | SpecStatus::implemented |
| 1.43.2 | DGE-43.2 | emptyRemoves | svgNotation (via DGE-43 editDocumentationInline); diagramShell (via DGE-43 editDocumentationInline); propertyEditor (via DGE-43 editDocumentationInline) |  |  | no verification | SpecStatus::implemented |
| 1.43.3 | DGE-43.3 | hideDescriptions | svgNotation (via DGE-43 editDocumentationInline); diagramShell (via DGE-43 editDocumentationInline); propertyEditor (via DGE-43 editDocumentationInline) |  |  | no verification | SpecStatus::implemented |
| 1.44 | DGE-44 | nestByDropping | gestureEngine; modelService; memberEditor |  |  | no verification | SpecStatus::implemented |
| 1.44.1 | DGE-44.1 | nestAState | gestureEngine (via DGE-44 nestByDropping); modelService (via DGE-44 nestByDropping); memberEditor (via DGE-44 nestByDropping) |  |  | no verification | SpecStatus::implemented |
| 1.44.2 | DGE-44.2 | deliberateDrop | gestureEngine (via DGE-44 nestByDropping); modelService (via DGE-44 nestByDropping); memberEditor (via DGE-44 nestByDropping) |  |  | no verification | SpecStatus::implemented |
| 1.44.3 | DGE-44.3 | moveOut | gestureEngine (via DGE-44 nestByDropping); modelService (via DGE-44 nestByDropping); memberEditor (via DGE-44 nestByDropping) |  |  | no verification | SpecStatus::implemented |
| 1.44.4 | DGE-44.4 | edgeOfASibling | gestureEngine (via DGE-44 nestByDropping); modelService (via DGE-44 nestByDropping); memberEditor (via DGE-44 nestByDropping) |  |  | no verification | SpecStatus::implemented |
| 1.44.5 | DGE-44.5 | refusedMove | gestureEngine (via DGE-44 nestByDropping); modelService (via DGE-44 nestByDropping); memberEditor (via DGE-44 nestByDropping) |  |  | no verification | SpecStatus::implemented |
| 1.45 | DGE-45 | parameterPins | svgNotation; diagramViewModelBuilder; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.45.1 | DGE-45.1 | pinToPinFlow | svgNotation (via DGE-45 parameterPins); diagramViewModelBuilder (via DGE-45 parameterPins); diagramAuthoring (via DGE-45 parameterPins) |  |  | no verification | SpecStatus::implemented |
| 1.45.2 | DGE-45.2 | slideAPin | svgNotation (via DGE-45 parameterPins); diagramViewModelBuilder (via DGE-45 parameterPins); diagramAuthoring (via DGE-45 parameterPins) |  |  | no verification | SpecStatus::implemented |
| 1.46 | DGE-46 | showAndHidePartsAndPorts | diagramCommandBinding; diagramViewModelBuilder |  |  | no verification | SpecStatus::implemented |
| 1.46.1 | DGE-46.1 | showPorts | diagramCommandBinding (via DGE-46 showAndHidePartsAndPorts); diagramViewModelBuilder (via DGE-46 showAndHidePartsAndPorts) |  |  | no verification | SpecStatus::implemented |
| 1.46.2 | DGE-46.2 | hideAPart | diagramCommandBinding (via DGE-46 showAndHidePartsAndPorts); diagramViewModelBuilder (via DGE-46 showAndHidePartsAndPorts) |  |  | no verification | SpecStatus::implemented |
| 1.47 | DGE-47 | displayRelatedElements | diagramCommandBinding; diagramViewModelBuilder |  |  | no verification | SpecStatus::implemented |
| 1.47.1 | DGE-47.1 | pickAKind | diagramCommandBinding (via DGE-47 displayRelatedElements); diagramViewModelBuilder (via DGE-47 displayRelatedElements) |  |  | no verification | SpecStatus::implemented |
| 1.47.2 | DGE-47.2 | nothingToAdd | diagramCommandBinding (via DGE-47 displayRelatedElements); diagramViewModelBuilder (via DGE-47 displayRelatedElements) |  |  | no verification | SpecStatus::implemented |
| 1.48 | DGE-48 | copyAndPasteNodes | diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.48.1 | DGE-48.1 | copyToAnotherDiagram | diagramAuthoring (via DGE-48 copyAndPasteNodes) |  |  | no verification | SpecStatus::implemented |
| 1.48.2 | DGE-48.2 | alreadyDrawn | diagramAuthoring (via DGE-48 copyAndPasteNodes) |  |  | no verification | SpecStatus::implemented |
| 1.49 | DGE-49 | alignAndDistribute | selectionLayout; diagramCommandBinding |  |  | no verification | SpecStatus::implemented |
| 1.49.1 | DGE-49.1 | alignLeft | selectionLayout (via DGE-49 alignAndDistribute); diagramCommandBinding (via DGE-49 alignAndDistribute) |  |  | no verification | SpecStatus::implemented |
| 1.49.2 | DGE-49.2 | distributeNeedsThree | selectionLayout (via DGE-49 alignAndDistribute); diagramCommandBinding (via DGE-49 alignAndDistribute) |  |  | no verification | SpecStatus::implemented |
| 1.50 | DGE-50 | compartmentVisibility | diagramStyleEditor; svgNotation; structureLayout |  |  | no verification | SpecStatus::implemented |
| 1.50.1 | DGE-50.1 | hideAttributes | diagramStyleEditor (via DGE-50 compartmentVisibility); svgNotation (via DGE-50 compartmentVisibility); structureLayout (via DGE-50 compartmentVisibility) |  |  | no verification | SpecStatus::implemented |
| 1.51 | DGE-51 | legend | svgNotation; diagramStyleEditor; imageExporter |  |  | no verification | SpecStatus::implemented |
| 1.51.1 | DGE-51.1 | showLegend | svgNotation (via DGE-51 legend); diagramStyleEditor (via DGE-51 legend); imageExporter (via DGE-51 legend) |  |  | no verification | SpecStatus::implemented |
| 1.52 | DGE-52 | aspects | diagramStyleEditor; diagramCommandBinding |  |  | no verification | SpecStatus::implemented |
| 1.52.1 | DGE-52.1 | apply | diagramStyleEditor (via DGE-52 aspects); diagramCommandBinding (via DGE-52 aspects) |  |  | no verification | SpecStatus::implemented |
| 1.52.2 | DGE-52.2 | clear | diagramStyleEditor (via DGE-52 aspects); diagramCommandBinding (via DGE-52 aspects) |  |  | no verification | SpecStatus::implemented |
| 1.53 | DGE-53 | specializationAndDependencyTools | diagramCustomEditor; refactorEditor; connectionEditor |  |  | no verification | SpecStatus::implemented |
| 1.53.1 | DGE-53.1 | specialize | diagramCustomEditor (via DGE-53 specializationAndDependencyTools); refactorEditor (via DGE-53 specializationAndDependencyTools); connectionEditor (via DGE-53 specializationAndDependencyTools) |  |  | no verification | SpecStatus::implemented |
| 1.53.2 | DGE-53.2 | cycle | diagramCustomEditor (via DGE-53 specializationAndDependencyTools); refactorEditor (via DGE-53 specializationAndDependencyTools); connectionEditor (via DGE-53 specializationAndDependencyTools) |  |  | no verification | SpecStatus::implemented |
| 1.54 | DGE-54 | diagramNavigationHistory | diagramCustomEditor; diagramCommandBinding |  |  | no verification | SpecStatus::implemented |
| 1.54.1 | DGE-54.1 | backAndForward | diagramCustomEditor (via DGE-54 diagramNavigationHistory); diagramCommandBinding (via DGE-54 diagramNavigationHistory) |  |  | no verification | SpecStatus::implemented |
| 1.55 | DGE-55 | highlightOverlayAndDismissal | webviewHighlighter; diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.55.1 | DGE-55.1 | escClears | webviewHighlighter (via DGE-55 highlightOverlayAndDismissal); diagramCustomEditor (via DGE-55 highlightOverlayAndDismissal) |  |  | no verification | SpecStatus::implemented |
| 1.55.2 | DGE-55.2 | closeButton | webviewHighlighter (via DGE-55 highlightOverlayAndDismissal); diagramCustomEditor (via DGE-55 highlightOverlayAndDismissal) |  |  | no verification | SpecStatus::implemented |
| 1.55.3 | DGE-55.3 | targetDisappears | webviewHighlighter (via DGE-55 highlightOverlayAndDismissal); diagramCustomEditor (via DGE-55 highlightOverlayAndDismissal) |  |  | no verification | SpecStatus::implemented |
| 1.56 | DGE-56 | walkthroughs | extensionHost |  |  | no verification | SpecStatus::implemented |
| 1.56.1 | DGE-56.1 | stepCompletes | extensionHost (via DGE-56 walkthroughs) |  |  | no verification | SpecStatus::implemented |
| 1.57 | DGE-57 | decisionsSitBetweenTheirNeighbours | structureLayout |  |  | no verification | SpecStatus::implemented |
| 1.57.1 | DGE-57.1 | reviewAction | structureLayout (via DGE-57 decisionsSitBetweenTheirNeighbours) |  |  | no verification | SpecStatus::implemented |
| 1.58 | DGE-58 | layoutDirection | diagramStyleEditor; structureLayout; diagramShell |  |  | no verification | SpecStatus::implemented |
| 1.58.1 | DGE-58.1 | partsTreeDownward | diagramStyleEditor (via DGE-58 layoutDirection); structureLayout (via DGE-58 layoutDirection); diagramShell (via DGE-58 layoutDirection) |  |  | no verification | SpecStatus::implemented |
| 1.59 | DGE-59 | actorDefinitionAssociation | diagramViewModelBuilder |  |  | no verification | SpecStatus::implemented |
| 1.59.1 | DGE-59.1 | oneOperator | diagramViewModelBuilder (via DGE-59 actorDefinitionAssociation) |  |  | no verification | SpecStatus::implemented |
| 1.60 | DGE-60 | requirementContainmentEdges | diagramStyleEditor; diagramViewModelBuilder; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.60.1 | DGE-60.1 | topRequirement | diagramStyleEditor (via DGE-60 requirementContainmentEdges); diagramViewModelBuilder (via DGE-60 requirementContainmentEdges); svgNotation (via DGE-60 requirementContainmentEdges) |  |  | no verification | SpecStatus::implemented |
| 1.61 | DGE-61 | interfaceEdges | diagramViewModelBuilder; edgeRouter; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.61.1 | DGE-61.1 | twoInterfaces | diagramViewModelBuilder (via DGE-61 interfaceEdges); edgeRouter (via DGE-61 interfaceEdges); svgNotation (via DGE-61 interfaceEdges) |  |  | no verification | SpecStatus::implemented |
| 1.62 | DGE-62 | alternativesInTheSequenceView | sequenceLayout; diagramViewModelBuilder; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.62.1 | DGE-62.1 | okOrError | sequenceLayout (via DGE-62 alternativesInTheSequenceView); diagramViewModelBuilder (via DGE-62 alternativesInTheSequenceView); svgNotation (via DGE-62 alternativesInTheSequenceView) |  |  | no verification | SpecStatus::implemented |
| 1.63 | DGE-63 | createRelationshipFromASelection | diagramCustomEditor; relationshipCreator; connectionEditor |  |  | no verification | SpecStatus::implemented |
| 1.63.1 | DGE-63.1 | twoSelectedElements | diagramCustomEditor (via DGE-63 createRelationshipFromASelection); relationshipCreator (via DGE-63 createRelationshipFromASelection); connectionEditor (via DGE-63 createRelationshipFromASelection) |  |  | no verification | SpecStatus::implemented |
| 1.63.2 | DGE-63.2 | invalidPair | diagramCustomEditor (via DGE-63 createRelationshipFromASelection); relationshipCreator (via DGE-63 createRelationshipFromASelection); connectionEditor (via DGE-63 createRelationshipFromASelection) |  |  | no verification | SpecStatus::implemented |
| 1.63.3 | DGE-63.3 | undo | diagramCustomEditor (via DGE-63 createRelationshipFromASelection); relationshipCreator (via DGE-63 createRelationshipFromASelection); connectionEditor (via DGE-63 createRelationshipFromASelection) |  |  | no verification | SpecStatus::implemented |
| 1.64 | DGE-64 | propertiesPanelForAnyElement | propertiesPanelHost; propertiesWebview; modelInteraction; propertyEditor |  |  | no verification | SpecStatus::implemented |
| 1.64.1 | DGE-64.1 | showAnElement | propertiesPanelHost (via DGE-64 propertiesPanelForAnyElement); propertiesWebview (via DGE-64 propertiesPanelForAnyElement); modelInteraction (via DGE-64 propertiesPanelForAnyElement); propertyEditor (via DGE-64 propertiesPanelForAnyElement) |  |  | no verification | SpecStatus::implemented |
| 1.64.2 | DGE-64.2 | editAField | propertiesPanelHost (via DGE-64 propertiesPanelForAnyElement); propertiesWebview (via DGE-64 propertiesPanelForAnyElement); modelInteraction (via DGE-64 propertiesPanelForAnyElement); propertyEditor (via DGE-64 propertiesPanelForAnyElement) |  |  | no verification | SpecStatus::implemented |
| 1.64.3 | DGE-64.3 | inheritedFeatureOnAUsage | propertiesPanelHost (via DGE-64 propertiesPanelForAnyElement); propertiesWebview (via DGE-64 propertiesPanelForAnyElement); modelInteraction (via DGE-64 propertiesPanelForAnyElement); propertyEditor (via DGE-64 propertiesPanelForAnyElement) |  |  | no verification | SpecStatus::implemented |
| 1.64.4 | DGE-64.4 | textChanges | propertiesPanelHost (via DGE-64 propertiesPanelForAnyElement); propertiesWebview (via DGE-64 propertiesPanelForAnyElement); modelInteraction (via DGE-64 propertiesPanelForAnyElement); propertyEditor (via DGE-64 propertiesPanelForAnyElement) |  |  | no verification | SpecStatus::implemented |
| 1.65 | DGE-65 | canvasTools | diagramShell; gestureEngine; selectionLayout; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.65.1 | DGE-65.1 | paletteSearch | diagramShell (via DGE-65 canvasTools); gestureEngine (via DGE-65 canvasTools); selectionLayout (via DGE-65 canvasTools); svgNotation (via DGE-65 canvasTools) |  |  | no verification | SpecStatus::implemented |
| 1.65.2 | DGE-65.2 | dropFeedback | diagramShell (via DGE-65 canvasTools); gestureEngine (via DGE-65 canvasTools); selectionLayout (via DGE-65 canvasTools); svgNotation (via DGE-65 canvasTools) |  |  | no verification | SpecStatus::implemented |
| 1.66 | DGE-66 | visibilityControls | diagramStyleEditor; diagramCommandBinding |  |  | no verification | SpecStatus::implemented |
| 1.66.1 | DGE-66.1 | pinnedNodeAndAutoLayout | diagramStyleEditor (via DGE-66 visibilityControls); diagramCommandBinding (via DGE-66 visibilityControls) |  |  | no verification | SpecStatus::implemented |
| 1.66.2 | DGE-66.2 | recursiveExpose | diagramStyleEditor (via DGE-66 visibilityControls); diagramCommandBinding (via DGE-66 visibilityControls) |  |  | no verification | SpecStatus::implemented |
| 1.66.3 | DGE-66.3 | agentViewOrLayoutChange | diagramStyleEditor (via DGE-66 visibilityControls); diagramCommandBinding (via DGE-66 visibilityControls) |  |  | no verification | SpecStatus::implemented |
| 1.66.4 | DGE-66.4 | selectSameOwner | diagramStyleEditor (via DGE-66 visibilityControls); diagramCommandBinding (via DGE-66 visibilityControls) |  |  | no verification | SpecStatus::implemented |
| 1.67 | DGE-67 | findInDiagram | diagramShell |  |  | no verification | SpecStatus::implemented |
| 1.67.1 | DGE-67.1 | findANode | diagramShell (via DGE-67 findInDiagram) |  |  | no verification | SpecStatus::implemented |
| 1.68 | DGE-68 | displayPathsAndSelectionModes | diagramStyleEditor; diagramCommandBinding |  |  | no verification | SpecStatus::implemented |
| 1.68.1 | DGE-68.1 | showPaths | diagramStyleEditor (via DGE-68 displayPathsAndSelectionModes); diagramCommandBinding (via DGE-68 displayPathsAndSelectionModes) |  |  | no verification | SpecStatus::implemented |
| 1.69 | DGE-69 | frameBannerAndStyle | diagramStyleEditor; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.69.1 | DGE-69.1 | styleRestored | diagramStyleEditor (via DGE-69 frameBannerAndStyle); svgNotation (via DGE-69 frameBannerAndStyle) |  |  | no verification | SpecStatus::implemented |
| 1.70 | DGE-70 | duplicateNodes | modelInteraction; memberEditor |  |  | no verification | SpecStatus::implemented |
| 1.70.1 | DGE-70.1 | duplicateWithCtrlD | modelInteraction (via DGE-70 duplicateNodes); memberEditor (via DGE-70 duplicateNodes) |  |  | no verification | SpecStatus::implemented |
| 1.71 | DGE-71 | actionFlowStartAndDoneNodes | diagramCustomEditor; behaviorEditor; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.71.1 | DGE-71.1 | createDoneNode | diagramCustomEditor (via DGE-71 actionFlowStartAndDoneNodes); behaviorEditor (via DGE-71 actionFlowStartAndDoneNodes); diagramAuthoring (via DGE-71 actionFlowStartAndDoneNodes) |  |  | no verification | SpecStatus::implemented |
| 1.72 | DGE-72 | stateAuthoring | diagramCustomEditor; behaviorEditor; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.72.1 | DGE-72.1 | addEntryAction | diagramCustomEditor (via DGE-72 stateAuthoring); behaviorEditor (via DGE-72 stateAuthoring); diagramAuthoring (via DGE-72 stateAuthoring) |  |  | no verification | SpecStatus::implemented |
| 1.73 | DGE-73 | connectorKinds | connectionEditor; diagramCustomEditor; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.73.1 | DGE-73.1 | bindingConnector | connectionEditor (via DGE-73 connectorKinds); diagramCustomEditor (via DGE-73 connectorKinds); svgNotation (via DGE-73 connectorKinds) |  |  | no verification | SpecStatus::implemented |
| 1.74 | DGE-74 | timeslicesAndSnapshots | modelService; diagramAuthoring; memberEditor |  |  | no verification | SpecStatus::implemented |
| 1.74.1 | DGE-74.1 | addSnapshot | modelService (via DGE-74 timeslicesAndSnapshots); diagramAuthoring (via DGE-74 timeslicesAndSnapshots); memberEditor (via DGE-74 timeslicesAndSnapshots) |  |  | no verification | SpecStatus::implemented |
| 1.75 | DGE-75 | useCasePaletteItems | diagramAuthoring; behaviorEditor; diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.75.1 | DGE-75.1 | addActor | diagramAuthoring (via DGE-75 useCasePaletteItems); behaviorEditor (via DGE-75 useCasePaletteItems); diagramCustomEditor (via DGE-75 useCasePaletteItems) |  |  | no verification | SpecStatus::implemented |
| 1.76 | DGE-76 | lassoSelect | gestureEngine |  |  | no verification | SpecStatus::implemented |
| 1.76.1 | DGE-76.1 | intersectingNode | gestureEngine (via DGE-76 lassoSelect) |  |  | no verification | SpecStatus::implemented |
| 1.76.2 | DGE-76.2 | cancel | gestureEngine (via DGE-76 lassoSelect) |  |  | no verification | SpecStatus::implemented |
| 1.77 | DGE-77 | realPointerGestures | svgNotation; gestureReplayer |  |  | no verification | SpecStatus::implemented |
| 1.77.1 | DGE-77.1 | doubleClickRenames | svgNotation (via DGE-77 realPointerGestures); gestureReplayer (via DGE-77 realPointerGestures) |  |  | no verification | SpecStatus::implemented |
| 1.77.2 | DGE-77.2 | selectionReRender | svgNotation (via DGE-77 realPointerGestures); gestureReplayer (via DGE-77 realPointerGestures) |  |  | no verification | SpecStatus::implemented |
| 1.78 | DGE-78 | multiSelectWithModifiers | svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.78.1 | DGE-78.1 | ctrlClickOnAFreshDiagram | svgNotation (via DGE-78 multiSelectWithModifiers) |  |  | no verification | SpecStatus::implemented |
| 1.78.2 | DGE-78.2 | shiftClickOnATransition | svgNotation (via DGE-78 multiSelectWithModifiers) |  |  | no verification | SpecStatus::implemented |
| 1.79 | DGE-79 | quickConnectHandlesStayReachable | gestureEngine |  |  | no verification | SpecStatus::implemented |
| 1.79.1 | DGE-79.1 | hoverThenDrag | gestureEngine (via DGE-79 quickConnectHandlesStayReachable) |  |  | no verification | SpecStatus::implemented |
| 1.80 | DGE-80 | outsideClickConfirmsARoute | svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.80.1 | DGE-80.1 | clickOutsideThePartDef | svgNotation (via DGE-80 outsideClickConfirmsARoute) |  |  | no verification | SpecStatus::implemented |
| 1.81 | DGE-81 | contextMenuStaysVisible | diagramShell |  |  | no verification | SpecStatus::implemented |
| 1.81.1 | DGE-81.1 | nearTheBottomEdge | diagramShell (via DGE-81 contextMenuStaysVisible) |  |  | no verification | SpecStatus::implemented |
| 1.82 | DGE-82 | ctrlDragPinsANode | gestureEngine; diagramStyleEditor; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.82.1 | DGE-82.1 | pinByDrag | gestureEngine (via DGE-82 ctrlDragPinsANode); diagramStyleEditor (via DGE-82 ctrlDragPinsANode); svgNotation (via DGE-82 ctrlDragPinsANode) |  |  | no verification | SpecStatus::implemented |
| 1.83 | DGE-83 | connectionSnapPoints | gestureEngine; edgeRouter |  |  | no verification | SpecStatus::implemented |
| 1.83.1 | DGE-83.1 | lineMeetsTheOutline | gestureEngine (via DGE-83 connectionSnapPoints); edgeRouter (via DGE-83 connectionSnapPoints) |  |  | no verification | SpecStatus::implemented |
| 1.84 | DGE-84 | snapPointChoiceAndDragging | edgeRouter; gestureEngine |  |  | no verification | SpecStatus::implemented |
| 1.84.1 | DGE-84.1 | lineEndDrag | edgeRouter (via DGE-84 snapPointChoiceAndDragging); gestureEngine (via DGE-84 snapPointChoiceAndDragging) |  |  | no verification | SpecStatus::implemented |
| 1.84.2 | DGE-84.2 | useCaseEllipsesSideBySide | edgeRouter (via DGE-84 snapPointChoiceAndDragging); gestureEngine (via DGE-84 snapPointChoiceAndDragging) |  |  | no verification | SpecStatus::implemented |
| 1.84.3 | DGE-84.3 | decideNodeBranches | edgeRouter (via DGE-84 snapPointChoiceAndDragging); gestureEngine (via DGE-84 snapPointChoiceAndDragging) |  |  | no verification | SpecStatus::implemented |
| 1.84.4 | DGE-84.4 | dragADecideNode | edgeRouter (via DGE-84 snapPointChoiceAndDragging); gestureEngine (via DGE-84 snapPointChoiceAndDragging) |  |  | no verification | SpecStatus::implemented |
| 1.85 | DGE-85 | resetPositionOfATransition | diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.85.1 | DGE-85.1 | reset | diagramAuthoring (via DGE-85 resetPositionOfATransition) |  |  | no verification | SpecStatus::implemented |
| 1.86 | DGE-86 | lineHops | edgeRouter; svgNotation |  |  | no verification | SpecStatus::implemented |
| 1.86.1 | DGE-86.1 | perpendicularCrossing | edgeRouter (via DGE-86 lineHops); svgNotation (via DGE-86 lineHops) |  |  | no verification | SpecStatus::implemented |
| 1.86.2 | DGE-86.2 | hopsOff | edgeRouter (via DGE-86 lineHops); svgNotation (via DGE-86 lineHops) |  |  | no verification | SpecStatus::implemented |
| 1.87 | DGE-87 | layoutOrdersTargetsByCompartmentRows | structureLayout; edgeRouter |  |  | no verification | SpecStatus::implemented |
| 1.87.1 | DGE-87.1 | shuffledDeclarationOrder | structureLayout (via DGE-87 layoutOrdersTargetsByCompartmentRows); edgeRouter (via DGE-87 layoutOrdersTargetsByCompartmentRows) |  |  | no verification | SpecStatus::implemented |
| 1.88 | DGE-88 | openBudgetThroughTheServer | diagramCustomEditor; planClient; planService |  |  | no verification | SpecStatus::implemented |
| 1.88.1 | DGE-88.1 | r100NodeDiagram | diagramCustomEditor (via DGE-88 openBudgetThroughTheServer); planClient (via DGE-88 openBudgetThroughTheServer); planService (via DGE-88 openBudgetThroughTheServer) |  |  | no verification | SpecStatus::implemented |
| 1.89 | DGE-89 | diagramOpenTime | diagramCustomEditor; diagramViewModelBuilder |  |  | no verification | SpecStatus::implemented |
| 1.89.1 | DGE-89.1 | r20NodeDiagramWithNoStoredPositions | diagramCustomEditor (via DGE-89 diagramOpenTime); diagramViewModelBuilder (via DGE-89 diagramOpenTime) |  |  | no verification | SpecStatus::implemented |
| 1.89.2 | DGE-89.2 | r100NodeDiagram | diagramCustomEditor (via DGE-89 diagramOpenTime); diagramViewModelBuilder (via DGE-89 diagramOpenTime) |  |  | no verification | SpecStatus::implemented |
| 1.89.3 | DGE-89.3 | debugLogBreakdown | diagramCustomEditor (via DGE-89 diagramOpenTime); diagramViewModelBuilder (via DGE-89 diagramOpenTime) |  |  | no verification | SpecStatus::implemented |
| 1.90 | DGE-90 | quickHandleClickAndKeyboard | gestureEngine; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.90.1 | DGE-90.1 | keyboardChain | gestureEngine (via DGE-90 quickHandleClickAndKeyboard); diagramAuthoring (via DGE-90 quickHandleClickAndKeyboard) |  |  | no verification | SpecStatus::implemented |
| 1.91 | DGE-91 | sequenceViewQuickHandles | gestureEngine; diagramCustomEditor; behaviorEditor |  |  | no verification | SpecStatus::implemented |
| 1.91.1 | DGE-91.1 | messageToANewLifeline | gestureEngine (via DGE-91 sequenceViewQuickHandles); diagramCustomEditor (via DGE-91 sequenceViewQuickHandles); behaviorEditor (via DGE-91 sequenceViewQuickHandles) |  |  | no verification | SpecStatus::implemented |


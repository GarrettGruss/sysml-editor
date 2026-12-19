| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | AGT | agentIntegrationCapability | serverCommands (via children); workspaceHub (via children); mcpHttpServer (via children); reverseRequestHandler (via children); agentIntegrationAdapter (via children); channelPlanner (via children); toolRouter (via children); readToolHandlers (via children); lspRouter (via children); sourceGenerators (via children); tsToolHandlers (via children); diagramToolHandlers (via children); diagramAgentService (via children); imageExporter (via children); diagramCustomEditor (via children); serverModelClient (via children); treeProvider (via children); requirementsEditorPanel (via children); uiCommandRunner (via children); editToolHandlers (via children); toolDispatcher (via children); planEngine (via children); diagramSyncEditor (via children); requirementsToolHandlers (via children); requirementEditor (via children); behaviorEditor (via children); gestureReplayer (via children); requirementsDocumentView (via children); webviewHighlighter (via children); userActionRecorder (via children); connectionEditor (via children); findReplaceEngine (via children); refactorEditor (via children); toolHandlers (via children); ruleValidator (via children); diagramLintPublisher (via children); edgeRouter (via children); skills (via children); serverDiscovery (via children) [47 of 48 child requirements] |  |  | partly satisfied |  |
| 1.1 | AGT-01 | extensionHostedMCPServer | serverCommands; workspaceHub; mcpHttpServer; reverseRequestHandler |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | AGT-01.1 | externalAgentConnects | serverCommands (via AGT-01 extensionHostedMCPServer); workspaceHub (via AGT-01 extensionHostedMCPServer); mcpHttpServer (via AGT-01 extensionHostedMCPServer); reverseRequestHandler (via AGT-01 extensionHostedMCPServer) |  |  | no verification | SpecStatus::implemented |
| 1.1.2 | AGT-01.2 | discoveryInVSCode | serverCommands (via AGT-01 extensionHostedMCPServer); workspaceHub (via AGT-01 extensionHostedMCPServer); mcpHttpServer (via AGT-01 extensionHostedMCPServer); reverseRequestHandler (via AGT-01 extensionHostedMCPServer) |  |  | no verification | SpecStatus::implemented |
| 1.1.3 | AGT-01.3 | vsCodeNotRunning | serverCommands (via AGT-01 extensionHostedMCPServer); workspaceHub (via AGT-01 extensionHostedMCPServer); mcpHttpServer (via AGT-01 extensionHostedMCPServer); reverseRequestHandler (via AGT-01 extensionHostedMCPServer) |  |  | no verification | SpecStatus::implemented |
| 1.1.4 | AGT-01.4 | contractUnchanged | serverCommands (via AGT-01 extensionHostedMCPServer); workspaceHub (via AGT-01 extensionHostedMCPServer); mcpHttpServer (via AGT-01 extensionHostedMCPServer); reverseRequestHandler (via AGT-01 extensionHostedMCPServer) |  |  | no verification | SpecStatus::implemented |
| 1.2 | AGT-02 | vsCodeLanguageModelToolsChannel | agentIntegrationAdapter; channelPlanner; toolRouter |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | AGT-02.1 | inEditorAgentReadsAnElement | agentIntegrationAdapter (via AGT-02 vsCodeLanguageModelToolsChannel); channelPlanner (via AGT-02 vsCodeLanguageModelToolsChannel); toolRouter (via AGT-02 vsCodeLanguageModelToolsChannel) |  |  | no verification | SpecStatus::implemented |
| 1.2.2 | AGT-02.2 | unsavedBuffersVisible | agentIntegrationAdapter (via AGT-02 vsCodeLanguageModelToolsChannel); channelPlanner (via AGT-02 vsCodeLanguageModelToolsChannel); toolRouter (via AGT-02 vsCodeLanguageModelToolsChannel) |  |  | no verification | SpecStatus::implemented |
| 1.2.3 | AGT-02.3 | channelEquivalence | agentIntegrationAdapter (via AGT-02 vsCodeLanguageModelToolsChannel); channelPlanner (via AGT-02 vsCodeLanguageModelToolsChannel); toolRouter (via AGT-02 vsCodeLanguageModelToolsChannel) |  |  | no verification | SpecStatus::implemented |
| 1.3 | AGT-03 | readModelStructure | readToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | AGT-03.1 | inspectElement | readToolHandlers (via AGT-03 readModelStructure) |  |  | no verification | SpecStatus::implemented |
| 1.3.2 | AGT-03.2 | depthLimit | readToolHandlers (via AGT-03 readModelStructure) |  |  | no verification | SpecStatus::implemented |
| 1.4 | AGT-04 | validateModel | readToolHandlers; workspaceHub; lspRouter |  |  | no verification | SpecStatus::implemented |
| 1.4.1 | AGT-04.1 | agentChecksItsOwnEdit | readToolHandlers (via AGT-04 validateModel); workspaceHub (via AGT-04 validateModel); lspRouter (via AGT-04 validateModel) |  |  | no verification | SpecStatus::implemented |
| 1.4.2 | AGT-04.2 | unresolvedName | readToolHandlers (via AGT-04 validateModel); workspaceHub (via AGT-04 validateModel); lspRouter (via AGT-04 validateModel) |  |  | no verification | SpecStatus::implemented |
| 1.4.3 | AGT-04.3 | cleanModel | readToolHandlers (via AGT-04 validateModel); workspaceHub (via AGT-04 validateModel); lspRouter (via AGT-04 validateModel) |  |  | no verification | SpecStatus::implemented |
| 1.5 | AGT-05 | publishedToolContract | sourceGenerators; tsToolHandlers; mcpHttpServer; serverCommands |  |  | no verification | SpecStatus::implemented |
| 1.5.1 | AGT-05.1 | textResult | sourceGenerators (via AGT-05 publishedToolContract); tsToolHandlers (via AGT-05 publishedToolContract); mcpHttpServer (via AGT-05 publishedToolContract); serverCommands (via AGT-05 publishedToolContract) |  |  | no verification | SpecStatus::implemented |
| 1.5.2 | AGT-05.2 | errorResult | sourceGenerators (via AGT-05 publishedToolContract); tsToolHandlers (via AGT-05 publishedToolContract); mcpHttpServer (via AGT-05 publishedToolContract); serverCommands (via AGT-05 publishedToolContract) |  |  | no verification | SpecStatus::implemented |
| 1.5.3 | AGT-05.3 | resultsValidatedInTests | sourceGenerators (via AGT-05 publishedToolContract); tsToolHandlers (via AGT-05 publishedToolContract); mcpHttpServer (via AGT-05 publishedToolContract); serverCommands (via AGT-05 publishedToolContract) |  |  | no verification | SpecStatus::implemented |
| 1.5.4 | AGT-05.4 | structuredResult | sourceGenerators (via AGT-05 publishedToolContract); tsToolHandlers (via AGT-05 publishedToolContract); mcpHttpServer (via AGT-05 publishedToolContract); serverCommands (via AGT-05 publishedToolContract) |  |  | no verification | SpecStatus::implemented |
| 1.5.5 | AGT-05.5 | contractFileStale | sourceGenerators (via AGT-05 publishedToolContract); tsToolHandlers (via AGT-05 publishedToolContract); mcpHttpServer (via AGT-05 publishedToolContract); serverCommands (via AGT-05 publishedToolContract) |  |  | no verification | SpecStatus::implemented |
| 1.6 | AGT-06 | listDiagrams | diagramToolHandlers; diagramAgentService |  |  | no verification | SpecStatus::implemented |
| 1.6.1 | AGT-06.1 | list | diagramToolHandlers (via AGT-06 listDiagrams); diagramAgentService (via AGT-06 listDiagrams) |  |  | no verification | SpecStatus::implemented |
| 1.7 | AGT-07 | readDiagramAsStructureAndImage | diagramToolHandlers; diagramAgentService; imageExporter |  |  | no verification | SpecStatus::implemented |
| 1.7.1 | AGT-07.1 | readWithImage | diagramToolHandlers (via AGT-07 readDiagramAsStructureAndImage); diagramAgentService (via AGT-07 readDiagramAsStructureAndImage); imageExporter (via AGT-07 readDiagramAsStructureAndImage) |  |  | no verification | SpecStatus::implemented |
| 1.7.2 | AGT-07.2 | diagramNotOpen | diagramToolHandlers (via AGT-07 readDiagramAsStructureAndImage); diagramAgentService (via AGT-07 readDiagramAsStructureAndImage); imageExporter (via AGT-07 readDiagramAsStructureAndImage) |  |  | no verification | SpecStatus::implemented |
| 1.7.3 | AGT-07.3 | readWithoutImage | diagramToolHandlers (via AGT-07 readDiagramAsStructureAndImage); diagramAgentService (via AGT-07 readDiagramAsStructureAndImage); imageExporter (via AGT-07 readDiagramAsStructureAndImage) |  |  | no verification | SpecStatus::implemented |
| 1.7.4 | AGT-07.4 | imageThroughLanguageModelTools | diagramToolHandlers (via AGT-07 readDiagramAsStructureAndImage); diagramAgentService (via AGT-07 readDiagramAsStructureAndImage); imageExporter (via AGT-07 readDiagramAsStructureAndImage) |  |  | no verification | SpecStatus::implemented |
| 1.8 | AGT-08 | generateDiagrams | diagramToolHandlers; tsToolHandlers; diagramAgentService |  |  | no verification | SpecStatus::implemented |
| 1.8.1 | AGT-08.1 | generateGeneralView | diagramToolHandlers (via AGT-08 generateDiagrams); tsToolHandlers (via AGT-08 generateDiagrams); diagramAgentService (via AGT-08 generateDiagrams) |  |  | no verification | SpecStatus::implemented |
| 1.9 | AGT-09 | editDiagramContents | diagramToolHandlers; tsToolHandlers; diagramAgentService |  |  | no verification | SpecStatus::implemented |
| 1.9.1 | AGT-09.1 | removeFromDiagram | diagramToolHandlers (via AGT-09 editDiagramContents); tsToolHandlers (via AGT-09 editDiagramContents); diagramAgentService (via AGT-09 editDiagramContents) |  |  | no verification | SpecStatus::implemented |
| 1.10 | AGT-10 | agentDiagramEditsApplyDirectlyAndAreUndoable | diagramAgentService; diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.10.1 | AGT-10.1 | userUndoesAgentChange | diagramAgentService (via AGT-10 agentDiagramEditsApplyDirectlyAndAreUndoable); diagramCustomEditor (via AGT-10 agentDiagramEditsApplyDirectlyAndAreUndoable) |  |  | no verification | SpecStatus::implemented |
| 1.10.2 | AGT-10.2 | openDiagramStaysUnsaved | diagramAgentService (via AGT-10 agentDiagramEditsApplyDirectlyAndAreUndoable); diagramCustomEditor (via AGT-10 agentDiagramEditsApplyDirectlyAndAreUndoable) |  |  | no verification | SpecStatus::implemented |
| 1.10.3 | AGT-10.3 | diagramNotOpen | diagramAgentService (via AGT-10 agentDiagramEditsApplyDirectlyAndAreUndoable); diagramCustomEditor (via AGT-10 agentDiagramEditsApplyDirectlyAndAreUndoable) |  |  | no verification | SpecStatus::implemented |
| 1.11 | AGT-11 | liveViewsReflectAgentEdits | serverModelClient; treeProvider; requirementsEditorPanel; diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.11.1 | AGT-11.1 | diagramOpenDuringAgentEdit | serverModelClient (via AGT-11 liveViewsReflectAgentEdits); treeProvider (via AGT-11 liveViewsReflectAgentEdits); requirementsEditorPanel (via AGT-11 liveViewsReflectAgentEdits); diagramCustomEditor (via AGT-11 liveViewsReflectAgentEdits) |  |  | no verification | SpecStatus::implemented |
| 1.12 | AGT-12 | readWhatTheUserIsLookingAt | tsToolHandlers; uiCommandRunner |  |  | no verification | SpecStatus::implemented |
| 1.12.1 | AGT-12.1 | elementIdentification | tsToolHandlers (via AGT-12 readWhatTheUserIsLookingAt); uiCommandRunner (via AGT-12 readWhatTheUserIsLookingAt) |  |  | no verification | SpecStatus::implemented |
| 1.12.2 | AGT-12.2 | pointerOverANode | tsToolHandlers (via AGT-12 readWhatTheUserIsLookingAt); uiCommandRunner (via AGT-12 readWhatTheUserIsLookingAt) |  |  | no verification | SpecStatus::implemented |
| 1.12.3 | AGT-12.3 | pointerOverALine | tsToolHandlers (via AGT-12 readWhatTheUserIsLookingAt); uiCommandRunner (via AGT-12 readWhatTheUserIsLookingAt) |  |  | no verification | SpecStatus::implemented |
| 1.12.4 | AGT-12.4 | pointerOutsideTheDiagram | tsToolHandlers (via AGT-12 readWhatTheUserIsLookingAt); uiCommandRunner (via AGT-12 readWhatTheUserIsLookingAt) |  |  | no verification | SpecStatus::implemented |
| 1.12.5 | AGT-12.5 | theUserIsInTheChat | tsToolHandlers (via AGT-12 readWhatTheUserIsLookingAt); uiCommandRunner (via AGT-12 readWhatTheUserIsLookingAt) |  |  | no verification | SpecStatus::implemented |
| 1.12.6 | AGT-12.6 | noDiagramActive | tsToolHandlers (via AGT-12 readWhatTheUserIsLookingAt); uiCommandRunner (via AGT-12 readWhatTheUserIsLookingAt) |  |  | no verification | SpecStatus::implemented |
| 1.13 | AGT-13 | behaviorParityWithTheGUI | editToolHandlers; toolDispatcher; planEngine; diagramSyncEditor |  |  | no verification | SpecStatus::implemented |
| 1.13.1 | AGT-13.1 | agentAddsAPart | editToolHandlers (via AGT-13 behaviorParityWithTheGUI); toolDispatcher (via AGT-13 behaviorParityWithTheGUI); planEngine (via AGT-13 behaviorParityWithTheGUI); diagramSyncEditor (via AGT-13 behaviorParityWithTheGUI) |  |  | no verification | SpecStatus::implemented |
| 1.14 | AGT-14 | editTheModel | editToolHandlers; toolDispatcher |  |  | no verification | SpecStatus::implemented |
| 1.14.1 | AGT-14.1 | createAndPlace | editToolHandlers (via AGT-14 editTheModel); toolDispatcher (via AGT-14 editTheModel) |  |  | no verification | SpecStatus::implemented |
| 1.14.2 | AGT-14.2 | deleteVersusRemove | editToolHandlers (via AGT-14 editTheModel); toolDispatcher (via AGT-14 editTheModel) |  |  | no verification | SpecStatus::implemented |
| 1.15 | AGT-15 | readRequirementsDocument | requirementsToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.15.1 | AGT-15.1 | agentReadsSpecification | requirementsToolHandlers (via AGT-15 readRequirementsDocument) |  |  | no verification | SpecStatus::implemented |
| 1.16 | AGT-16 | editRequirements | requirementsToolHandlers; editToolHandlers; requirementEditor |  |  | no verification | SpecStatus::implemented |
| 1.16.1 | AGT-16.1 | agentAddsDerivation | requirementsToolHandlers (via AGT-16 editRequirements); editToolHandlers (via AGT-16 editRequirements); requirementEditor (via AGT-16 editRequirements) |  |  | no verification | SpecStatus::implemented |
| 1.17 | AGT-17 | agentToolsCoverBehaviourDiagrams | diagramToolHandlers; diagramAgentService |  |  | no verification | SpecStatus::implemented |
| 1.17.1 | AGT-17.1 | generateAStateDiagram | diagramToolHandlers (via AGT-17 agentToolsCoverBehaviourDiagrams); diagramAgentService (via AGT-17 agentToolsCoverBehaviourDiagrams) |  |  | no verification | SpecStatus::implemented |
| 1.18 | AGT-18 | agentToolsEditBehaviour | editToolHandlers; behaviorEditor |  |  | no verification | SpecStatus::implemented |
| 1.18.1 | AGT-18.1 | agentAddsATransition | editToolHandlers (via AGT-18 agentToolsEditBehaviour); behaviorEditor (via AGT-18 agentToolsEditBehaviour) |  |  | no verification | SpecStatus::implemented |
| 1.19 | AGT-19 | featureDirectionInReadTools | readToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.19.1 | AGT-19.1 | readADirectedFeature | readToolHandlers (via AGT-19 featureDirectionInReadTools) |  |  | no verification | SpecStatus::implemented |
| 1.20 | AGT-20 | readVerificationMatrixTool | requirementsToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.20.1 | AGT-20.1 | readAMatrix | requirementsToolHandlers (via AGT-20 readVerificationMatrixTool) |  |  | no verification | SpecStatus::implemented |
| 1.21 | AGT-21 | imageFormatAndAspectTools | diagramToolHandlers; diagramAgentService; tsToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.21.1 | AGT-21.1 | svgImage | diagramToolHandlers (via AGT-21 imageFormatAndAspectTools); diagramAgentService (via AGT-21 imageFormatAndAspectTools); tsToolHandlers (via AGT-21 imageFormatAndAspectTools) |  |  | no verification | SpecStatus::implemented |
| 1.21.2 | AGT-21.2 | untrustedWorkspace | diagramToolHandlers (via AGT-21 imageFormatAndAspectTools); diagramAgentService (via AGT-21 imageFormatAndAspectTools); tsToolHandlers (via AGT-21 imageFormatAndAspectTools) |  |  | no verification | SpecStatus::implemented |
| 1.22 | AGT-22 | uiControlGate | uiCommandRunner; tsToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.22.1 | AGT-22.1 | settingOff | uiCommandRunner (via AGT-22 uiControlGate); tsToolHandlers (via AGT-22 uiControlGate) |  |  | no verification | SpecStatus::implemented |
| 1.22.2 | AGT-22.2 | workspaceSettingIgnored | uiCommandRunner (via AGT-22 uiControlGate); tsToolHandlers (via AGT-22 uiControlGate) |  |  | no verification | SpecStatus::implemented |
| 1.22.3 | AGT-22.3 | untrustedWorkspace | uiCommandRunner (via AGT-22 uiControlGate); tsToolHandlers (via AGT-22 uiControlGate) |  |  | no verification | SpecStatus::implemented |
| 1.22.4 | AGT-22.4 | actionLogged | uiCommandRunner (via AGT-22 uiControlGate); tsToolHandlers (via AGT-22 uiControlGate) |  |  | no verification | SpecStatus::implemented |
| 1.23 | AGT-23 | allowlistedEditorCommands | tsToolHandlers; uiCommandRunner |  |  | no verification | SpecStatus::implemented |
| 1.23.1 | AGT-23.1 | allowedCommand | tsToolHandlers (via AGT-23 allowlistedEditorCommands); uiCommandRunner (via AGT-23 allowlistedEditorCommands) |  |  | no verification | SpecStatus::implemented |
| 1.23.2 | AGT-23.2 | deleteConfirmation | tsToolHandlers (via AGT-23 allowlistedEditorCommands); uiCommandRunner (via AGT-23 allowlistedEditorCommands) |  |  | no verification | SpecStatus::implemented |
| 1.23.3 | AGT-23.3 | unlistedCommand | tsToolHandlers (via AGT-23 allowlistedEditorCommands); uiCommandRunner (via AGT-23 allowlistedEditorCommands) |  |  | no verification | SpecStatus::implemented |
| 1.23.4 | AGT-23.4 | pathOutsideTheWorkspace | tsToolHandlers (via AGT-23 allowlistedEditorCommands); uiCommandRunner (via AGT-23 allowlistedEditorCommands) |  |  | no verification | SpecStatus::implemented |
| 1.24 | AGT-24 | diagramWebviewActions | tsToolHandlers; gestureReplayer |  |  | no verification | SpecStatus::implemented |
| 1.24.1 | AGT-24.1 | contextMenuListedAndClicked | tsToolHandlers (via AGT-24 diagramWebviewActions); gestureReplayer (via AGT-24 diagramWebviewActions) |  |  | no verification | SpecStatus::implemented |
| 1.24.2 | AGT-24.2 | multiSelectAndAlign | tsToolHandlers (via AGT-24 diagramWebviewActions); gestureReplayer (via AGT-24 diagramWebviewActions) |  |  | no verification | SpecStatus::implemented |
| 1.24.3 | AGT-24.3 | copyAndPasteAcrossDiagrams | tsToolHandlers (via AGT-24 diagramWebviewActions); gestureReplayer (via AGT-24 diagramWebviewActions) |  |  | no verification | SpecStatus::implemented |
| 1.25 | AGT-25 | requirementsEditorActions | tsToolHandlers; gestureReplayer; requirementsEditorPanel; requirementsDocumentView |  |  | no verification | SpecStatus::implemented |
| 1.25.1 | AGT-25.1 | switchView | tsToolHandlers (via AGT-25 requirementsEditorActions); gestureReplayer (via AGT-25 requirementsEditorActions); requirementsEditorPanel (via AGT-25 requirementsEditorActions); requirementsDocumentView (via AGT-25 requirementsEditorActions) |  |  | no verification | SpecStatus::implemented |
| 1.25.2 | AGT-25.2 | reorder | tsToolHandlers (via AGT-25 requirementsEditorActions); gestureReplayer (via AGT-25 requirementsEditorActions); requirementsEditorPanel (via AGT-25 requirementsEditorActions); requirementsDocumentView (via AGT-25 requirementsEditorActions) |  |  | no verification | SpecStatus::implemented |
| 1.26 | AGT-26 | treeActions | tsToolHandlers; uiCommandRunner; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.26.1 | AGT-26.1 | contextCommand | tsToolHandlers (via AGT-26 treeActions); uiCommandRunner (via AGT-26 treeActions); treeProvider (via AGT-26 treeActions) |  |  | no verification | SpecStatus::implemented |
| 1.26.2 | AGT-26.2 | commandNotOffered | tsToolHandlers (via AGT-26 treeActions); uiCommandRunner (via AGT-26 treeActions); treeProvider (via AGT-26 treeActions) |  |  | no verification | SpecStatus::implemented |
| 1.27 | AGT-27 | answeringPrompts | tsToolHandlers; uiCommandRunner |  |  | no verification | SpecStatus::implemented |
| 1.27.1 | AGT-27.1 | inputValidation | tsToolHandlers (via AGT-27 answeringPrompts); uiCommandRunner (via AGT-27 answeringPrompts) |  |  | no verification | SpecStatus::implemented |
| 1.27.2 | AGT-27.2 | pickByLabel | tsToolHandlers (via AGT-27 answeringPrompts); uiCommandRunner (via AGT-27 answeringPrompts) |  |  | no verification | SpecStatus::implemented |
| 1.28 | AGT-28 | uiStateObservation | tsToolHandlers; uiCommandRunner |  |  | no verification | SpecStatus::implemented |
| 1.28.1 | AGT-28.1 | messageObserved | tsToolHandlers (via AGT-28 uiStateObservation); uiCommandRunner (via AGT-28 uiStateObservation) |  |  | no verification | SpecStatus::implemented |
| 1.28.2 | AGT-28.2 | undoLabel | tsToolHandlers (via AGT-28 uiStateObservation); uiCommandRunner (via AGT-28 uiStateObservation) |  |  | no verification | SpecStatus::implemented |
| 1.29 | AGT-29 | webviewScreenshots | uiCommandRunner; diagramCustomEditor; requirementsEditorPanel |  |  | no verification | SpecStatus::implemented |
| 1.29.1 | AGT-29.1 | legendVisible | uiCommandRunner (via AGT-29 webviewScreenshots); diagramCustomEditor (via AGT-29 webviewScreenshots); requirementsEditorPanel (via AGT-29 webviewScreenshots) |  |  | no verification | SpecStatus::implemented |
| 1.30 | AGT-30 | agentTestabilityCoverage |  |  |  | not satisfied | SpecStatus::outOfScope |
| 1.30.1 | AGT-30.1 | coverageMet |  |  |  | not satisfied | SpecStatus::outOfScope |
| 1.30.2 | AGT-30.2 | rerun |  |  |  | not satisfied | SpecStatus::outOfScope |
| 1.31 | AGT-31 | tutorGate | uiCommandRunner; tsToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.31.1 | AGT-31.1 | tutorOnControlOff | uiCommandRunner (via AGT-31 tutorGate); tsToolHandlers (via AGT-31 tutorGate) |  |  | no verification | SpecStatus::implemented |
| 1.31.2 | AGT-31.2 | workspaceSettingIgnored | uiCommandRunner (via AGT-31 tutorGate); tsToolHandlers (via AGT-31 tutorGate) |  |  | no verification | SpecStatus::implemented |
| 1.31.3 | AGT-31.3 | untrustedWorkspace | uiCommandRunner (via AGT-31 tutorGate); tsToolHandlers (via AGT-31 tutorGate) |  |  | no verification | SpecStatus::implemented |
| 1.31.4 | AGT-31.4 | callLogged | uiCommandRunner (via AGT-31 tutorGate); tsToolHandlers (via AGT-31 tutorGate) |  |  | no verification | SpecStatus::implemented |
| 1.32 | AGT-32 | highlightATarget | webviewHighlighter; uiCommandRunner; tsToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.32.1 | AGT-32.1 | webviewTarget | webviewHighlighter (via AGT-32 highlightATarget); uiCommandRunner (via AGT-32 highlightATarget); tsToolHandlers (via AGT-32 highlightATarget) |  |  | no verification | SpecStatus::implemented |
| 1.32.2 | AGT-32.2 | vsCodeChromeTarget | webviewHighlighter (via AGT-32 highlightATarget); uiCommandRunner (via AGT-32 highlightATarget); tsToolHandlers (via AGT-32 highlightATarget) |  |  | no verification | SpecStatus::implemented |
| 1.32.3 | AGT-32.3 | unknownTarget | webviewHighlighter (via AGT-32 highlightATarget); uiCommandRunner (via AGT-32 highlightATarget); tsToolHandlers (via AGT-32 highlightATarget) |  |  | no verification | SpecStatus::implemented |
| 1.33 | AGT-33 | vsCodeChromeTargets | uiCommandRunner; tsToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.33.1 | AGT-33.1 | chromeTarget | uiCommandRunner (via AGT-33 vsCodeChromeTargets); tsToolHandlers (via AGT-33 vsCodeChromeTargets) |  |  | no verification | SpecStatus::implemented |
| 1.34 | AGT-34 | calloutTextIsUntrusted | webviewHighlighter; tsToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.34.1 | AGT-34.1 | markupInCallout | webviewHighlighter (via AGT-34 calloutTextIsUntrusted); tsToolHandlers (via AGT-34 calloutTextIsUntrusted) |  |  | no verification | SpecStatus::implemented |
| 1.35 | AGT-35 | waitForTheUser | uiCommandRunner; userActionRecorder; tsToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.35.1 | AGT-35.1 | userActs | uiCommandRunner (via AGT-35 waitForTheUser); userActionRecorder (via AGT-35 waitForTheUser); tsToolHandlers (via AGT-35 waitForTheUser) |  |  | no verification | SpecStatus::implemented |
| 1.35.2 | AGT-35.2 | timeout | uiCommandRunner (via AGT-35 waitForTheUser); userActionRecorder (via AGT-35 waitForTheUser); tsToolHandlers (via AGT-35 waitForTheUser) |  |  | no verification | SpecStatus::implemented |
| 1.35.3 | AGT-35.3 | agentActionNotReported | uiCommandRunner (via AGT-35 waitForTheUser); userActionRecorder (via AGT-35 waitForTheUser); tsToolHandlers (via AGT-35 waitForTheUser) |  |  | no verification | SpecStatus::implemented |
| 1.36 | AGT-36 | relationshipKindsQuery | readToolHandlers; connectionEditor |  |  | no verification | SpecStatus::implemented |
| 1.36.1 | AGT-36.1 | queryAPair | readToolHandlers (via AGT-36 relationshipKindsQuery); connectionEditor (via AGT-36 relationshipKindsQuery) |  |  | no verification | SpecStatus::implemented |
| 1.37 | AGT-37 | findAndReplaceTool | editToolHandlers; findReplaceEngine |  |  | no verification | SpecStatus::implemented |
| 1.37.1 | AGT-37.1 | previewThenApply | editToolHandlers (via AGT-37 findAndReplaceTool); findReplaceEngine (via AGT-37 findAndReplaceTool) |  |  | no verification | SpecStatus::implemented |
| 1.38 | AGT-38 | redefineTool | editToolHandlers; refactorEditor |  |  | no verification | SpecStatus::implemented |
| 1.38.1 | AGT-38.1 | redefineThroughTheTool | editToolHandlers (via AGT-38 redefineTool); refactorEditor (via AGT-38 redefineTool) |  |  | no verification | SpecStatus::implemented |
| 1.39 | AGT-39 | elementReadReportsRelationshipsAndInheritedFeatures | readToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.39.1 | AGT-39.1 | readAUsage | readToolHandlers (via AGT-39 elementReadReportsRelationshipsAndInheritedFeatures) |  |  | no verification | SpecStatus::implemented |
| 1.40 | AGT-40 | toolsForParityFeatures | toolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.40.1 | AGT-40.1 | duplicateByTool | toolHandlers (via AGT-40 toolsForParityFeatures) |  |  | no verification | SpecStatus::implemented |
| 1.41 | AGT-41 | validationReportsRules | readToolHandlers; ruleValidator |  |  | no verification | SpecStatus::implemented |
| 1.41.1 | AGT-41.1 | ruleDiagnostic | readToolHandlers (via AGT-41 validationReportsRules); ruleValidator (via AGT-41 validationReportsRules) |  |  | no verification | SpecStatus::implemented |
| 1.42 | AGT-42 | useCaseTools | editToolHandlers; behaviorEditor; connectionEditor |  |  | no verification | SpecStatus::implemented |
| 1.42.1 | AGT-42.1 | includeCase | editToolHandlers (via AGT-42 useCaseTools); behaviorEditor (via AGT-42 useCaseTools); connectionEditor (via AGT-42 useCaseTools) |  |  | no verification | SpecStatus::implemented |
| 1.43 | AGT-43 | editorContextReportsEverySelection | tsToolHandlers; uiCommandRunner |  |  | no verification | SpecStatus::implemented |
| 1.43.1 | AGT-43.1 | treeSelection | tsToolHandlers (via AGT-43 editorContextReportsEverySelection); uiCommandRunner (via AGT-43 editorContextReportsEverySelection) |  |  | no verification | SpecStatus::implemented |
| 1.43.2 | AGT-43.2 | textSelection | tsToolHandlers (via AGT-43 editorContextReportsEverySelection); uiCommandRunner (via AGT-43 editorContextReportsEverySelection) |  |  | no verification | SpecStatus::implemented |
| 1.44 | AGT-44 | crossingsInValidation | diagramLintPublisher; diagramCustomEditor; edgeRouter; diagramAgentService |  |  | no verification | SpecStatus::implemented |
| 1.44.1 | AGT-44.1 | crossingWarning | diagramLintPublisher (via AGT-44 crossingsInValidation); diagramCustomEditor (via AGT-44 crossingsInValidation); edgeRouter (via AGT-44 crossingsInValidation); diagramAgentService (via AGT-44 crossingsInValidation) |  |  | no verification | SpecStatus::implemented |
| 1.44.2 | AGT-44.2 | closedDiagram | diagramLintPublisher (via AGT-44 crossingsInValidation); diagramCustomEditor (via AGT-44 crossingsInValidation); edgeRouter (via AGT-44 crossingsInValidation); diagramAgentService (via AGT-44 crossingsInValidation) |  |  | no verification | SpecStatus::implemented |
| 1.45 | AGT-45 | driverGesturesSendTheRealSequence | gestureReplayer |  |  | no verification | SpecStatus::implemented |
| 1.45.1 | AGT-45.1 | agentDoubleClick | gestureReplayer (via AGT-45 driverGesturesSendTheRealSequence) |  |  | no verification | SpecStatus::implemented |
| 1.46 | AGT-46 | cliFirstForModelWork | skills; toolDispatcher; serverCommands |  |  | no verification | SpecStatus::implemented |
| 1.46.1 | AGT-46.1 | guideTopic | skills (via AGT-46 cliFirstForModelWork); toolDispatcher (via AGT-46 cliFirstForModelWork); serverCommands (via AGT-46 cliFirstForModelWork) |  |  | no verification | SpecStatus::implemented |
| 1.46.2 | AGT-46.2 | agentWithoutAShell | skills (via AGT-46 cliFirstForModelWork); toolDispatcher (via AGT-46 cliFirstForModelWork); serverCommands (via AGT-46 cliFirstForModelWork) |  |  | no verification | SpecStatus::implemented |
| 1.47 | AGT-47 | discoveryNeverGuesses | serverDiscovery; serverCommands |  |  | no verification | SpecStatus::implemented |
| 1.47.1 | AGT-47.1 | issue453 | serverDiscovery (via AGT-47 discoveryNeverGuesses); serverCommands (via AGT-47 discoveryNeverGuesses) |  |  | no verification | SpecStatus::implemented |
| 1.47.2 | AGT-47.2 | devHostChosen | serverDiscovery (via AGT-47 discoveryNeverGuesses); serverCommands (via AGT-47 discoveryNeverGuesses) |  |  | no verification | SpecStatus::implemented |
| 1.48 | AGT-48 | textFirstServerInstructions | skills; mcpHttpServer |  |  | no verification | SpecStatus::implemented |
| 1.48.1 | AGT-48.1 | instructionsRead | skills (via AGT-48 textFirstServerInstructions); mcpHttpServer (via AGT-48 textFirstServerInstructions) |  |  | no verification | SpecStatus::implemented |


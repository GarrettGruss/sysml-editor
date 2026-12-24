_Exported from package `ReqAgentIntegration` on 2026-12-24T15:21:44Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | AGI | AgentIntegrationCapability | RustCore; McpServer; ExtensionHost; DiagramWebview |  |  | no verification |
| 1.1 | AGI-01 | ExtensionHostedMCPServer | SysmlMcpCommand; SocketHub; NodeBridge |  |  | no verification |
| 1.1.1 | AGI-01.1 | ExternalAgentConnects | SysmlMcpCommand (via AGI-01 ExtensionHostedMCPServer); SocketHub (via AGI-01 ExtensionHostedMCPServer); NodeBridge (via AGI-01 ExtensionHostedMCPServer) |  |  | no verification |
| 1.1.2 | AGI-01.2 | DiscoveryInVSCode | SysmlMcpCommand (via AGI-01 ExtensionHostedMCPServer); SocketHub (via AGI-01 ExtensionHostedMCPServer); NodeBridge (via AGI-01 ExtensionHostedMCPServer) |  |  | no verification |
| 1.1.3 | AGI-01.3 | VSCodeNotRunning | SysmlMcpCommand (via AGI-01 ExtensionHostedMCPServer); SocketHub (via AGI-01 ExtensionHostedMCPServer); NodeBridge (via AGI-01 ExtensionHostedMCPServer) |  |  | no verification |
| 1.1.4 | AGI-01.4 | ContractUnchanged | SysmlMcpCommand (via AGI-01 ExtensionHostedMCPServer); SocketHub (via AGI-01 ExtensionHostedMCPServer); NodeBridge (via AGI-01 ExtensionHostedMCPServer) |  |  | no verification |
| 1.2 | AGI-02 | VSCodeLanguageModelToolsChannel | AgentChannelHost; AgentTools |  |  | no verification |
| 1.2.1 | AGI-02.1 | InEditorAgentReadsAnElement | AgentChannelHost (via AGI-02 VSCodeLanguageModelToolsChannel); AgentTools (via AGI-02 VSCodeLanguageModelToolsChannel) |  |  | no verification |
| 1.2.2 | AGI-02.2 | UnsavedBuffersVisible | AgentChannelHost (via AGI-02 VSCodeLanguageModelToolsChannel); AgentTools (via AGI-02 VSCodeLanguageModelToolsChannel) |  |  | no verification |
| 1.2.3 | AGI-02.3 | ChannelEquivalence | AgentChannelHost (via AGI-02 VSCodeLanguageModelToolsChannel); AgentTools (via AGI-02 VSCodeLanguageModelToolsChannel) |  |  | no verification |
| 1.3 | AGI-03 | ReadModelStructure | ToolDispatch |  |  | no verification |
| 1.3.1 | AGI-03.1 | InspectElement | ToolDispatch (via AGI-03 ReadModelStructure) |  |  | no verification |
| 1.3.2 | AGI-03.2 | DepthLimit | ToolDispatch (via AGI-03 ReadModelStructure) |  |  | no verification |
| 1.4 | AGI-04 | ValidateModel | ToolDispatch; SocketHub |  |  | no verification |
| 1.4.1 | AGI-04.1 | AgentChecksItsOwnEdit | ToolDispatch (via AGI-04 ValidateModel); SocketHub (via AGI-04 ValidateModel) |  |  | no verification |
| 1.4.2 | AGI-04.2 | UnresolvedName | ToolDispatch (via AGI-04 ValidateModel); SocketHub (via AGI-04 ValidateModel) |  |  | no verification |
| 1.4.3 | AGI-04.3 | CleanModel | ToolDispatch (via AGI-04 ValidateModel); SocketHub (via AGI-04 ValidateModel) |  |  | no verification |
| 1.5 | AGI-05 | PublishedToolContract | AgentTools; ToolDispatch |  |  | no verification |
| 1.5.1 | AGI-05.1 | TextResult | AgentTools (via AGI-05 PublishedToolContract); ToolDispatch (via AGI-05 PublishedToolContract) |  |  | no verification |
| 1.5.2 | AGI-05.2 | ErrorResult | AgentTools (via AGI-05 PublishedToolContract); ToolDispatch (via AGI-05 PublishedToolContract) |  |  | no verification |
| 1.5.3 | AGI-05.3 | ResultsValidatedInTests | AgentTools (via AGI-05 PublishedToolContract); ToolDispatch (via AGI-05 PublishedToolContract) |  |  | no verification |
| 1.5.4 | AGI-05.4 | StructuredResult | AgentTools (via AGI-05 PublishedToolContract); ToolDispatch (via AGI-05 PublishedToolContract) |  |  | no verification |
| 1.5.5 | AGI-05.5 | ContractFileStale | AgentTools (via AGI-05 PublishedToolContract); ToolDispatch (via AGI-05 PublishedToolContract) |  |  | no verification |
| 1.6 | AGI-06 | ListDiagrams | DiagramTools |  |  | no verification |
| 1.6.1 | AGI-06.1 | List | DiagramTools (via AGI-06 ListDiagrams) |  |  | no verification |
| 1.7 | AGI-07 | ReadDiagramAsStructureAndImage | DiagramTools; DiagramAgentService |  |  | no verification |
| 1.7.1 | AGI-07.1 | ReadWithImage | DiagramTools (via AGI-07 ReadDiagramAsStructureAndImage); DiagramAgentService (via AGI-07 ReadDiagramAsStructureAndImage) |  |  | no verification |
| 1.7.2 | AGI-07.2 | DiagramNotOpen | DiagramTools (via AGI-07 ReadDiagramAsStructureAndImage); DiagramAgentService (via AGI-07 ReadDiagramAsStructureAndImage) |  |  | no verification |
| 1.7.3 | AGI-07.3 | ReadWithoutImage | DiagramTools (via AGI-07 ReadDiagramAsStructureAndImage); DiagramAgentService (via AGI-07 ReadDiagramAsStructureAndImage) |  |  | no verification |
| 1.7.4 | AGI-07.4 | ImageThroughLanguageModelTools | DiagramTools (via AGI-07 ReadDiagramAsStructureAndImage); DiagramAgentService (via AGI-07 ReadDiagramAsStructureAndImage) |  |  | no verification |
| 1.8 | AGI-08 | GenerateDiagrams | DiagramTools |  |  | no verification |
| 1.8.1 | AGI-08.1 | GenerateGeneralView | DiagramTools (via AGI-08 GenerateDiagrams) |  |  | no verification |
| 1.9 | AGI-09 | EditDiagramContents | DiagramTools; DiagramAgentService |  |  | no verification |
| 1.9.1 | AGI-09.1 | RemoveFromDiagram | DiagramTools (via AGI-09 EditDiagramContents); DiagramAgentService (via AGI-09 EditDiagramContents) |  |  | no verification |
| 1.10 | AGI-10 | AgentDiagramEditsApplyDirectlyAndAreUndoable | DiagramAgentService; DiagramTools |  |  | no verification |
| 1.10.1 | AGI-10.1 | UserUndoesAgentChange | DiagramAgentService (via AGI-10 AgentDiagramEditsApplyDirectlyAndAreUndoable); DiagramTools (via AGI-10 AgentDiagramEditsApplyDirectlyAndAreUndoable) |  |  | no verification |
| 1.10.2 | AGI-10.2 | OpenDiagramStaysUnsaved | DiagramAgentService (via AGI-10 AgentDiagramEditsApplyDirectlyAndAreUndoable); DiagramTools (via AGI-10 AgentDiagramEditsApplyDirectlyAndAreUndoable) |  |  | no verification |
| 1.10.3 | AGI-10.3 | DiagramNotOpen | DiagramAgentService (via AGI-10 AgentDiagramEditsApplyDirectlyAndAreUndoable); DiagramTools (via AGI-10 AgentDiagramEditsApplyDirectlyAndAreUndoable) |  |  | no verification |
| 1.11 | AGI-11 | LiveViewsReflectAgentEdits | ModelMirror; ModelTreeView; RequirementsHost; DiagramState |  |  | no verification |
| 1.11.1 | AGI-11.1 | DiagramOpenDuringAgentEdit | ModelMirror (via AGI-11 LiveViewsReflectAgentEdits); ModelTreeView (via AGI-11 LiveViewsReflectAgentEdits); RequirementsHost (via AGI-11 LiveViewsReflectAgentEdits); DiagramState (via AGI-11 LiveViewsReflectAgentEdits) |  |  | no verification |
| 1.12 | AGI-12 | ReadWhatTheUserIsLookingAt | AgentTools; DiagramAgentService |  |  | no verification |
| 1.12.1 | AGI-12.1 | ElementIdentification | AgentTools (via AGI-12 ReadWhatTheUserIsLookingAt); DiagramAgentService (via AGI-12 ReadWhatTheUserIsLookingAt) |  |  | no verification |
| 1.12.2 | AGI-12.2 | PointerOverANode | AgentTools (via AGI-12 ReadWhatTheUserIsLookingAt); DiagramAgentService (via AGI-12 ReadWhatTheUserIsLookingAt) |  |  | no verification |
| 1.12.3 | AGI-12.3 | PointerOverALine | AgentTools (via AGI-12 ReadWhatTheUserIsLookingAt); DiagramAgentService (via AGI-12 ReadWhatTheUserIsLookingAt) |  |  | no verification |
| 1.12.4 | AGI-12.4 | PointerOutsideTheDiagram | AgentTools (via AGI-12 ReadWhatTheUserIsLookingAt); DiagramAgentService (via AGI-12 ReadWhatTheUserIsLookingAt) |  |  | no verification |
| 1.12.5 | AGI-12.5 | TheUserIsInTheChat | AgentTools (via AGI-12 ReadWhatTheUserIsLookingAt); DiagramAgentService (via AGI-12 ReadWhatTheUserIsLookingAt) |  |  | no verification |
| 1.12.6 | AGI-12.6 | NoDiagramActive | AgentTools (via AGI-12 ReadWhatTheUserIsLookingAt); DiagramAgentService (via AGI-12 ReadWhatTheUserIsLookingAt) |  |  | no verification |
| 1.13 | AGI-13 | BehaviorParityWithTheGUI | ToolDispatch; ToolCallRouter |  |  | no verification |
| 1.13.1 | AGI-13.1 | AgentAddsAPart | ToolDispatch (via AGI-13 BehaviorParityWithTheGUI); ToolCallRouter (via AGI-13 BehaviorParityWithTheGUI) |  |  | no verification |
| 1.14 | AGI-14 | EditTheModel | ModelEditTools; RenameMove; RelationEdits |  |  | no verification |
| 1.14.1 | AGI-14.1 | CreateAndPlace | ModelEditTools (via AGI-14 EditTheModel); RenameMove (via AGI-14 EditTheModel); RelationEdits (via AGI-14 EditTheModel) |  |  | no verification |
| 1.14.2 | AGI-14.2 | DeleteVersusRemove | ModelEditTools (via AGI-14 EditTheModel); RenameMove (via AGI-14 EditTheModel); RelationEdits (via AGI-14 EditTheModel) |  |  | no verification |
| 1.15 | AGI-15 | ReadRequirementsDocument | RequirementsTools |  |  | no verification |
| 1.15.1 | AGI-15.1 | AgentReadsSpecification | RequirementsTools (via AGI-15 ReadRequirementsDocument) |  |  | no verification |
| 1.16 | AGI-16 | EditRequirements | RequirementsTools; RequirementEdits; RelationEdits |  |  | no verification |
| 1.16.1 | AGI-16.1 | AgentAddsDerivation | RequirementsTools (via AGI-16 EditRequirements); RequirementEdits (via AGI-16 EditRequirements); RelationEdits (via AGI-16 EditRequirements) |  |  | no verification |
| 1.17 | AGI-17 | AgentToolsCoverBehaviourDiagrams | DiagramTools; DiagramAgentService |  |  | no verification |
| 1.17.1 | AGI-17.1 | GenerateAStateDiagram | DiagramTools (via AGI-17 AgentToolsCoverBehaviourDiagrams); DiagramAgentService (via AGI-17 AgentToolsCoverBehaviourDiagrams) |  |  | no verification |
| 1.18 | AGI-18 | AgentToolsEditBehaviour | ModelEditTools; BehaviourEdits |  |  | no verification |
| 1.18.1 | AGI-18.1 | AgentAddsATransition | ModelEditTools (via AGI-18 AgentToolsEditBehaviour); BehaviourEdits (via AGI-18 AgentToolsEditBehaviour) |  |  | no verification |
| 1.19 | AGI-19 | FeatureDirectionInReadTools | ToolDispatch |  |  | no verification |
| 1.19.1 | AGI-19.1 | ReadADirectedFeature | ToolDispatch (via AGI-19 FeatureDirectionInReadTools) |  |  | no verification |
| 1.20 | AGI-20 | ReadVerificationMatrixTool | RequirementsTools |  |  | no verification |
| 1.20.1 | AGI-20.1 | ReadAMatrix | RequirementsTools (via AGI-20 ReadVerificationMatrixTool) |  |  | no verification |
| 1.21 | AGI-21 | ImageFormatAndAspectTools | DiagramAgentService; DiagramTools |  |  | no verification |
| 1.21.1 | AGI-21.1 | SVGImage | DiagramAgentService (via AGI-21 ImageFormatAndAspectTools); DiagramTools (via AGI-21 ImageFormatAndAspectTools) |  |  | no verification |
| 1.21.2 | AGI-21.2 | UntrustedWorkspace | DiagramAgentService (via AGI-21 ImageFormatAndAspectTools); DiagramTools (via AGI-21 ImageFormatAndAspectTools) |  |  | no verification |
| 1.22 | AGI-22 | UIControlGate | AgentTools; EditorUiDriver |  |  | no verification |
| 1.22.1 | AGI-22.1 | SettingOff | AgentTools (via AGI-22 UIControlGate); EditorUiDriver (via AGI-22 UIControlGate) |  |  | no verification |
| 1.22.2 | AGI-22.2 | WorkspaceSettingIgnored | AgentTools (via AGI-22 UIControlGate); EditorUiDriver (via AGI-22 UIControlGate) |  |  | no verification |
| 1.22.3 | AGI-22.3 | UntrustedWorkspace | AgentTools (via AGI-22 UIControlGate); EditorUiDriver (via AGI-22 UIControlGate) |  |  | no verification |
| 1.22.4 | AGI-22.4 | ActionLogged | AgentTools (via AGI-22 UIControlGate); EditorUiDriver (via AGI-22 UIControlGate) |  |  | no verification |
| 1.23 | AGI-23 | AllowlistedEditorCommands | AgentTools; EditorUiDriver |  |  | no verification |
| 1.23.1 | AGI-23.1 | AllowedCommand | AgentTools (via AGI-23 AllowlistedEditorCommands); EditorUiDriver (via AGI-23 AllowlistedEditorCommands) |  |  | no verification |
| 1.23.2 | AGI-23.2 | DeleteConfirmation | AgentTools (via AGI-23 AllowlistedEditorCommands); EditorUiDriver (via AGI-23 AllowlistedEditorCommands) |  |  | no verification |
| 1.23.3 | AGI-23.3 | UnlistedCommand | AgentTools (via AGI-23 AllowlistedEditorCommands); EditorUiDriver (via AGI-23 AllowlistedEditorCommands) |  |  | no verification |
| 1.23.4 | AGI-23.4 | PathOutsideTheWorkspace | AgentTools (via AGI-23 AllowlistedEditorCommands); EditorUiDriver (via AGI-23 AllowlistedEditorCommands) |  |  | no verification |
| 1.24 | AGI-24 | DiagramWebviewActions | AgentTools; EditorUiDriver |  |  | no verification |
| 1.24.1 | AGI-24.1 | ContextMenuListedAndClicked | AgentTools (via AGI-24 DiagramWebviewActions); EditorUiDriver (via AGI-24 DiagramWebviewActions) |  |  | no verification |
| 1.24.2 | AGI-24.2 | MultiSelectAndAlign | AgentTools (via AGI-24 DiagramWebviewActions); EditorUiDriver (via AGI-24 DiagramWebviewActions) |  |  | no verification |
| 1.24.3 | AGI-24.3 | CopyAndPasteAcrossDiagrams | AgentTools (via AGI-24 DiagramWebviewActions); EditorUiDriver (via AGI-24 DiagramWebviewActions) |  |  | no verification |
| 1.25 | AGI-25 | RequirementsEditorActions | AgentTools; EditorUiDriver |  |  | no verification |
| 1.25.1 | AGI-25.1 | SwitchView | AgentTools (via AGI-25 RequirementsEditorActions); EditorUiDriver (via AGI-25 RequirementsEditorActions) |  |  | no verification |
| 1.25.2 | AGI-25.2 | Reorder | AgentTools (via AGI-25 RequirementsEditorActions); EditorUiDriver (via AGI-25 RequirementsEditorActions) |  |  | no verification |
| 1.26 | AGI-26 | TreeActions | AgentTools; EditorUiDriver |  |  | no verification |
| 1.26.1 | AGI-26.1 | ContextCommand | AgentTools (via AGI-26 TreeActions); EditorUiDriver (via AGI-26 TreeActions) |  |  | no verification |
| 1.26.2 | AGI-26.2 | CommandNotOffered | AgentTools (via AGI-26 TreeActions); EditorUiDriver (via AGI-26 TreeActions) |  |  | no verification |
| 1.27 | AGI-27 | AnsweringPrompts | AgentTools; EditorUiDriver |  |  | no verification |
| 1.27.1 | AGI-27.1 | InputValidation | AgentTools (via AGI-27 AnsweringPrompts); EditorUiDriver (via AGI-27 AnsweringPrompts) |  |  | no verification |
| 1.27.2 | AGI-27.2 | PickByLabel | AgentTools (via AGI-27 AnsweringPrompts); EditorUiDriver (via AGI-27 AnsweringPrompts) |  |  | no verification |
| 1.28 | AGI-28 | UIStateObservation | AgentTools; EditorUiDriver |  |  | no verification |
| 1.28.1 | AGI-28.1 | MessageObserved | AgentTools (via AGI-28 UIStateObservation); EditorUiDriver (via AGI-28 UIStateObservation) |  |  | no verification |
| 1.28.2 | AGI-28.2 | UndoLabel | AgentTools (via AGI-28 UIStateObservation); EditorUiDriver (via AGI-28 UIStateObservation) |  |  | no verification |
| 1.29 | AGI-29 | WebviewScreenshots | AgentTools; EditorUiDriver |  |  | no verification |
| 1.29.1 | AGI-29.1 | LegendVisible | AgentTools (via AGI-29 WebviewScreenshots); EditorUiDriver (via AGI-29 WebviewScreenshots) |  |  | no verification |
| 1.30 | AGI-30 | TutorGate | AgentTools; EditorUiDriver |  |  | no verification |
| 1.30.1 | AGI-30.1 | TutorOnControlOff | AgentTools (via AGI-30 TutorGate); EditorUiDriver (via AGI-30 TutorGate) |  |  | no verification |
| 1.30.2 | AGI-30.2 | WorkspaceSettingIgnored | AgentTools (via AGI-30 TutorGate); EditorUiDriver (via AGI-30 TutorGate) |  |  | no verification |
| 1.30.3 | AGI-30.3 | UntrustedWorkspace | AgentTools (via AGI-30 TutorGate); EditorUiDriver (via AGI-30 TutorGate) |  |  | no verification |
| 1.30.4 | AGI-30.4 | CallLogged | AgentTools (via AGI-30 TutorGate); EditorUiDriver (via AGI-30 TutorGate) |  |  | no verification |
| 1.31 | AGI-31 | HighlightATarget | AgentTools; WebviewSupport |  |  | no verification |
| 1.31.1 | AGI-31.1 | WebviewTarget | AgentTools (via AGI-31 HighlightATarget); WebviewSupport (via AGI-31 HighlightATarget) |  |  | no verification |
| 1.31.2 | AGI-31.2 | UnknownTarget | AgentTools (via AGI-31 HighlightATarget); WebviewSupport (via AGI-31 HighlightATarget) |  |  | no verification |
| 1.32 | AGI-32 | VSCodeChromeTargets | AgentTools; EditorUiDriver |  |  | no verification |
| 1.32.1 | AGI-32.1 | ChromeTarget | AgentTools (via AGI-32 VSCodeChromeTargets); EditorUiDriver (via AGI-32 VSCodeChromeTargets) |  |  | no verification |
| 1.33 | AGI-33 | CalloutTextIsUntrusted | WebviewSupport |  |  | no verification |
| 1.33.1 | AGI-33.1 | MarkupInCallout | WebviewSupport (via AGI-33 CalloutTextIsUntrusted) |  |  | no verification |
| 1.34 | AGI-34 | WaitForTheUser | AgentTools; EditorUiDriver |  |  | no verification |
| 1.34.1 | AGI-34.1 | UserActs | AgentTools (via AGI-34 WaitForTheUser); EditorUiDriver (via AGI-34 WaitForTheUser) |  |  | no verification |
| 1.34.2 | AGI-34.2 | Timeout | AgentTools (via AGI-34 WaitForTheUser); EditorUiDriver (via AGI-34 WaitForTheUser) |  |  | no verification |
| 1.34.3 | AGI-34.3 | AgentActionNotReported | AgentTools (via AGI-34 WaitForTheUser); EditorUiDriver (via AGI-34 WaitForTheUser) |  |  | no verification |
| 1.35 | AGI-35 | RelationshipKindsQuery | RelationEdits; ToolDispatch |  |  | no verification |
| 1.35.1 | AGI-35.1 | QueryAPair | RelationEdits (via AGI-35 RelationshipKindsQuery); ToolDispatch (via AGI-35 RelationshipKindsQuery) |  |  | no verification |
| 1.36 | AGI-36 | FindAndReplaceTool | ModelEditTools; RenameMove |  |  | no verification |
| 1.36.1 | AGI-36.1 | PreviewThenApply | ModelEditTools (via AGI-36 FindAndReplaceTool); RenameMove (via AGI-36 FindAndReplaceTool) |  |  | no verification |
| 1.37 | AGI-37 | RedefineTool | ModelEditTools; RelationEdits |  |  | no verification |
| 1.37.1 | AGI-37.1 | RedefineThroughTheTool | ModelEditTools (via AGI-37 RedefineTool); RelationEdits (via AGI-37 RedefineTool) |  |  | no verification |
| 1.38 | AGI-38 | ElementReadReportsRelationshipsAndInheritedFeatures | ToolDispatch |  |  | no verification |
| 1.38.1 | AGI-38.1 | ReadAUsage | ToolDispatch (via AGI-38 ElementReadReportsRelationshipsAndInheritedFeatures) |  |  | no verification |
| 1.39 | AGI-39 | ToolsForParityFeatures | ModelEditTools; DiagramTools; RenameMove; ToolDispatch |  |  | no verification |
| 1.39.1 | AGI-39.1 | DuplicateByTool | ModelEditTools (via AGI-39 ToolsForParityFeatures); DiagramTools (via AGI-39 ToolsForParityFeatures); RenameMove (via AGI-39 ToolsForParityFeatures); ToolDispatch (via AGI-39 ToolsForParityFeatures) |  |  | no verification |
| 1.40 | AGI-40 | ValidationReportsRules | Validator; ToolDispatch |  |  | no verification |
| 1.40.1 | AGI-40.1 | RuleDiagnostic | Validator (via AGI-40 ValidationReportsRules); ToolDispatch (via AGI-40 ValidationReportsRules) |  |  | no verification |
| 1.41 | AGI-41 | UseCaseTools | BehaviourEdits; RelationEdits |  |  | no verification |
| 1.41.1 | AGI-41.1 | IncludeItem | BehaviourEdits (via AGI-41 UseCaseTools); RelationEdits (via AGI-41 UseCaseTools) |  |  | no verification |
| 1.42 | AGI-42 | EditorContextReportsEverySelection | AgentTools |  |  | no verification |
| 1.42.1 | AGI-42.1 | TreeSelection | AgentTools (via AGI-42 EditorContextReportsEverySelection) |  |  | no verification |
| 1.42.2 | AGI-42.2 | TextSelection | AgentTools (via AGI-42 EditorContextReportsEverySelection) |  |  | no verification |
| 1.43 | AGI-43 | CrossingsInValidation | DiagramLint; DiagramAgentService |  |  | no verification |
| 1.43.1 | AGI-43.1 | CrossingWarning | DiagramLint (via AGI-43 CrossingsInValidation); DiagramAgentService (via AGI-43 CrossingsInValidation) |  |  | no verification |
| 1.43.2 | AGI-43.2 | ClosedDiagram | DiagramLint (via AGI-43 CrossingsInValidation); DiagramAgentService (via AGI-43 CrossingsInValidation) |  |  | no verification |
| 1.44 | AGI-44 | DriverGesturesSendTheRealSequence | Renderer; WebviewSupport |  |  | no verification |
| 1.44.1 | AGI-44.1 | AgentDoubleClick | Renderer (via AGI-44 DriverGesturesSendTheRealSequence); WebviewSupport (via AGI-44 DriverGesturesSendTheRealSequence) |  |  | no verification |
| 1.45 | AGI-45 | CLIFirstForModelWork | SkillsInstall; ToolDispatch; AgentGuides |  |  | no verification |
| 1.45.1 | AGI-45.1 | GuideTopic | SkillsInstall (via AGI-45 CLIFirstForModelWork); ToolDispatch (via AGI-45 CLIFirstForModelWork); AgentGuides (via AGI-45 CLIFirstForModelWork) |  |  | no verification |
| 1.45.2 | AGI-45.2 | AgentWithoutAShell | SkillsInstall (via AGI-45 CLIFirstForModelWork); ToolDispatch (via AGI-45 CLIFirstForModelWork); AgentGuides (via AGI-45 CLIFirstForModelWork) |  |  | no verification |
| 1.46 | AGI-46 | DiscoveryNeverGuesses | SysmlMcpCommand; HeadlessAccess |  |  | no verification |
| 1.46.1 | AGI-46.1 | Issue453 | SysmlMcpCommand (via AGI-46 DiscoveryNeverGuesses); HeadlessAccess (via AGI-46 DiscoveryNeverGuesses) |  |  | no verification |
| 1.46.2 | AGI-46.2 | DevHostChosen | SysmlMcpCommand (via AGI-46 DiscoveryNeverGuesses); HeadlessAccess (via AGI-46 DiscoveryNeverGuesses) |  |  | no verification |
| 1.47 | AGI-47 | TextFirstServerInstructions | HttpServer; SysmlMcpCommand; AgentGuides |  |  | no verification |
| 1.47.1 | AGI-47.1 | InstructionsRead | HttpServer (via AGI-47 TextFirstServerInstructions); SysmlMcpCommand (via AGI-47 TextFirstServerInstructions); AgentGuides (via AGI-47 TextFirstServerInstructions) |  |  | no verification |
| 1.48 | AGI-48 | ADeletedDiagramFileIsNotReportedAsExisting | DiagramAgentService; ToolCallRouter |  |  | no verification |
| 1.48.1 | AGI-48.1 | DeletedWhileOpen | DiagramAgentService (via AGI-48 ADeletedDiagramFileIsNotReportedAsExisting); ToolCallRouter (via AGI-48 ADeletedDiagramFileIsNotReportedAsExisting) |  |  | no verification |
| 1.48.2 | AGI-48.2 | DeletedWhileOpenWithChanges | DiagramAgentService (via AGI-48 ADeletedDiagramFileIsNotReportedAsExisting); ToolCallRouter (via AGI-48 ADeletedDiagramFileIsNotReportedAsExisting) |  |  | no verification |
| 1.49 | AGI-49 | MetadataAndAttributeValuesInElementDetails | RequirementsTools; ToolDispatch |  |  | no verification |
| 1.49.1 | AGI-49.1 | WhyIsThisRequired | RequirementsTools (via AGI-49 MetadataAndAttributeValuesInElementDetails); ToolDispatch (via AGI-49 MetadataAndAttributeValuesInElementDetails) |  |  | no verification |
| 1.49.2 | AGI-49.2 | AnnotationWithoutValues | RequirementsTools (via AGI-49 MetadataAndAttributeValuesInElementDetails); ToolDispatch (via AGI-49 MetadataAndAttributeValuesInElementDetails) |  |  | no verification |

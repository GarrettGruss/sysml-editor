package ExtensionHostDiagramStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnExtensionHostDiagram::*;
    private import InnerExtensionHostDiagram::*;
    private import InnerExtensionHost::*;
    doc /* The parts of ExtensionHost (Diagram): its components and, below them, the leaf components that own the code. */

    #Component part def DiagramEditor {
        doc /* The host side of the diagram editor: the custom editor for diagram files and its commands, the state of each open diagram, the view model sent to the page, the tools for agents and the diagram lint. */
        part diagramEditorPanel : DiagramEditorPanel;
        part diagramCommands : DiagramCommands;
        part diagramState : DiagramState;
        part diagramViewModel : DiagramViewModel;
        part diagramAgentService : DiagramAgentService;
        part diagramLint : DiagramLint;
        port componentSetup : ~ComponentSetupPort;
        bind componentSetup = diagramEditorPanel.componentSetup;
        bind componentSetup = diagramState.componentSetup;
        bind componentSetup = diagramAgentService.componentSetup;
        bind componentSetup = diagramLint.componentSetup;
        bind componentSetup = diagramCommands.componentSetup;
        port sharedModelUse : SharedModelUsePort;
        bind sharedModelUse = diagramEditorPanel.sharedModelUse;
        bind sharedModelUse = diagramState.sharedModelUse;
        bind sharedModelUse = diagramViewModel.sharedModelUse;
        bind sharedModelUse = diagramAgentService.sharedModelUse;
        bind sharedModelUse = diagramLint.sharedModelUse;
        bind sharedModelUse = diagramCommands.sharedModelUse;
        port modelEditCalls : ModelEditCallsPort;
        bind modelEditCalls = diagramEditorPanel.modelEditCalls;
        bind modelEditCalls = diagramState.modelEditCalls;
        bind modelEditCalls = diagramViewModel.modelEditCalls;
        port treeNodeResolution : TreeNodeResolutionPort;
        bind treeNodeResolution = diagramEditorPanel.treeNodeResolution;
        bind treeNodeResolution = diagramState.treeNodeResolution;
        bind treeNodeResolution = diagramCommands.treeNodeResolution;
        port diagramChangeForcing : ~DiagramChangeForcingPort;
        bind diagramChangeForcing = diagramEditorPanel.diagramChangeForcing;
        bind diagramChangeForcing = diagramState.diagramChangeForcing;
        bind diagramChangeForcing = diagramCommands.diagramChangeForcing;
        port treeDiagramExchange : ~TreeDiagramExchangePort;
        bind treeDiagramExchange = diagramViewModel.treeDiagramExchange;
        port userQuestionsRequirementsEditor : ~UserQuestionsPort;
        bind userQuestionsRequirementsEditor = diagramEditorPanel.userQuestionsRequirementsEditor;
        port userQuestionsModelEditing : ~UserQuestionsPort;
        bind userQuestionsModelEditing = diagramEditorPanel.userQuestionsModelEditing;
        port dodafDiagramBuilding : ~DodafDiagramBuildingPort;
        bind dodafDiagramBuilding = diagramState.dodafDiagramBuilding;
        bind dodafDiagramBuilding = diagramLint.dodafDiagramBuilding;
        bind dodafDiagramBuilding = diagramViewModel.dodafDiagramBuilding;
        port diagramPageMessages : DiagramPageMessagesPort;
        bind diagramPageMessages = diagramEditorPanel.diagramPageMessages;
        port previewDiagramResolution : ~PreviewDiagramResolutionPort;
        bind previewDiagramResolution = diagramState.previewDiagramResolution;
        bind previewDiagramResolution = diagramViewModel.previewDiagramResolution;
        port viewerModelReading : ~ViewerModelReadingPort;
        bind viewerModelReading = diagramState.viewerModelReading;
        bind viewerModelReading = diagramEditorPanel.viewerModelReading;
        port agentToolHosting : ~AgentToolHostingPort;
        bind agentToolHosting = diagramAgentService.agentToolHosting;
        bind agentToolHosting = diagramEditorPanel.agentToolHosting;
        bind agentToolHosting = diagramState.agentToolHosting;
        bind agentToolHosting = diagramViewModel.agentToolHosting;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        bind modelerWorkbench = diagramEditorPanel.modelerWorkbench;
        port fileAccessExtensionHost : WorkspaceFileAccessPort;
        bind fileAccessExtensionHost = diagramEditorPanel.fileAccessExtensionHost;
        interface panelStateCalls : PanelStateCalls connect diagramEditorPanel.panelStateCalls to diagramState.panelStateCalls;
        interface panelViewModelCalls : PanelViewModelCalls connect diagramEditorPanel.panelViewModelCalls to diagramViewModel.panelViewModelCalls;
        interface agentPanelCalls : AgentPanelCalls connect diagramAgentService.agentPanelCalls to diagramEditorPanel.agentPanelCalls;
        interface crossingMeasureReads : CrossingMeasureReads connect diagramLint.crossingMeasureReads to diagramEditorPanel.crossingMeasureReads;
        interface commandsPanelCalls : CommandsPanelCalls connect diagramCommands.commandsPanelCalls to diagramEditorPanel.commandsPanelCalls;
        interface commandsStateCalls : CommandsStateCalls connect diagramCommands.commandsStateCalls to diagramState.commandsStateCalls;
        interface commandsAgentCalls : CommandsAgentCalls connect diagramCommands.commandsAgentCalls to diagramAgentService.commandsAgentCalls;
        interface commandsViewModelCalls : CommandsViewModelCalls connect diagramCommands.commandsViewModelCalls to diagramViewModel.commandsViewModelCalls;
        interface agentStateCalls : AgentStateCalls connect diagramAgentService.agentStateCalls to diagramState.agentStateCalls;
        interface stateViewModelCalls : StateViewModelCalls connect diagramState.stateViewModelCalls to diagramViewModel.stateViewModelCalls;
        interface lintStateCalls : LintStateCalls connect diagramLint.lintStateCalls to diagramState.lintStateCalls;
        interface agentViewModelCalls : AgentViewModelCalls connect diagramAgentService.agentViewModelCalls to diagramViewModel.agentViewModelCalls;
        interface lintViewModelCalls : LintViewModelCalls connect diagramLint.lintViewModelCalls to diagramViewModel.lintViewModelCalls;
    }

    #Leaf part def DiagramEditorPanel {
        doc /* The custom editor for diagram files: owns the open documents and the messages with the page, applies the edits the page makes (to the model at once, to the layout in memory), keeps undo, drill-down origins, back and forward, the index of diagram files and the file watcher, and writes files atomically. */
        @Owns { glob = "src/diagram/{diagram-editor,group-commands,style-commands,visibility-commands,clipboard,write-file,write-uri,open-phases,nav-history,origins,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
        port componentSetup : ~ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCalls : ModelEditCallsPort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port diagramChangeForcing : ~DiagramChangeForcingPort;
        port userQuestionsRequirementsEditor : ~UserQuestionsPort;
        port userQuestionsModelEditing : ~UserQuestionsPort;
        port diagramPageMessages : DiagramPageMessagesPort;
        port viewerModelReading : ~ViewerModelReadingPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port fileAccessExtensionHost : WorkspaceFileAccessPort;
        port panelStateCalls : PanelStateCallsPort;
        port panelViewModelCalls : PanelViewModelCallsPort;
        port agentPanelCalls : ~AgentPanelCallsPort;
        port crossingMeasureReads : ~CrossingMeasureReadsPort;
        port commandsPanelCalls : ~CommandsPanelCallsPort;
        perform action openDiagramEditor : DiagramEditing::OpenDiagramEditor;
        perform action timeDiagramOpen : DiagramEditing::TimeDiagramOpen;
        perform action reloadDiagramOnDiskChange : DiagramEditing::ReloadDiagramOnDiskChange;
        perform action handleWebviewIntent : DiagramEditing::HandleWebviewIntent;
        perform action checkPageIntent : DiagramEditing::CheckPageIntent;
        perform action editModelFromDiagram : DiagramEditing::EditModelFromDiagram;
        perform action deleteDiagramSelectionFromModel : DiagramEditing::DeleteDiagramSelectionFromModel;
        perform action duplicateDiagramSelection : DiagramEditing::DuplicateDiagramSelection;
        perform action rejectStaleEdit : DiagramEditing::RejectStaleEdit;
        perform action applyNodeCommand : DiagramEditing::ApplyNodeCommand;
        perform action styleDiagramNodes : DiagramEditing::StyleDiagramNodes;
        perform action controlNodeVisibility : DiagramEditing::ControlNodeVisibility;
        perform action manageLayoutGroups : DiagramEditing::ManageLayoutGroups;
        perform action copyPasteDiagramNodes : DiagramEditing::CopyPasteDiagramNodes;
        perform action toggleLegendAndSwimlanes : DiagramEditing::ToggleLegendAndSwimlanes;
        perform action manageDiagramAspects : DiagramEditing::ManageDiagramAspects;
        perform action relinkUnresolvedEntry : DiagramEditing::RelinkUnresolvedEntry;
        perform action nameNewElement : DiagramEditing::NameNewElement;
        perform action saveDiagram : DiagramEditing::SaveDiagram;
        perform action writeDiagramFile : DiagramEditing::WriteDiagramFile;
        perform action revertDiagram : DiagramEditing::RevertDiagram;
        perform action backUpDiagram : DiagramEditing::BackUpDiagram;
        perform action recordDiagramUndoStep : DiagramEditing::RecordDiagramUndoStep;
        perform action navigateDiagramHistory : DiagramEditing::NavigateDiagramHistory;
        perform action sendDrillDownState : DiagramEditing::SendDrillDownState;
        perform action indexDiagramFiles : DiagramEditing::IndexDiagramFiles;
        perform action followSelectionIntoTree : DiagramEditing::FollowSelectionIntoTree;
        perform action saveDiagramAsImage : DiagramEditing::SaveDiagramAsImage;
        perform action announceEditResult : DiagramEditing::AnnounceEditResult;
        perform action storeDrawnCrossings : DiagramEditing::StoreDrawnCrossings;
        perform action rememberPanelChoices : DiagramEditing::RememberPanelChoices;
        perform action showTutorHighlight : DiagramEditing::ShowTutorHighlight;
        perform action redrawOpenDiagrams : DiagramEditing::RedrawOpenDiagrams;
    }

    #Leaf part def DiagramCommands {
        doc /* The VS Code commands of diagrams: New Diagram, Build Diagrams, Open Inside and Go Up, Show in Diagram and Shown In, Add to Diagram, and the commands that pass an action on to the page (auto-layout, align, arrange, view toggles); also the watcher of the diagram files of the workspace. */
        @Owns { glob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
        port componentSetup : ~ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port diagramChangeForcing : ~DiagramChangeForcingPort;
        port commandsPanelCalls : CommandsPanelCallsPort;
        port commandsStateCalls : CommandsStateCallsPort;
        port commandsAgentCalls : CommandsAgentCallsPort;
        port commandsViewModelCalls : CommandsViewModelCallsPort;
        perform action createNewDiagram : DiagramEditing::CreateNewDiagram;
        perform action buildDiagramsCommand : DiagramEditing::BuildDiagramsCommand;
        perform action runDiagramMenuCommand : DiagramEditing::RunDiagramMenuCommand;
        perform action navigateDrillDown : DiagramEditing::NavigateDrillDown;
        perform action showInDiagram : DiagramEditing::ShowInDiagram;
        perform action addElementsToDiagram : DiagramEditing::AddElementsToDiagram;
        perform action runDiagramPageCommand : DiagramEditing::RunDiagramPageCommand;
        perform action watchDiagramFiles : DiagramEditing::WatchDiagramFiles;
    }

    #Leaf part def DiagramState {
        doc /* The state behind one open diagram: parsed content, edit history and dirty flag, reconciling with the model, the pure edits of layout, style, visibility, groups and related elements, creation from the model and the lookup of what is inside an element or shown where. */
        @Owns { glob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
        port componentSetup : ~ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCalls : ModelEditCallsPort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port diagramChangeForcing : ~DiagramChangeForcingPort;
        port dodafDiagramBuilding : ~DodafDiagramBuildingPort;
        port previewDiagramResolution : ~PreviewDiagramResolutionPort;
        port viewerModelReading : ~ViewerModelReadingPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port panelStateCalls : ~PanelStateCallsPort;
        port commandsStateCalls : ~CommandsStateCallsPort;
        port agentStateCalls : ~AgentStateCallsPort;
        port stateViewModelCalls : StateViewModelCallsPort;
        port lintStateCalls : ~LintStateCallsPort;
        perform action reconcileDiagramWithModel : State::ReconcileDiagramWithModel;
        perform action resolveDiagramEntries : State::ResolveDiagramEntries;
        perform action editDiagramLayout : State::EditDiagramLayout;
        perform action applyStyleAndVisibility : State::ApplyStyleAndVisibility;
        perform action editLayoutGroups : State::EditLayoutGroups;
        perform action showAndHideRelatedElements : State::ShowAndHideRelatedElements;
        perform action createDiagramFromModel : State::CreateDiagramFromModel;
        perform action findDiagramsInside : State::FindDiagramsInside;
        perform action findWhereElementIsShown : State::FindWhereElementIsShown;
        perform action listNodeRelations : State::ListNodeRelations;
        perform action trackDiagramDirtyState : State::TrackDiagramDirtyState;
        perform action followPlannedModelChange : State::FollowPlannedModelChange;
        perform action deriveAllocationLines : State::DeriveAllocationLines;
        perform action reportSwimlanes : State::ReportSwimlanes;
    }

    #Leaf part def DiagramViewModel {
        doc /* Computes the plain-JSON view model the page draws, and defines the messages between host and page, the lane plan, the spoken text, the outline and the palette. */
        @Owns { glob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
        port sharedModelUse : SharedModelUsePort;
        port modelEditCalls : ModelEditCallsPort;
        port treeDiagramExchange : ~TreeDiagramExchangePort;
        port dodafDiagramBuilding : ~DodafDiagramBuildingPort;
        port previewDiagramResolution : ~PreviewDiagramResolutionPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port panelViewModelCalls : ~PanelViewModelCallsPort;
        port commandsViewModelCalls : ~CommandsViewModelCallsPort;
        port stateViewModelCalls : ~StateViewModelCallsPort;
        port agentViewModelCalls : ~AgentViewModelCallsPort;
        port lintViewModelCalls : ~LintViewModelCallsPort;
        perform action buildViewModel : ViewModel::BuildViewModel;
        perform action planSwimlanes : ViewModel::PlanSwimlanes;
        perform action buildDiagramOutline : ViewModel::BuildDiagramOutline;
        perform action listPaletteKinds : ViewModel::ListPaletteKinds;
        perform action speakDiagramItems : ViewModel::SpeakDiagramItems;
        perform action keepOrDropStoredRoute : ViewModel::KeepOrDropStoredRoute;
    }

    #Leaf part def DiagramAgentService {
        doc /* The diagram service for the agent tools in the open editor: the twelve diagram tools, the render queue, the image size cap, the descriptions of diagrams and the build steps. */
        @Owns { glob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
        @Owns { glob = "src/diagram/agent/**"; }
        port componentSetup : ~ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port agentToolHosting : ~AgentToolHostingPort;
        port agentPanelCalls : AgentPanelCallsPort;
        port commandsAgentCalls : ~CommandsAgentCallsPort;
        port agentStateCalls : AgentStateCallsPort;
        port agentViewModelCalls : AgentViewModelCallsPort;
        perform action serveAgentDiagramCall : Agent::ServeAgentDiagramCall;
        perform action listDiagramsForAgent : Agent::ListDiagramsForAgent;
        perform action readDiagramForAgent : Agent::ReadDiagramForAgent;
        perform action checkDiagramForAgent : Agent::CheckDiagramForAgent;
        perform action createDiagramForAgent : Agent::CreateDiagramForAgent;
        perform action changeDiagramContentForAgent : Agent::ChangeDiagramContentForAgent;
        perform action layoutDiagramForAgent : Agent::LayoutDiagramForAgent;
        perform action applyDiagramViewForAgent : Agent::ApplyDiagramViewForAgent;
        perform action readEditorContextTool : Agent::ReadEditorContextTool;
        perform action buildDiagramsForAgent : Agent::BuildDiagramsForAgent;
        perform action describeDiagramForAgent : Agent::DescribeDiagramForAgent;
        perform action renderDiagramImage : Agent::RenderDiagramImage;
        perform action runGestureForAgent : Agent::RunGestureForAgent;
    }

    #Leaf part def DiagramLint {
        doc /* Warns about diagrams that are too large, have idle lifelines or routes that fail the routing goals, and publishes diagram problems to the Problems view. */
        @Owns { glob = "src/diagnostics/**"; }
        @Owns { glob = "src/diagram/lint.ts"; }
        port componentSetup : ~ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port dodafDiagramBuilding : ~DodafDiagramBuildingPort;
        port crossingMeasureReads : CrossingMeasureReadsPort;
        port lintStateCalls : LintStateCallsPort;
        port lintViewModelCalls : LintViewModelCallsPort;
        perform action lintDiagram : Lint::LintDiagram;
        perform action publishDiagramProblems : Lint::PublishDiagramProblems;
        perform action planLintRuns : Lint::PlanLintRuns;
    }
}

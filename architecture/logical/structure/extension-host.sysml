package ExtensionHostStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerExtensionHost::*;
    private import FnExtensionHost::*;
    private import ExtensionHostDiagramStructure::*;
    doc /* The parts of ExtensionHost: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def ExtensionHost {
        doc /* The VS Code extension host: the Node program that starts and supervises the language server, owns the Model tree, the diagram and requirements editors, the DoDAF generator and the model-editing commands, and passes work to the Rust server. The extension is the only user interface. */
        part runtime : Runtime;
        part modelEditing : ModelEditing;
        part modelTree : ModelTree;
        part requirementsEditor : RequirementsEditor;
        part dodafGenerator : DodafGenerator;
        part sharedModel : SharedModel;
        part diagramEditor : DiagramEditor;
        port commandLineInvocation : CommandLineInvocationPort;
        port languageServerProtocol : LanguageServerProtocolPort;
        port diagramPageMessages : DiagramPageMessagesPort;
        port requirementsPageMessages : RequirementsPageMessagesPort;
        port previewDiagramResolution : ~PreviewDiagramResolutionPort;
        port viewerModelReading : ~ViewerModelReadingPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port extensionBundle : ~ExtensionBundlePort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port vsCodeExtensionApi : VsCodeExtensionApiPort;
        port fileAccessExtensionHost : WorkspaceFileAccessPort;
        bind commandLineInvocation = runtime.commandLineInvocation;
        bind languageServerProtocol = runtime.languageServerProtocol;
        bind diagramPageMessages = diagramEditor.diagramPageMessages;
        bind requirementsPageMessages = requirementsEditor.requirementsPageMessages;
        bind previewDiagramResolution = diagramEditor.previewDiagramResolution;
        bind viewerModelReading = runtime.viewerModelReading;
        bind viewerModelReading = diagramEditor.viewerModelReading;
        bind agentToolHosting = runtime.agentToolHosting;
        bind agentToolHosting = modelEditing.agentToolHosting;
        bind agentToolHosting = modelTree.agentToolHosting;
        bind agentToolHosting = requirementsEditor.agentToolHosting;
        bind agentToolHosting = dodafGenerator.agentToolHosting;
        bind agentToolHosting = diagramEditor.agentToolHosting;
        bind extensionBundle = runtime.extensionBundle;
        bind modelerWorkbench = runtime.modelerWorkbench;
        bind modelerWorkbench = modelEditing.modelerWorkbench;
        bind modelerWorkbench = modelTree.modelerWorkbench;
        bind modelerWorkbench = requirementsEditor.modelerWorkbench;
        bind modelerWorkbench = dodafGenerator.modelerWorkbench;
        bind modelerWorkbench = diagramEditor.modelerWorkbench;
        bind vsCodeExtensionApi = runtime.vsCodeExtensionApi;
        bind fileAccessExtensionHost = runtime.fileAccessExtensionHost;
        bind fileAccessExtensionHost = modelEditing.fileAccessExtensionHost;
        bind fileAccessExtensionHost = diagramEditor.fileAccessExtensionHost;
        bind diagramPageMessages = sharedModel.diagramPageMessages;
        bind diagramPageMessages = modelTree.diagramPageMessages;
        bind previewDiagramResolution = runtime.previewDiagramResolution;
        bind previewDiagramResolution = sharedModel.previewDiagramResolution;
        bind agentToolHosting = sharedModel.agentToolHosting;
        interface componentSetupModelEditing : ComponentSetup connect runtime.componentSetupModelEditing to modelEditing.componentSetup;
        interface componentSetupModelTree : ComponentSetup connect runtime.componentSetupModelTree to modelTree.componentSetup;
        interface componentSetupRequirementsEditor : ComponentSetup connect runtime.componentSetupRequirementsEditor to requirementsEditor.componentSetup;
        interface componentSetupDodafGenerator : ComponentSetup connect runtime.componentSetupDodafGenerator to dodafGenerator.componentSetup;
        interface componentSetupDiagramEditor : ComponentSetup connect runtime.componentSetupDiagramEditor to diagramEditor.componentSetup;
        interface editPlanRequests : EditPlanRequests connect modelEditing.editPlanRequests to runtime.editPlanRequests;
        interface modelMirrorReadingModelTree : ModelMirrorReading connect modelTree.modelMirrorReading to runtime.modelMirrorReadingModelTree;
        interface modelMirrorReadingDodafGenerator : ModelMirrorReading connect dodafGenerator.modelMirrorReading to runtime.modelMirrorReadingDodafGenerator;
        interface sharedModelUseRuntime : SharedModelUse connect runtime.sharedModelUse to sharedModel.sharedModelUseRuntime;
        interface sharedModelUseModelEditing : SharedModelUse connect modelEditing.sharedModelUse to sharedModel.sharedModelUseModelEditing;
        interface sharedModelUseModelTree : SharedModelUse connect modelTree.sharedModelUse to sharedModel.sharedModelUseModelTree;
        interface sharedModelUseRequirementsEditor : SharedModelUse connect requirementsEditor.sharedModelUse to sharedModel.sharedModelUseRequirementsEditor;
        interface sharedModelUseDodafGenerator : SharedModelUse connect dodafGenerator.sharedModelUse to sharedModel.sharedModelUseDodafGenerator;
        interface sharedModelUseDiagramEditor : SharedModelUse connect diagramEditor.sharedModelUse to sharedModel.sharedModelUseDiagramEditor;
        interface modelEditCallsModelTree : ModelEditCalls connect modelTree.modelEditCalls to modelEditing.modelEditCallsModelTree;
        interface modelEditCallsRequirementsEditor : ModelEditCalls connect requirementsEditor.modelEditCalls to modelEditing.modelEditCallsRequirementsEditor;
        interface modelEditCallsDiagramEditor : ModelEditCalls connect diagramEditor.modelEditCalls to modelEditing.modelEditCallsDiagramEditor;
        interface treeNodeResolutionModelEditing : TreeNodeResolution connect modelEditing.treeNodeResolution to modelTree.treeNodeResolutionModelEditing;
        interface treeNodeResolutionRequirementsEditor : TreeNodeResolution connect requirementsEditor.treeNodeResolution to modelTree.treeNodeResolutionRequirementsEditor;
        interface treeNodeResolutionDiagramEditor : TreeNodeResolution connect diagramEditor.treeNodeResolution to modelTree.treeNodeResolutionDiagramEditor;
        interface diagramChangeForcing : DiagramChangeForcing connect modelEditing.diagramChangeForcing to diagramEditor.diagramChangeForcing;
        interface treeDiagramExchange : TreeDiagramExchange connect modelTree.treeDiagramExchange to diagramEditor.treeDiagramExchange;
        interface userQuestionsRequirementsEditor : UserQuestions connect requirementsEditor.userQuestions to diagramEditor.userQuestionsRequirementsEditor;
        interface userQuestionsModelEditing : UserQuestions connect modelEditing.userQuestions to diagramEditor.userQuestionsModelEditing;
        interface dodafDiagramBuilding : DodafDiagramBuilding connect dodafGenerator.dodafDiagramBuilding to diagramEditor.dodafDiagramBuilding;
    }

    #Component part def Runtime {
        doc /* Start-up, the link to the language server and the client's copy of its model. It owns the connection to the server; the other components reach the server through it, for plans and for reads of the model. */
        part activation : Activation;
        part serverLink : ServerLink;
        part modelMirror : ModelMirror;
        part editRequests : EditRequests;
        port componentSetupModelEditing : ComponentSetupPort;
        port componentSetupModelTree : ComponentSetupPort;
        port componentSetupRequirementsEditor : ComponentSetupPort;
        port componentSetupDodafGenerator : ComponentSetupPort;
        port componentSetupDiagramEditor : ComponentSetupPort;
        port editPlanRequests : ~EditPlanRequestsPort;
        port modelMirrorReadingModelTree : ~ModelMirrorReadingPort;
        port modelMirrorReadingDodafGenerator : ~ModelMirrorReadingPort;
        port sharedModelUse : SharedModelUsePort;
        port commandLineInvocation : CommandLineInvocationPort;
        port languageServerProtocol : LanguageServerProtocolPort;
        port viewerModelReading : ~ViewerModelReadingPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port extensionBundle : ~ExtensionBundlePort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port vsCodeExtensionApi : VsCodeExtensionApiPort;
        port fileAccessExtensionHost : WorkspaceFileAccessPort;
        port previewDiagramResolution : ~PreviewDiagramResolutionPort;
        bind commandLineInvocation = serverLink.commandLineInvocation;
        bind languageServerProtocol = serverLink.languageServerProtocol;
        bind viewerModelReading = modelMirror.viewerModelReading;
        bind agentToolHosting = serverLink.agentToolHosting;
        bind agentToolHosting = modelMirror.agentToolHosting;
        bind extensionBundle = activation.extensionBundle;
        bind modelerWorkbench = activation.modelerWorkbench;
        bind modelerWorkbench = editRequests.modelerWorkbench;
        bind modelerWorkbench = serverLink.modelerWorkbench;
        bind vsCodeExtensionApi = activation.vsCodeExtensionApi;
        bind fileAccessExtensionHost = editRequests.fileAccessExtensionHost;
        bind componentSetupModelEditing = activation.componentSetupModelEditing;
        bind componentSetupModelTree = activation.componentSetupModelTree;
        bind componentSetupRequirementsEditor = activation.componentSetupRequirementsEditor;
        bind componentSetupDodafGenerator = activation.componentSetupDodafGenerator;
        bind componentSetupDiagramEditor = activation.componentSetupDiagramEditor;
        bind editPlanRequests = editRequests.editPlanRequests;
        bind editPlanRequests = serverLink.editPlanRequests;
        bind modelMirrorReadingModelTree = modelMirror.modelMirrorReadingModelTree;
        bind modelMirrorReadingDodafGenerator = modelMirror.modelMirrorReadingDodafGenerator;
        bind sharedModelUse = activation.sharedModelUse;
        bind sharedModelUse = modelMirror.sharedModelUse;
        bind sharedModelUse = editRequests.sharedModelUse;
        bind sharedModelUse = serverLink.sharedModelUse;
        bind previewDiagramResolution = activation.previewDiagramResolution;
        bind agentToolHosting = activation.agentToolHosting;
        bind agentToolHosting = editRequests.agentToolHosting;
        interface componentSetupServerLink : ComponentSetup connect activation.componentSetupServerLink to serverLink.componentSetup;
        interface componentSetupModelMirror : ComponentSetup connect activation.componentSetupModelMirror to modelMirror.componentSetup;
        interface componentSetupEditRequests : ComponentSetup connect activation.componentSetupEditRequests to editRequests.componentSetup;
        interface serverRequestChannelEditRequests : ServerRequestChannel connect editRequests.serverRequestChannel to serverLink.serverRequestChannelEditRequests;
        interface serverRequestChannelModelMirror : ServerRequestChannel connect modelMirror.serverRequestChannel to serverLink.serverRequestChannelModelMirror;
    }

    #Leaf part def Activation {
        doc /* The entry point: creates every service, registers commands, views, editors and walkthroughs, wires the views to each other, runs the commands of the Model view and carries the manifest of contributions (commands, settings, views, menus, keybindings) with the TextMate grammars and the language configuration for .sysml and .kerml. */
        @Owns { glob = "src/extension.ts"; }
        @Owns { glob = "./package.json"; }
        @Owns { glob = "media/**"; }
        @Owns { glob = "syntaxes/**"; }
        @Owns { glob = "./language-configuration.json"; }
        port componentSetupModelEditing : ComponentSetupPort;
        port componentSetupModelTree : ComponentSetupPort;
        port componentSetupRequirementsEditor : ComponentSetupPort;
        port componentSetupDodafGenerator : ComponentSetupPort;
        port componentSetupDiagramEditor : ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port componentSetupServerLink : ComponentSetupPort;
        port componentSetupModelMirror : ComponentSetupPort;
        port componentSetupEditRequests : ComponentSetupPort;
        port extensionBundle : ~ExtensionBundlePort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port vsCodeExtensionApi : VsCodeExtensionApiPort;
        port previewDiagramResolution : ~PreviewDiagramResolutionPort;
        port agentToolHosting : ~AgentToolHostingPort;
        perform action activateExtension : Lifecycle::ActivateExtension;
        perform action disposeExtension : Lifecycle::DisposeExtension;
        perform action declareContributions : Lifecycle::DeclareContributions;
        perform action highlightSyntax : Lifecycle::HighlightSyntax;
        perform action offerWalkthroughs : Lifecycle::OfferWalkthroughs;
        perform action followSelectionAcrossViews : Lifecycle::FollowSelectionAcrossViews;
        perform action trackEditorSelection : Lifecycle::TrackEditorSelection;
        perform action openElementSource : ViewCommands::OpenElementSource;
        perform action changeModelViewFilter : ViewCommands::ChangeModelViewFilter;
        perform action searchWithinElement : ViewCommands::SearchWithinElement;
        perform action stepSearchResults : ViewCommands::StepSearchResults;
        perform action clearSearch : ViewCommands::ClearSearch;
        perform action startNewFileOrFolder : ViewCommands::StartNewFileOrFolder;
        perform action refreshModel : ViewCommands::RefreshModel;
    }

    #Leaf part def ServerLink {
        doc /* Finds and starts the sysml server binary, runs the language client over it, supervises it with a restart policy, passes the project settings, answers the server's requests for the editor and decides which project a tool call acts on. */
        @Owns { glob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
        port editPlanRequests : ~EditPlanRequestsPort;
        port sharedModelUse : SharedModelUsePort;
        port componentSetup : ~ComponentSetupPort;
        port serverRequestChannelEditRequests : ~ServerRequestChannelPort;
        port serverRequestChannelModelMirror : ~ServerRequestChannelPort;
        port commandLineInvocation : CommandLineInvocationPort;
        port languageServerProtocol : LanguageServerProtocolPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        perform action locateServerBinary : Server::LocateServerBinary;
        perform action startLanguageClient : Server::StartLanguageClient;
        perform action superviseServer : Server::SuperviseServer;
        perform action checkServerVersion : Server::CheckServerVersion;
        perform action passServerOptions : Server::PassServerOptions;
        perform action askToReloadWindow : Server::AskToReloadWindow;
        perform action readServerProjects : Server::ReadServerProjects;
        perform action initialiseProjectCommand : Server::InitialiseProjectCommand;
        perform action answerServerRequest : Server::AnswerServerRequest;
        perform action sendToolCallToServer : Server::SendToolCallToServer;
        perform action relayEditorText : Server::RelayEditorText;
        perform action forwardEditorRequests : Server::ForwardEditorRequests;
        perform action chooseProjectForCall : Server::ChooseProjectForCall;
    }

    #Leaf part def ModelMirror {
        doc /* The client's copy of the server's element model, one index per project, read by the tree, the Properties panel and the diagram, requirements and DoDAF code. It also holds the request adapters for model/tree, model/element and model/validate, which only tests use. */
        @Owns { glob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
        port modelMirrorReadingModelTree : ~ModelMirrorReadingPort;
        port modelMirrorReadingDodafGenerator : ~ModelMirrorReadingPort;
        port sharedModelUse : SharedModelUsePort;
        port componentSetup : ~ComponentSetupPort;
        port serverRequestChannel : ServerRequestChannelPort;
        port viewerModelReading : ~ViewerModelReadingPort;
        port agentToolHosting : ~AgentToolHostingPort;
        perform action mirrorServerModel : Mirror::MirrorServerModel;
        perform action divideModelByProject : Mirror::DivideModelByProject;
        perform action settleModel : Mirror::SettleModel;
        perform action readElementDetails : Mirror::ReadElementDetails;
    }

    #Leaf part def EditRequests {
        doc /* Sends edit intents to the server as plan requests, saves renamed files, formats the project, brings open documents up to date with disk, tells the user about changes on disk and says which workspace files belong to the model. */
        @Owns { glob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
        port editPlanRequests : ~EditPlanRequestsPort;
        port sharedModelUse : SharedModelUsePort;
        port componentSetup : ~ComponentSetupPort;
        port serverRequestChannel : ServerRequestChannelPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port fileAccessExtensionHost : WorkspaceFileAccessPort;
        port agentToolHosting : ~AgentToolHostingPort;
        perform action requestEditPlan : Requests::RequestEditPlan;
        perform action saveRenamedFiles : Requests::SaveRenamedFiles;
        perform action formatProjectCommand : Requests::FormatProjectCommand;
        perform action applyFormatEdits : Requests::ApplyFormatEdits;
        perform action listUnformattedFiles : Requests::ListUnformattedFiles;
        perform action syncOpenDocuments : Requests::SyncOpenDocuments;
        perform action notifyDiskChange : Requests::NotifyDiskChange;
        perform action selectModelFiles : Requests::SelectModelFiles;
    }

    #Component part def ModelEditing {
        doc /* The one set of model-changing operations and the commands that run them. The model tree, the diagram editor, the requirements editor and the agent tools all change the model through it, so that every edit is saved at once and can be undone. */
        part modelService : ModelService;
        part modelEditHost : ModelEditHost;
        part propertiesState : PropertiesState;
        port componentSetup : ~ComponentSetupPort;
        port editPlanRequests : EditPlanRequestsPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCallsModelTree : ~ModelEditCallsPort;
        port modelEditCallsRequirementsEditor : ~ModelEditCallsPort;
        port modelEditCallsDiagramEditor : ~ModelEditCallsPort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port diagramChangeForcing : DiagramChangeForcingPort;
        port userQuestions : UserQuestionsPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port fileAccessExtensionHost : WorkspaceFileAccessPort;
        bind agentToolHosting = modelService.agentToolHosting;
        bind modelerWorkbench = modelEditHost.modelerWorkbench;
        bind modelerWorkbench = propertiesState.modelerWorkbench;
        bind fileAccessExtensionHost = modelEditHost.fileAccessExtensionHost;
        bind componentSetup = modelService.componentSetup;
        bind componentSetup = modelEditHost.componentSetup;
        bind editPlanRequests = modelEditHost.editPlanRequests;
        bind editPlanRequests = modelService.editPlanRequests;
        bind sharedModelUse = modelService.sharedModelUse;
        bind sharedModelUse = modelEditHost.sharedModelUse;
        bind sharedModelUse = propertiesState.sharedModelUse;
        bind modelEditCallsModelTree = modelService.modelEditCallsModelTree;
        bind modelEditCallsModelTree = propertiesState.modelEditCallsModelTree;
        bind modelEditCallsRequirementsEditor = modelService.modelEditCallsRequirementsEditor;
        bind modelEditCallsRequirementsEditor = modelEditHost.modelEditCallsRequirementsEditor;
        bind modelEditCallsDiagramEditor = modelService.modelEditCallsDiagramEditor;
        bind modelEditCallsDiagramEditor = modelEditHost.modelEditCallsDiagramEditor;
        bind treeNodeResolution = modelEditHost.treeNodeResolution;
        bind treeNodeResolution = propertiesState.treeNodeResolution;
        bind treeNodeResolution = modelService.treeNodeResolution;
        bind diagramChangeForcing = modelEditHost.diagramChangeForcing;
        bind diagramChangeForcing = modelService.diagramChangeForcing;
        bind diagramChangeForcing = propertiesState.diagramChangeForcing;
        bind userQuestions = modelEditHost.userQuestions;
        bind componentSetup = propertiesState.componentSetup;
        bind agentToolHosting = modelEditHost.agentToolHosting;
        interface modelHostCalls : ModelHostCalls connect modelEditHost.modelHostCalls to modelService.modelHostCalls;
    }

    #Leaf part def ModelService {
        doc /* The model-changing operations shared by the tree, the diagram editor, the requirements editor and the agent tools: each asks the server for a plan, checks it and keeps undo, and edits run one at a time. */
        @Owns { glob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
        port componentSetup : ~ComponentSetupPort;
        port editPlanRequests : EditPlanRequestsPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCallsModelTree : ~ModelEditCallsPort;
        port modelEditCallsRequirementsEditor : ~ModelEditCallsPort;
        port modelEditCallsDiagramEditor : ~ModelEditCallsPort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port diagramChangeForcing : DiagramChangeForcingPort;
        port modelHostCalls : ~ModelHostCallsPort;
        port agentToolHosting : ~AgentToolHostingPort;
        perform action applyModelEdit : Editing::ApplyModelEdit;
        perform action checkEditAllowed : Editing::CheckEditAllowed;
        perform action addModelElement : Editing::AddModelElement;
        perform action deleteModelElement : Editing::DeleteModelElement;
        perform action renameModelElement : Editing::RenameModelElement;
        perform action changeElementProperties : Editing::ChangeElementProperties;
        perform action connectModelElements : Editing::ConnectModelElements;
        perform action moveModelElement : Editing::MoveModelElement;
        perform action duplicateModelElements : Editing::DuplicateModelElements;
        perform action exportAndImportPackage : Editing::ExportAndImportPackage;
        perform action redefineFeature : Editing::RedefineFeature;
        perform action changeElementKind : Editing::ChangeElementKind;
        perform action editRequirementContent : Editing::EditRequirementContent;
        perform action editVariability : Editing::EditVariability;
        perform action editBehaviour : Editing::EditBehaviour;
        perform action findAndReplaceInModel : Editing::FindAndReplaceInModel;
        perform action applyExternalPlan : Editing::ApplyExternalPlan;
        perform action undoModelEdit : Editing::UndoModelEdit;
        perform action listAddableKinds : Editing::ListAddableKinds;
        perform action browseModel : Editing::BrowseModel;
    }

    #Leaf part def ModelEditHost {
        doc /* Applies plans as one workspace edit and saves at once, forces the diagram changes an edit causes, asks the user the questions around edits and runs the edit commands of the Model view and the diagram. */
        @Owns { glob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
        port componentSetup : ~ComponentSetupPort;
        port editPlanRequests : EditPlanRequestsPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCallsRequirementsEditor : ~ModelEditCallsPort;
        port modelEditCallsDiagramEditor : ~ModelEditCallsPort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port diagramChangeForcing : DiagramChangeForcingPort;
        port userQuestions : UserQuestionsPort;
        port modelHostCalls : ModelHostCallsPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port fileAccessExtensionHost : WorkspaceFileAccessPort;
        port agentToolHosting : ~AgentToolHostingPort;
        perform action applyPlanToWorkspace : Applying::ApplyPlanToWorkspace;
        perform action updateDiagramsForEdit : Applying::UpdateDiagramsForEdit;
        perform action askEditQuestion : Applying::AskEditQuestion;
        perform action reportEditOutcome : Applying::ReportEditOutcome;
        perform action addChildCommand : Applying::AddChildCommand;
        perform action renameElementCommand : Applying::RenameElementCommand;
        perform action findReplaceCommand : Applying::FindReplaceCommand;
        perform action convertKindCommand : Applying::ConvertKindCommand;
        perform action redefineFeatureCommand : Applying::RedefineFeatureCommand;
        perform action replaceReferenceCommand : Applying::ReplaceReferenceCommand;
        perform action setTypeCommand : Applying::SetTypeCommand;
        perform action reverseRelationshipCommand : Applying::ReverseRelationshipCommand;
        perform action createRelationshipCommand : Applying::CreateRelationshipCommand;
        perform action editExpressionCommand : Applying::EditExpressionCommand;
        perform action duplicateElementsCommand : Applying::DuplicateElementsCommand;
        perform action exportPackageCommand : Applying::ExportPackageCommand;
        perform action importPackageCommand : Applying::ImportPackageCommand;
        perform action newFromTemplateCommand : Applying::NewFromTemplateCommand;
        perform action deleteElementCommand : Applying::DeleteElementCommand;
        perform action deleteFileCommand : Applying::DeleteFileCommand;
        perform action duplicateDiagramSelectionCommand : Applying::DuplicateDiagramSelectionCommand;
        perform action showDeleteImpactCommand : Applying::ShowDeleteImpactCommand;
        perform action deleteFromModelCommand : Applying::DeleteFromModelCommand;
    }

    #Leaf part def PropertiesState {
        doc /* The state of the Properties panel: what the selected element shows, which edits it offers and what to do with an edit that the panel posts. */
        @Owns { glob = "src/model-service/properties.ts"; }
        port sharedModelUse : SharedModelUsePort;
        port modelEditCallsModelTree : ~ModelEditCallsPort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port diagramChangeForcing : DiagramChangeForcingPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port componentSetup : ~ComponentSetupPort;
        perform action buildPropertiesState : Properties::BuildPropertiesState;
        perform action applyPropertiesEdit : Properties::ApplyPropertiesEdit;
    }

    #Component part def ModelTree {
        doc /* The Model view in the sidebar with the actions on its items, the search box and the Diagram Outline and Properties views. */
        part modelTreeView : ModelTreeView;
        part treeActions : TreeActions;
        part sidebarViews : SidebarViews;
        port componentSetup : ~ComponentSetupPort;
        port modelMirrorReading : ModelMirrorReadingPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCalls : ModelEditCallsPort;
        port treeNodeResolutionModelEditing : ~TreeNodeResolutionPort;
        port treeNodeResolutionRequirementsEditor : ~TreeNodeResolutionPort;
        port treeNodeResolutionDiagramEditor : ~TreeNodeResolutionPort;
        port treeDiagramExchange : TreeDiagramExchangePort;
        port agentToolHosting : ~AgentToolHostingPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port diagramPageMessages : DiagramPageMessagesPort;
        bind agentToolHosting = modelTreeView.agentToolHosting;
        bind modelerWorkbench = modelTreeView.modelerWorkbench;
        bind modelerWorkbench = treeActions.modelerWorkbench;
        bind modelerWorkbench = sidebarViews.modelerWorkbench;
        bind componentSetup = modelTreeView.componentSetup;
        bind componentSetup = treeActions.componentSetup;
        bind componentSetup = sidebarViews.componentSetup;
        bind modelMirrorReading = modelTreeView.modelMirrorReading;
        bind sharedModelUse = modelTreeView.sharedModelUse;
        bind sharedModelUse = treeActions.sharedModelUse;
        bind sharedModelUse = sidebarViews.sharedModelUse;
        bind modelEditCalls = modelTreeView.modelEditCalls;
        bind modelEditCalls = sidebarViews.modelEditCalls;
        bind modelEditCalls = treeActions.modelEditCalls;
        bind treeNodeResolutionModelEditing = modelTreeView.treeNodeResolutionModelEditing;
        bind treeNodeResolutionModelEditing = treeActions.treeNodeResolutionModelEditing;
        bind treeNodeResolutionRequirementsEditor = modelTreeView.treeNodeResolutionRequirementsEditor;
        bind treeNodeResolutionDiagramEditor = modelTreeView.treeNodeResolutionDiagramEditor;
        bind treeNodeResolutionDiagramEditor = sidebarViews.treeNodeResolutionDiagramEditor;
        bind treeNodeResolutionDiagramEditor = treeActions.treeNodeResolutionDiagramEditor;
        bind treeDiagramExchange = modelTreeView.treeDiagramExchange;
        bind treeDiagramExchange = sidebarViews.treeDiagramExchange;
        bind diagramPageMessages = sidebarViews.diagramPageMessages;
        bind agentToolHosting = treeActions.agentToolHosting;
        interface treeNodeResolutionSidebarViews : TreeNodeResolution connect sidebarViews.treeNodeResolution to modelTreeView.treeNodeResolutionSidebarViews;
        interface treeNodeResolutionTreeActions : TreeNodeResolution connect treeActions.treeNodeResolution to modelTreeView.treeNodeResolutionTreeActions;
    }

    #Leaf part def ModelTreeView {
        doc /* The Model view: maps the model to tree nodes, filters and sorts them, shows inheritance, structure and related branches and project roots, searches, moves by drop, offers dragged elements to diagrams and keeps the selection across refreshes. */
        @Owns { glob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
        port componentSetup : ~ComponentSetupPort;
        port modelMirrorReading : ModelMirrorReadingPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCalls : ModelEditCallsPort;
        port treeNodeResolutionModelEditing : ~TreeNodeResolutionPort;
        port treeNodeResolutionRequirementsEditor : ~TreeNodeResolutionPort;
        port treeNodeResolutionDiagramEditor : ~TreeNodeResolutionPort;
        port treeDiagramExchange : TreeDiagramExchangePort;
        port treeNodeResolutionSidebarViews : ~TreeNodeResolutionPort;
        port treeNodeResolutionTreeActions : ~TreeNodeResolutionPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        perform action buildModelTree : Tree::BuildModelTree;
        perform action hideLibraryContent : Tree::HideLibraryContent;
        perform action filterModelTree : Tree::FilterModelTree;
        perform action followCursorInTree : Tree::FollowCursorInTree;
        perform action moveByDrop : Tree::MoveByDrop;
        perform action dragElementsFromTree : Tree::DragElementsFromTree;
        perform action refreshModelTree : Tree::RefreshModelTree;
    }

    #Leaf part def TreeActions {
        doc /* New file and folder typed in place in the tree, bundled file templates, create relationship from a tree item, add library folder and the helper of workspace symbol search. */
        @Owns { glob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
        port componentSetup : ~ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCalls : ModelEditCallsPort;
        port treeNodeResolutionModelEditing : ~TreeNodeResolutionPort;
        port treeNodeResolutionDiagramEditor : ~TreeNodeResolutionPort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port agentToolHosting : ~AgentToolHostingPort;
        perform action createFileOrFolder : Actions::CreateFileOrFolder;
        perform action offerFileTemplates : Actions::OfferFileTemplates;
        perform action createRelationshipFromTree : Actions::CreateRelationshipFromTree;
        perform action addLibraryFolder : Actions::AddLibraryFolder;
        perform action searchWorkspaceSymbols : Actions::SearchWorkspaceSymbols;
    }

    #Leaf part def SidebarViews {
        doc /* The Diagram Outline view, the Properties view and the search box above the tree, with their small web pages. */
        @Owns { glob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
        @Owns { glob = "src/webview/properties/**"; }
        @Owns { glob = "src/webview/search/**"; }
        port componentSetup : ~ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCalls : ModelEditCallsPort;
        port treeNodeResolutionDiagramEditor : ~TreeNodeResolutionPort;
        port treeDiagramExchange : TreeDiagramExchangePort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port diagramPageMessages : DiagramPageMessagesPort;
        perform action showDiagramOutline : Sidebar::ShowDiagramOutline;
        perform action showPropertiesPanel : Sidebar::ShowPropertiesPanel;
        perform action searchTree : Sidebar::SearchTree;
    }

    #Component part def RequirementsEditor {
        doc /* The host side of the requirements editor: it opens the panel, works out what the Table, Document and Matrix views show and applies the changes that the page asks for. */
        part requirementsHost : RequirementsHost;
        part requirementsModel : RequirementsModel;
        port componentSetup : ~ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCalls : ModelEditCallsPort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port userQuestions : UserQuestionsPort;
        port requirementsPageMessages : RequirementsPageMessagesPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        bind requirementsPageMessages = requirementsHost.requirementsPageMessages;
        bind agentToolHosting = requirementsHost.agentToolHosting;
        bind modelerWorkbench = requirementsHost.modelerWorkbench;
        bind componentSetup = requirementsHost.componentSetup;
        bind sharedModelUse = requirementsHost.sharedModelUse;
        bind sharedModelUse = requirementsModel.sharedModelUse;
        bind modelEditCalls = requirementsHost.modelEditCalls;
        bind modelEditCalls = requirementsModel.modelEditCalls;
        bind treeNodeResolution = requirementsHost.treeNodeResolution;
        bind userQuestions = requirementsHost.userQuestions;
        bind requirementsPageMessages = requirementsModel.requirementsPageMessages;
        bind userQuestions = requirementsModel.userQuestions;
        interface requirementsDerivation : RequirementsDerivation connect requirementsHost.requirementsDerivation to requirementsModel.requirementsDerivation;
    }

    #Leaf part def RequirementsHost {
        doc /* The editor panel: opens the Table, Document and Configurations views, checks and runs every request of the page through the model service, exports the document and the matrix and copies the document annotations library. */
        @Owns { glob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard,artifact-path,artifact-server}.ts"; }
        @Owns { glob = "src/requirements/DocumentAnnotations.sysml"; }
        port componentSetup : ~ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port modelEditCalls : ModelEditCallsPort;
        port treeNodeResolution : TreeNodeResolutionPort;
        port userQuestions : UserQuestionsPort;
        port requirementsDerivation : RequirementsDerivationPort;
        port requirementsPageMessages : RequirementsPageMessagesPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        perform action openRequirementsEditor : Editor::OpenRequirementsEditor;
        perform action openConfigurationsTable : Editor::OpenConfigurationsTable;
        perform action publishRequirementsState : Editor::PublishRequirementsState;
        perform action keepRequirementsPanelState : Editor::KeepRequirementsPanelState;
        perform action guardRequirementsMessage : Editor::GuardRequirementsMessage;
        perform action applyRequirementIntent : Editor::ApplyRequirementIntent;
        perform action askForTraceTarget : Editor::AskForTraceTarget;
        perform action exportRequirementsMarkdown : Editor::ExportRequirementsMarkdown;
        perform action exportVerificationMatrix : Editor::ExportVerificationMatrix;
        perform action copyDocumentAnnotations : Editor::CopyDocumentAnnotations;
        perform action openRequirementArtifact : Editor::OpenRequirementArtifact;
        perform action serveArtifactPage : Editor::ServeArtifactPage;
    }

    #Leaf part def RequirementsModel {
        doc /* Derives the requirements document, the verification matrix, the configurations table, the view models of the page and the satisfy, verify and derivation relations from the model. Nothing it computes is stored. */
        @Owns { glob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations,planning}.ts"; }
        @Owns { glob = "src/shared/code-ref.ts"; }
        port sharedModelUse : SharedModelUsePort;
        port modelEditCalls : ModelEditCallsPort;
        port requirementsDerivation : ~RequirementsDerivationPort;
        port requirementsPageMessages : RequirementsPageMessagesPort;
        port userQuestions : UserQuestionsPort;
        perform action buildRequirementsDocument : Derivation::BuildRequirementsDocument;
        perform action readPlannedWork : Derivation::ReadPlannedWork;
        perform action buildVerificationMatrix : Derivation::BuildVerificationMatrix;
        perform action buildConfigurationsTable : Derivation::BuildConfigurationsTable;
        perform action readRequirementLinks : Derivation::ReadRequirementLinks;
        perform action listRequirements : Derivation::ListRequirements;
        perform action buildRequirementsState : Derivation::BuildRequirementsState;
    }

    #Component part def DodafGenerator {
        doc /* Produces the DoDAF views and the architecture document from a model that is tagged with the DoDAF annotation library. */
        part dodafPlan : DodafPlan;
        part dodafGenerate : DodafGenerate;
        port componentSetup : ~ComponentSetupPort;
        port modelMirrorReading : ModelMirrorReadingPort;
        port sharedModelUse : SharedModelUsePort;
        port dodafDiagramBuilding : DodafDiagramBuildingPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        bind agentToolHosting = dodafGenerate.agentToolHosting;
        bind modelerWorkbench = dodafGenerate.modelerWorkbench;
        bind componentSetup = dodafGenerate.componentSetup;
        bind modelMirrorReading = dodafPlan.modelMirrorReading;
        bind sharedModelUse = dodafPlan.sharedModelUse;
        bind sharedModelUse = dodafGenerate.sharedModelUse;
        bind dodafDiagramBuilding = dodafPlan.dodafDiagramBuilding;
        bind dodafDiagramBuilding = dodafGenerate.dodafDiagramBuilding;
        interface dodafViewPlanning : DodafViewPlanning connect dodafGenerate.dodafViewPlanning to dodafPlan.dodafViewPlanning;
    }

    #Leaf part def DodafPlan {
        doc /* Plans which DoDAF views a model supports from its tags, lists the gaps, reads the tags and decides what each diagram view is drawn from. */
        @Owns { glob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
        port modelMirrorReading : ModelMirrorReadingPort;
        port sharedModelUse : SharedModelUsePort;
        port dodafDiagramBuilding : DodafDiagramBuildingPort;
        port dodafViewPlanning : ~DodafViewPlanningPort;
        perform action planDodafViews : Planning::PlanDodafViews;
        perform action checkDodafGaps : Planning::CheckDodafGaps;
        perform action mapDodafViews : Planning::MapDodafViews;
        perform action resolveDodafTags : Planning::ResolveDodafTags;
        perform action chooseDiagramBuilds : Planning::ChooseDiagramBuilds;
        perform action planStructureDiagrams : Planning::PlanStructureDiagrams;
        perform action findFunctionHomes : Planning::FindFunctionHomes;
    }

    #Leaf part def DodafGenerate {
        doc /* Generates the document: diagrams and their images, tables as Markdown and CSV, the document file and the library copies, and runs the commands and the agent tool that start it. */
        @Owns { glob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
        @Owns { glob = "src/dodaf/tables/**"; }
        @Owns { glob = "resources/dodaf/**"; }
        @Owns { glob = "resources/nasa-se/**"; }
        port componentSetup : ~ComponentSetupPort;
        port sharedModelUse : SharedModelUsePort;
        port dodafDiagramBuilding : DodafDiagramBuildingPort;
        port dodafViewPlanning : DodafViewPlanningPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        perform action runGenerateCommand : Generation::RunGenerateCommand;
        perform action serveDodafGenerateTool : Generation::ServeDodafGenerateTool;
        perform action generateDodafDocument : Generation::GenerateDodafDocument;
        perform action buildDodafTableViews : Generation::BuildDodafTableViews;
        perform action writeDodafDocument : Generation::WriteDodafDocument;
        perform action writeDodafFiles : Generation::WriteDodafFiles;
        perform action addDodafLibrary : Generation::AddDodafLibrary;
        perform action addNasaSeLibrary : Generation::AddNasaSeLibrary;
    }

    #Component part def SharedModel {
        doc /* TypeScript code that the host and the web pages share: the diagram file format, the reading side of the element model and the plan data with small checks for the edit commands. It is not a copy of the Rust planners, which run in the Rust core; the extension needs this code today to read the server's model and to use its plans. */
        part sharedFormat : SharedFormat;
        part modelReader : ModelReader;
        part editSupport : EditSupport;
        port sharedModelUseRuntime : ~SharedModelUsePort;
        port sharedModelUseModelEditing : ~SharedModelUsePort;
        port sharedModelUseModelTree : ~SharedModelUsePort;
        port sharedModelUseRequirementsEditor : ~SharedModelUsePort;
        port sharedModelUseDodafGenerator : ~SharedModelUsePort;
        port sharedModelUseDiagramEditor : ~SharedModelUsePort;
        port diagramPageMessages : DiagramPageMessagesPort;
        port previewDiagramResolution : ~PreviewDiagramResolutionPort;
        port agentToolHosting : ~AgentToolHostingPort;
        bind sharedModelUseRuntime = modelReader.sharedModelUseRuntime;
        bind sharedModelUseRuntime = editSupport.sharedModelUseRuntime;
        bind sharedModelUseRuntime = sharedFormat.sharedModelUseRuntime;
        bind sharedModelUseModelEditing = modelReader.sharedModelUseModelEditing;
        bind sharedModelUseModelEditing = editSupport.sharedModelUseModelEditing;
        bind sharedModelUseModelEditing = sharedFormat.sharedModelUseModelEditing;
        bind sharedModelUseModelTree = modelReader.sharedModelUseModelTree;
        bind sharedModelUseModelTree = editSupport.sharedModelUseModelTree;
        bind sharedModelUseModelTree = sharedFormat.sharedModelUseModelTree;
        bind sharedModelUseRequirementsEditor = modelReader.sharedModelUseRequirementsEditor;
        bind sharedModelUseRequirementsEditor = editSupport.sharedModelUseRequirementsEditor;
        bind sharedModelUseRequirementsEditor = sharedFormat.sharedModelUseRequirementsEditor;
        bind sharedModelUseDodafGenerator = modelReader.sharedModelUseDodafGenerator;
        bind sharedModelUseDodafGenerator = sharedFormat.sharedModelUseDodafGenerator;
        bind sharedModelUseDiagramEditor = modelReader.sharedModelUseDiagramEditor;
        bind sharedModelUseDiagramEditor = editSupport.sharedModelUseDiagramEditor;
        bind sharedModelUseDiagramEditor = sharedFormat.sharedModelUseDiagramEditor;
        bind diagramPageMessages = sharedFormat.diagramPageMessages;
        bind diagramPageMessages = modelReader.diagramPageMessages;
        bind previewDiagramResolution = sharedFormat.previewDiagramResolution;
        bind agentToolHosting = sharedFormat.agentToolHosting;
        bind agentToolHosting = modelReader.agentToolHosting;
        bind previewDiagramResolution = modelReader.previewDiagramResolution;
        interface sharedModelUseModelReader : SharedModelUse connect editSupport.sharedModelUseModelReader to modelReader.sharedModelUse;
        interface sharedModelUseSharedFormat : SharedModelUse connect editSupport.sharedModelUseSharedFormat to sharedFormat.sharedModelUse;
    }

    #Leaf part def SharedFormat {
        doc /* The diagram file format in TypeScript: types, a validating parser, a canonical writer, layout groups, stable keys of element references, the shorthand label grammar and small helpers that the host and the pages share. */
        @Owns { glob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
        @Owns { glob = "schemas/sysmld.schema.json"; }
        @Owns { glob = "schemas/sysmld-v2.schema.json"; }
        port sharedModelUseRuntime : ~SharedModelUsePort;
        port sharedModelUseModelEditing : ~SharedModelUsePort;
        port sharedModelUseModelTree : ~SharedModelUsePort;
        port sharedModelUseRequirementsEditor : ~SharedModelUsePort;
        port sharedModelUseDodafGenerator : ~SharedModelUsePort;
        port sharedModelUseDiagramEditor : ~SharedModelUsePort;
        port sharedModelUse : ~SharedModelUsePort;
        port diagramPageMessages : DiagramPageMessagesPort;
        port previewDiagramResolution : ~PreviewDiagramResolutionPort;
        port agentToolHosting : ~AgentToolHostingPort;
        perform action parseDiagramDocument : Format::ParseDiagramDocument;
        perform action serialiseDiagramDocument : Format::SerialiseDiagramDocument;
        perform action resolveLayoutGroups : Format::ResolveLayoutGroups;
        perform action keyElementReferences : Format::KeyElementReferences;
        perform action parseShorthandLabel : Format::ParseShorthandLabel;
        perform action escapeDocTerminator : Format::EscapeDocTerminator;
    }

    #Leaf part def ModelReader {
        doc /* The read side of the element model in TypeScript: the element types, the reader that the client's copy of the model implements, and facts derived from it: inherited features, behaviour (successions, transitions, messages), variability, names and tokens. */
        @Owns { glob = "src/shared/model/**"; }
        port sharedModelUseRuntime : ~SharedModelUsePort;
        port sharedModelUseModelEditing : ~SharedModelUsePort;
        port sharedModelUseModelTree : ~SharedModelUsePort;
        port sharedModelUseRequirementsEditor : ~SharedModelUsePort;
        port sharedModelUseDodafGenerator : ~SharedModelUsePort;
        port sharedModelUseDiagramEditor : ~SharedModelUsePort;
        port sharedModelUse : ~SharedModelUsePort;
        port agentToolHosting : ~AgentToolHostingPort;
        port diagramPageMessages : DiagramPageMessagesPort;
        port previewDiagramResolution : ~PreviewDiagramResolutionPort;
        perform action readElementModel : Reader::ReadElementModel;
        perform action listInheritedFeatures : Reader::ListInheritedFeatures;
        perform action analyseBehaviour : Reader::AnalyseBehaviour;
        perform action readVariability : Reader::ReadVariability;
        perform action splitNames : Reader::SplitNames;
    }

    #Leaf part def EditSupport {
        doc /* Plan data and small checks that the edit commands, the Properties panel and the tree share: the shape of a plan, detection of a plan that is out of date, application of text edits and the checks that refuse a redefinition, specialisation, name clash or kind change before the server is asked. The planners themselves run in the Rust core; this is not a copy of them. */
        @Owns { glob = "src/shared/edit/**"; }
        port sharedModelUseRuntime : ~SharedModelUsePort;
        port sharedModelUseModelEditing : ~SharedModelUsePort;
        port sharedModelUseModelTree : ~SharedModelUsePort;
        port sharedModelUseRequirementsEditor : ~SharedModelUsePort;
        port sharedModelUseDiagramEditor : ~SharedModelUsePort;
        port sharedModelUseModelReader : SharedModelUsePort;
        port sharedModelUseSharedFormat : SharedModelUsePort;
        perform action detectStalePlan : Support::DetectStalePlan;
        perform action applyClientTextEdits : Support::ApplyClientTextEdits;
        perform action checkRedefinition : Support::CheckRedefinition;
        perform action checkSpecialization : Support::CheckSpecialization;
        perform action checkNameClash : Support::CheckNameClash;
        perform action locateExpression : Support::LocateExpression;
        perform action listLegalRelationshipKinds : Support::ListLegalRelationshipKinds;
        perform action listConversionTargets : Support::ListConversionTargets;
        perform action describeDeleteImpact : Support::DescribeDeleteImpact;
    }
}

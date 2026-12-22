package ExtensionHostStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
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
        port viewerDataExport : ~ViewerDataExportPort;
        port agentToolHosting : ~AgentToolHostingPort;
        port extensionBundle : ~ExtensionBundlePort;
        port modelerWorkbench : ~ModelerWorkbenchPort;
        port vsCodeExtensionApi : VsCodeExtensionApiPort;
        port fileAccessExtensionHost : WorkspaceFileAccessPort;
    }

    #Component part def Runtime {
        doc /* Start-up, the link to the language server and the client's copy of its model. */
        part activation : Activation;
        part serverLink : ServerLink;
        part modelMirror : ModelMirror;
        part editRequests : EditRequests;
    }

    #Leaf part def Activation {
        doc /* The entry point: creates every service, registers commands, views, editors and walkthroughs, and carries the manifest of contributions (commands, settings, views, menus, keybindings) and the TextMate grammars and language configuration for .sysml and .kerml. */
        @Owns { glob = "src/extension.ts"; }
        @Owns { glob = "./package.json"; }
        @Owns { glob = "media/**"; }
        @Owns { glob = "syntaxes/**"; }
        @Owns { glob = "./language-configuration.json"; }
        perform action activateExtension : Lifecycle::ActivateExtension;
        perform action disposeExtension : Lifecycle::DisposeExtension;
        perform action highlightSyntax : Lifecycle::HighlightSyntax;
    }

    #Leaf part def ServerLink {
        doc /* Finds and starts the sysml server binary, supervises it with a restart policy, passes project options and answers the server's requests for the editor. */
        @Owns { glob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
        perform action locateServerBinary : Server::LocateServerBinary;
        perform action superviseServer : Server::SuperviseServer;
        perform action initialiseProjectCommand : Server::InitialiseProjectCommand;
        perform action answerServerRequest : Server::AnswerServerRequest;
        perform action chooseProjectForCall : Server::ChooseProjectForCall;
    }

    #Leaf part def ModelMirror {
        doc /* The client's copy of the server's element model, one index per project, read by the tree, the Properties panel and the diagram code. */
        @Owns { glob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
        perform action mirrorServerModel : Mirror::MirrorServerModel;
        perform action readElementDetails : Mirror::ReadElementDetails;
    }

    #Leaf part def EditRequests {
        doc /* Sends edit intents to the server as plan requests, saves renamed files, formats the project, brings open documents up to date with disk and tells the user about changes on disk. */
        @Owns { glob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
        perform action requestEditPlan : Requests::RequestEditPlan;
        perform action saveRenamedFiles : Requests::SaveRenamedFiles;
        perform action formatProjectCommand : Requests::FormatProjectCommand;
        perform action syncOpenDocuments : Requests::SyncOpenDocuments;
        perform action notifyDiskChange : Requests::NotifyDiskChange;
        perform action selectModelFiles : Requests::SelectModelFiles;
    }

    #Component part def ModelEditing {
        doc /* The one set of model-changing operations and their commands. */
        part modelService : ModelService;
        part modelEditHost : ModelEditHost;
        part propertiesState : PropertiesState;
    }

    #Leaf part def ModelService {
        doc /* The model-changing operations shared by the tree, the diagram editor and the agent tools: they ask the server for a plan, check it and keep undo. */
        @Owns { glob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
        perform action applyModelEdit : Editing::ApplyModelEdit;
        perform action undoModelEdit : Editing::UndoModelEdit;
        perform action listAddableKinds : Editing::ListAddableKinds;
        perform action browseModel : Editing::BrowseModel;
    }

    #Leaf part def ModelEditHost {
        doc /* Applies plans as one workspace edit and saves at once, forces the diagram changes an edit causes, asks the user the questions around edits and runs the tree's edit commands. */
        @Owns { glob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
        perform action applyPlanToWorkspace : Applying::ApplyPlanToWorkspace;
        perform action updateDiagramsForEdit : Applying::UpdateDiagramsForEdit;
        perform action askEditQuestion : Applying::AskEditQuestion;
        perform action runModelEditCommand : Applying::RunModelEditCommand;
    }

    #Leaf part def PropertiesState {
        doc /* The state of the Properties panel: what the selected element shows and which edits it offers. */
        @Owns { glob = "src/model-service/properties.ts"; }
        perform action buildPropertiesState : Properties::BuildPropertiesState;
    }

    #Component part def ModelTree {
        doc /* The Model view and the commands that act on tree items. */
        part modelTreeView : ModelTreeView;
        part treeActions : TreeActions;
        part sidebarViews : SidebarViews;
    }

    #Leaf part def ModelTreeView {
        doc /* The Model view: maps the model to tree nodes, filters and sorts them, shows inheritance and related branches and project roots, moves by drop and keeps the selection across refreshes. */
        @Owns { glob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
        perform action buildModelTree : Tree::BuildModelTree;
        perform action moveByDrop : Tree::MoveByDrop;
        perform action refreshModelTree : Tree::RefreshModelTree;
    }

    #Leaf part def TreeActions {
        doc /* New file and folder, new file from template, create relationship from a tree item, add library folder and workspace symbol search. */
        @Owns { glob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
        perform action createFileOrFolder : Actions::CreateFileOrFolder;
        perform action createFromTemplate : Actions::CreateFromTemplate;
        perform action createRelationshipFromTree : Actions::CreateRelationshipFromTree;
        perform action addLibraryFolder : Actions::AddLibraryFolder;
        perform action searchWorkspaceSymbols : Actions::SearchWorkspaceSymbols;
    }

    #Leaf part def SidebarViews {
        doc /* The Diagram Outline view, the Properties view and the search box above the tree, with their small web pages. */
        @Owns { glob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
        @Owns { glob = "src/webview/properties/**"; }
        @Owns { glob = "src/webview/search/**"; }
        perform action showDiagramOutline : Sidebar::ShowDiagramOutline;
        perform action showPropertiesPanel : Sidebar::ShowPropertiesPanel;
        perform action searchTree : Sidebar::SearchTree;
    }

    #Component part def RequirementsEditor {
        doc /* The host side of the requirements editor. */
        part requirementsHost : RequirementsHost;
        part requirementsModel : RequirementsModel;
    }

    #Leaf part def RequirementsHost {
        doc /* The editor panel: opens the Table and Document views, runs every request of the page through the model service, exports the document as Markdown and adds the document annotations and NASA SE libraries. */
        @Owns { glob = "src/requirements/{commands,controller,editor,configurations,document-markdown,intent-guard}.ts"; }
        @Owns { glob = "src/requirements/DocumentAnnotations.sysml"; }
        @Owns { glob = "resources/nasa-se/**"; }
        perform action openRequirementsEditor : Editor::OpenRequirementsEditor;
        perform action applyRequirementIntent : Editor::ApplyRequirementIntent;
        perform action exportRequirementsMarkdown : Editor::ExportRequirementsMarkdown;
        perform action addRequirementsLibrary : Editor::AddRequirementsLibrary;
    }

    #Leaf part def RequirementsModel {
        doc /* Derives the requirements document, the verification matrix and the satisfy, verify and derivation relations from the model. */
        @Owns { glob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes}.ts"; }
        perform action buildRequirementsDocument : Derivation::BuildRequirementsDocument;
        perform action buildVerificationMatrix : Derivation::BuildVerificationMatrix;
        perform action readRequirementRelations : Derivation::ReadRequirementRelations;
    }

    #Component part def DodafGenerator {
        doc /* Produces DoDAF views and the document from a tagged model. */
        part dodafPlan : DodafPlan;
        part dodafGenerate : DodafGenerate;
    }

    #Leaf part def DodafPlan {
        doc /* Plans which DoDAF views a model supports from its tags, lists the gaps and decides what each view is drawn from. */
        @Owns { glob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
        perform action planDodafViews : Planning::PlanDodafViews;
        perform action checkDodafGaps : Planning::CheckDodafGaps;
    }

    #Leaf part def DodafGenerate {
        doc /* Generates the document: diagrams and their images, tables as Markdown and CSV, the document file and the library copy. */
        @Owns { glob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
        @Owns { glob = "src/dodaf/tables/**"; }
        @Owns { glob = "resources/dodaf/**"; }
        perform action generateDodafDocument : Generation::GenerateDodafDocument;
        perform action buildDodafTables : Generation::BuildDodafTables;
        perform action addDodafLibrary : Generation::AddDodafLibrary;
    }

    #Component part def SharedModel {
        doc /* TypeScript code shared by the host and the web pages: the diagram file format and a reader and planners of the model kept until the Rust server replaces them. */
        part sharedFormat : SharedFormat;
        part modelReader : ModelReader;
        part editPlanners : EditPlanners;
    }

    #Leaf part def SharedFormat {
        doc /* The diagram file format in TypeScript: types, a validating parser, a canonical writer, layout groups, the shorthand label grammar and small shared helpers. */
        @Owns { glob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
        @Owns { glob = "schemas/sysmld.schema.json"; }
        @Owns { glob = "schemas/sysmld-v2.schema.json"; }
        perform action parseDiagramDocument : Format::ParseDiagramDocument;
        perform action serialiseDiagramDocument : Format::SerialiseDiagramDocument;
        perform action parseShorthandLabel : Format::ParseShorthandLabel;
    }

    #Leaf part def ModelReader {
        doc /* The TypeScript reader of the element model: tokens, keywords, inherited features, behaviour and variability read from the source. */
        @Owns { glob = "src/shared/model/**"; }
        perform action listInheritedFeatures : Reader::ListInheritedFeatures;
        perform action readModelSource : Reader::ReadModelSource;
    }

    #Leaf part def EditPlanners {
        doc /* TypeScript copies of the edit planners (rename, duplicate, expression, behaviour, requirements, redefine, tagging) still used by the client until the Rust planner replaces them. */
        @Owns { glob = "src/shared/edit/**"; }
        perform action planLocalEdit : Planners::PlanLocalEdit;
    }
}

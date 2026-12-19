/* Structure of the VsCodeExtension: level 3 subcomponents, ports and their code. */
package StructureExtensionHost {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of VsCodeExtension and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- ExtensionHost ---- */
    #System part def Activation {
        doc /* The extension entry point: wires the model host, tree, diagram and requirements editors, views, commands, diagnostics, the Markdown plugin and the agent integration, and returns the test API.
            Code: src/extension.ts. */
        perform action activate : ActivateExtension;
        perform action treeChangeView : SysMLEditorVsCode::'sysml.tree.changeView';
        perform action searchUnder : SysMLEditorVsCode::'sysml.searchUnder';
        perform action searchNext : SysMLEditorVsCode::'sysml.search.next';
        perform action searchPrevious : SysMLEditorVsCode::'sysml.search.previous';
        perform action treeClearSearch : SysMLEditorVsCode::'sysml.tree.clearSearch';
        perform action treeRefresh : SysMLEditorVsCode::'sysml.tree.refresh';
        port toCompareMode : CallPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramHost : CallPort;
        port toMcp : CallPort;
        port toModelHost : ModelPort;
        port toModelTree : ModelPort;
        port toPlanClient : CallPort;
        port toProjectSupport : CallPort;
        port toPropertiesView : CallPort;
        port toReverseRequestHandler : CallPort;
        port toSearchView : CallPort;
        port toServerModelClient : ModelPort;
        port toServerSupervisor : CallPort;
        port toToolRouter : CallPort;
        port toUiDriver : CallPort;
        port vscodeApi : VsCodeApiPort;
    }
    #System part def CoreSelector {
        doc /* Reads the sysml.core setting (rust, typescript or compare) and prompts to reload when it changes.
            Code: src/client/core-setting.ts. */
        perform action select : SelectCore;
        port fromServerSupervisor : ~CallPort;
    }
    #System part def CompareMode {
        doc /* Compare mode: both cores answer, the TypeScript answer is used and every difference between the diagnostics and trees is logged; local only.
            Code: src/client/{compare,compare-glue,compare-runner}.ts. */
        perform action compare : CompareCores;
        port fromActivation : ~CallPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toModelHost : ModelPort;
        port toServerModelClient : CallPort;
        port toServerSupervisor : CallPort;
    }
    #System part def ServerSupervisor {
        doc /* Starts the Rust language server over stdio with its initialization options, restarts it after a crash (3 restarts in 60 s with backoff), registers the reverse requests and stops it on deactivate.
            Code: src/client/{index,supervisor,restart-policy}.ts. */
        perform action supervise : SuperviseServer;
        port lsp : LspPort;
        port fromActivation : ~CallPort;
        port fromCompareMode : ~CallPort;
        port fromProjectSupport : ~CallPort;
        port toCoreSelector : CallPort;
        port toReverseRequestHandler : CallPort;
        port toServerModelClient : ModelPort;
    }
    #System part def ProjectSupport {
        doc /* Project support of the extension: the sysml.toml initialization options, dependency folders as read-only library content, and the init and add commands.
            Code: src/client/{project-options,project-commands}.ts. */
        perform action project : SupportProjectManifest;
        perform action initProject : SysMLEditorVsCode::'sysml.initProject';
        port fromActivation : ~CallPort;
        port toServerSupervisor : CallPort;
        port toUiDriver : CallPort;
    }
    #System part def ServerModelClient {
        doc /* The client mirror of the server model: the server index with lazy fetch on model/changed, the model/tree, model/element and model/validate requests and the Rust-backed tree provider.
            Code: src/client/{server-index,model-requests,model-tree}.ts. */
        perform action mirror : MirrorServerModel;
        port fromActivation : ~ModelPort;
        port fromCompareMode : ~CallPort;
        port fromDodafGenerator : ~CallPort;
        port fromServerSupervisor : ~ModelPort;
        port toTypeScriptCore : ModelPort;
    }
    #System part def PlanClient {
        doc /* Sends edit intents to the server as model/plan, model/preview and model/diagram requests and hands back the plan with the document versions it was planned against.
            Code: src/client/plan-requests.ts. */
        perform action forward : RouteIntentToServer;
        port fromActivation : ~CallPort;
        port toTypeScriptCore : ModelPort;
    }
    #System part def ToolRouter {
        doc /* Routes every agent tool call to the server's sysml/tool request, serves the editor-only tools locally and applies the returned plan.
            Code: src/client/tool-routing.ts. */
        perform action route : RouteToolCall;
        port fromActivation : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toReverseRequestHandler : CallPort;
    }
    #System part def ReverseRequestHandler {
        doc /* Answers the server's reverse requests sysml/applyPlan and sysml/uiTool: applies a plan from a socket client through the editor's apply path, or runs a UI tool.
            Code: src/client/reverse-requests.ts. */
        perform action reverse : HandleReverseRequest;
        port fromActivation : ~CallPort;
        port fromServerSupervisor : ~CallPort;
        port fromToolRouter : ~CallPort;
        port toTypeScriptCore : ModelPort;
    }

    /* ---- ModelHost ---- */
    #System part def ModelService {
        doc /* The one set of model-changing operations used by the tree, the diagram editor, the requirements editor and the agent tools: builds intents, asks the planner, applies the plan, builds the changes the edit forces on diagram documents (diagram-changes.ts); plus the add-kinds table, the model browser and delete-file helpers.
            Code: src/model-service/{service,kinds,index,server-ops,support,browser,delete-file,diagram-changes}.ts. */
        perform action operate : RunModelOperation;
        perform action buildDiagramChanges : BuildDiagramChanges;
        port fromHost : ~ModelPort;
        port fromModelInteraction : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramHost : ModelPort;
        port toEditApplier : ModelPort;
        port toModelTree : ModelPort;
    }
    #System part def EditApplier {
        doc /* Applies an edit plan as one workspace edit, saves at once, forces onto the diagram files the changes that ModelService built (forceDiagramChange) and computes undo and redo as new text edits.
            Code: src/model-service/{vscode-host,undo}.ts. */
        perform action apply : ApplyEdit;
        perform action undo : UndoEdit;
        port fromHost : ~ModelPort;
        port fromModelService : ~ModelPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramHost : ModelPort;
        port toModelTree : ModelPort;
        port toWorkspaceModel : CallPort;
        port vscodeApi : VsCodeApiPort;
    }
    #System part def ModelInteraction {
        doc /* The questions, confirmations and messages around model edits and the tree edit commands, shared by the tree and the diagram editor; the state of the Properties panel.
            Code: src/model-service/{interactive,commands,properties}.ts. */
        perform action ask : RunModelEditCommand;
        perform action treeAddChild : SysMLEditorVsCode::'sysml.tree.addChild';
        perform action treeRename : SysMLEditorVsCode::'sysml.tree.rename';
        perform action treeConvert : SysMLEditorVsCode::'sysml.tree.convert';
        perform action treeRedefine : SysMLEditorVsCode::'sysml.tree.redefine';
        perform action treeReplaceReference : SysMLEditorVsCode::'sysml.tree.replaceReference';
        perform action treeSetType : SysMLEditorVsCode::'sysml.tree.setType';
        perform action treeReverse : SysMLEditorVsCode::'sysml.tree.reverse';
        perform action treeCreateRelationship : SysMLEditorVsCode::'sysml.tree.createRelationship';
        perform action treeEditExpression : SysMLEditorVsCode::'sysml.tree.editExpression';
        perform action treeDuplicate : SysMLEditorVsCode::'sysml.tree.duplicate';
        perform action treeExportPackage : SysMLEditorVsCode::'sysml.tree.exportPackage';
        perform action treeImportPackage : SysMLEditorVsCode::'sysml.tree.importPackage';
        perform action treeNewFromTemplate : SysMLEditorVsCode::'sysml.tree.newFromTemplate';
        perform action treeDelete : SysMLEditorVsCode::'sysml.tree.delete';
        perform action treeDeleteFile : SysMLEditorVsCode::'sysml.tree.deleteFile';
        perform action findReplace : SysMLEditorVsCode::'sysml.findReplace';
        perform action diagramDuplicate : SysMLEditorVsCode::'sysml.diagram.duplicate';
        perform action diagramDeleteImpact : SysMLEditorVsCode::'sysml.diagram.deleteImpact';
        perform action diagramDeleteFromModel : SysMLEditorVsCode::'sysml.diagram.deleteFromModel';
        port fromHost : ~ModelPort;
        port fromPropertiesView : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramHost : ModelPort;
        port toModelService : ModelPort;
        port toModelTree : ModelPort;
        port toUiDriver : CallPort;
        port toWorkspaceModel : CallPort;
    }
    #System part def WorkspaceModel {
        doc /* Keeps one shared model index in step with the workspace: initial scan with a progress tracker, file events, open documents and the main-thread side of the parse worker.
            Code: src/workspace/{workspace-model,scan-tracker,gone-file,parse-worker-client,parse-worker-protocol}.ts. */
        perform action scan : ScanWorkspace;
        port worker : WorkerPort;
        port fromEditApplier : ~CallPort;
        port fromHost : ~ModelPort;
        port fromMarkdownPreview : ~CallPort;
        port fromModelInteraction : ~CallPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toModelTree : ModelPort;
    }
    #System part def ParseWorker {
        doc /* The parse worker thread: gives precise syntax errors and the model of a file without blocking the extension host.
            Code: src/parse-worker.ts. */
        perform action parseInWorker : ParseInWorker;
        port host : ~WorkerPort;
        port toTypeScriptCore : ModelPort;
    }
    #System part def ProblemsPublisher {
        doc /* Publishes each file's problems, syntax errors and specification-rule results, to the Problems panel and keeps them current, with a cache per text and index revision.
            Code: src/diagnostics/{publisher,problems,spec-cache,spec-rules}.ts. */
        perform action publish : PublishProblems;
        port fromHost : ~ModelPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port vscodeApi : VsCodeApiPort;
    }
    #System part def DiagramLintPublisher {
        doc /* Runs the diagram linter (diagrams that are too big, idle lifelines) for saved .sysmld files and publishes its warnings to the Problems panel.
            Code: src/diagnostics/{diagram-publisher,lint-plan}.ts; src/diagram/lint.ts. */
        perform action lint : PublishDiagramLint;
        port fromDodafGenerator : ~ModelPort;
        port fromHost : ~ModelPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramHost : ModelPort;
    }

    /* ---- DiagramHost ---- */
    #System part def DiagramFileStore {
        doc /* Reads and writes .sysmld files atomically (a reader never sees a partial file), parses and canonicalises the format and detects a complete file.
            Code: src/diagram/{format,write-file,write-uri,read-settled}.ts. */
        perform action store : StoreDiagramFile;
        port files : FilePort;
        port fromDiagramAgentService : ~CallPort;
        port fromDiagramAuthoring : ~CallPort;
        port fromDiagramCommandBinding : ~CallPort;
        port fromDiagramCustomEditor : ~CallPort;
        port fromDiagramIndex : ~CallPort;
        port fromDiagramStyleEditor : ~CallPort;
        port fromDiagramViewModelBuilder : ~CallPort;
        port fromDodafGenerator : ~CallPort;
        port fromModelHost : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromToolchain : ~CallPort;
    }
    #System part def DiagramIndex {
        doc /* An index of the diagram files in the workspace: which diagram shows which element, and where an element is shown.
            Code: src/diagram/{diagram-index,shown-in}.ts. */
        perform action index : IndexDiagrams;
        port fromDiagramCommandBinding : ~ModelPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramFileStore : CallPort;
        port toDiagramViewModelBuilder : ModelPort;
    }
    #System part def DiagramCustomEditor {
        doc /* The .sysmld custom editor: the VS Code adapter around the document session, with the message protocol to the webview, intent checks, selection following and back and forward history.
            Code: src/diagram/{diagram-editor,session,open-phases,protocol,intent-check,crossing-store,selection-follow,gesture-drop,nav-history}.ts. */
        perform action host : HostDiagram;
        port panel : WebviewPort;
        port fromDiagramAgentService : ~CallPort;
        port fromDiagramCommandBinding : ~CallPort;
        port fromHost : ~CallPort;
        port fromMarkdownPreview : ~CallPort;
        port fromModelHost : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramAuthoring : CallPort;
        port toDiagramFileStore : CallPort;
        port toDiagramStyleEditor : CallPort;
        port toDiagramViewModelBuilder : ModelPort;
        port toModelTree : ModelPort;
        port toUiDriver : CallPort;
        port vscodeApi : VsCodeApiPort;
    }
    #System part def DiagramViewModelBuilder {
        doc /* Computes the plain-JSON view model the webview draws from a diagram and the model, resolves diagram references to elements and back, and reconciles a diagram with the model after edits; it also derives the allocate lines of the allocation records (allocation-lines.ts).
            Code: src/diagram/{view-model,relations,resolve,reconcile,route-fit,related,allocation-lines}.ts. */
        perform action viewModel : BuildDiagramViewModel;
        perform action reconcile : ReconcileDiagram;
        port fromDiagramAgentService : ~ModelPort;
        port fromDiagramAuthoring : ~ModelPort;
        port fromDiagramCommandBinding : ~ModelPort;
        port fromDiagramCustomEditor : ~ModelPort;
        port fromDiagramIndex : ~ModelPort;
        port fromDiagramStyleEditor : ~ModelPort;
        port fromDodafGenerator : ~CallPort;
        port fromHost : ~CallPort;
        port fromMarkdownPreview : ~CallPort;
        port fromModelHost : ~ModelPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramFileStore : CallPort;
    }
    #System part def DiagramAuthoring {
        doc /* Authoring helpers shared with the webview: creating a diagram from the model, the palette of valid kinds per diagram kind, default names, New Diagram naming, layout edits and copy and paste of nodes.
            Code: src/diagram/{authoring,create,palette,naming,new-diagram,edits,clipboard}.ts. */
        perform action author : AuthorDiagram;
        port fromDiagramAgentService : ~CallPort;
        port fromDiagramCommandBinding : ~CallPort;
        port fromDiagramCustomEditor : ~CallPort;
        port fromDiagramStyleEditor : ~CallPort;
        port fromDodafGenerator : ~CallPort;
        port fromModelHost : ~ModelPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramFileStore : CallPort;
        port toDiagramViewModelBuilder : ModelPort;
        port toModelTree : ModelPort;
    }
    #System part def DiagramStyleEditor {
        doc /* View state kept in the .sysmld file: style, frame, banner, hide, fade, pin, expose, legend and aspects, and the commands that ask for their values.
            Code: src/diagram/{style,style-commands,visibility,visibility-commands}.ts. */
        perform action style : StyleDiagram;
        port fromDiagramAgentService : ~CallPort;
        port fromDiagramCustomEditor : ~CallPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramAuthoring : CallPort;
        port toDiagramFileStore : CallPort;
        port toDiagramViewModelBuilder : ModelPort;
        port toUiDriver : CallPort;
    }
    #System part def DiagramCommandBinding {
        doc /* Registers the diagram commands: tree actions, New Diagram, pickers and the diagram file watcher.
            Code: src/diagram/commands.ts. */
        perform action register : RegisterDiagramCommands;
        perform action newDiagram : SysMLEditorVsCode::'sysml.newDiagram';
        perform action showInDiagram : SysMLEditorVsCode::'sysml.showInDiagram';
        perform action shownIn : SysMLEditorVsCode::'sysml.shownIn';
        perform action addToActiveDiagram : SysMLEditorVsCode::'sysml.addToActiveDiagram';
        perform action diagramAutoLayout : SysMLEditorVsCode::'sysml.diagram.autoLayout';
        perform action diagramSaveImage : SysMLEditorVsCode::'sysml.diagram.saveImage';
        perform action diagramCopyImage : SysMLEditorVsCode::'sysml.diagram.copyImage';
        perform action diagramBack : SysMLEditorVsCode::'sysml.diagram.back';
        perform action diagramForward : SysMLEditorVsCode::'sysml.diagram.forward';
        perform action diagramToggleSnap : SysMLEditorVsCode::'sysml.diagram.toggleSnap';
        perform action diagramToggleHelperLines : SysMLEditorVsCode::'sysml.diagram.toggleHelperLines';
        perform action diagramToggleLegend : SysMLEditorVsCode::'sysml.diagram.toggleLegend';
        perform action diagramShowHideParts : SysMLEditorVsCode::'sysml.diagram.showHideParts';
        perform action diagramDisplayRelated : SysMLEditorVsCode::'sysml.diagram.displayRelated';
        perform action diagramStyleNodes : SysMLEditorVsCode::'sysml.diagram.styleNodes';
        perform action diagramSetFrame : SysMLEditorVsCode::'sysml.diagram.setFrame';
        perform action diagramSetLegend : SysMLEditorVsCode::'sysml.diagram.setLegend';
        perform action diagramSetBanner : SysMLEditorVsCode::'sysml.diagram.setBanner';
        perform action diagramHideNodes : SysMLEditorVsCode::'sysml.diagram.hideNodes';
        perform action diagramFadeNodes : SysMLEditorVsCode::'sysml.diagram.fadeNodes';
        perform action diagramUnfadeNodes : SysMLEditorVsCode::'sysml.diagram.unfadeNodes';
        perform action diagramPinNodes : SysMLEditorVsCode::'sysml.diagram.pinNodes';
        perform action diagramUnpinNodes : SysMLEditorVsCode::'sysml.diagram.unpinNodes';
        perform action diagramShowHiddenNodes : SysMLEditorVsCode::'sysml.diagram.showHiddenNodes';
        perform action diagramHideContent : SysMLEditorVsCode::'sysml.diagram.hideContent';
        perform action diagramShowValuedContent : SysMLEditorVsCode::'sysml.diagram.showValuedContent';
        perform action diagramResetContent : SysMLEditorVsCode::'sysml.diagram.resetContent';
        perform action diagramFilterNodes : SysMLEditorVsCode::'sysml.diagram.filterNodes';
        perform action diagramExposePackage : SysMLEditorVsCode::'sysml.diagram.exposePackage';
        perform action diagramDisplayPaths : SysMLEditorVsCode::'sysml.diagram.displayPaths';
        perform action diagramToggleIcons : SysMLEditorVsCode::'sysml.diagram.toggleIcons';
        perform action diagramToggleInherited : SysMLEditorVsCode::'sysml.diagram.toggleInherited';
        perform action diagramSelectSameKind : SysMLEditorVsCode::'sysml.diagram.selectSameKind';
        perform action diagramSelectSameOwner : SysMLEditorVsCode::'sysml.diagram.selectSameOwner';
        perform action diagramCopyNodes : SysMLEditorVsCode::'sysml.diagram.copyNodes';
        perform action diagramPasteNodes : SysMLEditorVsCode::'sysml.diagram.pasteNodes';
        perform action diagramAlignLeft : SysMLEditorVsCode::'sysml.diagram.alignLeft';
        perform action diagramAlignRight : SysMLEditorVsCode::'sysml.diagram.alignRight';
        perform action diagramAlignTop : SysMLEditorVsCode::'sysml.diagram.alignTop';
        perform action diagramAlignBottom : SysMLEditorVsCode::'sysml.diagram.alignBottom';
        perform action diagramAlignCenter : SysMLEditorVsCode::'sysml.diagram.alignCenter';
        perform action diagramAlignMiddle : SysMLEditorVsCode::'sysml.diagram.alignMiddle';
        perform action diagramDistributeHorizontally : SysMLEditorVsCode::'sysml.diagram.distributeHorizontally';
        perform action diagramDistributeVertically : SysMLEditorVsCode::'sysml.diagram.distributeVertically';
        perform action diagramArrangeRow : SysMLEditorVsCode::'sysml.diagram.arrangeRow';
        perform action diagramArrangeColumn : SysMLEditorVsCode::'sysml.diagram.arrangeColumn';
        perform action diagramArrangeGrid : SysMLEditorVsCode::'sysml.diagram.arrangeGrid';
        perform action diagramSameWidth : SysMLEditorVsCode::'sysml.diagram.sameWidth';
        perform action diagramSameHeight : SysMLEditorVsCode::'sysml.diagram.sameHeight';
        perform action diagramSameSize : SysMLEditorVsCode::'sysml.diagram.sameSize';
        perform action diagramSaveAspect : SysMLEditorVsCode::'sysml.diagram.saveAspect';
        perform action diagramApplyAspect : SysMLEditorVsCode::'sysml.diagram.applyAspect';
        perform action diagramClearAspect : SysMLEditorVsCode::'sysml.diagram.clearAspect';
        perform action diagramDeleteAspect : SysMLEditorVsCode::'sysml.diagram.deleteAspect';
        port fromDiagramAgentService : ~CallPort;
        port fromHost : ~CallPort;
        port fromModelHost : ~ModelPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramAuthoring : CallPort;
        port toDiagramCustomEditor : CallPort;
        port toDiagramFileStore : CallPort;
        port toDiagramIndex : ModelPort;
        port toDiagramViewModelBuilder : ModelPort;
        port toModelTree : ModelPort;
        port toUiDriver : CallPort;
    }
    #System part def DiagramAgentService {
        doc /* The VS Code implementation of the diagram service the agent tools use: renders a diagram to an image, describes it as bounded JSON and guards the render queue and changed-on-disk writes.
            Code: src/diagram/{agent-service,agent-guards,describe}.ts. */
        perform action serveAgent : ServeDiagramToolsInEditor;
        port fromHost : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramAuthoring : CallPort;
        port toDiagramCommandBinding : CallPort;
        port toDiagramCustomEditor : CallPort;
        port toDiagramFileStore : CallPort;
        port toDiagramStyleEditor : CallPort;
        port toDiagramViewModelBuilder : ModelPort;
        port toMcp : CallPort;
    }

    /* ---- UiDriver ---- */
    #System part def UiCommandRunner {
        doc /* The editor side of the sysml_ui_* tools: the gate, the audit channel, the allowlisted command runner, prompt answers and the editor-context report.
            Code: src/agent-ui-driver.ts. */
        perform action drive : DriveEditorUi;
        perform action context : ReportEditorContext;
        port fromHost : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toModelTree : CallPort;
        port toUserActionRecorder : CallPort;
        port vscodeApi : VsCodeApiPort;
    }
    #System part def UserActionRecorder {
        doc /* Records the sysml.* commands that run and what the user did, so sysml_ui_wait_for_user can wait for the user's action and the tutor can guide.
            Code: src/command-events.ts. */
        perform action record : RecordUserAction;
        perform action guide : GuideUser;
        port fromDiagramHost : ~CallPort;
        port fromDodafGenerator : ~CallPort;
        port fromHost : ~CallPort;
        port fromModelHost : ~CallPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromUiCommandRunner : ~CallPort;
    }
    #System part def GestureReplayer {
        doc /* Replays the test gestures of the diagram and requirements webviews for the integration tests and the agent UI driver.
            Code: src/ui-gestures.ts. */
        perform action replay : ReplayUiGesture;
        port fromDiagramHost : ~CallPort;
        port fromRequirementsWebview : ~ModelPort;
    }

    /* ---- ModelTree ---- */
    #System part def TreeModel {
        doc /* Pure mapping from the model to tree nodes: the search query and the filters that keep the matches, the Libraries category, sort and name options, inheritance and related branches and workspace symbols.
            Code: src/tree/{tree-model,filters,options,related,symbols}.ts. */
        perform action browse : BrowseModel;
        perform action search : SearchModel;
        port fromDiagramHost : ~ModelPort;
        port fromHost : ~ModelPort;
        port fromModelHost : ~ModelPort;
        port fromNewEntryFlow : ~ModelPort;
        port fromPropertiesView : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromTreeProvider : ~ModelPort;
        port fromUiDriver : ~CallPort;
        port toTypeScriptCore : ModelPort;
    }
    #System part def TreeProvider {
        doc /* The VS Code adapter that renders the tree, handles drag and drop moves and keeps selection across refresh, with the delayed rescan of new folders.
            Code: src/tree/{tree-provider,drop,rescan-scheduler}.ts. */
        perform action renderTree : RenderModelTree;
        perform action goToDefinition : SysMLEditorVsCode::'sysml.goToDefinition';
        perform action treeOpenRelated : SysMLEditorVsCode::'sysml.tree.openRelated';
        port fromHost : ~ModelPort;
        port fromNewEntryFlow : ~CallPort;
        port fromUiDriver : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toTreeModel : ModelPort;
        port vscodeApi : VsCodeApiPort;
    }
    #System part def NewEntryFlow {
        doc /* New File, New Folder and New from Template commands of the tree: where the entry goes and how typed text becomes a name; and the Add Library Folder command.
            Code: src/tree/{new-entry,new-entry-flow,templates,library-commands}.ts. */
        perform action create : CreateFromTemplate;
        perform action addLibraryFolder : AddLibraryFolder;
        perform action treeNewFile : SysMLEditorVsCode::'sysml.tree.newFile';
        perform action treeNewFolder : SysMLEditorVsCode::'sysml.tree.newFolder';
        perform action librariesAddFolder : SysMLEditorVsCode::'sysml.libraries.addFolder';
        port fromHost : ~ModelPort;
        port fromModelHost : ~ModelPort;
        port fromUiDriver : ~CallPort;
        port toTreeModel : ModelPort;
        port toTreeProvider : CallPort;
    }
    #System part def RelationshipCreator {
        doc /* Create Relationship from a tree element: pick the other end among elements with a valid kind, then the kind.
            Code: src/tree/create-relationship.ts. */
        perform action relate : CreateRelationshipFromTree;
        port fromDiagramHost : ~ModelPort;
        port fromModelHost : ~ModelPort;
        port toTypeScriptCore : ModelPort;
    }

    /* ---- PropertiesView ---- */
    #System part def PropertiesPanelHost {
        doc /* Host side of the Properties view: sends the selected element's state to the webview and turns its edits into model operations.
            Code: src/tree/properties-view.ts. */
        perform action host : HostPropertiesPanel;
        port panel : WebviewPort;
        port fromHost : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toModelHost : ModelPort;
        port toModelTree : ModelPort;
        port vscodeApi : VsCodeApiPort;
    }
    #System part def PropertiesWebview {
        doc /* The Properties webview: renders the host's state as HTML and posts edits and clicks; it never reads the model itself.
            Code: src/webview/properties/**. */
        perform action edit : EditProperties;
        port host : ~WebviewPort;
        port toModelHost : ModelPort;
    }

    /* ---- SearchView ---- */
    #System part def SearchBoxHost {
        doc /* Host side of the search box above the tree: receives the typed text and passes it to the tree provider, which filters the tree with the query of TreeModel.
            Code: src/tree/search-view.ts. */
        perform action host : HostSearchBox;
        port panel : WebviewPort;
        port fromHost : ~CallPort;
        port vscodeApi : VsCodeApiPort;
    }
    #System part def SearchWebview {
        doc /* The search webview: one input with a clear button that posts its text to the host; the search itself runs in TreeModel.
            Code: src/webview/search/**. */
        perform action readQuery : ReadSearchQuery;
        port host : ~WebviewPort;
    }

    /* ---- DodafGenerator ---- */
    #System part def DodafPlanner {
        doc /* Plans which DoDAF views to produce from a model, the view mapping as data, the plan checks (empty views, missing measurable requirement, missing standard), allocation of functions to systems and the SV-1 structure.
            Code: src/dodaf/{plan,mapping,checks,diagram-builds,allocation,structure}.ts. */
        perform action plan : CheckDoDAFPlan;
        port fromDodafDocumentWriter : ~ModelPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramHost : CallPort;
        port toDodafLibrary : CallPort;
        port toDodafTableBuilder : ModelPort;
        port toModelHost : ModelPort;
    }
    #System part def DodafTableBuilder {
        doc /* Builds the DoDAF tables (AV, CV, OV-4, OV-5a, SV-5a, StdV-1, DIV-2 and the dictionaries) and renders them as Markdown and CSV.
            Code: src/dodaf/tables/**; src/dodaf/render.ts. */
        perform action tables : BuildDodafTables;
        port fromDodafDocumentWriter : ~ModelPort;
        port fromDodafPlanner : ~ModelPort;
        port toTypeScriptCore : ModelPort;
        port toDodafLibrary : CallPort;
    }
    #System part def DodafDocumentWriter {
        doc /* Generates the DoDAF document: creates or reuses diagrams, requests images, writes tables and the document from rendered sections.
            Code: src/dodaf/{generate,document,workspace-files}.ts. */
        perform action generate : GenerateDoDAF;
        port files : FilePort;
        port fromDodafCommandFlow : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramHost : CallPort;
        port toDodafLibrary : CallPort;
        port toDodafPlanner : ModelPort;
        port toDodafTableBuilder : ModelPort;
        port toMcp : CallPort;
    }
    #System part def DodafLibrary {
        doc /* The DoDAF annotation library: selects elements by metadata and copies the bundled library files (DoDAF.sysml, NasaSE.sysml) into the workspace.
            Code: src/dodaf/library.ts. */
        perform action addLibrary : CopyBundledLibrary;
        perform action dodafAddLibrary : SysMLEditorVsCode::'sysml.dodaf.addLibrary';
        perform action nasaSeAddLibrary : SysMLEditorVsCode::'sysml.nasaSe.addLibrary';
        port fromDodafCommandFlow : ~CallPort;
        port fromDodafDocumentWriter : ~CallPort;
        port fromDodafPlanner : ~CallPort;
        port fromDodafTableBuilder : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toHost : CallPort;
    }
    #System part def DodafCommandFlow {
        doc /* The picker flow and registration of the DoDAF commands.
            Code: src/dodaf/{command-flow,commands}.ts. */
        perform action commands : RunDodafCommand;
        perform action dodafGenerate : SysMLEditorVsCode::'sysml.dodaf.generate';
        port toTypeScriptCore : ModelPort;
        port toDodafDocumentWriter : CallPort;
        port toDodafLibrary : CallPort;
        port toMcp : CallPort;
        port toUiDriver : CallPort;
        port vscodeApi : VsCodeApiPort;
    }

}

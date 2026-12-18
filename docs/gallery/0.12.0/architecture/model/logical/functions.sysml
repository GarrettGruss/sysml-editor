/* Logical functions of the SysML Editor. Each is performed by exactly one component in structure/system.sysml. */
package SysMLEditorFunctions {
    private import SysMLEditorData::*;
    private import DoDAF::*;

    doc /* What the system does, independent of which source file does it. */

    #SystemFunction action def Parse {
        doc /* Turn SysML v2 or KerML text into a lossless syntax tree; accepts the full official grammar. Performed by SyntaxTreeParser; code: crates/sysml-core/src/cst.rs; crates/sysml-core/src/parser/mod.rs; crates/sysml-core/src/parser/grammar/**. */
        in text : SysmlText;
        out tree : SyntaxTree;
        action tokenize : TokenizeSource;
    }
    #SystemFunction action def IndexModel {
        doc /* Resolve names and build the element graph with stable element IDs. Performed by ElementGraph; code: crates/sysml-core/src/model/mod.rs; crates/sysml-core/src/model/names.rs. */
        in tree : SyntaxTree;
        out model : ModelSnapshot;
        action resolveNames : ResolveNames;
    }
    #SystemFunction action def ValidateModel {
        doc /* Report syntax errors, unresolved names and SysML v2 rule violations. Performed by RuleValidator; code: crates/sysml-core/src/validate.rs. */
        in model : ModelSnapshot;
        out problems : Diagnostic;
    }
    #SystemFunction action def PlanEdit {
        doc /* Compute the text edits for a model change; the server plans, it does not write files. Dispatches an operation to the finer planners and itself plans redefinitions, specializations and subsettings (edit/redefine.rs, specialize.rs, shorthand.rs), which have no finer function. Performed by PlanEngine; code: crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/text.rs. */
        in intent : EditIntent;
        in model : ModelSnapshot;
        out plan : EditPlan;
        action member : PlanMemberChange;
        action rename : PlanRename;
        action property : PlanPropertyChange;
        action connectionPlan : PlanConnection;
        action behavior : PlanBehaviorEdit;
        action requirementPlan : PlanRequirementEdit;
        action variability : PlanVariabilityEdit;
        action syncDiagrams : SyncDiagramsWithEdit;
        action findReplace : FindReplace;
        action exportPackage : ExportPackage;
        action batch : RunOperationBatch;
    }
    #SystemFunction action def BuildDiagramChanges {
        doc /* Build the changes a model edit forces on the diagram documents (a node for a new element, entries removed on delete, retargeted, reconnected, named and nested entries), each with apply and revert, and compose them with the edit so one undo reverses both (placeElementChange, removeEntriesChange, composeChanges and the others in src/model-service/diagram-changes.ts). Performed by ModelService, whose service.ts builds them; EditApplier forces them onto the files. */
        in plan : EditPlan;
        out change : DiagramChange;
    }
    #SystemFunction action def ApplyEdit {
        doc /* Apply a plan to the documents and save it at once, so text and graphical editors agree. Performed by EditApplier; code: src/model-service/{vscode-host,undo}.ts; it forces the diagram changes that BuildDiagramChanges made onto the diagram files (forceDiagramChange of vscode-host.ts). */
        in plan : EditPlan;
        out saved : SysmlText;
    }
    #SystemFunction action def SerializeDiagram {
        doc /* Read and write a diagram file, keeping layout and style in memory until the user saves. Performed by DiagramFileCodec; code: crates/sysml-core/src/diagram/mod.rs. */
        in document : DiagramDocument;
        out saved : DiagramDocument;
        action migrate : MigrateDiagram;
    }
    #SystemFunction action def LayOutDiagram {
        doc /* Compute node positions and edge routes for a diagram in the webview. Performed by StructureLayout; code: src/webview/diagram/{layout,geometry}.ts. */
        in document : DiagramDocument;
        out scene : DiagramScene;
        action arrange : ArrangeSelection;
        action sequence : LayOutSequence;
        action routeEdges : RouteEdges;
    }
    #SystemFunction action def RenderDiagram {
        doc /* Draw a laid-out diagram and turn gestures into edit intents. Performed by SvgNotation; code: src/webview/diagram/{svg,renderer,legend,cull,metrics,arial-measure}.ts; src/webview/diagram/diagram.css. */
        in scene : DiagramScene;
        out intent : EditIntent;
        action gestures : HandleDiagramGesture;
        action controls : OperateDiagramControls;
    }
    #SystemFunction action def EditRequirements {
        doc /* Show requirements as a document and table and turn edits into intents. Performed by RequirementsDocumentView; code: src/webview/requirements/{main,doc-menu}.ts; src/webview/requirements/requirements.css. */
        in model : ModelSnapshot;
        out intent : EditIntent;
        action matrix : ShowVerificationMatrix;
        action configurations : ShowConfigurationsTable;
    }
    #SystemFunction action def BrowseModel {
        doc /* Show the element tree and turn tree actions into intents. Performed by TreeModel; code: src/tree/{tree-model,filters,options,related,symbols}.ts. */
        in model : ModelSnapshot;
        out intent : EditIntent;
        action renderTree : RenderModelTree;
        action relate : CreateRelationshipFromTree;
    }
    #SystemFunction action def ServeTools {
        doc /* Answer agent tool calls over MCP and the command line against the model. Performed by ToolDispatcher; code: crates/sysml-core/src/tools/{mod,service,write,guide_tool}.rs. */
        in call : ToolCall;
        out result : ToolResult;
        action validateInput : ValidateToolInput;
        action serveRead : ServeReadTools;
        action serveEdit : ServeEditTools;
        action serveDiagram : ServeDiagramTools;
        action serveRequirements : ServeRequirementsTools;
    }
    #SystemFunction action def GenerateDoDAF {
        doc /* Produce the DoDAF 2.02 views from annotated model elements. Performed by DodafDocumentWriter; code: src/dodaf/{generate,document,workspace-files}.ts. */
        in model : ModelSnapshot;
        out document : DoDAFDocument;
        action tables : BuildDodafTables;
        action planCheck : CheckDoDAFPlan;
    }
    #SystemFunction action def LoadProject {
        doc /* Read sysml.toml and sysml.lock, resolve dependencies and select the project files. Performed by ProjectScope; code: crates/sysml-core/src/project.rs. */
        in manifest : ProjectManifest;
        out text : SysmlText;
        action parseManifest : ParseManifest;
        action resolve : ResolveDependencies;
    }
    #SystemFunction action def ExtractPhysical {
        doc /* Generate the physical SysML model from source code, reusing element IDs across moves. Performed by ExtractorFramework; code: crates/sysml-physical/src/extract/mod.rs. */
        in code : SysmlText;
        out physical : PhysicalModel;
        action rustFacts : ExtractRustFacts;
        action typeScriptFacts : ExtractTypeScriptFacts;
        action pythonFacts : ExtractPythonFacts;
        action buildModel : BuildPhysicalModel;
        action assignIds : AssignPhysicalIds;
    }
    #SystemFunction action def CheckDrift {
        doc /* Report logical functions without allocation, untraced code and allocations to removed code. Performed by DriftChecker; code: crates/sysml-physical/src/check.rs. */
        in physical : PhysicalModel;
        in allocations : AllocationFile;
        out problems : Diagnostic;
        action allocations : ReadWriteAllocations;
    }
    #SystemFunction action def RouteLspRequest {
        doc /* Hold the model of a workspace and answer editor requests over the language server protocol. Performed by LspRouter; code: crates/sysml-ls/src/lib.rs. */
        in request : LspMessage;
        out response : LspMessage;
        action syncDocuments : SyncDocuments;
        action publishDiagnostics : PublishServerDiagnostics;
        action announceChange : AnnounceModelChange;
        action watchFiles : WatchWorkspaceFiles;
        action applyToDisk : ApplyPlanToDisk;
        action assist : ProvideEditorAssist;
        action navigate : NavigateModel;
        action query : QueryModel;
        action servePlans : ServePlans;
        action preview : PreviewEdit;
        action readDiagram : ReadDiagramFile;
    }
    #SystemFunction action def RunCommand {
        doc /* Run one command-line verb, headless or against a running editor. Performed by CommandDispatcher; code: crates/sysml-cli/src/commands.rs. */
        in args : ToolCall;
        out output : ToolResult;
        action parseArgs : ParseArguments;
        action help : RenderHelp;
        action editVerb : ComposeEditVerb;
        action headless : LoadWorkspaceHeadless;
        action backend : SelectBackend;
        action envelope : WriteEnvelope;
    }
    #SystemFunction action def BridgeMcp {
        doc /* Relay MCP stdio traffic of an agent to the model server of the open workspace. Performed by BridgeRelay; code: src/mcp/bridge-core.ts. */
        in call : ToolCall;
        out result : ToolResult;
    }

    #SystemFunction action def RouteIntentToServer {
        doc /* Forward an intent from a webview, the tree, the requirements editor or a diagram to the language server as a model/plan request and hand back the plan it answers with (ServerPlanner). Agent tool calls go through RouteToolCall. Performed by PlanClient; code: src/client/plan-requests.ts. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PublishProblems {
        doc /* Show the problems of the model and of diagram files in the editor's Problems view. Performed by ProblemsPublisher; code: src/diagnostics/{publisher,problems,spec-cache,spec-rules}.ts. */
        in problems : Diagnostic;
        out shown : Diagnostic;
        action diagramLint : PublishDiagramLint;
    }
    #SystemFunction action def HostDiagram {
        doc /* Open a diagram file, exchange messages with its webview, resolve its elements against the model and keep layout and style unsaved until the user saves. Performed by DiagramCustomEditor; code: src/diagram/{diagram-editor,session,open-phases,protocol,intent-check,crossing-store,selection-follow,gesture-drop,nav-history}.ts. */
        in document : DiagramDocument;
        in message : WebviewMessage;
        out intent : EditIntent;
        action store : StoreDiagramFile;
        action viewModel : BuildDiagramViewModel;
        action reconcile : ReconcileDiagram;
    }
    #SystemFunction action def PreviewMarkdownDiagram {
        doc /* Show the diagrams a Markdown file links to inside the Markdown preview, without writing anything. Performed by PreviewHost; code: src/markdown/preview.ts. */
        in markdown : MarkdownDocument;
        in model : ModelSnapshot;
        out scene : DiagramScene;
    }
    #SystemFunction action def DriveEditorUi {
        doc /* Serve the sysml_ui_* tools: run an allowlisted editor command, answer open prompts, replay diagram and requirements gestures, highlight an element and wait for the user to act. Performed by UiCommandRunner; code: src/agent-ui-driver.ts. */
        in call : ToolCall;
        out result : ToolResult;
        action replay : ReplayUiGesture;
        action guide : GuideUser;
        action highlight : HighlightElement;
    }
    #SystemFunction action def ReportEditorContext {
        doc /* Report what the user is looking at: the diagram selection, the tree, requirements and text selections, and which surface was used last. Performed by UiCommandRunner; code: src/agent-ui-driver.ts. */
        in call : ToolCall;
        out result : ToolResult;
    }

    /* ---- Core ---- */
    #SystemFunction action def FormatSource {
        doc /* Rewrite source text in the canonical layout, keeping comments; today a placeholder that returns its input unchanged (sysml-core lib.rs format_stub, called by sysml format). Performed by SourceFormatter; code: crates/sysml-core/src/lib.rs. */
        in text : SysmlText;
        out formatted : SysmlText;
    }
    #SystemFunction action def QueryModel {
        doc /* Find elements by name pattern, qualified name or kind and return their tree and details; serves model/tree, model/element, model/documents and sysml query (model_api.rs). Performed by ModelQueryApi; code: crates/sysml-core/src/model_api.rs. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def ReconcileIds {
        doc /* Give every element a stable ID in the sidecar and keep it across edits, renames and moves. Performed by IdReconciler; code: crates/sysml-core/src/ids/reconcile.rs. */
        in model : ModelSnapshot;
        out ids : ModelSnapshot;
    }
    #SystemFunction action def HoldWorkspace {
        doc /* Load the project files, keep the parsed workspace and re-parse incrementally; cache the snapshot. Performed by WorkspaceIndex; code: crates/sysml-core/src/workspace.rs. */
        in manifest : ProjectManifest;
        out model : ModelSnapshot;
        action reparse : ReparseIncrementally;
        action cacheParsed : CacheParsedFiles;
        action loadLibrary : LoadStandardLibrary;
    }
    #SystemFunction action def ProvideEditorAssist {
        doc /* Answer hover and completion queries for the editor (assist.rs); definition, references and symbols are NavigateModel. Performed by EditorAssist; code: crates/sysml-core/src/assist.rs. */
        in request : LspMessage;
        out response : LspMessage;
    }
    #SystemFunction action def AnalyzeImpact {
        doc /* List what deleting an element would affect: the references to it and the diagram nodes that show it. Performed by DeleteImpactAnalyzer; code: crates/sysml-core/src/edit/delete_impact.rs. */
        in intent : EditIntent;
        out impact : ToolResult;
    }
    #SystemFunction action def FindReplace {
        doc /* Preview and apply a find and replace over element names and documentation as one edit. Performed by FindReplaceEngine; code: crates/sysml-core/src/edit/find_replace.rs. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def ExportPackage {
        doc /* Move a package into its own file, rewriting imports, or add a private import of a package from another file. Performed by PackageExporter; code: crates/sysml-core/src/edit/export_package.rs. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PlanBehaviorEdit {
        doc /* Plan edits to states, transitions, actions and use case members. Performed by BehaviorEditor; code: crates/sysml-core/src/edit/{behavior,behavior_model,use_case}.rs. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def MigrateDiagram {
        doc /* Upgrade an older diagram file to the current .sysmld version. Performed by DiagramMigrator; code: crates/sysml-core/src/diagram/migrate.rs. */
        in document : DiagramDocument;
        out migrated : DiagramDocument;
    }
    #SystemFunction action def ResolveDependencies {
        doc /* Resolve the dependencies of sysml.toml from paths, library folders and bundled libraries, and write sysml.lock. Performed by DependencyResolver; code: crates/sysml-core/src/resolver.rs; crates/sysml-core/src/dependencies.rs. */
        in manifest : ProjectManifest;
        out lock : ProjectManifest;
        action writeLock : WriteLockFile;
    }
    #SystemFunction action def InitProject {
        doc /* Create a sysml.toml project manifest, optionally inferring the scope from a folder. Performed by ProjectScope; code: crates/sysml-core/src/project.rs. */
        in args : ToolCall;
        out manifest : ProjectManifest;
    }
    #SystemFunction action def ExportArchive {
        doc /* Write a project as a KerML project archive (.kpar), optionally with diagrams. Performed by ProjectArchive; code: crates/sysml-core/src/kpar.rs. */
        in manifest : ProjectManifest;
        out archive : SysmlText;
    }
    #SystemFunction action def ImportArchive {
        doc /* Unpack a .kpar archive into a new folder. Performed by ProjectArchive; code: crates/sysml-core/src/kpar.rs. */
        in archive : SysmlText;
        out text : SysmlText;
    }

    /* ---- Language server ---- */
    #SystemFunction action def ShareWorkspaceModel {
        doc /* Hold one workspace model for every connection of a server process. Performed by WorkspaceHub; code: crates/sysml-ls/src/hub.rs. */
        in request : LspMessage;
        out model : ModelSnapshot;
    }
    #SystemFunction action def ServePlans {
        doc /* Answer model/plan requests with the edit plan for an intent, refusing a plan made against stale document versions (sysml-ls plan.rs). Performed by PlanService; code: crates/sysml-ls/src/plan.rs. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PublishServerEndpoint {
        doc /* Listen on stdio, a socket or a pipe and report the live endpoint to the on_listen callback (socket.rs listen; the callback writes the record that the command line discovers, WriteServerRecord). Performed by SocketListener; code: crates/sysml-ls/src/socket.rs. */
    }

    /* ---- Command line ---- */
    #SystemFunction action def WriteEnvelope {
        doc /* Print a command result as text or as the JSON envelope and set the exit code. Performed by CliEnvelope; code: crates/sysml-cli/src/envelope.rs. */
        in result : ToolResult;
        out output : ToolResult;
    }
    #SystemFunction action def SelectBackend {
        doc /* Choose a live language server or a headless run on the files on disk. Performed by ServerDiscovery; code: crates/sysml-cli/src/discovery.rs. */
        in args : ToolCall;
        out backend : ToolCall;
        action discover : DiscoverServer;
    }

    #SystemFunction action def WriteServerRecord {
        doc /* Write the discovery record of a live language server into .sysml/server.json of each workspace root once the server listens (pid, extension, server version, start time, transport, socket), add .sysml/.gitignore, and use server.PID.json when another live server owns server.json (write_record in crates/sysml-cli/src/discovery.rs; `sysml server` passes it to the language server as its on_listen callback). Performed by ServerDiscovery. */
        in endpoint : ServerEndpoint;
        out record : SysmlText;
    }

    /* ---- Physical model ---- */
    #SystemFunction action def AllocateLogical {
        doc /* Write or remove an allocation from a logical element to a physical element or folder glob. Performed by AllocationEditor; code: crates/sysml-physical/src/allocate.rs. */
        in request : ToolCall;
        out allocations : AllocationFile;
        action allocations : ReadWriteAllocations;
    }
    #SystemFunction action def RunPhysicalVerb {
        doc /* Read the [physical] settings and run extract, check or allocate for the command line and the agent tools. Performed by PhysicalVerbRunner; code: crates/sysml-physical/src/{lib,run}.rs. */
        in request : ToolCall;
        out report : ToolResult;
        action config : ReadPhysicalConfig;
    }

    /* ---- Extension host ---- */
    #SystemFunction action def ActivateExtension {
        doc /* Register commands, views, custom editors, the Markdown plugin and the MCP provider when VS Code activates the extension. Performed by Activation; code: src/extension.ts. */
        action selectCore : SelectCore;
        action superviseServer : SuperviseServer;
        action scanWorkspace : ScanWorkspace;
        action registerChannels : RegisterAgentChannels;
        action registerDiagram : RegisterDiagramCommands;
        action registerRequirements : RegisterRequirementsCommands;
        action supportManifest : SupportProjectManifest;
    }
    #SystemFunction action def SelectCore {
        doc /* Choose the Rust or the TypeScript core by the sysml.core setting and find the server binary. Performed by CoreSelector; code: src/client/core-setting.ts. */
    }
    #SystemFunction action def SuperviseServer {
        doc /* Start the language server, restart it after a crash and stop it on deactivate. Performed by ServerSupervisor; code: src/client/{index,supervisor,restart-policy}.ts. */
    }
    #SystemFunction action def ScanWorkspace {
        doc /* Scan the workspace files in a parse worker and keep documents in step with disk and editors. Performed by WorkspaceModel; code: src/workspace/{workspace-model,scan-tracker,gone-file,parse-worker-client,parse-worker-protocol}.ts. */
        in text : SysmlText;
        out model : ModelSnapshot;
    }
    #SystemFunction action def AuthorDiagram {
        doc /* Create a diagram, add and remove nodes, connect elements and apply aspects, from commands or tools. Performed by DiagramAuthoring; code: src/diagram/{authoring,create,palette,naming,new-diagram,edits,clipboard}.ts. */
        in intent : EditIntent;
        out document : DiagramDocument;
    }
    #SystemFunction action def StyleDiagram {
        doc /* Hide, fade, pin, expose and style diagram nodes, frame and banner; view state only. Performed by DiagramStyleEditor; code: src/diagram/{style,style-commands,visibility,visibility-commands}.ts. */
        in intent : EditIntent;
        out document : DiagramDocument;
    }
    #SystemFunction action def CreateFromTemplate {
        doc /* Create a new file, folder or element from a template from the model tree. Performed by NewEntryFlow; code: the template text and package naming in src/tree/templates.ts (templateText, packageNameFor, freePackageName) and the target, default name and name check in src/tree/new-entry.ts (newEntryTarget, defaultName, validateName). The prompts that drive it are the class of new-entry-flow.ts, and library-commands.ts adds a library folder, which is not a template. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def EditProperties {
        doc /* Show and edit the selected element in the Properties view. Performed by PropertiesWebview; code: src/webview/properties/**. */
        in model : ModelSnapshot;
        out intent : EditIntent;
    }
    #SystemFunction action def SearchModel {
        doc /* Filter the Model tree by the text of the search box: parse the free text and the kind:, in:, under: and doc: tokens (parseSearchQuery) and keep the matching nodes with the path to them (buildElementFilter, buildDiagramFilter, buildAllFilter in src/tree/tree-model.ts); stepping through the matches is stepMatch of ModelTreeProvider. Performed by TreeModel; code: src/tree/tree-model.ts. */
        in query : WebviewMessage;
        out model : ModelSnapshot;
    }
    #SystemFunction action def ReadSearchQuery {
        doc /* Read the text typed in the search box (sent 150 ms after the last key; Escape and the clear button empty it) and post it to the host as a query message, and show the text the host sets. Performed by SearchWebview; code: src/webview/search/main.ts (the message is SearchQuery of SysMLEditorWebview). */
        in text : UserGesture;
        out query : WebviewMessage;
    }
    #SystemFunction action def GuideUser {
        doc /* Highlight an element for the tutor and wait until the user acts. Performed by UserActionRecorder; code: src/command-events.ts. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def HighlightElement {
        doc /* Draw the tutor highlight and callout in a webview. Performed by WebviewHighlighter; code: src/webview/shared/**. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def CopyBundledLibrary {
        doc /* Copy a bundled library file (DoDAF.sysml or NasaSE.sysml) from the extension's resources into the workspace root without overwriting an existing file. Performed by DodafLibrary; code: src/dodaf/library.ts (addLibrary), called by src/dodaf/commands.ts. */
    }
    #SystemFunction action def CopyDocumentAnnotations {
        doc /* Copy the bundled DocumentAnnotations.sysml into a workspace folder without overwriting an existing file; the requirements editor's own copy, separate from CopyBundledLibrary. Performed by RequirementsCommandSet; code: src/requirements/commands.ts. */
    }
    #SystemFunction action def AddLibraryFolder {
        doc /* Record a folder inside the workspace as a read-only user library in the sysml.libraries.folders setting, never in the model. Performed by NewEntryFlow; code: src/tree/library-commands.ts. */
        in folder : UserGesture;
    }
    #SystemFunction action def CheckDoDAFPlan {
        doc /* Report DoDAF plan gaps: missing tags, views and traceability. Performed by DodafPlanner; code: src/dodaf/{plan,mapping,checks,diagram-builds,allocation,structure}.ts. */
        in model : ModelSnapshot;
        out problems : Diagnostic;
    }

    /* ---- Diagram webview ---- */
    #SystemFunction action def HandleDiagramGesture {
        doc /* Turn selection, drag, resize, connect, route, drop, menu and keyboard gestures into diagram edits and edit intents. Performed by GestureEngine; code: src/webview/diagram/{interaction,scene,view-input,lasso,guides,snap,connect}.ts. */
        in scene : DiagramScene;
        out intent : EditIntent;
    }
    #SystemFunction action def ExportDiagramImage {
        doc /* Save or copy a diagram as an SVG or PNG image. The SVG text is drawn by RenderDiagram (SvgNotation: buildSvg, wrapStandalone, exportBackground in svg.ts) and the save dialog, the PNG conversion and the clipboard are the host's (DiagramCustomEditor, diagram-editor.ts); this function is the part the image exporter owns, the mapping of node boxes and the tutor frame and callout into the window export (exportBox, exportHighlight in export-map.ts). Performed by ImageExporter. */
        in scene : DiagramScene;
        out image : DiagramScene;
    }

    /* ---- Requirements editor ---- */
    #SystemFunction action def BuildRequirementsDocument {
        doc /* Build the requirements document, with its numbering and annotations, from the model. Performed by RequirementsDocumentModel; code: src/requirements/{document-model,document-markdown,markdown,gaps,queries,relations}.ts. */
        in model : ModelSnapshot;
        out document : MarkdownDocument;
    }
    #SystemFunction action def BuildVerificationMatrix {
        doc /* Build the verification matrix from the model and render it as Markdown or CSV for export. Performed by VerificationMatrixBuilder; code: src/requirements/{matrix,matrix-attributes,matrix-shape}.ts. */
        in model : ModelSnapshot;
        out result : ToolResult;
    }
    #SystemFunction action def ExportRequirementsMarkdown {
        doc /* Write the requirements document as Markdown. Performed by RequirementsDocumentModel; code: src/requirements/{document-model,document-markdown,markdown,gaps,queries,relations}.ts. */
        in document : MarkdownDocument;
        out saved : MarkdownDocument;
    }

    /* ---- Markdown preview ---- */
    #SystemFunction action def RenderMarkdownDiagram {
        doc /* Draw the diagram linked from a Markdown file in the preview webview. Performed by MarkdownWebview; code: src/webview/markdown/**. */
        in scene : DiagramScene;
        out shown : DiagramScene;
    }

    /* ---- MCP ---- */
    #SystemFunction action def ServeMcpSession {
        doc /* Serve MCP in the extension host: a node:http server on 127.0.0.1 with a random port that accepts POST at /mcp with a per-session bearer token, lists the tools and forwards each call to the tool handlers. Agents reach it through the stdio bridge (BridgeMcp) or an MCP client of VS Code. Performed by McpHttpServer; code: src/mcp/server.ts. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def RegisterAgentChannels {
        doc /* Register the MCP server and the skills with the agent clients named by sysml.agent.channels. Performed by AgentIntegrationAdapter; code: src/agent-integration.ts. */
        action planChannels : PlanAgentChannels;
        action controlServer : ControlMcpServer;
    }
    #SystemFunction action def InstallAgentSkills {
        doc /* Copy the bundled skill texts into an agent skills folder. Performed by AgentSkills; code: src/skills/**. */
    }

    /* ---- Build, test and release ---- */
    #SystemFunction action def BundleExtension {
        doc /* Generate the parser, skills and manifest and bundle the extension, webviews, MCP bridge and binaries. Performed by ExtensionBundler; code: esbuild.mjs. Allocated by a glob to a file the physical extraction does not read yet (not TypeScript or Rust); tracked in #729, planned for v0.13.0. */
        action generate : GenerateSources;
    }
    #SystemFunction action def GateParser {
        doc /* Compare the parser with the vendored grammar and the official example models. Performed by TsParserGate; code: scripts/{parser-gate,check-dfa-snapshot,reference-dump,parser-bench}.ts. */
    }
    #SystemFunction action def RunCiChecks {
        doc /* Run the pull request checks, including the architecture model check and the drift check. Performed by CiWorkflow; code: .github/workflows/ci.yml, which runs the scripts it is allocated to. */
        action parserGate : GateParser;
        action rustParserGate : GateRustParser;
        action vsix : CheckVsix;
    }
    #SystemFunction action def PublishRelease {
        doc /* Build the platform binaries and the VSIX on a version tag and publish the GitHub release (release.yml, jobs binaries and release; the gallery job is BuildGallery and runs on its own). Performed by ReleaseWorkflow; code: .github/workflows/release.yml, which runs the scripts it is allocated to. */
        action bundle : BundleExtension;
        action packageTargets : PackageTargets;
        action vsix : CheckVsix;
    }
    #SystemFunction action def BuildGallery {
        doc /* Build the acceptance gallery and deploy it to GitHub Pages: the gallery job of release.yml, started by the tag and independent of the release job (no needs). Performed by GalleryBuilder; code: scripts/{gallery-build,gallery-lib}.ts. */
    }

    /* ---- Core subcomponents ---- */
    #SystemFunction action def TokenizeSource {
        doc /* Split source text into lossless tokens, every byte in exactly one token (lexer.rs). */
        in text : SysmlText;
        out tokens : TokenStream;
    }
    #SystemFunction action def ParseWithTypeScriptCore {
        doc /* Parse text with the ANTLR-based TypeScript parser when sysml.core is typescript or compare (src/parser). */
        in text : SysmlText;
        out tree : SyntaxTree;
    }
    #SystemFunction action def ResolveNames {
        doc /* Look up a name in scope following the SysML rules for imports, inheritance, aliases and feature chains (resolve.rs). */
        in tree : SyntaxTree;
        out model : ModelSnapshot;
    }
    #SystemFunction action def NavigateModel {
        doc /* Answer definition, references, prepare-rename, rename edits and symbol queries at an offset (nav.rs), and list what an element references and what references it (tools/read.rs related over edit/refscan.rs). */
        in request : LspMessage;
        out response : LspMessage;
    }
    #SystemFunction action def IndexModelTypeScript {
        doc /* Build the element graph with the TypeScript model index (src/model). */
        in tree : SyntaxTree;
        out model : ModelSnapshot;
    }
    #SystemFunction action def PersistElementIds {
        doc /* Read and write the .sysml/ids.json sidecar in its fixed layout with tombstones (ids/sidecar.rs). */
        in ids : IdSidecar;
        out saved : IdSidecar;
    }
    #SystemFunction action def TrackLiveIds {
        doc /* Hold the ID of every element of the running workspace and look elements up by ID (ids/live.rs). */
        in model : ModelSnapshot;
        out ids : IdSidecar;
    }
    #SystemFunction action def ReparseIncrementally {
        doc /* Re-parse only the changed file and validate its dependents at the current revision (engine.rs, pipeline.rs). */
        in text : SysmlText;
        out model : ModelSnapshot;
    }
    #SystemFunction action def CacheParsedFiles {
        doc /* Keep the parsed tree of each file by content so unchanged files are not parsed again (cache.rs). */
        in text : SysmlText;
        out tree : SyntaxTree;
    }
    #SystemFunction action def LoadStandardLibrary {
        doc /* Decode the embedded standard-library snapshot into library element trees at start (snapshot.rs, snapshot_codec.rs). */
        out model : ModelSnapshot;
    }
    #SystemFunction action def RunOperationBatch {
        doc /* Run many tool operations as one all-or-nothing transaction and return one plan (apply.rs). */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PlanMemberChange {
        doc /* Plan the creation, insertion, move, nesting, duplication or deletion of members (edit/add_element.rs, insert.rs, move_member.rs, nest.rs, duplicate.rs, delete.rs). */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PlanRename {
        doc /* Plan a rename with every reference, and the repairs that change a kind keyword, replace a reference or reverse a statement (edit/rename.rs, refs.rs, refscan.rs, repair.rs). */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PlanPropertyChange {
        doc /* Plan a change of one element's short name, multiplicity, direction, visibility, type, comment, expression or metadata tag (edit/props.rs, comment.rs, expression.rs, tagging.rs). */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PlanConnection {
        doc /* Plan a connector, interface, flow, binding or other relationship between two elements, checked against the table of valid kinds (edit/connect.rs, kinds.rs). */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PlanRequirementEdit {
        doc /* Plan the verify and derivation relationships of requirements, their parts (require and assume constraints, stakeholders, framed concerns) and document sections and paragraphs; creating or moving a requirement is PlanMemberChange (edit/requirements.rs, requirement_parts.rs). */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PlanVariabilityEdit {
        doc /* Plan variation points, variants and their configuration (edit/variability.rs). */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def SyncDiagramsWithEdit {
        doc /* Add to a plan the diagram file changes that keep diagrams valid after a model edit (edit/diagrams.rs). */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PlanEditTypeScript {
        doc /* Plan an edit with the TypeScript planner when sysml.core is typescript or compare (src/edit). */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def ValidateToolInput {
        doc /* Check a tool call's arguments against the input schema before the handler runs (tools/schema.rs). */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def ServeReadTools {
        doc /* Answer the read tools: list files, element tree, element details, validate and delete impact (tools/read.rs), and the usage guide tool (tools/guide_tool.rs, code of ToolDispatcher). Related elements are NavigateModel and relationship kinds are ListRelationshipKinds. */
        in call : ToolCall;
        out result : ToolResult;
        action listRelationshipKinds : ListRelationshipKinds;
    }
    #SystemFunction action def ServeEditTools {
        doc /* Answer the structural write tools by planning with the edit planner (tools/edit_tools.rs, package_tools.rs, behavior_tools.rs). */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def ServeDiagramTools {
        doc /* Answer the diagram tools: list, read, create, add, remove, layout, aspect, view and visibility (tools/diagram_tools.rs, diagram_model.rs); where an element is shown is FindDiagramUsages. */
        in call : ToolCall;
        out result : ToolResult;
        action findUsages : FindDiagramUsages;
    }
    #SystemFunction action def ServeRequirementsTools {
        doc /* Answer the requirements tools over the requirements model (tools/requirements_tools.rs, requirements_model.rs). */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def ListRelationshipKinds {
        doc /* Answer sysml_relationship_kinds: for two elements, which relationship kinds are valid and why the others are not, checked against the table of kinds (tools/read.rs kinds over edit/kinds.rs). Performed by ReadToolHandlers. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def FindDiagramUsages {
        doc /* Answer sysml_shown_in: which diagram files show an element, with the node id in each, and the requirements table scope of a requirement (tools/diagram_tools.rs shown_in). Performed by DiagramToolHandlers. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def ServeToolsTypeScript {
        doc /* Answer tool calls with the TypeScript handlers, including the UI-control tool definitions (src/agent-tools). */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def GenerateDoDAFNative {
        doc /* Generate the DoDAF library copy, plan checks, tables and views in Rust for sysml_dodaf_generate (tools/dodaf.rs, dodaf_checks.rs, dodaf_gen.rs, dodaf_tables.rs). */
        in model : ModelSnapshot;
        out document : DoDAFDocument;
    }
    #SystemFunction action def ParseManifest {
        doc /* Parse and validate sysml.toml and report unknown keys as warnings (manifest.rs). */
        in manifest : ProjectManifest;
        out problems : Diagnostic;
    }
    #SystemFunction action def WriteLockFile {
        doc /* Write sysml.lock with package hashes and report lock-stale when it no longer matches (lock.rs). */
        in manifest : ProjectManifest;
        out lock : ProjectManifest;
    }

    /* ---- Language server subcomponents ---- */
    #SystemFunction action def SyncDocuments {
        doc /* Keep the server's text of open documents in step with didOpen, didChange, didClose and didSave (sysml-ls lib.rs). */
        in request : LspMessage;
        out model : ModelSnapshot;
    }
    #SystemFunction action def PublishServerDiagnostics {
        doc /* Validate changed documents and publish the diagnostics that changed, then announce the change (sysml-ls lib.rs). */
        in model : ModelSnapshot;
        out problems : Diagnostic;
    }
    #SystemFunction action def WatchWorkspaceFiles {
        doc /* Watch the workspace and dependency folders, debounce file events and reload changed files and manifests (sysml-ls lib.rs). */
        out model : ModelSnapshot;
    }
    #SystemFunction action def ApplyPlanToDisk {
        doc /* Write a plan to disk for a server no editor is attached to, checking containment in the workspace, then reload the files (sysml-ls lib.rs). */
        in plan : EditPlan;
        out saved : SysmlText;
    }
    #SystemFunction action def AnnounceModelChange {
        doc /* Send model/changed with the revision, the changed and the affected documents (sysml-ls lib.rs). */
        in model : ModelSnapshot;
        out response : LspMessage;
    }
    #SystemFunction action def ServeSocketClients {
        doc /* Serve socket clients such as sysml mcp on the shared model, forward plans to the attached editor as reverse requests and apply them to disk when none is attached (sysml-ls hub.rs). */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def PreviewEdit {
        doc /* Answer model/preview with the read-only reports of the planner: find and replace, delete impact, relationship kinds (sysml-ls plan.rs). */
        in intent : EditIntent;
        out result : ToolResult;
    }
    #SystemFunction action def ReadDiagramFile {
        doc /* Answer model/diagram: read a .sysmld file, upgrade version 1 in memory and describe what each element is now (sysml-ls plan.rs). */
        in document : DiagramDocument;
        out response : LspMessage;
    }
    #SystemFunction action def ListenOnWindowsPipe {
        doc /* Listen on a Windows named pipe in place of the Unix socket (sysml-ls winpipe.rs). */
        out request : LspMessage;
    }

    /* ---- Command line subcomponents ---- */
    #SystemFunction action def ParseArguments {
        doc /* Parse the command line into a command and its flags, and print usage errors as text or JSON with exit code 2 (sysml-cli main.rs, args.rs). */
        in args : ToolCall;
        out command : ToolCall;
    }
    #SystemFunction action def RenderHelp {
        doc /* Render the help text with its Examples section (sysml-cli help.rs). */
        in args : ToolCall;
        out output : ToolResult;
    }
    #SystemFunction action def ComposeEditVerb {
        doc /* Turn create, rename, delete, set, relate and tool into one tool call and run it on a server or headless (sysml-cli verbs.rs). */
        in args : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def LoadWorkspaceHeadless {
        doc /* Load the workspace from disk, plan with the core and write the plan atomically when no server is running (sysml-cli headless.rs). */
        in text : SysmlText;
        out model : ModelSnapshot;
    }
    #SystemFunction action def DiscoverServer {
        doc /* Read the server discovery records of a workspace and list the live servers (sysml-cli discovery.rs). */
        out backend : ToolCall;
    }
    #SystemFunction action def ServeMcpOverStdio {
        doc /* Serve the agent tools over MCP on stdio from sysml mcp, through a live server or headless; also report the registration and the live servers (mcp status) (sysml-cli mcp.rs). Performed by ServerCommands. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def InstallAgentMcpConfig {
        doc /* Write the sysml entry of the agent's MCP configuration (.mcp.json at the workspace root), keeping other entries and writing nothing when it is already there (sysml-cli mcp.rs sub_command, install). Performed by ServerCommands. */
        out result : ToolResult;
    }

    /* ---- Physical model subcomponents ---- */
    #SystemFunction action def ExtractRustFacts {
        doc /* Extract modules, public functions, types and call edges from Rust source (sysml-physical extract/rust.rs). */
        in text : SysmlText;
        out facts : SourceFacts;
    }
    #SystemFunction action def ExtractTypeScriptFacts {
        doc /* Extract modules, exports and call edges from TypeScript source (sysml-physical extract/typescript.rs). */
        in text : SysmlText;
        out facts : SourceFacts;
    }
    #SystemFunction action def ExtractPythonFacts {
        doc /* Extract modules, functions and classes from Python source (sysml-physical extract/python.rs). */
        in text : SysmlText;
        out facts : SourceFacts;
    }
    #SystemFunction action def BuildPhysicalModel {
        doc /* Build the physical model from the facts and render it as SysML text with CodeRef anchors (sysml-physical model.rs, library.rs). */
        in facts : SourceFacts;
        out physical : PhysicalModel;
    }
    #SystemFunction action def AssignPhysicalIds {
        doc /* Give each generated element a stable ID, matching old and new elements by hash across moves (sysml-physical ids.rs). */
        in physical : PhysicalModel;
        out ids : IdSidecar;
    }
    #SystemFunction action def ReadWriteAllocations {
        doc /* Parse and write allocations.sysml deterministically (sysml-physical alloc.rs). */
        in allocations : AllocationFile;
        out saved : AllocationFile;
    }
    #SystemFunction action def MatchGlobs {
        doc /* Decide whether a path matches the include, exclude, infrastructure or target glob (crates/sysml-core/src/glob.rs, re-exported by sysml-physical). Performed by GlobMatcher. */
        in text : SysmlText;
        out result : ToolResult;
    }
    #SystemFunction action def ReadPhysicalConfig {
        doc /* Read the [physical] table of sysml.toml and report bad values (sysml-physical config.rs). */
        in manifest : ProjectManifest;
        out problems : Diagnostic;
    }
    #SystemFunction action def ServePhysicalTools {
        doc /* Answer the sysml_physical_* tools with the same functions as the command line (sysml-physical tools.rs). */
        in call : ToolCall;
        out result : ToolResult;
    }

    /* ---- Extension host subcomponents ---- */
    #SystemFunction action def CompareCores {
        doc /* Run both cores, use the TypeScript answer and log every difference of diagnostics and tree (src/client/compare.ts). */
        in model : ModelSnapshot;
        out problems : Diagnostic;
    }
    #SystemFunction action def SupportProjectManifest {
        doc /* Pass the sysml.toml options to the server and register the init and add commands (src/client/project-options.ts, project-commands.ts). */
        in manifest : ProjectManifest;
        out result : ToolResult;
    }
    #SystemFunction action def MirrorServerModel {
        doc /* Mirror the server's element model in the client, refetching on model/changed (src/client/server-index.ts, model-requests.ts). */
        in model : ModelSnapshot;
        out model : ModelSnapshot;
    }
    #SystemFunction action def RouteToolCall {
        doc /* Send an agent tool call to the server as sysml/tool and apply the plan it returns (src/client/tool-routing.ts). */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def HandleReverseRequest {
        doc /* Answer the server's sysml/applyPlan and sysml/uiTool requests in the editor (src/client/reverse-requests.ts). */
        in request : LspMessage;
        out response : LspMessage;
    }
    #SystemFunction action def RunModelOperation {
        doc /* Perform one model-changing operation for the tree, diagram, requirements editor or a tool: build the intent, ask the planner, hand the plan to the applier (src/model-service/service.ts). */
        in intent : EditIntent;
        out plan : EditPlan;
        action askPlanner : RouteIntentToServer;
        action applyPlan : ApplyEdit;
    }
    #SystemFunction action def UndoEdit {
        doc /* Undo or redo a model edit as new text edits computed from its plan (src/model-service/undo.ts). */
        in plan : EditPlan;
        out saved : SysmlText;
    }
    #SystemFunction action def RunModelEditCommand {
        doc /* Ask the user the questions of a model edit, confirm destructive ones and run the tree edit commands, including Delete File, whose confirmation text comes from delete-file.ts of the model service (src/model-service/interactive.ts, commands.ts). */
        in gesture : UserGesture;
        out intent : EditIntent;
    }
    #SystemFunction action def ParseInWorker {
        doc /* Parse a file on the worker thread and return its errors and model (src/parse-worker.ts). */
        in text : SysmlText;
        out model : ModelSnapshot;
    }
    #SystemFunction action def PublishDiagramLint {
        doc /* Lint saved diagram files and publish the warnings to the Problems panel (src/diagnostics/diagram-publisher.ts, src/diagram/lint.ts). */
        in document : DiagramDocument;
        out problems : Diagnostic;
    }
    #SystemFunction action def StoreDiagramFile {
        doc /* Read, parse and atomically write a .sysmld file (src/diagram/format.ts, write-file.ts). */
        in document : DiagramDocument;
        out saved : DiagramDocument;
    }
    #SystemFunction action def IndexDiagrams {
        doc /* Index which diagram shows which element and answer where an element is shown (src/diagram/diagram-index.ts, shown-in.ts). */
        in document : DiagramDocument;
        out result : ToolResult;
    }
    #SystemFunction action def BuildDiagramViewModel {
        doc /* Compute the plain-JSON view model the webview draws from a diagram and the model (src/diagram/view-model.ts, relations.ts). */
        in document : DiagramDocument;
        in model : ModelSnapshot;
        out scene : DiagramScene;
    }
    #SystemFunction action def ReconcileDiagram {
        doc /* Resolve diagram references to elements, detect renames and mark unresolved entries after a model change (src/diagram/resolve.ts, reconcile.ts). */
        in document : DiagramDocument;
        in model : ModelSnapshot;
        out document : DiagramDocument;
    }
    #SystemFunction action def RegisterDiagramCommands {
        doc /* Register the diagram commands, pickers and the diagram file watcher (src/diagram/commands.ts). */
    }
    #SystemFunction action def ServeDiagramToolsInEditor {
        doc /* Serve the diagram tools in the editor: render an image, describe a diagram and guard writes (src/diagram/agent-service.ts). */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def RecordUserAction {
        doc /* Record the commands that run and the user's selections so a tool can wait for the user (src/command-events.ts). */
        in gesture : UserGesture;
        out result : ToolResult;
    }
    #SystemFunction action def ReplayUiGesture {
        doc /* Replay a diagram or requirements gesture for a test or the agent UI driver (src/ui-gestures.ts). */
        in gesture : UserGesture;
        out result : ToolResult;
    }
    #SystemFunction action def RenderModelTree {
        doc /* Render the tree nodes in VS Code, handle drag and drop moves and keep selection across refresh (src/tree/tree-provider.ts, drop.ts). */
        in model : ModelSnapshot;
        out intent : EditIntent;
    }
    #SystemFunction action def CreateRelationshipFromTree {
        doc /* Pick the other end and the kind of a relationship from a tree element and create it (src/tree/create-relationship.ts). */
        in gesture : UserGesture;
        out intent : EditIntent;
    }
    #SystemFunction action def HostPropertiesPanel {
        doc /* Send the selected element's state to the Properties webview and turn its edits into model operations (src/tree/properties-view.ts). */
        in model : ModelSnapshot;
        out intent : EditIntent;
    }
    #SystemFunction action def HostSearchBox {
        doc /* Receive the typed search text from the search webview and filter the tree (src/tree/search-view.ts). */
        in message : WebviewMessage;
        out intent : EditIntent;
    }
    #SystemFunction action def BuildDodafTables {
        doc /* Build the DoDAF tables and render them as Markdown and CSV (src/dodaf/tables, render.ts). */
        in model : ModelSnapshot;
        out document : DoDAFDocument;
    }
    #SystemFunction action def RunDodafCommand {
        doc /* Run the picker flow of the DoDAF commands (src/dodaf/command-flow.ts, commands.ts). */
        in gesture : UserGesture;
        out document : DoDAFDocument;
    }

    /* ---- Diagram webview subcomponents ---- */
    #SystemFunction action def ArrangeSelection {
        doc /* Lay out only the selected nodes, or arrange, align and distribute them (src/webview/diagram/selection-layout.ts, arrange.ts, align.ts). */
        in document : DiagramDocument;
        out scene : DiagramScene;
    }
    #SystemFunction action def LayOutSequence {
        doc /* Lay out a sequence view with lifelines as columns and messages as rows (src/webview/diagram/sequence-layout.ts). */
        in document : DiagramDocument;
        out scene : DiagramScene;
    }
    #SystemFunction action def RouteEdges {
        doc /* Route edges orthogonally, place their labels, edit a route by hand and detect crossings (src/webview/diagram/routing.ts, route-edit.ts; findCrossings of crossings.ts, which also feeds the hop drawing of SvgNotation and the crossing lint through the crossing store). */
        in document : DiagramDocument;
        out scene : DiagramScene;
    }
    #SystemFunction action def OperateDiagramControls {
        doc /* Run the palette, properties panel, context menu, inline input and find, and exchange messages with the host (src/webview/diagram/main.ts, tools.ts, menu.ts; the find box matches labels, steps through the matches and centres the view with findMatches, stepMatch, findKeyAction, centreOn and findStatus of find.ts). */
        in gesture : UserGesture;
        out message : WebviewMessage;
    }

    /* ---- Requirements editor subcomponents ---- */
    #SystemFunction action def HostRequirementsEditor {
        doc /* Open the requirements webview for a package, check each intent and send changes through the model service (src/requirements/editor.ts, controller.ts, intent-guard.ts). */
        in message : WebviewMessage;
        out intent : EditIntent;
    }
    #SystemFunction action def BuildConfigurationsTable {
        doc /* Build the configurations table of variation points and variants from the model (src/requirements/configurations.ts). */
        in model : ModelSnapshot;
        out result : ToolResult;
    }
    #SystemFunction action def RegisterRequirementsCommands {
        doc /* Register the requirements commands and the document annotations library (src/requirements/commands.ts). */
    }
    #SystemFunction action def ShowVerificationMatrix {
        doc /* Show the verification matrix with its filters and links in the webview (src/webview/requirements/matrix-view.ts). */
        in model : ModelSnapshot;
        out intent : EditIntent;
    }
    #SystemFunction action def ShowConfigurationsTable {
        doc /* Show the configurations table with a choice list per variation point in the webview (src/webview/requirements/configurations-view.ts). */
        in model : ModelSnapshot;
        out intent : EditIntent;
    }

    /* ---- Markdown preview subcomponents ---- */
    #SystemFunction action def DecorateDiagramLinks {
        doc /* Add a placeholder with the view model after each link to a .sysmld file in rendered Markdown (src/markdown/plugin.ts). */
        in markdown : MarkdownDocument;
        out markdown : MarkdownDocument;
    }
    #SystemFunction action def ResolveLinkedDiagram {
        doc /* Read the linked diagram file, resolve it against the model and build its view model, read-only (src/markdown/resolve.ts). */
        in markdown : MarkdownDocument;
        in model : ModelSnapshot;
        out scene : DiagramScene;
    }

    /* ---- MCP subcomponents ---- */
    #SystemFunction action def ControlMcpServer {
        doc /* Start and stop the hosted MCP server in order so a late dispose leaves none running (src/mcp/server-controller.ts). */
        action publishDiscovery : PublishMcpDiscovery;
    }
    #SystemFunction action def PublishMcpDiscovery {
        doc /* Write and remove the discovery file that lets the bridge find the server of a workspace (src/mcp/discovery.ts). */
    }
    #SystemFunction action def RunBridgeProcess {
        doc /* Run the bridge process: read JSON-RPC from stdin, resolve the server, write answers to stdout (src/mcp/bridge-main.ts, src/mcp-bridge.ts). */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def PlanAgentChannels {
        doc /* Decide from sysml.agent.channels which of language model tools, hosted MCP server and VS Code registration are active (src/agent-channels.ts). */
    }

    /* ---- Build, test and release subcomponents ---- */
    #SystemFunction action def GenerateSources {
        doc /* Generate the DFA snapshot, the skills bundle and the manifest contributions that the build needs (scripts/generate-dfa-snapshot.ts, generate-skills.ts, generate-manifest.ts). */
    }
    #SystemFunction action def BuildCliPackage {
        doc /* Bundle the Node installer package of the command line (cli/build.mjs). Allocated by a glob to a file the physical extraction does not read yet (not TypeScript or Rust); tracked in #729, planned for v0.13.0. */
    }
    #SystemFunction action def PackageTargets {
        doc /* Package one VSIX per VS Code target holding one sysml binary (scripts/package-targets.ts). */
    }
    #SystemFunction action def GateRustParser {
        doc /* Compare the Rust parser with the TypeScript parser over the example models, with recorded gaps (scripts/parser-gate-rust.ts). */
        out report : TestReport;
    }
    #SystemFunction action def ReportCoreDifferences {
        doc /* Report differences between the Rust and the TypeScript core over the fixture corpus (scripts/compare-cores.ts). */
        out report : TestReport;
    }
    #SystemFunction action def GuardDeployBranch {
        doc /* Fail a pull request that targets main from a branch that is not a deploy branch (.github/workflows/deploy-branch-only.yml). Allocated by a glob to a file the physical extraction does not read yet (not TypeScript or Rust); tracked in #729, planned for v0.13.0. */
        in request : GitHubRequest;
        out response : GitHubRequest;
    }
    #SystemFunction action def RunNightlyCompare {
        doc /* Run the scheduled core comparison and publish its report in the job summary (.github/workflows/nightly-compare.yml). Performed by CiWorkflow. */
        in request : GitHubRequest;
        out response : GitHubRequest;
    }
    #SystemFunction action def CheckVsix {
        doc /* Check the packaged VSIX has the required files and no source or test material (scripts/check-vsix.ts). */
        out report : TestReport;
    }
    #SystemFunction action def InstallBinary {
        doc /* Download the release binary of the platform and verify its checksum (scripts/install.sh). Allocated by a glob to a file the physical extraction does not read yet (not TypeScript or Rust); tracked in #729, planned for v0.13.0. */
        in request : GitHubRequest;
    }
    #SystemFunction action def AddGalleryRun {
        doc /* Copy a curated acceptance run into docs/gallery and refuse one with broken image links (scripts/gallery-add.ts). */
    }

    /* The edit pipeline as one behaviour: every model edit is planned, applied and saved at once. */
    action def EditModel {
        doc /* Plan an intent, apply the plan and save it at once. Performed by EditPlanner, which owns the planning half (crates/sysml-core/src/edit/mod.rs plan_json); the apply half is ApplyEdit in the editor and the headless model of the CLI. */
        in intent : EditIntent;
        in model : ModelSnapshot;
        out saved : SysmlText;
        action plan : PlanEdit;
        action apply : ApplyEdit;
        first plan then apply;
        flow from intent to plan.intent;
        flow from model to plan.model;
        flow from plan.plan to apply.plan;
        flow from apply.saved to saved;
    }

    /* The read pipeline from text to problems. */
    action def CheckModel {
        in text : SysmlText;
        out problems : Diagnostic;
        action parse : Parse;
        action index : IndexModel;
        action validate : ValidateModel;
        first parse then index;
        first index then validate;
        flow from text to parse.text;
        flow from parse.tree to index.tree;
        flow from index.model to validate.model;
        flow from validate.problems to problems;
    }
}

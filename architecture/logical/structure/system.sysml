/* Levels 0 to 2 of the SysML Editor: the system, its subsystems and their components. Owner: architect created it; B4 owns it from here (ports, connections, subcomponents, performs). */
package SysMLEditorComponents {
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Decomposition of the SysML Editor.
        Level 0: SysMLEditor, the system of interest.
        Level 1: ten subsystems, the parts of SysMLEditor: core, languageServer, cli, physicalModeler, extensionHost, diagramWebview, requirementsWebview, markdownPreview, mcp, toolchain.
        Level 2: the components of each subsystem, each owning source folders or modules (named in its doc under "Code").
        Level 3 (subcomponents where a component has distinct parts) is in structure/<subsystem>.sysml and nested in the level 2 part defs below.
        Performs: a function (action def of SysMLEditorFunctions) is performed by exactly one level 2 or level 3 component.
        Command and tool groups: the part defs of interfaces/*.sysml (InspectCommands, McpReadTools, VsCodeTreeCommands and so on) perform the commands and tools of their surface. Under Cli they are level 2 components; elsewhere they are level 3 components nested in the level 2 component that hosts them. */

    /* ================= Subsystem 1: Rust core library (crates/sysml-core) ================= */

    #System part def Parser {
        doc /* Lexer, concrete syntax tree and parser for the full SysML v2 and KerML grammar; the formatter works on the same tree.
            Subcomponents (level 3): Lexer, SyntaxTreeParser, SourceFormatter, TsParser. The code is listed in each of them. */
        port api : ~ModelPort;
        part lexer : StructureCore::Lexer;
        part syntaxTreeParser : StructureCore::SyntaxTreeParser;
        part sourceFormatter : StructureCore::SourceFormatter;
        part tsParser : StructureCore::TsParser;
        interface syntaxTreeParserUsesLexer : ModelLink
            connect syntaxTreeParser.model to lexer.api;
    }
    #System part def ModelIndex {
        doc /* Name resolution, the element graph, queries, validation rules and navigation helpers.
            Subcomponents (level 3): ElementGraph, NameResolver, RuleValidator, ModelNavigator, ModelQueryApi, TsModelIndex. The code is listed in each of them. */
        port api : ~ModelPort;
        port model : ModelPort;
        part elementGraph : StructureCore::ElementGraph;
        part nameResolver : StructureCore::NameResolver;
        part ruleValidator : StructureCore::RuleValidator;
        part modelNavigator : StructureCore::ModelNavigator;
        part modelQueryApi : StructureCore::ModelQueryApi;
        part tsModelIndex : StructureCore::TsModelIndex;
        interface modelNavigatorUsesElementGraph : ModelLink
            connect modelNavigator.model to elementGraph.api;
        interface modelNavigatorUsesNameResolver : ModelLink
            connect modelNavigator.model to nameResolver.api;
        interface modelQueryApiUsesElementGraph : ModelLink
            connect modelQueryApi.model to elementGraph.api;
        interface modelQueryApiUsesRuleValidator : ModelLink
            connect modelQueryApi.model to ruleValidator.api;
        interface nameResolverUsesElementGraph : ModelLink
            connect nameResolver.model to elementGraph.api;
        interface nameResolverUsesModelNavigator : ModelLink
            connect nameResolver.model to modelNavigator.api;
        interface ruleValidatorUsesElementGraph : ModelLink
            connect ruleValidator.model to elementGraph.api;
        interface ruleValidatorUsesNameResolver : ModelLink
            connect ruleValidator.model to nameResolver.api;
    }
    #System part def ElementIds {
        doc /* Stable element IDs kept in the .sysml/ids.json sidecar and reconciled by qualified name, rename and move.
            Subcomponents (level 3): IdSidecarStore, IdReconciler, LiveIdTable. The code is listed in each of them. */
        port api : ~ModelPort;
        port model : ModelPort;
        part idSidecarStore : StructureCore::IdSidecarStore;
        part idReconciler : StructureCore::IdReconciler;
        part liveIdTable : StructureCore::LiveIdTable;
        interface idReconcilerUsesIdSidecarStore : ModelLink
            connect idReconciler.model to idSidecarStore.api;
        interface liveIdTableUsesIdReconciler : ModelLink
            connect liveIdTable.model to idReconciler.api;
        interface liveIdTableUsesIdSidecarStore : ModelLink
            connect liveIdTable.model to idSidecarStore.api;
    }
    #System part def WorkspaceEngine {
        doc /* Loads the project files, keeps the parsed workspace and re-parses incrementally; caches and serializes snapshots.
            Subcomponents (level 3): WorkspaceIndex, IncrementalEngine, ParseCache, LibrarySnapshot. The code is listed in each of them. */
        port api : ~ModelPort;
        port model : ModelPort;
        part workspaceIndex : StructureCore::WorkspaceIndex;
        part incrementalEngine : StructureCore::IncrementalEngine;
        part parseCache : StructureCore::ParseCache;
        part librarySnapshot : StructureCore::LibrarySnapshot;
        interface incrementalEngineUsesParseCache : ModelLink
            connect incrementalEngine.model to parseCache.api;
        interface incrementalEngineUsesWorkspaceIndex : ModelLink
            connect incrementalEngine.model to workspaceIndex.api;
        interface librarySnapshotUsesWorkspaceIndex : ModelLink
            connect librarySnapshot.model to workspaceIndex.api;
        interface parseCacheUsesLibrarySnapshot : ModelLink
            connect parseCache.model to librarySnapshot.api;
        interface workspaceIndexUsesLibrarySnapshot : ModelLink
            connect workspaceIndex.model to librarySnapshot.api;
    }
    #System part def EditorAssist {
        doc /* Completion, hover, go to definition, references, symbols and semantic tokens for the editor.
            Code: crates/sysml-core/src/assist.rs. */
        perform action assist : ProvideEditorAssist;
        port api : ~ModelPort;
        port model : ModelPort;
    }
    #System part def EditPlanner {
        doc /* Plans text edits for rename, delete, create, move, redefine, duplicate, connect, find and replace, package export and behavior edits; applies text edits to sources.
            Subcomponents (level 3): PlanEngine, OperationBatch, MemberEditor, RefactorEditor, PropertyEditor, ConnectionEditor, BehaviorEditor, RequirementEditor, VariabilityEditor, DiagramSyncEditor, DeleteImpactAnalyzer, FindReplaceEngine, PackageExporter, TsEditPlanner. The code is listed in each of them. */
        port model : ModelPort;
        port api : ~ModelPort;
        part planEngine : StructureCore::PlanEngine;
        part operationBatch : StructureCore::OperationBatch;
        part memberEditor : StructureCore::MemberEditor;
        part refactorEditor : StructureCore::RefactorEditor;
        part propertyEditor : StructureCore::PropertyEditor;
        part connectionEditor : StructureCore::ConnectionEditor;
        part behaviorEditor : StructureCore::BehaviorEditor;
        part requirementEditor : StructureCore::RequirementEditor;
        part variabilityEditor : StructureCore::VariabilityEditor;
        part diagramSyncEditor : StructureCore::DiagramSyncEditor;
        part deleteImpactAnalyzer : StructureCore::DeleteImpactAnalyzer;
        part findReplaceEngine : StructureCore::FindReplaceEngine;
        part packageExporter : StructureCore::PackageExporter;
        part tsEditPlanner : StructureCore::TsEditPlanner;
        interface behaviorEditorUsesConnectionEditor : ModelLink
            connect behaviorEditor.model to connectionEditor.api;
        interface behaviorEditorUsesMemberEditor : ModelLink
            connect behaviorEditor.model to memberEditor.api;
        interface behaviorEditorUsesPlanEngine : ModelLink
            connect behaviorEditor.model to planEngine.api;
        interface behaviorEditorUsesRefactorEditor : ModelLink
            connect behaviorEditor.model to refactorEditor.api;
        interface connectionEditorUsesMemberEditor : ModelLink
            connect connectionEditor.model to memberEditor.api;
        interface connectionEditorUsesPlanEngine : ModelLink
            connect connectionEditor.model to planEngine.api;
        interface connectionEditorUsesPropertyEditor : ModelLink
            connect connectionEditor.model to propertyEditor.api;
        interface connectionEditorUsesRefactorEditor : ModelLink
            connect connectionEditor.model to refactorEditor.api;
        interface deleteImpactAnalyzerUsesBehaviorEditor : ModelLink
            connect deleteImpactAnalyzer.model to behaviorEditor.api;
        interface deleteImpactAnalyzerUsesDiagramSyncEditor : ModelLink
            connect deleteImpactAnalyzer.model to diagramSyncEditor.api;
        interface deleteImpactAnalyzerUsesPropertyEditor : ModelLink
            connect deleteImpactAnalyzer.model to propertyEditor.api;
        interface deleteImpactAnalyzerUsesRefactorEditor : ModelLink
            connect deleteImpactAnalyzer.model to refactorEditor.api;
        interface diagramSyncEditorUsesRefactorEditor : ModelLink
            connect diagramSyncEditor.model to refactorEditor.api;
        interface findReplaceEngineUsesDiagramSyncEditor : ModelLink
            connect findReplaceEngine.model to diagramSyncEditor.api;
        interface findReplaceEngineUsesPlanEngine : ModelLink
            connect findReplaceEngine.model to planEngine.api;
        interface findReplaceEngineUsesPropertyEditor : ModelLink
            connect findReplaceEngine.model to propertyEditor.api;
        interface findReplaceEngineUsesRefactorEditor : ModelLink
            connect findReplaceEngine.model to refactorEditor.api;
        interface memberEditorUsesConnectionEditor : ModelLink
            connect memberEditor.model to connectionEditor.api;
        interface memberEditorUsesDiagramSyncEditor : ModelLink
            connect memberEditor.model to diagramSyncEditor.api;
        interface memberEditorUsesPlanEngine : ModelLink
            connect memberEditor.model to planEngine.api;
        interface memberEditorUsesPropertyEditor : ModelLink
            connect memberEditor.model to propertyEditor.api;
        interface memberEditorUsesRefactorEditor : ModelLink
            connect memberEditor.model to refactorEditor.api;
        interface operationBatchUsesPlanEngine : ModelLink
            connect operationBatch.model to planEngine.api;
        interface packageExporterUsesDiagramSyncEditor : ModelLink
            connect packageExporter.model to diagramSyncEditor.api;
        interface packageExporterUsesMemberEditor : ModelLink
            connect packageExporter.model to memberEditor.api;
        interface packageExporterUsesPlanEngine : ModelLink
            connect packageExporter.model to planEngine.api;
        interface packageExporterUsesPropertyEditor : ModelLink
            connect packageExporter.model to propertyEditor.api;
        interface packageExporterUsesRefactorEditor : ModelLink
            connect packageExporter.model to refactorEditor.api;
        interface propertyEditorUsesMemberEditor : ModelLink
            connect propertyEditor.model to memberEditor.api;
        interface propertyEditorUsesPlanEngine : ModelLink
            connect propertyEditor.model to planEngine.api;
        interface propertyEditorUsesRefactorEditor : ModelLink
            connect propertyEditor.model to refactorEditor.api;
        interface propertyEditorUsesRequirementEditor : ModelLink
            connect propertyEditor.model to requirementEditor.api;
        interface refactorEditorUsesConnectionEditor : ModelLink
            connect refactorEditor.model to connectionEditor.api;
        interface refactorEditorUsesDiagramSyncEditor : ModelLink
            connect refactorEditor.model to diagramSyncEditor.api;
        interface refactorEditorUsesMemberEditor : ModelLink
            connect refactorEditor.model to memberEditor.api;
        interface refactorEditorUsesPlanEngine : ModelLink
            connect refactorEditor.model to planEngine.api;
        interface refactorEditorUsesPropertyEditor : ModelLink
            connect refactorEditor.model to propertyEditor.api;
        interface requirementEditorUsesConnectionEditor : ModelLink
            connect requirementEditor.model to connectionEditor.api;
        interface requirementEditorUsesMemberEditor : ModelLink
            connect requirementEditor.model to memberEditor.api;
        interface requirementEditorUsesPlanEngine : ModelLink
            connect requirementEditor.model to planEngine.api;
        interface requirementEditorUsesPropertyEditor : ModelLink
            connect requirementEditor.model to propertyEditor.api;
        interface requirementEditorUsesRefactorEditor : ModelLink
            connect requirementEditor.model to refactorEditor.api;
        interface variabilityEditorUsesConnectionEditor : ModelLink
            connect variabilityEditor.model to connectionEditor.api;
        interface variabilityEditorUsesMemberEditor : ModelLink
            connect variabilityEditor.model to memberEditor.api;
        interface variabilityEditorUsesPlanEngine : ModelLink
            connect variabilityEditor.model to planEngine.api;
        interface variabilityEditorUsesRefactorEditor : ModelLink
            connect variabilityEditor.model to refactorEditor.api;
    }
    #System part def DiagramSerializer {
        doc /* Reads and writes .sysmld diagram files (v2), migrates older files and keeps their element references valid.
            Subcomponents (level 3): DiagramFileCodec, DiagramMigrator. The code is listed in each of them. */
        port api : ~ModelPort;
        port model : ModelPort;
        part diagramFileCodec : StructureCore::DiagramFileCodec;
        part diagramMigrator : StructureCore::DiagramMigrator;
    }
    #System part def ToolHandlers {
        doc /* The agent tools: one handler per tool, shared by MCP, the CLI and the editor.
            Subcomponents (level 3): ToolDispatcher, ToolInputValidator, ReadToolHandlers, EditToolHandlers, DiagramToolHandlers, RequirementsToolHandlers, DodafToolHandlers, TsToolHandlers. The code is listed in each of them. */
        port model : ~ModelPort;
        port uses : ModelPort;
        part readTools : SysMLEditorMcp::McpReadTools;
        part editTools : SysMLEditorMcp::McpEditTools;
        part diagramTools : SysMLEditorMcp::McpDiagramTools;
        part requirementsTools : SysMLEditorMcp::McpRequirementsTools;
        part toolDispatcher : StructureCore::ToolDispatcher;
        part toolInputValidator : StructureCore::ToolInputValidator;
        part readToolHandlers : StructureCore::ReadToolHandlers;
        part editToolHandlers : StructureCore::EditToolHandlers;
        part diagramToolHandlers : StructureCore::DiagramToolHandlers;
        part requirementsToolHandlers : StructureCore::RequirementsToolHandlers;
        part dodafToolHandlers : StructureCore::DodafToolHandlers;
        part tsToolHandlers : StructureCore::TsToolHandlers;
        interface diagramToolHandlersUsesDodafToolHandlers : ModelLink
            connect diagramToolHandlers.model to dodafToolHandlers.api;
        interface dodafToolHandlersUsesDiagramToolHandlers : ModelLink
            connect dodafToolHandlers.model to diagramToolHandlers.api;
        interface editToolHandlersUsesToolDispatcher : ModelLink
            connect editToolHandlers.model to toolDispatcher.api;
        interface requirementsToolHandlersUsesEditToolHandlers : ModelLink
            connect requirementsToolHandlers.model to editToolHandlers.api;
        interface requirementsToolHandlersUsesToolDispatcher : ModelLink
            connect requirementsToolHandlers.model to toolDispatcher.api;
    }
    #System part def ManifestLoader {
        doc /* Project manifest (sysml.toml), lock file (sysml.lock), dependency resolution and project scope.
            Subcomponents (level 3): ManifestParser, LockFileManager, DependencyResolver, ProjectScope. The code is listed in each of them. */
        port api : ~ModelPort;
        port model : ModelPort;
        part manifestParser : StructureCore::ManifestParser;
        part lockFileManager : StructureCore::LockFileManager;
        part dependencyResolver : StructureCore::DependencyResolver;
        part projectScope : StructureCore::ProjectScope;
        interface dependencyResolverUsesManifestParser : ModelLink
            connect dependencyResolver.model to manifestParser.api;
        interface dependencyResolverUsesProjectScope : ModelLink
            connect dependencyResolver.model to projectScope.api;
        interface lockFileManagerUsesDependencyResolver : ModelLink
            connect lockFileManager.model to dependencyResolver.api;
        interface lockFileManagerUsesManifestParser : ModelLink
            connect lockFileManager.model to manifestParser.api;
        interface lockFileManagerUsesProjectScope : ModelLink
            connect lockFileManager.model to projectScope.api;
        interface projectScopeUsesManifestParser : ModelLink
            connect projectScope.model to manifestParser.api;
    }
    #System part def ProjectArchive {
        doc /* Exports a project as a KerML project archive (.kpar) and imports one into a new folder.
            Code: crates/sysml-core/src/kpar.rs. */
        perform action exportArchive : ExportArchive;
        perform action importArchive : ImportArchive;
        port model : ModelPort;
    }
    #System part def ModelChecker {
        doc /* The headless check: parse, index and validate a project and report diagnostics, with optional DoDAF plan gaps.
            Code: crates/sysml-core/src/check.rs. */
        perform action check : CheckModel;
        port model : ModelPort;
    }
    part def SysmlCore {
        doc /* Subsystem 1, the Rust core library crates/sysml-core: no LSP or VS Code types, so it runs in tests, the CLI and the server. */
        port api : ModelPort;
        part parser : Parser;
        part modelIndex : ModelIndex;
        part elementIds : ElementIds;
        part workspaceEngine : WorkspaceEngine;
        part editorAssist : EditorAssist;
        part editPlanner : EditPlanner;
        part diagramSerializer : DiagramSerializer;
        part toolHandlers : ToolHandlers;
        part manifestLoader : ManifestLoader;
        part projectArchive : ProjectArchive;
        part modelChecker : ModelChecker;
        interface diagramSerializerUsesElementIds : ModelLink
            connect diagramSerializer.model to elementIds.api;
        interface diagramSerializerUsesModelIndex : ModelLink
            connect diagramSerializer.model to modelIndex.api;
        interface diagramSerializerUsesParser : ModelLink
            connect diagramSerializer.model to parser.api;
        interface diagramSerializerUsesWorkspaceEngine : ModelLink
            connect diagramSerializer.model to workspaceEngine.api;
        interface editPlannerUsesDiagramSerializer : ModelLink
            connect editPlanner.model to diagramSerializer.api;
        interface editPlannerUsesElementIds : ModelLink
            connect editPlanner.model to elementIds.api;
        interface editPlannerUsesManifestLoader : ModelLink
            connect editPlanner.model to manifestLoader.api;
        interface editPlannerUsesModelIndex : ModelLink
            connect editPlanner.model to modelIndex.api;
        interface editPlannerUsesParser : ModelLink
            connect editPlanner.model to parser.api;
        interface editPlannerUsesToolHandlers : ModelLink
            connect editPlanner.model to toolHandlers.model;
        interface editPlannerUsesWorkspaceEngine : ModelLink
            connect editPlanner.model to workspaceEngine.api;
        interface editorAssistUsesModelIndex : ModelLink
            connect editorAssist.model to modelIndex.api;
        interface editorAssistUsesParser : ModelLink
            connect editorAssist.model to parser.api;
        interface editorAssistUsesWorkspaceEngine : ModelLink
            connect editorAssist.model to workspaceEngine.api;
        interface elementIdsUsesModelIndex : ModelLink
            connect elementIds.model to modelIndex.api;
        interface manifestLoaderUsesEditPlanner : ModelLink
            connect manifestLoader.model to editPlanner.api;
        interface modelCheckerUsesEditPlanner : ModelLink
            connect modelChecker.model to editPlanner.api;
        interface modelCheckerUsesElementIds : ModelLink
            connect modelChecker.model to elementIds.api;
        interface modelCheckerUsesModelIndex : ModelLink
            connect modelChecker.model to modelIndex.api;
        interface modelCheckerUsesParser : ModelLink
            connect modelChecker.model to parser.api;
        interface modelCheckerUsesToolHandlers : ModelLink
            connect modelChecker.model to toolHandlers.model;
        interface modelCheckerUsesWorkspaceEngine : ModelLink
            connect modelChecker.model to workspaceEngine.api;
        interface modelIndexUsesEditPlanner : ModelLink
            connect modelIndex.model to editPlanner.api;
        interface modelIndexUsesElementIds : ModelLink
            connect modelIndex.model to elementIds.api;
        interface modelIndexUsesParser : ModelLink
            connect modelIndex.model to parser.api;
        interface modelIndexUsesToolHandlers : ModelLink
            connect modelIndex.model to toolHandlers.model;
        interface modelIndexUsesWorkspaceEngine : ModelLink
            connect modelIndex.model to workspaceEngine.api;
        interface projectArchiveUsesManifestLoader : ModelLink
            connect projectArchive.model to manifestLoader.api;
        interface projectArchiveUsesWorkspaceEngine : ModelLink
            connect projectArchive.model to workspaceEngine.api;
        interface toolHandlersUsesEditPlanner : ModelLink
            connect toolHandlers.uses to editPlanner.api;
        interface toolHandlersUsesModelIndex : ModelLink
            connect toolHandlers.uses to modelIndex.api;
        interface toolHandlersUsesParser : ModelLink
            connect toolHandlers.uses to parser.api;
        interface toolHandlersUsesWorkspaceEngine : ModelLink
            connect toolHandlers.uses to workspaceEngine.api;
        interface workspaceEngineUsesEditorAssist : ModelLink
            connect workspaceEngine.model to editorAssist.api;
        interface workspaceEngineUsesModelIndex : ModelLink
            connect workspaceEngine.model to modelIndex.api;
        interface workspaceEngineUsesParser : ModelLink
            connect workspaceEngine.model to parser.api;
    }

    /* ================= Subsystem 2: language server (crates/sysml-ls) ================= */

    #System part def LspRouter {
        doc /* Answers the standard LSP methods and the custom sysml/* and model/* requests and notifications of one client, keeps the text of open documents, publishes diagnostics and announces model changes with model/changed. The server of the editor and of socket clients is one process; see interfaces/lsp.sysml.
            Code: crates/sysml-ls/src/lib.rs. */
        perform action route : RouteLspRequest;
        perform action sync : SyncDocuments;
        perform action publishDiagnostics : PublishServerDiagnostics;
        perform action watch : WatchWorkspaceFiles;
        perform action applyToDisk : ApplyPlanToDisk;
        perform action announce : AnnounceModelChange;
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        port lsp : ~LspPort;
    }
    #System part def WorkspaceHub {
        doc /* Holds the one workspace model that all connections of a server process share: socket clients such as sysml mcp call sysml/tool and sysml/applyOps on the editor's model, and plans are applied by the attached editor through reverse requests or written to disk when none is attached.
            Code: crates/sysml-ls/src/hub.rs. */
        perform action share : ShareWorkspaceModel;
        perform action serveSockets : ServeSocketClients;
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        port socket : ~LspPort;
        port physical : PhysicalPort;
    }
    #System part def PlanService {
        doc /* Computes edit plans and read-only previews for model/plan, model/preview and model/diagram requests: the server plans, the client applies. Documents that changed since the client planned are refused as stale.
            Code: crates/sysml-ls/src/plan.rs. */
        perform action servePlans : ServePlans;
        perform action preview : PreviewEdit;
        perform action readDiagram : ReadDiagramFile;
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
    }
    #System part def ServerTransport {
        doc /* Listens on stdio, a local socket or a Windows pipe and publishes the live server endpoint that the CLI discovers.
            Subcomponents (level 3): SocketListener, WindowsPipeTransport. The code is listed in each of them. */
        port callApi : ~CallPort;
        part socketListener : StructureLanguageServer::SocketListener;
        part windowsPipeTransport : StructureLanguageServer::WindowsPipeTransport;
        interface socketListenerUsesWindowsPipeTransport : CallLink
            connect socketListener.call to windowsPipeTransport.callApi;
    }
    #System part def LanguageServer {
        doc /* Subsystem 2, the language server crates/sysml-ls: holds the workspace model, answers the extension over LSP and publishes the live server for the CLI. */
        port lsp : ~LspPort;
        port files : FilePort;
        port core : ~ModelPort;
        port socket : ~LspPort;
        part lspRouter : LspRouter;
        part workspaceHub : WorkspaceHub;
        part planService : PlanService;
        part serverTransport : ServerTransport;
        interface lspRouterUsesPlanService : CallLink
            connect lspRouter.call to planService.callApi;
        interface lspRouterUsesServerTransport : CallLink
            connect lspRouter.call to serverTransport.callApi;
        interface lspRouterUsesWorkspaceHub : CallLink
            connect lspRouter.call to workspaceHub.callApi;
        interface planServiceUsesLspRouter : CallLink
            connect planService.call to lspRouter.callApi;
        interface workspaceHubUsesPlanService : CallLink
            connect workspaceHub.call to planService.callApi;
        interface workspaceHubUsesServerTransport : CallLink
            connect workspaceHub.call to serverTransport.callApi;
    }

    /* ================= Subsystem 3: command line (crates/sysml-cli) ================= */

    #System part def CliFrontEnd {
        doc /* Parses the arguments and flags, prints help and sets the exit code; dispatches to a command group.
            Subcomponents (level 3): ArgumentParser, HelpRenderer, CommandDispatcher, VerbComposer. The code is listed in each of them. */
        port call : CallPort;
        port model : ModelPort;
        part argumentParser : StructureCli::ArgumentParser;
        part helpRenderer : StructureCli::HelpRenderer;
        part commandDispatcher : StructureCli::CommandDispatcher;
        part verbComposer : StructureCli::VerbComposer;
        interface commandDispatcherUsesArgumentParser : CallLink
            connect commandDispatcher.call to argumentParser.callApi;
        interface commandDispatcherUsesVerbComposer : CallLink
            connect commandDispatcher.call to verbComposer.callApi;
        interface helpRendererUsesArgumentParser : CallLink
            connect helpRenderer.call to argumentParser.callApi;
        interface verbComposerUsesArgumentParser : CallLink
            connect verbComposer.call to argumentParser.callApi;
        interface verbComposerUsesCommandDispatcher : CallLink
            connect verbComposer.call to commandDispatcher.callApi;
    }
    #System part def CliEnvelope {
        doc /* Writes the result of a command as text or as the JSON envelope.
            Code: crates/sysml-cli/src/envelope.rs. */
        perform action write : WriteEnvelope;
        port callApi : ~CallPort;
    }
    #System part def CliBackend {
        doc /* Chooses between a live language server and a headless run on the files on disk; finds live servers.
            Subcomponents (level 3): HeadlessModel, ServerDiscovery. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        part headlessModel : StructureCli::HeadlessModel;
        part serverDiscovery : StructureCli::ServerDiscovery;
    }
    #System part def Cli {
        doc /* Subsystem 3, the sysml command line crates/sysml-cli: check, query, edit, project, physical, server and agent verbs, headless or against a live editor. The command groups are the level 2 components InspectCommands to ServerCommands, defined in interfaces/cli.sysml. */
        port invocation : ~CliPort;
        port physical : PhysicalPort;
        port files : FilePort;
        port core : ~ModelPort;
        port server : LspPort;
        port mcpStdio : ~McpStdioPort;
        part frontEnd : CliFrontEnd;
        part envelope : CliEnvelope;
        part backend : CliBackend;
        part inspectCommands : SysMLEditorCli::InspectCommands;
        part editCommands : SysMLEditorCli::EditCommands;
        part projectCommands : SysMLEditorCli::ProjectCommands;
        part physicalCommands : SysMLEditorCli::PhysicalCommands;
        part serverCommands : SysMLEditorCli::ServerCommands {
            perform action mcpStdio : ServeMcpOverStdio;
        }
        interface frontEndUsesCliBackend : CallLink
            connect frontEnd.call to backend.callApi;
        interface frontEndUsesCliEnvelope : CallLink
            connect frontEnd.call to envelope.callApi;
    }

    /* ================= Subsystem 4: sysml-physical (crates/sysml-physical) ================= */

    #System part def PhysicalExtractor {
        doc /* Generates the physical SysML model from Rust and TypeScript source, with @CodeRef anchors, reusing element IDs across moves.
            Subcomponents (level 3): ExtractorFramework, RustExtractor, TypeScriptExtractor, PythonExtractor, PhysicalModelBuilder, PhysicalIdAssigner. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        port files : FilePort;
        part extractorFramework : StructurePhysical::ExtractorFramework;
        part rustExtractor : StructurePhysical::RustExtractor;
        part typeScriptExtractor : StructurePhysical::TypeScriptExtractor;
        part pythonExtractor : StructurePhysical::PythonExtractor;
        part physicalModelBuilder : StructurePhysical::PhysicalModelBuilder;
        part physicalIdAssigner : StructurePhysical::PhysicalIdAssigner;
        interface physicalIdAssignerUsesPhysicalModelBuilder : CallLink
            connect physicalIdAssigner.call to physicalModelBuilder.callApi;
        interface physicalModelBuilderUsesExtractorFramework : CallLink
            connect physicalModelBuilder.call to extractorFramework.callApi;
    }
    #System part def AllocationManager {
        doc /* Reads and writes allocations.sysml: single targets by element ID, folder globs, removal.
            Subcomponents (level 3): AllocationFileCodec, AllocationEditor, GlobMatcher. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        port files : FilePort;
        part allocationFileCodec : StructurePhysical::AllocationFileCodec;
        part allocationEditor : StructurePhysical::AllocationEditor;
        part globMatcher : StructurePhysical::GlobMatcher;
        interface allocationEditorUsesAllocationFileCodec : CallLink
            connect allocationEditor.call to allocationFileCodec.callApi;
    }
    #System part def DriftChecker {
        doc /* Reports logical functions without allocation, untraced code and allocations to removed code.
            Code: crates/sysml-physical/src/check.rs. */
        perform action check : CheckDrift;
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
    }
    #System part def PhysicalRunner {
        doc /* Reads the [physical] table of sysml.toml and runs extract, check and allocate for the CLI and the agent tools.
            Subcomponents (level 3): PhysicalConfigReader, PhysicalVerbRunner, PhysicalToolHandlers. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        part physicalTools : SysMLEditorMcp::McpPhysicalTools;
        part physicalConfigReader : StructurePhysical::PhysicalConfigReader;
        part physicalVerbRunner : StructurePhysical::PhysicalVerbRunner;
        part physicalToolHandlers : StructurePhysical::PhysicalToolHandlers;
        interface physicalToolHandlersUsesPhysicalVerbRunner : CallLink
            connect physicalToolHandlers.call to physicalVerbRunner.callApi;
        interface physicalVerbRunnerUsesPhysicalConfigReader : CallLink
            connect physicalVerbRunner.call to physicalConfigReader.callApi;
    }
    #System part def PhysicalModeler {
        doc /* Subsystem 4, the crate sysml-physical: a client of the core, reached from the CLI and the agent tools; the core does not depend on it. */
        port core : ~ModelPort;
        port invocation : ~PhysicalPort;
        port files : FilePort;
        part extractor : PhysicalExtractor;
        part allocations : AllocationManager;
        part driftChecker : DriftChecker;
        part runner : PhysicalRunner;
        interface allocationsUsesDriftChecker : CallLink
            connect allocations.call to driftChecker.callApi;
        interface allocationsUsesPhysicalRunner : CallLink
            connect allocations.call to runner.callApi;
        interface driftCheckerUsesAllocationManager : CallLink
            connect driftChecker.call to allocations.callApi;
        interface driftCheckerUsesPhysicalRunner : CallLink
            connect driftChecker.call to runner.callApi;
        interface extractorUsesAllocationManager : CallLink
            connect extractor.call to allocations.callApi;
        interface extractorUsesPhysicalRunner : CallLink
            connect extractor.call to runner.callApi;
        interface runnerUsesAllocationManager : CallLink
            connect runner.call to allocations.callApi;
        interface runnerUsesDriftChecker : CallLink
            connect runner.call to driftChecker.callApi;
        interface runnerUsesPhysicalExtractor : CallLink
            connect runner.call to extractor.callApi;
    }

    /* ================= Subsystem 5: VS Code extension host (src/) ================= */

    #System part def ExtensionHost {
        doc /* Activates the extension, selects the Rust or TypeScript core, finds and supervises the language server, forwards intents of the webviews, the tree and the agent tools to it.
            Subcomponents (level 3): Activation, CoreSelector, CompareMode, ServerSupervisor, ProjectSupport, ServerModelClient, PlanClient, ToolRouter, ReverseRequestHandler. The code is listed in each of them. */
        port lsp : LspPort;
        port requirementsView : WebviewPort;
        port vscodeApi : VsCodeApiPort;
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        part projectCommands : SysMLEditorVsCode::VsCodeProjectCommands;
        part activation : StructureExtensionHost::Activation;
        part coreSelector : StructureExtensionHost::CoreSelector;
        part compareMode : StructureExtensionHost::CompareMode;
        part serverSupervisor : StructureExtensionHost::ServerSupervisor;
        part projectSupport : StructureExtensionHost::ProjectSupport;
        part serverModelClient : StructureExtensionHost::ServerModelClient;
        part planClient : StructureExtensionHost::PlanClient;
        part toolRouter : StructureExtensionHost::ToolRouter;
        part reverseRequestHandler : StructureExtensionHost::ReverseRequestHandler;
        interface activationUsesCompareMode : CallLink
            connect activation.call to compareMode.callApi;
        interface activationUsesPlanClient : CallLink
            connect activation.call to planClient.callApi;
        interface activationUsesProjectSupport : CallLink
            connect activation.call to projectSupport.callApi;
        interface activationUsesReverseRequestHandler : CallLink
            connect activation.call to reverseRequestHandler.callApi;
        interface activationUsesServerModelClient : ModelLink
            connect activation.model to serverModelClient.api;
        interface activationUsesServerSupervisor : CallLink
            connect activation.call to serverSupervisor.callApi;
        interface serverSupervisorUsesCoreSelector : CallLink
            connect serverSupervisor.call to coreSelector.callApi;
        interface serverSupervisorUsesProjectSupport : CallLink
            connect serverSupervisor.call to projectSupport.callApi;
        interface serverSupervisorUsesServerModelClient : ModelLink
            connect serverSupervisor.model to serverModelClient.api;
    }
    #System part def ModelHost {
        doc /* Keeps the workspace documents in step with disk and editors, scans the workspace in a parse worker, applies edit plans as one workspace edit with undo, and publishes problems.
            Subcomponents (level 3): ModelService, EditApplier, ModelInteraction, WorkspaceModel, ParseWorker, ProblemsPublisher, DiagramLintPublisher. The code is listed in each of them. */
        port api : ~ModelPort;
        port call : CallPort;
        port model : ModelPort;
        port vscodeApi : VsCodeApiPort;
        part modelService : StructureExtensionHost::ModelService;
        part editApplier : StructureExtensionHost::EditApplier;
        part modelInteraction : StructureExtensionHost::ModelInteraction;
        part workspaceModel : StructureExtensionHost::WorkspaceModel;
        part parseWorker : StructureExtensionHost::ParseWorker;
        part problemsPublisher : StructureExtensionHost::ProblemsPublisher;
        part diagramLintPublisher : StructureExtensionHost::DiagramLintPublisher;
        interface workerLink : WorkerLink
            connect workspaceModel.worker to parseWorker.host;
        interface modelInteractionUsesModelService : ModelLink
            connect modelInteraction.model to modelService.api;
        interface modelServiceUsesEditApplier : ModelLink
            connect modelService.model to editApplier.api;
    }
    #System part def DiagramHost {
        doc /* Host side of the diagram editor: opens diagram files, talks to the webview, resolves elements against the model, serves the diagram tools and keeps layout and style in memory until the user saves.
            Subcomponents (level 3): DiagramFileStore, DiagramIndex, DiagramCustomEditor, DiagramViewModelBuilder, DiagramAuthoring, DiagramStyleEditor, DiagramCommandBinding, DiagramAgentService. The code is listed in each of them. */
        port diagramView : WebviewPort;
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        port vscodeApi : VsCodeApiPort;
        port files : FilePort;
        part diagramCommands : SysMLEditorVsCode::VsCodeDiagramCommands;
        part diagramFileStore : StructureExtensionHost::DiagramFileStore;
        part diagramIndex : StructureExtensionHost::DiagramIndex;
        part diagramCustomEditor : StructureExtensionHost::DiagramCustomEditor;
        part diagramViewModelBuilder : StructureExtensionHost::DiagramViewModelBuilder;
        part diagramAuthoring : StructureExtensionHost::DiagramAuthoring;
        part diagramStyleEditor : StructureExtensionHost::DiagramStyleEditor;
        part diagramCommandBinding : StructureExtensionHost::DiagramCommandBinding;
        part diagramAgentService : StructureExtensionHost::DiagramAgentService;
        interface diagramAgentServiceUsesDiagramAuthoring : CallLink
            connect diagramAgentService.call to diagramAuthoring.callApi;
        interface diagramAgentServiceUsesDiagramCommandBinding : CallLink
            connect diagramAgentService.call to diagramCommandBinding.callApi;
        interface diagramAgentServiceUsesDiagramCustomEditor : CallLink
            connect diagramAgentService.call to diagramCustomEditor.callApi;
        interface diagramAgentServiceUsesDiagramFileStore : CallLink
            connect diagramAgentService.call to diagramFileStore.callApi;
        interface diagramAgentServiceUsesDiagramStyleEditor : CallLink
            connect diagramAgentService.call to diagramStyleEditor.callApi;
        interface diagramAgentServiceUsesDiagramViewModelBuilder : ModelLink
            connect diagramAgentService.model to diagramViewModelBuilder.api;
        interface diagramAuthoringUsesDiagramCustomEditor : CallLink
            connect diagramAuthoring.call to diagramCustomEditor.callApi;
        interface diagramAuthoringUsesDiagramViewModelBuilder : ModelLink
            connect diagramAuthoring.model to diagramViewModelBuilder.api;
        interface diagramCommandBindingUsesDiagramAuthoring : CallLink
            connect diagramCommandBinding.call to diagramAuthoring.callApi;
        interface diagramCommandBindingUsesDiagramCustomEditor : CallLink
            connect diagramCommandBinding.call to diagramCustomEditor.callApi;
        interface diagramCommandBindingUsesDiagramFileStore : CallLink
            connect diagramCommandBinding.call to diagramFileStore.callApi;
        interface diagramCommandBindingUsesDiagramIndex : ModelLink
            connect diagramCommandBinding.model to diagramIndex.api;
        interface diagramCommandBindingUsesDiagramViewModelBuilder : ModelLink
            connect diagramCommandBinding.model to diagramViewModelBuilder.api;
        interface diagramCustomEditorUsesDiagramAgentService : CallLink
            connect diagramCustomEditor.call to diagramAgentService.callApi;
        interface diagramCustomEditorUsesDiagramAuthoring : CallLink
            connect diagramCustomEditor.call to diagramAuthoring.callApi;
        interface diagramCustomEditorUsesDiagramFileStore : CallLink
            connect diagramCustomEditor.call to diagramFileStore.callApi;
        interface diagramCustomEditorUsesDiagramStyleEditor : CallLink
            connect diagramCustomEditor.call to diagramStyleEditor.callApi;
        interface diagramCustomEditorUsesDiagramViewModelBuilder : ModelLink
            connect diagramCustomEditor.model to diagramViewModelBuilder.api;
        interface diagramIndexUsesDiagramFileStore : CallLink
            connect diagramIndex.call to diagramFileStore.callApi;
        interface diagramIndexUsesDiagramViewModelBuilder : ModelLink
            connect diagramIndex.model to diagramViewModelBuilder.api;
        interface diagramStyleEditorUsesDiagramAuthoring : CallLink
            connect diagramStyleEditor.call to diagramAuthoring.callApi;
        interface diagramStyleEditorUsesDiagramViewModelBuilder : ModelLink
            connect diagramStyleEditor.model to diagramViewModelBuilder.api;
        interface diagramViewModelBuilderUsesDiagramAuthoring : CallLink
            connect diagramViewModelBuilder.call to diagramAuthoring.callApi;
        interface diagramViewModelBuilderUsesDiagramStyleEditor : CallLink
            connect diagramViewModelBuilder.call to diagramStyleEditor.callApi;
    }
    #System part def UiDriver {
        doc /* The editor-side half of the sysml_ui_* tools: runs allowlisted commands, answers prompts, replays gestures, records what the user did and selected, and guides the user for the tutor.
            Subcomponents (level 3): UiCommandRunner, UserActionRecorder, GestureReplayer. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        port vscodeApi : VsCodeApiPort;
        part uiTools : SysMLEditorMcp::McpUiTools;
        part uiCommandRunner : StructureExtensionHost::UiCommandRunner;
        part userActionRecorder : StructureExtensionHost::UserActionRecorder;
        part gestureReplayer : StructureExtensionHost::GestureReplayer;
        interface uiCommandRunnerUsesUserActionRecorder : CallLink
            connect uiCommandRunner.call to userActionRecorder.callApi;
    }
    #System part def ModelTree {
        doc /* The Model view in the sidebar, with file and element actions, filters, templates and library folders.
            Subcomponents (level 3): TreeModel, TreeProvider, NewEntryFlow, RelationshipCreator. The code is listed in each of them. */
        port api : ~ModelPort;
        port call : CallPort;
        port model : ModelPort;
        port vscodeApi : VsCodeApiPort;
        part treeCommands : SysMLEditorVsCode::VsCodeTreeCommands;
        part treeModel : StructureExtensionHost::TreeModel;
        part treeProvider : StructureExtensionHost::TreeProvider;
        part newEntryFlow : StructureExtensionHost::NewEntryFlow;
        part relationshipCreator : StructureExtensionHost::RelationshipCreator;
        interface newEntryFlowUsesTreeModel : ModelLink
            connect newEntryFlow.model to treeModel.api;
        interface treeProviderUsesNewEntryFlow : CallLink
            connect treeProvider.call to newEntryFlow.callApi;
        interface treeProviderUsesTreeModel : ModelLink
            connect treeProvider.model to treeModel.api;
    }
    #System part def PropertiesView {
        doc /* The Properties webview in the sidebar: shows and edits the selected element.
            Subcomponents (level 3): PropertiesPanelHost, PropertiesWebview. The code is listed in each of them. */
        port callApi : ~CallPort;
        port model : ModelPort;
        port vscodeApi : VsCodeApiPort;
        part propertiesPanelHost : StructureExtensionHost::PropertiesPanelHost;
        part propertiesWebview : StructureExtensionHost::PropertiesWebview;
        interface panelLink : PostMessageLink
            connect propertiesPanelHost.panel to propertiesWebview.host;
    }
    #System part def SearchView {
        doc /* The search webview in the sidebar: finds elements under a package.
            Subcomponents (level 3): SearchBoxHost, SearchWebview. The code is listed in each of them. */
        port callApi : ~CallPort;
        port vscodeApi : VsCodeApiPort;
        part searchBoxHost : StructureExtensionHost::SearchBoxHost;
        part searchWebview : StructureExtensionHost::SearchWebview;
        interface searchLink : PostMessageLink
            connect searchBoxHost.panel to searchWebview.host;
    }
    #System part def WebviewHighlighter {
        doc /* Draws the tutor highlight and callouts inside the webviews.
            Code: src/webview/shared/**. */
        perform action highlight : HighlightElement;
    }
    #System part def DodafGenerator {
        doc /* Adds the DoDAF library, checks the DoDAF plan and builds the DoDAF 2.02 views and exported diagram images from annotated elements. The extension host does this in TypeScript; the Rust implementation of the sysml_dodaf_generate tool is DodafToolHandlers in the core.
            Subcomponents (level 3): DodafPlanner, DodafTableBuilder, DodafDocumentWriter, DodafLibrary, DodafCommandFlow. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        port vscodeApi : VsCodeApiPort;
        port files : FilePort;
        part dodafTools : SysMLEditorMcp::McpDodafTools;
        part dodafCommands : SysMLEditorVsCode::VsCodeDodafCommands;
        part dodafPlanner : StructureExtensionHost::DodafPlanner;
        part dodafTableBuilder : StructureExtensionHost::DodafTableBuilder;
        part dodafDocumentWriter : StructureExtensionHost::DodafDocumentWriter;
        part dodafLibrary : StructureExtensionHost::DodafLibrary;
        part dodafCommandFlow : StructureExtensionHost::DodafCommandFlow;
        interface dodafCommandFlowUsesDodafDocumentWriter : CallLink
            connect dodafCommandFlow.call to dodafDocumentWriter.callApi;
        interface dodafCommandFlowUsesDodafLibrary : CallLink
            connect dodafCommandFlow.call to dodafLibrary.callApi;
        interface dodafDocumentWriterUsesDodafLibrary : CallLink
            connect dodafDocumentWriter.call to dodafLibrary.callApi;
        interface dodafDocumentWriterUsesDodafPlanner : ModelLink
            connect dodafDocumentWriter.model to dodafPlanner.api;
        interface dodafDocumentWriterUsesDodafTableBuilder : ModelLink
            connect dodafDocumentWriter.model to dodafTableBuilder.api;
        interface dodafPlannerUsesDodafLibrary : CallLink
            connect dodafPlanner.call to dodafLibrary.callApi;
        interface dodafPlannerUsesDodafTableBuilder : ModelLink
            connect dodafPlanner.model to dodafTableBuilder.api;
        interface dodafTableBuilderUsesDodafLibrary : CallLink
            connect dodafTableBuilder.call to dodafLibrary.callApi;
        interface dodafTableBuilderUsesDodafPlanner : ModelLink
            connect dodafTableBuilder.model to dodafPlanner.api;
    }
    part def VsCodeExtension {
        doc /* Subsystem 5, the VS Code extension host (src/): activation, model and diagram hosts, the model tree and sidebar views, the UI driver and the DoDAF generator. The diagram and requirements webviews and the Markdown preview are their own subsystems. */
        part host : ExtensionHost;
        part modelHost : ModelHost;
        part diagramHost : DiagramHost;
        part uiDriver : UiDriver;
        part modelTree : ModelTree;
        part propertiesView : PropertiesView;
        part searchView : SearchView;
        part webviewHighlighter : WebviewHighlighter;
        part dodafGenerator : DodafGenerator;
        interface diagramHostUsesDodafGenerator : CallLink
            connect diagramHost.call to dodafGenerator.callApi;
        interface diagramHostUsesModelHost : ModelLink
            connect diagramHost.model to modelHost.api;
        interface diagramHostUsesModelTree : ModelLink
            connect diagramHost.model to modelTree.api;
        interface diagramHostUsesUiDriver : CallLink
            connect diagramHost.call to uiDriver.callApi;
        interface dodafGeneratorUsesDiagramHost : CallLink
            connect dodafGenerator.call to diagramHost.callApi;
        interface dodafGeneratorUsesExtensionHost : CallLink
            connect dodafGenerator.call to host.callApi;
        interface dodafGeneratorUsesModelHost : ModelLink
            connect dodafGenerator.model to modelHost.api;
        interface dodafGeneratorUsesUiDriver : CallLink
            connect dodafGenerator.call to uiDriver.callApi;
        interface hostUsesDiagramHost : CallLink
            connect host.call to diagramHost.callApi;
        interface hostUsesDodafGenerator : CallLink
            connect host.call to dodafGenerator.callApi;
        interface hostUsesModelHost : ModelLink
            connect host.model to modelHost.api;
        interface hostUsesModelTree : ModelLink
            connect host.model to modelTree.api;
        interface hostUsesPropertiesView : CallLink
            connect host.call to propertiesView.callApi;
        interface hostUsesSearchView : CallLink
            connect host.call to searchView.callApi;
        interface hostUsesUiDriver : CallLink
            connect host.call to uiDriver.callApi;
        interface modelHostUsesDiagramHost : CallLink
            connect modelHost.call to diagramHost.callApi;
        interface modelHostUsesExtensionHost : CallLink
            connect modelHost.call to host.callApi;
        interface modelHostUsesModelTree : ModelLink
            connect modelHost.model to modelTree.api;
        interface modelHostUsesUiDriver : CallLink
            connect modelHost.call to uiDriver.callApi;
        interface modelTreeUsesDiagramHost : CallLink
            connect modelTree.call to diagramHost.callApi;
        interface modelTreeUsesModelHost : ModelLink
            connect modelTree.model to modelHost.api;
        interface modelTreeUsesUiDriver : CallLink
            connect modelTree.call to uiDriver.callApi;
        interface propertiesViewUsesModelHost : ModelLink
            connect propertiesView.model to modelHost.api;
        interface propertiesViewUsesModelTree : ModelLink
            connect propertiesView.model to modelTree.api;
        interface uiDriverUsesDiagramHost : CallLink
            connect uiDriver.call to diagramHost.callApi;
    }

    /* ================= Subsystem 6: diagram webview (src/webview/diagram) ================= */

    #System part def DiagramLayoutEngine {
        doc /* Computes node positions and edge routes: structure, selection and sequence layouts, arrange and align.
            Subcomponents (level 3): StructureLayout, SelectionLayout, SequenceLayout, EdgeRouter. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        part structureLayout : StructureDiagramWebview::StructureLayout;
        part selectionLayout : StructureDiagramWebview::SelectionLayout;
        part sequenceLayout : StructureDiagramWebview::SequenceLayout;
        part edgeRouter : StructureDiagramWebview::EdgeRouter;
        interface edgeRouterUsesStructureLayout : CallLink
            connect edgeRouter.call to structureLayout.callApi;
        interface selectionLayoutUsesStructureLayout : CallLink
            connect selectionLayout.call to structureLayout.callApi;
        interface sequenceLayoutUsesStructureLayout : CallLink
            connect sequenceLayout.call to structureLayout.callApi;
        interface structureLayoutUsesEdgeRouter : CallLink
            connect structureLayout.call to edgeRouter.callApi;
        interface structureLayoutUsesSequenceLayout : CallLink
            connect structureLayout.call to sequenceLayout.callApi;
    }
    #System part def DiagramRenderer {
        doc /* Draws a laid-out diagram as SVG, with labels, legend, frame and export to image.
            Subcomponents (level 3): SvgNotation, ImageExporter. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        part svgNotation : StructureDiagramWebview::SvgNotation;
        part imageExporter : StructureDiagramWebview::ImageExporter;
    }
    #System part def DiagramInteraction {
        doc /* Turns pointer and keyboard gestures into diagram edits and edit intents: select, move, resize, connect, route, drop, menu, snap, guides, inline rename, find.
            Subcomponents (level 3): GestureEngine, DiagramShell. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        part gestureEngine : StructureDiagramWebview::GestureEngine;
        part diagramShell : StructureDiagramWebview::DiagramShell;
    }
    part def DiagramEditor {
        doc /* Subsystem 6, the diagram webview: lays out and draws diagrams in a browser sandbox and sends gestures to the host by postMessage. Source folder: src/webview/diagram. */
        port host : ~WebviewPort;
        part layout : DiagramLayoutEngine;
        part renderer : DiagramRenderer;
        part interaction : DiagramInteraction;
        interface interactionUsesDiagramLayoutEngine : CallLink
            connect interaction.call to layout.callApi;
        interface interactionUsesDiagramRenderer : CallLink
            connect interaction.call to renderer.callApi;
        interface layoutUsesDiagramInteraction : CallLink
            connect layout.call to interaction.callApi;
        interface rendererUsesDiagramInteraction : CallLink
            connect renderer.call to interaction.callApi;
        interface rendererUsesDiagramLayoutEngine : CallLink
            connect renderer.call to layout.callApi;
    }

    /* ================= Subsystem 7: requirements webview ================= */

    #System part def RequirementsHost {
        doc /* Host side of the requirements editor: builds the requirements document, verification matrix and configurations from the model, guards intents and exports Markdown.
            Subcomponents (level 3): RequirementsEditorPanel, RequirementsDocumentModel, VerificationMatrixBuilder, ConfigurationsTable, RequirementsCommandSet. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        port vscodeApi : VsCodeApiPort;
        port panel : WebviewPort;
        part requirementsCommands : SysMLEditorVsCode::VsCodeRequirementsCommands;
        part requirementsEditorPanel : StructureRequirementsWebview::RequirementsEditorPanel;
        part requirementsDocumentModel : StructureRequirementsWebview::RequirementsDocumentModel;
        part verificationMatrixBuilder : StructureRequirementsWebview::VerificationMatrixBuilder;
        part configurationsTable : StructureRequirementsWebview::ConfigurationsTable;
        part requirementsCommandSet : StructureRequirementsWebview::RequirementsCommandSet;
        interface requirementsCommandSetUsesConfigurationsTable : ModelLink
            connect requirementsCommandSet.model to configurationsTable.api;
        interface requirementsEditorPanelUsesConfigurationsTable : ModelLink
            connect requirementsEditorPanel.model to configurationsTable.api;
        interface requirementsEditorPanelUsesRequirementsDocumentModel : ModelLink
            connect requirementsEditorPanel.model to requirementsDocumentModel.api;
        interface requirementsEditorPanelUsesVerificationMatrixBuilder : ModelLink
            connect requirementsEditorPanel.model to verificationMatrixBuilder.api;
        interface verificationMatrixBuilderUsesRequirementsDocumentModel : ModelLink
            connect verificationMatrixBuilder.model to requirementsDocumentModel.api;
    }
    #System part def RequirementsView {
        doc /* The webview with the requirements document, Document view palette, verification matrix and configurations table.
            Subcomponents (level 3): RequirementsDocumentView, MatrixView, ConfigurationsView. The code is listed in each of them. */
        port host : ~WebviewPort;
        part requirementsDocumentView : StructureRequirementsWebview::RequirementsDocumentView;
        part matrixView : StructureRequirementsWebview::MatrixView;
        part configurationsView : StructureRequirementsWebview::ConfigurationsView;
        interface requirementsDocumentViewUsesConfigurationsView : CallLink
            connect requirementsDocumentView.call to configurationsView.callApi;
        interface requirementsDocumentViewUsesMatrixView : CallLink
            connect requirementsDocumentView.call to matrixView.callApi;
    }
    part def RequirementsEditor {
        doc /* Subsystem 7, the requirements editor: a host side and a webview that talk by postMessage. */
        port host : ~WebviewPort;
        part requirementsHost : RequirementsHost;
        part requirementsView : RequirementsView;
    }

    /* ================= Subsystem 8: Markdown preview ================= */

    #System part def MarkdownPlugin {
        doc /* The markdown-it plugin and host that find diagram links in a Markdown file and resolve them against the model, read-only.
            Subcomponents (level 3): LinkDecorator, DiagramLinkResolver, PreviewHost. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        port vscodeApi : VsCodeApiPort;
        part linkDecorator : StructureMarkdownPreview::LinkDecorator;
        part diagramLinkResolver : StructureMarkdownPreview::DiagramLinkResolver;
        part previewHost : StructureMarkdownPreview::PreviewHost;
        interface diagramLinkResolverUsesLinkDecorator : CallLink
            connect diagramLinkResolver.call to linkDecorator.callApi;
        interface previewHostUsesDiagramLinkResolver : ModelLink
            connect previewHost.model to diagramLinkResolver.api;
        interface previewHostUsesLinkDecorator : CallLink
            connect previewHost.call to linkDecorator.callApi;
    }
    #System part def MarkdownWebview {
        doc /* The preview script that draws the linked diagram inside the Markdown preview.
            Code: src/webview/markdown/**. */
        perform action drawPreview : RenderMarkdownDiagram;
        port call : CallPort;
        port embed : ~EmbedPort;
    }
    part def MarkdownPreview {
        doc /* Subsystem 8, the Markdown preview: shows diagrams linked from Markdown files; writes nothing. */
        part plugin : MarkdownPlugin;
        part webview : MarkdownWebview;
        interface embedLink : EmbedLink
            connect plugin.linkDecorator.embed to webview.embed;
    }

    /* ================= Subsystem 9: MCP server and bridge ================= */

    #System part def McpServer {
        doc /* Serves agent tools over MCP from the model server of the open workspace.
            Subcomponents (level 3): McpHttpServer, McpServerController, McpDiscoveryFile. The code is listed in each of them. */
        port mcp : ~McpHttpPort;
        port core : ~ModelPort;
        port callApi : ~CallPort;
        port model : ModelPort;
        port files : FilePort;
        part mcpHttpServer : StructureMcp::McpHttpServer;
        part mcpServerController : StructureMcp::McpServerController;
        part mcpDiscoveryFile : StructureMcp::McpDiscoveryFile;
        interface mcpHttpServerUsesMcpDiscoveryFile : CallLink
            connect mcpHttpServer.call to mcpDiscoveryFile.callApi;
    }
    #System part def McpBridge {
        doc /* The stdio script an agent starts; it relays calls to the VS Code server of its workspace.
            Subcomponents (level 3): BridgeRelay, BridgeProcess. The code is listed in each of them. */
        port agent : ~McpStdioPort;
        port server : McpHttpPort;
        port files : FilePort;
        part bridgeRelay : StructureMcp::BridgeRelay;
        part bridgeProcess : StructureMcp::BridgeProcess;
        interface bridgeProcessUsesBridgeRelay : CallLink
            connect bridgeProcess.call to bridgeRelay.callApi;
    }
    #System part def AgentChannels {
        doc /* Registers the MCP server and the skills with agent clients, per the sysml.agent.channels setting.
            Subcomponents (level 3): ChannelPlanner, AgentIntegrationAdapter. The code is listed in each of them. */
        port callApi : ~CallPort;
        port call : CallPort;
        port model : ModelPort;
        port vscodeApi : VsCodeApiPort;
        part channelPlanner : StructureMcp::ChannelPlanner;
        part agentIntegrationAdapter : StructureMcp::AgentIntegrationAdapter;
        interface agentIntegrationAdapterUsesChannelPlanner : CallLink
            connect agentIntegrationAdapter.call to channelPlanner.callApi;
    }
    #System part def AgentSkills {
        doc /* The skill texts bundled in the extension and the binary, installed by sysml skills.
            Code: src/skills/**. */
        perform action install : InstallAgentSkills;
    }
    part def McpIntegration {
        doc /* Subsystem 9, MCP server and bridge: the way an AI agent reaches the model of the open workspace. */
        part server : McpServer;
        part bridge : McpBridge;
        part channels : AgentChannels;
        part skills : AgentSkills;
        interface channelsUsesMcpServer : CallLink
            connect channels.call to server.callApi;
    }

    /* ================= Subsystem 10: build, test and release tooling ================= */

    #System part def Bundler {
        doc /* Builds the extension, the webviews, the MCP bridge and the Rust binaries; generates the parser, skills and manifest.
            Subcomponents (level 3): ExtensionBundler, SourceGenerators, CliPackager, TargetPackager. The code is listed in each of them. */
        port callApi : ~CallPort;
        part extensionBundler : StructureToolchain::ExtensionBundler;
        part sourceGenerators : StructureToolchain::SourceGenerators;
        part cliPackager : StructureToolchain::CliPackager;
        part targetPackager : StructureToolchain::TargetPackager;
    }
    #System part def TestSuites {
        doc /* Vitest unit tests, cargo tests, VS Code integration tests (test-electron) and the acceptance cases under test/.
            Subcomponents (level 3): UnitTests, CargoTests, IntegrationTests, AcceptanceHarness. The code is listed in each of them. */
        perform action runTests : RunTestSuites;
        port callApi : ~CallPort;
        part unitTests : StructureToolchain::UnitTests;
        part cargoTests : StructureToolchain::CargoTests;
        part integrationTests : StructureToolchain::IntegrationTests;
        part acceptanceHarness : StructureToolchain::AcceptanceHarness;
    }
    #System part def ParserGate {
        doc /* Checks the parser against the vendored ANTLR grammar and the official example models, for the TypeScript and the Rust parser.
            Subcomponents (level 3): TsParserGate, RustParserGate, CoreComparison. The code is listed in each of them. */
        port callApi : ~CallPort;
        part tsParserGate : StructureToolchain::TsParserGate;
        part rustParserGate : StructureToolchain::RustParserGate;
        part coreComparison : StructureToolchain::CoreComparison;
    }
    #System part def CiWorkflow {
        doc /* The pull request checks: type check, tests, cargo tests, parser gate, check of the architecture model and drift, deploy-branch-only guard, nightly core comparison.
            Subcomponents (level 3): PullRequestChecks, DeployBranchGuard, NightlyCompare. The code is listed in each of them. */
        port call : CallPort;
        part pullRequestChecks : StructureToolchain::PullRequestChecks;
        part deployBranchGuard : StructureToolchain::DeployBranchGuard;
        part nightlyCompare : StructureToolchain::NightlyCompare;
    }
    #System part def ReleaseWorkflow {
        doc /* On a version tag: builds the platform binaries and the VSIX, checks the package and publishes the GitHub release and the installer.
            Subcomponents (level 3): ReleaseBuild, VsixChecker, Installer. The code is listed in each of them. */
        port call : CallPort;
        part releaseBuild : StructureToolchain::ReleaseBuild;
        part vsixChecker : StructureToolchain::VsixChecker;
        part installer : StructureToolchain::Installer;
    }
    #System part def GalleryPublisher {
        doc /* Builds the acceptance gallery and deploys it to GitHub Pages.
            Subcomponents (level 3): GalleryBuilder, GalleryAdder. The code is listed in each of them. */
        port callApi : ~CallPort;
        part galleryBuilder : StructureToolchain::GalleryBuilder;
        part galleryAdder : StructureToolchain::GalleryAdder;
    }
    part def BuildToolchain {
        doc /* Subsystem 10, build, test and release tooling: not shipped to users. */
        part bundler : Bundler;
        part tests : TestSuites;
        part parserGate : ParserGate;
        part ci : CiWorkflow;
        part release : ReleaseWorkflow;
        part gallery : GalleryPublisher;
        interface ciUsesBundler : CallLink
            connect ci.call to bundler.callApi;
        interface ciUsesParserGate : CallLink
            connect ci.call to parserGate.callApi;
        interface ciUsesTestSuites : CallLink
            connect ci.call to tests.callApi;
        interface releaseUsesBundler : CallLink
            connect release.call to bundler.callApi;
        interface releaseUsesGalleryPublisher : CallLink
            connect release.call to gallery.callApi;
        interface releaseUsesTestSuites : CallLink
            connect release.call to tests.callApi;
    }

    /* ================= Level 0: the system ================= */

    part def SysMLEditor {
        doc /* The whole product: ten subsystems and the connections between processes. */
        perform action editModel : EditModel;
        part core : SysmlCore;
        part languageServer : LanguageServer;
        part cli : Cli;
        part physicalModeler : PhysicalModeler;
        part extensionHost : VsCodeExtension;
        part diagramWebview : DiagramEditor;
        part requirementsWebview : RequirementsEditor;
        part markdownPreview : MarkdownPreview;
        part mcp : McpIntegration;
        part toolchain : BuildToolchain;
        interface lspLink : LspLink
            connect extensionHost.host.lsp to languageServer.lsp;
        interface diagramLink : PostMessageLink
            connect extensionHost.diagramHost.diagramView to diagramWebview.host;
        interface requirementsLink : PostMessageLink
            connect extensionHost.host.requirementsView to requirementsWebview.host;
        interface bridgeLink : McpHttpLink
            connect mcp.bridge.server to mcp.server.mcp;
        interface physicalCore : ModelLink
            connect physicalModeler.core to core.api;
        interface cliPhysical : PhysicalLink
            connect cli.physical to physicalModeler.invocation;
        interface lsCore : ModelLink
            connect languageServer.core to core.api;
        interface cliCore : ModelLink
            connect cli.core to core.api;
        interface mcpCore : ModelLink
            connect mcp.server.core to core.api;
        interface requirementsPanelLink : PostMessageLink
            connect requirementsWebview.requirementsHost.panel to requirementsWebview.requirementsView.host;
        interface lspClientLink : LspLink
            connect extensionHost.host.serverSupervisor.lsp to languageServer.lspRouter.lsp;
        interface socketLink : LspLink
            connect cli.server to languageServer.socket;
        interface hubPhysical : PhysicalLink
            connect languageServer.workspaceHub.physical to physicalModeler.invocation;
        interface diagramViewLink : PostMessageLink
            connect extensionHost.diagramHost.diagramCustomEditor.panel to diagramWebview.'interaction'.diagramShell.host;
        interface cli_backendUses_core_editPlanner : ModelLink
            connect cli.backend.model to core.editPlanner.api;
        interface cli_backendUses_core_elementIds : ModelLink
            connect cli.backend.model to core.elementIds.api;
        interface cli_backendUses_core_manifestLoader : ModelLink
            connect cli.backend.model to core.manifestLoader.api;
        interface cli_backendUses_core_modelIndex : ModelLink
            connect cli.backend.model to core.modelIndex.api;
        interface cli_backendUses_core_parser : ModelLink
            connect cli.backend.model to core.parser.api;
        interface cli_backendUses_languageServer_serverTransport : CallLink
            connect cli.backend.call to languageServer.serverTransport.callApi;
        interface cli_frontEndUses_core_diagramSerializer : ModelLink
            connect cli.frontEnd.model to core.diagramSerializer.api;
        interface cli_frontEndUses_core_editPlanner : ModelLink
            connect cli.frontEnd.model to core.editPlanner.api;
        interface cli_frontEndUses_core_elementIds : ModelLink
            connect cli.frontEnd.model to core.elementIds.api;
        interface cli_frontEndUses_core_modelIndex : ModelLink
            connect cli.frontEnd.model to core.modelIndex.api;
        interface cli_frontEndUses_core_parser : ModelLink
            connect cli.frontEnd.model to core.parser.api;
        interface cli_frontEndUses_core_toolHandlers : ModelLink
            connect cli.frontEnd.model to core.toolHandlers.model;
        interface cli_frontEndUses_core_workspaceEngine : ModelLink
            connect cli.frontEnd.model to core.workspaceEngine.api;
        interface cli_frontEndUses_physicalModeler_driftChecker : CallLink
            connect cli.frontEnd.call to physicalModeler.driftChecker.callApi;
        interface cli_frontEndUses_physicalModeler_runner : CallLink
            connect cli.frontEnd.call to physicalModeler.runner.callApi;
        interface extensionHost_diagramHostUses_core_editPlanner : ModelLink
            connect extensionHost.diagramHost.model to core.editPlanner.api;
        interface extensionHost_diagramHostUses_core_modelIndex : ModelLink
            connect extensionHost.diagramHost.model to core.modelIndex.api;
        interface extensionHost_diagramHostUses_core_toolHandlers : ModelLink
            connect extensionHost.diagramHost.model to core.toolHandlers.model;
        interface extensionHost_diagramHostUses_diagramWebview_layout : CallLink
            connect extensionHost.diagramHost.call to diagramWebview.layout.callApi;
        interface extensionHost_diagramHostUses_mcp_channels : CallLink
            connect extensionHost.diagramHost.call to mcp.channels.callApi;
        interface extensionHost_dodafGeneratorUses_core_modelIndex : ModelLink
            connect extensionHost.dodafGenerator.model to core.modelIndex.api;
        interface extensionHost_dodafGeneratorUses_core_toolHandlers : ModelLink
            connect extensionHost.dodafGenerator.model to core.toolHandlers.model;
        interface extensionHost_dodafGeneratorUses_mcp_channels : CallLink
            connect extensionHost.dodafGenerator.call to mcp.channels.callApi;
        interface extensionHost_hostUses_core_modelIndex : ModelLink
            connect extensionHost.host.model to core.modelIndex.api;
        interface extensionHost_hostUses_core_toolHandlers : ModelLink
            connect extensionHost.host.model to core.toolHandlers.model;
        interface extensionHost_hostUses_mcp_channels : CallLink
            connect extensionHost.host.call to mcp.channels.callApi;
        interface extensionHost_hostUses_markdownPreview_plugin : CallLink
            connect extensionHost.host.call to markdownPreview.plugin.callApi;
        interface extensionHost_hostUses_requirementsWebview_requirementsHost : CallLink
            connect extensionHost.host.call to requirementsWebview.requirementsHost.callApi;
        interface extensionHost_modelHostUses_core_editPlanner : ModelLink
            connect extensionHost.modelHost.model to core.editPlanner.api;
        interface extensionHost_modelHostUses_core_modelIndex : ModelLink
            connect extensionHost.modelHost.model to core.modelIndex.api;
        interface extensionHost_modelHostUses_core_parser : ModelLink
            connect extensionHost.modelHost.model to core.parser.api;
        interface extensionHost_modelHostUses_core_toolHandlers : ModelLink
            connect extensionHost.modelHost.model to core.toolHandlers.model;
        interface extensionHost_modelTreeUses_core_editPlanner : ModelLink
            connect extensionHost.modelTree.model to core.editPlanner.api;
        interface extensionHost_modelTreeUses_core_modelIndex : ModelLink
            connect extensionHost.modelTree.model to core.modelIndex.api;
        interface extensionHost_uiDriverUses_core_toolHandlers : ModelLink
            connect extensionHost.uiDriver.model to core.toolHandlers.model;
        interface languageServer_lspRouterUses_core_editPlanner : ModelLink
            connect languageServer.lspRouter.model to core.editPlanner.api;
        interface languageServer_lspRouterUses_core_editorAssist : ModelLink
            connect languageServer.lspRouter.model to core.editorAssist.api;
        interface languageServer_lspRouterUses_core_elementIds : ModelLink
            connect languageServer.lspRouter.model to core.elementIds.api;
        interface languageServer_lspRouterUses_core_manifestLoader : ModelLink
            connect languageServer.lspRouter.model to core.manifestLoader.api;
        interface languageServer_lspRouterUses_core_modelIndex : ModelLink
            connect languageServer.lspRouter.model to core.modelIndex.api;
        interface languageServer_lspRouterUses_core_toolHandlers : ModelLink
            connect languageServer.lspRouter.model to core.toolHandlers.model;
        interface languageServer_lspRouterUses_core_workspaceEngine : ModelLink
            connect languageServer.lspRouter.model to core.workspaceEngine.api;
        interface languageServer_planServiceUses_core_diagramSerializer : ModelLink
            connect languageServer.planService.model to core.diagramSerializer.api;
        interface languageServer_planServiceUses_core_editPlanner : ModelLink
            connect languageServer.planService.model to core.editPlanner.api;
        interface languageServer_planServiceUses_core_elementIds : ModelLink
            connect languageServer.planService.model to core.elementIds.api;
        interface languageServer_planServiceUses_core_workspaceEngine : ModelLink
            connect languageServer.planService.model to core.workspaceEngine.api;
        interface languageServer_workspaceHubUses_core_editPlanner : ModelLink
            connect languageServer.workspaceHub.model to core.editPlanner.api;
        interface languageServer_workspaceHubUses_core_elementIds : ModelLink
            connect languageServer.workspaceHub.model to core.elementIds.api;
        interface languageServer_workspaceHubUses_core_toolHandlers : ModelLink
            connect languageServer.workspaceHub.model to core.toolHandlers.model;
        interface languageServer_workspaceHubUses_physicalModeler_runner : CallLink
            connect languageServer.workspaceHub.call to physicalModeler.runner.callApi;
        interface mcp_channelsUses_core_toolHandlers : ModelLink
            connect mcp.channels.model to core.toolHandlers.model;
        interface mcp_channelsUses_extensionHost_dodafGenerator : CallLink
            connect mcp.channels.call to extensionHost.dodafGenerator.callApi;
        interface mcp_channelsUses_extensionHost_host : CallLink
            connect mcp.channels.call to extensionHost.host.callApi;
        interface mcp_serverUses_core_toolHandlers : ModelLink
            connect mcp.server.model to core.toolHandlers.model;
        interface markdownPreview_pluginUses_extensionHost_diagramHost : CallLink
            connect markdownPreview.plugin.call to extensionHost.diagramHost.callApi;
        interface markdownPreview_webviewUses_diagramWebview_layout : CallLink
            connect markdownPreview.webview.call to diagramWebview.layout.callApi;
        interface markdownPreview_webviewUses_diagramWebview_renderer : CallLink
            connect markdownPreview.webview.call to diagramWebview.renderer.callApi;
        interface physicalModeler_allocationsUses_core_elementIds : ModelLink
            connect physicalModeler.allocations.model to core.elementIds.api;
        interface physicalModeler_allocationsUses_core_modelIndex : ModelLink
            connect physicalModeler.allocations.model to core.modelIndex.api;
        interface physicalModeler_allocationsUses_core_parser : ModelLink
            connect physicalModeler.allocations.model to core.parser.api;
        interface physicalModeler_driftCheckerUses_core_elementIds : ModelLink
            connect physicalModeler.driftChecker.model to core.elementIds.api;
        interface physicalModeler_driftCheckerUses_core_modelIndex : ModelLink
            connect physicalModeler.driftChecker.model to core.modelIndex.api;
        interface physicalModeler_driftCheckerUses_core_parser : ModelLink
            connect physicalModeler.driftChecker.model to core.parser.api;
        interface physicalModeler_extractorUses_core_elementIds : ModelLink
            connect physicalModeler.extractor.model to core.elementIds.api;
        interface physicalModeler_extractorUses_core_modelIndex : ModelLink
            connect physicalModeler.extractor.model to core.modelIndex.api;
        interface physicalModeler_extractorUses_core_parser : ModelLink
            connect physicalModeler.extractor.model to core.parser.api;
        interface physicalModeler_runnerUses_core_elementIds : ModelLink
            connect physicalModeler.runner.model to core.elementIds.api;
        interface physicalModeler_runnerUses_core_manifestLoader : ModelLink
            connect physicalModeler.runner.model to core.manifestLoader.api;
        interface requirementsWebview_requirementsHostUses_core_editPlanner : ModelLink
            connect requirementsWebview.requirementsHost.model to core.editPlanner.api;
        interface requirementsWebview_requirementsHostUses_core_modelIndex : ModelLink
            connect requirementsWebview.requirementsHost.model to core.modelIndex.api;
        interface requirementsWebview_requirementsHostUses_extensionHost_diagramHost : CallLink
            connect requirementsWebview.requirementsHost.call to extensionHost.diagramHost.callApi;
        interface requirementsWebview_requirementsHostUses_extensionHost_modelHost : ModelLink
            connect requirementsWebview.requirementsHost.model to extensionHost.modelHost.api;
        interface requirementsWebview_requirementsHostUses_extensionHost_modelTree : ModelLink
            connect requirementsWebview.requirementsHost.model to extensionHost.modelTree.api;
        interface requirementsWebview_requirementsHostUses_extensionHost_uiDriver : CallLink
            connect requirementsWebview.requirementsHost.call to extensionHost.uiDriver.callApi;
        interface ciChecksCli : CliLink
            connect toolchain.ci.pullRequestChecks.cli to cli.invocation;
        interface rustGateCli : CliLink
            connect toolchain.parserGate.rustParserGate.cli to cli.invocation;
        interface comparisonCli : CliLink
            connect toolchain.parserGate.coreComparison.cli to cli.invocation;
    }
}

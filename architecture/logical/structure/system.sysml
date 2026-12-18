/* Levels 0 to 2 of the SysML Editor: the system, its subsystems and their components. */
package SysMLEditorComponents {
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;
    private import SysMLEditorLinks::*;

    doc /* Decomposition of the SysML Editor.
        Level 0: SysMLEditor, the system of interest.
        Level 1: eleven subsystems, the parts of SysMLEditor: core, languageServer, cli, physicalModeler, extensionHost, diagramWebview, requirementsWebview, markdownPreview, mcp, toolchain, typeScriptCore.
        Level 2: the components of each subsystem, each owning source folders or modules (named in its doc under "Code").
        Level 3 (subcomponents where a component has distinct parts) is in structure/<subsystem>.sysml and nested in the level 2 part defs below.
        Performs: a function (action def of SysMLEditorFunctions) is performed by exactly one level 2 or level 3 component.
        Commands and tools: every CLI command, MCP tool and VS Code command is an action def in interfaces/*.sysml and is performed by the leaf component that owns its handler code (see CONVENTIONS.md, section 4, Command or tool to performer). The interface packages group them by surface but have no part of their own; the only command parts are the five Cli command modules, which own the crates/sysml-cli/src/*_cmd.rs files. */

    /* ================= Subsystem 1: Rust core library (crates/sysml-core) ================= */

    #System part def Parser {
        doc /* Lexer, concrete syntax tree and parser for the full SysML v2 and KerML grammar; the formatter works on the same tree.
            Subcomponents (level 3): Lexer, SyntaxTreeParser, SourceFormatter. The code is listed in each of them. */
        part lexer : StructureCore::Lexer;
        part syntaxTreeParser : StructureCore::SyntaxTreeParser;
        part sourceFormatter : StructureCore::SourceFormatter;
        port fromCli : ~ModelPort;
        port fromDiagramSerializer : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromModelIndex : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        port toManifestLoader : ModelPort;
        port toProjectArchive : ModelPort;
        port toWorkspaceEngine : ModelPort;
        bind fromCli = lexer.fromCli;
        bind fromCli = sourceFormatter.fromCli;
        bind fromCli = syntaxTreeParser.fromCli;
        bind fromDiagramSerializer = syntaxTreeParser.fromDiagramSerializer;
        bind fromEditPlanner = lexer.fromEditPlanner;
        bind fromEditPlanner = syntaxTreeParser.fromEditPlanner;
        bind fromLanguageServer = sourceFormatter.fromLanguageServer;
        bind fromModelIndex = lexer.fromModelIndex;
        bind fromModelIndex = syntaxTreeParser.fromModelIndex;
        bind fromPhysicalModeler = sourceFormatter.fromPhysicalModeler;
        bind fromPhysicalModeler = syntaxTreeParser.fromPhysicalModeler;
        bind toManifestLoader = sourceFormatter.toManifestLoader;
        bind toProjectArchive = sourceFormatter.toProjectArchive;
        bind toWorkspaceEngine = sourceFormatter.toWorkspaceEngine;
        interface syntaxTreeParserToLexer : SyntaxTreeParserToLexer
            connect syntaxTreeParser.toLexer to lexer.fromSyntaxTreeParser;
    }
    #System part def ModelIndex {
        doc /* Name resolution, the element graph, queries, validation rules and navigation helpers.
            Subcomponents (level 3): ElementGraph, NameResolver, RuleValidator, ModelNavigator, ModelQueryApi. The code is listed in each of them. */
        part elementGraph : StructureCore::ElementGraph;
        part nameResolver : StructureCore::NameResolver;
        part ruleValidator : StructureCore::RuleValidator;
        part modelNavigator : StructureCore::ModelNavigator;
        part modelQueryApi : StructureCore::ModelQueryApi;
        port fromCli : ~ModelPort;
        port fromDiagramSerializer : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromEditorAssist : ~ModelPort;
        port fromElementIds : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        port fromToolHandlers : ~ModelPort;
        port fromWorkspaceEngine : ~ModelPort;
        port toParser : ModelPort;
        bind fromCli = elementGraph.fromCli;
        bind fromCli = ruleValidator.fromCli;
        bind fromDiagramSerializer = elementGraph.fromDiagramSerializer;
        bind fromEditPlanner = elementGraph.fromEditPlanner;
        bind fromEditPlanner = nameResolver.fromEditPlanner;
        bind fromEditorAssist = modelNavigator.fromEditorAssist;
        bind fromEditorAssist = nameResolver.fromEditorAssist;
        bind fromElementIds = elementGraph.fromElementIds;
        bind fromLanguageServer = modelNavigator.fromLanguageServer;
        bind fromLanguageServer = modelQueryApi.fromLanguageServer;
        bind fromLanguageServer = ruleValidator.fromLanguageServer;
        bind fromModelChecker = elementGraph.fromModelChecker;
        bind fromModelChecker = nameResolver.fromModelChecker;
        bind fromModelChecker = ruleValidator.fromModelChecker;
        bind fromPhysicalModeler = elementGraph.fromPhysicalModeler;
        bind fromToolHandlers = elementGraph.fromToolHandlers;
        bind fromToolHandlers = modelQueryApi.fromToolHandlers;
        bind fromToolHandlers = nameResolver.fromToolHandlers;
        bind fromWorkspaceEngine = elementGraph.fromWorkspaceEngine;
        bind fromWorkspaceEngine = nameResolver.fromWorkspaceEngine;
        bind fromWorkspaceEngine = ruleValidator.fromWorkspaceEngine;
        bind toParser = elementGraph.toParser;
        bind toParser = modelNavigator.toParser;
        bind toParser = ruleValidator.toParser;
        interface modelNavigatorToElementGraph : ModelNavigatorToElementGraph
            connect modelNavigator.toElementGraph to elementGraph.fromModelNavigator;
        interface modelQueryApiToElementGraph : ModelQueryApiToElementGraph
            connect modelQueryApi.toElementGraph to elementGraph.fromModelQueryApi;
        interface nameResolverToElementGraph : NameResolverToElementGraph
            connect nameResolver.toElementGraph to elementGraph.fromNameResolver;
        interface ruleValidatorToElementGraph : RuleValidatorToElementGraph
            connect ruleValidator.toElementGraph to elementGraph.fromRuleValidator;
        interface modelNavigatorToNameResolver : ModelNavigatorToNameResolver
            connect modelNavigator.toNameResolver to nameResolver.fromModelNavigator;
        interface modelQueryApiToRuleValidator : ModelQueryApiToRuleValidator
            connect modelQueryApi.toRuleValidator to ruleValidator.fromModelQueryApi;
        interface ruleValidatorToNameResolver : RuleValidatorToNameResolver
            connect ruleValidator.toNameResolver to nameResolver.fromRuleValidator;
    }
    #System part def ElementIds {
        doc /* Stable element IDs kept in the .sysml/ids.json sidecar and reconciled by qualified name, rename and move.
            Subcomponents (level 3): IdSidecarStore, IdReconciler, LiveIdTable. The code is listed in each of them. */
        part idSidecarStore : StructureCore::IdSidecarStore;
        part idReconciler : StructureCore::IdReconciler;
        part liveIdTable : StructureCore::LiveIdTable;
        port fromCli : ~ModelPort;
        port fromDiagramSerializer : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        port toModelIndex : ModelPort;
        bind fromCli = idReconciler.fromCli;
        bind fromCli = liveIdTable.fromCli;
        bind fromDiagramSerializer = idReconciler.fromDiagramSerializer;
        bind fromDiagramSerializer = liveIdTable.fromDiagramSerializer;
        bind fromEditPlanner = idReconciler.fromEditPlanner;
        bind fromEditPlanner = liveIdTable.fromEditPlanner;
        bind fromLanguageServer = liveIdTable.fromLanguageServer;
        bind fromModelChecker = liveIdTable.fromModelChecker;
        bind fromPhysicalModeler = idReconciler.fromPhysicalModeler;
        bind fromPhysicalModeler = liveIdTable.fromPhysicalModeler;
        bind toModelIndex = idReconciler.toModelIndex;
        bind toModelIndex = liveIdTable.toModelIndex;
        interface idReconcilerToIdSidecarStore : IdReconcilerToIdSidecarStore
            connect idReconciler.toIdSidecarStore to idSidecarStore.fromIdReconciler;
        interface liveIdTableToIdReconciler : LiveIdTableToIdReconciler
            connect liveIdTable.toIdReconciler to idReconciler.fromLiveIdTable;
        interface liveIdTableToIdSidecarStore : LiveIdTableToIdSidecarStore
            connect liveIdTable.toIdSidecarStore to idSidecarStore.fromLiveIdTable;
    }
    #System part def WorkspaceEngine {
        doc /* Loads the project files, keeps the parsed workspace and re-parses incrementally; caches and serializes snapshots.
            Subcomponents (level 3): WorkspaceIndex, IncrementalEngine, ParseCache, LibrarySnapshot. The code is listed in each of them. */
        part workspaceIndex : StructureCore::WorkspaceIndex;
        part incrementalEngine : StructureCore::IncrementalEngine;
        part parseCache : StructureCore::ParseCache;
        part librarySnapshot : StructureCore::LibrarySnapshot;
        port fromCli : ~ModelPort;
        port fromDiagramSerializer : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromEditorAssist : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromParser : ~ModelPort;
        port fromProjectArchive : ~ModelPort;
        port fromToolHandlers : ~ModelPort;
        port toModelIndex : ModelPort;
        bind fromCli = workspaceIndex.fromCli;
        bind fromDiagramSerializer = librarySnapshot.fromDiagramSerializer;
        bind fromEditPlanner = workspaceIndex.fromEditPlanner;
        bind fromEditorAssist = workspaceIndex.fromEditorAssist;
        bind fromLanguageServer = incrementalEngine.fromLanguageServer;
        bind fromLanguageServer = parseCache.fromLanguageServer;
        bind fromLanguageServer = workspaceIndex.fromLanguageServer;
        bind fromModelChecker = workspaceIndex.fromModelChecker;
        bind fromParser = incrementalEngine.fromParser;
        bind fromParser = librarySnapshot.fromParser;
        bind fromParser = parseCache.fromParser;
        bind fromParser = workspaceIndex.fromParser;
        bind fromProjectArchive = incrementalEngine.fromProjectArchive;
        bind fromToolHandlers = workspaceIndex.fromToolHandlers;
        bind toModelIndex = incrementalEngine.toModelIndex;
        bind toModelIndex = librarySnapshot.toModelIndex;
        bind toModelIndex = parseCache.toModelIndex;
        bind toModelIndex = workspaceIndex.toModelIndex;
        interface incrementalEngineToParseCache : IncrementalEngineToParseCache
            connect incrementalEngine.toParseCache to parseCache.fromIncrementalEngine;
        interface incrementalEngineToWorkspaceIndex : IncrementalEngineToWorkspaceIndex
            connect incrementalEngine.toWorkspaceIndex to workspaceIndex.fromIncrementalEngine;
        interface parseCacheToLibrarySnapshot : ParseCacheToLibrarySnapshot
            connect parseCache.toLibrarySnapshot to librarySnapshot.fromParseCache;
        interface librarySnapshotToWorkspaceIndex : LibrarySnapshotToWorkspaceIndex
            connect librarySnapshot.toWorkspaceIndex to workspaceIndex.fromLibrarySnapshot;
    }
    #System part def EditorAssist {
        doc /* Completion, hover, go to definition, references, symbols and semantic tokens for the editor.
            Code: crates/sysml-core/src/assist.rs. */
        perform action assist : ProvideEditorAssist;
        port fromLanguageServer : ~ModelPort;
        port toModelIndex : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def EditPlanner {
        doc /* Plans text edits for rename, delete, create, move, redefine, duplicate, connect, find and replace, package export and behavior edits; applies text edits to sources.
            Subcomponents (level 3): PlanEngine, OperationBatch, MemberEditor, RefactorEditor, PropertyEditor, ConnectionEditor, BehaviorEditor, RequirementEditor, VariabilityEditor, DiagramSyncEditor, DeleteImpactAnalyzer, FindReplaceEngine, PackageExporter. The code is listed in each of them. */
        perform action editModel : EditModel;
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
        port fromCli : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromManifestLoader : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromToolHandlers : ~ModelPort;
        port toDiagramSerializer : ModelPort;
        port toElementIds : ModelPort;
        port toModelIndex : ModelPort;
        port toParser : ModelPort;
        port toWorkspaceEngine : ModelPort;
        bind fromCli = operationBatch.fromCli;
        bind fromCli = planEngine.fromCli;
        bind fromLanguageServer = operationBatch.fromLanguageServer;
        bind fromLanguageServer = planEngine.fromLanguageServer;
        bind fromManifestLoader = planEngine.fromManifestLoader;
        bind fromModelChecker = planEngine.fromModelChecker;
        bind fromToolHandlers = behaviorEditor.fromToolHandlers;
        bind fromToolHandlers = planEngine.fromToolHandlers;
        bind fromToolHandlers = refactorEditor.fromToolHandlers;
        bind toDiagramSerializer = diagramSyncEditor.toDiagramSerializer;
        bind toElementIds = operationBatch.toElementIds;
        bind toElementIds = planEngine.toElementIds;
        bind toModelIndex = behaviorEditor.toModelIndex;
        bind toModelIndex = connectionEditor.toModelIndex;
        bind toModelIndex = deleteImpactAnalyzer.toModelIndex;
        bind toModelIndex = diagramSyncEditor.toModelIndex;
        bind toModelIndex = findReplaceEngine.toModelIndex;
        bind toModelIndex = memberEditor.toModelIndex;
        bind toModelIndex = packageExporter.toModelIndex;
        bind toModelIndex = planEngine.toModelIndex;
        bind toModelIndex = propertyEditor.toModelIndex;
        bind toModelIndex = refactorEditor.toModelIndex;
        bind toModelIndex = requirementEditor.toModelIndex;
        bind toModelIndex = variabilityEditor.toModelIndex;
        bind toParser = behaviorEditor.toParser;
        bind toParser = memberEditor.toParser;
        bind toParser = planEngine.toParser;
        bind toParser = propertyEditor.toParser;
        bind toParser = refactorEditor.toParser;
        bind toWorkspaceEngine = behaviorEditor.toWorkspaceEngine;
        bind toWorkspaceEngine = connectionEditor.toWorkspaceEngine;
        bind toWorkspaceEngine = deleteImpactAnalyzer.toWorkspaceEngine;
        bind toWorkspaceEngine = findReplaceEngine.toWorkspaceEngine;
        bind toWorkspaceEngine = memberEditor.toWorkspaceEngine;
        bind toWorkspaceEngine = packageExporter.toWorkspaceEngine;
        bind toWorkspaceEngine = planEngine.toWorkspaceEngine;
        bind toWorkspaceEngine = propertyEditor.toWorkspaceEngine;
        bind toWorkspaceEngine = refactorEditor.toWorkspaceEngine;
        bind toWorkspaceEngine = requirementEditor.toWorkspaceEngine;
        bind toWorkspaceEngine = variabilityEditor.toWorkspaceEngine;
        interface behaviorEditorToConnectionEditor : BehaviorEditorToConnectionEditor
            connect behaviorEditor.toConnectionEditor to connectionEditor.fromBehaviorEditor;
        interface behaviorEditorToMemberEditor : BehaviorEditorToMemberEditor
            connect behaviorEditor.toMemberEditor to memberEditor.fromBehaviorEditor;
        interface behaviorEditorToPlanEngine : BehaviorEditorToPlanEngine
            connect behaviorEditor.toPlanEngine to planEngine.fromBehaviorEditor;
        interface behaviorEditorToRefactorEditor : BehaviorEditorToRefactorEditor
            connect behaviorEditor.toRefactorEditor to refactorEditor.fromBehaviorEditor;
        interface memberEditorToConnectionEditor : MemberEditorToConnectionEditor
            connect memberEditor.toConnectionEditor to connectionEditor.fromMemberEditor;
        interface connectionEditorToPlanEngine : ConnectionEditorToPlanEngine
            connect connectionEditor.toPlanEngine to planEngine.fromConnectionEditor;
        interface connectionEditorToPropertyEditor : ConnectionEditorToPropertyEditor
            connect connectionEditor.toPropertyEditor to propertyEditor.fromConnectionEditor;
        interface connectionEditorToRefactorEditor : ConnectionEditorToRefactorEditor
            connect connectionEditor.toRefactorEditor to refactorEditor.fromConnectionEditor;
        interface requirementEditorToConnectionEditor : RequirementEditorToConnectionEditor
            connect requirementEditor.toConnectionEditor to connectionEditor.fromRequirementEditor;
        interface variabilityEditorToConnectionEditor : VariabilityEditorToConnectionEditor
            connect variabilityEditor.toConnectionEditor to connectionEditor.fromVariabilityEditor;
        interface deleteImpactAnalyzerToPlanEngine : DeleteImpactAnalyzerToPlanEngine
            connect deleteImpactAnalyzer.toPlanEngine to planEngine.fromDeleteImpactAnalyzer;
        interface deleteImpactAnalyzerToPropertyEditor : DeleteImpactAnalyzerToPropertyEditor
            connect deleteImpactAnalyzer.toPropertyEditor to propertyEditor.fromDeleteImpactAnalyzer;
        interface deleteImpactAnalyzerToRefactorEditor : DeleteImpactAnalyzerToRefactorEditor
            connect deleteImpactAnalyzer.toRefactorEditor to refactorEditor.fromDeleteImpactAnalyzer;
        interface findReplaceEngineToDiagramSyncEditor : FindReplaceEngineToDiagramSyncEditor
            connect findReplaceEngine.toDiagramSyncEditor to diagramSyncEditor.fromFindReplaceEngine;
        interface memberEditorToDiagramSyncEditor : MemberEditorToDiagramSyncEditor
            connect memberEditor.toDiagramSyncEditor to diagramSyncEditor.fromMemberEditor;
        interface packageExporterToDiagramSyncEditor : PackageExporterToDiagramSyncEditor
            connect packageExporter.toDiagramSyncEditor to diagramSyncEditor.fromPackageExporter;
        interface diagramSyncEditorToPlanEngine : DiagramSyncEditorToPlanEngine
            connect diagramSyncEditor.toPlanEngine to planEngine.fromDiagramSyncEditor;
        interface diagramSyncEditorToRefactorEditor : DiagramSyncEditorToRefactorEditor
            connect diagramSyncEditor.toRefactorEditor to refactorEditor.fromDiagramSyncEditor;
        interface findReplaceEngineToPlanEngine : FindReplaceEngineToPlanEngine
            connect findReplaceEngine.toPlanEngine to planEngine.fromFindReplaceEngine;
        interface findReplaceEngineToPropertyEditor : FindReplaceEngineToPropertyEditor
            connect findReplaceEngine.toPropertyEditor to propertyEditor.fromFindReplaceEngine;
        interface findReplaceEngineToRefactorEditor : FindReplaceEngineToRefactorEditor
            connect findReplaceEngine.toRefactorEditor to refactorEditor.fromFindReplaceEngine;
        interface packageExporterToMemberEditor : PackageExporterToMemberEditor
            connect packageExporter.toMemberEditor to memberEditor.fromPackageExporter;
        interface memberEditorToPlanEngine : MemberEditorToPlanEngine
            connect memberEditor.toPlanEngine to planEngine.fromMemberEditor;
        interface memberEditorToPropertyEditor : MemberEditorToPropertyEditor
            connect memberEditor.toPropertyEditor to propertyEditor.fromMemberEditor;
        interface memberEditorToRefactorEditor : MemberEditorToRefactorEditor
            connect memberEditor.toRefactorEditor to refactorEditor.fromMemberEditor;
        interface requirementEditorToMemberEditor : RequirementEditorToMemberEditor
            connect requirementEditor.toMemberEditor to memberEditor.fromRequirementEditor;
        interface variabilityEditorToMemberEditor : VariabilityEditorToMemberEditor
            connect variabilityEditor.toMemberEditor to memberEditor.fromVariabilityEditor;
        interface operationBatchToPlanEngine : OperationBatchToPlanEngine
            connect operationBatch.toPlanEngine to planEngine.fromOperationBatch;
        interface packageExporterToPlanEngine : PackageExporterToPlanEngine
            connect packageExporter.toPlanEngine to planEngine.fromPackageExporter;
        interface packageExporterToPropertyEditor : PackageExporterToPropertyEditor
            connect packageExporter.toPropertyEditor to propertyEditor.fromPackageExporter;
        interface packageExporterToRefactorEditor : PackageExporterToRefactorEditor
            connect packageExporter.toRefactorEditor to refactorEditor.fromPackageExporter;
        interface propertyEditorToPlanEngine : PropertyEditorToPlanEngine
            connect propertyEditor.toPlanEngine to planEngine.fromPropertyEditor;
        interface refactorEditorToPlanEngine : RefactorEditorToPlanEngine
            connect refactorEditor.toPlanEngine to planEngine.fromRefactorEditor;
        interface requirementEditorToPlanEngine : RequirementEditorToPlanEngine
            connect requirementEditor.toPlanEngine to planEngine.fromRequirementEditor;
        interface variabilityEditorToPlanEngine : VariabilityEditorToPlanEngine
            connect variabilityEditor.toPlanEngine to planEngine.fromVariabilityEditor;
        interface propertyEditorToRefactorEditor : PropertyEditorToRefactorEditor
            connect propertyEditor.toRefactorEditor to refactorEditor.fromPropertyEditor;
        interface requirementEditorToPropertyEditor : RequirementEditorToPropertyEditor
            connect requirementEditor.toPropertyEditor to propertyEditor.fromRequirementEditor;
        interface requirementEditorToRefactorEditor : RequirementEditorToRefactorEditor
            connect requirementEditor.toRefactorEditor to refactorEditor.fromRequirementEditor;
        interface variabilityEditorToRefactorEditor : VariabilityEditorToRefactorEditor
            connect variabilityEditor.toRefactorEditor to refactorEditor.fromVariabilityEditor;
    }
    #System part def DiagramSerializer {
        doc /* Reads and writes .sysmld diagram files (v2), migrates older files and keeps their element references valid.
            Subcomponents (level 3): DiagramFileCodec, DiagramMigrator. The code is listed in each of them. */
        part diagramFileCodec : StructureCore::DiagramFileCodec;
        part diagramMigrator : StructureCore::DiagramMigrator;
        port fromCli : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port toElementIds : ModelPort;
        port toModelIndex : ModelPort;
        port toParser : ModelPort;
        port toWorkspaceEngine : ModelPort;
        bind fromCli = diagramFileCodec.fromCli;
        bind fromEditPlanner = diagramFileCodec.fromEditPlanner;
        bind fromLanguageServer = diagramFileCodec.fromLanguageServer;
        bind toElementIds = diagramMigrator.toElementIds;
        bind toModelIndex = diagramMigrator.toModelIndex;
        bind toParser = diagramMigrator.toParser;
        bind toWorkspaceEngine = diagramMigrator.toWorkspaceEngine;
        interface diagramFileCodecToDiagramMigrator : DiagramFileCodecToDiagramMigrator
            connect diagramFileCodec.toDiagramMigrator to diagramMigrator.fromDiagramFileCodec;
    }
    #System part def ToolHandlers {
        doc /* The agent tools: one handler per tool, shared by MCP, the CLI and the editor.
            Subcomponents (level 3): ToolDispatcher, ToolInputValidator, ReadToolHandlers, EditToolHandlers, DiagramToolHandlers, RequirementsToolHandlers, DodafToolHandlers. The code is listed in each of them. */
        part toolDispatcher : StructureCore::ToolDispatcher;
        part toolInputValidator : StructureCore::ToolInputValidator;
        part readToolHandlers : StructureCore::ReadToolHandlers;
        part editToolHandlers : StructureCore::EditToolHandlers;
        part diagramToolHandlers : StructureCore::DiagramToolHandlers;
        part requirementsToolHandlers : StructureCore::RequirementsToolHandlers;
        part dodafToolHandlers : StructureCore::DodafToolHandlers;
        port fromCli : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port toEditPlanner : ModelPort;
        port toModelIndex : ModelPort;
        port toWorkspaceEngine : ModelPort;
        bind fromCli = toolDispatcher.fromCli;
        bind fromLanguageServer = toolDispatcher.fromLanguageServer;
        bind fromModelChecker = toolDispatcher.fromModelChecker;
        bind toEditPlanner = diagramToolHandlers.toEditPlanner;
        bind toEditPlanner = dodafToolHandlers.toEditPlanner;
        bind toEditPlanner = editToolHandlers.toEditPlanner;
        bind toEditPlanner = readToolHandlers.toEditPlanner;
        bind toEditPlanner = requirementsToolHandlers.toEditPlanner;
        bind toEditPlanner = toolDispatcher.toEditPlanner;
        bind toModelIndex = diagramToolHandlers.toModelIndex;
        bind toModelIndex = dodafToolHandlers.toModelIndex;
        bind toModelIndex = editToolHandlers.toModelIndex;
        bind toModelIndex = readToolHandlers.toModelIndex;
        bind toModelIndex = requirementsToolHandlers.toModelIndex;
        bind toModelIndex = toolDispatcher.toModelIndex;
        bind toWorkspaceEngine = diagramToolHandlers.toWorkspaceEngine;
        bind toWorkspaceEngine = dodafToolHandlers.toWorkspaceEngine;
        bind toWorkspaceEngine = editToolHandlers.toWorkspaceEngine;
        bind toWorkspaceEngine = readToolHandlers.toWorkspaceEngine;
        bind toWorkspaceEngine = requirementsToolHandlers.toWorkspaceEngine;
        bind toWorkspaceEngine = toolDispatcher.toWorkspaceEngine;
        interface dodafToolHandlersToDiagramToolHandlers : DodafToolHandlersToDiagramToolHandlers
            connect dodafToolHandlers.toDiagramToolHandlers to diagramToolHandlers.fromDodafToolHandlers;
        interface diagramToolHandlersToToolDispatcher : DiagramToolHandlersToToolDispatcher
            connect diagramToolHandlers.toToolDispatcher to toolDispatcher.fromDiagramToolHandlers;
        interface toolDispatcherToDodafToolHandlers : ToolDispatcherToDodafToolHandlers
            connect toolDispatcher.toDodafToolHandlers to dodafToolHandlers.fromToolDispatcher;
        interface requirementsToolHandlersToEditToolHandlers : RequirementsToolHandlersToEditToolHandlers
            connect requirementsToolHandlers.toEditToolHandlers to editToolHandlers.fromRequirementsToolHandlers;
        interface editToolHandlersToToolDispatcher : EditToolHandlersToToolDispatcher
            connect editToolHandlers.toToolDispatcher to toolDispatcher.fromEditToolHandlers;
        interface readToolHandlersToToolDispatcher : ReadToolHandlersToToolDispatcher
            connect readToolHandlers.toToolDispatcher to toolDispatcher.fromReadToolHandlers;
        interface requirementsToolHandlersToToolDispatcher : RequirementsToolHandlersToToolDispatcher
            connect requirementsToolHandlers.toToolDispatcher to toolDispatcher.fromRequirementsToolHandlers;
    }
    #System part def ManifestLoader {
        doc /* Project manifest (sysml.toml), lock file (sysml.lock), dependency resolution and project scope.
            Subcomponents (level 3): ManifestParser, LockFileManager, DependencyResolver, ProjectScope. The code is listed in each of them. */
        part manifestParser : StructureCore::ManifestParser;
        part lockFileManager : StructureCore::LockFileManager;
        part dependencyResolver : StructureCore::DependencyResolver;
        part projectScope : StructureCore::ProjectScope;
        port fromCli : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromParser : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        port fromProjectArchive : ~ModelPort;
        port toEditPlanner : ModelPort;
        bind fromCli = dependencyResolver.fromCli;
        bind fromCli = lockFileManager.fromCli;
        bind fromCli = manifestParser.fromCli;
        bind fromCli = projectScope.fromCli;
        bind fromLanguageServer = dependencyResolver.fromLanguageServer;
        bind fromLanguageServer = lockFileManager.fromLanguageServer;
        bind fromLanguageServer = manifestParser.fromLanguageServer;
        bind fromLanguageServer = projectScope.fromLanguageServer;
        bind fromParser = dependencyResolver.fromParser;
        bind fromParser = lockFileManager.fromParser;
        bind fromParser = manifestParser.fromParser;
        bind fromParser = projectScope.fromParser;
        bind fromPhysicalModeler = manifestParser.fromPhysicalModeler;
        bind fromProjectArchive = lockFileManager.fromProjectArchive;
        bind fromProjectArchive = manifestParser.fromProjectArchive;
        bind fromProjectArchive = projectScope.fromProjectArchive;
        bind toEditPlanner = dependencyResolver.toEditPlanner;
        interface lockFileManagerToDependencyResolver : LockFileManagerToDependencyResolver
            connect lockFileManager.toDependencyResolver to dependencyResolver.fromLockFileManager;
        interface dependencyResolverToManifestParser : DependencyResolverToManifestParser
            connect dependencyResolver.toManifestParser to manifestParser.fromDependencyResolver;
        interface dependencyResolverToProjectScope : DependencyResolverToProjectScope
            connect dependencyResolver.toProjectScope to projectScope.fromDependencyResolver;
        interface lockFileManagerToManifestParser : LockFileManagerToManifestParser
            connect lockFileManager.toManifestParser to manifestParser.fromLockFileManager;
        interface lockFileManagerToProjectScope : LockFileManagerToProjectScope
            connect lockFileManager.toProjectScope to projectScope.fromLockFileManager;
        interface projectScopeToManifestParser : ProjectScopeToManifestParser
            connect projectScope.toManifestParser to manifestParser.fromProjectScope;
    }
    #System part def ProjectArchive {
        doc /* Exports a project as a KerML project archive (.kpar) and imports one into a new folder.
            Code: crates/sysml-core/src/kpar.rs. */
        perform action exportArchive : ExportArchive;
        perform action importArchive : ImportArchive;
        port fromCli : ~ModelPort;
        port fromParser : ~ModelPort;
        port toManifestLoader : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def ModelChecker {
        doc /* The headless check: parse, index and validate a project and report diagnostics, with optional DoDAF plan gaps.
            Code: crates/sysml-core/src/check.rs. */
        perform action check : CheckModel;
        port fromCli : ~ModelPort;
        port toEditPlanner : ModelPort;
        port toElementIds : ModelPort;
        port toModelIndex : ModelPort;
        port toToolHandlers : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    part def SysmlCore {
        doc /* Subsystem 1, the Rust core library crates/sysml-core (the legacy TypeScript core is subsystem 11, TypeScriptCore): no LSP or VS Code types, so it runs in tests, the CLI and the server. */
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
        port fromCli : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        bind fromCli = diagramSerializer.fromCli;
        bind fromCli = editPlanner.fromCli;
        bind fromCli = elementIds.fromCli;
        bind fromCli = manifestLoader.fromCli;
        bind fromCli = modelChecker.fromCli;
        bind fromCli = modelIndex.fromCli;
        bind fromCli = parser.fromCli;
        bind fromCli = projectArchive.fromCli;
        bind fromCli = toolHandlers.fromCli;
        bind fromCli = workspaceEngine.fromCli;
        bind fromLanguageServer = diagramSerializer.fromLanguageServer;
        bind fromLanguageServer = editPlanner.fromLanguageServer;
        bind fromLanguageServer = editorAssist.fromLanguageServer;
        bind fromLanguageServer = elementIds.fromLanguageServer;
        bind fromLanguageServer = manifestLoader.fromLanguageServer;
        bind fromLanguageServer = modelIndex.fromLanguageServer;
        bind fromLanguageServer = parser.fromLanguageServer;
        bind fromLanguageServer = toolHandlers.fromLanguageServer;
        bind fromLanguageServer = workspaceEngine.fromLanguageServer;
        bind fromPhysicalModeler = elementIds.fromPhysicalModeler;
        bind fromPhysicalModeler = manifestLoader.fromPhysicalModeler;
        bind fromPhysicalModeler = modelIndex.fromPhysicalModeler;
        bind fromPhysicalModeler = parser.fromPhysicalModeler;
        interface editPlannerToDiagramSerializer : EditPlannerToDiagramSerializer
            connect editPlanner.toDiagramSerializer to diagramSerializer.fromEditPlanner;
        interface diagramSerializerToElementIds : DiagramSerializerToElementIds
            connect diagramSerializer.toElementIds to elementIds.fromDiagramSerializer;
        interface diagramSerializerToModelIndex : DiagramSerializerToModelIndex
            connect diagramSerializer.toModelIndex to modelIndex.fromDiagramSerializer;
        interface diagramSerializerToParser : DiagramSerializerToParser
            connect diagramSerializer.toParser to parser.fromDiagramSerializer;
        interface diagramSerializerToWorkspaceEngine : DiagramSerializerToWorkspaceEngine
            connect diagramSerializer.toWorkspaceEngine to workspaceEngine.fromDiagramSerializer;
        interface editPlannerToElementIds : EditPlannerToElementIds
            connect editPlanner.toElementIds to elementIds.fromEditPlanner;
        interface manifestLoaderToEditPlanner : ManifestLoaderToEditPlanner
            connect manifestLoader.toEditPlanner to editPlanner.fromManifestLoader;
        interface modelCheckerToEditPlanner : ModelCheckerToEditPlanner
            connect modelChecker.toEditPlanner to editPlanner.fromModelChecker;
        interface editPlannerToModelIndex : EditPlannerToModelIndex
            connect editPlanner.toModelIndex to modelIndex.fromEditPlanner;
        interface editPlannerToParser : EditPlannerToParser
            connect editPlanner.toParser to parser.fromEditPlanner;
        interface toolHandlersToEditPlanner : ToolHandlersToEditPlanner
            connect toolHandlers.toEditPlanner to editPlanner.fromToolHandlers;
        interface editPlannerToWorkspaceEngine : EditPlannerToWorkspaceEngine
            connect editPlanner.toWorkspaceEngine to workspaceEngine.fromEditPlanner;
        interface editorAssistToModelIndex : EditorAssistToModelIndex
            connect editorAssist.toModelIndex to modelIndex.fromEditorAssist;
        interface editorAssistToWorkspaceEngine : EditorAssistToWorkspaceEngine
            connect editorAssist.toWorkspaceEngine to workspaceEngine.fromEditorAssist;
        interface modelCheckerToElementIds : ModelCheckerToElementIds
            connect modelChecker.toElementIds to elementIds.fromModelChecker;
        interface elementIdsToModelIndex : ElementIdsToModelIndex
            connect elementIds.toModelIndex to modelIndex.fromElementIds;
        interface parserToManifestLoader : ParserToManifestLoader
            connect parser.toManifestLoader to manifestLoader.fromParser;
        interface projectArchiveToManifestLoader : ProjectArchiveToManifestLoader
            connect projectArchive.toManifestLoader to manifestLoader.fromProjectArchive;
        interface modelCheckerToModelIndex : ModelCheckerToModelIndex
            connect modelChecker.toModelIndex to modelIndex.fromModelChecker;
        interface modelCheckerToToolHandlers : ModelCheckerToToolHandlers
            connect modelChecker.toToolHandlers to toolHandlers.fromModelChecker;
        interface modelCheckerToWorkspaceEngine : ModelCheckerToWorkspaceEngine
            connect modelChecker.toWorkspaceEngine to workspaceEngine.fromModelChecker;
        interface modelIndexToParser : ModelIndexToParser
            connect modelIndex.toParser to parser.fromModelIndex;
        interface toolHandlersToModelIndex : ToolHandlersToModelIndex
            connect toolHandlers.toModelIndex to modelIndex.fromToolHandlers;
        interface workspaceEngineToModelIndex : WorkspaceEngineToModelIndex
            connect workspaceEngine.toModelIndex to modelIndex.fromWorkspaceEngine;
        interface parserToProjectArchive : ParserToProjectArchive
            connect parser.toProjectArchive to projectArchive.fromParser;
        interface parserToWorkspaceEngine : ParserToWorkspaceEngine
            connect parser.toWorkspaceEngine to workspaceEngine.fromParser;
        interface projectArchiveToWorkspaceEngine : ProjectArchiveToWorkspaceEngine
            connect projectArchive.toWorkspaceEngine to workspaceEngine.fromProjectArchive;
        interface toolHandlersToWorkspaceEngine : ToolHandlersToWorkspaceEngine
            connect toolHandlers.toWorkspaceEngine to workspaceEngine.fromToolHandlers;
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
        port lsp : ~LspPort;
        port files : FilePort;
        port toCore : ModelPort;
        port toPlanService : CallPort;
        port toWorkspaceHub : CallPort;
    }
    #System part def WorkspaceHub {
        doc /* Holds the one workspace model that all connections of a server process share: socket clients such as sysml mcp call sysml/tool and sysml/applyOps on the editor's model, and plans are applied by the attached editor through reverse requests or written to disk when none is attached.
            Code: crates/sysml-ls/src/hub.rs. */
        perform action share : ShareWorkspaceModel;
        perform action serveSockets : ServeSocketClients;
        port socket : ~LspPort;
        port physical : PhysicalPort;
        port fromLspRouter : ~CallPort;
        port toCore : ModelPort;
        port toServerTransport : CallPort;
    }
    #System part def PlanService {
        doc /* Computes edit plans and read-only previews for model/plan, model/preview and model/diagram requests: the server plans, the client applies. Documents that changed since the client planned are refused as stale.
            Code: crates/sysml-ls/src/plan.rs. */
        perform action servePlans : ServePlans;
        perform action preview : PreviewEdit;
        perform action readDiagram : ReadDiagramFile;
        port fromLspRouter : ~CallPort;
        port toCore : ModelPort;
    }
    #System part def ServerTransport {
        doc /* Listens on stdio, a local socket or a Windows pipe and publishes the live server endpoint that the CLI discovers.
            Subcomponents (level 3): SocketListener, WindowsPipeTransport. The code is listed in each of them. */
        part socketListener : StructureLanguageServer::SocketListener;
        part windowsPipeTransport : StructureLanguageServer::WindowsPipeTransport;
        port fromWorkspaceHub : ~CallPort;
        bind fromWorkspaceHub = socketListener.fromWorkspaceHub;
    }
    #System part def LanguageServer {
        doc /* Subsystem 2, the language server crates/sysml-ls: holds the workspace model, answers the extension over LSP and publishes the live server for the CLI. */
        port lsp : ~LspPort;
        port files : FilePort;
        port socket : ~LspPort;
        part lspRouter : LspRouter;
        part workspaceHub : WorkspaceHub;
        part planService : PlanService;
        part serverTransport : ServerTransport;
        port physical : PhysicalPort;
        port toCore : ModelPort;
        bind files = lspRouter.files;
        bind lsp = lspRouter.lsp;
        bind physical = workspaceHub.physical;
        bind socket = workspaceHub.socket;
        bind toCore = lspRouter.toCore;
        bind toCore = planService.toCore;
        bind toCore = workspaceHub.toCore;
        interface lspRouterToPlanService : LspRouterToPlanService
            connect lspRouter.toPlanService to planService.fromLspRouter;
        interface lspRouterToWorkspaceHub : LspRouterToWorkspaceHub
            connect lspRouter.toWorkspaceHub to workspaceHub.fromLspRouter;
        interface workspaceHubToServerTransport : WorkspaceHubToServerTransport
            connect workspaceHub.toServerTransport to serverTransport.fromWorkspaceHub;
    }

    /* ================= Subsystem 3: command line (crates/sysml-cli) ================= */

    #System part def CliFrontEnd {
        doc /* Parses the arguments and flags, prints help and sets the exit code; dispatches to a command module.
            Subcomponents (level 3): ArgumentParser, HelpRenderer, CommandDispatcher, VerbComposer. The code is listed in each of them. */
        part argumentParser : StructureCli::ArgumentParser;
        part helpRenderer : StructureCli::HelpRenderer;
        part commandDispatcher : StructureCli::CommandDispatcher;
        part verbComposer : StructureCli::VerbComposer;
        port fromEditCommands : ~CallPort;
        port fromPhysicalCommands : ~CallPort;
        port invocation : ~CliPort;
        port server : LspPort;
        port toBackend : CallPort;
        port toCore : ModelPort;
        port toEnvelope : CallPort;
        port toInspectCommands : CallPort;
        port toProjectCommands : CallPort;
        port toServerCommands : CallPort;
        bind fromEditCommands = argumentParser.fromEditCommands;
        bind fromEditCommands = commandDispatcher.fromEditCommands;
        bind fromEditCommands = verbComposer.fromEditCommands;
        bind fromPhysicalCommands = argumentParser.fromPhysicalCommands;
        bind fromPhysicalCommands = commandDispatcher.fromPhysicalCommands;
        bind invocation = argumentParser.invocation;
        bind server = verbComposer.server;
        bind toBackend = argumentParser.toBackend;
        bind toBackend = verbComposer.toBackend;
        bind toCore = commandDispatcher.toCore;
        bind toCore = helpRenderer.toCore;
        bind toCore = verbComposer.toCore;
        bind toEnvelope = argumentParser.toEnvelope;
        bind toEnvelope = commandDispatcher.toEnvelope;
        bind toEnvelope = verbComposer.toEnvelope;
        bind toInspectCommands = argumentParser.toInspectCommands;
        bind toProjectCommands = argumentParser.toProjectCommands;
        bind toServerCommands = argumentParser.toServerCommands;
        bind toServerCommands = verbComposer.toServerCommands;
        interface argumentParserToCommandDispatcher : ArgumentParserToCommandDispatcher
            connect argumentParser.toCommandDispatcher to commandDispatcher.fromArgumentParser;
        interface argumentParserToVerbComposer : ArgumentParserToVerbComposer
            connect argumentParser.toVerbComposer to verbComposer.fromArgumentParser;
        interface verbComposerToCommandDispatcher : VerbComposerToCommandDispatcher
            connect verbComposer.toCommandDispatcher to commandDispatcher.fromVerbComposer;
    }
    #System part def CliEnvelope {
        doc /* Writes the result of a command as text or as the JSON envelope.
            Code: crates/sysml-cli/src/envelope.rs. */
        perform action write : WriteEnvelope;
        port fromEditCommands : ~CallPort;
        port fromFrontEnd : ~CallPort;
        port fromInspectCommands : ~CallPort;
        port fromPhysicalCommands : ~CallPort;
        port fromProjectCommands : ~CallPort;
        port fromServerCommands : ~CallPort;
    }
    #System part def CliBackend {
        doc /* Chooses between a live language server and a headless run on the files on disk; finds live servers.
            Subcomponents (level 3): HeadlessModel, ServerDiscovery. The code is listed in each of them. */
        part headlessModel : StructureCli::HeadlessModel;
        part serverDiscovery : StructureCli::ServerDiscovery;
        port files : FilePort;
        port fromEditCommands : ~CallPort;
        port fromFrontEnd : ~CallPort;
        port fromInspectCommands : ~CallPort;
        port fromServerCommands : ~CallPort;
        port toCore : ModelPort;
        bind files = headlessModel.files;
        bind fromEditCommands = headlessModel.fromEditCommands;
        bind fromFrontEnd = headlessModel.fromFrontEnd;
        bind fromFrontEnd = serverDiscovery.fromFrontEnd;
        bind fromInspectCommands = headlessModel.fromInspectCommands;
        bind fromServerCommands = serverDiscovery.fromServerCommands;
        bind toCore = headlessModel.toCore;
    }
    #System part def Cli {
        doc /* Subsystem 3, the sysml command line crates/sysml-cli: check, query, edit, project, physical, server and agent verbs, headless or against a live editor. The command modules that own a *_cmd.rs file are the level 2 components InspectCommands to ServerCommands, defined in interfaces/cli.sysml; commands whose code is in commands.rs or verbs.rs are performed by CommandDispatcher and VerbComposer in the CliFrontEnd. */
        port invocation : ~CliPort;
        port physical : PhysicalPort;
        port files : FilePort;
        port server : LspPort;
        port mcpStdio : ~McpStdioPort;
        part frontEnd : CliFrontEnd;
        part envelope : CliEnvelope;
        part backend : CliBackend;
        part inspectCommands : SysMLEditorCli::InspectCommands;
        part editCommands : SysMLEditorCli::EditCommands;
        part projectCommands : SysMLEditorCli::ProjectCommands;
        part physicalCommands : SysMLEditorCli::PhysicalCommands;
        part serverCommands : SysMLEditorCli::ServerCommands;
        port toCore : ModelPort;
        bind files = backend.files;
        bind invocation = frontEnd.invocation;
        bind mcpStdio = serverCommands.mcpStdio;
        bind physical = physicalCommands.physical;
        bind server = frontEnd.server;
        bind server = serverCommands.server;
        bind toCore = backend.toCore;
        bind toCore = editCommands.toCore;
        bind toCore = frontEnd.toCore;
        bind toCore = inspectCommands.toCore;
        bind toCore = physicalCommands.toCore;
        bind toCore = projectCommands.toCore;
        bind toCore = serverCommands.toCore;
        interface editCommandsToBackend : EditCommandsToBackend
            connect editCommands.toBackend to backend.fromEditCommands;
        interface frontEndToBackend : FrontEndToBackend
            connect frontEnd.toBackend to backend.fromFrontEnd;
        interface inspectCommandsToBackend : InspectCommandsToBackend
            connect inspectCommands.toBackend to backend.fromInspectCommands;
        interface serverCommandsToBackend : ServerCommandsToBackend
            connect serverCommands.toBackend to backend.fromServerCommands;
        interface editCommandsToEnvelope : EditCommandsToEnvelope
            connect editCommands.toEnvelope to envelope.fromEditCommands;
        interface editCommandsToFrontEnd : EditCommandsToFrontEnd
            connect editCommands.toFrontEnd to frontEnd.fromEditCommands;
        interface editCommandsToInspectCommands : EditCommandsToInspectCommands
            connect editCommands.toInspectCommands to inspectCommands.fromEditCommands;
        interface editCommandsToServerCommands : EditCommandsToServerCommands
            connect editCommands.toServerCommands to serverCommands.fromEditCommands;
        interface frontEndToEnvelope : FrontEndToEnvelope
            connect frontEnd.toEnvelope to envelope.fromFrontEnd;
        interface inspectCommandsToEnvelope : InspectCommandsToEnvelope
            connect inspectCommands.toEnvelope to envelope.fromInspectCommands;
        interface physicalCommandsToEnvelope : PhysicalCommandsToEnvelope
            connect physicalCommands.toEnvelope to envelope.fromPhysicalCommands;
        interface projectCommandsToEnvelope : ProjectCommandsToEnvelope
            connect projectCommands.toEnvelope to envelope.fromProjectCommands;
        interface serverCommandsToEnvelope : ServerCommandsToEnvelope
            connect serverCommands.toEnvelope to envelope.fromServerCommands;
        interface frontEndToInspectCommands : FrontEndToInspectCommands
            connect frontEnd.toInspectCommands to inspectCommands.fromFrontEnd;
        interface physicalCommandsToFrontEnd : PhysicalCommandsToFrontEnd
            connect physicalCommands.toFrontEnd to frontEnd.fromPhysicalCommands;
        interface frontEndToProjectCommands : FrontEndToProjectCommands
            connect frontEnd.toProjectCommands to projectCommands.fromFrontEnd;
        interface frontEndToServerCommands : FrontEndToServerCommands
            connect frontEnd.toServerCommands to serverCommands.fromFrontEnd;
        interface physicalCommandsToInspectCommands : PhysicalCommandsToInspectCommands
            connect physicalCommands.toInspectCommands to inspectCommands.fromPhysicalCommands;
        interface projectCommandsToInspectCommands : ProjectCommandsToInspectCommands
            connect projectCommands.toInspectCommands to inspectCommands.fromProjectCommands;
    }

    /* ================= Subsystem 4: sysml-physical (crates/sysml-physical) ================= */

    #System part def PhysicalExtractor {
        doc /* Generates the physical SysML model from Rust and TypeScript source, with @CodeRef anchors, reusing element IDs across moves.
            Subcomponents (level 3): ExtractorFramework, RustExtractor, TypeScriptExtractor, PythonExtractor, PhysicalModelBuilder, PhysicalIdAssigner. The code is listed in each of them. */
        port files : FilePort;
        part extractorFramework : StructurePhysical::ExtractorFramework;
        part rustExtractor : StructurePhysical::RustExtractor;
        part typeScriptExtractor : StructurePhysical::TypeScriptExtractor;
        part pythonExtractor : StructurePhysical::PythonExtractor;
        part physicalModelBuilder : StructurePhysical::PhysicalModelBuilder;
        part physicalIdAssigner : StructurePhysical::PhysicalIdAssigner;
        port fromRunner : ~CallPort;
        port toCore : ModelPort;
        bind files = extractorFramework.files;
        bind fromRunner = extractorFramework.fromRunner;
        bind fromRunner = physicalIdAssigner.fromRunner;
        bind fromRunner = physicalModelBuilder.fromRunner;
        bind toCore = physicalIdAssigner.toCore;
        bind toCore = physicalModelBuilder.toCore;
        interface physicalModelBuilderToExtractorFramework : PhysicalModelBuilderToExtractorFramework
            connect physicalModelBuilder.toExtractorFramework to extractorFramework.fromPhysicalModelBuilder;
        interface extractorFrameworkToPythonExtractor : ExtractorFrameworkToPythonExtractor
            connect extractorFramework.toPythonExtractor to pythonExtractor.fromExtractorFramework;
        interface extractorFrameworkToRustExtractor : ExtractorFrameworkToRustExtractor
            connect extractorFramework.toRustExtractor to rustExtractor.fromExtractorFramework;
        interface extractorFrameworkToTypeScriptExtractor : ExtractorFrameworkToTypeScriptExtractor
            connect extractorFramework.toTypeScriptExtractor to typeScriptExtractor.fromExtractorFramework;
        interface physicalIdAssignerToPhysicalModelBuilder : PhysicalIdAssignerToPhysicalModelBuilder
            connect physicalIdAssigner.toPhysicalModelBuilder to physicalModelBuilder.fromPhysicalIdAssigner;
    }
    #System part def AllocationManager {
        doc /* Reads and writes allocations.sysml: single targets by element ID, folder globs, removal.
            Subcomponents (level 3): AllocationFileCodec, AllocationEditor, GlobMatcher. The code is listed in each of them. */
        port files : FilePort;
        part allocationFileCodec : StructurePhysical::AllocationFileCodec;
        part allocationEditor : StructurePhysical::AllocationEditor;
        part globMatcher : StructurePhysical::GlobMatcher;
        port fromDriftChecker : ~CallPort;
        port fromRunner : ~CallPort;
        port toCore : ModelPort;
        bind files = allocationFileCodec.files;
        bind fromDriftChecker = allocationFileCodec.fromDriftChecker;
        bind fromDriftChecker = globMatcher.fromDriftChecker;
        bind fromRunner = allocationEditor.fromRunner;
        bind fromRunner = allocationFileCodec.fromRunner;
        bind fromRunner = globMatcher.fromRunner;
        bind toCore = allocationEditor.toCore;
        bind toCore = allocationFileCodec.toCore;
        interface allocationEditorToAllocationFileCodec : AllocationEditorToAllocationFileCodec
            connect allocationEditor.toAllocationFileCodec to allocationFileCodec.fromAllocationEditor;
    }
    #System part def DriftChecker {
        doc /* Reports logical functions without allocation, untraced code and allocations to removed code.
            Code: crates/sysml-physical/src/check.rs. */
        perform action check : CheckDrift;
        port fromRunner : ~CallPort;
        port toAllocations : CallPort;
        port toCore : ModelPort;
    }
    #System part def PhysicalRunner {
        doc /* Reads the [physical] table of sysml.toml and runs extract, check and allocate for the CLI and the agent tools.
            Subcomponents (level 3): PhysicalConfigReader, PhysicalVerbRunner, PhysicalToolHandlers. The code is listed in each of them. */
        part physicalConfigReader : StructurePhysical::PhysicalConfigReader;
        part physicalVerbRunner : StructurePhysical::PhysicalVerbRunner;
        part physicalToolHandlers : StructurePhysical::PhysicalToolHandlers;
        port fromLanguageServer : ~PhysicalPort;
        port invocation : ~PhysicalPort;
        port toAllocations : CallPort;
        port toCore : ModelPort;
        port toDriftChecker : CallPort;
        port toExtractor : CallPort;
        bind toAllocations = physicalToolHandlers.toAllocations;
        bind toAllocations = physicalVerbRunner.toAllocations;
        bind toCore = physicalConfigReader.toCore;
        bind toCore = physicalVerbRunner.toCore;
        bind toDriftChecker = physicalVerbRunner.toDriftChecker;
        bind toExtractor = physicalVerbRunner.toExtractor;
        interface physicalVerbRunnerToPhysicalConfigReader : PhysicalVerbRunnerToPhysicalConfigReader
            connect physicalVerbRunner.toPhysicalConfigReader to physicalConfigReader.fromPhysicalVerbRunner;
        interface physicalToolHandlersToPhysicalVerbRunner : PhysicalToolHandlersToPhysicalVerbRunner
            connect physicalToolHandlers.toPhysicalVerbRunner to physicalVerbRunner.fromPhysicalToolHandlers;
    }
    #System part def PhysicalModeler {
        doc /* Subsystem 4, the crate sysml-physical: a client of the core, reached from the CLI and the agent tools; the core does not depend on it. */
        port invocation : ~PhysicalPort;
        port files : FilePort;
        part extractor : PhysicalExtractor;
        part allocations : AllocationManager;
        part driftChecker : DriftChecker;
        part runner : PhysicalRunner;
        port fromLanguageServer : ~PhysicalPort;
        port toCore : ModelPort;
        bind files = allocations.files;
        bind files = extractor.files;
        bind fromLanguageServer = runner.fromLanguageServer;
        bind invocation = runner.invocation;
        bind toCore = allocations.toCore;
        bind toCore = driftChecker.toCore;
        bind toCore = extractor.toCore;
        bind toCore = runner.toCore;
        interface driftCheckerToAllocations : DriftCheckerToAllocations
            connect driftChecker.toAllocations to allocations.fromDriftChecker;
        interface runnerToAllocations : RunnerToAllocations
            connect runner.toAllocations to allocations.fromRunner;
        interface runnerToDriftChecker : RunnerToDriftChecker
            connect runner.toDriftChecker to driftChecker.fromRunner;
        interface runnerToExtractor : RunnerToExtractor
            connect runner.toExtractor to extractor.fromRunner;
    }

    /* ================= Subsystem 5: VS Code extension host (src/) ================= */

    #System part def ExtensionHost {
        doc /* Activates the extension, selects the Rust or TypeScript core, finds and supervises the language server, forwards intents of the webviews, the tree and the agent tools to it.
            Subcomponents (level 3): Activation, CoreSelector, CompareMode, ServerSupervisor, ProjectSupport, ServerModelClient, PlanClient, ToolRouter, ReverseRequestHandler. The code is listed in each of them. */
        port lsp : LspPort;
        port vscodeApi : VsCodeApiPort;
        part activation : StructureExtensionHost::Activation;
        part coreSelector : StructureExtensionHost::CoreSelector;
        part compareMode : StructureExtensionHost::CompareMode;
        part serverSupervisor : StructureExtensionHost::ServerSupervisor;
        part projectSupport : StructureExtensionHost::ProjectSupport;
        part serverModelClient : StructureExtensionHost::ServerModelClient;
        part planClient : StructureExtensionHost::PlanClient;
        part toolRouter : StructureExtensionHost::ToolRouter;
        part reverseRequestHandler : StructureExtensionHost::ReverseRequestHandler;
        port fromDodafGenerator : ~CallPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramHost : CallPort;
        port toMcp : CallPort;
        port toModelHost : ModelPort;
        port toModelTree : ModelPort;
        port toPropertiesView : CallPort;
        port toSearchView : CallPort;
        port toUiDriver : CallPort;
        bind fromDodafGenerator = serverModelClient.fromDodafGenerator;
        bind fromToolchain = compareMode.fromToolchain;
        bind lsp = serverSupervisor.lsp;
        bind toTypeScriptCore = activation.toTypeScriptCore;
        bind toTypeScriptCore = compareMode.toTypeScriptCore;
        bind toTypeScriptCore = planClient.toTypeScriptCore;
        bind toTypeScriptCore = reverseRequestHandler.toTypeScriptCore;
        bind toTypeScriptCore = serverModelClient.toTypeScriptCore;
        bind toTypeScriptCore = toolRouter.toTypeScriptCore;
        bind toDiagramHost = activation.toDiagramHost;
        bind toMcp = activation.toMcp;
        bind toModelHost = activation.toModelHost;
        bind toModelHost = compareMode.toModelHost;
        bind toModelTree = activation.toModelTree;
        bind toPropertiesView = activation.toPropertiesView;
        bind toSearchView = activation.toSearchView;
        bind toUiDriver = activation.toUiDriver;
        bind toUiDriver = projectSupport.toUiDriver;
        bind vscodeApi = activation.vscodeApi;
        interface activationToCompareMode : ActivationToCompareMode
            connect activation.toCompareMode to compareMode.fromActivation;
        interface activationToPlanClient : ActivationToPlanClient
            connect activation.toPlanClient to planClient.fromActivation;
        interface activationToProjectSupport : ActivationToProjectSupport
            connect activation.toProjectSupport to projectSupport.fromActivation;
        interface activationToReverseRequestHandler : ActivationToReverseRequestHandler
            connect activation.toReverseRequestHandler to reverseRequestHandler.fromActivation;
        interface activationToServerModelClient : ActivationToServerModelClient
            connect activation.toServerModelClient to serverModelClient.fromActivation;
        interface activationToServerSupervisor : ActivationToServerSupervisor
            connect activation.toServerSupervisor to serverSupervisor.fromActivation;
        interface activationToToolRouter : ActivationToToolRouter
            connect activation.toToolRouter to toolRouter.fromActivation;
        interface compareModeToServerModelClient : CompareModeToServerModelClient
            connect compareMode.toServerModelClient to serverModelClient.fromCompareMode;
        interface compareModeToServerSupervisor : CompareModeToServerSupervisor
            connect compareMode.toServerSupervisor to serverSupervisor.fromCompareMode;
        interface serverSupervisorToCoreSelector : ServerSupervisorToCoreSelector
            connect serverSupervisor.toCoreSelector to coreSelector.fromServerSupervisor;
        interface projectSupportToServerSupervisor : ProjectSupportToServerSupervisor
            connect projectSupport.toServerSupervisor to serverSupervisor.fromProjectSupport;
        interface serverSupervisorToReverseRequestHandler : ServerSupervisorToReverseRequestHandler
            connect serverSupervisor.toReverseRequestHandler to reverseRequestHandler.fromServerSupervisor;
        interface toolRouterToReverseRequestHandler : ToolRouterToReverseRequestHandler
            connect toolRouter.toReverseRequestHandler to reverseRequestHandler.fromToolRouter;
        interface serverSupervisorToServerModelClient : ServerSupervisorToServerModelClient
            connect serverSupervisor.toServerModelClient to serverModelClient.fromServerSupervisor;
    }
    #System part def ModelHost {
        doc /* Keeps the workspace documents in step with disk and editors, scans the workspace in a parse worker, applies edit plans as one workspace edit with undo, and publishes problems.
            Subcomponents (level 3): ModelService, EditApplier, ModelInteraction, WorkspaceModel, ParseWorker, ProblemsPublisher, DiagramLintPublisher. The code is listed in each of them. */
        port vscodeApi : VsCodeApiPort;
        part modelService : StructureExtensionHost::ModelService;
        part editApplier : StructureExtensionHost::EditApplier;
        part modelInteraction : StructureExtensionHost::ModelInteraction;
        part workspaceModel : StructureExtensionHost::WorkspaceModel;
        part parseWorker : StructureExtensionHost::ParseWorker;
        part problemsPublisher : StructureExtensionHost::ProblemsPublisher;
        part diagramLintPublisher : StructureExtensionHost::DiagramLintPublisher;
        port fromDodafGenerator : ~ModelPort;
        port fromHost : ~ModelPort;
        port fromMarkdownPreview : ~CallPort;
        port fromPropertiesView : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toDiagramHost : ModelPort;
        port toModelTree : ModelPort;
        port toUiDriver : CallPort;
        bind fromDodafGenerator = diagramLintPublisher.fromDodafGenerator;
        bind fromHost = diagramLintPublisher.fromHost;
        bind fromHost = editApplier.fromHost;
        bind fromHost = modelInteraction.fromHost;
        bind fromHost = modelService.fromHost;
        bind fromHost = problemsPublisher.fromHost;
        bind fromHost = workspaceModel.fromHost;
        bind fromMarkdownPreview = workspaceModel.fromMarkdownPreview;
        bind fromPropertiesView = modelInteraction.fromPropertiesView;
        bind fromRequirementsWebview = modelInteraction.fromRequirementsWebview;
        bind fromRequirementsWebview = modelService.fromRequirementsWebview;
        bind fromRequirementsWebview = workspaceModel.fromRequirementsWebview;
        bind fromToolchain = editApplier.fromToolchain;
        bind fromToolchain = modelService.fromToolchain;
        bind fromToolchain = problemsPublisher.fromToolchain;
        bind fromToolchain = workspaceModel.fromToolchain;
        bind toTypeScriptCore = diagramLintPublisher.toTypeScriptCore;
        bind toTypeScriptCore = editApplier.toTypeScriptCore;
        bind toTypeScriptCore = modelInteraction.toTypeScriptCore;
        bind toTypeScriptCore = modelService.toTypeScriptCore;
        bind toTypeScriptCore = parseWorker.toTypeScriptCore;
        bind toTypeScriptCore = problemsPublisher.toTypeScriptCore;
        bind toTypeScriptCore = workspaceModel.toTypeScriptCore;
        bind toDiagramHost = diagramLintPublisher.toDiagramHost;
        bind toDiagramHost = editApplier.toDiagramHost;
        bind toDiagramHost = modelInteraction.toDiagramHost;
        bind toDiagramHost = modelService.toDiagramHost;
        bind toModelTree = editApplier.toModelTree;
        bind toModelTree = modelInteraction.toModelTree;
        bind toModelTree = modelService.toModelTree;
        bind toModelTree = workspaceModel.toModelTree;
        bind toUiDriver = modelInteraction.toUiDriver;
        bind vscodeApi = editApplier.vscodeApi;
        bind vscodeApi = problemsPublisher.vscodeApi;
        interface modelInteractionToEditApplier : ModelInteractionToEditApplier
            connect modelInteraction.toEditApplier to editApplier.fromModelInteraction;
        interface modelServiceToEditApplier : ModelServiceToEditApplier
            connect modelService.toEditApplier to editApplier.fromModelService;
        interface editApplierToWorkspaceModel : EditApplierToWorkspaceModel
            connect editApplier.toWorkspaceModel to workspaceModel.fromEditApplier;
        interface modelInteractionToModelService : ModelInteractionToModelService
            connect modelInteraction.toModelService to modelService.fromModelInteraction;
        interface modelInteractionToWorkspaceModel : ModelInteractionToWorkspaceModel
            connect modelInteraction.toWorkspaceModel to workspaceModel.fromModelInteraction;
        interface workspaceModelToParseWorker : WorkspaceModelToParseWorker
            connect workspaceModel.worker to parseWorker.host;
    }
    #System part def DiagramHost {
        doc /* Host side of the diagram editor: opens diagram files, talks to the webview, resolves elements against the model, serves the diagram tools and keeps layout and style in memory until the user saves.
            Subcomponents (level 3): DiagramFileStore, DiagramIndex, DiagramCustomEditor, DiagramViewModelBuilder, DiagramAuthoring, DiagramStyleEditor, DiagramCommandBinding, DiagramAgentService. The code is listed in each of them. */
        port diagramView : WebviewPort;
        port vscodeApi : VsCodeApiPort;
        port files : FilePort;
        part diagramFileStore : StructureExtensionHost::DiagramFileStore;
        part diagramIndex : StructureExtensionHost::DiagramIndex;
        part diagramCustomEditor : StructureExtensionHost::DiagramCustomEditor;
        part diagramViewModelBuilder : StructureExtensionHost::DiagramViewModelBuilder;
        part diagramAuthoring : StructureExtensionHost::DiagramAuthoring;
        part diagramStyleEditor : StructureExtensionHost::DiagramStyleEditor;
        part diagramCommandBinding : StructureExtensionHost::DiagramCommandBinding;
        part diagramAgentService : StructureExtensionHost::DiagramAgentService;
        port fromDodafGenerator : ~CallPort;
        port fromHost : ~CallPort;
        port fromMarkdownPreview : ~CallPort;
        port fromModelHost : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toMcp : CallPort;
        port toModelTree : ModelPort;
        port toUiDriver : CallPort;
        bind diagramView = diagramCustomEditor.panel;
        bind files = diagramFileStore.files;
        bind fromDodafGenerator = diagramAuthoring.fromDodafGenerator;
        bind fromDodafGenerator = diagramFileStore.fromDodafGenerator;
        bind fromDodafGenerator = diagramViewModelBuilder.fromDodafGenerator;
        bind fromHost = diagramAgentService.fromHost;
        bind fromHost = diagramCommandBinding.fromHost;
        bind fromHost = diagramCustomEditor.fromHost;
        bind fromHost = diagramViewModelBuilder.fromHost;
        bind fromMarkdownPreview = diagramCustomEditor.fromMarkdownPreview;
        bind fromMarkdownPreview = diagramViewModelBuilder.fromMarkdownPreview;
        bind fromModelHost = diagramAuthoring.fromModelHost;
        bind fromModelHost = diagramCommandBinding.fromModelHost;
        bind fromModelHost = diagramCustomEditor.fromModelHost;
        bind fromModelHost = diagramFileStore.fromModelHost;
        bind fromModelHost = diagramViewModelBuilder.fromModelHost;
        bind fromRequirementsWebview = diagramCustomEditor.fromRequirementsWebview;
        bind fromRequirementsWebview = diagramFileStore.fromRequirementsWebview;
        bind fromToolchain = diagramAuthoring.fromToolchain;
        bind fromToolchain = diagramFileStore.fromToolchain;
        bind fromToolchain = diagramStyleEditor.fromToolchain;
        bind fromToolchain = diagramViewModelBuilder.fromToolchain;
        bind toTypeScriptCore = diagramAgentService.toTypeScriptCore;
        bind toTypeScriptCore = diagramAuthoring.toTypeScriptCore;
        bind toTypeScriptCore = diagramCommandBinding.toTypeScriptCore;
        bind toTypeScriptCore = diagramCustomEditor.toTypeScriptCore;
        bind toTypeScriptCore = diagramIndex.toTypeScriptCore;
        bind toTypeScriptCore = diagramStyleEditor.toTypeScriptCore;
        bind toTypeScriptCore = diagramViewModelBuilder.toTypeScriptCore;
        bind toMcp = diagramAgentService.toMcp;
        bind toModelTree = diagramAuthoring.toModelTree;
        bind toModelTree = diagramCommandBinding.toModelTree;
        bind toModelTree = diagramCustomEditor.toModelTree;
        bind toUiDriver = diagramCommandBinding.toUiDriver;
        bind toUiDriver = diagramCustomEditor.toUiDriver;
        bind toUiDriver = diagramStyleEditor.toUiDriver;
        bind vscodeApi = diagramCustomEditor.vscodeApi;
        interface diagramAgentServiceToDiagramAuthoring : DiagramAgentServiceToDiagramAuthoring
            connect diagramAgentService.toDiagramAuthoring to diagramAuthoring.fromDiagramAgentService;
        interface diagramAgentServiceToDiagramCommandBinding : DiagramAgentServiceToDiagramCommandBinding
            connect diagramAgentService.toDiagramCommandBinding to diagramCommandBinding.fromDiagramAgentService;
        interface diagramAgentServiceToDiagramCustomEditor : DiagramAgentServiceToDiagramCustomEditor
            connect diagramAgentService.toDiagramCustomEditor to diagramCustomEditor.fromDiagramAgentService;
        interface diagramAgentServiceToDiagramFileStore : DiagramAgentServiceToDiagramFileStore
            connect diagramAgentService.toDiagramFileStore to diagramFileStore.fromDiagramAgentService;
        interface diagramAgentServiceToDiagramStyleEditor : DiagramAgentServiceToDiagramStyleEditor
            connect diagramAgentService.toDiagramStyleEditor to diagramStyleEditor.fromDiagramAgentService;
        interface diagramAgentServiceToDiagramViewModelBuilder : DiagramAgentServiceToDiagramViewModelBuilder
            connect diagramAgentService.toDiagramViewModelBuilder to diagramViewModelBuilder.fromDiagramAgentService;
        interface diagramCommandBindingToDiagramAuthoring : DiagramCommandBindingToDiagramAuthoring
            connect diagramCommandBinding.toDiagramAuthoring to diagramAuthoring.fromDiagramCommandBinding;
        interface diagramCustomEditorToDiagramAuthoring : DiagramCustomEditorToDiagramAuthoring
            connect diagramCustomEditor.toDiagramAuthoring to diagramAuthoring.fromDiagramCustomEditor;
        interface diagramAuthoringToDiagramFileStore : DiagramAuthoringToDiagramFileStore
            connect diagramAuthoring.toDiagramFileStore to diagramFileStore.fromDiagramAuthoring;
        interface diagramStyleEditorToDiagramAuthoring : DiagramStyleEditorToDiagramAuthoring
            connect diagramStyleEditor.toDiagramAuthoring to diagramAuthoring.fromDiagramStyleEditor;
        interface diagramAuthoringToDiagramViewModelBuilder : DiagramAuthoringToDiagramViewModelBuilder
            connect diagramAuthoring.toDiagramViewModelBuilder to diagramViewModelBuilder.fromDiagramAuthoring;
        interface diagramCommandBindingToDiagramCustomEditor : DiagramCommandBindingToDiagramCustomEditor
            connect diagramCommandBinding.toDiagramCustomEditor to diagramCustomEditor.fromDiagramCommandBinding;
        interface diagramCommandBindingToDiagramFileStore : DiagramCommandBindingToDiagramFileStore
            connect diagramCommandBinding.toDiagramFileStore to diagramFileStore.fromDiagramCommandBinding;
        interface diagramCommandBindingToDiagramIndex : DiagramCommandBindingToDiagramIndex
            connect diagramCommandBinding.toDiagramIndex to diagramIndex.fromDiagramCommandBinding;
        interface diagramCommandBindingToDiagramViewModelBuilder : DiagramCommandBindingToDiagramViewModelBuilder
            connect diagramCommandBinding.toDiagramViewModelBuilder to diagramViewModelBuilder.fromDiagramCommandBinding;
        interface diagramCustomEditorToDiagramFileStore : DiagramCustomEditorToDiagramFileStore
            connect diagramCustomEditor.toDiagramFileStore to diagramFileStore.fromDiagramCustomEditor;
        interface diagramCustomEditorToDiagramStyleEditor : DiagramCustomEditorToDiagramStyleEditor
            connect diagramCustomEditor.toDiagramStyleEditor to diagramStyleEditor.fromDiagramCustomEditor;
        interface diagramCustomEditorToDiagramViewModelBuilder : DiagramCustomEditorToDiagramViewModelBuilder
            connect diagramCustomEditor.toDiagramViewModelBuilder to diagramViewModelBuilder.fromDiagramCustomEditor;
        interface diagramIndexToDiagramFileStore : DiagramIndexToDiagramFileStore
            connect diagramIndex.toDiagramFileStore to diagramFileStore.fromDiagramIndex;
        interface diagramStyleEditorToDiagramFileStore : DiagramStyleEditorToDiagramFileStore
            connect diagramStyleEditor.toDiagramFileStore to diagramFileStore.fromDiagramStyleEditor;
        interface diagramViewModelBuilderToDiagramFileStore : DiagramViewModelBuilderToDiagramFileStore
            connect diagramViewModelBuilder.toDiagramFileStore to diagramFileStore.fromDiagramViewModelBuilder;
        interface diagramIndexToDiagramViewModelBuilder : DiagramIndexToDiagramViewModelBuilder
            connect diagramIndex.toDiagramViewModelBuilder to diagramViewModelBuilder.fromDiagramIndex;
        interface diagramStyleEditorToDiagramViewModelBuilder : DiagramStyleEditorToDiagramViewModelBuilder
            connect diagramStyleEditor.toDiagramViewModelBuilder to diagramViewModelBuilder.fromDiagramStyleEditor;
    }
    #System part def UiDriver {
        doc /* The editor-side half of the sysml_ui_* tools: runs allowlisted commands, answers prompts, replays gestures, records what the user did and selected, and guides the user for the tutor.
            Subcomponents (level 3): UiCommandRunner, UserActionRecorder, GestureReplayer. The code is listed in each of them. */
        port vscodeApi : VsCodeApiPort;
        part uiCommandRunner : StructureExtensionHost::UiCommandRunner;
        part userActionRecorder : StructureExtensionHost::UserActionRecorder;
        part gestureReplayer : StructureExtensionHost::GestureReplayer;
        port fromDiagramHost : ~CallPort;
        port fromDodafGenerator : ~CallPort;
        port fromHost : ~CallPort;
        port fromModelHost : ~CallPort;
        port fromRequirementsWebview : ~ModelPort;
        port toTypeScriptCore : ModelPort;
        port toModelTree : CallPort;
        bind fromDiagramHost = gestureReplayer.fromDiagramHost;
        bind fromDiagramHost = userActionRecorder.fromDiagramHost;
        bind fromDodafGenerator = userActionRecorder.fromDodafGenerator;
        bind fromHost = uiCommandRunner.fromHost;
        bind fromHost = userActionRecorder.fromHost;
        bind fromModelHost = userActionRecorder.fromModelHost;
        bind fromRequirementsWebview = gestureReplayer.fromRequirementsWebview;
        bind fromRequirementsWebview = userActionRecorder.fromRequirementsWebview;
        bind toTypeScriptCore = uiCommandRunner.toTypeScriptCore;
        bind toModelTree = uiCommandRunner.toModelTree;
        bind vscodeApi = uiCommandRunner.vscodeApi;
        interface uiCommandRunnerToUserActionRecorder : UiCommandRunnerToUserActionRecorder
            connect uiCommandRunner.toUserActionRecorder to userActionRecorder.fromUiCommandRunner;
    }
    #System part def ModelTree {
        doc /* The Model view in the sidebar, with file and element actions, filters, templates and library folders.
            Subcomponents (level 3): TreeModel, TreeProvider, NewEntryFlow, RelationshipCreator. The code is listed in each of them. */
        port vscodeApi : VsCodeApiPort;
        part treeModel : StructureExtensionHost::TreeModel;
        part treeProvider : StructureExtensionHost::TreeProvider;
        part newEntryFlow : StructureExtensionHost::NewEntryFlow;
        part relationshipCreator : StructureExtensionHost::RelationshipCreator;
        port fromDiagramHost : ~ModelPort;
        port fromHost : ~ModelPort;
        port fromModelHost : ~ModelPort;
        port fromPropertiesView : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromUiDriver : ~CallPort;
        port toTypeScriptCore : ModelPort;
        bind fromDiagramHost = relationshipCreator.fromDiagramHost;
        bind fromDiagramHost = treeModel.fromDiagramHost;
        bind fromHost = newEntryFlow.fromHost;
        bind fromHost = treeModel.fromHost;
        bind fromHost = treeProvider.fromHost;
        bind fromModelHost = newEntryFlow.fromModelHost;
        bind fromModelHost = relationshipCreator.fromModelHost;
        bind fromModelHost = treeModel.fromModelHost;
        bind fromPropertiesView = treeModel.fromPropertiesView;
        bind fromRequirementsWebview = treeModel.fromRequirementsWebview;
        bind fromUiDriver = newEntryFlow.fromUiDriver;
        bind fromUiDriver = treeModel.fromUiDriver;
        bind fromUiDriver = treeProvider.fromUiDriver;
        bind toTypeScriptCore = relationshipCreator.toTypeScriptCore;
        bind toTypeScriptCore = treeModel.toTypeScriptCore;
        bind toTypeScriptCore = treeProvider.toTypeScriptCore;
        bind vscodeApi = treeProvider.vscodeApi;
        interface newEntryFlowToTreeModel : NewEntryFlowToTreeModel
            connect newEntryFlow.toTreeModel to treeModel.fromNewEntryFlow;
        interface newEntryFlowToTreeProvider : NewEntryFlowToTreeProvider
            connect newEntryFlow.toTreeProvider to treeProvider.fromNewEntryFlow;
        interface treeProviderToTreeModel : TreeProviderToTreeModel
            connect treeProvider.toTreeModel to treeModel.fromTreeProvider;
    }
    #System part def PropertiesView {
        doc /* The Properties webview in the sidebar: shows and edits the selected element.
            Subcomponents (level 3): PropertiesPanelHost, PropertiesWebview. The code is listed in each of them. */
        port vscodeApi : VsCodeApiPort;
        part propertiesPanelHost : StructureExtensionHost::PropertiesPanelHost;
        part propertiesWebview : StructureExtensionHost::PropertiesWebview;
        port fromHost : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toModelHost : ModelPort;
        port toModelTree : ModelPort;
        bind fromHost = propertiesPanelHost.fromHost;
        bind toTypeScriptCore = propertiesPanelHost.toTypeScriptCore;
        bind toModelHost = propertiesPanelHost.toModelHost;
        bind toModelHost = propertiesWebview.toModelHost;
        bind toModelTree = propertiesPanelHost.toModelTree;
        bind vscodeApi = propertiesPanelHost.vscodeApi;
        interface propertiesPanelHostToPropertiesWebview : PropertiesPanelHostToPropertiesWebview
            connect propertiesPanelHost.panel to propertiesWebview.host;
    }
    #System part def SearchView {
        doc /* The search webview in the sidebar: finds elements under a package.
            Subcomponents (level 3): SearchBoxHost, SearchWebview. The code is listed in each of them. */
        port vscodeApi : VsCodeApiPort;
        part searchBoxHost : StructureExtensionHost::SearchBoxHost;
        part searchWebview : StructureExtensionHost::SearchWebview;
        port fromHost : ~CallPort;
        bind fromHost = searchBoxHost.fromHost;
        bind vscodeApi = searchBoxHost.vscodeApi;
        interface searchBoxHostToSearchWebview : SearchBoxHostToSearchWebview
            connect searchBoxHost.panel to searchWebview.host;
    }
    #System part def WebviewHighlighter {
        doc /* Draws the tutor highlight and callouts inside the webviews.
            Code: src/webview/shared/**. */
        perform action highlight : HighlightElement;
        port fromRequirementsWebview : ~ModelPort;
    }
    #System part def DodafGenerator {
        doc /* Adds the DoDAF library, checks the DoDAF plan and builds the DoDAF 2.02 views and exported diagram images from annotated elements. The extension host does this in TypeScript; the Rust implementation of the sysml_dodaf_generate tool is DodafToolHandlers in the core.
            Subcomponents (level 3): DodafPlanner, DodafTableBuilder, DodafDocumentWriter, DodafLibrary, DodafCommandFlow. The code is listed in each of them. */
        port vscodeApi : VsCodeApiPort;
        port files : FilePort;
        part dodafPlanner : StructureExtensionHost::DodafPlanner;
        part dodafTableBuilder : StructureExtensionHost::DodafTableBuilder;
        part dodafDocumentWriter : StructureExtensionHost::DodafDocumentWriter;
        part dodafLibrary : StructureExtensionHost::DodafLibrary;
        part dodafCommandFlow : StructureExtensionHost::DodafCommandFlow;
        port toTypeScriptCore : ModelPort;
        port toDiagramHost : CallPort;
        port toHost : CallPort;
        port toMcp : CallPort;
        port toModelHost : ModelPort;
        port toUiDriver : CallPort;
        bind files = dodafDocumentWriter.files;
        bind toTypeScriptCore = dodafCommandFlow.toTypeScriptCore;
        bind toTypeScriptCore = dodafDocumentWriter.toTypeScriptCore;
        bind toTypeScriptCore = dodafLibrary.toTypeScriptCore;
        bind toTypeScriptCore = dodafPlanner.toTypeScriptCore;
        bind toTypeScriptCore = dodafTableBuilder.toTypeScriptCore;
        bind toDiagramHost = dodafDocumentWriter.toDiagramHost;
        bind toDiagramHost = dodafPlanner.toDiagramHost;
        bind toHost = dodafLibrary.toHost;
        bind toMcp = dodafCommandFlow.toMcp;
        bind toMcp = dodafDocumentWriter.toMcp;
        bind toModelHost = dodafPlanner.toModelHost;
        bind toUiDriver = dodafCommandFlow.toUiDriver;
        bind vscodeApi = dodafCommandFlow.vscodeApi;
        interface dodafCommandFlowToDodafDocumentWriter : DodafCommandFlowToDodafDocumentWriter
            connect dodafCommandFlow.toDodafDocumentWriter to dodafDocumentWriter.fromDodafCommandFlow;
        interface dodafCommandFlowToDodafLibrary : DodafCommandFlowToDodafLibrary
            connect dodafCommandFlow.toDodafLibrary to dodafLibrary.fromDodafCommandFlow;
        interface dodafDocumentWriterToDodafLibrary : DodafDocumentWriterToDodafLibrary
            connect dodafDocumentWriter.toDodafLibrary to dodafLibrary.fromDodafDocumentWriter;
        interface dodafDocumentWriterToDodafPlanner : DodafDocumentWriterToDodafPlanner
            connect dodafDocumentWriter.toDodafPlanner to dodafPlanner.fromDodafDocumentWriter;
        interface dodafDocumentWriterToDodafTableBuilder : DodafDocumentWriterToDodafTableBuilder
            connect dodafDocumentWriter.toDodafTableBuilder to dodafTableBuilder.fromDodafDocumentWriter;
        interface dodafPlannerToDodafLibrary : DodafPlannerToDodafLibrary
            connect dodafPlanner.toDodafLibrary to dodafLibrary.fromDodafPlanner;
        interface dodafTableBuilderToDodafLibrary : DodafTableBuilderToDodafLibrary
            connect dodafTableBuilder.toDodafLibrary to dodafLibrary.fromDodafTableBuilder;
        interface dodafPlannerToDodafTableBuilder : DodafPlannerToDodafTableBuilder
            connect dodafPlanner.toDodafTableBuilder to dodafTableBuilder.fromDodafPlanner;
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
        port diagramView : WebviewPort;
        port files : FilePort;
        port fromMarkdownPreview : ~CallPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromToolchain : ~CallPort;
        port lsp : LspPort;
        port toTypeScriptCore : ModelPort;
        port toMcp : CallPort;
        port vscodeApi : VsCodeApiPort;
        bind diagramView = diagramHost.diagramView;
        bind files = diagramHost.files;
        bind files = dodafGenerator.files;
        bind fromMarkdownPreview = diagramHost.fromMarkdownPreview;
        bind fromMarkdownPreview = modelHost.fromMarkdownPreview;
        bind fromRequirementsWebview = diagramHost.fromRequirementsWebview;
        bind fromRequirementsWebview = modelHost.fromRequirementsWebview;
        bind fromRequirementsWebview = modelTree.fromRequirementsWebview;
        bind fromRequirementsWebview = uiDriver.fromRequirementsWebview;
        bind fromRequirementsWebview = webviewHighlighter.fromRequirementsWebview;
        bind fromToolchain = diagramHost.fromToolchain;
        bind fromToolchain = host.fromToolchain;
        bind fromToolchain = modelHost.fromToolchain;
        bind lsp = host.lsp;
        bind toTypeScriptCore = diagramHost.toTypeScriptCore;
        bind toTypeScriptCore = dodafGenerator.toTypeScriptCore;
        bind toTypeScriptCore = host.toTypeScriptCore;
        bind toTypeScriptCore = modelHost.toTypeScriptCore;
        bind toTypeScriptCore = modelTree.toTypeScriptCore;
        bind toTypeScriptCore = propertiesView.toTypeScriptCore;
        bind toTypeScriptCore = uiDriver.toTypeScriptCore;
        bind toMcp = diagramHost.toMcp;
        bind toMcp = dodafGenerator.toMcp;
        bind toMcp = host.toMcp;
        bind vscodeApi = diagramHost.vscodeApi;
        bind vscodeApi = dodafGenerator.vscodeApi;
        bind vscodeApi = host.vscodeApi;
        bind vscodeApi = modelHost.vscodeApi;
        bind vscodeApi = modelTree.vscodeApi;
        bind vscodeApi = propertiesView.vscodeApi;
        bind vscodeApi = searchView.vscodeApi;
        bind vscodeApi = uiDriver.vscodeApi;
        interface dodafGeneratorToDiagramHost : DodafGeneratorToDiagramHost
            connect dodafGenerator.toDiagramHost to diagramHost.fromDodafGenerator;
        interface hostToDiagramHost : HostToDiagramHost
            connect host.toDiagramHost to diagramHost.fromHost;
        interface modelHostToDiagramHost : ModelHostToDiagramHost
            connect modelHost.toDiagramHost to diagramHost.fromModelHost;
        interface diagramHostToModelTree : DiagramHostToModelTree
            connect diagramHost.toModelTree to modelTree.fromDiagramHost;
        interface diagramHostToUiDriver : DiagramHostToUiDriver
            connect diagramHost.toUiDriver to uiDriver.fromDiagramHost;
        interface dodafGeneratorToHost : DodafGeneratorToHost
            connect dodafGenerator.toHost to host.fromDodafGenerator;
        interface dodafGeneratorToModelHost : DodafGeneratorToModelHost
            connect dodafGenerator.toModelHost to modelHost.fromDodafGenerator;
        interface dodafGeneratorToUiDriver : DodafGeneratorToUiDriver
            connect dodafGenerator.toUiDriver to uiDriver.fromDodafGenerator;
        interface hostToModelHost : HostToModelHost
            connect host.toModelHost to modelHost.fromHost;
        interface hostToModelTree : HostToModelTree
            connect host.toModelTree to modelTree.fromHost;
        interface hostToPropertiesView : HostToPropertiesView
            connect host.toPropertiesView to propertiesView.fromHost;
        interface hostToSearchView : HostToSearchView
            connect host.toSearchView to searchView.fromHost;
        interface hostToUiDriver : HostToUiDriver
            connect host.toUiDriver to uiDriver.fromHost;
        interface modelHostToModelTree : ModelHostToModelTree
            connect modelHost.toModelTree to modelTree.fromModelHost;
        interface propertiesViewToModelHost : PropertiesViewToModelHost
            connect propertiesView.toModelHost to modelHost.fromPropertiesView;
        interface modelHostToUiDriver : ModelHostToUiDriver
            connect modelHost.toUiDriver to uiDriver.fromModelHost;
        interface propertiesViewToModelTree : PropertiesViewToModelTree
            connect propertiesView.toModelTree to modelTree.fromPropertiesView;
        interface uiDriverToModelTree : UiDriverToModelTree
            connect uiDriver.toModelTree to modelTree.fromUiDriver;
    }

    /* ================= Subsystem 6: diagram webview (src/webview/diagram) ================= */

    #System part def DiagramLayoutEngine {
        doc /* Computes node positions and edge routes: structure, selection and sequence layouts, arrange and align.
            Subcomponents (level 3): StructureLayout, SelectionLayout, SequenceLayout, EdgeRouter. The code is listed in each of them. */
        part structureLayout : StructureDiagramWebview::StructureLayout;
        part selectionLayout : StructureDiagramWebview::SelectionLayout;
        part sequenceLayout : StructureDiagramWebview::SequenceLayout;
        part edgeRouter : StructureDiagramWebview::EdgeRouter;
        port fromInteraction : ~CallPort;
        port fromMarkdownPreview : ~CallPort;
        port fromRenderer : ~CallPort;
        bind fromInteraction = edgeRouter.fromInteraction;
        bind fromInteraction = selectionLayout.fromInteraction;
        bind fromInteraction = structureLayout.fromInteraction;
        bind fromMarkdownPreview = structureLayout.fromMarkdownPreview;
        bind fromRenderer = edgeRouter.fromRenderer;
        bind fromRenderer = selectionLayout.fromRenderer;
        bind fromRenderer = sequenceLayout.fromRenderer;
        bind fromRenderer = structureLayout.fromRenderer;
        interface edgeRouterToStructureLayout : EdgeRouterToStructureLayout
            connect edgeRouter.toStructureLayout to structureLayout.fromEdgeRouter;
        interface selectionLayoutToStructureLayout : SelectionLayoutToStructureLayout
            connect selectionLayout.toStructureLayout to structureLayout.fromSelectionLayout;
        interface sequenceLayoutToStructureLayout : SequenceLayoutToStructureLayout
            connect sequenceLayout.toStructureLayout to structureLayout.fromSequenceLayout;
    }
    #System part def DiagramRenderer {
        doc /* Draws a laid-out diagram as SVG, with labels, legend, frame and export to image.
            Subcomponents (level 3): SvgNotation, ImageExporter. The code is listed in each of them. */
        part svgNotation : StructureDiagramWebview::SvgNotation;
        part imageExporter : StructureDiagramWebview::ImageExporter;
        port fromMarkdownPreview : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toInteraction : CallPort;
        port toLayout : CallPort;
        bind fromMarkdownPreview = svgNotation.fromMarkdownPreview;
        bind toTypeScriptCore = svgNotation.toTypeScriptCore;
        bind toInteraction = svgNotation.toInteraction;
        bind toLayout = imageExporter.toLayout;
        bind toLayout = svgNotation.toLayout;
    }
    #System part def DiagramInteraction {
        doc /* Turns pointer and keyboard gestures into diagram edits and edit intents: select, move, resize, connect, route, drop, menu, snap, guides, inline rename, find.
            Subcomponents (level 3): GestureEngine, DiagramShell. The code is listed in each of them. */
        part gestureEngine : StructureDiagramWebview::GestureEngine;
        part diagramShell : StructureDiagramWebview::DiagramShell;
        port fromRenderer : ~CallPort;
        port host : ~WebviewPort;
        port toLayout : CallPort;
        bind fromRenderer = diagramShell.fromRenderer;
        bind fromRenderer = gestureEngine.fromRenderer;
        bind host = diagramShell.host;
        bind toLayout = diagramShell.toLayout;
        bind toLayout = gestureEngine.toLayout;
    }
    part def DiagramEditor {
        doc /* Subsystem 6, the diagram webview: lays out and draws diagrams in a browser sandbox and sends gestures to the host by postMessage. Source folder: src/webview/diagram. */
        port host : ~WebviewPort;
        part layout : DiagramLayoutEngine;
        part renderer : DiagramRenderer;
        part interaction : DiagramInteraction;
        port fromMarkdownPreview : ~CallPort;
        port toTypeScriptCore : ModelPort;
        bind fromMarkdownPreview = layout.fromMarkdownPreview;
        bind fromMarkdownPreview = renderer.fromMarkdownPreview;
        bind host = 'interaction'.host;
        bind toTypeScriptCore = renderer.toTypeScriptCore;
        interface interactionToLayout : InteractionToLayout
            connect 'interaction'.toLayout to layout.fromInteraction;
        interface rendererToInteraction : RendererToInteraction
            connect renderer.toInteraction to 'interaction'.fromRenderer;
        interface rendererToLayout : RendererToLayout
            connect renderer.toLayout to layout.fromRenderer;
    }

    /* ================= Subsystem 7: requirements webview ================= */

    #System part def RequirementsHost {
        doc /* Host side of the requirements editor: builds the requirements document, verification matrix and configurations from the model, guards intents and exports Markdown.
            Subcomponents (level 3): RequirementsEditorPanel, RequirementsDocumentModel, VerificationMatrixBuilder, ConfigurationsTable, RequirementsCommandSet. The code is listed in each of them. */
        port vscodeApi : VsCodeApiPort;
        port panel : WebviewPort;
        part requirementsEditorPanel : StructureRequirementsWebview::RequirementsEditorPanel;
        part requirementsDocumentModel : StructureRequirementsWebview::RequirementsDocumentModel;
        part verificationMatrixBuilder : StructureRequirementsWebview::VerificationMatrixBuilder;
        part configurationsTable : StructureRequirementsWebview::ConfigurationsTable;
        part requirementsCommandSet : StructureRequirementsWebview::RequirementsCommandSet;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toExtensionHost : ModelPort;
        bind fromToolchain = requirementsDocumentModel.fromToolchain;
        bind panel = requirementsEditorPanel.panel;
        bind toTypeScriptCore = configurationsTable.toTypeScriptCore;
        bind toTypeScriptCore = requirementsCommandSet.toTypeScriptCore;
        bind toTypeScriptCore = requirementsDocumentModel.toTypeScriptCore;
        bind toTypeScriptCore = requirementsEditorPanel.toTypeScriptCore;
        bind toTypeScriptCore = verificationMatrixBuilder.toTypeScriptCore;
        bind toExtensionHost = requirementsCommandSet.toExtensionHost;
        bind toExtensionHost = requirementsEditorPanel.toExtensionHost;
        bind vscodeApi = requirementsEditorPanel.vscodeApi;
        interface requirementsCommandSetToConfigurationsTable : RequirementsCommandSetToConfigurationsTable
            connect requirementsCommandSet.toConfigurationsTable to configurationsTable.fromRequirementsCommandSet;
        interface requirementsEditorPanelToConfigurationsTable : RequirementsEditorPanelToConfigurationsTable
            connect requirementsEditorPanel.toConfigurationsTable to configurationsTable.fromRequirementsEditorPanel;
        interface requirementsCommandSetToRequirementsEditorPanel : RequirementsCommandSetToRequirementsEditorPanel
            connect requirementsCommandSet.toRequirementsEditorPanel to requirementsEditorPanel.fromRequirementsCommandSet;
        interface requirementsEditorPanelToRequirementsDocumentModel : RequirementsEditorPanelToRequirementsDocumentModel
            connect requirementsEditorPanel.toRequirementsDocumentModel to requirementsDocumentModel.fromRequirementsEditorPanel;
        interface verificationMatrixBuilderToRequirementsDocumentModel : VerificationMatrixBuilderToRequirementsDocumentModel
            connect verificationMatrixBuilder.toRequirementsDocumentModel to requirementsDocumentModel.fromVerificationMatrixBuilder;
        interface requirementsEditorPanelToVerificationMatrixBuilder : RequirementsEditorPanelToVerificationMatrixBuilder
            connect requirementsEditorPanel.toVerificationMatrixBuilder to verificationMatrixBuilder.fromRequirementsEditorPanel;
    }
    #System part def RequirementsView {
        doc /* The webview with the requirements document, Document view palette, verification matrix and configurations table.
            Subcomponents (level 3): RequirementsDocumentView, MatrixView, ConfigurationsView. The code is listed in each of them. */
        port host : ~WebviewPort;
        part requirementsDocumentView : StructureRequirementsWebview::RequirementsDocumentView;
        part matrixView : StructureRequirementsWebview::MatrixView;
        part configurationsView : StructureRequirementsWebview::ConfigurationsView;
        port toExtensionHost : ModelPort;
        bind host = configurationsView.host;
        bind host = matrixView.host;
        bind host = requirementsDocumentView.host;
        bind toExtensionHost = requirementsDocumentView.toExtensionHost;
        interface requirementsDocumentViewToConfigurationsView : RequirementsDocumentViewToConfigurationsView
            connect requirementsDocumentView.toConfigurationsView to configurationsView.fromRequirementsDocumentView;
        interface requirementsDocumentViewToMatrixView : RequirementsDocumentViewToMatrixView
            connect requirementsDocumentView.toMatrixView to matrixView.fromRequirementsDocumentView;
    }
    part def RequirementsEditor {
        doc /* Subsystem 7, the requirements editor: a host side and a webview that talk by postMessage. */
        part requirementsHost : RequirementsHost;
        part requirementsView : RequirementsView;
        port fromToolchain : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toExtensionHost : ModelPort;
        port vscodeApi : VsCodeApiPort;
        bind fromToolchain = requirementsHost.fromToolchain;
        bind toTypeScriptCore = requirementsHost.toTypeScriptCore;
        bind toExtensionHost = requirementsHost.toExtensionHost;
        bind toExtensionHost = requirementsView.toExtensionHost;
        bind vscodeApi = requirementsHost.vscodeApi;
        interface requirementsHostToRequirementsView : RequirementsHostToRequirementsView
            connect requirementsHost.panel to requirementsView.host;
    }

    /* ================= Subsystem 8: Markdown preview ================= */

    #System part def MarkdownPlugin {
        doc /* The markdown-it plugin and host that find diagram links in a Markdown file and resolve them against the model, read-only.
            Subcomponents (level 3): LinkDecorator, DiagramLinkResolver, PreviewHost. The code is listed in each of them. */
        port vscodeApi : VsCodeApiPort;
        part linkDecorator : StructureMarkdownPreview::LinkDecorator;
        part diagramLinkResolver : StructureMarkdownPreview::DiagramLinkResolver;
        part previewHost : StructureMarkdownPreview::PreviewHost;
        port embed : EmbedPort;
        port toTypeScriptCore : ModelPort;
        port toExtensionHost : CallPort;
        bind embed = linkDecorator.embed;
        bind toTypeScriptCore = diagramLinkResolver.toTypeScriptCore;
        bind toTypeScriptCore = previewHost.toTypeScriptCore;
        bind toExtensionHost = diagramLinkResolver.toExtensionHost;
        bind toExtensionHost = linkDecorator.toExtensionHost;
        bind toExtensionHost = previewHost.toExtensionHost;
        bind vscodeApi = previewHost.vscodeApi;
        interface diagramLinkResolverToLinkDecorator : DiagramLinkResolverToLinkDecorator
            connect diagramLinkResolver.toLinkDecorator to linkDecorator.fromDiagramLinkResolver;
        interface previewHostToDiagramLinkResolver : PreviewHostToDiagramLinkResolver
            connect previewHost.toDiagramLinkResolver to diagramLinkResolver.fromPreviewHost;
        interface previewHostToLinkDecorator : PreviewHostToLinkDecorator
            connect previewHost.toLinkDecorator to linkDecorator.fromPreviewHost;
    }
    #System part def MarkdownWebview {
        doc /* The preview script that draws the linked diagram inside the Markdown preview.
            Code: src/webview/markdown/**. */
        perform action drawPreview : RenderMarkdownDiagram;
        port embed : ~EmbedPort;
        port toDiagramWebview : CallPort;
        port toExtensionHost : CallPort;
    }
    part def MarkdownPreview {
        doc /* Subsystem 8, the Markdown preview: shows diagrams linked from Markdown files; writes nothing. */
        part plugin : MarkdownPlugin;
        part webview : MarkdownWebview;
        port toTypeScriptCore : ModelPort;
        port toDiagramWebview : CallPort;
        port toExtensionHost : CallPort;
        port vscodeApi : VsCodeApiPort;
        bind toTypeScriptCore = plugin.toTypeScriptCore;
        bind toDiagramWebview = webview.toDiagramWebview;
        bind toExtensionHost = plugin.toExtensionHost;
        bind toExtensionHost = webview.toExtensionHost;
        bind vscodeApi = plugin.vscodeApi;
        interface pluginToWebview : PluginToWebview
            connect plugin.embed to webview.embed;
    }

    /* ================= Subsystem 9: MCP server and bridge ================= */

    #System part def McpServer {
        doc /* Serves agent tools over MCP from the model server of the open workspace.
            Subcomponents (level 3): McpHttpServer, McpServerController, McpDiscoveryFile. The code is listed in each of them. */
        port mcp : ~McpHttpPort;
        port files : FilePort;
        part mcpHttpServer : StructureMcp::McpHttpServer;
        part mcpServerController : StructureMcp::McpServerController;
        part mcpDiscoveryFile : StructureMcp::McpDiscoveryFile;
        port fromChannels : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toSkills : CallPort;
        bind files = mcpDiscoveryFile.files;
        bind fromChannels = mcpHttpServer.fromChannels;
        bind fromChannels = mcpServerController.fromChannels;
        bind mcp = mcpHttpServer.mcp;
        bind toTypeScriptCore = mcpHttpServer.toTypeScriptCore;
        bind toSkills = mcpHttpServer.toSkills;
        interface mcpHttpServerToMcpDiscoveryFile : McpHttpServerToMcpDiscoveryFile
            connect mcpHttpServer.toMcpDiscoveryFile to mcpDiscoveryFile.fromMcpHttpServer;
        interface mcpServerControllerToMcpHttpServer : McpServerControllerToMcpHttpServer
            connect mcpServerController.toMcpHttpServer to mcpHttpServer.fromMcpServerController;
    }
    #System part def McpBridge {
        doc /* The stdio script an agent starts; it relays calls to the VS Code server of its workspace.
            Subcomponents (level 3): BridgeRelay, BridgeProcess. The code is listed in each of them. */
        port agent : ~McpStdioPort;
        port server : McpHttpPort;
        port files : FilePort;
        part bridgeRelay : StructureMcp::BridgeRelay;
        part bridgeProcess : StructureMcp::BridgeProcess;
        bind agent = bridgeProcess.agent;
        bind files = bridgeRelay.files;
        bind server = bridgeRelay.server;
        interface bridgeProcessToBridgeRelay : BridgeProcessToBridgeRelay
            connect bridgeProcess.toBridgeRelay to bridgeRelay.fromBridgeProcess;
    }
    #System part def AgentChannels {
        doc /* Registers the MCP server and the skills with agent clients, per the sysml.agent.channels setting.
            Subcomponents (level 3): ChannelPlanner, AgentIntegrationAdapter. The code is listed in each of them. */
        port vscodeApi : VsCodeApiPort;
        part channelPlanner : StructureMcp::ChannelPlanner;
        part agentIntegrationAdapter : StructureMcp::AgentIntegrationAdapter;
        port fromExtensionHost : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toServer : CallPort;
        bind fromExtensionHost = agentIntegrationAdapter.fromExtensionHost;
        bind fromExtensionHost = channelPlanner.fromExtensionHost;
        bind toTypeScriptCore = agentIntegrationAdapter.toTypeScriptCore;
        bind toTypeScriptCore = channelPlanner.toTypeScriptCore;
        bind toServer = agentIntegrationAdapter.toServer;
        bind vscodeApi = agentIntegrationAdapter.vscodeApi;
        interface agentIntegrationAdapterToChannelPlanner : AgentIntegrationAdapterToChannelPlanner
            connect agentIntegrationAdapter.toChannelPlanner to channelPlanner.fromAgentIntegrationAdapter;
    }
    #System part def AgentSkills {
        doc /* The skill texts bundled in the extension and the binary, installed by sysml skills.
            Code: src/skills/**. */
        perform action install : InstallAgentSkills;
        port fromServer : ~CallPort;
    }
    part def McpIntegration {
        doc /* Subsystem 9, MCP server and bridge: the way an AI agent reaches the model of the open workspace. */
        part server : McpServer;
        part bridge : McpBridge;
        part channels : AgentChannels;
        part skills : AgentSkills;
        port agent : ~McpStdioPort;
        port files : FilePort;
        port fromExtensionHost : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port vscodeApi : VsCodeApiPort;
        bind agent = bridge.agent;
        bind files = bridge.files;
        bind files = server.files;
        bind fromExtensionHost = channels.fromExtensionHost;
        bind toTypeScriptCore = channels.toTypeScriptCore;
        bind toTypeScriptCore = server.toTypeScriptCore;
        bind vscodeApi = channels.vscodeApi;
        interface bridgeToServer : BridgeToServer
            connect bridge.server to server.mcp;
        interface channelsToServer : ChannelsToServer
            connect channels.toServer to server.fromChannels;
        interface serverToSkills : ServerToSkills
            connect server.toSkills to skills.fromServer;
    }

    /* ================= Subsystem 10: build, test and release tooling ================= */

    #System part def Bundler {
        doc /* Builds the extension, the webviews, the MCP bridge and the Rust binaries; generates the parser, skills and manifest.
            Subcomponents (level 3): ExtensionBundler, SourceGenerators, CliPackager, TargetPackager. The code is listed in each of them. */
        part extensionBundler : StructureToolchain::ExtensionBundler;
        part sourceGenerators : StructureToolchain::SourceGenerators;
        part cliPackager : StructureToolchain::CliPackager;
        part targetPackager : StructureToolchain::TargetPackager;
        port fromCi : ~CliPort;
        port fromRelease : ~CliPort;
        port toTypeScriptCore : ModelPort;
        bind fromCi = extensionBundler.fromCi;
        bind fromCi = targetPackager.fromCi;
        bind fromRelease = extensionBundler.fromRelease;
        bind fromRelease = targetPackager.fromRelease;
        bind toTypeScriptCore = sourceGenerators.toTypeScriptCore;
    }
    #System part def ParserGate {
        doc /* Checks the parser against the vendored ANTLR grammar and the official example models, for the TypeScript and the Rust parser.
            Subcomponents (level 3): TsParserGate, RustParserGate, CoreComparison. The code is listed in each of them. */
        part tsParserGate : StructureToolchain::TsParserGate;
        part rustParserGate : StructureToolchain::RustParserGate;
        part coreComparison : StructureToolchain::CoreComparison;
        port cli : CliPort;
        port fromCi : ~CliPort;
        port toTypeScriptCore : ModelPort;
        port toExtensionHost : CallPort;
        port toRequirementsWebview : CallPort;
        bind cli = coreComparison.cli;
        bind cli = rustParserGate.cli;
        bind fromCi = coreComparison.fromCi;
        bind fromCi = rustParserGate.fromCi;
        bind fromCi = tsParserGate.fromCi;
        bind toTypeScriptCore = coreComparison.toTypeScriptCore;
        bind toTypeScriptCore = rustParserGate.toTypeScriptCore;
        bind toTypeScriptCore = tsParserGate.toTypeScriptCore;
        bind toExtensionHost = coreComparison.toExtensionHost;
        bind toExtensionHost = tsParserGate.toExtensionHost;
        bind toRequirementsWebview = coreComparison.toRequirementsWebview;
        interface rustParserGateToTsParserGate : RustParserGateToTsParserGate
            connect rustParserGate.toTsParserGate to tsParserGate.fromRustParserGate;
    }
    #System part def CiWorkflow {
        doc /* The pull request checks: type check, tests, cargo tests, parser gate, check of the architecture model and drift, deploy-branch-only guard, nightly core comparison.
            Subcomponents (level 3): PullRequestChecks, DeployBranchGuard, NightlyCompare. The code is listed in each of them.
            Performs RunCiChecks and RunNightlyCompare for the whole workflow: the scripts those workflows run belong to the leaves of ParserGate, Bundler and ReleaseWorkflow, so the two functions are traced to them from here and no leaf of this component owns a script. */
        perform action checks : RunCiChecks;
        perform action nightly : RunNightlyCompare;
        part pullRequestChecks : StructureToolchain::PullRequestChecks;
        part deployBranchGuard : StructureToolchain::DeployBranchGuard;
        part nightlyCompare : StructureToolchain::NightlyCompare;
        port cli : CliPort;
        port github : GitHubPort;
        port toBundler : CliPort;
        port toParserGate : CliPort;
        bind cli = pullRequestChecks.cli;
        bind github = deployBranchGuard.github;
        bind github = nightlyCompare.github;
        bind github = pullRequestChecks.github;
        bind toBundler = pullRequestChecks.toBundler;
        bind toParserGate = nightlyCompare.toParserGate;
        bind toParserGate = pullRequestChecks.toParserGate;
    }
    #System part def ReleaseWorkflow {
        doc /* On a version tag: builds the platform binaries and the VSIX, checks the package and publishes the GitHub release and the installer.
            Subcomponents (level 3): ReleaseBuild, VsixChecker, Installer. The code is listed in each of them.
            Performs PublishRelease for the whole workflow: the scripts it runs belong to the leaves of Bundler and GalleryPublisher, so the function is traced to them from here and ReleaseBuild owns only the workflow file. */
        perform action release : PublishRelease;
        part releaseBuild : StructureToolchain::ReleaseBuild;
        part vsixChecker : StructureToolchain::VsixChecker;
        part installer : StructureToolchain::Installer;
        port github : GitHubPort;
        port toBundler : CliPort;
        port toGallery : CliPort;
        bind github = releaseBuild.github;
        bind toBundler = releaseBuild.toBundler;
        bind toGallery = releaseBuild.toGallery;
    }
    #System part def GalleryPublisher {
        doc /* Builds the acceptance gallery and deploys it to GitHub Pages.
            Subcomponents (level 3): GalleryBuilder, GalleryAdder. The code is listed in each of them. */
        part galleryBuilder : StructureToolchain::GalleryBuilder;
        part galleryAdder : StructureToolchain::GalleryAdder;
        port fromRelease : ~CliPort;
        port github : GitHubPort;
        bind fromRelease = galleryBuilder.fromRelease;
        bind github = galleryBuilder.github;
        interface galleryAdderToGalleryBuilder : GalleryAdderToGalleryBuilder
            connect galleryAdder.toGalleryBuilder to galleryBuilder.fromGalleryAdder;
    }
    part def BuildToolchain {
        doc /* Subsystem 10, build, test and release tooling: not shipped to users. */
        part bundler : Bundler;
        part parserGate : ParserGate;
        part ci : CiWorkflow;
        part release : ReleaseWorkflow;
        part gallery : GalleryPublisher;
        port cli : CliPort;
        port github : GitHubPort;
        port toTypeScriptCore : ModelPort;
        port toExtensionHost : CallPort;
        port toRequirementsWebview : CallPort;
        bind cli = ci.cli;
        bind cli = parserGate.cli;
        bind github = ci.github;
        bind github = gallery.github;
        bind github = release.github;
        bind toTypeScriptCore = bundler.toTypeScriptCore;
        bind toTypeScriptCore = parserGate.toTypeScriptCore;
        bind toExtensionHost = parserGate.toExtensionHost;
        bind toRequirementsWebview = parserGate.toRequirementsWebview;
        interface ciToBundler : CiToBundler
            connect ci.toBundler to bundler.fromCi;
        interface releaseToBundler : ReleaseToBundler
            connect release.toBundler to bundler.fromRelease;
        interface ciToParserGate : CiToParserGate
            connect ci.toParserGate to parserGate.fromCi;
        interface releaseToGallery : ReleaseToGallery
            connect release.toGallery to gallery.fromRelease;
    }

    /* ================= Subsystem 11: TypeScript core (legacy, src/parser, src/model, src/edit, src/agent-tools) ================= */

    #System part def TsParser {
        doc /* The TypeScript copy of the parser (ANTLR4 generated parser, DFA snapshot and exact reference), used when sysml.core is typescript or compare. Must stay free of vscode.
            Code: src/parser/**. */
        perform action parseTs : ParseWithTypeScriptCore;
        port fromExtensionHost : ~ModelPort;
        port fromToolchain : ~ModelPort;
        port fromTsModelIndex : ~ModelPort;
    }
    #System part def TsModelIndex {
        doc /* The TypeScript copy of the model index: element tree, resolver, inherited members, behavior and variability helpers and the library cache. Must stay free of vscode.
            Code: src/model/**. */
        perform action indexTs : IndexModelTypeScript;
        port fromExtensionHost : ~ModelPort;
        port fromMarkdownPreview : ~ModelPort;
        port fromMcp : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromToolchain : ~ModelPort;
        port fromTsEditPlanner : ~ModelPort;
        port fromTsToolHandlers : ~ModelPort;
        port toTsParser : ModelPort;
    }
    #System part def TsEditPlanner {
        doc /* The TypeScript copy of the edit planner (rename, delete, insert, connect, requirements, behavior, find and replace and more). Must stay free of vscode.
            Code: src/edit/**. */
        perform action planTs : PlanEditTypeScript;
        port fromDiagramWebview : ~ModelPort;
        port fromExtensionHost : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromToolchain : ~ModelPort;
        port fromTsToolHandlers : ~ModelPort;
        port toTsModelIndex : ModelPort;
    }
    #System part def TsToolHandlers {
        doc /* The TypeScript copy of the tool handlers, transport-free, with the schema validator, output schemas, the UI-control tools and the tracker of what the user selected outside the diagram editor. Must stay free of vscode. The sysml_ui_* handlers here are served by UiDriver at run time.
            Code: src/agent-tools/**. */
        perform action serveTs : ServeToolsTypeScript;
        perform action getEditorContext : SysMLEditorMcp::sysml_get_editor_context;
        perform action uiCommand : SysMLEditorMcp::sysml_ui_command;
        perform action uiAnswer : SysMLEditorMcp::sysml_ui_answer;
        perform action uiState : SysMLEditorMcp::sysml_ui_state;
        perform action uiDiagram : SysMLEditorMcp::sysml_ui_diagram;
        perform action uiRequirements : SysMLEditorMcp::sysml_ui_requirements;
        perform action uiTree : SysMLEditorMcp::sysml_ui_tree;
        perform action uiScreenshot : SysMLEditorMcp::sysml_ui_screenshot;
        perform action uiHighlight : SysMLEditorMcp::sysml_ui_highlight;
        perform action uiWaitForUser : SysMLEditorMcp::sysml_ui_wait_for_user;
        port fromExtensionHost : ~ModelPort;
        port fromMcp : ~ModelPort;
        port fromToolchain : ~ModelPort;
        port toTsEditPlanner : ModelPort;
        port toTsModelIndex : ModelPort;
    }
    part def TypeScriptCore {
        doc /* Subsystem 11, the legacy TypeScript core (sysml.core set to typescript or compare): the parser, model index, edit planner and tool handlers that ship in the extension bundle, with no vscode import. It is the opt-in alternative to the Rust core (SysmlCore) and is removed in v0.13.0 (issue 514). Its code is in src/parser, src/model, src/edit and src/agent-tools; the extension host, the webviews, the MCP server and the build scripts import it directly, and the Rust components never do.
            Subcomponents (level 2): TsParser, TsModelIndex, TsEditPlanner, TsToolHandlers. The code is listed in each of them. */
        part tsParser : TsParser;
        part tsModelIndex : TsModelIndex;
        part tsEditPlanner : TsEditPlanner;
        part tsToolHandlers : TsToolHandlers;
        port fromDiagramWebview : ~ModelPort;
        port fromExtensionHost : ~ModelPort;
        port fromMarkdownPreview : ~ModelPort;
        port fromMcp : ~ModelPort;
        port fromRequirementsWebview : ~ModelPort;
        port fromToolchain : ~ModelPort;
        bind fromDiagramWebview = tsEditPlanner.fromDiagramWebview;
        bind fromExtensionHost = tsEditPlanner.fromExtensionHost;
        bind fromExtensionHost = tsModelIndex.fromExtensionHost;
        bind fromExtensionHost = tsParser.fromExtensionHost;
        bind fromExtensionHost = tsToolHandlers.fromExtensionHost;
        bind fromMarkdownPreview = tsModelIndex.fromMarkdownPreview;
        bind fromMcp = tsModelIndex.fromMcp;
        bind fromMcp = tsToolHandlers.fromMcp;
        bind fromRequirementsWebview = tsEditPlanner.fromRequirementsWebview;
        bind fromRequirementsWebview = tsModelIndex.fromRequirementsWebview;
        bind fromToolchain = tsEditPlanner.fromToolchain;
        bind fromToolchain = tsModelIndex.fromToolchain;
        bind fromToolchain = tsParser.fromToolchain;
        bind fromToolchain = tsToolHandlers.fromToolchain;
        interface tsEditPlannerToTsModelIndex : TsEditPlannerToTsModelIndex
            connect tsEditPlanner.toTsModelIndex to tsModelIndex.fromTsEditPlanner;
        interface tsModelIndexToTsParser : TsModelIndexToTsParser
            connect tsModelIndex.toTsParser to tsParser.fromTsModelIndex;
        interface tsToolHandlersToTsEditPlanner : TsToolHandlersToTsEditPlanner
            connect tsToolHandlers.toTsEditPlanner to tsEditPlanner.fromTsToolHandlers;
        interface tsToolHandlersToTsModelIndex : TsToolHandlersToTsModelIndex
            connect tsToolHandlers.toTsModelIndex to tsModelIndex.fromTsToolHandlers;
    }

    /* ================= Level 0: the system ================= */

    part def SysMLEditor {
        doc /* The whole product: eleven subsystems and the connections between processes. */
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
        part typeScriptCore : TypeScriptCore;
        port cliInvocation : ~CliPort;
        port files : FilePort;
        port github : GitHubPort;
        port mcpStdio : ~McpStdioPort;
        port vscodeApi : VsCodeApiPort;
        bind cliInvocation = cli.invocation;
        bind files = cli.files;
        bind files = extensionHost.files;
        bind files = languageServer.files;
        bind files = mcp.files;
        bind files = physicalModeler.files;
        bind github = toolchain.github;
        bind mcpStdio = cli.mcpStdio;
        bind mcpStdio = mcp.agent;
        bind vscodeApi = extensionHost.vscodeApi;
        bind vscodeApi = markdownPreview.vscodeApi;
        bind vscodeApi = mcp.vscodeApi;
        bind vscodeApi = requirementsWebview.vscodeApi;
        interface cliToCore : CliToCore
            connect cli.toCore to core.fromCli;
        interface cliToLanguageServer : CliToLanguageServer
            connect cli.server to languageServer.socket;
        interface cliToPhysicalModeler : CliToPhysicalModeler
            connect cli.physical to physicalModeler.invocation;
        interface toolchainToCli : ToolchainToCli
            connect toolchain.cli to cli.invocation;
        interface diagramWebviewToTypeScriptCore : DiagramWebviewToTypeScriptCore
            connect diagramWebview.toTypeScriptCore to typeScriptCore.fromDiagramWebview;
        interface extensionHostToTypeScriptCore : ExtensionHostToTypeScriptCore
            connect extensionHost.toTypeScriptCore to typeScriptCore.fromExtensionHost;
        interface languageServerToCore : LanguageServerToCore
            connect languageServer.toCore to core.fromLanguageServer;
        interface markdownPreviewToTypeScriptCore : MarkdownPreviewToTypeScriptCore
            connect markdownPreview.toTypeScriptCore to typeScriptCore.fromMarkdownPreview;
        interface mcpToTypeScriptCore : McpToTypeScriptCore
            connect mcp.toTypeScriptCore to typeScriptCore.fromMcp;
        interface physicalModelerToCore : PhysicalModelerToCore
            connect physicalModeler.toCore to core.fromPhysicalModeler;
        interface requirementsWebviewToTypeScriptCore : RequirementsWebviewToTypeScriptCore
            connect requirementsWebview.toTypeScriptCore to typeScriptCore.fromRequirementsWebview;
        interface toolchainToTypeScriptCore : ToolchainToTypeScriptCore
            connect toolchain.toTypeScriptCore to typeScriptCore.fromToolchain;
        interface extensionHostToDiagramWebview : ExtensionHostToDiagramWebview
            connect extensionHost.diagramView to diagramWebview.host;
        interface markdownPreviewToDiagramWebview : MarkdownPreviewToDiagramWebview
            connect markdownPreview.toDiagramWebview to diagramWebview.fromMarkdownPreview;
        interface extensionHostToLanguageServer : ExtensionHostToLanguageServer
            connect extensionHost.lsp to languageServer.lsp;
        interface markdownPreviewToExtensionHost : MarkdownPreviewToExtensionHost
            connect markdownPreview.toExtensionHost to extensionHost.fromMarkdownPreview;
        interface extensionHostToMcp : ExtensionHostToMcp
            connect extensionHost.toMcp to mcp.fromExtensionHost;
        interface requirementsWebviewToExtensionHost : RequirementsWebviewToExtensionHost
            connect requirementsWebview.toExtensionHost to extensionHost.fromRequirementsWebview;
        interface toolchainToExtensionHost : ToolchainToExtensionHost
            connect toolchain.toExtensionHost to extensionHost.fromToolchain;
        interface languageServerToPhysicalModeler : LanguageServerToPhysicalModeler
            connect languageServer.physical to physicalModeler.fromLanguageServer;
        interface toolchainToRequirementsWebview : ToolchainToRequirementsWebview
            connect toolchain.toRequirementsWebview to requirementsWebview.fromToolchain;
    }
}

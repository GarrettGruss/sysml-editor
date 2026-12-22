/* Structure of the SysmlCore: level 3 subcomponents, ports and their code. */
package StructureCore {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of SysmlCore and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- Parser ---- */
    #System part def Lexer {
        doc /* Lossless hand-written lexer: every byte of the input belongs to exactly one token, and the token kinds are generated from the vendored lexer grammar.
            Code: crates/sysml-core/src/{lexer,syntax_kind}.rs. */
        perform action tokenize : TokenizeSource;
        port fromCli : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromModelIndex : ~ModelPort;
        port fromSourceFormatter : ~ModelPort;
        port fromSyntaxTreeParser : ~ModelPort;
    }
    #System part def SyntaxTreeParser {
        doc /* Hand-written recursive-descent parser for the full KerML and SysML v2 grammar; builds the lossless concrete syntax tree in an arena. The grammar rules are grouped by area (names, declarations, expressions, members, behavior, requirements).
            Code: crates/sysml-core/src/cst.rs; crates/sysml-core/src/parser/mod.rs; crates/sysml-core/src/parser/grammar/**. */
        perform action parse : Parse;
        port fromCli : ~ModelPort;
        port fromDiagramSerializer : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromModelIndex : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        port fromSourceFormatter : ~ModelPort;
        port toLexer : ModelPort;
    }
    #System part def SourceFormatter {
        doc /* Crate root of sysml-core with the shared Position, Severity and Diagnostic types and the formatter format_text (layout rules, comments, safety check) and the placeholder format_stub, which sysml format still calls.
            Code: crates/sysml-core/src/lib.rs; crates/sysml-core/src/format/*.rs. */
        perform action format : FormatSource;
        port fromCli : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        port toLexer : ModelPort;
        port toManifestLoader : ModelPort;
        port toProjectArchive : ModelPort;
        port toSyntaxTreeParser : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }

    /* ---- ModelIndex ---- */
    #System part def ElementGraph {
        doc /* The element tree derived from the syntax tree: kind, names, qualified names, spans, features and relationships, with name helpers for quoting and unquoting.
            Code: crates/sysml-core/src/model/mod.rs; crates/sysml-core/src/model/names.rs. */
        perform action index : IndexModel;
        port fromCli : ~ModelPort;
        port fromDiagramSerializer : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromElementIds : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromModelNavigator : ~ModelPort;
        port fromModelQueryApi : ~ModelPort;
        port fromNameResolver : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        port fromRuleValidator : ~ModelPort;
        port fromToolHandlers : ~ModelPort;
        port fromWorkspaceEngine : ~ModelPort;
        port toParser : ModelPort;
    }
    #System part def NameResolver {
        doc /* SysML name lookup: scopes, imports, inheritance, aliases and feature chains, ported from the TypeScript resolver.
            Code: crates/sysml-core/src/resolve.rs. */
        perform action resolve : ResolveNames;
        port fromEditPlanner : ~ModelPort;
        port fromEditorAssist : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromModelNavigator : ~ModelPort;
        port fromRuleValidator : ~ModelPort;
        port fromToolHandlers : ~ModelPort;
        port fromWorkspaceEngine : ~ModelPort;
        port toElementGraph : ModelPort;
    }
    #System part def RuleValidator {
        doc /* Validation: syntax errors, unresolved names and the specification rules, reported as diagnostics with codes.
            Code: crates/sysml-core/src/validate.rs. */
        perform action validate : ValidateModel;
        port fromCli : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromModelQueryApi : ~ModelPort;
        port fromWorkspaceEngine : ~ModelPort;
        port toElementGraph : ModelPort;
        port toNameResolver : ModelPort;
        port toParser : ModelPort;
    }
    #System part def ModelNavigator {
        doc /* Navigation queries over a workspace: the element and reference at an offset, definition, references, prepare-rename and rename edits, document and workspace symbols.
            Code: crates/sysml-core/src/nav.rs. */
        perform action navigate : NavigateModel;
        port fromEditorAssist : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port toElementGraph : ModelPort;
        port toNameResolver : ModelPort;
        port toParser : ModelPort;
    }
    #System part def ModelQueryApi {
        doc /* The JSON model requests of the server without LSP types: documents, lazy tree by ID, element details and validate results, mapped to client URIs by the caller.
            Code: crates/sysml-core/src/model_api.rs. */
        perform action query : QueryModel;
        port fromLanguageServer : ~ModelPort;
        port fromToolHandlers : ~ModelPort;
        port toElementGraph : ModelPort;
        port toRuleValidator : ModelPort;
    }

    /* ---- ElementIds ---- */
    #System part def IdSidecarStore {
        doc /* Reads and writes .sysml/ids.json: ID to file, owner path, kind, ordinal and content hash, keys sorted, one element per line, with tombstones kept for 30 days.
            Code: crates/sysml-core/src/ids/sidecar.rs. */
        perform action persist : PersistElementIds;
        port fromIdReconciler : ~ModelPort;
        port fromLiveIdTable : ~ModelPort;
    }
    #System part def IdReconciler {
        doc /* Keeps element IDs stable across re-parses: matches old and new elements by owner path, name, kind and content hash, so rename and move keep the ID.
            Code: crates/sysml-core/src/ids/reconcile.rs. */
        perform action reconcile : ReconcileIds;
        port fromCli : ~ModelPort;
        port fromDiagramSerializer : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromLiveIdTable : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        port toIdSidecarStore : ModelPort;
        port toModelIndex : ModelPort;
    }
    #System part def LiveIdTable {
        doc /* The live ID table of a running server: the sidecar state plus the ID of every element, with lookups by ID and by element.
            Code: crates/sysml-core/src/ids/mod.rs; crates/sysml-core/src/ids/live.rs. */
        perform action track : TrackLiveIds;
        port fromCli : ~ModelPort;
        port fromDiagramSerializer : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        port toIdReconciler : ModelPort;
        port toIdSidecarStore : ModelPort;
        port toModelIndex : ModelPort;
    }

    /* ---- WorkspaceEngine ---- */
    #System part def WorkspaceIndex {
        doc /* The workspace index: the element trees of the open documents plus the standard library, with a revision counter and slots per document.
            Code: crates/sysml-core/src/workspace.rs. */
        perform action hold : HoldWorkspace;
        port fromCli : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromEditorAssist : ~ModelPort;
        port fromIncrementalEngine : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromLibrarySnapshot : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromParser : ~ModelPort;
        port fromToolHandlers : ~ModelPort;
        port toModelIndex : ModelPort;
    }
    #System part def IncrementalEngine {
        doc /* The incremental pipeline: current text and syntax errors per file, parallel cold load, re-parse of the changed file only and dependents validated at the then-current revision.
            Code: crates/sysml-core/src/engine.rs; crates/sysml-core/src/pipeline.rs. */
        perform action reparse : ReparseIncrementally;
        port fromLanguageServer : ~ModelPort;
        port fromParser : ~ModelPort;
        port fromProjectArchive : ~ModelPort;
        port toModelIndex : ModelPort;
        port toParseCache : ModelPort;
        port toWorkspaceIndex : ModelPort;
    }
    #System part def ParseCache {
        doc /* Per-file parse cache: the element tree and syntax errors of a workspace file, keyed by content, so unchanged files are not parsed again.
            Code: crates/sysml-core/src/cache.rs. */
        perform action cacheParsed : CacheParsedFiles;
        port fromIncrementalEngine : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromParser : ~ModelPort;
        port toLibrarySnapshot : ModelPort;
        port toModelIndex : ModelPort;
    }
    #System part def LibrarySnapshot {
        doc /* The embedded standard-library snapshot: the KerML, SysML and domain library trees encoded in binary at build time and decoded at start.
            Code: crates/sysml-core/src/snapshot.rs; crates/sysml-core/src/snapshot_codec.rs; crates/sysml-core/build.rs. */
        perform action loadLibrary : LoadStandardLibrary;
        port fromDiagramSerializer : ~ModelPort;
        port fromParseCache : ~ModelPort;
        port fromParser : ~ModelPort;
        port toModelIndex : ModelPort;
        port toWorkspaceIndex : ModelPort;
    }

    /* ---- EditPlanner ---- */
    #System part def PlanEngine {
        doc /* The planner core: ID-addressed operations in, a plan out (text edits, new files, diagram updates, affected IDs), with the byte-offset text helpers all planners share.
            Code: crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/text.rs. */
        perform action plan : PlanEdit;
        port fromBehaviorEditor : ~ModelPort;
        port fromCli : ~ModelPort;
        port fromConnectionEditor : ~ModelPort;
        port fromDeleteImpactAnalyzer : ~ModelPort;
        port fromDiagramSyncEditor : ~ModelPort;
        port fromFindReplaceEngine : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromManifestLoader : ~ModelPort;
        port fromMemberEditor : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromOperationBatch : ~ModelPort;
        port fromPackageExporter : ~ModelPort;
        port fromPropertyEditor : ~ModelPort;
        port fromRefactorEditor : ~ModelPort;
        port fromRequirementEditor : ~ModelPort;
        port fromToolHandlers : ~ModelPort;
        port fromVariabilityEditor : ~ModelPort;
        port toElementIds : ModelPort;
        port toModelIndex : ModelPort;
        port toParser : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def OperationBatch {
        doc /* Runs many tool operations as one all-or-nothing transaction over one snapshot, for sysml apply --ops and sysml/applyOps.
            Code: crates/sysml-core/src/apply.rs. */
        perform action runBatch : RunOperationBatch;
        port fromCli : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port toElementIds : ModelPort;
        port toPlanEngine : ModelPort;
    }
    #System part def MemberEditor {
        doc /* Plans for members: create an element from parts, add a member with a resolved type and import, insert, move, nest by drop, duplicate and delete with impact.
            Code: crates/sysml-core/src/edit/{add_element,add_member,insert,move_member,nest,delete,duplicate}.rs. */
        perform action member : PlanMemberChange;
        port fromBehaviorEditor : ~ModelPort;
        port fromPackageExporter : ~ModelPort;
        port fromRequirementEditor : ~ModelPort;
        port fromVariabilityEditor : ~ModelPort;
        port toConnectionEditor : ModelPort;
        port toDiagramSyncEditor : ModelPort;
        port toModelIndex : ModelPort;
        port toParser : ModelPort;
        port toPlanEngine : ModelPort;
        port toPropertyEditor : ModelPort;
        port toRefactorEditor : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def RefactorEditor {
        doc /* Plans for references: rename with every reference, reference scanning and writing with imports, repair of kinds and references, redefinition, specialization and set type.
            Code: crates/sysml-core/src/edit/{rename,refs,refscan,repair,redefine,specialize,settype}.rs. */
        perform action rename : PlanRename;
        port fromBehaviorEditor : ~ModelPort;
        port fromConnectionEditor : ~ModelPort;
        port fromDeleteImpactAnalyzer : ~ModelPort;
        port fromDiagramSyncEditor : ~ModelPort;
        port fromFindReplaceEngine : ~ModelPort;
        port fromMemberEditor : ~ModelPort;
        port fromPackageExporter : ~ModelPort;
        port fromPropertyEditor : ~ModelPort;
        port fromRequirementEditor : ~ModelPort;
        port fromToolHandlers : ~ModelPort;
        port fromVariabilityEditor : ~ModelPort;
        port toModelIndex : ModelPort;
        port toParser : ModelPort;
        port toPlanEngine : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def PropertyEditor {
        doc /* Plans for the properties of one element: short name, multiplicity, direction, declaration layout, comment and doc bodies, shorthand header forms, expressions and metadata tags.
            Code: crates/sysml-core/src/edit/{props,decl,comment,direction,shorthand,expression,tagging}.rs. */
        perform action property : PlanPropertyChange;
        port fromConnectionEditor : ~ModelPort;
        port fromDeleteImpactAnalyzer : ~ModelPort;
        port fromFindReplaceEngine : ~ModelPort;
        port fromMemberEditor : ~ModelPort;
        port fromPackageExporter : ~ModelPort;
        port fromRequirementEditor : ~ModelPort;
        port toModelIndex : ModelPort;
        port toParser : ModelPort;
        port toPlanEngine : ModelPort;
        port toRefactorEditor : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def ConnectionEditor {
        doc /* Plans for connectors and relationship statements (connect, interface, flow, bind) and the one table of valid relationship kinds for a pair of elements.
            Code: crates/sysml-core/src/edit/{connect,kinds}.rs. */
        perform action connectionPlan : PlanConnection;
        port fromBehaviorEditor : ~ModelPort;
        port fromMemberEditor : ~ModelPort;
        port fromRequirementEditor : ~ModelPort;
        port fromVariabilityEditor : ~ModelPort;
        port toModelIndex : ModelPort;
        port toPlanEngine : ModelPort;
        port toPropertyEditor : ModelPort;
        port toRefactorEditor : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def BehaviorEditor {
        doc /* Plans for behavior: successions, transitions, states, actions and control nodes, and the use case include members.
            Code: crates/sysml-core/src/edit/{behavior,behavior_model,use_case}.rs. */
        perform action behavior : PlanBehaviorEdit;
        port fromToolHandlers : ~ModelPort;
        port toConnectionEditor : ModelPort;
        port toMemberEditor : ModelPort;
        port toModelIndex : ModelPort;
        port toParser : ModelPort;
        port toPlanEngine : ModelPort;
        port toRefactorEditor : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def RequirementEditor {
        doc /* Plans of the requirements editor: requirement and section creation, move, numbering gaps, and the parts of a requirement such as require constraint.
            Code: crates/sysml-core/src/edit/{requirements,requirement_parts}.rs. */
        perform action requirementPlan : PlanRequirementEdit;
        port toConnectionEditor : ModelPort;
        port toMemberEditor : ModelPort;
        port toModelIndex : ModelPort;
        port toPlanEngine : ModelPort;
        port toPropertyEditor : ModelPort;
        port toRefactorEditor : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def VariabilityEditor {
        doc /* Plans for variability: variation points, variants, their visibility and the configurations that choose them.
            Code: crates/sysml-core/src/edit/variability.rs. */
        perform action variability : PlanVariabilityEdit;
        port toConnectionEditor : ModelPort;
        port toMemberEditor : ModelPort;
        port toModelIndex : ModelPort;
        port toPlanEngine : ModelPort;
        port toRefactorEditor : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def DiagramSyncEditor {
        doc /* Keeps diagram files in step with model edits: rename, move and delete rewrite the diagram references in the same plan.
            Code: crates/sysml-core/src/edit/diagrams.rs. */
        perform action syncDiagrams : SyncDiagramsWithEdit;
        port fromFindReplaceEngine : ~ModelPort;
        port fromMemberEditor : ~ModelPort;
        port fromPackageExporter : ~ModelPort;
        port toDiagramSerializer : ModelPort;
        port toModelIndex : ModelPort;
        port toPlanEngine : ModelPort;
        port toRefactorEditor : ModelPort;
    }
    #System part def DeleteImpactAnalyzer {
        doc /* Reports what deleting or renaming an element would change, before it is done: references, diagrams and members.
            Code: crates/sysml-core/src/edit/delete_impact.rs. */
        perform action impact : AnalyzeImpact;
        port toModelIndex : ModelPort;
        port toPlanEngine : ModelPort;
        port toPropertyEditor : ModelPort;
        port toRefactorEditor : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def FindReplaceEngine {
        doc /* Find and replace over element names and documentation: a preview of the planned changes and one plan that applies them.
            Code: crates/sysml-core/src/edit/find_replace.rs. */
        perform action findReplace : FindReplace;
        port toDiagramSyncEditor : ModelPort;
        port toModelIndex : ModelPort;
        port toPlanEngine : ModelPort;
        port toPropertyEditor : ModelPort;
        port toRefactorEditor : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def PackageExporter {
        doc /* Moves a package into its own file, rewrites the imports, and supports the import wizard.
            Code: crates/sysml-core/src/edit/export_package.rs. */
        perform action exportPackage : ExportPackage;
        port toDiagramSyncEditor : ModelPort;
        port toMemberEditor : ModelPort;
        port toModelIndex : ModelPort;
        port toPlanEngine : ModelPort;
        port toPropertyEditor : ModelPort;
        port toRefactorEditor : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }

    /* ---- DiagramSerializer ---- */
    #System part def DiagramFileCodec {
        doc /* Reads and writes .sysmld diagram files, versions 1 (qualified names) and 2 (stable IDs), and refreshes their element references against the ID table.
            Code: crates/sysml-core/src/diagram/mod.rs. */
        perform action serialize : SerializeDiagram;
        port fromCli : ~ModelPort;
        port fromEditPlanner : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port toDiagramMigrator : ModelPort;
    }
    #System part def DiagramMigrator {
        doc /* Upgrades a version 1 diagram to version 2 and recovers stale references by hint and locator.
            Code: crates/sysml-core/src/diagram/migrate.rs. */
        perform action migrate : MigrateDiagram;
        port fromDiagramFileCodec : ~ModelPort;
        port toElementIds : ModelPort;
        port toModelIndex : ModelPort;
        port toParser : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }

    /* ---- ToolHandlers ---- */
    #System part def ToolDispatcher {
        doc /* The tool registry: finds the handler of a tool call, runs it on a model service over the workspace, wraps write tools so they return their plan next to the result, and serves the usage guides.
            Code: crates/sysml-core/src/tools/{mod,service,write,guide_tool}.rs. */
        perform action serve : ServeTools;
        perform action guide : SysMLEditorMcp::sysml_guide;
        perform action deleteElement : SysMLEditorMcp::sysml_delete_element;
        perform action renameElement : SysMLEditorMcp::sysml_rename_element;
        perform action setVisibility : SysMLEditorMcp::sysml_set_visibility;
        port fromCli : ~ModelPort;
        port fromDiagramToolHandlers : ~ModelPort;
        port fromEditToolHandlers : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromModelChecker : ~ModelPort;
        port fromReadToolHandlers : ~ModelPort;
        port fromRequirementsToolHandlers : ~ModelPort;
        port toDodafToolHandlers : ModelPort;
        port toEditPlanner : ModelPort;
        port toModelIndex : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def ToolInputValidator {
        doc /* Validates tool inputs against the JSON Schema subset of schemas/mcp-tools.schema.json before a handler runs.
            Code: crates/sysml-core/src/tools/schema.rs. */
        perform action validateInput : ValidateToolInput;
    }
    #System part def ReadToolHandlers {
        doc /* The read tools: list files, element tree, element details, validate, related elements, relationship kinds and delete impact.
            Code: crates/sysml-core/src/tools/read.rs. */
        perform action serveRead : ServeReadTools;
        perform action listRelationshipKinds : ListRelationshipKinds;
        perform action listFiles : SysMLEditorMcp::sysml_list_files;
        perform action getElementTree : SysMLEditorMcp::sysml_get_element_tree;
        perform action getElement : SysMLEditorMcp::sysml_get_element;
        perform action validate : SysMLEditorMcp::sysml_validate;
        perform action deleteImpact : SysMLEditorMcp::sysml_delete_impact;
        perform action relatedElements : SysMLEditorMcp::sysml_related_elements;
        perform action relationshipKinds : SysMLEditorMcp::sysml_relationship_kinds;
        port toEditPlanner : ModelPort;
        port toModelIndex : ModelPort;
        port toToolDispatcher : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def EditToolHandlers {
        doc /* The structural write tools: create, set properties, relationships, transitions, repair, redefine, find and replace, export package, state, variation, expression and use case members.
            Code: crates/sysml-core/src/tools/{edit_tools,package_tools,behavior_tools}.rs. */
        perform action serveEdit : ServeEditTools;
        perform action createElement : SysMLEditorMcp::sysml_create_element;
        perform action setElementProperties : SysMLEditorMcp::sysml_set_element_properties;
        perform action createRelationship : SysMLEditorMcp::sysml_create_relationship;
        perform action setTransition : SysMLEditorMcp::sysml_set_transition;
        perform action repairElement : SysMLEditorMcp::sysml_repair_element;
        perform action redefineFeature : SysMLEditorMcp::sysml_redefine_feature;
        perform action findReplace : SysMLEditorMcp::sysml_find_replace;
        perform action duplicateElement : SysMLEditorMcp::sysml_duplicate_element;
        perform action exportPackage : SysMLEditorMcp::sysml_export_package;
        perform action stateAction : SysMLEditorMcp::sysml_state_action;
        perform action addCaseMember : SysMLEditorMcp::sysml_add_case_member;
        perform action createVariation : SysMLEditorMcp::sysml_create_variation;
        perform action setVariant : SysMLEditorMcp::sysml_set_variant;
        perform action setExpression : SysMLEditorMcp::sysml_set_expression;
        perform action requirementPart : SysMLEditorMcp::sysml_requirement_part;
        port fromRequirementsToolHandlers : ~ModelPort;
        port toEditPlanner : ModelPort;
        port toModelIndex : ModelPort;
        port toToolDispatcher : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def DiagramToolHandlers {
        doc /* The diagram tools: list, read, create, add, remove, layout, aspect, view, member visibility and where an element is shown, with the diagram view model they need, including the derived allocate lines for allocation records (the record parser and the glob matcher it shares with sysml-physical).
            Code: crates/sysml-core/src/tools/{diagram_tools,diagram_model}.rs; crates/sysml-core/src/alloc_record.rs. */
        perform action serveDiagram : ServeDiagramTools;
        perform action findUsages : FindDiagramUsages;
        perform action shownIn : SysMLEditorMcp::sysml_shown_in;
        perform action listDiagrams : SysMLEditorMcp::sysml_list_diagrams;
        perform action readDiagram : SysMLEditorMcp::sysml_read_diagram;
        perform action createDiagram : SysMLEditorMcp::sysml_create_diagram;
        perform action addToDiagram : SysMLEditorMcp::sysml_add_to_diagram;
        perform action removeFromDiagram : SysMLEditorMcp::sysml_remove_from_diagram;
        perform action layoutDiagram : SysMLEditorMcp::sysml_layout_diagram;
        perform action applyDiagramAspect : SysMLEditorMcp::sysml_apply_diagram_aspect;
        perform action showHideDiagramMembers : SysMLEditorMcp::sysml_show_hide_diagram_members;
        perform action diagramView : SysMLEditorMcp::sysml_diagram_view;
        port fromDodafToolHandlers : ~ModelPort;
        port toEditPlanner : ModelPort;
        port toModelIndex : ModelPort;
        port toToolDispatcher : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def RequirementsToolHandlers {
        doc /* The requirements tools: read a package as a specification document, create requirements and requirement parts, read the verification matrix, over the requirements model.
            Code: crates/sysml-core/src/tools/{requirements_tools,requirements_model}.rs. */
        perform action serveRequirements : ServeRequirementsTools;
        perform action readRequirementsDocument : SysMLEditorMcp::sysml_read_requirements_document;
        perform action createRequirement : SysMLEditorMcp::sysml_create_requirement;
        perform action readVerificationMatrix : SysMLEditorMcp::sysml_read_verification_matrix;
        port toEditPlanner : ModelPort;
        port toEditToolHandlers : ModelPort;
        port toModelIndex : ModelPort;
        port toToolDispatcher : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }
    #System part def DodafToolHandlers {
        doc /* The Rust side of sysml_dodaf_generate: the library copy, the plan checks, view generation and the DoDAF tables, ported from src/dodaf; the TypeScript side is DodafGenerator in the extension host.
            Code: crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs. */
        perform action generateNative : GenerateDoDAFNative;
        perform action dodafGenerate : SysMLEditorMcp::sysml_dodaf_generate;
        port fromToolDispatcher : ~ModelPort;
        port toDiagramToolHandlers : ModelPort;
        port toEditPlanner : ModelPort;
        port toModelIndex : ModelPort;
        port toWorkspaceEngine : ModelPort;
    }

    /* ---- ManifestLoader ---- */
    #System part def ManifestParser {
        doc /* Parses and validates sysml.toml: project, scope, dependencies, library and physical tables, unknown keys as warnings, and the table of bundled libraries.
            Code: crates/sysml-core/src/manifest.rs. */
        perform action parseManifest : ParseManifest;
        port fromCli : ~ModelPort;
        port fromDependencyResolver : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromLockFileManager : ~ModelPort;
        port fromParser : ~ModelPort;
        port fromPhysicalModeler : ~ModelPort;
        port fromProjectArchive : ~ModelPort;
        port fromProjectScope : ~ModelPort;
    }
    #System part def LockFileManager {
        doc /* Writes and reads sysml.lock with SHA-256 package hashes and reports lock-stale when the lock no longer matches.
            Code: crates/sysml-core/src/lock.rs. */
        perform action writeLock : WriteLockFile;
        port fromCli : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromParser : ~ModelPort;
        port fromProjectArchive : ~ModelPort;
        port toDependencyResolver : ModelPort;
        port toManifestParser : ModelPort;
        port toProjectScope : ModelPort;
    }
    #System part def DependencyResolver {
        doc /* Resolves each dependency from a path, a library folder or a bundled project and collects the dependency files.
            Code: crates/sysml-core/src/resolver.rs; crates/sysml-core/src/dependencies.rs. */
        perform action resolve : ResolveDependencies;
        port fromCli : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromLockFileManager : ~ModelPort;
        port fromParser : ~ModelPort;
        port toEditPlanner : ModelPort;
        port toManifestParser : ModelPort;
        port toProjectScope : ModelPort;
    }
    #System part def ProjectScope {
        doc /* Project discovery and scope: the nearest sysml.toml upward, the files its include and exclude globs select, and project creation by init.
            Code: crates/sysml-core/src/project.rs. */
        perform action load : LoadProject;
        perform action init : InitProject;
        port fromCli : ~ModelPort;
        port fromDependencyResolver : ~ModelPort;
        port fromLanguageServer : ~ModelPort;
        port fromLockFileManager : ~ModelPort;
        port fromParser : ~ModelPort;
        port fromProjectArchive : ~ModelPort;
        port toManifestParser : ModelPort;
    }

}

package RustCoreStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnRustCore::*;
    private import RustCoreEditStructure::*;
    private import InnerRustCore::*;
    doc /* The parts of RustCore: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def RustCore {
        doc /* The Rust library that holds everything about SysML text: it reads text into a syntax tree, keeps the model of all files, checks it, plans edits as text changes, formats, reads project manifests, handles diagram files and runs the agent tools. It reads the model, manifest and diagram files of a workspace itself and writes sysml.lock, the ID file and migrated diagram files. It has no user interface and knows nothing of VS Code or the language server protocol. */
        part syntax : Syntax;
        part model : Model;
        part 'analysis' : Analysis;
        part project : Project;
        part diagrams : Diagrams;
        part editPlanner : EditPlanner;
        part toolHandlers : ToolHandlers;
        part api : Api;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        port bridgeCoreCalls : ~BridgeCoreCallsPort;
        port agentGuideEmbedding : AgentGuideEmbeddingPort;
        bind agentGuideEmbedding = toolHandlers.agentGuideEmbedding;
        bind fileAccessRustCore = model.fileAccessRustCore;
        bind fileAccessRustCore = project.fileAccessRustCore;
        bind fileAccessRustCore = diagrams.fileAccessRustCore;
        bind fileAccessRustCore = toolHandlers.fileAccessRustCore;
        bind cliCoreCalls = api.cliCoreCalls;
        bind serverCoreCalls = api.serverCoreCalls;
        bind physicalCoreCalls = model.physicalCoreCalls;
        bind bridgeCoreCalls = toolHandlers.bridgeCoreCalls;
        bind cliCoreCalls = toolHandlers.cliCoreCalls;
        bind cliCoreCalls = syntax.cliCoreCalls;
        bind cliCoreCalls = model.cliCoreCalls;
        bind cliCoreCalls = 'analysis'.cliCoreCalls;
        bind cliCoreCalls = editPlanner.cliCoreCalls;
        bind cliCoreCalls = project.cliCoreCalls;
        bind cliCoreCalls = diagrams.cliCoreCalls;
        bind serverCoreCalls = editPlanner.serverCoreCalls;
        bind serverCoreCalls = toolHandlers.serverCoreCalls;
        bind serverCoreCalls = model.serverCoreCalls;
        bind serverCoreCalls = 'analysis'.serverCoreCalls;
        bind serverCoreCalls = project.serverCoreCalls;
        bind serverCoreCalls = diagrams.serverCoreCalls;
        bind serverCoreCalls = syntax.serverCoreCalls;
        bind bridgeCoreCalls = editPlanner.bridgeCoreCalls;
        bind bridgeCoreCalls = model.bridgeCoreCalls;
        bind bridgeCoreCalls = diagrams.bridgeCoreCalls;
        bind physicalCoreCalls = syntax.physicalCoreCalls;
        bind physicalCoreCalls = api.physicalCoreCalls;
        bind physicalCoreCalls = diagrams.physicalCoreCalls;
        bind physicalCoreCalls = project.physicalCoreCalls;
        interface modelSyntaxCalls : ModelSyntaxCalls connect model.modelSyntaxCalls to syntax.modelSyntaxCalls;
        interface analysisSyntaxCalls : AnalysisSyntaxCalls connect 'analysis'.analysisSyntaxCalls to syntax.analysisSyntaxCalls;
        interface diagramsSyntaxCalls : DiagramsSyntaxCalls connect diagrams.diagramsSyntaxCalls to syntax.diagramsSyntaxCalls;
        interface analysisModelCalls : AnalysisModelCalls connect 'analysis'.analysisModelCalls to model.analysisModelCalls;
        interface diagramsModelCalls : DiagramsModelCalls connect diagrams.diagramsModelCalls to model.diagramsModelCalls;
        interface projectModelCalls : ProjectModelCalls connect project.projectModelCalls to model.projectModelCalls;
        interface diagramsAnalysisCalls : DiagramsAnalysisCalls connect diagrams.diagramsAnalysisCalls to 'analysis'.diagramsAnalysisCalls;
        interface editPlannerModelCalls : EditPlannerModelCalls connect editPlanner.editPlannerModelCalls to model.editPlannerModelCalls;
        interface editPlannerSyntaxCalls : EditPlannerSyntaxCalls connect editPlanner.editPlannerSyntaxCalls to syntax.editPlannerSyntaxCalls;
        interface analysisEditPlannerCalls : AnalysisEditPlannerCalls connect 'analysis'.analysisEditPlannerCalls to editPlanner.analysisEditPlannerCalls;
        interface editPlannerDiagramsCalls : EditPlannerDiagramsCalls connect editPlanner.editPlannerDiagramsCalls to diagrams.editPlannerDiagramsCalls;
        interface projectEditPlannerCalls : ProjectEditPlannerCalls connect project.projectEditPlannerCalls to editPlanner.projectEditPlannerCalls;
        interface toolHandlersEditPlannerCalls : ToolHandlersEditPlannerCalls connect toolHandlers.toolHandlersEditPlannerCalls to editPlanner.toolHandlersEditPlannerCalls;
        interface apiEditPlannerCalls : ApiEditPlannerCalls connect api.apiEditPlannerCalls to editPlanner.apiEditPlannerCalls;
        interface toolHandlersApiCalls : ToolHandlersApiCalls connect toolHandlers.toolHandlersApiCalls to api.toolHandlersApiCalls;
        interface toolHandlersAnalysisCalls : ToolHandlersAnalysisCalls connect toolHandlers.toolHandlersAnalysisCalls to 'analysis'.toolHandlersAnalysisCalls;
        interface toolHandlersDiagramsCalls : ToolHandlersDiagramsCalls connect toolHandlers.toolHandlersDiagramsCalls to diagrams.toolHandlersDiagramsCalls;
        interface toolHandlersModelCalls : ToolHandlersModelCalls connect toolHandlers.toolHandlersModelCalls to model.toolHandlersModelCalls;
        interface apiAnalysisCalls : ApiAnalysisCalls connect api.apiAnalysisCalls to 'analysis'.apiAnalysisCalls;
        interface apiModelCalls : ApiModelCalls connect api.apiModelCalls to model.apiModelCalls;
        interface projectApiCalls : ProjectApiCalls connect project.projectApiCalls to api.projectApiCalls;
    }

    #Component part def Syntax {
        doc /* Turns SysML and KerML text into a lossless syntax tree and lays text out again in one style. */
        part lexer : Lexer;
        part parser : Parser;
        part formatter : Formatter;
        port modelSyntaxCalls : ~ModelSyntaxCallsPort;
        bind modelSyntaxCalls = parser.modelSyntaxCalls;
        port analysisSyntaxCalls : ~AnalysisSyntaxCallsPort;
        bind analysisSyntaxCalls = parser.analysisSyntaxCalls;
        port diagramsSyntaxCalls : ~DiagramsSyntaxCallsPort;
        bind diagramsSyntaxCalls = parser.diagramsSyntaxCalls;
        port editPlannerSyntaxCalls : ~EditPlannerSyntaxCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        bind editPlannerSyntaxCalls = lexer.editPlannerSyntaxCalls;
        bind cliCoreCalls = parser.cliCoreCalls;
        bind cliCoreCalls = formatter.cliCoreCalls;
        bind serverCoreCalls = parser.serverCoreCalls;
        bind serverCoreCalls = formatter.serverCoreCalls;
        bind physicalCoreCalls = parser.physicalCoreCalls;
        bind editPlannerSyntaxCalls = parser.editPlannerSyntaxCalls;
        bind editPlannerSyntaxCalls = formatter.editPlannerSyntaxCalls;
        bind modelSyntaxCalls = lexer.modelSyntaxCalls;
        interface formatterLexerCalls : FormatterLexerCalls connect formatter.formatterLexerCalls to lexer.formatterLexerCalls;
        interface parserLexerCalls : ParserLexerCalls connect parser.parserLexerCalls to lexer.parserLexerCalls;
        interface formatterParserCalls : FormatterParserCalls connect formatter.formatterParserCalls to parser.formatterParserCalls;
    }

    #Leaf part def Lexer {
        doc /* Splits text into tokens without losing a byte and keeps them in the syntax tree that can rebuild the text exactly. */
        port editPlannerSyntaxCalls : ~EditPlannerSyntaxCallsPort;
        port formatterLexerCalls : ~FormatterLexerCallsPort;
        port parserLexerCalls : ~ParserLexerCallsPort;
        port modelSyntaxCalls : ~ModelSyntaxCallsPort;
        @Owns { glob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
        perform action tokenizeSource : Reading::TokenizeSource;
        perform action buildSyntaxTree : Reading::BuildSyntaxTree;
    }

    #Leaf part def Parser {
        doc /* Reads the full SysML v2 and KerML grammar by recursive descent and builds the syntax tree, reporting syntax errors. */
        port modelSyntaxCalls : ~ModelSyntaxCallsPort;
        port analysisSyntaxCalls : ~AnalysisSyntaxCallsPort;
        port diagramsSyntaxCalls : ~DiagramsSyntaxCallsPort;
        port parserLexerCalls : ParserLexerCallsPort;
        port formatterParserCalls : ~FormatterParserCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        port editPlannerSyntaxCalls : ~EditPlannerSyntaxCallsPort;
        @Owns { glob = "crates/sysml-core/src/parser/**"; }
        perform action parseSource : Reading::ParseSource;
        perform action recoverFromSyntaxErrors : Reading::RecoverFromSyntaxErrors;
    }

    #Leaf part def Formatter {
        doc /* Lays out whole SysML or KerML texts in one style (spacing, indent, one member per line) while keeping every token, comment and quoted name; it refuses a text with syntax errors. */
        port formatterLexerCalls : FormatterLexerCallsPort;
        port formatterParserCalls : FormatterParserCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port editPlannerSyntaxCalls : ~EditPlannerSyntaxCallsPort;
        @Owns { glob = "crates/sysml-core/src/format/**"; }
        perform action formatDocument : Formatting::FormatDocument;
        perform action verifyFormatResult : Formatting::VerifyFormatResult;
    }

    #Component part def Model {
        doc /* Builds the element model from the syntax tree, resolves names, indexes every file and keeps element IDs stable. */
        part elementModel : ElementModel;
        part nameResolution : NameResolution;
        part workspaceIndex : WorkspaceIndex;
        part librarySnapshot : LibrarySnapshot;
        part elementIds : ElementIds;
        port modelSyntaxCalls : ModelSyntaxCallsPort;
        bind modelSyntaxCalls = workspaceIndex.modelSyntaxCalls;
        port analysisModelCalls : ~AnalysisModelCallsPort;
        bind analysisModelCalls = workspaceIndex.analysisModelCalls;
        port diagramsModelCalls : ~DiagramsModelCallsPort;
        bind diagramsModelCalls = elementIds.diagramsModelCalls;
        port projectModelCalls : ~ProjectModelCallsPort;
        bind projectModelCalls = workspaceIndex.projectModelCalls;
        port editPlannerModelCalls : ~EditPlannerModelCallsPort;
        bind editPlannerModelCalls = workspaceIndex.editPlannerModelCalls;
        port toolHandlersModelCalls : ~ToolHandlersModelCallsPort;
        bind toolHandlersModelCalls = workspaceIndex.toolHandlersModelCalls;
        port apiModelCalls : ~ApiModelCallsPort;
        bind apiModelCalls = elementIds.apiModelCalls;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        bind fileAccessRustCore = workspaceIndex.fileAccessRustCore;
        bind fileAccessRustCore = elementIds.fileAccessRustCore;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port bridgeCoreCalls : ~BridgeCoreCallsPort;
        bind physicalCoreCalls = elementIds.physicalCoreCalls;
        bind cliCoreCalls = elementModel.cliCoreCalls;
        bind cliCoreCalls = elementIds.cliCoreCalls;
        bind serverCoreCalls = workspaceIndex.serverCoreCalls;
        bind serverCoreCalls = librarySnapshot.serverCoreCalls;
        bind serverCoreCalls = elementIds.serverCoreCalls;
        bind bridgeCoreCalls = elementIds.bridgeCoreCalls;
        bind physicalCoreCalls = elementModel.physicalCoreCalls;
        bind physicalCoreCalls = nameResolution.physicalCoreCalls;
        bind physicalCoreCalls = workspaceIndex.physicalCoreCalls;
        bind editPlannerModelCalls = elementModel.editPlannerModelCalls;
        bind editPlannerModelCalls = nameResolution.editPlannerModelCalls;
        bind editPlannerModelCalls = elementIds.editPlannerModelCalls;
        bind toolHandlersModelCalls = elementModel.toolHandlersModelCalls;
        bind toolHandlersModelCalls = nameResolution.toolHandlersModelCalls;
        bind apiModelCalls = elementModel.apiModelCalls;
        bind apiModelCalls = workspaceIndex.apiModelCalls;
        bind modelSyntaxCalls = elementModel.modelSyntaxCalls;
        bind modelSyntaxCalls = librarySnapshot.modelSyntaxCalls;
        bind analysisModelCalls = elementModel.analysisModelCalls;
        bind diagramsModelCalls = elementModel.diagramsModelCalls;
        bind analysisModelCalls = nameResolution.analysisModelCalls;
        bind diagramsModelCalls = librarySnapshot.diagramsModelCalls;
        bind analysisModelCalls = elementIds.analysisModelCalls;
        interface elementIdsElementModelCalls : ElementIdsElementModelCalls connect elementIds.elementIdsElementModelCalls to elementModel.elementIdsElementModelCalls;
        interface librarySnapshotElementModelCalls : LibrarySnapshotElementModelCalls connect librarySnapshot.librarySnapshotElementModelCalls to elementModel.librarySnapshotElementModelCalls;
        interface nameResolutionElementModelCalls : NameResolutionElementModelCalls connect nameResolution.nameResolutionElementModelCalls to elementModel.nameResolutionElementModelCalls;
        interface workspaceIndexElementModelCalls : WorkspaceIndexElementModelCalls connect workspaceIndex.workspaceIndexElementModelCalls to elementModel.workspaceIndexElementModelCalls;
        interface nameResolutionWorkspaceIndexCalls : NameResolutionWorkspaceIndexCalls connect nameResolution.nameResolutionWorkspaceIndexCalls to workspaceIndex.nameResolutionWorkspaceIndexCalls;
        interface workspaceIndexLibrarySnapshotCalls : WorkspaceIndexLibrarySnapshotCalls connect workspaceIndex.workspaceIndexLibrarySnapshotCalls to librarySnapshot.workspaceIndexLibrarySnapshotCalls;
    }

    #Leaf part def ElementModel {
        doc /* The tree of named elements (kind, names, qualified names, owner, children, unresolved relationship targets) derived from the syntax tree. */
        port elementIdsElementModelCalls : ~ElementIdsElementModelCallsPort;
        port librarySnapshotElementModelCalls : ~LibrarySnapshotElementModelCallsPort;
        port nameResolutionElementModelCalls : ~NameResolutionElementModelCallsPort;
        port workspaceIndexElementModelCalls : ~WorkspaceIndexElementModelCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        port editPlannerModelCalls : ~EditPlannerModelCallsPort;
        port toolHandlersModelCalls : ~ToolHandlersModelCallsPort;
        port apiModelCalls : ~ApiModelCallsPort;
        port modelSyntaxCalls : ModelSyntaxCallsPort;
        port analysisModelCalls : ~AnalysisModelCallsPort;
        port diagramsModelCalls : ~DiagramsModelCallsPort;
        @Owns { glob = "crates/sysml-core/src/model/**"; }
        perform action buildElementTree : Elements::BuildElementTree;
        perform action handleQualifiedNames : Elements::HandleQualifiedNames;
        perform action listDeclaredAndReferencedNames : Elements::ListDeclaredAndReferencedNames;
    }

    #Leaf part def NameResolution {
        doc /* Looks names up the way SysML defines it: outward through scopes, then imports, inherited members and typing. */
        port nameResolutionElementModelCalls : NameResolutionElementModelCallsPort;
        port nameResolutionWorkspaceIndexCalls : NameResolutionWorkspaceIndexCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        port editPlannerModelCalls : ~EditPlannerModelCallsPort;
        port toolHandlersModelCalls : ~ToolHandlersModelCallsPort;
        port analysisModelCalls : ~AnalysisModelCallsPort;
        @Owns { glob = "crates/sysml-core/src/resolve.rs"; }
        perform action resolveName : Names::ResolveName;
        perform action findSupertypes : Names::FindSupertypes;
        perform action listInheritedMembers : Names::ListInheritedMembers;
        perform action findRedefinedFeature : Names::FindRedefinedFeature;
    }

    #Leaf part def WorkspaceIndex {
        doc /* Keeps the element trees of all project files and the standard library, reads and parses files on all cores, and refreshes only what changed together with the files that depend on it. */
        port modelSyntaxCalls : ModelSyntaxCallsPort;
        port analysisModelCalls : ~AnalysisModelCallsPort;
        port projectModelCalls : ~ProjectModelCallsPort;
        port editPlannerModelCalls : ~EditPlannerModelCallsPort;
        port toolHandlersModelCalls : ~ToolHandlersModelCallsPort;
        port workspaceIndexElementModelCalls : WorkspaceIndexElementModelCallsPort;
        port nameResolutionWorkspaceIndexCalls : ~NameResolutionWorkspaceIndexCallsPort;
        port workspaceIndexLibrarySnapshotCalls : WorkspaceIndexLibrarySnapshotCallsPort;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        port apiModelCalls : ~ApiModelCallsPort;
        @Owns { glob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
        perform action indexWorkspace : Indexing::IndexWorkspace;
        perform action parseFileText : Indexing::ParseFileText;
        perform action updateDocument : Indexing::UpdateDocument;
        perform action removeDocument : Indexing::RemoveDocument;
        perform action findDependentDocuments : Indexing::FindDependentDocuments;
        perform action diagnoseChangedDocuments : Indexing::DiagnoseChangedDocuments;
        perform action lookUpQualifiedName : Indexing::LookUpQualifiedName;
    }

    #Leaf part def LibrarySnapshot {
        doc /* Holds the standard library parsed at build time and a per-file parse cache so that start-up is fast; also owns the crate manifest and build script. */
        port librarySnapshotElementModelCalls : LibrarySnapshotElementModelCallsPort;
        port workspaceIndexLibrarySnapshotCalls : ~WorkspaceIndexLibrarySnapshotCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port modelSyntaxCalls : ModelSyntaxCallsPort;
        port diagramsModelCalls : ~DiagramsModelCallsPort;
        @Owns { glob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
        @Owns { glob = "crates/sysml-core/Cargo.toml"; }
        @Owns { glob = "crates/sysml-core/build.rs"; }
        perform action buildLibrarySnapshot : Library::BuildLibrarySnapshot;
        perform action loadLibrarySnapshot : Library::LoadLibrarySnapshot;
        perform action cacheParsedFile : Library::CacheParsedFile;
    }

    #Leaf part def ElementIds {
        doc /* Gives every element an ID that survives renames and moves and keeps the IDs in the project's ids file. */
        port diagramsModelCalls : ~DiagramsModelCallsPort;
        port apiModelCalls : ~ApiModelCallsPort;
        port elementIdsElementModelCalls : ElementIdsElementModelCallsPort;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port bridgeCoreCalls : ~BridgeCoreCallsPort;
        port editPlannerModelCalls : ~EditPlannerModelCallsPort;
        port analysisModelCalls : ~AnalysisModelCallsPort;
        @Owns { glob = "crates/sysml-core/src/ids/**"; }
        perform action mintElementId : Identity::MintElementId;
        perform action deriveLibraryId : Identity::DeriveLibraryId;
        perform action reconcileElementIds : Identity::ReconcileElementIds;
        perform action trackLiveIds : Identity::TrackLiveIds;
        perform action splitSharedIdFile : Identity::SplitSharedIdFile;
        perform action readIdFile : Identity::ReadIdFile;
        perform action writeIdFile : Identity::WriteIdFile;
        perform action keepLocalFilesOutOfGit : Identity::KeepLocalFilesOutOfGit;
    }

    #Component part def Analysis {
        doc /* Answers questions about the model: problems, definitions, references, hover text and completions. */
        part validator : Validator;
        part checkReport : CheckReport;
        part navigation : Navigation;
        part assist : Assist;
        port analysisSyntaxCalls : AnalysisSyntaxCallsPort;
        bind analysisSyntaxCalls = navigation.analysisSyntaxCalls;
        port analysisModelCalls : AnalysisModelCallsPort;
        bind analysisModelCalls = validator.analysisModelCalls;
        port diagramsAnalysisCalls : ~DiagramsAnalysisCallsPort;
        bind diagramsAnalysisCalls = validator.diagramsAnalysisCalls;
        port analysisEditPlannerCalls : AnalysisEditPlannerCallsPort;
        bind analysisEditPlannerCalls = checkReport.analysisEditPlannerCalls;
        port toolHandlersAnalysisCalls : ~ToolHandlersAnalysisCallsPort;
        bind toolHandlersAnalysisCalls = validator.toolHandlersAnalysisCalls;
        port apiAnalysisCalls : ~ApiAnalysisCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        bind apiAnalysisCalls = validator.apiAnalysisCalls;
        bind cliCoreCalls = validator.cliCoreCalls;
        bind cliCoreCalls = checkReport.cliCoreCalls;
        bind serverCoreCalls = validator.serverCoreCalls;
        bind serverCoreCalls = navigation.serverCoreCalls;
        bind serverCoreCalls = assist.serverCoreCalls;
        bind toolHandlersAnalysisCalls = checkReport.toolHandlersAnalysisCalls;
        bind analysisSyntaxCalls = validator.analysisSyntaxCalls;
        bind analysisModelCalls = checkReport.analysisModelCalls;
        bind analysisModelCalls = navigation.analysisModelCalls;
        bind analysisModelCalls = assist.analysisModelCalls;
        interface assistNavigationCalls : AssistNavigationCalls connect assist.assistNavigationCalls to navigation.assistNavigationCalls;
        interface checkReportValidatorCalls : CheckReportValidatorCalls connect checkReport.checkReportValidatorCalls to validator.checkReportValidatorCalls;
    }

    #Leaf part def Validator {
        doc /* Finds syntax errors, unresolved names and breaks of the specification rules in a file. */
        port analysisModelCalls : AnalysisModelCallsPort;
        port diagramsAnalysisCalls : ~DiagramsAnalysisCallsPort;
        port toolHandlersAnalysisCalls : ~ToolHandlersAnalysisCallsPort;
        port apiAnalysisCalls : ~ApiAnalysisCallsPort;
        port checkReportValidatorCalls : ~CheckReportValidatorCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port analysisSyntaxCalls : AnalysisSyntaxCallsPort;
        @Owns { glob = "crates/sysml-core/src/validate.rs"; }
        perform action validateDocument : Problems::ValidateDocument;
        perform action checkSpecificationRules : Problems::CheckSpecificationRules;
    }

    #Leaf part def CheckReport {
        doc /* Builds the one problem list an author reads after writing text: validation, the rule that a usage must not change an inherited feature, duplicate and shadowed names across files, DoDAF plan gaps, rename hints and layout drift, each problem with a fix hint. */
        port analysisEditPlannerCalls : AnalysisEditPlannerCallsPort;
        port checkReportValidatorCalls : CheckReportValidatorCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port toolHandlersAnalysisCalls : ~ToolHandlersAnalysisCallsPort;
        port analysisModelCalls : AnalysisModelCallsPort;
        @Owns { glob = "crates/sysml-core/src/check.rs"; }
        perform action checkProject : Problems::CheckProject;
        perform action checkInheritedFeatures : Problems::CheckInheritedFeatures;
        perform action checkSplitDuplicates : Problems::CheckSplitDuplicates;
        perform action checkShadowedPackages : Problems::CheckShadowedPackages;
        perform action reportDodafPlanGaps : Problems::ReportDodafPlanGaps;
        perform action checkFormatDrift : Problems::CheckFormatDrift;
        perform action reportIdChanges : Problems::ReportIdChanges;
        perform action detectProbableRename : Problems::DetectProbableRename;
    }

    #Leaf part def Navigation {
        doc /* Finds the element and the reference at a text position and answers definition, references, rename edits, symbol searches and semantic tokens. */
        port analysisSyntaxCalls : AnalysisSyntaxCallsPort;
        port assistNavigationCalls : ~AssistNavigationCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port analysisModelCalls : AnalysisModelCallsPort;
        @Owns { glob = "crates/sysml-core/src/nav.rs"; }
        perform action findDefinition : Navigating::FindDefinition;
        perform action listElementReferences : Navigating::ListElementReferences;
        perform action prepareRename : Navigating::PrepareRename;
        perform action computeRenameEdits : Navigating::ComputeRenameEdits;
        perform action listModelSymbols : Navigating::ListModelSymbols;
        perform action computeSemanticTokens : Navigating::ComputeSemanticTokens;
    }

    #Leaf part def Assist {
        doc /* Hover text, completion lists and inlay hints for the text editor. */
        port assistNavigationCalls : AssistNavigationCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port analysisModelCalls : AnalysisModelCallsPort;
        @Owns { glob = "crates/sysml-core/src/{assist,inlay}.rs"; }
        perform action provideHover : Assistance::ProvideHover;
        perform action provideCompletion : Assistance::ProvideCompletion;
        perform action provideInlayHints : Assistance::ProvideInlayHints;
    }

    #Component part def Project {
        doc /* Reads the project manifest, finds the project's files, resolves dependencies and writes archives. */
        part manifest : Manifest;
        part scope : Scope;
        part kpar : Kpar;
        port projectModelCalls : ProjectModelCallsPort;
        bind projectModelCalls = kpar.projectModelCalls;
        port projectEditPlannerCalls : ProjectEditPlannerCallsPort;
        bind projectEditPlannerCalls = scope.projectEditPlannerCalls;
        port projectApiCalls : ProjectApiCallsPort;
        bind projectApiCalls = manifest.projectApiCalls;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        bind fileAccessRustCore = manifest.fileAccessRustCore;
        bind fileAccessRustCore = scope.fileAccessRustCore;
        bind fileAccessRustCore = kpar.fileAccessRustCore;
        bind cliCoreCalls = manifest.cliCoreCalls;
        bind cliCoreCalls = scope.cliCoreCalls;
        bind cliCoreCalls = kpar.cliCoreCalls;
        bind serverCoreCalls = manifest.serverCoreCalls;
        bind serverCoreCalls = scope.serverCoreCalls;
        bind physicalCoreCalls = manifest.physicalCoreCalls;
        bind physicalCoreCalls = scope.physicalCoreCalls;
        bind projectApiCalls = scope.projectApiCalls;
        bind projectApiCalls = kpar.projectApiCalls;
        interface kparManifestCalls : KparManifestCalls connect kpar.kparManifestCalls to manifest.kparManifestCalls;
        interface scopeManifestCalls : ScopeManifestCalls connect scope.scopeManifestCalls to manifest.scopeManifestCalls;
        interface kparScopeCalls : KparScopeCalls connect kpar.kparScopeCalls to scope.kparScopeCalls;
    }

    #Leaf part def Manifest {
        doc /* Parses and checks sysml.toml, reads and writes sysml.lock with content hashes, and checks and writes what the init of an extension plans. */
        port projectApiCalls : ProjectApiCallsPort;
        port kparManifestCalls : ~KparManifestCallsPort;
        port scopeManifestCalls : ~ScopeManifestCallsPort;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        @Owns { glob = "crates/sysml-core/src/{manifest,lock,init}.rs"; }
        perform action parseManifest : Manifests::ParseManifest;
        perform action listBundledLibraries : Manifests::ListBundledLibraries;
        perform action hashPackageContent : Manifests::HashPackageContent;
        perform action writeLockFile : Manifests::WriteLockFile;
        perform action readLockFile : Manifests::ReadLockFile;
        perform action checkLockFresh : Manifests::CheckLockFresh;
        perform action resolveInitPlans : Manifests::ResolveInitPlans;
        perform action writeInitFiles : Manifests::WriteInitFiles;
    }

    #Leaf part def Scope {
        doc /* Finds the nearest project, selects the files in its scope, resolves dependencies from paths, library folders and bundled projects, and matches globs. */
        port projectEditPlannerCalls : ProjectEditPlannerCallsPort;
        port scopeManifestCalls : ScopeManifestCallsPort;
        port kparScopeCalls : ~KparScopeCallsPort;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        port projectApiCalls : ProjectApiCallsPort;
        @Owns { glob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
        perform action findProjectRoot : Scoping::FindProjectRoot;
        perform action selectProjectFiles : Scoping::SelectProjectFiles;
        perform action resolveDependencies : Scoping::ResolveDependencies;
        perform action listDependencySources : Scoping::ListDependencySources;
        perform action matchGlob : Scoping::MatchGlob;
    }

    #Leaf part def Kpar {
        doc /* Writes a project as a .kpar archive (a ZIP with its model files, project record and checksums) and reads one back into project files with a report of what was kept. */
        port projectModelCalls : ProjectModelCallsPort;
        port kparManifestCalls : KparManifestCallsPort;
        port kparScopeCalls : KparScopeCallsPort;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port projectApiCalls : ProjectApiCallsPort;
        @Owns { glob = "crates/sysml-core/src/kpar.rs"; }
        perform action exportKparArchive : Archive::ExportKparArchive;
        perform action importKparArchive : Archive::ImportKparArchive;
    }

    #Component part def Diagrams {
        doc /* Reads, checks and migrates diagram files and the committed diagram list. */
        part diagramFile : DiagramFile;
        part diagramCheck : DiagramCheck;
        part diagramList : DiagramList;
        port diagramsSyntaxCalls : DiagramsSyntaxCallsPort;
        bind diagramsSyntaxCalls = diagramFile.diagramsSyntaxCalls;
        port diagramsModelCalls : DiagramsModelCallsPort;
        bind diagramsModelCalls = diagramFile.diagramsModelCalls;
        port diagramsAnalysisCalls : DiagramsAnalysisCallsPort;
        bind diagramsAnalysisCalls = diagramCheck.diagramsAnalysisCalls;
        port editPlannerDiagramsCalls : ~EditPlannerDiagramsCallsPort;
        bind editPlannerDiagramsCalls = diagramFile.editPlannerDiagramsCalls;
        port toolHandlersDiagramsCalls : ~ToolHandlersDiagramsCallsPort;
        bind toolHandlersDiagramsCalls = diagramFile.toolHandlersDiagramsCalls;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port bridgeCoreCalls : ~BridgeCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        bind fileAccessRustCore = diagramFile.fileAccessRustCore;
        bind cliCoreCalls = diagramList.cliCoreCalls;
        bind serverCoreCalls = diagramList.serverCoreCalls;
        bind serverCoreCalls = diagramFile.serverCoreCalls;
        bind bridgeCoreCalls = diagramList.bridgeCoreCalls;
        bind physicalCoreCalls = diagramFile.physicalCoreCalls;
        bind editPlannerDiagramsCalls = diagramList.editPlannerDiagramsCalls;
        bind toolHandlersDiagramsCalls = diagramCheck.toolHandlersDiagramsCalls;
        bind toolHandlersDiagramsCalls = diagramList.toolHandlersDiagramsCalls;
        bind diagramsModelCalls = diagramList.diagramsModelCalls;
    }

    #Leaf part def DiagramFile {
        doc /* The .sysmld format in versions 1 and 2, layout groups, migration, recovery of stale references and the allocation record shape that diagrams draw. */
        port diagramsSyntaxCalls : DiagramsSyntaxCallsPort;
        port diagramsModelCalls : DiagramsModelCallsPort;
        port editPlannerDiagramsCalls : ~EditPlannerDiagramsCallsPort;
        port toolHandlersDiagramsCalls : ~ToolHandlersDiagramsCallsPort;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        @Owns { glob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
        @Owns { glob = "crates/sysml-core/src/alloc_record.rs"; }
        perform action readDiagramFile : Files::ReadDiagramFile;
        perform action serializeDiagramFile : Files::SerializeDiagramFile;
        perform action migrateDiagramVersion : Files::MigrateDiagramVersion;
        perform action recoverStaleDiagramReferences : Files::RecoverStaleDiagramReferences;
        perform action validateLayoutGroups : Files::ValidateLayoutGroups;
        perform action removeNodeFromGroup : Files::RemoveNodeFromGroup;
        perform action joinLayoutGroup : Files::JoinLayoutGroup;
        perform action readAllocationRecord : Files::ReadAllocationRecord;
    }

    #Leaf part def DiagramCheck {
        doc /* Measures saved diagram files for stale references, stale routes, crossings and overlaps, and against the bar that the diagram list sets for each diagram. */
        port diagramsAnalysisCalls : DiagramsAnalysisCallsPort;
        port toolHandlersDiagramsCalls : ~ToolHandlersDiagramsCallsPort;
        @Owns { glob = "crates/sysml-core/src/diagram/check.rs"; }
        perform action checkDiagramFiles : Checking::CheckDiagramFiles;
        perform action measureDiagramBar : Checking::MeasureDiagramBar;
    }

    #Leaf part def DiagramList {
        doc /* Reads, validates and writes diagrams.toml, the committed list of a project's diagrams and the bar each must meet. */
        @Owns { glob = "crates/sysml-core/src/diagram_list.rs"; }
        perform action readDiagramList : Listing::ReadDiagramList;
        perform action expandListElements : Listing::ExpandListElements;
        perform action buildDiagramListText : Listing::BuildDiagramListText;
        perform action reportDiagramBuildLines : Listing::ReportDiagramBuildLines;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port bridgeCoreCalls : ~BridgeCoreCallsPort;
        port editPlannerDiagramsCalls : ~EditPlannerDiagramsCallsPort;
        port toolHandlersDiagramsCalls : ~ToolHandlersDiagramsCallsPort;
        port diagramsModelCalls : DiagramsModelCallsPort;
    }
}

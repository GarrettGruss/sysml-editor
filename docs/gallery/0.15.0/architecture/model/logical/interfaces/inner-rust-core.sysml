package InnerRustCore {
    private import InterfacesL1::*;
    private import InnerRustCoreEdit::*;
    doc /* The interfaces between the components of RustCore, and the items that pass through them and through its functions. Every pair of components that depend on each other has one interface here; the items of the edit planner, tool handlers and API come from InnerRustCoreEdit. */

    item def SourceText {
        doc /* The text of one SysML or KerML file, or a piece of it. */
    }
    item def SyntaxTree {
        doc /* The lossless syntax tree of a file: every token and every byte of whitespace and comment, so that the text can be rebuilt from it. */
    }
    item def SyntaxErrors {
        doc /* The syntax errors found in a file, each with the position where it was detected. */
    }
    item def FormatSettings {
        doc /* How to lay text out: the indent unit, and whether a check reports drift as a hint, a warning or an error. */
    }
    item def TextConventions {
        doc /* The indent unit and line ending that a text uses. */
    }
    item def ElementTree {
        doc /* The tree of named elements of one file: kind, names, qualified names, owner, children and the relationship targets as written. */
    }
    item def QualifiedName {
        doc /* A name written with its owners, such as Pkg::Part::port, quoted where a name needs it. */
    }
    item def CoreElementQuery {
        doc /* A question about elements: a name to resolve from a place, an element to take supertypes or members of, or a qualified name to find. */
    }
    item def ElementAnswer {
        doc /* The elements, names or inherited members that a query found. */
    }
    item def IdAssignment {
        doc /* The stable element IDs that were given to the elements of files, kept from the earlier ID file where an element is still the same. */
    }
    item def IdFile {
        doc /* The ID file of a project: every element ID with its file, owner chain, kind and ordinal; the content hashes are in a local file git ignores. */
    }
    item def DocumentsToCheck {
        doc /* The keys of the files whose text changed or whose names may be affected by a change. */
    }
    item def Diagnostics {
        doc /* The problems of files in the shared record: range, severity, rule code and message. */
    }
    item def ProblemList {
        doc /* The sorted problem list of a project: each problem with its file, position, severity, code, message and a hint on how to fix it. */
    }
    item def ProblemSeverity {
        doc /* How serious a problem is: error, warning or hint. */
    }
    item def TextPosition {
        doc /* A position in a text, as a file and an offset or a line and column. */
    }
    item def DefinitionLocation {
        doc /* Where an element is declared: file and range. */
    }
    item def ReferenceList {
        doc /* The places in text that refer to an element. */
    }
    item def RenameEdits {
        doc /* The text edits that rename an element and every reference to it. */
    }
    item def SymbolList {
        doc /* The symbols of a document as a tree, or the symbols of the workspace that match a search. */
    }
    item def SemanticTokens {
        doc /* The classes of the names of a text (namespace, type, property, function and so on) with declaration, definition, read-only and library flags, for colouring. */
    }
    item def HoverText {
        doc /* The short description of the element under the cursor. */
    }
    item def CompletionList {
        doc /* The names, keywords and members that fit at a position in a text. */
    }
    item def InlayHints {
        doc /* The short notes shown inside a text to say what a declaration implies, such as an inherited type. */
    }
    item def ProjectSnapshot {
        doc /* The files of a project loaded together with the element trees, the dependency files and the IDs of its elements. */
    }
    item def ProjectManifest {
        doc /* The contents of a project manifest: name, version, scope, dependencies, format and physical settings. */
    }
    item def LockFile {
        doc /* The lock file of a project: each resolved package with its version, source and content hash. */
    }
    item def ProjectFileList {
        doc /* The files that the scope of a project selects, or the files of a project to write. */
    }
    item def DependencyResolution {
        doc /* The packages that a project depends on, resolved to a version and a source, with the problems found on the way. */
    }
    item def GlobPattern {
        doc /* A path pattern with stars, double stars, braces and negation. */
    }
    item def KparArchive {
        doc /* A project packed as a .kpar archive. */
    }
    item def SourceFile {
        doc /* The name and text of a model file that belongs to a dependency, not to the open workspace. */
    }
    item def LibraryDocuments {
        doc /* The element trees of the standard libraries with their name indexes. */
    }
    item def DiagramFileText {
        doc /* The text of a diagram file. */
    }
    item def ParsedDiagram {
        doc /* A diagram file read into nodes, edges, layout, style and groups, in either version. */
    }
    item def LayoutGroupList {
        doc /* The layout groups of a diagram: named sets of nodes laid out together. */
    }
    item def DiagramProblems {
        doc /* The problems found in diagram files: stale items, stale routes, crossings, overlaps and group faults. */
    }
    item def DiagramListText {
        doc /* The text of diagrams.toml, the committed list of the diagrams of a project. */
    }
    item def ListEntryMatch {
        doc /* The qualified names that the element patterns of a diagram list entry match, or the nearest names for a pattern that matches nothing. */
    }
    item def DiagramBuildLines {
        doc /* The one line per diagram that a diagram check or build answers with. */
    }
    item def AllocationRecord {
        doc /* The source, target and target glob of an allocation record. */
    }
    item def ModelRequest {
        doc /* A request for the tree, the details or the problems of the model in plain JSON, addressed by element ID. */
    }
    item def ModelJson {
        doc /* The plain JSON answer to a model request. */
    }

    port def ModelSyntaxCallsPort {
        doc /* The calling end of the interface ModelSyntaxCalls: what the caller sends and what it receives. */
        out item sourceText : SourceText;
        in item syntaxTree : SyntaxTree;
        in item syntaxErrors : SyntaxErrors;
    }
    interface def ModelSyntaxCalls {
        doc /* The model layer gives the text of a file to the parser and reads the syntax tree and its errors back, and reads the token and node kinds of the tree to build elements. */
        end caller : ModelSyntaxCallsPort;
        end provider : ~ModelSyntaxCallsPort;
        flow of SourceText from caller.sourceText to provider.sourceText;
        flow of SyntaxTree from provider.syntaxTree to caller.syntaxTree;
        flow of SyntaxErrors from provider.syntaxErrors to caller.syntaxErrors;
    }
    port def AnalysisSyntaxCallsPort {
        doc /* The calling end of the interface AnalysisSyntaxCalls: what the caller sends and what it receives. */
        out item sourceText : SourceText;
        in item syntaxTree : SyntaxTree;
        in item syntaxErrors : SyntaxErrors;
    }
    interface def AnalysisSyntaxCalls {
        doc /* Navigation parses the edited text of a rename again to check that every reference still resolves to the same declaration, and the validator reports the syntax errors the parser found. */
        end caller : AnalysisSyntaxCallsPort;
        end provider : ~AnalysisSyntaxCallsPort;
        flow of SourceText from caller.sourceText to provider.sourceText;
        flow of SyntaxTree from provider.syntaxTree to caller.syntaxTree;
        flow of SyntaxErrors from provider.syntaxErrors to caller.syntaxErrors;
    }
    port def DiagramsSyntaxCallsPort {
        doc /* The calling end of the interface DiagramsSyntaxCalls: what the caller sends and what it receives. */
        out item sourceText : SourceText;
        in item syntaxTree : SyntaxTree;
    }
    interface def DiagramsSyntaxCalls {
        doc /* The diagram file reader parses the model files of a folder to give diagram items their stable IDs when it migrates a diagram. */
        end caller : DiagramsSyntaxCallsPort;
        end provider : ~DiagramsSyntaxCallsPort;
        flow of SourceText from caller.sourceText to provider.sourceText;
        flow of SyntaxTree from provider.syntaxTree to caller.syntaxTree;
    }
    port def AnalysisModelCallsPort {
        doc /* The calling end of the interface AnalysisModelCalls: what the caller sends and what it receives. */
        out item elementQuery : CoreElementQuery;
        out item diagnostics : Diagnostics;
        in item elementAnswer : ElementAnswer;
        in item documentsToCheck : DocumentsToCheck;
    }
    interface def AnalysisModelCalls {
        doc /* The checks ask the model for elements, resolved names and IDs; the other way, the index hands the validator the files whose problems may have changed and takes their problems back. */
        end caller : AnalysisModelCallsPort;
        end provider : ~AnalysisModelCallsPort;
        flow of CoreElementQuery from caller.elementQuery to provider.elementQuery;
        flow of Diagnostics from caller.diagnostics to provider.diagnostics;
        flow of ElementAnswer from provider.elementAnswer to caller.elementAnswer;
        flow of DocumentsToCheck from provider.documentsToCheck to caller.documentsToCheck;
    }
    port def DiagramsModelCallsPort {
        doc /* The calling end of the interface DiagramsModelCalls: what the caller sends and what it receives. */
        out item elementQuery : CoreElementQuery;
        in item elementAnswer : ElementAnswer;
        in item idAssignment : IdAssignment;
    }
    interface def DiagramsModelCalls {
        doc /* The diagram files ask the model for the element and the stable ID that an item stands for, by ID or by qualified name, and for the standard library elements. */
        end caller : DiagramsModelCallsPort;
        end provider : ~DiagramsModelCallsPort;
        flow of CoreElementQuery from caller.elementQuery to provider.elementQuery;
        flow of ElementAnswer from provider.elementAnswer to caller.elementAnswer;
        flow of IdAssignment from provider.idAssignment to caller.idAssignment;
    }
    port def ProjectModelCallsPort {
        doc /* The calling end of the interface ProjectModelCalls: what the caller sends and what it receives. */
        out item sourceText : SourceText;
        in item elementTree : ElementTree;
        in item syntaxErrors : SyntaxErrors;
    }
    interface def ProjectModelCalls {
        doc /* The archive writer parses the model files of a project to check that they read, with the same parse step the index uses. */
        end caller : ProjectModelCallsPort;
        end provider : ~ProjectModelCallsPort;
        flow of SourceText from caller.sourceText to provider.sourceText;
        flow of ElementTree from provider.elementTree to caller.elementTree;
        flow of SyntaxErrors from provider.syntaxErrors to caller.syntaxErrors;
    }
    port def DiagramsAnalysisCallsPort {
        doc /* The calling end of the interface DiagramsAnalysisCalls: what the caller sends and what it receives. */
        in item problemSeverity : ProblemSeverity;
    }
    interface def DiagramsAnalysisCalls {
        doc /* The diagram check uses the severity scale of the validator for the problems it reports. */
        end caller : DiagramsAnalysisCallsPort;
        end provider : ~DiagramsAnalysisCallsPort;
        flow of ProblemSeverity from provider.problemSeverity to caller.problemSeverity;
    }
    port def EditPlannerModelCallsPort {
        doc /* The calling end of the interface EditPlannerModelCalls: what the caller sends and what it receives. */
        out item elementQuery : CoreElementQuery;
        in item elementAnswer : ElementAnswer;
        in item idAssignment : IdAssignment;
    }
    interface def EditPlannerModelCalls {
        doc /* The edit planner reads elements, resolves names and takes element IDs from the model to plan text edits. */
        end caller : EditPlannerModelCallsPort;
        end provider : ~EditPlannerModelCallsPort;
        flow of CoreElementQuery from caller.elementQuery to provider.elementQuery;
        flow of ElementAnswer from provider.elementAnswer to caller.elementAnswer;
        flow of IdAssignment from provider.idAssignment to caller.idAssignment;
    }
    port def EditPlannerSyntaxCallsPort {
        doc /* The calling end of the interface EditPlannerSyntaxCalls: what the caller sends and what it receives. */
        out item sourceText : SourceText;
        out item textConventions : TextConventions;
        in item syntaxTree : SyntaxTree;
        in item syntaxErrors : SyntaxErrors;
    }
    interface def EditPlannerSyntaxCalls {
        doc /* The edit planner reads tokens and positions of the syntax tree to splice text edits, and checks that an edited text parses; the formatter takes the indent unit and line ending that the planner detects. */
        end caller : EditPlannerSyntaxCallsPort;
        end provider : ~EditPlannerSyntaxCallsPort;
        flow of SourceText from caller.sourceText to provider.sourceText;
        flow of TextConventions from caller.textConventions to provider.textConventions;
        flow of SyntaxTree from provider.syntaxTree to caller.syntaxTree;
        flow of SyntaxErrors from provider.syntaxErrors to caller.syntaxErrors;
    }
    port def AnalysisEditPlannerCallsPort {
        doc /* The calling end of the interface AnalysisEditPlannerCalls: what the caller sends and what it receives. */
        in item projectSnapshot : ProjectSnapshot;
    }
    interface def AnalysisEditPlannerCalls {
        doc /* The problem list is built on the project snapshot that the edit planner loads, the same one the edits are planned on. */
        end caller : AnalysisEditPlannerCallsPort;
        end provider : ~AnalysisEditPlannerCallsPort;
        flow of ProjectSnapshot from provider.projectSnapshot to caller.projectSnapshot;
    }
    port def EditPlannerDiagramsCallsPort {
        doc /* The calling end of the interface EditPlannerDiagramsCalls: what the caller sends and what it receives. */
        out item diagramFileText : DiagramFileText;
        out item diagramListText : DiagramListText;
        in item parsedDiagram : ParsedDiagram;
        in item listEntryMatch : ListEntryMatch;
    }
    interface def EditPlannerDiagramsCalls {
        doc /* The edit planner reads diagram files and the diagram list to rewrite the items and patterns that a rename, move or delete changes. */
        end caller : EditPlannerDiagramsCallsPort;
        end provider : ~EditPlannerDiagramsCallsPort;
        flow of DiagramFileText from caller.diagramFileText to provider.diagramFileText;
        flow of DiagramListText from caller.diagramListText to provider.diagramListText;
        flow of ParsedDiagram from provider.parsedDiagram to caller.parsedDiagram;
        flow of ListEntryMatch from provider.listEntryMatch to caller.listEntryMatch;
    }
    port def ProjectEditPlannerCallsPort {
        doc /* The calling end of the interface ProjectEditPlannerCalls: what the caller sends and what it receives. */
        out item sourceFile : SourceFile;
    }
    interface def ProjectEditPlannerCalls {
        doc /* The project scope hands the files of dependencies to the planner in the planner's own file shape. */
        end caller : ProjectEditPlannerCallsPort;
        end provider : ~ProjectEditPlannerCallsPort;
        flow of SourceFile from caller.sourceFile to provider.sourceFile;
    }
    port def ToolHandlersEditPlannerCallsPort {
        doc /* The calling end of the interface ToolHandlersEditPlannerCalls: what the caller sends and what it receives. */
        out item editOperation : EditOperation;
        in item editPlan : EditPlan;
    }
    interface def ToolHandlersEditPlannerCalls {
        doc /* The write tools turn their arguments into edit operations and take the plan of text edits back; the tools never write a file themselves. */
        end caller : ToolHandlersEditPlannerCallsPort;
        end provider : ~ToolHandlersEditPlannerCallsPort;
        flow of EditOperation from caller.editOperation to provider.editOperation;
        flow of EditPlan from provider.editPlan to caller.editPlan;
    }
    port def ApiEditPlannerCallsPort {
        doc /* The calling end of the interface ApiEditPlannerCalls: what the caller sends and what it receives. */
        out item editOperation : EditOperation;
        in item editPlan : EditPlan;
    }
    interface def ApiEditPlannerCalls {
        doc /* The batch runner plans each operation of a transaction on the result of the ones before it. */
        end caller : ApiEditPlannerCallsPort;
        end provider : ~ApiEditPlannerCallsPort;
        flow of EditOperation from caller.editOperation to provider.editOperation;
        flow of EditPlan from provider.editPlan to caller.editPlan;
    }
    port def ToolHandlersApiCallsPort {
        doc /* The calling end of the interface ToolHandlersApiCalls: what the caller sends and what it receives. */
        out item modelRequest : ModelRequest;
        out item toolResult : ToolResult;
        in item modelJson : ModelJson;
        in item toolCall : ToolCall;
    }
    interface def ToolHandlersApiCalls {
        doc /* The read tools use the model requests of the language server for element descriptions and icons; the other way, the batch runner calls a tool for each operation. */
        end caller : ToolHandlersApiCallsPort;
        end provider : ~ToolHandlersApiCallsPort;
        flow of ModelRequest from caller.modelRequest to provider.modelRequest;
        flow of ToolResult from caller.toolResult to provider.toolResult;
        flow of ModelJson from provider.modelJson to caller.modelJson;
        flow of ToolCall from provider.toolCall to caller.toolCall;
    }
    port def ToolHandlersAnalysisCallsPort {
        doc /* The calling end of the interface ToolHandlersAnalysisCalls: what the caller sends and what it receives. */
        out item documentsToCheck : DocumentsToCheck;
        out item toolResult : ToolResult;
        in item diagnostics : Diagnostics;
        in item toolCall : ToolCall;
    }
    interface def ToolHandlersAnalysisCalls {
        doc /* The validate tool asks the validator for the problems of a file; the other way, the problem list asks the tools for the DoDAF plan of a model. */
        end caller : ToolHandlersAnalysisCallsPort;
        end provider : ~ToolHandlersAnalysisCallsPort;
        flow of DocumentsToCheck from caller.documentsToCheck to provider.documentsToCheck;
        flow of ToolResult from caller.toolResult to provider.toolResult;
        flow of Diagnostics from provider.diagnostics to caller.diagnostics;
        flow of ToolCall from provider.toolCall to caller.toolCall;
    }
    port def ToolHandlersDiagramsCallsPort {
        doc /* The calling end of the interface ToolHandlersDiagramsCalls: what the caller sends and what it receives. */
        out item diagramFileText : DiagramFileText;
        out item diagramListText : DiagramListText;
        in item parsedDiagram : ParsedDiagram;
        in item diagramProblems : DiagramProblems;
        in item listEntryMatch : ListEntryMatch;
    }
    interface def ToolHandlersDiagramsCalls {
        doc /* The diagram tools read, check and write diagram files and the diagram list. */
        end caller : ToolHandlersDiagramsCallsPort;
        end provider : ~ToolHandlersDiagramsCallsPort;
        flow of DiagramFileText from caller.diagramFileText to provider.diagramFileText;
        flow of DiagramListText from caller.diagramListText to provider.diagramListText;
        flow of ParsedDiagram from provider.parsedDiagram to caller.parsedDiagram;
        flow of DiagramProblems from provider.diagramProblems to caller.diagramProblems;
        flow of ListEntryMatch from provider.listEntryMatch to caller.listEntryMatch;
    }
    port def ToolHandlersModelCallsPort {
        doc /* The calling end of the interface ToolHandlersModelCalls: what the caller sends and what it receives. */
        out item elementQuery : CoreElementQuery;
        in item elementAnswer : ElementAnswer;
        in item idAssignment : IdAssignment;
    }
    interface def ToolHandlersModelCalls {
        doc /* The tools read elements, resolve names and take element IDs from the model. */
        end caller : ToolHandlersModelCallsPort;
        end provider : ~ToolHandlersModelCallsPort;
        flow of CoreElementQuery from caller.elementQuery to provider.elementQuery;
        flow of ElementAnswer from provider.elementAnswer to caller.elementAnswer;
        flow of IdAssignment from provider.idAssignment to caller.idAssignment;
    }
    port def ApiAnalysisCallsPort {
        doc /* The calling end of the interface ApiAnalysisCalls: what the caller sends and what it receives. */
        out item documentsToCheck : DocumentsToCheck;
        in item diagnostics : Diagnostics;
    }
    interface def ApiAnalysisCalls {
        doc /* The model validation request of the language server runs the validator on a file. */
        end caller : ApiAnalysisCallsPort;
        end provider : ~ApiAnalysisCallsPort;
        flow of DocumentsToCheck from caller.documentsToCheck to provider.documentsToCheck;
        flow of Diagnostics from provider.diagnostics to caller.diagnostics;
    }
    port def ApiModelCallsPort {
        doc /* The calling end of the interface ApiModelCalls: what the caller sends and what it receives. */
        out item elementQuery : CoreElementQuery;
        in item elementAnswer : ElementAnswer;
        in item idAssignment : IdAssignment;
    }
    interface def ApiModelCalls {
        doc /* The model requests of the language server read the element tree, the element details and the IDs from the model. */
        end caller : ApiModelCallsPort;
        end provider : ~ApiModelCallsPort;
        flow of CoreElementQuery from caller.elementQuery to provider.elementQuery;
        flow of ElementAnswer from provider.elementAnswer to caller.elementAnswer;
        flow of IdAssignment from provider.idAssignment to caller.idAssignment;
    }
    port def ProjectApiCallsPort {
        doc /* The calling end of the interface ProjectApiCalls: what the caller sends and what it receives. */
        in item diagnostics : Diagnostics;
    }
    interface def ProjectApiCalls {
        doc /* The manifest reader, the resolver and the archive writer report their problems in the problem and position types that the crate shares. */
        end caller : ProjectApiCallsPort;
        end provider : ~ProjectApiCallsPort;
        flow of Diagnostics from provider.diagnostics to caller.diagnostics;
    }
    port def AssistNavigationCallsPort {
        doc /* The calling end of the interface AssistNavigationCalls: what the caller sends and what it receives. */
        out item textPosition : TextPosition;
        in item elementAnswer : ElementAnswer;
    }
    interface def AssistNavigationCalls {
        doc /* Hover, completion and inlay hints ask navigation for the element and the reference at the cursor. */
        end caller : AssistNavigationCallsPort;
        end provider : ~AssistNavigationCallsPort;
        flow of TextPosition from caller.textPosition to provider.textPosition;
        flow of ElementAnswer from provider.elementAnswer to caller.elementAnswer;
    }
    port def CheckReportValidatorCallsPort {
        doc /* The calling end of the interface CheckReportValidatorCalls: what the caller sends and what it receives. */
        out item documentsToCheck : DocumentsToCheck;
        in item diagnostics : Diagnostics;
    }
    interface def CheckReportValidatorCalls {
        doc /* The problem list runs the validator on each file and adds its own checks to what it finds. */
        end caller : CheckReportValidatorCallsPort;
        end provider : ~CheckReportValidatorCallsPort;
        flow of DocumentsToCheck from caller.documentsToCheck to provider.documentsToCheck;
        flow of Diagnostics from provider.diagnostics to caller.diagnostics;
    }
    port def ElementIdsElementModelCallsPort {
        doc /* The calling end of the interface ElementIdsElementModelCalls: what the caller sends and what it receives. */
        in item elementTree : ElementTree;
    }
    interface def ElementIdsElementModelCalls {
        doc /* The ID reconciler reads the element tree of a changed file to match its elements to their old IDs. */
        end caller : ElementIdsElementModelCallsPort;
        end provider : ~ElementIdsElementModelCallsPort;
        flow of ElementTree from provider.elementTree to caller.elementTree;
    }
    port def LibrarySnapshotElementModelCallsPort {
        doc /* The calling end of the interface LibrarySnapshotElementModelCalls: what the caller sends and what it receives. */
        in item elementTree : ElementTree;
    }
    interface def LibrarySnapshotElementModelCalls {
        doc /* The library snapshot and the parse cache store and decode element trees. */
        end caller : LibrarySnapshotElementModelCallsPort;
        end provider : ~LibrarySnapshotElementModelCallsPort;
        flow of ElementTree from provider.elementTree to caller.elementTree;
    }
    port def NameResolutionElementModelCallsPort {
        doc /* The calling end of the interface NameResolutionElementModelCalls: what the caller sends and what it receives. */
        out item qualifiedName : QualifiedName;
        in item elementTree : ElementTree;
    }
    interface def NameResolutionElementModelCalls {
        doc /* Name resolution walks the element trees and splits and quotes qualified names with the model's name rules. */
        end caller : NameResolutionElementModelCallsPort;
        end provider : ~NameResolutionElementModelCallsPort;
        flow of QualifiedName from caller.qualifiedName to provider.qualifiedName;
        flow of ElementTree from provider.elementTree to caller.elementTree;
    }
    port def WorkspaceIndexElementModelCallsPort {
        doc /* The calling end of the interface WorkspaceIndexElementModelCalls: what the caller sends and what it receives. */
        out item syntaxTree : SyntaxTree;
        in item elementTree : ElementTree;
    }
    interface def WorkspaceIndexElementModelCalls {
        doc /* The index builds the element tree of each parsed file and reads the names it declares and refers to. */
        end caller : WorkspaceIndexElementModelCallsPort;
        end provider : ~WorkspaceIndexElementModelCallsPort;
        flow of SyntaxTree from caller.syntaxTree to provider.syntaxTree;
        flow of ElementTree from provider.elementTree to caller.elementTree;
    }
    port def NameResolutionWorkspaceIndexCallsPort {
        doc /* The calling end of the interface NameResolutionWorkspaceIndexCalls: what the caller sends and what it receives. */
        out item elementQuery : CoreElementQuery;
        in item elementAnswer : ElementAnswer;
    }
    interface def NameResolutionWorkspaceIndexCalls {
        doc /* Name resolution looks up root names, qualified names and documents in the index. */
        end caller : NameResolutionWorkspaceIndexCallsPort;
        end provider : ~NameResolutionWorkspaceIndexCallsPort;
        flow of CoreElementQuery from caller.elementQuery to provider.elementQuery;
        flow of ElementAnswer from provider.elementAnswer to caller.elementAnswer;
    }
    port def WorkspaceIndexLibrarySnapshotCallsPort {
        doc /* The calling end of the interface WorkspaceIndexLibrarySnapshotCalls: what the caller sends and what it receives. */
        out item sourceText : SourceText;
        in item libraryDocuments : LibraryDocuments;
        in item elementTree : ElementTree;
    }
    interface def WorkspaceIndexLibrarySnapshotCalls {
        doc /* The index takes the standard library documents from the snapshot and reads and stores parse results in the cache. */
        end caller : WorkspaceIndexLibrarySnapshotCallsPort;
        end provider : ~WorkspaceIndexLibrarySnapshotCallsPort;
        flow of SourceText from caller.sourceText to provider.sourceText;
        flow of LibraryDocuments from provider.libraryDocuments to caller.libraryDocuments;
        flow of ElementTree from provider.elementTree to caller.elementTree;
    }
    port def KparManifestCallsPort {
        doc /* The calling end of the interface KparManifestCalls: what the caller sends and what it receives. */
        out item sourceText : SourceText;
        in item projectManifest : ProjectManifest;
    }
    interface def KparManifestCalls {
        doc /* The archive writer and reader read the manifest and bundled library table and hash content for the checksums. */
        end caller : KparManifestCallsPort;
        end provider : ~KparManifestCallsPort;
        flow of SourceText from caller.sourceText to provider.sourceText;
        flow of ProjectManifest from provider.projectManifest to caller.projectManifest;
    }
    port def ScopeManifestCallsPort {
        doc /* The calling end of the interface ScopeManifestCalls: what the caller sends and what it receives. */
        out item projectFileList : ProjectFileList;
        out item dependencyResolution : DependencyResolution;
        in item projectManifest : ProjectManifest;
    }
    interface def ScopeManifestCalls {
        doc /* The resolver and file selection read the manifest; the other way, the lock file takes the project files and the resolution from scope. */
        end caller : ScopeManifestCallsPort;
        end provider : ~ScopeManifestCallsPort;
        flow of ProjectFileList from caller.projectFileList to provider.projectFileList;
        flow of DependencyResolution from caller.dependencyResolution to provider.dependencyResolution;
        flow of ProjectManifest from provider.projectManifest to caller.projectManifest;
    }
    port def KparScopeCallsPort {
        doc /* The calling end of the interface KparScopeCalls: what the caller sends and what it receives. */
        out item projectManifest : ProjectManifest;
        in item projectFileList : ProjectFileList;
    }
    interface def KparScopeCalls {
        doc /* The archive writer asks scope for the files of a project. */
        end caller : KparScopeCallsPort;
        end provider : ~KparScopeCallsPort;
        flow of ProjectManifest from caller.projectManifest to provider.projectManifest;
        flow of ProjectFileList from provider.projectFileList to caller.projectFileList;
    }
    port def FormatterLexerCallsPort {
        doc /* The calling end of the interface FormatterLexerCalls: what the caller sends and what it receives. */
        out item sourceText : SourceText;
        in item syntaxTree : SyntaxTree;
    }
    interface def FormatterLexerCalls {
        doc /* The formatter reads the tokens and nodes of the syntax tree to lay them out. */
        end caller : FormatterLexerCallsPort;
        end provider : ~FormatterLexerCallsPort;
        flow of SourceText from caller.sourceText to provider.sourceText;
        flow of SyntaxTree from provider.syntaxTree to caller.syntaxTree;
    }
    port def ParserLexerCallsPort {
        doc /* The calling end of the interface ParserLexerCalls: what the caller sends and what it receives. */
        out item sourceText : SourceText;
        in item syntaxTree : SyntaxTree;
    }
    interface def ParserLexerCalls {
        doc /* The parser reads tokens from the lexer and builds the syntax tree on its storage. */
        end caller : ParserLexerCallsPort;
        end provider : ~ParserLexerCallsPort;
        flow of SourceText from caller.sourceText to provider.sourceText;
        flow of SyntaxTree from provider.syntaxTree to caller.syntaxTree;
    }
    port def FormatterParserCallsPort {
        doc /* The calling end of the interface FormatterParserCalls: what the caller sends and what it receives. */
        out item sourceText : SourceText;
        in item syntaxTree : SyntaxTree;
        in item syntaxErrors : SyntaxErrors;
    }
    interface def FormatterParserCalls {
        doc /* The formatter parses the text before and after formatting. */
        end caller : FormatterParserCallsPort;
        end provider : ~FormatterParserCallsPort;
        flow of SourceText from caller.sourceText to provider.sourceText;
        flow of SyntaxTree from provider.syntaxTree to caller.syntaxTree;
        flow of SyntaxErrors from provider.syntaxErrors to caller.syntaxErrors;
    }
}

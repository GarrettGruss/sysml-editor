package FnRustCore {
    private import Arch::*;
    private import DoDAF::*;
    private import InnerRustCore::*;
    doc /* The functions of RustCore's syntax, model, analysis, project and diagram components, grouped by capability. Each function is performed by exactly one leaf component, which names it in a perform line. */

    package Reading {
        doc /* Functions of Lexer and Parser about reading text. */
        #SystemFunction action def TokenizeSource {
            doc /* Split source text into tokens, whitespace and comments included, so that every byte belongs to exactly one token; bad input becomes error tokens and never stops the run. */
            @Code { glob = "crates/sysml-core/src/lexer.rs"; symbol = "lex"; }
            @Code { glob = "crates/sysml-core/src/syntax_kind.rs"; place = "pub enum SyntaxKind"; }
            in item sourceText : SourceText;
        }
        #SystemFunction action def BuildSyntaxTree {
            doc /* Keep the tokens in a tree whose nodes know their parents and are read through cursors, so the original text can be rebuilt exactly from the tree. */
            @Code { glob = "crates/sysml-core/src/cst.rs"; }
            out item syntaxTree : SyntaxTree;
        }
        #SystemFunction action def ParseSource {
            doc /* Parse the text of one SysML or KerML file into a syntax tree and a list of syntax errors, with the keyword set of the language the file extension names. */
            @Code { glob = "crates/sysml-core/src/parser/mod.rs"; symbol = "parse_with"; }
            @Code { glob = "crates/sysml-core/src/parser/grammar/members.rs"; place = "pub(crate) fn member("; }
            @Code { glob = "crates/sysml-core/src/parser/grammar/behavior.rs"; }
            @Code { glob = "crates/sysml-core/src/parser/grammar/declarations.rs"; }
            @Code { glob = "crates/sysml-core/src/parser/grammar/expressions.rs"; }
            @Code { glob = "crates/sysml-core/src/parser/grammar/mod.rs"; }
            @Code { glob = "crates/sysml-core/src/parser/grammar/names.rs"; }
            @Code { glob = "crates/sysml-core/src/parser/grammar/requirements.rs"; }
            in item sourceText : SourceText;
            out item syntaxTree : SyntaxTree;
            out item syntaxErrors : SyntaxErrors;
        }
        #SystemFunction action def RecoverFromSyntaxErrors {
            doc /* Wrap text it cannot understand in an error node and resume at the next semicolon, closing brace or member keyword, so that one error does not hide the rest of the file. */
            @Code { glob = "crates/sysml-core/src/parser/mod.rs"; place = "pub(crate) fn recover("; }
            out item syntaxErrors : SyntaxErrors;
        }
    }

    package Formatting {
        doc /* Functions of Formatter about formatting. */
        #SystemFunction action def FormatDocument {
            doc /* Rewrite a whole file in the standard layout, keeping its indent unit and line ending, or refuse when the file has syntax errors. */
            in item sourceText : SourceText;
            in item formatSettings : FormatSettings;
            out item formattedText : SourceText;
        }
        #SystemFunction action def VerifyFormatResult {
            doc /* Parse the formatted text again and compare its tokens and tree with the original, so that a formatting bug can never change the meaning of a file. */
            @Code { glob = "crates/sysml-core/src/format/mod.rs"; }
            in item formattedText : SourceText;
        }
    }

    package Elements {
        doc /* Functions of ElementModel about elements. */
        #SystemFunction action def BuildElementTree {
            doc /* Derive the element tree of a file from its syntax tree: kind, names, qualified names, owner, children, positions and the relationship targets as written. */
            @Code { glob = "crates/sysml-core/src/model/mod.rs"; place = "pub fn build(cst: &Cst)"; }
            in item syntaxTree : SyntaxTree;
            out item elementTree : ElementTree;
        }
        #SystemFunction action def HandleQualifiedNames {
            doc /* Quote, unquote and split qualified names by the SysML rules. */
            @Code { glob = "crates/sysml-core/src/model/names.rs"; }
            in item qualifiedName : QualifiedName;
        }
        #SystemFunction action def ListDeclaredAndReferencedNames {
            doc /* List the names a file declares and the names it refers to, so that the index knows which files a change can affect. */
            @Code { glob = "crates/sysml-core/src/model/mod.rs"; place = "pub fn declared_names"; }
            @Code { glob = "crates/sysml-core/src/model/mod.rs"; symbol = "element_referenced_names"; }
            in item elementTree : ElementTree;
        }
    }

    package Names {
        doc /* Functions of NameResolution about names. */
        #SystemFunction action def ResolveName {
            doc /* Find the elements that a written name refers to from a given place: outward through scopes, then imports, then inherited members, reusing earlier answers while the workspace is unchanged. */
            @Code { glob = "crates/sysml-core/src/resolve.rs"; place = "pub fn resolve_all("; }
            @Code { glob = "crates/sysml-core/src/resolve.rs"; place = "pub fn resolve("; }
            in item elementQuery : CoreElementQuery;
            out item elementAnswer : ElementAnswer;
        }
        #SystemFunction action def FindSupertypes {
            doc /* List the types and specialized elements that an element inherits from. */
            @Code { glob = "crates/sysml-core/src/resolve.rs"; place = "pub fn supertypes_of"; }
            in item elementQuery : CoreElementQuery;
            out item elementAnswer : ElementAnswer;
        }
        #SystemFunction action def ListInheritedMembers {
            doc /* List the members an element inherits through typing, specialization and subsetting, with the definition each comes from. */
            @Code { glob = "crates/sysml-core/src/resolve.rs"; place = "pub fn inherited_members"; }
            in item elementQuery : CoreElementQuery;
            out item elementAnswer : ElementAnswer;
        }
        #SystemFunction action def FindRedefinedFeature {
            doc /* Find the inherited feature that a redefining feature stands for. */
            @Code { glob = "crates/sysml-core/src/resolve.rs"; place = "pub fn redefined"; }
            in item elementQuery : CoreElementQuery;
            out item elementAnswer : ElementAnswer;
        }
    }

    package Indexing {
        doc /* Functions of WorkspaceIndex about indexing. */
        #SystemFunction action def IndexWorkspace {
            doc /* Load and parse project files in parallel, with the per-file parse cache, and index their elements by name. */
            @Code { glob = "crates/sysml-core/src/pipeline.rs"; symbol = "load_files"; }
            @Code { glob = "crates/sysml-core/src/engine.rs"; place = "fn add_loaded"; }
            @Code { glob = "crates/sysml-core/src/workspace.rs"; place = "fn add_documents"; }
            out item projectFileList : ProjectFileList;
        }
        #SystemFunction action def ParseFileText {
            doc /* Parse the text of one file by its extension and build its element tree. */
            @Code { glob = "crates/sysml-core/src/pipeline.rs"; }
            in item sourceText : SourceText;
            out item elementTree : ElementTree;
            out item syntaxErrors : SyntaxErrors;
        }
        #SystemFunction action def UpdateDocument {
            doc /* Replace the text of one file, reparse only that file and refresh the name indexes it touches. */
            @Code { glob = "crates/sysml-core/src/engine.rs"; place = "pub fn set_text"; }
            @Code { glob = "crates/sysml-core/src/workspace.rs"; place = "fn update_document"; }
            in item sourceText : SourceText;
            out item documentsToCheck : DocumentsToCheck;
        }
        #SystemFunction action def RemoveDocument {
            doc /* Forget a file and report the files that referred to it. */
            @Code { glob = "crates/sysml-core/src/engine.rs"; place = "pub fn remove("; }
            @Code { glob = "crates/sysml-core/src/workspace.rs"; place = "fn take_document"; }
            out item documentsToCheck : DocumentsToCheck;
        }
        #SystemFunction action def FindDependentDocuments {
            doc /* Find the files whose names or problems can change when a file changes, from the index of names to files. */
            @Code { glob = "crates/sysml-core/src/workspace.rs"; place = "fn dependents_of"; }
            out item documentsToCheck : DocumentsToCheck;
        }
        #SystemFunction action def DiagnoseChangedDocuments {
            doc /* Ask the validator for the problems of the files a change may have affected, on all cores when there are many, with one resolver memo per worker. */
            @Code { glob = "crates/sysml-core/src/engine.rs"; }
            in item documentsToCheck : DocumentsToCheck;
            out item diagnostics : Diagnostics;
        }
        #SystemFunction action def LookUpQualifiedName {
            doc /* Find an element by qualified name or root name across all files. Where a project and an open dependency both declare a name, the project's own files come first, and a tool or an edit that names the element acts on the project's own one. */
            @Code { glob = "crates/sysml-core/src/workspace.rs"; place = "fn with_qualified_name"; }
            @Code { glob = "crates/sysml-core/src/workspace.rs"; place = "pub fn set_home"; }
            @Code { glob = "crates/sysml-core/src/workspace.rs"; place = "fn roots_named"; }
            in item qualifiedName : QualifiedName;
            out item elementAnswer : ElementAnswer;
        }
    }

    package Library {
        doc /* Functions of LibrarySnapshot about the standard library and the parse cache. */
        #SystemFunction action def BuildLibrarySnapshot {
            doc /* At build time, parse the standard libraries with the crate's own parser and write them as one binary snapshot that the crate embeds. */
            @Code { glob = "crates/sysml-core/{build.rs,src/snapshot_codec.rs}"; }
            out item libraryDocuments : LibraryDocuments;
        }
        #SystemFunction action def LoadLibrarySnapshot {
            doc /* Decode the embedded standard library into element trees with its name indexes, after checking its checksum; the library version comes with it. */
            @Code { glob = "crates/sysml-core/src/{snapshot,snapshot_codec}.rs"; }
            out item libraryDocuments : LibraryDocuments;
        }
        #SystemFunction action def CacheParsedFile {
            doc /* Store and validate the parse result of a workspace file in the per-user cache by modification time and size, and by content hash when those differ; a corrupt entry counts as a miss. */
            @Code { glob = "crates/sysml-core/src/cache.rs"; place = "pub fn get("; }
            @Code { glob = "crates/sysml-core/src/cache.rs"; place = "pub fn put("; }
            in item sourceText : SourceText;
            out item elementTree : ElementTree;
        }
    }

    package Identity {
        doc /* Functions of ElementIds about identity. */
        #SystemFunction action def MintElementId {
            doc /* Create a new element ID: a prefix and twelve random base-32 characters. */
            @Code { glob = "crates/sysml-core/src/ids/mod.rs"; }
            out item idAssignment : IdAssignment;
        }
        #SystemFunction action def DeriveLibraryId {
            doc /* Derive the ID of a library element from the library version and its qualified name, so that it is the same on every machine and never stored. */
            @Code { glob = "crates/sysml-core/src/ids/mod.rs"; }
            in item qualifiedName : QualifiedName;
            out item idAssignment : IdAssignment;
        }
        #SystemFunction action def ReconcileElementIds {
            doc /* Match the elements of a changed file to their old IDs by owner, kind, name and content, so that IDs stay stable across edits, renames and moves. */
            @Code { glob = "crates/sysml-core/src/ids/reconcile.rs"; }
            in item elementTree : ElementTree;
            in item idFile : IdFile;
            out item idAssignment : IdAssignment;
        }
        #SystemFunction action def TrackLiveIds {
            doc /* Keep the ID table of a running server current: reconcile only the files a change touched, and keep the ID of an element that moves between files. In a file with a syntax error the elements that can still be read keep their IDs, and those of the rest are kept back until the file can be read again; the commands that read a whole project (check, index, fmt, apply) do the same through reconcile_broken. */
            @Code { glob = "crates/sysml-core/src/ids/live.rs"; place = "pub fn update("; }
            @Code { glob = "crates/sysml-core/src/ids/live.rs"; symbol = "reconcile_broken"; }
            in item documentsToCheck : DocumentsToCheck;
            out item idAssignment : IdAssignment;
        }
        #SystemFunction action def SplitSharedIdFile {
            doc /* Divide an old shared ID file among the projects of a workspace, keeping a backup so that a failure part way loses no entry. */
            @Code { glob = "crates/sysml-core/src/ids/migrate.rs"; symbol = "migrate"; }
            in item idFile : IdFile;
        }
        #SystemFunction action def ReadIdFile {
            doc /* Read the ID file of a project; a corrupt file or one with git conflict markers is salvaged line by line, with a warning, and never stops the load. */
            @Code { glob = "crates/sysml-core/src/ids/sidecar.rs"; }
            out item idFile : IdFile;
        }
        #SystemFunction action def WriteIdFile {
            doc /* Write the ID file with one line for each element, in the order of the model text and without deleted elements, so that two branches meet in it only where they meet in the text. The content hashes go to a local file, .sysml/ids.local.json, that is not committed. */
            @Code { glob = "crates/sysml-core/src/ids/sidecar.rs"; }
            in item idFile : IdFile;
        }
        #SystemFunction action def KeepLocalFilesOutOfGit {
            doc /* List the files of .sysml/ that belong to one machine (server records, content hashes, ID backups) in .sysml/.gitignore before they are written, and leave a line that a person wrote there as it is. */
            @Code { glob = "crates/sysml-core/src/ids/ignore.rs"; symbol = "ensure_ignored"; }
        }
    }

    package Problems {
        doc /* Functions of Validator and CheckReport about problems. */
        #SystemFunction action def ValidateDocument {
            doc /* List the syntax errors of a file, or when it has none its unresolved names, then, not for a library file, the rule violations. */
            @Code { glob = "crates/sysml-core/src/validate.rs"; symbol = "validate_document"; }
            @Code { glob = "crates/sysml-core/src/validate.rs"; symbol = "validate_document_with"; }
            in item documentsToCheck : DocumentsToCheck;
            out item diagnostics : Diagnostics;
        }
        #SystemFunction action def CheckSpecificationRules {
            doc /* Apply the rules of the specification: multiplicity bounds, feature typing, direction and conjugation, connector ends, and what a redefinition or subsetting must keep. */
            @Code { glob = "crates/sysml-core/src/validate.rs"; place = "fn spec_rules"; }
            @Code { glob = "crates/sysml-core/src/validate.rs"; place = "fn walk_spec"; }
            out item diagnostics : Diagnostics;
        }
        #SystemFunction action def CheckProject {
            doc /* Produce the sorted problem list of a project or of some files in it, each problem with a fix hint, from validation and the extra checks below. */
            @Code { glob = "crates/sysml-core/src/check.rs"; symbol = "check_project"; }
            out item problemList : ProblemList;
        }
        #SystemFunction action def CheckInheritedFeatures {
            doc /* Report a usage that changes a feature it inherits from its definition, with the advice to change the definition or redefine the feature. */
            @Code { glob = "crates/sysml-core/src/check.rs"; place = "fn walk_inherited"; }
            out item problemList : ProblemList;
        }
        #SystemFunction action def CheckSplitDuplicates {
            doc /* Report a definition whose name is also used by a definition of the same package in another file. */
            @Code { glob = "crates/sysml-core/src/check.rs"; place = "fn split_duplicates"; }
            out item problemList : ProblemList;
        }
        #SystemFunction action def CheckShadowedPackages {
            doc /* Report a workspace package that has the name of a dependency package, which makes the names of both ambiguous (the language server shows the same warning on the package in the editor). */
            @Code { glob = "crates/sysml-core/src/check.rs"; place = "fn shadow_problems"; }
            out item problemList : ProblemList;
        }
        #SystemFunction action def ReportDodafPlanGaps {
            doc /* On request, report the DoDAF views that the model's tags do not yet fill, using the DoDAF plan tool. */
            @Code { glob = "crates/sysml-core/src/check.rs"; place = "fn dodaf_problems"; }
            out item problemList : ProblemList;
        }
        #SystemFunction action def CheckFormatDrift {
            doc /* Report each file that formatting would change as a problem on its first line, with the severity the project chose, without changing the file. */
            @Code { glob = "crates/sysml-core/src/check.rs"; symbol = "format_drift"; }
            in item formatSettings : FormatSettings;
            out item problemList : ProblemList;
        }
        #SystemFunction action def ReportIdChanges {
            doc /* Count the IDs the reconciler kept, added and orphaned in one check, and list probable renames. */
            @Code { glob = "crates/sysml-core/src/check.rs"; symbol = "id_report"; }
            in item idFile : IdFile;
            out item idAssignment : IdAssignment;
        }
        #SystemFunction action def DetectProbableRename {
            doc /* Warn when an element looks renamed in text, which would lose its ID and make references and diagrams stale. */
            @Code { glob = "crates/sysml-core/src/check.rs"; symbol = "rename_problems"; }
            in item idAssignment : IdAssignment;
            out item problemList : ProblemList;
        }
    }

    package Navigating {
        doc /* Functions of Navigation about navigating. */
        #SystemFunction action def FindDefinition {
            doc /* Find where the element under the cursor is declared. */
            @Code { glob = "crates/sysml-core/src/nav.rs"; place = "pub fn definition("; }
            in item textPosition : TextPosition;
            out item definitionLocation : DefinitionLocation;
        }
        #SystemFunction action def ListElementReferences {
            doc /* List every reference to an element, with or without its declaration. */
            @Code { glob = "crates/sysml-core/src/nav.rs"; place = "pub fn references("; }
            in item elementQuery : CoreElementQuery;
            out item referenceList : ReferenceList;
        }
        #SystemFunction action def PrepareRename {
            doc /* Tell whether the name under the cursor can be renamed and which range the new name replaces. */
            @Code { glob = "crates/sysml-core/src/nav.rs"; place = "pub fn prepare_rename"; }
            in item textPosition : TextPosition;
            out item definitionLocation : DefinitionLocation;
        }
        #SystemFunction action def ComputeRenameEdits {
            doc /* Compute the text edits of a rename done in the text editor, and refuse it when a reference would resolve to something else afterwards. */
            @Code { glob = "crates/sysml-core/src/nav.rs"; place = "pub fn rename("; }
            in item textPosition : TextPosition;
            out item renameEdits : RenameEdits;
        }
        #SystemFunction action def ListModelSymbols {
            doc /* List the symbols of one document as a tree, or search the symbols of the whole workspace by a query. */
            @Code { glob = "crates/sysml-core/src/nav.rs"; place = "pub fn document_symbols"; }
            @Code { glob = "crates/sysml-core/src/nav.rs"; place = "pub fn workspace_symbols"; }
            out item symbolList : SymbolList;
        }
        #SystemFunction action def ComputeSemanticTokens {
            doc /* Classify the names of a document or a range of it (namespace, type, property, function and so on, with declaration, definition, read-only and library flags) for syntax colouring. */
            @Code { glob = "crates/sysml-core/src/nav.rs"; place = "pub fn semantic_tokens"; }
            out item semanticTokens : SemanticTokens;
        }
    }

    package Assistance {
        doc /* Functions of Assist about assistance. */
        #SystemFunction action def ProvideHover {
            doc /* Say what the element under the cursor is: its kind, qualified name, type and documentation. */
            @Code { glob = "crates/sysml-core/src/assist.rs"; symbol = "hover"; }
            in item textPosition : TextPosition;
            out item hoverText : HoverText;
        }
        #SystemFunction action def ProvideCompletion {
            doc /* Offer names, keywords and members that fit at the cursor, at most 200 at a time. */
            @Code { glob = "crates/sysml-core/src/assist.rs"; symbol = "complete"; }
            @Code { glob = "crates/sysml-core/src/assist.rs"; symbol = "complete_with"; }
            in item textPosition : TextPosition;
            out item completionList : CompletionList;
        }
        #SystemFunction action def ProvideInlayHints {
            doc /* Show what a declaration means but does not say: an inherited type, an implied library type, a default multiplicity or the full target of a short name. */
            @Code { glob = "crates/sysml-core/src/inlay.rs"; symbol = "inlay_hints"; }
            in item textPosition : TextPosition;
            out item inlayHints : InlayHints;
        }
    }

    package Manifests {
        doc /* Functions of Manifest about manifests and lock files. */
        #SystemFunction action def ParseManifest {
            doc /* Read and validate a project manifest, with each problem placed on the key it belongs to. */
            @Code { glob = "crates/sysml-core/src/manifest.rs"; symbol = "parse_manifest"; }
            out item projectManifest : ProjectManifest;
        }
        #SystemFunction action def ResolveInitPlans {
            doc /* Check the steps that the extensions plan against the disk and sysml.toml, writing nothing: a path stays in the git repository, a file that differs is kept, and a table is written again only when forced and while nobody edited it. */
            @Code { glob = "crates/sysml-core/src/init.rs"; symbol = "resolve"; }
        }
        #SystemFunction action def WriteInitFiles {
            doc /* Write the files of an init one after the other, each beside its place and then renamed, and say what was written when one fails. */
            @Code { glob = "crates/sysml-core/src/init.rs"; symbol = "write_files"; }
        }
        #SystemFunction action def ListBundledLibraries {
            doc /* List the libraries the editor ships (the standard library, DoDAF, NASA SE) with their versions, and say which can be named as a dependency. */
            @Code { glob = "crates/sysml-core/src/manifest.rs"; symbol = "bundled_libraries"; }
            @Code { glob = "crates/sysml-core/src/manifest.rs"; symbol = "bundled_projects"; }
            out item projectManifest : ProjectManifest;
        }
        #SystemFunction action def HashPackageContent {
            doc /* Compute the SHA-256 hash of a package's files in a fixed order, for the lock file and the archive checksums. */
            @Code { glob = "crates/sysml-core/src/lock.rs"; symbol = "package_hash"; }
            out item lockFile : LockFile;
        }
        #SystemFunction action def WriteLockFile {
            doc /* Write sysml.lock with the version, source and content hash of each resolved package, and leave the file as it is when nothing changed. */
            @Code { glob = "crates/sysml-core/src/lock.rs"; symbol = "lock_from_resolution"; }
            @Code { glob = "crates/sysml-core/src/lock.rs"; symbol = "write_lock"; }
            in item dependencyResolution : DependencyResolution;
            out item lockFile : LockFile;
        }
        #SystemFunction action def ReadLockFile {
            doc /* Read sysml.lock, or report that it is missing or not valid. */
            @Code { glob = "crates/sysml-core/src/lock.rs"; symbol = "read_lock"; }
            out item lockFile : LockFile;
        }
        #SystemFunction action def CheckLockFresh {
            doc /* Report that sysml.lock no longer matches the manifest, a package's content or the standard library of this build. */
            @Code { glob = "crates/sysml-core/src/lock.rs"; symbol = "check_lock"; }
            in item lockFile : LockFile;
            in item dependencyResolution : DependencyResolution;
        }
    }

    package Scoping {
        doc /* Functions of Scope about scoping. */
        #SystemFunction action def FindProjectRoot {
            doc /* Find the nearest folder with a manifest above a file or folder. */
            @Code { glob = "crates/sysml-core/src/project.rs"; }
            out item projectManifest : ProjectManifest;
        }
        #SystemFunction action def SelectProjectFiles {
            doc /* List the model files that the scope of a project selects, skipping build and hidden folders. */
            @Code { glob = "crates/sysml-core/src/project.rs"; }
            in item projectManifest : ProjectManifest;
            out item projectFileList : ProjectFileList;
        }
        #SystemFunction action def ResolveDependencies {
            doc /* Resolve dependencies by path, library folder or bundled project, one version per name, with problems placed on the manifest key that leads to them. */
            @Code { glob = "crates/sysml-core/src/resolver.rs"; symbol = "resolve_dependencies"; }
            in item projectManifest : ProjectManifest;
            out item dependencyResolution : DependencyResolution;
        }
        #SystemFunction action def ListDependencySources {
            doc /* Supply the files of every resolved dependency, including the bundled DoDAF and NASA SE texts, so that names and DoDAF checks see them like workspace files. */
            @Code { glob = "crates/sysml-core/src/dependencies.rs"; }
            in item dependencyResolution : DependencyResolution;
            out item sourceFile : SourceFile;
        }
        #SystemFunction action def MatchGlob {
            doc /* Match paths against glob patterns with braces, double stars and negation. */
            @Code { glob = "crates/sysml-core/src/{glob,project}.rs"; }
            in item globPattern : GlobPattern;
        }
    }

    package Archive {
        doc /* Functions of Kpar about archives. */
        #SystemFunction action def ExportKparArchive {
            doc /* Write the project's model files (and on request its diagrams and ID file) with a project record and metadata with checksums into a .kpar archive that is the same for the same inputs. */
            @Code { glob = "crates/sysml-core/src/kpar.rs"; symbol = "export_kpar"; }
            in item projectFileList : ProjectFileList;
            out item kparArchive : KparArchive;
        }
        #SystemFunction action def ImportKparArchive {
            doc /* Read a .kpar archive: check its entries, paths and checksums, keep the model files and diagrams, and return the project files to write with a report. */
            @Code { glob = "crates/sysml-core/src/kpar.rs"; symbol = "import_kpar"; }
            in item kparArchive : KparArchive;
            out item projectFileList : ProjectFileList;
        }
    }

    package Files {
        doc /* Functions of DiagramFile about diagram files. */
        #SystemFunction action def ReadDiagramFile {
            doc /* Read a .sysmld file of either version into a document, keeping items it cannot resolve and keys it does not know. */
            @Code { glob = "crates/sysml-core/src/diagram/mod.rs"; }
            in item diagramFileText : DiagramFileText;
            out item parsedDiagram : ParsedDiagram;
        }
        #SystemFunction action def SerializeDiagramFile {
            doc /* Write a version 2 diagram in a fixed order with sorted keys and two-space indent, so that writes give clean diffs; only `sysml diagram migrate` and the planner's rewrite of a version 2 file write version 2, the editor and the diagram tools read and write version 1. */
            @Code { glob = "crates/sysml-core/src/diagram/mod.rs"; }
            in item parsedDiagram : ParsedDiagram;
            out item diagramFileText : DiagramFileText;
        }
        #SystemFunction action def MigrateDiagramVersion {
            doc /* Convert diagram files between version 1 (qualified names) and version 2 (stable IDs), keeping a backup. */
            @Code { glob = "crates/sysml-core/src/diagram/migrate.rs"; symbol = "migrate_file"; }
            @Code { glob = "crates/sysml-core/src/diagram/migrate.rs"; symbol = "upgrade"; }
            @Code { glob = "crates/sysml-core/src/diagram/migrate.rs"; symbol = "downgrade_file"; }
            in item parsedDiagram : ParsedDiagram;
            in item idAssignment : IdAssignment;
        }
        #SystemFunction action def RecoverStaleDiagramReferences {
            doc /* Find the element for a diagram item whose ID is gone, from its last known qualified name, and report what was rebound or left unresolved. */
            @Code { glob = "crates/sysml-core/src/diagram/migrate.rs"; symbol = "refresh"; }
            @Code { glob = "crates/sysml-core/src/diagram/migrate.rs"; place = "fn resolve_ref"; }
            in item parsedDiagram : ParsedDiagram;
            in item idAssignment : IdAssignment;
        }
        #SystemFunction action def ValidateLayoutGroups {
            doc /* Check the layout groups of a diagram: a group that is invalid, a member that is unknown or listed twice, groups that overlap and groups that contain each other in a cycle. */
            @Code { glob = "crates/sysml-core/src/diagram/groups.rs"; symbol = "problems"; }
            in item layoutGroupList : LayoutGroupList;
            out item diagramProblems : DiagramProblems;
        }
        #SystemFunction action def RemoveNodeFromGroup {
            doc /* Take nodes out of their layout groups when they leave a diagram, and drop a group that this leaves empty. */
            @Code { glob = "crates/sysml-core/src/diagram/groups.rs"; symbol = "without_nodes"; }
            @Code { glob = "crates/sysml-core/src/diagram/groups.rs"; symbol = "without_nodes_in"; }
            in item layoutGroupList : LayoutGroupList;
        }
        #SystemFunction action def JoinLayoutGroup {
            doc /* Put nodes that were added to a diagram into the layout group that is named, or else into the innermost group that holds every line partner of the node. */
            @Code { glob = "crates/sysml-core/src/diagram/groups.rs"; symbol = "join_group"; }
            in item layoutGroupList : LayoutGroupList;
        }
        #SystemFunction action def ReadAllocationRecord {
            doc /* Read the source, target and target glob of an allocation record from model text, the small shape that diagrams draw and the physical tool shares. */
            @Code { glob = "crates/sysml-core/src/alloc_record.rs"; }
            in item sourceText : SourceText;
            out item allocationRecord : AllocationRecord;
        }
    }

    package Checking {
        doc /* Functions of DiagramCheck about diagram checks. */
        #SystemFunction action def CheckDiagramFiles {
            doc /* List the problems of diagram files (the codes and the crossing, overlap and line-overlap measures live here, line-overlap being stretches of two lines on one track; the checks of the file, the items, the line ends and the routes run in the diagram check tool). */
            @Code { glob = "crates/sysml-core/src/diagram/check.rs"; symbol = "crossings_problem"; }
            @Code { glob = "crates/sysml-core/src/diagram/check.rs"; symbol = "crossing_pairs"; }
            @Code { glob = "crates/sysml-core/src/diagram/check.rs"; symbol = "overlap_pairs"; }
            @Code { glob = "crates/sysml-core/src/diagram/check.rs"; place = "pub const UNREADABLE"; }
            in item parsedDiagram : ParsedDiagram;
            out item diagramProblems : DiagramProblems;
        }
        #SystemFunction action def MeasureDiagramBar {
            doc /* Measure a saved diagram against the bar of diagrams.toml: crossings, lines through nodes, overlapping nodes, lines on one track, unresolved items and missing layout. */
            @Code { glob = "crates/sysml-core/src/diagram/check.rs"; symbol = "bar_problems"; }
            in item parsedDiagram : ParsedDiagram;
            out item diagramProblems : DiagramProblems;
        }
    }

    package Listing {
        doc /* Functions of DiagramList about the diagram list. */
        #SystemFunction action def ReadDiagramList {
            doc /* Read and validate diagrams.toml, with its kinds, line kinds, layout strategies and limits per diagram. */
            @Code { glob = "crates/sysml-core/src/diagram_list.rs"; place = "pub fn parse(text: &str) -> Result<DiagramList"; }
            in item diagramListText : DiagramListText;
        }
        #SystemFunction action def ExpandListElements {
            doc /* Match the element patterns of a list entry against qualified names, and suggest the nearest names for a pattern that matches nothing. */
            @Code { glob = "crates/sysml-core/src/diagram_list.rs"; symbol = "matches_pattern"; }
            @Code { glob = "crates/sysml-core/src/diagram_list.rs"; symbol = "closest"; }
            in item diagramListText : DiagramListText;
            out item listEntryMatch : ListEntryMatch;
        }
        #SystemFunction action def BuildDiagramListText {
            doc /* Write diagrams.toml from existing diagram files or a JSON list, merging into an existing list without losing its comments. */
            @Code { glob = "crates/sysml-core/src/diagram_list.rs"; symbol = "merged_text"; }
            @Code { glob = "crates/sysml-core/src/diagram_list.rs"; symbol = "entries_of_json"; }
            @Code { glob = "crates/sysml-core/src/diagram_list.rs"; symbol = "list_text"; }
            out item diagramListText : DiagramListText;
        }
        #SystemFunction action def ReportDiagramBuildLines {
            doc /* Format the one line per diagram that the diagram check and build commands answer with, as text and as JSON. */
            @Code { glob = "crates/sysml-core/src/diagram_list.rs"; symbol = "build_lines"; }
            @Code { glob = "crates/sysml-core/src/diagram_list.rs"; place = "pub fn line(&self) -> String"; }
            @Code { glob = "crates/sysml-core/src/diagram_list.rs"; place = "pub fn json(&self) -> Value"; }
            in item diagramProblems : DiagramProblems;
            out item diagramBuildLines : DiagramBuildLines;
        }
    }
}

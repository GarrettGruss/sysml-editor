package RustCoreStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnRustCore::*;
    private import RustCoreEditStructure::*;
    doc /* The parts of RustCore: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def RustCore {
        doc /* The Rust library that holds everything about SysML text: it reads text into a syntax tree, keeps the model of all files, checks it, plans edits as text changes, formats, reads project manifests, handles diagram files and runs the agent tools. It has no user interface and knows nothing of VS Code or the language server protocol. */
        part syntax : Syntax;
        part model : Model;
        part 'analysis' : Analysis;
        part project : Project;
        part diagrams : Diagrams;
        part editPlanner : EditPlanner;
        part toolHandlers : ToolHandlers;
        part api : Api;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        port bridgeCoreCalls : ~BridgeCoreCallsPort;
    }

    #Component part def Syntax {
        doc /* Turns SysML and KerML text into a lossless syntax tree and lays text out again in one style. */
        part lexer : Lexer;
        part parser : Parser;
        part formatter : Formatter;
    }

    #Leaf part def Lexer {
        doc /* Splits text into tokens without losing a byte and keeps them in the syntax tree that can rebuild the text exactly. */
        @Owns { glob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
        perform action tokenizeSource : Reading::TokenizeSource;
        perform action buildSyntaxTree : Reading::BuildSyntaxTree;
    }

    #Leaf part def Parser {
        doc /* Reads the full SysML v2 and KerML grammar by recursive descent and builds the syntax tree, reporting syntax errors. */
        @Owns { glob = "crates/sysml-core/src/parser/**"; }
        perform action parseSource : Reading::ParseSource;
        perform action recoverFromSyntaxErrors : Reading::RecoverFromSyntaxErrors;
    }

    #Leaf part def Formatter {
        doc /* Lays out SysML text in one style (spacing, indent, one member per line) while keeping every token, comment and quoted name. */
        @Owns { glob = "crates/sysml-core/src/format/**"; }
        perform action formatDocument : Formatting::FormatDocument;
        perform action formatRange : Formatting::FormatRange;
        perform action checkFormatDrift : Formatting::CheckFormatDrift;
    }

    #Component part def Model {
        doc /* Builds the element model from the syntax tree, resolves names, indexes every file and keeps element IDs stable. */
        part elementModel : ElementModel;
        part nameResolution : NameResolution;
        part workspaceIndex : WorkspaceIndex;
        part librarySnapshot : LibrarySnapshot;
        part elementIds : ElementIds;
    }

    #Leaf part def ElementModel {
        doc /* The tree of named elements (kind, names, qualified names, owner, children, unresolved relationship targets) derived from the syntax tree. */
        @Owns { glob = "crates/sysml-core/src/model/**"; }
        perform action buildElementTree : Elements::BuildElementTree;
        perform action handleQualifiedNames : Elements::HandleQualifiedNames;
    }

    #Leaf part def NameResolution {
        doc /* Looks names up the way SysML defines it: outward through scopes, then imports, inherited members and typing. */
        @Owns { glob = "crates/sysml-core/src/resolve.rs"; }
        perform action resolveName : Names::ResolveName;
        perform action findSupertypes : Names::FindSupertypes;
    }

    #Leaf part def WorkspaceIndex {
        doc /* Keeps the element trees of all project files and the standard library, and refreshes only what changed. */
        @Owns { glob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
        perform action indexWorkspace : Indexing::IndexWorkspace;
        perform action updateDocument : Indexing::UpdateDocument;
        perform action lookUpQualifiedName : Indexing::LookUpQualifiedName;
    }

    #Leaf part def LibrarySnapshot {
        doc /* Holds the standard library parsed at build time and a per-file parse cache so that start-up is fast; also owns the crate manifest and build script. */
        @Owns { glob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
        @Owns { glob = "crates/sysml-core/Cargo.toml"; }
        @Owns { glob = "crates/sysml-core/build.rs"; }
        perform action loadLibrarySnapshot : Library::LoadLibrarySnapshot;
        perform action cacheParsedFile : Library::CacheParsedFile;
    }

    #Leaf part def ElementIds {
        doc /* Gives every element an ID that survives renames and moves and keeps the IDs in the project's ids file. */
        @Owns { glob = "crates/sysml-core/src/ids/**"; }
        perform action mintElementId : Identity::MintElementId;
        perform action reconcileElementIds : Identity::ReconcileElementIds;
        perform action trackLiveIds : Identity::TrackLiveIds;
        perform action splitSharedIdFile : Identity::SplitSharedIdFile;
    }

    #Component part def Analysis {
        doc /* Answers questions about the model: problems, definitions, references, hover text and completions. */
        part validator : Validator;
        part checkReport : CheckReport;
        part navigation : Navigation;
        part assist : Assist;
    }

    #Leaf part def Validator {
        doc /* Finds syntax errors, unresolved names and breaks of the specification rules in a file. */
        @Owns { glob = "crates/sysml-core/src/validate.rs"; }
        perform action validateDocument : Problems::ValidateDocument;
    }

    #Leaf part def CheckReport {
        doc /* Builds the one problem list an author reads after writing text: validation, rename hints, ID report and layout drift. */
        @Owns { glob = "crates/sysml-core/src/check.rs"; }
        perform action checkProject : Problems::CheckProject;
        perform action detectProbableRename : Problems::DetectProbableRename;
    }

    #Leaf part def Navigation {
        doc /* Finds the element and the reference at a text position and answers definition, references, rename edits and symbol searches. */
        @Owns { glob = "crates/sysml-core/src/nav.rs"; }
        perform action findDefinition : Navigating::FindDefinition;
        perform action findReferences : Navigating::FindReferences;
        perform action computeRenameEdits : Navigating::ComputeRenameEdits;
        perform action listSymbols : Navigating::ListSymbols;
    }

    #Leaf part def Assist {
        doc /* Hover text, completion lists and inlay hints for the text editor. */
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
    }

    #Leaf part def Manifest {
        doc /* Parses and checks sysml.toml and reads and writes sysml.lock with content hashes. */
        @Owns { glob = "crates/sysml-core/src/{manifest,lock}.rs"; }
        perform action parseManifest : Manifests::ParseManifest;
        perform action writeLockFile : Manifests::WriteLockFile;
        perform action checkLockFresh : Manifests::CheckLockFresh;
    }

    #Leaf part def Scope {
        doc /* Finds the nearest project, selects the files in its scope, resolves dependencies from paths, library folders and bundled projects, and matches globs. */
        @Owns { glob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
        perform action findProjectRoot : Scoping::FindProjectRoot;
        perform action selectProjectFiles : Scoping::SelectProjectFiles;
        perform action resolveDependencies : Scoping::ResolveDependencies;
        perform action matchGlob : Scoping::MatchGlob;
    }

    #Leaf part def Kpar {
        doc /* Writes and reads the .kpar project archive. */
        @Owns { glob = "crates/sysml-core/src/kpar.rs"; }
        perform action exportKparArchive : Archive::ExportKparArchive;
        perform action importKparArchive : Archive::ImportKparArchive;
    }

    #Component part def Diagrams {
        doc /* Reads, checks and migrates diagram files and the committed diagram list. */
        part diagramFile : DiagramFile;
        part diagramCheck : DiagramCheck;
        part diagramList : DiagramList;
    }

    #Leaf part def DiagramFile {
        doc /* The .sysmld format in versions 1 and 2, layout groups, migration, recovery of stale references and the allocation record shape that diagrams draw. */
        @Owns { glob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
        @Owns { glob = "crates/sysml-core/src/alloc_record.rs"; }
        perform action readDiagramFile : Files::ReadDiagramFile;
        perform action migrateDiagramVersion : Files::MigrateDiagramVersion;
        perform action validateLayoutGroups : Files::ValidateLayoutGroups;
    }

    #Leaf part def DiagramCheck {
        doc /* Measures saved diagram files for stale references, stale routes, crossings and overlaps. */
        @Owns { glob = "crates/sysml-core/src/diagram/check.rs"; }
        perform action checkDiagramFiles : Checking::CheckDiagramFiles;
    }

    #Leaf part def DiagramList {
        doc /* Reads, validates and writes diagrams.toml, the committed list of a project's diagrams and the bar each must meet. */
        @Owns { glob = "crates/sysml-core/src/diagram_list.rs"; }
        perform action readDiagramList : Listing::ReadDiagramList;
        perform action expandListElements : Listing::ExpandListElements;
        perform action initDiagramList : Listing::InitDiagramList;
    }
}

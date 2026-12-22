package FnRustCore {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of RustCore, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Reading {
        doc /* Functions of Lexer, Parser about reading. */
        #SystemFunction action def TokenizeSource {
            doc /* Split source text into tokens, whitespace and comments included. */
        }
        #SystemFunction action def BuildSyntaxTree {
            doc /* Keep the tokens in a tree whose nodes know their parents, so the original text can be rebuilt exactly. */
        }
        #SystemFunction action def ParseSource {
            doc /* Parse the text of one SysML or KerML file into a syntax tree and a list of syntax errors. */
        }
        #SystemFunction action def RecoverFromSyntaxErrors {
            doc /* Keep parsing after a mistake so that one error does not hide the rest of the file. */
        }
    }

    package Formatting {
        doc /* Functions of Formatter about formatting. */
        #SystemFunction action def FormatDocument {
            doc /* Rewrite a whole file in the standard layout. */
        }
        #SystemFunction action def FormatRange {
            doc /* Format only a selected range of a file. */
        }
        #SystemFunction action def CheckFormatDrift {
            doc /* Tell whether a file would change when formatted, without changing it. */
        }
    }

    package Elements {
        doc /* Functions of ElementModel about elements. */
        #SystemFunction action def BuildElementTree {
            doc /* Derive the element tree of a file from its syntax tree. */
        }
        #SystemFunction action def HandleQualifiedNames {
            doc /* Quote, unquote and split qualified names by the SysML rules. */
        }
    }

    package Names {
        doc /* Functions of NameResolution about names. */
        #SystemFunction action def ResolveName {
            doc /* Find the elements that a written name refers to from a given place. */
        }
        #SystemFunction action def FindSupertypes {
            doc /* List the types and specialized elements that an element inherits from. */
        }
    }

    package Indexing {
        doc /* Functions of WorkspaceIndex about indexing. */
        #SystemFunction action def IndexWorkspace {
            doc /* Load and parse project files in parallel and index them by name. */
        }
        #SystemFunction action def UpdateDocument {
            doc /* Replace the text of one file and refresh the index incrementally. */
        }
        #SystemFunction action def LookUpQualifiedName {
            doc /* Find an element by qualified name or root name across all files. */
        }
    }

    package Library {
        doc /* Functions of LibrarySnapshot about library. */
        #SystemFunction action def LoadLibrarySnapshot {
            doc /* Decode the embedded standard library into element trees. */
        }
        #SystemFunction action def CacheParsedFile {
            doc /* Store and validate the parse result of a workspace file by its modification time. */
        }
    }

    package Identity {
        doc /* Functions of ElementIds about identity. */
        #SystemFunction action def MintElementId {
            doc /* Create a new element ID. */
        }
        #SystemFunction action def ReconcileElementIds {
            doc /* Match the elements of a changed file to their old IDs so that IDs stay stable. */
        }
        #SystemFunction action def TrackLiveIds {
            doc /* Keep the ID table of a running server current for every changed file. */
        }
        #SystemFunction action def SplitSharedIdFile {
            doc /* Divide an old shared ID file among the projects of a workspace. */
        }
    }

    package Problems {
        doc /* Functions of Validator, CheckReport about problems. */
        #SystemFunction action def ValidateDocument {
            doc /* List the syntax errors, unresolved names and rule violations of a file. */
        }
        #SystemFunction action def CheckProject {
            doc /* Produce the problem list of a project with hints and counts. */
        }
        #SystemFunction action def DetectProbableRename {
            doc /* Warn when an element looks renamed in text, which would lose its ID. */
        }
    }

    package Navigating {
        doc /* Functions of Navigation about navigating. */
        #SystemFunction action def FindDefinition {
            doc /* Find where the element under the cursor is declared. */
        }
        #SystemFunction action def FindReferences {
            doc /* List every reference to an element. */
        }
        #SystemFunction action def ComputeRenameEdits {
            doc /* Compute the text edits of a rename done in the text editor. */
        }
        #SystemFunction action def ListSymbols {
            doc /* List the symbols of a document or search symbols of the workspace. */
        }
    }

    package Assistance {
        doc /* Functions of Assist about assistance. */
        #SystemFunction action def ProvideHover {
            doc /* Say what the element under the cursor is. */
        }
        #SystemFunction action def ProvideCompletion {
            doc /* Offer names, keywords and members that fit at the cursor. */
        }
        #SystemFunction action def ProvideInlayHints {
            doc /* Show what a declaration means but does not say, such as an inherited type. */
        }
    }

    package Manifests {
        doc /* Functions of Manifest about manifests. */
        #SystemFunction action def ParseManifest {
            doc /* Read and validate a project manifest with diagnostics on the right key. */
        }
        #SystemFunction action def WriteLockFile {
            doc /* Write sysml.lock with the content hash of each resolved package. */
        }
        #SystemFunction action def CheckLockFresh {
            doc /* Report that sysml.lock no longer matches the manifest. */
        }
    }

    package Scoping {
        doc /* Functions of Scope about scoping. */
        #SystemFunction action def FindProjectRoot {
            doc /* Find the nearest folder with a manifest above a file or folder. */
        }
        #SystemFunction action def SelectProjectFiles {
            doc /* List the model files that the scope of a project selects. */
        }
        #SystemFunction action def ResolveDependencies {
            doc /* Resolve dependencies by path, library folder or bundled project, one version per name. */
        }
        #SystemFunction action def MatchGlob {
            doc /* Match paths against glob patterns with braces and double stars. */
        }
    }

    package Archive {
        doc /* Functions of Kpar about archive. */
        #SystemFunction action def ExportKparArchive {
            doc /* Write the project's model files, project record and metadata into a .kpar archive. */
        }
        #SystemFunction action def ImportKparArchive {
            doc /* Unpack a .kpar archive into a new folder. */
        }
    }

    package Files {
        doc /* Functions of DiagramFile about files. */
        #SystemFunction action def ReadDiagramFile {
            doc /* Read a .sysmld file of either version into a document. */
        }
        #SystemFunction action def MigrateDiagramVersion {
            doc /* Convert diagram files between version 1 and version 2 and keep a backup. */
        }
        #SystemFunction action def ValidateLayoutGroups {
            doc /* Check layout groups and remove a node from its group. */
        }
    }

    package Checking {
        doc /* Functions of DiagramCheck about checking. */
        #SystemFunction action def CheckDiagramFiles {
            doc /* List the problems of diagram files against the model. */
        }
    }

    package Listing {
        doc /* Functions of DiagramList about listing. */
        #SystemFunction action def ReadDiagramList {
            doc /* Read and validate diagrams.toml. */
        }
        #SystemFunction action def ExpandListElements {
            doc /* Match the element patterns of a list entry against the model. */
        }
        #SystemFunction action def InitDiagramList {
            doc /* Write diagrams.toml from existing diagram files or a JSON list. */
        }
    }
}

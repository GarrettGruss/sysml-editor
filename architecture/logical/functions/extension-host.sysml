package FnExtensionHost {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of ExtensionHost, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Lifecycle {
        doc /* Functions of Activation about lifecycle. */
        #SystemFunction action def ActivateExtension {
            doc /* Start the language client and every service and register commands, views, editors and walkthroughs. */
        }
        #SystemFunction action def DisposeExtension {
            doc /* Stop services and the server cleanly when the window closes. */
        }
        #SystemFunction action def HighlightSyntax {
            doc /* Colour SysML and KerML text with the grammars that the manifest contributes. */
        }
    }

    package Server {
        doc /* Functions of ServerLink about server. */
        #SystemFunction action def LocateServerBinary {
            doc /* Find the binary: the setting, the platform build bundled in the package, or the development build. */
        }
        #SystemFunction action def SuperviseServer {
            doc /* Restart the server with growing delays, up to three times in 60 seconds, then give up. */
        }
        #SystemFunction action def InitialiseProjectCommand {
            doc /* Run sysml init from the editor (SysML: Initialise Project). */
        }
        #SystemFunction action def AnswerServerRequest {
            doc /* Answer the server's requests for editor prompts and editor state. */
        }
        #SystemFunction action def ChooseProjectForCall {
            doc /* Decide which project a tool call acts on when several are open. */
        }
    }

    package Mirror {
        doc /* Functions of ModelMirror about mirror. */
        #SystemFunction action def MirrorServerModel {
            doc /* Keep the index in step with the server's model/changed notices. */
        }
        #SystemFunction action def ReadElementDetails {
            doc /* Fetch tree children and element details from the server. */
        }
    }

    package Requests {
        doc /* Functions of EditRequests about requests. */
        #SystemFunction action def RequestEditPlan {
            doc /* Ask the server for the plan of an edit intent. */
        }
        #SystemFunction action def SaveRenamedFiles {
            doc /* Save the files that a text rename changed, as every other model edit is saved. */
        }
        #SystemFunction action def FormatProjectCommand {
            doc /* Format the project or list the files that need it. */
        }
        #SystemFunction action def SyncOpenDocuments {
            doc /* Bring open documents up to date with files written from outside before a tool reads or plans. */
        }
        #SystemFunction action def NotifyDiskChange {
            doc /* Tell the user once that a file with unsaved edits changed on disk. */
        }
        #SystemFunction action def SelectModelFiles {
            doc /* Decide which workspace files belong to the model. */
        }
    }

    package Editing {
        doc /* Functions of ModelService about editing. */
        #SystemFunction action def ApplyModelEdit {
            doc /* Plan an edit, check the plan and hand it to the host to apply. */
        }
        #SystemFunction action def UndoModelEdit {
            doc /* Undo or redo a model edit as new text edits checked against the current text. */
        }
        #SystemFunction action def ListAddableKinds {
            doc /* Say which declaration kinds can be added where. */
        }
        #SystemFunction action def BrowseModel {
            doc /* Offer a quick-pick tree over the model. */
        }
    }

    package Applying {
        doc /* Functions of ModelEditHost about applying. */
        #SystemFunction action def ApplyPlanToWorkspace {
            doc /* Apply a plan as one workspace edit and save the files. */
        }
        #SystemFunction action def UpdateDiagramsForEdit {
            doc /* Add the node of a new element and remove the entries of deleted ones in open diagrams. */
        }
        #SystemFunction action def AskEditQuestion {
            doc /* Ask the user for a name, a choice or a confirmation around an edit. */
        }
        #SystemFunction action def RunModelEditCommand {
            doc /* Run Rename, Convert Kind, Redefine, Set Type, Replace Reference, Reverse, Duplicate, Delete, Edit Expression and Find and Replace. */
        }
    }

    package Properties {
        doc /* Functions of PropertiesState about properties. */
        #SystemFunction action def BuildPropertiesState {
            doc /* Build what the Properties panel shows for the selected element. */
        }
    }

    package Tree {
        doc /* Functions of ModelTreeView about tree. */
        #SystemFunction action def BuildModelTree {
            doc /* Compute the tree nodes from the model with filters, sort order and libraries. */
        }
        #SystemFunction action def MoveByDrop {
            doc /* Move an element by dropping it on another in the tree. */
        }
        #SystemFunction action def RefreshModelTree {
            doc /* Refresh on model changes, keep the selection and rescan new folders. */
        }
    }

    package Actions {
        doc /* Functions of TreeActions about actions. */
        #SystemFunction action def CreateFileOrFolder {
            doc /* Add a file or folder in the tree and let the user name it in place. */
        }
        #SystemFunction action def CreateFromTemplate {
            doc /* Create a file from a bundled template. */
        }
        #SystemFunction action def CreateRelationshipFromTree {
            doc /* Pick the other end and the kind, then create the relationship. */
        }
        #SystemFunction action def AddLibraryFolder {
            doc /* Record a folder as a read-only library in the workspace settings. */
        }
        #SystemFunction action def SearchWorkspaceSymbols {
            doc /* Find named elements by a quick-open query. */
        }
    }

    package Sidebar {
        doc /* Functions of SidebarViews about sidebar. */
        #SystemFunction action def ShowDiagramOutline {
            doc /* Show the text version of the open diagram and select its nodes from the list. */
        }
        #SystemFunction action def ShowPropertiesPanel {
            doc /* Draw the selected element's properties and post edits. */
        }
        #SystemFunction action def SearchTree {
            doc /* Take the search text, step through results and clear the search. */
        }
    }

    package Editor {
        doc /* Functions of RequirementsHost about editor. */
        #SystemFunction action def OpenRequirementsEditor {
            doc /* Open the requirements editor on a package or file. */
        }
        #SystemFunction action def ApplyRequirementIntent {
            doc /* Check a request from the page and change the model through the model service. */
        }
        #SystemFunction action def ExportRequirementsMarkdown {
            doc /* Write the document view as Markdown with numbers and a table of contents. */
        }
        #SystemFunction action def AddRequirementsLibrary {
            doc /* Copy the document annotations or the NASA SE library into the workspace. */
        }
    }

    package Derivation {
        doc /* Functions of RequirementsModel about derivation. */
        #SystemFunction action def BuildRequirementsDocument {
            doc /* Project a package as a numbered document of sections and requirements. */
        }
        #SystemFunction action def BuildVerificationMatrix {
            doc /* Compute one row per requirement with satisfied-by, verification and attribute columns. */
        }
        #SystemFunction action def ReadRequirementRelations {
            doc /* Read satisfy, verify and derivation relations from the model. */
        }
    }

    package Planning {
        doc /* Functions of DodafPlan about planning. */
        #SystemFunction action def PlanDodafViews {
            doc /* Say which of the views can be produced and what is missing. */
        }
        #SystemFunction action def CheckDodafGaps {
            doc /* Report missing documentation, requirements, standards and weak flows. */
        }
    }

    package Generation {
        doc /* Functions of DodafGenerate about generation. */
        #SystemFunction action def GenerateDodafDocument {
            doc /* Create or reuse the diagrams, request images, write tables and the document. */
        }
        #SystemFunction action def BuildDodafTables {
            doc /* Build the table views (AV-1, AV-2, CV-1, OV-4, OV-5a, SV-5a, StdV-1, DIV-2). */
        }
        #SystemFunction action def AddDodafLibrary {
            doc /* Copy the DoDAF annotation library into the workspace. */
        }
    }

    package Format {
        doc /* Functions of SharedFormat about format. */
        #SystemFunction action def ParseDiagramDocument {
            doc /* Read a diagram file into a validated document. */
        }
        #SystemFunction action def SerialiseDiagramDocument {
            doc /* Write a diagram document in the canonical layout. */
        }
        #SystemFunction action def ParseShorthandLabel {
            doc /* Read a label such as name : Type [1..*] as its parts. */
        }
    }

    package Reader {
        doc /* Functions of ModelReader about reader. */
        #SystemFunction action def ListInheritedFeatures {
            doc /* List the features a usage or definition inherits through typing and specialization. */
        }
        #SystemFunction action def ReadModelSource {
            doc /* Read element facts the parser does not keep, such as variation and variant modifiers. */
        }
    }

    package Planners {
        doc /* Functions of EditPlanners about planners. */
        #SystemFunction action def PlanLocalEdit {
            doc /* Plan an edit in TypeScript where the Rust planner is not used yet. */
        }
    }
}

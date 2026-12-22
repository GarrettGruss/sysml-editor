package FnExtensionHostDiagram {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of ExtensionHost (Diagram), grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package DiagramEditing {
        doc /* Functions of DiagramEditorPanel about diagram editing. */
        #SystemFunction action def OpenDiagramEditor {
            doc /* Open a diagram file in the editor and send the first view model. */
        }
        #SystemFunction action def HandleWebviewIntent {
            doc /* Check an intent from the page and change the model or the layout. */
        }
        #SystemFunction action def SaveDiagram {
            doc /* Save the layout and style of a diagram atomically on request. */
        }
        #SystemFunction action def CreateNewDiagram {
            doc /* Make a diagram for a chosen element and kind (SysML: New Diagram). */
        }
        #SystemFunction action def BuildDiagramsCommand {
            doc /* Create and lay out all diagrams of the list with progress (SysML: Build Diagrams). */
        }
        #SystemFunction action def RunDiagramMenuCommand {
            doc /* Run style, visibility, group, filter, expose and display commands that ask the user a value. */
        }
        #SystemFunction action def CopyPasteDiagramNodes {
            doc /* Copy nodes and lines as references and paste them as a layout edit. */
        }
        #SystemFunction action def NavigateDrillDown {
            doc /* Open Inside, Go Up, Go Back and Go Forward with the origin remembered per tab. */
        }
        #SystemFunction action def ShowInDiagram {
            doc /* Show an element in the diagrams that hold it and follow the selection into the tree. */
        }
    }

    package State {
        doc /* Functions of DiagramState about state. */
        #SystemFunction action def ReconcileDiagramWithModel {
            doc /* Re-link entries, detect renames and mark unresolved entries after a model change. */
        }
        #SystemFunction action def EditDiagramLayout {
            doc /* Change position, size, route, style, visibility or groups of nodes in the open document. */
        }
        #SystemFunction action def CreateDiagramFromModel {
            doc /* Build a diagram document for a root element and add elements to it. */
        }
        #SystemFunction action def FindDiagramsInside {
            doc /* Find which diagrams are inside an element and which element shows where. */
        }
        #SystemFunction action def TrackDiagramDirtyState {
            doc /* Count edits and say whether the diagram is clean, dirty, saved or stale. */
        }
    }

    package ViewModel {
        doc /* Functions of DiagramViewModel about view model. */
        #SystemFunction action def BuildViewModel {
            doc /* Compute nodes, lines, compartments and lanes from a diagram document and the model. */
        }
        #SystemFunction action def PlanSwimlanes {
            doc /* Decide each action's lane and the order of lanes and nodes. */
        }
        #SystemFunction action def BuildDiagramOutline {
            doc /* Write the diagram as nested text for screen readers and the outline view. */
        }
        #SystemFunction action def ListPaletteKinds {
            doc /* Say which element kinds a diagram kind can create. */
        }
    }

    package Agent {
        doc /* Functions of DiagramAgentService about agent. */
        #SystemFunction action def ServeAgentDiagramCall {
            doc /* Run a diagram tool call against an open or closed diagram. */
        }
        #SystemFunction action def DescribeDiagramForAgent {
            doc /* Give a bounded description of a diagram with its lanes and nodes. */
        }
        #SystemFunction action def RenderDiagramImage {
            doc /* Render a diagram image through the page within a size cap and a queue. */
        }
    }

    package Lint {
        doc /* Functions of DiagramLint about lint. */
        #SystemFunction action def LintDiagram {
            doc /* List size and lifeline warnings of a diagram. */
        }
        #SystemFunction action def PublishDiagramProblems {
            doc /* Show diagram problems in the Problems view on a schedule. */
        }
    }
}

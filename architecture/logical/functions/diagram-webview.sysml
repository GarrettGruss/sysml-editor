package FnDiagramWebview {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of DiagramWebview, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Placement {
        doc /* Functions of AutoLayout about placement. */
        #SystemFunction action def LayoutDiagramNodes {
            doc /* Place the nodes that have no stored position, one level of nesting at a time. */
        }
        #SystemFunction action def LayoutSelection {
            doc /* Lay out only the selected nodes and the lines among them. */
        }
        #SystemFunction action def PlaceLayoutGroups {
            doc /* Lay groups out as one more level and re-place only the groups that changed. */
        }
        #SystemFunction action def LayoutSequenceView {
            doc /* Place lifelines in columns and messages down the page. */
        }
    }

    package LineRouting {
        doc /* Functions of EdgeRouting about line routing. */
        #SystemFunction action def RouteLines {
            doc /* Compute orthogonal routes for the lines that have none, including lines between groups. */
        }
        #SystemFunction action def EditRouteByHand {
            doc /* Move segments, drag bends and add bends of a route. */
        }
        #SystemFunction action def PlaceLineLabels {
            doc /* Place and wrap the labels on lines. */
        }
        #SystemFunction action def CountCrossings {
            doc /* Find where drawn lines cross, for hops and for the measures the host reads. */
        }
    }

    package Drawing {
        doc /* Functions of Renderer about drawing. */
        #SystemFunction action def DrawDiagram {
            doc /* Draw nodes, compartments and lines of the view model in the SysML notation. */
        }
        #SystemFunction action def DrawSwimlanes {
            doc /* Draw one lane per performer with its actions in flow order. */
        }
        #SystemFunction action def ExportDiagramImage {
            doc /* Produce the SVG for save and copy as image with its title and description. */
        }
        #SystemFunction action def ZoomAndPan {
            doc /* Zoom with the wheel and pan with the arrow keys, keeping items clear of the panels. */
        }
        #SystemFunction action def FocusOnSelection {
            doc /* Dim everything except the selection, its lines and their other ends. */
        }
        #SystemFunction action def ReduceDetailWhenZoomedOut {
            doc /* Hide compartments and documentation below a zoom at which they would be unreadable. */
        }
    }

    package PointerGestures {
        doc /* Functions of Gestures about pointer gestures. */
        #SystemFunction action def SelectAndMoveNodes {
            doc /* Select with click, rubber band or lasso, move and resize with snapping. */
        }
        #SystemFunction action def ConnectNodes {
            doc /* Draw the ghost line and say which nodes a tool may connect. */
        }
        #SystemFunction action def AlignAndArrangeNodes {
            doc /* Align, distribute, arrange in row, column or grid and make nodes the same size. */
        }
    }

    package Keys {
        doc /* Functions of Keyboard about keys. */
        #SystemFunction action def ResolveKeyAction {
            doc /* Turn a key press into an action through the one key map. */
        }
        #SystemFunction action def EditByKeyboardMode {
            doc /* Move, resize, connect and pick by keys alone. */
        }
        #SystemFunction action def FindInDiagram {
            doc /* Search the labels of the nodes shown and centre the match. */
        }
        #SystemFunction action def EditLabelInline {
            doc /* Name, rename or describe an element in a field over the canvas. */
        }
    }

    package PanelContent {
        doc /* Functions of PaletteAndProperties about panel content. */
        #SystemFunction action def ChooseFromPalette {
            doc /* Offer the element kinds valid for the diagram and start creating one. */
        }
        #SystemFunction action def ShowNodeProperties {
            doc /* Show what is inside, connected and shown elsewhere for the selected node. */
        }
        #SystemFunction action def ShowDrillDownPath {
            doc /* Show the path to the open diagram with Go Up and Open Inside. */
        }
    }

    package Page {
        doc /* Functions of PageEntry about page. */
        #SystemFunction action def HandleHostMessages {
            doc /* Redraw from the view model and apply selections and gestures sent by the host. */
        }
        #SystemFunction action def PostIntentToHost {
            doc /* Send a model or layout intent to the host. */
        }
        #SystemFunction action def ReportDrawnMetrics {
            doc /* Tell the host the crossings and size measured from the drawn routes. */
        }
    }

    package Support {
        doc /* Functions of WebviewSupport about support. */
        #SystemFunction action def AnnounceToScreenReader {
            doc /* Say what happened in a hidden live region without moving focus. */
        }
        #SystemFunction action def HighlightForTutor {
            doc /* Dim the page and spotlight one element with a callout. */
        }
    }
}

/* Structure of the DiagramEditor: level 3 subcomponents, ports and their code. */
package StructureDiagramWebview {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of DiagramEditor and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- DiagramLayoutEngine ---- */
    #System part def StructureLayout {
        doc /* Bottom-up layout of the structure views through ELK, one level at a time: nodes with stored positions stay put; plain geometry and text fitting. It asks the EdgeRouter how much room the self-transition loops need.
            Code: src/webview/diagram/{layout,geometry}.ts. */
        perform action layOut : LayOutDiagram;
        port fromEdgeRouter : ~CallPort;
        port fromInteraction : ~CallPort;
        port fromMarkdownPreview : ~CallPort;
        port fromRenderer : ~CallPort;
        port fromSelectionLayout : ~CallPort;
        port fromSequenceLayout : ~CallPort;
    }
    #System part def SelectionLayout {
        doc /* Auto-layout of the selection only, arrange in a row, column or grid, same size, align and distribute.
            Code: src/webview/diagram/{selection-layout,arrange,align}.ts. */
        perform action arrange : ArrangeSelection;
        port fromInteraction : ~CallPort;
        port fromRenderer : ~CallPort;
        port toStructureLayout : CallPort;
    }
    #System part def SequenceLayout {
        doc /* Layout of a sequence view: lifelines as columns whose order and widths are stored, messages as rows.
            Code: src/webview/diagram/sequence-layout.ts. */
        perform action sequence : LayOutSequence;
        port fromRenderer : ~CallPort;
        port toStructureLayout : CallPort;
    }
    #System part def EdgeRouter {
        doc /* Orthogonal edge routes and label placement, the self-transition loops (one outside each node, nested per side), hand editing of a route by segment and bend drags, and the detector of line crossings (crossings.ts, also read by the hop drawing of SvgNotation and the crossing lint, because routes decide where lines cross).
            Code: src/webview/diagram/{routing,route-edit,crossings,labels,loops}.ts. */
        perform action route : RouteEdges;
        port fromInteraction : ~CallPort;
        port fromRenderer : ~CallPort;
        port toStructureLayout : CallPort;
    }

    /* ---- DiagramRenderer ---- */
    #System part def SvgNotation {
        doc /* Draws the SysML notation as an SVG string for the live view and for export, with the legend, viewport culling and geometric metrics.
            Code: src/webview/diagram/{svg,renderer,legend,cull,metrics,arial-measure}.ts; src/webview/diagram/diagram.css. */
        perform action draw : RenderDiagram;
        port fromMarkdownPreview : ~CallPort;
        port toTypeScriptCore : ModelPort;
        port toInteraction : CallPort;
        port toLayout : CallPort;
    }
    #System part def ImageExporter {
        doc /* Maps node boxes, the tutor frame and the callout into the window export of a diagram image (exportBox, exportHighlight). The SVG it maps onto is drawn by SvgNotation and the file or clipboard is written by the host.
            Code: src/webview/diagram/export-map.ts. */
        perform action exportImage : ExportDiagramImage;
        port toLayout : CallPort;
    }

    /* ---- DiagramInteraction ---- */
    #System part def GestureEngine {
        doc /* The logic of the diagram gestures without a DOM: interaction scene, selection, move, resize, rubber band, lasso, helper guides, connection snap points, the ghost line of connecting, wheel zoom and arrow panning.
            Code: src/webview/diagram/{interaction,scene,view-input,lasso,guides,snap,connect}.ts. */
        perform action gesture : HandleDiagramGesture;
        port fromRenderer : ~CallPort;
        port toLayout : CallPort;
    }
    #System part def DiagramShell {
        doc /* The webview entry point and its controls: the palette and properties panel, the context menu, the one inline input for naming and renaming, find in diagram and the message exchange with the host. Find is the shell's because it is a control the shell opens (Ctrl+F), reads the keys of and shows the status of; find.ts holds only its pure part (matching labels, stepping, centring) and the drawing of the box and the selection is in the renderer.
            Code: src/webview/diagram/{main,tools,menu,inline-input,find}.ts. */
        perform action shell : OperateDiagramControls;
        port host : ~WebviewPort;
        port fromRenderer : ~CallPort;
        port toLayout : CallPort;
    }

}

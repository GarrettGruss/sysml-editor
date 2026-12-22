package DiagramWebviewStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnDiagramWebview::*;
    doc /* The parts of DiagramWebview: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def DiagramWebview {
        doc /* The browser page of a diagram: it lays out nodes, routes lines, draws the SysML notation as SVG and turns pointer and keyboard input into intents for the extension host. It never reads the model itself and runs in a sandbox that talks to the host only by messages. */
        part layout : Layout;
        part routing : Routing;
        part 'render' : Render;
        part 'interaction' : Interaction;
        part panels : Panels;
        part shell : Shell;
        port diagramPageMessages : ~DiagramPageMessagesPort;
        port viewerDrawing : ~ViewerDrawingPort;
        port previewDrawing : ~PreviewDrawingPort;
        port webpageHelpers : ~WebpageHelpersPort;
        port uiGestureContract : ~UiGestureContractPort;
        port diagramPageBundle : ~DiagramPageBundlePort;
    }

    #Component part def Layout {
        doc /* Where nodes go. */
        part autoLayout : AutoLayout;
    }

    #Leaf part def AutoLayout {
        doc /* Lays nodes out level by level with ELK, keeps stored positions, layout groups and strategies, arranges only a selection, and places sequence views. */
        @Owns { glob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
        perform action layoutDiagramNodes : Placement::LayoutDiagramNodes;
        perform action layoutSelection : Placement::LayoutSelection;
        perform action placeLayoutGroups : Placement::PlaceLayoutGroups;
        perform action layoutSequenceView : Placement::LayoutSequenceView;
    }

    #Component part def Routing {
        doc /* Where lines go. */
        part edgeRouting : EdgeRouting;
    }

    #Leaf part def EdgeRouting {
        doc /* Computes orthogonal routes, label positions, snap points, self-loops and line crossings, and edits a route by hand. */
        @Owns { glob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics}.ts"; }
        perform action routeLines : LineRouting::RouteLines;
        perform action editRouteByHand : LineRouting::EditRouteByHand;
        perform action placeLineLabels : LineRouting::PlaceLineLabels;
        perform action countCrossings : LineRouting::CountCrossings;
    }

    #Component part def Render {
        doc /* What is drawn. */
        part renderer : Renderer;
    }

    #Leaf part def Renderer {
        doc /* Draws the diagram as SVG for the live view and for export: node shapes, lines, swimlanes, group outlines, legend and markers; pans, zooms, focuses and shows less detail when zoomed out. */
        @Owns { glob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure}.ts"; }
        perform action drawDiagram : Drawing::DrawDiagram;
        perform action drawSwimlanes : Drawing::DrawSwimlanes;
        perform action exportDiagramImage : Drawing::ExportDiagramImage;
        perform action zoomAndPan : Drawing::ZoomAndPan;
        perform action focusOnSelection : Drawing::FocusOnSelection;
        perform action reduceDetailWhenZoomedOut : Drawing::ReduceDetailWhenZoomedOut;
    }

    #Component part def Interaction {
        doc /* What the user does. */
        part gestures : Gestures;
        part keyboard : Keyboard;
    }

    #Leaf part def Gestures {
        doc /* Selection, move, resize, rubber band, lasso, connecting, aligning, arranging and helper lines: pointer logic without a DOM. */
        @Owns { glob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene,view-input}.ts"; }
        perform action selectAndMoveNodes : PointerGestures::SelectAndMoveNodes;
        perform action connectNodes : PointerGestures::ConnectNodes;
        perform action alignAndArrangeNodes : PointerGestures::AlignAndArrangeNodes;
    }

    #Leaf part def Keyboard {
        doc /* The key map, the keyboard modes that replace dragging, find in diagram, the context menu, the inline name input and announcements of the selection. */
        @Owns { glob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
        perform action resolveKeyAction : Keys::ResolveKeyAction;
        perform action editByKeyboardMode : Keys::EditByKeyboardMode;
        perform action findInDiagram : Keys::FindInDiagram;
        perform action editLabelInline : Keys::EditLabelInline;
    }

    #Component part def Panels {
        doc /* The floating panels and the path strip. */
        part paletteAndProperties : PaletteAndProperties;
    }

    #Leaf part def PaletteAndProperties {
        doc /* The palette of element kinds, the Properties panel, the strip with the path, Go Up and Open Inside, and the groups of connections and flows. */
        @Owns { glob = "src/webview/diagram/{tools,panels,path-strip,relations,bar}.ts"; }
        perform action chooseFromPalette : PanelContent::ChooseFromPalette;
        perform action showNodeProperties : PanelContent::ShowNodeProperties;
        perform action showDrillDownPath : PanelContent::ShowDrillDownPath;
    }

    #Component part def Shell {
        doc /* The page itself and what the web pages share. */
        part pageEntry : PageEntry;
        part webviewSupport : WebviewSupport;
    }

    #Leaf part def PageEntry {
        doc /* The entry point of the diagram bundle: receives messages from the host, owns the page state and posts intents back. */
        @Owns { glob = "src/webview/diagram/main.ts"; }
        @Owns { glob = "src/webview/diagram/diagram.css"; }
        perform action handleHostMessages : Page::HandleHostMessages;
        perform action postIntentToHost : Page::PostIntentToHost;
        perform action reportDrawnMetrics : Page::ReportDrawnMetrics;
    }

    #Leaf part def WebviewSupport {
        doc /* Helpers shared by the web pages: the screen-reader live region, the tutor highlight overlay and the test gesture types. */
        @Owns { glob = "src/webview/shared/**"; }
        @Owns { glob = "src/ui-gestures.ts"; }
        perform action announceToScreenReader : Support::AnnounceToScreenReader;
        perform action highlightForTutor : Support::HighlightForTutor;
    }
}

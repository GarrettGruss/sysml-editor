package DiagramWebviewStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnDiagramWebview::*;
    private import InnerDiagramWebview::*;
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
        bind diagramPageMessages = shell.diagramPageMessages;
        port viewerDrawing : ~ViewerDrawingPort;
        bind viewerDrawing = 'render'.viewerDrawing;
        port previewDrawing : ~PreviewDrawingPort;
        bind previewDrawing = 'render'.previewDrawing;
        port webpageHelpers : ~WebpageHelpersPort;
        bind webpageHelpers = shell.webpageHelpers;
        port uiGestureContract : ~UiGestureContractPort;
        bind uiGestureContract = shell.uiGestureContract;
        port diagramPageBundle : ~DiagramPageBundlePort;
        bind diagramPageBundle = shell.diagramPageBundle;
        interface layoutCalls : LayoutCalls connect shell.layoutCalls to layout.layoutCalls;
        interface layoutRenderCalls : LayoutRenderCalls connect 'render'.layoutRenderCalls to layout.layoutRenderCalls;
        interface layoutRoutingCalls : LayoutRoutingCalls connect layout.layoutRoutingCalls to routing.layoutRoutingCalls;
        interface rendererRoutingCalls : RendererRoutingCalls connect 'render'.rendererRoutingCalls to routing.rendererRoutingCalls;
        interface gestureRoutingCalls : GestureRoutingCalls connect 'interaction'.gestureRoutingCalls to routing.gestureRoutingCalls;
        interface keyboardGeometryCalls : KeyboardGeometryCalls connect 'interaction'.keyboardGeometryCalls to routing.keyboardGeometryCalls;
        interface pageMeasureCalls : PageMeasureCalls connect shell.pageMeasureCalls to routing.pageMeasureCalls;
        interface rendererGestureCalls : RendererGestureCalls connect 'render'.rendererGestureCalls to 'interaction'.rendererGestureCalls;
        interface rendererKeyboardCalls : RendererKeyboardCalls connect 'render'.rendererKeyboardCalls to 'interaction'.rendererKeyboardCalls;
        interface rendererPanelCalls : RendererPanelCalls connect 'render'.rendererPanelCalls to panels.rendererPanelCalls;
        interface rendererAnnouncementCalls : RendererAnnouncementCalls connect 'render'.rendererAnnouncementCalls to shell.rendererAnnouncementCalls;
        interface pageRenderCalls : PageRenderCalls connect shell.pageRenderCalls to 'render'.pageRenderCalls;
        interface gestureSupportCalls : GestureSupportCalls connect 'interaction'.gestureSupportCalls to shell.gestureSupportCalls;
        interface pageMenuCalls : PageMenuCalls connect shell.pageMenuCalls to 'interaction'.pageMenuCalls;
        interface panelAnnouncementCalls : PanelAnnouncementCalls connect panels.panelAnnouncementCalls to shell.panelAnnouncementCalls;
        interface pagePanelCalls : PagePanelCalls connect shell.pagePanelCalls to panels.pagePanelCalls;
    }

    #Component part def Layout {
        doc /* Where nodes go: the layout of nodes, groups and sequence views, and the choice among candidate layouts. */
        part autoLayout : AutoLayout;
        port layoutCalls : ~LayoutCallsPort;
        bind layoutCalls = autoLayout.layoutCalls;
        port layoutRenderCalls : ~LayoutRenderCallsPort;
        bind layoutRenderCalls = autoLayout.layoutRenderCalls;
        port layoutRoutingCalls : LayoutRoutingCallsPort;
        bind layoutRoutingCalls = autoLayout.layoutRoutingCalls;
    }

    #Leaf part def AutoLayout {
        doc /* Lays nodes out level by level with ELK, keeps stored positions, arranges layout groups by strategy, chooses among candidate layouts by the readability bar, arranges only a selection, and places sequence views. */
        @Owns { glob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
        port layoutCalls : ~LayoutCallsPort;
        port layoutRenderCalls : ~LayoutRenderCallsPort;
        port layoutRoutingCalls : LayoutRoutingCallsPort;
        perform action layoutDiagramNodes : Placement::LayoutDiagramNodes;
        perform action layoutSelection : Placement::LayoutSelection;
        perform action placeLayoutGroups : Placement::PlaceLayoutGroups;
        perform action replaceChangedGroups : Placement::ReplaceChangedGroups;
        perform action chooseLayoutStrategy : Placement::ChooseLayoutStrategy;
        perform action chooseBestLayout : Placement::ChooseBestLayout;
        perform action sizeNodesForLines : Placement::SizeNodesForLines;
        perform action shapeLinesAcrossGroups : Placement::ShapeLinesAcrossGroups;
        perform action layoutSequenceView : Placement::LayoutSequenceView;
    }

    #Component part def Routing {
        doc /* Where lines go: routes, line ends, labels, loops, crossings and the measures of a drawn diagram. */
        part edgeRouting : EdgeRouting;
        port layoutRoutingCalls : ~LayoutRoutingCallsPort;
        bind layoutRoutingCalls = edgeRouting.layoutRoutingCalls;
        port rendererRoutingCalls : ~RendererRoutingCallsPort;
        bind rendererRoutingCalls = edgeRouting.rendererRoutingCalls;
        port gestureRoutingCalls : ~GestureRoutingCallsPort;
        bind gestureRoutingCalls = edgeRouting.gestureRoutingCalls;
        port keyboardGeometryCalls : ~KeyboardGeometryCallsPort;
        bind keyboardGeometryCalls = edgeRouting.keyboardGeometryCalls;
        port pageMeasureCalls : ~PageMeasureCallsPort;
        bind pageMeasureCalls = edgeRouting.pageMeasureCalls;
    }

    #Leaf part def EdgeRouting {
        doc /* Computes orthogonal routes, the places where lines may end, label positions, self-loops and line crossings, edits a route by hand, and measures the readability of the drawn lines. */
        @Owns { glob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
        port layoutRoutingCalls : ~LayoutRoutingCallsPort;
        port rendererRoutingCalls : ~RendererRoutingCallsPort;
        port gestureRoutingCalls : ~GestureRoutingCallsPort;
        port keyboardGeometryCalls : ~KeyboardGeometryCallsPort;
        port pageMeasureCalls : ~PageMeasureCallsPort;
        perform action routeLines : LineRouting::RouteLines;
        perform action routeLinesTogether : LineRouting::RouteLinesTogether;
        perform action editRouteByHand : LineRouting::EditRouteByHand;
        perform action placeLineLabels : LineRouting::PlaceLineLabels;
        perform action snapLineEnds : LineRouting::SnapLineEnds;
        perform action placeSelfLoops : LineRouting::PlaceSelfLoops;
        perform action checkRoutingGoals : LineRouting::CheckRoutingGoals;
        perform action countCrossings : LineRouting::CountCrossings;
        perform action measureReadabilityBar : LineRouting::MeasureReadabilityBar;
        perform action recordDrawnRoutes : LineRouting::RecordDrawnRoutes;
        perform action checkDrawnGeometry : LineRouting::CheckDrawnGeometry;
    }

    #Component part def Render {
        doc /* What is drawn: the canvas, its SVG drawing and the view state of zoom, focus and detail. */
        part renderer : Renderer;
        port viewerDrawing : ~ViewerDrawingPort;
        bind viewerDrawing = renderer.viewerDrawing;
        port previewDrawing : ~PreviewDrawingPort;
        bind previewDrawing = renderer.previewDrawing;
        port layoutRenderCalls : LayoutRenderCallsPort;
        bind layoutRenderCalls = renderer.layoutRenderCalls;
        port rendererRoutingCalls : RendererRoutingCallsPort;
        bind rendererRoutingCalls = renderer.rendererRoutingCalls;
        port rendererGestureCalls : RendererGestureCallsPort;
        bind rendererGestureCalls = renderer.rendererGestureCalls;
        port rendererKeyboardCalls : RendererKeyboardCallsPort;
        bind rendererKeyboardCalls = renderer.rendererKeyboardCalls;
        port rendererPanelCalls : RendererPanelCallsPort;
        bind rendererPanelCalls = renderer.rendererPanelCalls;
        port rendererAnnouncementCalls : RendererAnnouncementCallsPort;
        bind rendererAnnouncementCalls = renderer.rendererAnnouncementCalls;
        port pageRenderCalls : ~PageRenderCallsPort;
        bind pageRenderCalls = renderer.pageRenderCalls;
    }

    #Leaf part def Renderer {
        doc /* The canvas class and the drawing code: draws the diagram as SVG for the live view and for export (node shapes, lines, swimlanes, group outlines, legend, markers), wires pointer, key and menu events to the logic of the other leaves, and pans, zooms, focuses and shows less detail when zoomed out. */
        @Owns { glob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
        port viewerDrawing : ~ViewerDrawingPort;
        port previewDrawing : ~PreviewDrawingPort;
        port layoutRenderCalls : LayoutRenderCallsPort;
        port rendererRoutingCalls : RendererRoutingCallsPort;
        port rendererGestureCalls : RendererGestureCallsPort;
        port rendererKeyboardCalls : RendererKeyboardCallsPort;
        port rendererPanelCalls : RendererPanelCallsPort;
        port rendererAnnouncementCalls : RendererAnnouncementCallsPort;
        port pageRenderCalls : ~PageRenderCallsPort;
        perform action drawDiagram : Drawing::DrawDiagram;
        perform action drawSwimlanes : Drawing::DrawSwimlanes;
        perform action drawGroupOutlines : Drawing::DrawGroupOutlines;
        perform action showLegend : Drawing::ShowLegend;
        perform action markNodesWithDiagrams : Drawing::MarkNodesWithDiagrams;
        perform action editDiagramFrame : Drawing::EditDiagramFrame;
        perform action exportDiagramImage : Drawing::ExportDiagramImage;
        perform action zoomAndPan : Drawing::ZoomAndPan;
        perform action focusOnSelection : Drawing::FocusOnSelection;
        perform action reduceDetailWhenZoomedOut : Drawing::ReduceDetailWhenZoomedOut;
        perform action cullOffscreenNodes : Drawing::CullOffscreenNodes;
    }

    #Component part def Interaction {
        doc /* What the user does: pointer gestures and keyboard input. */
        part gestures : Gestures;
        part keyboard : Keyboard;
        port gestureRoutingCalls : GestureRoutingCallsPort;
        bind gestureRoutingCalls = gestures.gestureRoutingCalls;
        port keyboardGeometryCalls : KeyboardGeometryCallsPort;
        bind keyboardGeometryCalls = keyboard.keyboardGeometryCalls;
        port rendererGestureCalls : ~RendererGestureCallsPort;
        bind rendererGestureCalls = gestures.rendererGestureCalls;
        port rendererKeyboardCalls : ~RendererKeyboardCallsPort;
        bind rendererKeyboardCalls = keyboard.rendererKeyboardCalls;
        port gestureSupportCalls : GestureSupportCallsPort;
        bind gestureSupportCalls = gestures.gestureSupportCalls;
        port pageMenuCalls : ~PageMenuCallsPort;
        bind pageMenuCalls = keyboard.pageMenuCalls;
    }

    #Leaf part def Gestures {
        doc /* Selection, move, resize, rubber band, lasso, connecting, aligning, arranging and helper lines: the pointer logic, without a DOM. */
        @Owns { glob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
        port gestureRoutingCalls : GestureRoutingCallsPort;
        port rendererGestureCalls : ~RendererGestureCallsPort;
        port gestureSupportCalls : GestureSupportCallsPort;
        perform action selectAndMoveNodes : PointerGestures::SelectAndMoveNodes;
        perform action lassoSelect : PointerGestures::LassoSelect;
        perform action showHelperLines : PointerGestures::ShowHelperLines;
        perform action connectNodes : PointerGestures::ConnectNodes;
        perform action alignAndArrangeNodes : PointerGestures::AlignAndArrangeNodes;
    }

    #Leaf part def Keyboard {
        doc /* The key map, the keyboard modes that replace dragging, find in diagram, the context menu, the list of shortcuts, the inline name input and the announcements of the selection. */
        @Owns { glob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
        port keyboardGeometryCalls : KeyboardGeometryCallsPort;
        port rendererKeyboardCalls : ~RendererKeyboardCallsPort;
        port pageMenuCalls : ~PageMenuCallsPort;
        perform action resolveKeyAction : Keys::ResolveKeyAction;
        perform action editByKeyboardMode : Keys::EditByKeyboardMode;
        perform action findInDiagram : Keys::FindInDiagram;
        perform action editLabelInline : Keys::EditLabelInline;
        perform action showContextMenu : Keys::ShowContextMenu;
        perform action listShortcuts : Keys::ListShortcuts;
        perform action announceSelection : Keys::AnnounceSelection;
    }

    #Component part def Panels {
        doc /* The floating panels and the path strip. */
        part paletteAndProperties : PaletteAndProperties;
        port rendererPanelCalls : ~RendererPanelCallsPort;
        bind rendererPanelCalls = paletteAndProperties.rendererPanelCalls;
        port panelAnnouncementCalls : PanelAnnouncementCallsPort;
        bind panelAnnouncementCalls = paletteAndProperties.panelAnnouncementCalls;
        port pagePanelCalls : ~PagePanelCallsPort;
        bind pagePanelCalls = paletteAndProperties.pagePanelCalls;
    }

    #Leaf part def PaletteAndProperties {
        doc /* The palette of element kinds, the Properties panel with the rows of what is inside, connected and shown elsewhere, the strip with the path, Go Up and Open Inside, and the sizes and hiding of the panels. */
        @Owns { glob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
        port rendererPanelCalls : ~RendererPanelCallsPort;
        port panelAnnouncementCalls : PanelAnnouncementCallsPort;
        port pagePanelCalls : ~PagePanelCallsPort;
        perform action chooseFromPalette : PanelContent::ChooseFromPalette;
        perform action showNodeProperties : PanelContent::ShowNodeProperties;
        perform action showDrillDownPath : PanelContent::ShowDrillDownPath;
        perform action resizeAndHidePanels : PanelContent::ResizeAndHidePanels;
    }

    #Component part def Shell {
        doc /* The page itself and what the web pages share. */
        part pageEntry : PageEntry;
        part webviewSupport : WebviewSupport;
        port diagramPageMessages : ~DiagramPageMessagesPort;
        bind diagramPageMessages = pageEntry.diagramPageMessages;
        port webpageHelpers : ~WebpageHelpersPort;
        bind webpageHelpers = webviewSupport.webpageHelpers;
        port uiGestureContract : ~UiGestureContractPort;
        bind uiGestureContract = webviewSupport.uiGestureContract;
        port diagramPageBundle : ~DiagramPageBundlePort;
        bind diagramPageBundle = pageEntry.diagramPageBundle;
        port layoutCalls : LayoutCallsPort;
        bind layoutCalls = pageEntry.layoutCalls;
        port pageMeasureCalls : PageMeasureCallsPort;
        bind pageMeasureCalls = pageEntry.pageMeasureCalls;
        port rendererAnnouncementCalls : ~RendererAnnouncementCallsPort;
        bind rendererAnnouncementCalls = webviewSupport.rendererAnnouncementCalls;
        port pageRenderCalls : PageRenderCallsPort;
        bind pageRenderCalls = pageEntry.pageRenderCalls;
        port gestureSupportCalls : ~GestureSupportCallsPort;
        bind gestureSupportCalls = webviewSupport.gestureSupportCalls;
        port pageMenuCalls : PageMenuCallsPort;
        bind pageMenuCalls = pageEntry.pageMenuCalls;
        port panelAnnouncementCalls : ~PanelAnnouncementCallsPort;
        bind panelAnnouncementCalls = webviewSupport.panelAnnouncementCalls;
        port pagePanelCalls : PagePanelCallsPort;
        bind pagePanelCalls = pageEntry.pagePanelCalls;
        interface pageSupportCalls : PageSupportCalls connect pageEntry.pageSupportCalls to webviewSupport.pageSupportCalls;
    }

    #Leaf part def PageEntry {
        doc /* The entry point of the diagram bundle: receives messages from the host, owns the page state, lays out on request, shows the toolbar and posts intents back. */
        @Owns { glob = "src/webview/diagram/main.ts"; }
        @Owns { glob = "src/webview/diagram/diagram.css"; }
        port diagramPageMessages : ~DiagramPageMessagesPort;
        port diagramPageBundle : ~DiagramPageBundlePort;
        port layoutCalls : LayoutCallsPort;
        port pageMeasureCalls : PageMeasureCallsPort;
        port pageRenderCalls : PageRenderCallsPort;
        port pageMenuCalls : PageMenuCallsPort;
        port pagePanelCalls : PagePanelCallsPort;
        port pageSupportCalls : PageSupportCallsPort;
        perform action handleHostMessages : Page::HandleHostMessages;
        perform action postIntentToHost : Page::PostIntentToHost;
        perform action reportDrawnMetrics : Page::ReportDrawnMetrics;
        perform action layOutOnRequest : Page::LayOutOnRequest;
        perform action showToolbar : Page::ShowToolbar;
        perform action keepViewChoices : Page::KeepViewChoices;
        perform action exportPageAsPng : Page::ExportPageAsPng;
        perform action runTestGesture : Page::RunTestGesture;
    }

    #Leaf part def WebviewSupport {
        doc /* Helpers shared by the web pages: the screen-reader live region, the tutor highlight overlay and the test gesture types. */
        @Owns { glob = "src/webview/shared/**"; }
        @Owns { glob = "src/ui-gestures.ts"; }
        port webpageHelpers : ~WebpageHelpersPort;
        port uiGestureContract : ~UiGestureContractPort;
        port rendererAnnouncementCalls : ~RendererAnnouncementCallsPort;
        port gestureSupportCalls : ~GestureSupportCallsPort;
        port panelAnnouncementCalls : ~PanelAnnouncementCallsPort;
        port pageSupportCalls : ~PageSupportCallsPort;
        perform action announceToScreenReader : Support::AnnounceToScreenReader;
        perform action highlightForTutor : Support::HighlightForTutor;
    }
}

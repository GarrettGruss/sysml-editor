package InnerDiagramWebview {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces below DiagramWebview: between its components and the items that cross them. */
    item def LayoutRequest {
        doc /* What to lay out: the view model, the boxes already stored, the nodes that keep their place and the options (direction, strategy). */
    }
    item def LayoutResult {
        doc /* The outcome of a layout: the box of every node, the route of every line and the nodes that were placed anew. */
    }
    item def NodeSizes {
        doc /* The size each node needs for its content, as the drawing rules give it. */
    }
    item def RoutingRequest {
        doc /* The lines to route with the boxes of the nodes in their way and the places where each line may end. */
    }
    item def LineRoutes {
        doc /* The route of each line as a list of points, with the places where the lines meet nodes. */
    }
    item def LabelPlacements {
        doc /* The place and wrapped text of the label of each line. */
    }
    item def SnapPoints {
        doc /* The places on a node where a line may end, with the one nearest to a point. */
    }
    item def NodeBoxes {
        doc /* The position and size of each node of a diagram. */
    }
    item def BoxMeasures {
        doc /* Measures of boxes and text in the diagram font: widths, heights and distances. */
    }
    item def DrawnLines {
        doc /* The lines of a diagram as drawn, with their routes and the boxes of the nodes. */
    }
    item def LineMeasures {
        doc /* What was measured on the drawn lines: crossings, routing goals that fail and the readability bar. */
    }
    item def PointerInput {
        doc /* A pointer press, move or release on the canvas, in canvas coordinates, with its modifier keys. */
    }
    item def GesturePlan {
        doc /* What the gesture logic reports for a pointer input: the boxes to draw, the feedback to show and, at the end, one edit. */
    }
    item def KeyInput {
        doc /* One key press on the canvas. */
    }
    item def KeyAction {
        doc /* What a key press means: a command, a step of a keyboard mode or nothing. */
    }
    item def NodeSelection {
        doc /* The nodes and lines that are selected, with what the panels show about them. */
    }
    item def PaletteChoice {
        doc /* The element kind or connection tool that the user picked in the palette. */
    }
    item def RenderRequest {
        doc /* A view model with its layout, ready to be drawn, and the view state to draw it with. */
    }
    item def DragReport {
        doc /* What a driven drag did, reported to a test or to the agent that ran it. */
    }
    item def MenuRequest {
        doc /* A request to show the context menu, the View menu or the list of shortcuts at a place. */
    }
    item def MenuChoice {
        doc /* The item the user chose in a menu, or the end of the menu without a choice. */
    }
    item def PanelState {
        doc /* The sizes and hidden state of the palette and Properties panel, and the diagram path to show in the strip. */
    }
    item def PanelChange {
        doc /* A change of panel size or visibility that the user made and that the page keeps for the user. */
    }
    port def LayoutCallsPort {
        doc /* The calling end of the interface LayoutCalls: what the caller sends and what it receives. */
        out item layoutRequest : LayoutRequest;
        in item layoutResult : LayoutResult;
    }
    interface def LayoutCalls {
        doc /* The page entry asks the layout for the boxes and routes of a view model when a diagram is drawn, laid out again or only partly laid out. */
        end caller : LayoutCallsPort;
        end provider : ~LayoutCallsPort;
        flow of LayoutRequest from caller.layoutRequest to provider.layoutRequest;
        flow of LayoutResult from provider.layoutResult to caller.layoutResult;
    }
    port def LayoutRenderCallsPort {
        doc /* The calling end of the interface LayoutRenderCalls: what the caller sends and what it receives. */
        out item layoutRequest : LayoutRequest;
        out item nodeSizes : NodeSizes;
        in item layoutResult : LayoutResult;
    }
    interface def LayoutRenderCalls {
        doc /* The renderer asks the layout for the boxes of the view model it draws; the layout in turn takes from the drawing rules the size each node needs and the plan of the swimlanes. */
        end caller : LayoutRenderCallsPort;
        end provider : ~LayoutRenderCallsPort;
        flow of LayoutRequest from caller.layoutRequest to provider.layoutRequest;
        flow of NodeSizes from caller.nodeSizes to provider.nodeSizes;
        flow of LayoutResult from provider.layoutResult to caller.layoutResult;
    }
    port def LayoutRoutingCallsPort {
        doc /* The calling end of the interface LayoutRoutingCalls: what the caller sends and what it receives. */
        out item routingRequest : RoutingRequest;
        in item lineRoutes : LineRoutes;
        in item snapPoints : SnapPoints;
    }
    interface def LayoutRoutingCalls {
        doc /* The layout asks for routes of lines, the places where lines may end, the loops of self-transitions and the readability bar of a candidate layout. */
        end caller : LayoutRoutingCallsPort;
        end provider : ~LayoutRoutingCallsPort;
        flow of RoutingRequest from caller.routingRequest to provider.routingRequest;
        flow of LineRoutes from provider.lineRoutes to caller.lineRoutes;
        flow of SnapPoints from provider.snapPoints to caller.snapPoints;
    }
    port def RendererRoutingCallsPort {
        doc /* The calling end of the interface RendererRoutingCalls: what the caller sends and what it receives. */
        out item routingRequest : RoutingRequest;
        in item lineRoutes : LineRoutes;
        in item labelPlacements : LabelPlacements;
    }
    interface def RendererRoutingCalls {
        doc /* The renderer asks for the routes of the lines it draws, the places of their labels and the line ends, and gives the routing the route of each line as drawn. */
        end caller : RendererRoutingCallsPort;
        end provider : ~RendererRoutingCallsPort;
        flow of RoutingRequest from caller.routingRequest to provider.routingRequest;
        flow of LineRoutes from provider.lineRoutes to caller.lineRoutes;
        flow of LabelPlacements from provider.labelPlacements to caller.labelPlacements;
    }
    port def GestureRoutingCallsPort {
        doc /* The calling end of the interface GestureRoutingCalls: what the caller sends and what it receives. */
        out item routingRequest : RoutingRequest;
        in item snapPoints : SnapPoints;
        in item lineRoutes : LineRoutes;
    }
    interface def GestureRoutingCalls {
        doc /* The gestures ask for the places where a line may end and for a route while a line is drawn, moved or reconnected. */
        end caller : GestureRoutingCallsPort;
        end provider : ~GestureRoutingCallsPort;
        flow of RoutingRequest from caller.routingRequest to provider.routingRequest;
        flow of SnapPoints from provider.snapPoints to caller.snapPoints;
        flow of LineRoutes from provider.lineRoutes to caller.lineRoutes;
    }
    port def KeyboardGeometryCallsPort {
        doc /* The calling end of the interface KeyboardGeometryCalls: what the caller sends and what it receives. */
        out item nodeBoxes : NodeBoxes;
        in item boxMeasures : BoxMeasures;
    }
    interface def KeyboardGeometryCalls {
        doc /* The keyboard logic uses the box and distance measures of the drawing to place new elements and to centre a found node. */
        end caller : KeyboardGeometryCallsPort;
        end provider : ~KeyboardGeometryCallsPort;
        flow of NodeBoxes from caller.nodeBoxes to provider.nodeBoxes;
        flow of BoxMeasures from provider.boxMeasures to caller.boxMeasures;
    }
    port def PageMeasureCallsPort {
        doc /* The calling end of the interface PageMeasureCalls: what the caller sends and what it receives. */
        out item drawnLines : DrawnLines;
        in item lineMeasures : LineMeasures;
    }
    interface def PageMeasureCalls {
        doc /* The page entry hands over the lines as drawn and receives the crossings, the routing goals that fail, the readability bar and the routes to store. */
        end caller : PageMeasureCallsPort;
        end provider : ~PageMeasureCallsPort;
        flow of DrawnLines from caller.drawnLines to provider.drawnLines;
        flow of LineMeasures from provider.lineMeasures to caller.lineMeasures;
    }
    port def RendererGestureCallsPort {
        doc /* The calling end of the interface RendererGestureCalls: what the caller sends and what it receives. */
        out item pointerInput : PointerInput;
        in item gesturePlan : GesturePlan;
    }
    interface def RendererGestureCalls {
        doc /* The renderer feeds pointer input to the gesture logic and draws what the logic reports: moving boxes, feedback, the lasso and the connecting line. */
        end caller : RendererGestureCallsPort;
        end provider : ~RendererGestureCallsPort;
        flow of PointerInput from caller.pointerInput to provider.pointerInput;
        flow of GesturePlan from provider.gesturePlan to caller.gesturePlan;
    }
    port def RendererKeyboardCallsPort {
        doc /* The calling end of the interface RendererKeyboardCalls: what the caller sends and what it receives. */
        out item keyInput : KeyInput;
        in item keyAction : KeyAction;
    }
    interface def RendererKeyboardCalls {
        doc /* The renderer feeds key presses to the key map and the keyboard modes, and uses the find, the inline input, the menus and the announcement texts. */
        end caller : RendererKeyboardCallsPort;
        end provider : ~RendererKeyboardCallsPort;
        flow of KeyInput from caller.keyInput to provider.keyInput;
        flow of KeyAction from provider.keyAction to caller.keyAction;
    }
    port def RendererPanelCallsPort {
        doc /* The calling end of the interface RendererPanelCalls: what the caller sends and what it receives. */
        out item nodeSelection : NodeSelection;
        in item paletteChoice : PaletteChoice;
    }
    interface def RendererPanelCalls {
        doc /* The renderer tells the palette and Properties panel what is selected and receives the kind or tool the user picked. */
        end caller : RendererPanelCallsPort;
        end provider : ~RendererPanelCallsPort;
        flow of NodeSelection from caller.nodeSelection to provider.nodeSelection;
        flow of PaletteChoice from provider.paletteChoice to caller.paletteChoice;
    }
    port def RendererAnnouncementCallsPort {
        doc /* The calling end of the interface RendererAnnouncementCalls: what the caller sends and what it receives. */
        out item announcementText : InterfacesL1::AnnouncementText;
    }
    interface def RendererAnnouncementCalls {
        doc /* The renderer says what happened through the live region of the page. */
        end caller : RendererAnnouncementCallsPort;
        end provider : ~RendererAnnouncementCallsPort;
        flow of InterfacesL1::AnnouncementText from caller.announcementText to provider.announcementText;
    }
    port def PageRenderCallsPort {
        doc /* The calling end of the interface PageRenderCalls: what the caller sends and what it receives. */
        out item renderRequest : RenderRequest;
        in item drawnDiagram : InterfacesL1::DrawnDiagram;
        in item diagramIntent : InterfacesL1::DiagramIntent;
    }
    interface def PageRenderCalls {
        doc /* The page entry gives the renderer a view model with its layout to draw and takes back the drawn diagram and the intents the user makes on it. */
        end caller : PageRenderCallsPort;
        end provider : ~PageRenderCallsPort;
        flow of RenderRequest from caller.renderRequest to provider.renderRequest;
        flow of InterfacesL1::DrawnDiagram from provider.drawnDiagram to caller.drawnDiagram;
        flow of InterfacesL1::DiagramIntent from provider.diagramIntent to caller.diagramIntent;
    }
    port def GestureSupportCallsPort {
        doc /* The calling end of the interface GestureSupportCalls: what the caller sends and what it receives. */
        in item dragReport : DragReport;
    }
    interface def GestureSupportCalls {
        doc /* The gesture logic uses the test gesture types of the shared helpers to report what a driven drag did. */
        end caller : GestureSupportCallsPort;
        end provider : ~GestureSupportCallsPort;
        flow of DragReport from provider.dragReport to caller.dragReport;
    }
    port def PageMenuCallsPort {
        doc /* The calling end of the interface PageMenuCalls: what the caller sends and what it receives. */
        out item menuRequest : MenuRequest;
        in item menuChoice : MenuChoice;
    }
    interface def PageMenuCalls {
        doc /* The page entry shows the View menu and the list of shortcuts with the menu and shortcut code of the keyboard. */
        end caller : PageMenuCallsPort;
        end provider : ~PageMenuCallsPort;
        flow of MenuRequest from caller.menuRequest to provider.menuRequest;
        flow of MenuChoice from provider.menuChoice to caller.menuChoice;
    }
    port def PanelAnnouncementCallsPort {
        doc /* The calling end of the interface PanelAnnouncementCalls: what the caller sends and what it receives. */
        out item announcementText : InterfacesL1::AnnouncementText;
    }
    interface def PanelAnnouncementCalls {
        doc /* The palette and Properties panel say what happened through the live region of the page. */
        end caller : PanelAnnouncementCallsPort;
        end provider : ~PanelAnnouncementCallsPort;
        flow of InterfacesL1::AnnouncementText from caller.announcementText to provider.announcementText;
    }
    port def PagePanelCallsPort {
        doc /* The calling end of the interface PagePanelCalls: what the caller sends and what it receives. */
        out item panelState : PanelState;
        in item panelChange : PanelChange;
    }
    interface def PagePanelCalls {
        doc /* The page entry sizes, hides and shows the panels and the path strip, and learns when the user changed them. */
        end caller : PagePanelCallsPort;
        end provider : ~PagePanelCallsPort;
        flow of PanelState from caller.panelState to provider.panelState;
        flow of PanelChange from provider.panelChange to caller.panelChange;
    }
    port def PageSupportCallsPort {
        doc /* The calling end of the interface PageSupportCalls: what the caller sends and what it receives. */
        out item announcementText : InterfacesL1::AnnouncementText;
        in item dragReport : DragReport;
    }
    interface def PageSupportCalls {
        doc /* The page entry uses the shared helpers of the web pages: it says what happened through the live region, spotlights an element for the tutor and takes the test gesture types. */
        end caller : PageSupportCallsPort;
        end provider : ~PageSupportCallsPort;
        flow of InterfacesL1::AnnouncementText from caller.announcementText to provider.announcementText;
        flow of DragReport from provider.dragReport to caller.dragReport;
    }
}

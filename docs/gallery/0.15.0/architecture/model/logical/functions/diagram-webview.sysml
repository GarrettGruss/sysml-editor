package FnDiagramWebview {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import InnerDiagramWebview::*;
    doc /* The functions of DiagramWebview, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Placement {
        doc /* Functions of AutoLayout about placement of nodes, groups and sequence views. */
        #SystemFunction action def LayoutDiagramNodes {
            doc /* Place the nodes that have no stored position, one level of nesting at a time with ELK: nodes with a stored position stay, containers grow to fit their children and ports sit on the border of their owner. */
            @Code { glob = "src/webview/diagram/layout.ts"; symbol = "layoutDiagram"; }
            @Code { glob = "src/webview/diagram/layout.ts"; place = "async function layoutDiagramFlat"; }
            in item layoutRequest : LayoutRequest;
            out item layoutResult : LayoutResult;
        }
        #SystemFunction action def TakeTurnsOutOfLines {
            doc /* After a layout compare each line that the user has not routed with routes of fewer turns and take the simpler one when it breaks no goal of the router, adds no crossing, keeps its distance from other lines and leaves room for its label. */
            @Code { glob = "src/webview/diagram/route-simplify.ts"; symbol = "simplifyRoutes"; }
        }
        #SystemFunction action def KeepHandRoutes {
            doc /* In Auto Layout carry each line that the user routed by hand along with its two nodes: it keeps the sides it leaves and enters on and the number and order of its bends, and where the plain transfer breaks the rules of the router its legs are moved until it meets them; a route that cannot be kept is drawn again and the layout counts it. */
            @Code { glob = "src/webview/diagram/keep-routes.ts"; symbol = "keepRoutes"; }
            @Code { glob = "src/webview/diagram/keep-routes.ts"; symbol = "carryRoute"; }
            @Code { glob = "src/webview/diagram/auto-layout.ts"; place = "async function withHandRoutes("; }
        }
        #SystemFunction action def LayoutSelection {
            doc /* Lay out again only the selected nodes, what is nested in them and the lines among them, and put the result where it overlaps no other node. */
            @Code { glob = "src/webview/diagram/selection-layout.ts"; }
            in item layoutRequest : LayoutRequest;
            out item layoutResult : LayoutResult;
        }
        #SystemFunction action def PlaceLayoutGroups {
            doc /* Treat each layout group as one more level of the layout and arrange its members as a row, a column, columns, a tree, a radial, a stress or a grid arrangement; a diagram without groups is left alone. */
            @Code { glob = "src/webview/diagram/layout-groups.ts"; symbol = "withGroups"; }
            @Code { glob = "src/webview/diagram/layout-groups.ts"; symbol = "line"; }
            @Code { glob = "src/webview/diagram/layout-groups.ts"; symbol = "layoutByAlgorithm"; }
            in item layoutRequest : LayoutRequest;
            out item layoutResult : LayoutResult;
        }
        #SystemFunction action def ReplaceChangedGroups {
            doc /* After a change of layout groups, lay out only the groups that changed where they stand and move another node only as far as a group needs its place. */
            @Code { glob = "src/webview/diagram/group-placement.ts"; }
            in item layoutRequest : LayoutRequest;
            out item layoutResult : LayoutResult;
        }
        #SystemFunction action def ChooseLayoutStrategy {
            doc /* Decide from the lines between the units of a level which arrangement to try (hub, two sides, columns and others) and offer each as groups that the diagram does not store. */
            @Code { glob = "src/webview/diagram/layout-strategies.ts"; }
            in item layoutRequest : LayoutRequest;
        }
        #SystemFunction action def ChooseBestLayout {
            doc /* Try the layouts that the strategies and directions offer, count the crossings each would draw, and keep the one that is better by this order: fewer problems other than crossings, then meeting the readability bar, then crossings weighed against turns (one crossing for four turns), then size; the known look changes only for a clearly better one. */
            @Code { glob = "src/webview/diagram/{auto-layout,layout-score}.ts"; }
            in item layoutRequest : LayoutRequest;
            out item layoutResult : LayoutResult;
        }
        #SystemFunction action def SizeNodesForLines {
            doc /* Make a node large enough that the lines ending on it keep a least distance between their ends. */
            @Code { glob = "src/webview/diagram/layout-size.ts"; }
        }
        #SystemFunction action def ShapeLinesAcrossGroups {
            doc /* Say where each line between layout groups, and each line of a node with many lines, may start, end and run, and hand them to the channel router. */
            @Code { glob = "src/webview/diagram/layout-lines.ts"; }
            in item layoutRequest : LayoutRequest;
            out item layoutResult : LayoutResult;
        }
        #SystemFunction action def LayoutSequenceView {
            doc /* Place the lifelines of a sequence view in columns and the messages down the page in time order; only the column order and widths are stored. */
            @Code { glob = "src/webview/diagram/sequence-layout.ts"; }
            in item layoutRequest : LayoutRequest;
            out item layoutResult : LayoutResult;
        }
    }

    package LineRouting {
        doc /* Functions of EdgeRouting about routes, line ends, labels, crossings and the readability bar. */
        #SystemFunction action def RouteLines {
            doc /* Compute orthogonal routes for the lines that have none, attach the ends to the nodes, spread lines that share a side and name the routing goals a route fails. */
            @Code { glob = "src/webview/diagram/routing.ts"; symbol = "edgeRoute"; }
            @Code { glob = "src/webview/diagram/routing.ts"; symbol = "routeOrthogonal"; }
            @Code { glob = "src/webview/diagram/routing.ts"; symbol = "routeIntentFailures"; }
            in item routingRequest : RoutingRequest;
            out item lineRoutes : LineRoutes;
        }
        #SystemFunction action def RouteLinesTogether {
            doc /* Route a set of lines together on one grid so that a line makes way for another: lines between the same two nodes run side by side, crossings cost most and nodes cannot be crossed. */
            @Code { glob = "src/webview/diagram/channel-router.ts"; symbol = "routeChannels"; }
            in item routingRequest : RoutingRequest;
            out item lineRoutes : LineRoutes;
        }
        #SystemFunction action def EditRouteByHand {
            doc /* Move segments, drag bends and add bends of a route, keep its ends on the snap points and say when the adjusted route leaves the frame of its ends or runs through a node. This is one of three separate checks for a stale line (see KeepOrDropStoredRoute). */
            @Code { glob = "src/webview/diagram/route-edit.ts"; }
            out item lineRoutes : LineRoutes;
        }
        #SystemFunction action def PlaceLineLabels {
            doc /* Place the label of a line from its stored offset, wrap it and keep it clear of nodes, of the text of nodes and of other lines. A label stands beside its own line, clearly nearer to it than to any other; where that is not possible it stands on its own line, whose drawing its background interrupts, and where it covers the least; the layout keeps room for the labels of lines between two nodes and for the loops of a side. */
            @Code { glob = "src/webview/diagram/labels.ts"; }
            @Code { glob = "src/webview/diagram/label-on-line.ts"; }
            out item labelPlacements : LabelPlacements;
        }
        #SystemFunction action def SeparateOverlappingLines {
            doc /* As the last step of the routes of an automatic layout, move a stretch of a line that lies on the same track as another line, or nearer than 8 px beside it, to the nearest free track, at least 8 px away where there is room; a stored route, a route of the user, a message and the branches of a tree of specialisations stay. */
            @Code { glob = "src/webview/diagram/line-overlap.ts"; }
            out item lineRoutes : LineRoutes;
        }
        #SystemFunction action def SnapLineEnds {
            doc /* Give each node shape the places where a line may end and pick the one nearest to a point. */
            @Code { glob = "src/webview/diagram/snap.ts"; }
            out item snapPoints : SnapPoints;
        }
        #SystemFunction action def PlaceSelfLoops {
            doc /* Give each self-transition its own loop outside the node, on the right, left, bottom and top in turn, and stack the labels of a side beyond the outermost loop. */
            @Code { glob = "src/webview/diagram/loops.ts"; }
        }
        #SystemFunction action def CheckRoutingGoals {
            doc /* Name the goals of the automatic router in order of priority and report which of them a route fails. */
            @Code { glob = "src/webview/diagram/routing-intents.ts"; }
            out item lineMeasures : LineMeasures;
        }
        #SystemFunction action def CountCrossings {
            doc /* Find where drawn lines cross, for the hops drawn on them and for the measures the host reads. */
            @Code { glob = "src/webview/diagram/crossings.ts"; }
            in item drawnLines : DrawnLines;
            out item lineMeasures : LineMeasures;
        }
        #SystemFunction action def MeasureReadabilityBar {
            doc /* Count what makes a drawn diagram hard to read (crossings, lines through nodes, overlaps, lines on one track, labels over nodes, nodes outside the frame) with the same rules as the command line grader. */
            @Code { glob = "src/webview/diagram/bar.ts"; }
            in item drawnLines : DrawnLines;
            out item lineMeasures : LineMeasures;
        }
        #SystemFunction action def RecordDrawnRoutes {
            doc /* Keep the route of every line as it is drawn, after spreading and stubs, so that the saved file holds what is on the screen. */
            @Code { glob = "src/webview/diagram/drawn-routes.ts"; }
            out item lineRoutes : LineRoutes;
        }
        #SystemFunction action def CheckDrawnGeometry {
            doc /* Check a drawn diagram for labels crossed by their own line and labels over nodes, for the test interface. */
            @Code { glob = "src/webview/diagram/metrics.ts"; }
            in item drawnLines : DrawnLines;
        }
    }

    package Drawing {
        doc /* Functions of Renderer about drawing, zoom, focus and detail. */
        #SystemFunction action def DrawDiagram {
            doc /* Draw nodes, compartments and lines of the view model in the SysML notation, as SVG that takes its colours from the editor theme; the frame and the exported picture contain every route and every label. A succession flow has its own line (solid, an open arrow, the item as label) and a flow its own; the text of a line's label stands on a ground in the colour behind it, which covers no node or arrow head and takes no pointer events; a description uses the width of its box, at most three lines. */
            @Code { glob = "src/webview/diagram/renderer.ts"; place = "render(viewModel: ViewModel, layout: LayoutResult): void {"; }
            @Code { glob = "src/webview/diagram/svg.ts"; symbol = "buildSvg"; }
            in item renderRequest : RenderRequest;
            out item drawnDiagram : InterfacesL1::DrawnDiagram;
        }
        #SystemFunction action def DrawSwimlanes {
            doc /* Place the actions of an Action Flow view in one lane per performer, side by side, in flow order, and draw the lanes and a dashed frame that lines may cross; nothing about a lane is stored. The gap between two lanes is made wide enough for the labels of the lines that stand in it. */
            @Code { glob = "src/webview/diagram/swimlanes.ts"; }
            in item renderRequest : RenderRequest;
        }
        #SystemFunction action def DrawGroupOutlines {
            doc /* Draw the outline and title of a layout group: always for a dashed group, and only while a member is selected for the others; the outline stands above the fill of the boxes its members lie in and below the members and the lines. */
            @Code { glob = "src/webview/diagram/group-hulls.ts"; }
        }
        #SystemFunction action def ShowLegend {
            doc /* List the kinds of nodes and lines drawn now, once each (a succession flow is listed apart from a flow), in a legend that can be switched off. */
            @Code { glob = "src/webview/diagram/legend.ts"; }
        }
        #SystemFunction action def MarkNodesWithDiagrams {
            doc /* Draw a small square mark on a node that has a diagram of its own, which opens that diagram. */
            @Code { glob = "src/webview/diagram/marker.ts"; }
        }
        #SystemFunction action def EditDiagramFrame {
            doc /* Select the frame, legend or banner on the canvas, change its text in place or remove it. */
            @Code { glob = "src/webview/diagram/renderer.ts"; place = "selectFramePart(part: FramePart)"; }
            @Code { glob = "src/webview/diagram/renderer.ts"; place = "openFrameEditor(part: FramePart)"; }
            @Code { glob = "src/webview/diagram/renderer.ts"; place = "private removeFramePart(part: FramePart)"; }
        }
        #SystemFunction action def ResetHandRoute {
            doc /* Give a line that the user routed by hand back to the automatic routing and take its mark away (Reset Route in the line menu and in Properties). */
            @Code { glob = "src/webview/diagram/renderer.ts"; place = "private resetRoute("; }
        }
        #SystemFunction action def ExportDiagramImage {
            doc /* Produce the SVG for save and copy as image, in a fixed light palette, with its title and description. */
            @Code { glob = "src/webview/diagram/renderer.ts"; place = "toSvgString(theme: PngTheme, o"; }
            @Code { glob = "src/webview/diagram/svg.ts"; symbol = "wrapStandalone"; }
            @Code { glob = "src/webview/diagram/summary.ts"; symbol = "diagramDescription"; }
            @Code { glob = "src/webview/diagram/export-map.ts"; }
            out item drawnDiagram : InterfacesL1::DrawnDiagram;
        }
        #SystemFunction action def ZoomAndPan {
            doc /* Zoom with the wheel and pan with the arrow keys, fit the diagram to the window and pan only as far as an item needs to come clear of the panels. */
            @Code { glob = "src/webview/diagram/{view-input,reveal}.ts"; }
        }
        #SystemFunction action def FocusOnSelection {
            doc /* Dim everything except the selection, its lines and their other ends with their owners. */
            @Code { glob = "src/webview/diagram/focus.ts"; }
        }
        #SystemFunction action def ReduceDetailWhenZoomedOut {
            doc /* Hide compartments, documentation and line labels below a zoom at which they would be unreadable, and draw the name larger in the same box. */
            @Code { glob = "src/webview/diagram/zoom-detail.ts"; }
        }
        #SystemFunction action def CullOffscreenNodes {
            doc /* Leave out the nodes outside the visible area of a very large diagram. */
            @Code { glob = "src/webview/diagram/cull.ts"; }
        }
    }

    package PointerGestures {
        doc /* Functions of Gestures about pointer gestures. */
        #SystemFunction action def SelectAndMoveNodes {
            doc /* Select with a click or a rubber band, move and resize with snapping to a grid, nest a node by dropping it on a container; each gesture ends in one undoable edit. */
            @Code { glob = "src/webview/diagram/interaction.ts"; place = "pointerDown(e: PointerInput)"; }
            @Code { glob = "src/webview/diagram/interaction.ts"; symbol = "planMove"; }
            @Code { glob = "src/webview/diagram/interaction.ts"; symbol = "rubberBand"; }
            @Code { glob = "src/webview/diagram/scene.ts"; }
            in item pointerInput : PointerInput;
            out item gesturePlan : GesturePlan;
        }
        #SystemFunction action def LassoSelect {
            doc /* Select every node and line that a freehand loop touches. */
            @Code { glob = "src/webview/diagram/lasso.ts"; }
            in item pointerInput : PointerInput;
            out item gesturePlan : GesturePlan;
        }
        #SystemFunction action def ShowHelperLines {
            doc /* While nodes are dragged, line up their edges and centres with those of the neighbours and draw the helper lines. */
            @Code { glob = "src/webview/diagram/guides.ts"; }
            in item pointerInput : PointerInput;
            out item gesturePlan : GesturePlan;
        }
        #SystemFunction action def ConnectNodes {
            doc /* Draw the ghost line from a source to the pointer, say which nodes a tool may connect, place the quick-connect handles and move the end of a line to another node; a succession flow joins features, as a flow does, and its end is not moved onto a control node. */
            @Code { glob = "src/webview/diagram/connect.ts"; }
            in item pointerInput : PointerInput;
            out item gesturePlan : GesturePlan;
        }
        #SystemFunction action def AlignAndArrangeNodes {
            doc /* Align, distribute, arrange in a row, a column or a grid, and make nodes the same size; ports and nested nodes move with their owner. */
            @Code { glob = "src/webview/diagram/{align,arrange}.ts"; }
            out item gesturePlan : GesturePlan;
        }
    }

    package Keys {
        doc /* Functions of Keyboard about keys, menus and announcements. */
        #SystemFunction action def ResolveKeyAction {
            doc /* Turn a key press into an action through the one key map that the shortcut list is made from. */
            @Code { glob = "src/webview/diagram/keymap.ts"; }
            in item keyInput : KeyInput;
            out item keyAction : KeyAction;
        }
        #SystemFunction action def EditByKeyboardMode {
            doc /* Move, resize, connect, nest and pick by keys alone in modes that replace dragging; each mode says what it does and ends in the same edit a drag sends. */
            @Code { glob = "src/webview/diagram/key-modes.ts"; }
            in item keyInput : KeyInput;
            out item keyAction : KeyAction;
        }
        #SystemFunction action def FindInDiagram {
            doc /* Search the labels of the nodes shown, step through the matches and centre the match; a node is also found by the whole path of its type, though its label shows only the last name. */
            @Code { glob = "src/webview/diagram/find.ts"; }
        }
        #SystemFunction action def EditLabelInline {
            doc /* Name, rename or describe an element in a field over the canvas; Enter saves, Escape cancels and a check shows a problem under the field. The text stays while the window or another view takes the focus; when another field opens in its place the text is saved, and when its element leaves the diagram the user is told what was not saved. */
            @Code { glob = "src/webview/diagram/inline-input.ts"; }
        }
        #SystemFunction action def ShowContextMenu {
            doc /* Open a context menu that works by keyboard and stays inside the window. */
            @Code { glob = "src/webview/diagram/menu.ts"; }
            in item menuRequest : MenuRequest;
            out item menuChoice : MenuChoice;
        }
        #SystemFunction action def ListShortcuts {
            doc /* List every key of the diagram editor, and for each pointer action how it is done without a pointer, from the one key map. */
            @Code { glob = "src/webview/diagram/shortcuts.ts"; }
            in item menuRequest : MenuRequest;
        }
        #SystemFunction action def AnnounceSelection {
            doc /* Say what an item is when it is reached or selected: its name, its lane, its place in the Tab order, its number of lines and its layout group. */
            @Code { glob = "src/webview/diagram/names.ts"; }
            out item announcementText : InterfacesL1::AnnouncementText;
        }
    }

    package PanelContent {
        doc /* Functions of PaletteAndProperties about panel content. */
        #SystemFunction action def ChooseFromPalette {
            doc /* Offer the element kinds and connection tools valid for the diagram and start creating one. */
            @Code { glob = "src/webview/diagram/tools.ts"; place = "setDiagram(vm: ViewModel): void"; }
            @Code { glob = "src/webview/diagram/tools.ts"; place = "setTool(t: Tool | undefined)"; }
            in item nodeSelection : NodeSelection;
            out item paletteChoice : PaletteChoice;
        }
        #SystemFunction action def ShowNodeProperties {
            doc /* Show what is inside, connected, typed by, satisfied and shown elsewhere for the selected node, and let the user change its name, type, multiplicity and documentation. */
            @Code { glob = "src/webview/diagram/tools.ts"; place = "setSelection(vm: ViewModel | undefined"; }
            @Code { glob = "src/webview/diagram/tools.ts"; place = "private build(node: VmNode)"; }
            @Code { glob = "src/webview/diagram/relations.ts"; symbol = "renderRelations"; }
            in item nodeSelection : NodeSelection;
        }
        #SystemFunction action def ShowDrillDownPath {
            doc /* Show the path to the open diagram with Go Up and Open Inside and the notice of unsaved changes, shortened when it does not fit. */
            @Code { glob = "src/webview/diagram/path-strip.ts"; }
            in item panelState : PanelState;
        }
        #SystemFunction action def ResizeAndHidePanels {
            doc /* Show, hide and resize the palette and the Properties panel by pointer and by keys, and keep the choice for the user and never in the diagram file. */
            @Code { glob = "src/webview/diagram/panels.ts"; }
            in item panelState : PanelState;
            out item panelChange : PanelChange;
        }
    }

    package Page {
        doc /* Functions of PageEntry about the page: messages, layout on request, toolbar and export. */
        #SystemFunction action def HandleHostMessages {
            doc /* Redraw from the view model and apply the selections, settings and test gestures that the host sends. */
            @Code { glob = "src/webview/diagram/main.ts"; place = "(ev: MessageEvent<HostToWebview>)"; }
            in item diagramViewModel : InterfacesL1::DiagramToDraw;
        }
        #SystemFunction action def PostIntentToHost {
            doc /* Send a model or layout intent, a selection or a navigation request to the host. */
            @Code { glob = "src/webview/diagram/main.ts"; place = "const post = (m: WebviewToHost)"; }
            @Code { glob = "src/webview/diagram/main.ts"; place = "function sendEdit("; }
            out item diagramIntent : InterfacesL1::DiagramIntent;
        }
        #SystemFunction action def ReportDrawnMetrics {
            doc /* Tell the host the crossings, the failed routing goals and the readability bar measured from the drawn routes. */
            @Code { glob = "src/webview/diagram/main.ts"; place = "const pairs = renderer.crossingPairs()"; }
            in item lineMeasures : LineMeasures;
        }
        #SystemFunction action def LayOutOnRequest {
            doc /* Lay out the whole diagram or only the selection when the user or the host asks, and when layout groups or the strategy change, take turns out of the automatic lines, put back the routes the user drew by hand and send the result as one edit. */
            @Code { glob = "src/webview/diagram/main.ts"; place = "async function autoLayout("; }
            @Code { glob = "src/webview/diagram/main.ts"; place = "async function layoutGroups("; }
            in item layoutRequest : LayoutRequest;
            out item layoutResult : LayoutResult;
        }
        #SystemFunction action def ShowToolbar {
            doc /* Show the toolbar with Fit, Find, zoom, Lasso, Auto-layout, Direction, the View menu, Snap, Guides and the shortcut list. */
            @Code { glob = "src/webview/diagram/main.ts"; place = "function toolbar(): void"; }
            in item menuRequest : MenuRequest;
            out item menuChoice : MenuChoice;
        }
        #SystemFunction action def KeepViewChoices {
            doc /* Keep the choices of this view (snap, guides, line hops, zoom detail, focus, panels, zoom position) with the view and take the defaults from the settings. */
            @Code { glob = "src/webview/diagram/main.ts"; place = "const viewDefaults"; }
            @Code { glob = "src/webview/diagram/main.ts"; place = "function setZoomDetail("; }
            in item panelState : PanelState;
        }
        #SystemFunction action def ExportPageAsPng {
            doc /* Compose a picture of the page as it looks, with the editor theme and within a size cap, and copy it or send it to the host. */
            @Code { glob = "src/webview/diagram/main.ts"; place = "async function exportPng("; }
            @Code { glob = "src/webview/diagram/main.ts"; place = "async function copyPng("; }
            in item renderRequest : RenderRequest;
        }
        #SystemFunction action def RunTestGesture {
            doc /* Perform a gesture sent by a test or by the agent that drives the editor, as a user would, and report what happened. */
            @Code { glob = "src/webview/diagram/main.ts"; place = "const report = await renderer.testGesture(m.gesture)"; }
            in item uiGesture : InterfacesL1::UiGesture;
            out item dragReport : DragReport;
        }
    }

    package Support {
        doc /* Functions of WebviewSupport about support shared by the web pages. */
        #SystemFunction action def AnnounceToScreenReader {
            doc /* Say what happened in a hidden live region without moving focus, once for a burst of changes. */
            @Code { glob = "src/webview/shared/announce.ts"; }
            in item announcementText : InterfacesL1::AnnouncementText;
        }
        #SystemFunction action def HighlightForTutor {
            doc /* Dim the page and spotlight one element with a callout and a close button. */
            @Code { glob = "src/webview/shared/highlight.ts"; }
        }
    }
}

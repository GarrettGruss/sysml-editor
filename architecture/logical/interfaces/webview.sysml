/* Interface inventory: the postMessage protocols. One item def per message type of each webview, tagged WebviewMessageType, the payload items, and one port def and interface def per webview. The sources are src/diagram/protocol.ts, src/requirements/protocol.ts, src/model-service/properties.ts, src/tree/search-view.ts and src/markdown. */
package SysMLEditorWebview {
    private import ScalarValues::*;
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;

    doc /* The message protocol between the extension host and each webview (diagram, requirements, properties, search, Markdown preview): one item def per message type, tagged WebviewMessageType, payload items, and one port def and interface def per webview. A webview sends and receives only through postMessage; the host forwards intents to the language server. See CONVENTIONS.md, section Webview message. */

    /* ---- Diagram ---- */

    item def DiagramRender {
        doc /* Draw the diagram: the host sends the view model (nodes, edges, style) of the current document. generation counts document loads; the webview echoes it in its edits so stale edits are dropped. The webview lays out and draws it. Direction: host to webview. */
        @WebviewMessageType { messageType = "render"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute viewModel : String;
        attribute generation : Integer;
    }

    item def DiagramCopyImage {
        doc /* Copy the whole diagram to the clipboard as a PNG; the webview answers with copyResult. Direction: host to webview. */
        @WebviewMessageType { messageType = "copyImage"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
        attribute theme : String;
    }

    item def DiagramExportPng {
        doc /* Render the whole diagram as PNG, or as SVG text with svg set; the webview answers with pngResult. maxWidth caps the width in pixels (default 1600); panels draws the editor window with palette and properties panel for test artifacts. Direction: host to webview. */
        @WebviewMessageType { messageType = "exportPng"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
        attribute theme : String;
        attribute svg : Boolean [0..1];
        attribute maxWidth : Integer [0..1];
        attribute panels : Boolean [0..1];
    }

    item def DiagramGetMetrics {
        doc /* Ask for the measured geometry of the drawing (used by tests and the agent UI tools); answered with metricsResult. Direction: host to webview. */
        @WebviewMessageType { messageType = "getMetrics"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
    }

    item def DiagramCommand {
        doc /* Run a diagram command in the webview: autoLayout, fit, zoomIn, zoomOut, selectAll, toggleSnap, toggleHelperLines or one of the 14 align and arrange commands. whole makes auto-layout lay out the whole diagram even when nodes are selected (the agent tool). Direction: host to webview. */
        @WebviewMessageType { messageType = "command"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute name : String;
        attribute whole : Boolean [0..1];
    }

    item def DiagramResetHover {
        doc /* The host cleared its hover state: the webview reports its next hover even when unchanged. Direction: host to webview. */
        @WebviewMessageType { messageType = "resetHover"; webview = "diagram"; direction = WebviewDirection::hostToView; }
    }

    item def DiagramSelect {
        doc /* Select these nodes or edges in the drawing (selection from the tree or a tool). Direction: host to webview. */
        @WebviewMessageType { messageType = "select"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute ids : String [0..*];
    }

    item def DiagramTestGesture {
        doc /* Replay a user gesture (click, drag, resize, connect, menu, key) for the agent UI tools and tests; answered with gestureResult. Direction: host to webview. */
        @WebviewMessageType { messageType = "testGesture"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
        attribute gesture : String;
    }

    item def DiagramHighlight {
        doc /* The tutor: spotlight a node (node) or a CSS selector with a callout text; answered with gestureResult (an error when the target is missing). Direction: host to webview. */
        @WebviewMessageType { messageType = "highlight"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
        attribute node : String [0..1];
        attribute selector : String [0..1];
        attribute text : String;
    }

    item def DiagramClearHighlights {
        doc /* Remove the tutor highlight and callout. Direction: host to webview. */
        @WebviewMessageType { messageType = "clearHighlights"; webview = "diagram"; direction = WebviewDirection::hostToView; }
    }

    item def DiagramTypeSuggestionsResult {
        doc /* The answer to typeSuggestions: the matching types as name, qualified name and whether each is a library element. Direction: host to webview. */
        @WebviewMessageType { messageType = "typeSuggestionsResult"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
        attribute items : String [0..*];
    }

    item def DiagramNameCheckResult {
        doc /* The answer to nameCheck: the reason the name cannot be used (absent when it is fine) and the default name of the kind. Direction: host to webview. */
        @WebviewMessageType { messageType = "nameCheckResult"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
        attribute problem : String [0..1];
        attribute suggested : String [0..1];
    }

    item def DiagramNotice {
        doc /* A model edit was refused or failed; shown in the properties panel as well as in a notification. Direction: host to webview. */
        @WebviewMessageType { messageType = "notice"; webview = "diagram"; direction = WebviewDirection::hostToView; }
        attribute text : String;
    }

    item def DiagramEditRejected {
        doc /* The host did not apply the last diagram edit (stale or refused): the webview draws the committed state again. Direction: host to webview. */
        @WebviewMessageType { messageType = "editRejected"; webview = "diagram"; direction = WebviewDirection::hostToView; }
    }

    item def DiagramEditApplied {
        doc /* The host applied the last diagram edit; sent after any render it caused, so a preview is dropped even when the drawing did not change. Direction: host to webview. */
        @WebviewMessageType { messageType = "editApplied"; webview = "diagram"; direction = WebviewDirection::hostToView; }
    }

    item def DiagramReady {
        doc /* The webview loaded and waits for the first render. Direction: webview to host. */
        @WebviewMessageType { messageType = "ready"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
    }

    item def DiagramRendered {
        doc /* The first drawing is done; reports the layout and render times in milliseconds (webview clock). Direction: webview to host. */
        @WebviewMessageType { messageType = "rendered"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute layoutMs : Integer;
        attribute renderMs : Integer;
    }

    item def DiagramLayoutChanged {
        doc /* Positions the webview computed for nodes that had none (relative to the parent node) and the routes of edges; kept as an unsaved layout. Direction: webview to host. */
        @WebviewMessageType { messageType = "layoutChanged"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute nodes : DiagramNodeBox [0..*];
        attribute edges : DiagramEdgePoints [0..*];
    }

    item def DiagramCrossings {
        doc /* The line crossings of the drawing after a layout or render; the diagram lint reads them for the Problems view. Direction: webview to host. */
        @WebviewMessageType { messageType = "crossings"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute edgeCrossings : Integer;
        attribute pairs : DiagramCrossingPair [0..*];
    }

    item def DiagramEditMessage {
        doc /* A user edit of the diagram file only (move, resize, auto-layout, style, compartments, edge layout, remove), one undoable step. generation is that of the last render the edit was made on. Direction: webview to host. */
        @WebviewMessageType { messageType = "edit"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute edit : DiagramEdit;
        attribute generation : Integer [0..1];
    }

    item def DiagramSelection {
        doc /* The ids of the selected nodes changed. Direction: webview to host. */
        @WebviewMessageType { messageType = "selection"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute ids : String [0..*];
    }

    item def DiagramHover {
        doc /* The node or edge id under the pointer; id is absent when the pointer left the diagram. Throttled. Direction: webview to host. */
        @WebviewMessageType { messageType = "hover"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute id : String [0..1];
    }

    item def DiagramRelink {
        doc /* Re-link an unresolved node: the host shows a picker of elements of the kind it had. Direction: webview to host. */
        @WebviewMessageType { messageType = "relink"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute id : String;
    }

    item def DiagramNodeCommand {
        doc /* A node command chosen in the webview menu (show or hide members, display related, hide, fade, pin, filter, expose, style, frame, banner, copy, paste, select same kind or owner). id is the node it was chosen on; ids the selection, for copy. Direction: webview to host. */
        @WebviewMessageType { messageType = "nodeCommand"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute command : String;
        attribute id : String [0..1];
        attribute ids : String [0..*];
    }

    item def DiagramModel {
        doc /* A model edit requested by a gesture (add, connect, reconnect, rename, set properties, delete, duplicate, redefine, nest and others). The host asks for names, runs the operation, saves the text and answers with a new render. Direction: webview to host. */
        @WebviewMessageType { messageType = "model"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute intent : DiagramModelIntent;
        attribute generation : Integer [0..1];
    }

    item def DiagramNameCheck {
        doc /* Is this name free for a new element of kind in the element of node ownerId (the diagram root when absent), or beside node siblingOf, or for renaming? Answered with nameCheckResult. Direction: webview to host. */
        @WebviewMessageType { messageType = "nameCheck"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute requestId : Integer;
        attribute name : String;
        attribute kind : String [0..1];
        attribute ownerId : String [0..1];
        attribute siblingOf : String [0..1];
        attribute rename : Boolean [0..1];
    }

    item def DiagramTypeSuggestions {
        doc /* Completion for the type field of the properties panel; answered with typeSuggestionsResult. Direction: webview to host. */
        @WebviewMessageType { messageType = "typeSuggestions"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute requestId : Integer;
        attribute id : String;
        attribute query : String;
    }

    item def DiagramDropElements {
        doc /* Qualified names dropped from the Model tree onto the canvas (MIME type application/vnd.sysml-editor.elements); the host adds them as nodes at the point. Direction: webview to host. */
        @WebviewMessageType { messageType = "dropElements"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute names : String [0..*];
        attribute x : Real [0..1];
        attribute y : Real [0..1];
    }

    item def DiagramPngResult {
        doc /* The image the host asked for with exportPng: PNG as base64, the SVG text when svg was requested, or an error. Direction: webview to host. */
        @WebviewMessageType { messageType = "pngResult"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute requestId : Integer;
        attribute base64 : String;
        attribute svg : String [0..1];
        attribute error : String [0..1];
    }

    item def DiagramCopyResult {
        doc /* The PNG made for copyImage as base64, and whether the clipboard took it. Direction: webview to host. */
        @WebviewMessageType { messageType = "copyResult"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute requestId : Integer;
        attribute base64 : String;
        attribute copied : Boolean;
        attribute error : String [0..1];
    }

    item def DiagramMetricsResult {
        doc /* The measured geometry of the drawing: nodes, edges and quality counters (overlaps, crossings, labels over nodes), selection, zoom, palette and properties panel state. Direction: webview to host. */
        @WebviewMessageType { messageType = "metricsResult"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute requestId : Integer;
        attribute metrics : DiagramMetrics;
    }

    item def DiagramGestureResult {
        doc /* The outcome of a testGesture or highlight: an error text, or the drag report (delta asked, applied, snapped). Direction: webview to host. */
        @WebviewMessageType { messageType = "gestureResult"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute requestId : Integer;
        attribute error : String [0..1];
        attribute move : String [0..1];
    }

    item def DiagramOpenAsText {
        doc /* Open the .sysmld file in the text editor (shown when the file does not parse). Direction: webview to host. */
        @WebviewMessageType { messageType = "openAsText"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
    }

    item def DiagramError {
        doc /* The webview hit an error; the host logs it and shows it. Direction: webview to host. */
        @WebviewMessageType { messageType = "error"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
        attribute text : String;
    }

    port def DiagramWebviewPort {
        doc /* postMessage channel between the extension host (this side) and the diagram editor webview (src/webview/diagram, host in src/diagram/diagram-editor.ts), protocol in src/diagram/protocol.ts. Messages the host sends are out items, messages it receives are in items. */
        out item sendRender : DiagramRender;
        out item sendCopyImage : DiagramCopyImage;
        out item sendExportPng : DiagramExportPng;
        out item sendGetMetrics : DiagramGetMetrics;
        out item sendCommand : DiagramCommand;
        out item sendResetHover : DiagramResetHover;
        out item sendSelect : DiagramSelect;
        out item sendTestGesture : DiagramTestGesture;
        out item sendHighlight : DiagramHighlight;
        out item sendClearHighlights : DiagramClearHighlights;
        out item sendTypeSuggestionsResult : DiagramTypeSuggestionsResult;
        out item sendNameCheckResult : DiagramNameCheckResult;
        out item sendNotice : DiagramNotice;
        out item sendEditRejected : DiagramEditRejected;
        out item sendEditApplied : DiagramEditApplied;
        in item receiveReady : DiagramReady;
        in item receiveRendered : DiagramRendered;
        in item receiveLayoutChanged : DiagramLayoutChanged;
        in item receiveCrossings : DiagramCrossings;
        in item receiveEdit : DiagramEditMessage;
        in item receiveSelection : DiagramSelection;
        in item receiveHover : DiagramHover;
        in item receiveRelink : DiagramRelink;
        in item receiveNodeCommand : DiagramNodeCommand;
        in item receiveModel : DiagramModel;
        in item receiveNameCheck : DiagramNameCheck;
        in item receiveTypeSuggestions : DiagramTypeSuggestions;
        in item receiveDropElements : DiagramDropElements;
        in item receivePngResult : DiagramPngResult;
        in item receiveCopyResult : DiagramCopyResult;
        in item receiveMetricsResult : DiagramMetricsResult;
        in item receiveGestureResult : DiagramGestureResult;
        in item receiveOpenAsText : DiagramOpenAsText;
        in item receiveError : DiagramError;
    }
    interface def DiagramWebviewLink {
        doc /* postMessage link between the extension host and the diagram webview. */
        end host : DiagramWebviewPort;
        end view : ~DiagramWebviewPort;
    }

    /* ---- Requirements ---- */

    item def RequirementsRender {
        doc /* Draw the requirements state for a scope (package, file or configurations): table rows, document sections, verification matrix or configurations table; view picks the tab. Direction: host to webview. */
        @WebviewMessageType { messageType = "render"; webview = "requirements"; direction = WebviewDirection::hostToView; }
        attribute panelState : RequirementsState;
        attribute scope : String;
        attribute viewName : String [0..1];
        attribute generation : Integer;
    }

    item def RequirementsNotice {
        doc /* Show an info or error notice in the panel. Direction: host to webview. */
        @WebviewMessageType { messageType = "notice"; webview = "requirements"; direction = WebviewDirection::hostToView; }
        attribute level : String;
        attribute text : String;
    }

    item def RequirementsGetMetrics {
        doc /* Ask for the measured layout of the panel (tests, agent UI tools); answered with metricsResult. Direction: host to webview. */
        @WebviewMessageType { messageType = "getMetrics"; webview = "requirements"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
    }

    item def RequirementsExportPng {
        doc /* Render the panel as an image; answered with pngResult. Direction: host to webview. */
        @WebviewMessageType { messageType = "exportPng"; webview = "requirements"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
    }

    item def RequirementsTestGesture {
        doc /* Replay a user gesture in the panel for the agent UI tools and tests; answered with gestureResult. Direction: host to webview. */
        @WebviewMessageType { messageType = "testGesture"; webview = "requirements"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
        attribute gesture : String;
    }

    item def RequirementsHighlight {
        doc /* The tutor: spotlight the element a CSS selector finds with a callout; answered with gestureResult. Direction: host to webview. */
        @WebviewMessageType { messageType = "highlight"; webview = "requirements"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
        attribute selector : String;
        attribute text : String;
    }

    item def RequirementsClearHighlights {
        doc /* Remove the tutor highlight and callout. Direction: host to webview. */
        @WebviewMessageType { messageType = "clearHighlights"; webview = "requirements"; direction = WebviewDirection::hostToView; }
    }

    item def RequirementsSetView {
        doc /* Switch to the document, matrix, table or configurations view. Direction: host to webview. */
        @WebviewMessageType { messageType = "setView"; webview = "requirements"; direction = WebviewDirection::hostToView; }
        attribute viewName : String;
    }

    item def RequirementsTestWidth {
        doc /* Test only: force the page width in pixels (null restores the window width) and run the layout again; answered with gestureResult. Direction: host to webview. */
        @WebviewMessageType { messageType = "testWidth"; webview = "requirements"; direction = WebviewDirection::hostToView; }
        attribute requestId : Integer;
        attribute width : Integer [0..1];
    }

    item def RequirementsConflict {
        doc /* An edit was not applied because the element changed since the field was opened: show the current text beside the draft. Direction: host to webview. */
        @WebviewMessageType { messageType = "conflict"; webview = "requirements"; direction = WebviewDirection::hostToView; }
        attribute fieldKey : String;
        attribute current : String;
    }

    item def RequirementsReady {
        doc /* The webview loaded and waits for the first render. Direction: webview to host. */
        @WebviewMessageType { messageType = "ready"; webview = "requirements"; direction = WebviewDirection::viewToHost; }
    }

    item def RequirementsSelected {
        doc /* The selected requirement changed (absent: none). Direction: webview to host. */
        @WebviewMessageType { messageType = "selected"; webview = "requirements"; direction = WebviewDirection::viewToHost; }
        attribute qn : String [0..1];
    }

    item def RequirementsIntent {
        doc /* An edit or navigation requested by the user: set a cell, add, move or delete a requirement or section, add or remove a satisfy, verify or derivation relation, add a requirement part or member, choose a variant, navigate, export the matrix. The host plans it with the server, applies and saves it, then renders again. Direction: webview to host. */
        @WebviewMessageType { messageType = "intent"; webview = "requirements"; direction = WebviewDirection::viewToHost; }
        attribute intent : RequirementsIntentPayload;
    }

    item def RequirementsViewChanged {
        doc /* The user switched tab. Direction: webview to host. */
        @WebviewMessageType { messageType = "viewChanged"; webview = "requirements"; direction = WebviewDirection::viewToHost; }
        attribute viewName : String;
    }

    item def RequirementsError {
        doc /* The webview hit an error; the host logs it and shows it. Direction: webview to host. */
        @WebviewMessageType { messageType = "error"; webview = "requirements"; direction = WebviewDirection::viewToHost; }
        attribute text : String;
    }

    item def RequirementsMetricsResult {
        doc /* The measured layout and state of the panel: table rows, document outline, matrix rows, pending edits, conflicts, overflow and size. Direction: webview to host. */
        @WebviewMessageType { messageType = "metricsResult"; webview = "requirements"; direction = WebviewDirection::viewToHost; }
        attribute requestId : Integer;
        attribute metrics : String;
    }

    item def RequirementsPngResult {
        doc /* The image the host asked for with exportPng, as base64, or an error. Direction: webview to host. */
        @WebviewMessageType { messageType = "pngResult"; webview = "requirements"; direction = WebviewDirection::viewToHost; }
        attribute requestId : Integer;
        attribute base64 : String [0..1];
        attribute error : String [0..1];
    }

    item def RequirementsGestureResult {
        doc /* The outcome of a testGesture, highlight or testWidth: an error text when it failed. Direction: webview to host. */
        @WebviewMessageType { messageType = "gestureResult"; webview = "requirements"; direction = WebviewDirection::viewToHost; }
        attribute requestId : Integer;
        attribute error : String [0..1];
    }

    port def RequirementsWebviewPort {
        doc /* postMessage channel between the extension host (this side) and the requirements editor webview (src/webview/requirements, host in src/requirements/editor.ts), protocol in src/requirements/protocol.ts. Messages the host sends are out items, messages it receives are in items. */
        out item sendRender : RequirementsRender;
        out item sendNotice : RequirementsNotice;
        out item sendGetMetrics : RequirementsGetMetrics;
        out item sendExportPng : RequirementsExportPng;
        out item sendTestGesture : RequirementsTestGesture;
        out item sendHighlight : RequirementsHighlight;
        out item sendClearHighlights : RequirementsClearHighlights;
        out item sendSetView : RequirementsSetView;
        out item sendTestWidth : RequirementsTestWidth;
        out item sendConflict : RequirementsConflict;
        in item receiveReady : RequirementsReady;
        in item receiveSelected : RequirementsSelected;
        in item receiveIntent : RequirementsIntent;
        in item receiveViewChanged : RequirementsViewChanged;
        in item receiveError : RequirementsError;
        in item receiveMetricsResult : RequirementsMetricsResult;
        in item receivePngResult : RequirementsPngResult;
        in item receiveGestureResult : RequirementsGestureResult;
    }
    interface def RequirementsWebviewLink {
        doc /* postMessage link between the extension host and the requirements webview. */
        end host : RequirementsWebviewPort;
        end view : ~RequirementsWebviewPort;
    }

    /* ---- Properties ---- */

    item def PropertiesStateMessage {
        doc /* The state of the Properties panel for the selected element: none, removed, or the element with its editable fields (name, short name, type, multiplicity, direction, visibility, documentation), expression, relationships and inherited features. Direction: host to webview. */
        @WebviewMessageType { messageType = "state"; webview = "properties"; direction = WebviewDirection::hostToView; }
        attribute panelState : PropertiesState;
    }

    item def PropertiesReady {
        doc /* The webview loaded; the host sends the current state again. Direction: webview to host. */
        @WebviewMessageType { messageType = "ready"; webview = "properties"; direction = WebviewDirection::viewToHost; }
    }

    item def PropertiesSetProperties {
        doc /* Change fields of the element the panel shows (a null value removes it, the name cannot be removed). The host resolves the reference again, refuses a stale one, and applies the edit saved at once. Direction: webview to host. */
        @WebviewMessageType { messageType = "setProperties"; webview = "properties"; direction = WebviewDirection::viewToHost; }
        attribute elementRef : PropertiesElementRef;
        attribute changes : String;
    }

    item def PropertiesNavigate {
        doc /* Go to the element a relationship or inherited entry points at (selects it in the tree and opens its source). Direction: webview to host. */
        @WebviewMessageType { messageType = "navigate"; webview = "properties"; direction = WebviewDirection::viewToHost; }
        attribute elementRef : PropertiesElementRef;
    }

    item def PropertiesRedefine {
        doc /* Redefine an inherited feature of the shown usage (the Redefine button). Direction: webview to host. */
        @WebviewMessageType { messageType = "redefine"; webview = "properties"; direction = WebviewDirection::viewToHost; }
        attribute elementRef : PropertiesElementRef;
        attribute memberRef : PropertiesElementRef;
    }

    port def PropertiesWebviewPort {
        doc /* postMessage channel between the extension host (this side) and the Properties view webview (src/webview/properties, host in src/tree/properties-view.ts), protocol in src/model-service/properties.ts. Messages the host sends are out items, messages it receives are in items. */
        out item sendState : PropertiesStateMessage;
        in item receiveReady : PropertiesReady;
        in item receiveSetProperties : PropertiesSetProperties;
        in item receiveNavigate : PropertiesNavigate;
        in item receiveRedefine : PropertiesRedefine;
    }
    interface def PropertiesWebviewLink {
        doc /* postMessage link between the extension host and the properties webview. */
        end host : PropertiesWebviewPort;
        end view : ~PropertiesWebviewPort;
    }

    /* ---- Search ---- */

    item def SearchSet {
        doc /* Set the text of the search box (the host cleared or seeded the search). Direction: host to webview. */
        @WebviewMessageType { messageType = "set"; webview = "search"; direction = WebviewDirection::hostToView; }
        attribute text : String;
    }

    item def SearchReady {
        doc /* The webview loaded; the host answers with set carrying the current query. Direction: webview to host. */
        @WebviewMessageType { messageType = "ready"; webview = "search"; direction = WebviewDirection::viewToHost; }
    }

    item def SearchQuery {
        doc /* The user typed in the search box; the host filters the Model tree (at most 200 characters are kept). Direction: webview to host. */
        @WebviewMessageType { messageType = "query"; webview = "search"; direction = WebviewDirection::viewToHost; }
        attribute text : String;
    }

    port def SearchWebviewPort {
        doc /* postMessage channel between the extension host (this side) and the search box webview above the Model tree (src/webview/search, host in src/tree/search-view.ts). Messages the host sends are out items, messages it receives are in items. */
        out item sendSet : SearchSet;
        in item receiveReady : SearchReady;
        in item receiveQuery : SearchQuery;
    }
    interface def SearchWebviewLink {
        doc /* postMessage link between the extension host and the search webview. */
        end host : SearchWebviewPort;
        end view : ~SearchWebviewPort;
    }

    /* ---- Markdown ---- */

    item def MarkdownDiagramPlaceholder {
        doc /* Not a postMessage: the Markdown preview has no message channel. The markdown-it plugin in the extension host (src/markdown) renders a placeholder element for each linked .sysmld file whose data-sysml-vm attribute carries the view model as JSON (or an error span); the preview script then lays out and draws it read-only. Direction: host to webview. */
        @WebviewMessageType { messageType = "diagramPlaceholder"; webview = "markdown"; direction = WebviewDirection::hostToView; }
        attribute href : String;
        attribute viewModel : String;
        attribute report : Boolean [0..1];
    }

    item def MarkdownDrawnReport {
        doc /* Test hook only, when the placeholder is marked with data-sysml-report: the preview reports its state (drawn-nN-lN or error) by clicking a hidden link to a scratch file next to the Markdown file, which the host opens. Never changes the model or writes a file. Direction: webview to host. */
        @WebviewMessageType { messageType = "drawnReport"; webview = "markdown"; direction = WebviewDirection::viewToHost; }
        attribute stateName : String;
    }

    port def MarkdownWebviewPort {
        doc /* postMessage channel between the extension host (this side) and the Markdown preview (src/webview/markdown, plugin in src/markdown); it has no postMessage channel, the host embeds data in the page and the preview reports test states by link clicks. Messages the host sends are out items, messages it receives are in items. */
        out item sendDiagramPlaceholder : MarkdownDiagramPlaceholder;
        in item receiveDrawnReport : MarkdownDrawnReport;
    }
    interface def MarkdownWebviewLink {
        doc /* postMessage link between the extension host and the markdown webview. */
        end host : MarkdownWebviewPort;
        end view : ~MarkdownWebviewPort;
    }

    /* ---- Payload items (variants of the discriminated unions and shared records) ---- */

    item def DiagramNodeBox {
        doc /* A node box in the webview: position and size relative to the parent node. */
        attribute id : String;
        attribute x : Real;
        attribute y : Real;
        attribute w : Real;
        attribute h : Real;
    }
    item def DiagramBoxPatch {
        doc /* A change to a stored box, relative to the parent node (ports: to their owner); the size is written only when given. */
        attribute id : String;
        attribute x : Real;
        attribute y : Real;
        attribute w : Real [0..1];
        attribute h : Real [0..1];
    }
    item def DiagramEdgePoints {
        doc /* The polyline of one edge as points. */
        attribute id : String;
        attribute points : String;
    }
    item def DiagramEdgePatch {
        doc /* What the user changed on a line: its whole route, its label layout, and the snap points of its ends (null puts each back to automatic). */
        attribute id : String;
        attribute points : String [0..1];
        attribute label : String [0..1];
        attribute snap : String [0..1];
    }
    item def DiagramCrossingPair {
        doc /* Two lines that cross, as the webview measured them: edge ids, drawn names and the point. */
        attribute a : String;
        attribute b : String;
        attribute aId : String;
        attribute bId : String;
        attribute x : Real;
        attribute y : Real;
    }
    item def DiagramMetrics {
        doc /* What the webview measured about its drawing (node and edge geometry, overlaps, overflows, label collisions, crossings, selection, zoom, pan, palette, properties panel, inline editor, drop feedback and legend). */
        attribute nodes : String;
        attribute edges : String;
        attribute overlaps : Integer;
        attribute overflows : Integer;
        attribute outsideParent : Integer;
        attribute nodesOverCompartments : Integer;
        attribute diagonalSegments : Integer;
        attribute edgesThroughEndNodes : Integer;
        attribute labelsOverEndNodes : Integer;
        attribute labelsOnOwnEdge : Integer;
        attribute portsOffBorder : Integer;
        attribute labelsOverNodes : Integer;
        attribute labelsOverLabels : Integer;
        attribute edgeOverlaps : Integer;
        attribute edgeCrossings : Integer;
        attribute crossingPairs : DiagramCrossingPair [0..*];
        attribute selected : String [0..*];
        attribute zoom : Real;
        attribute theme : String;
        attribute culled : Integer;
        attribute staleDraws : Integer;
    }
    item def DiagramEdit {
        doc /* User edit of the diagram file only; each variant is one undoable step. The variants are DiagramEditLayout, DiagramEditAutoLayout, DiagramEditStyle, DiagramEditCompartments, DiagramEditEdgeLayout and DiagramEditRemove. */
        attribute kind : String;
    }
    item def DiagramEditLayout :> DiagramEdit {
        doc /* Move, Resize, Nudge or Align: new boxes, the adjusted routes of lines at those nodes, routes to drop, and nodes pinned in the same edit. */
        attribute label : String;
        attribute boxes : DiagramBoxPatch [0..*];
        attribute routes : DiagramEdgePoints [0..*];
        attribute dropRoutes : String [0..*];
        attribute pin : String [0..*];
    }
    item def DiagramEditAutoLayout :> DiagramEdit {
        doc /* The result of auto-layout: all boxes and routes. */
        attribute boxes : DiagramNodeBox [0..*];
        attribute edges : DiagramEdgePoints [0..*];
    }
    item def DiagramEditStyle :> DiagramEdit {
        doc /* The per-diagram style: descriptions, legend, containment edges, layout direction (down or right). */
        attribute descriptions : Boolean [0..1];
        attribute legend : Boolean [0..1];
        attribute containment : Boolean [0..1];
        attribute layoutDirection : String [0..1];
    }
    item def DiagramEditCompartments :> DiagramEdit {
        doc /* Show or hide compartments of one node; hidden lists the hidden titles. */
        attribute id : String;
        attribute hidden : String [0..*];
    }
    item def DiagramEditEdgeLayout :> DiagramEdit {
        doc /* A hand-edited route or label layout of lines (Route, Label or Reset). */
        attribute label : String;
        attribute edges : DiagramEdgePatch [0..*];
    }
    item def DiagramEditRemove :> DiagramEdit {
        doc /* Remove nodes or edges from the diagram (not from the model). */
        attribute ids : String [0..*];
    }
    item def DiagramModelIntent {
        doc /* A model edit requested from the diagram webview; the host runs it and saves the text. The variants are the DiagramIntent items. */
        attribute kind : String;
    }
    item def DiagramIntentAdd :> DiagramModelIntent {
        doc /* Create an element of a palette kind in the element of node ownerId (the diagram root when absent), at x and y relative to that node, with the name from the inline input. */
        attribute paletteKind : String;
        attribute ownerId : String [0..1];
        attribute x : Real;
        attribute y : Real;
        attribute name : String [0..1];
    }
    item def DiagramIntentConnect :> DiagramModelIntent {
        doc /* Connect two nodes; relation names a palette relationship tool (satisfy, verify, derivation, succession, transition, message and others), absent for a plain connection. */
        attribute sourceId : String;
        attribute targetId : String;
        attribute relation : String [0..1];
    }
    item def DiagramIntentRelate :> DiagramModelIntent {
        doc /* Create Relationship on two selected nodes: the host picks a valid relationship kind (or uses relation) and writes it as one edit. */
        attribute sourceId : String;
        attribute targetId : String;
        attribute relation : String [0..1];
    }
    item def DiagramIntentConnectNew :> DiagramModelIntent {
        doc /* A new node and the succession or transition line from sourceId to it, as one edit. */
        attribute sourceId : String;
        attribute relation : String;
        attribute paletteKind : String;
        attribute x : Real;
        attribute y : Real;
        attribute name : String [0..1];
        attribute focus : String [0..1];
    }
    item def DiagramIntentConnectNewLifeline :> DiagramModelIntent {
        doc /* A message from lifeline sourceId to a lifeline the host adds after asking which part to show. */
        attribute sourceId : String;
        attribute x : Real;
        attribute y : Real;
    }
    item def DiagramIntentReconnect :> DiagramModelIntent {
        doc /* Rewrite one end (source or target) of the line id to end at nodeId. */
        attribute id : String;
        attribute side : String;
        attribute nodeId : String;
    }
    item def DiagramIntentSetTransition :> DiagramModelIntent {
        doc /* Set the trigger, guard and effect of the transition edge id as text. */
        attribute id : String;
        attribute trigger : String [0..1];
        attribute guard : String [0..1];
        attribute effect : String [0..1];
    }
    item def DiagramIntentDeleteFromModel :> DiagramModelIntent {
        doc /* Delete the elements of nodes from the model; impact (Alt+Delete) always shows the deletion impact report first. */
        attribute ids : String [0..*];
        attribute impact : Boolean [0..1];
    }
    item def DiagramIntentDuplicate :> DiagramModelIntent {
        doc /* Duplicate the elements of nodes, with a node near each original. */
        attribute ids : String [0..*];
    }
    item def DiagramIntentRedefine :> DiagramModelIntent {
        doc /* Redefine an inherited feature of the usage of node id (also a nested one such as engine.power). */
        attribute id : String;
    }
    item def DiagramIntentAddItem :> DiagramModelIntent {
        doc /* Add an item usage to the action of node id; the host asks for the name, direction and type. */
        attribute id : String;
    }
    item def DiagramIntentStateAction :> DiagramModelIntent {
        doc /* Add, set or remove the entry, do or exit action of the state of node id. */
        attribute id : String;
        attribute op : String;
        attribute actionName : String;
    }
    item def DiagramIntentAddTransition :> DiagramModelIntent {
        doc /* Add a transition between the states of node id; the host asks for source, target and trigger. */
        attribute id : String;
    }
    item def DiagramIntentSetDirection :> DiagramModelIntent {
        doc /* Change the direction (in, out, inout or none) of the port, item or attribute usage of node id. */
        attribute id : String;
    }
    item def DiagramIntentRename :> DiagramModelIntent {
        doc /* Rename the element of node id. */
        attribute id : String;
        attribute name : String;
    }
    item def DiagramIntentSetProperties :> DiagramModelIntent {
        doc /* Change properties of the element of node id: name, short name, type, multiplicity, visibility, documentation (null removes a value). */
        attribute id : String;
        attribute changes : String;
    }
    item def DiagramIntentGoToDefinition :> DiagramModelIntent {
        doc /* Open the source of the element of node id. */
        attribute id : String;
    }
    item def DiagramIntentNest :> DiagramModelIntent {
        doc /* Nest by dropping: move the declaration of node id into the element of node targetId (the diagram root when absent). */
        attribute id : String;
        attribute targetId : String [0..1];
    }
    item def RequirementsState {
        doc /* What the requirements panel shows for one scope: the table rows, the verification matrix, the document (sections, requirements, paragraphs), the configurations table, and a problem text when the scope cannot be shown. */
        attribute scopeName : String;
        attribute scopeQn : String [0..1];
        attribute table : String;
        attribute matrix : String [0..1];
        attribute document : String [0..1];
        attribute configurations : String [0..1];
        attribute problem : String [0..1];
    }
    item def RequirementsIntentPayload {
        doc /* What the requirements webview asks the host to do. The variants are the RequirementsIntent... items, each a specialisation of this payload; the message that carries one is RequirementsIntent. */
        attribute kind : String;
    }
    item def RequirementsIntentSetCell :> RequirementsIntentPayload {
        doc /* Edit a cell (id, name or text) of a requirement; applied only when the element still has the text the field was opened with. */
        attribute qn : String;
        attribute field : String;
        attribute value : String;
        attribute expected : String;
    }
    item def RequirementsIntentAddRequirement :> RequirementsIntentPayload {
        doc /* Add a requirement or requirement def to an owner (a package or a requirement), above beforeQn or at the end. */
        attribute requirementKind : String;
        attribute id : String;
        attribute name : String;
        attribute ownerQn : String [0..1];
        attribute afterQn : String [0..1];
        attribute beforeQn : String [0..1];
    }
    item def RequirementsIntentMoveRequirement :> RequirementsIntentPayload {
        doc /* Move a requirement up or down among its siblings, or to a gap. */
        attribute qn : String;
        attribute how : String;
    }
    item def RequirementsIntentDeleteRequirement :> RequirementsIntentPayload {
        doc /* Delete a requirement. */
        attribute qn : String;
    }
    item def RequirementsIntentAddSatisfy :> RequirementsIntentPayload {
        doc /* Add a satisfy relation to the requirement; the host asks for the satisfying element. */
        attribute qn : String;
    }
    item def RequirementsIntentAddVerify :> RequirementsIntentPayload {
        doc /* Add a verify relation to the requirement; the host asks for the verifying element. */
        attribute qn : String;
    }
    item def RequirementsIntentAddDerivedFrom :> RequirementsIntentPayload {
        doc /* Derive the requirement from another; the host asks which. */
        attribute qn : String;
    }
    item def RequirementsIntentAddDerives :> RequirementsIntentPayload {
        doc /* Derive another requirement from this one; the host asks which. */
        attribute qn : String;
    }
    item def RequirementsIntentRemoveSatisfy :> RequirementsIntentPayload {
        doc /* Remove a satisfy statement by its key. */
        attribute key : String;
    }
    item def RequirementsIntentRemoveVerify :> RequirementsIntentPayload {
        doc /* Remove a verify statement by its key. */
        attribute key : String;
    }
    item def RequirementsIntentRemoveDerivation :> RequirementsIntentPayload {
        doc /* Remove a derivation connection by its key. */
        attribute connectionKey : String;
        attribute derivedQn : String [0..1];
    }
    item def RequirementsIntentNavigate :> RequirementsIntentPayload {
        doc /* Go to the requirement in the tree, the text or a diagram. */
        attribute qn : String;
        attribute destination : String;
    }
    item def RequirementsIntentSetHeading :> RequirementsIntentPayload {
        doc /* Change the heading of a section; applied only when the heading still has the expected text. */
        attribute qn : String;
        attribute value : String;
        attribute expected : String;
    }
    item def RequirementsIntentSetParagraph :> RequirementsIntentPayload {
        doc /* Change a paragraph (doc or comment) by its key; applied only when it still has the expected text. */
        attribute key : String;
        attribute value : String;
        attribute expected : String;
    }
    item def RequirementsIntentAddSection :> RequirementsIntentPayload {
        doc /* Add a section (or appendix) to a parent, above beforeQn or at the end. */
        attribute parentQn : String;
        attribute name : String;
        attribute appendix : Boolean [0..1];
        attribute afterQn : String [0..1];
        attribute beforeQn : String [0..1];
    }
    item def RequirementsIntentAddParagraph :> RequirementsIntentPayload {
        doc /* Add a paragraph to a package. */
        attribute pkgQn : String;
        attribute text : String;
    }
    item def RequirementsIntentMoveSection :> RequirementsIntentPayload {
        doc /* Move a section up, down, before or after another. */
        attribute qn : String;
        attribute how : String;
    }
    item def RequirementsIntentDeleteSection :> RequirementsIntentPayload {
        doc /* Delete a section with what it contains, after confirmation. */
        attribute qn : String;
    }
    item def RequirementsIntentAddRequirementPart :> RequirementsIntentPayload {
        doc /* Add a require or assume constraint, a stakeholder or a framed concern to a requirement. */
        attribute qn : String;
        attribute partName : String;
        attribute expression : String [0..1];
        attribute partUsage : String [0..1];
    }
    item def RequirementsIntentAddRequirementMember :> RequirementsIntentPayload {
        doc /* Add a subject or an attribute to a requirement; the name is asked when absent. */
        attribute qn : String;
        attribute member : String;
        attribute name : String [0..1];
    }
    item def RequirementsIntentRemoveRequirementPart :> RequirementsIntentPayload {
        doc /* Remove a part of a requirement (the member itself is deleted). */
        attribute qn : String;
    }
    item def RequirementsIntentSetVariant :> RequirementsIntentPayload {
        doc /* Choose the variant of a variation point of the configurations table root; without variantName the choice is cleared. */
        attribute rootQn : String;
        attribute point : String;
        attribute variantName : String [0..1];
    }
    item def RequirementsIntentExportMatrix :> RequirementsIntentPayload {
        doc /* Write the verification matrix as CSV or Markdown to a file the user chooses. */
        attribute format : String;
        attribute attributes : String [0..*];
    }
    item def PropertiesElementRef {
        doc /* A handle the Properties webview echoes back; the host resolves it again, so a stale panel cannot edit the wrong element. fp fingerprints the declaration the panel showed. */
        attribute id : String;
        attribute uri : String;
        attribute fp : String [0..1];
    }
    item def PropertiesState {
        doc /* What the Properties panel shows: none, removed, or an element with its fields, expression, relationships and inherited features (each with a Redefine button where allowed). */
        attribute kind : String;
        attribute elementRef : PropertiesElementRef [0..1];
        attribute elementKind : String [0..1];
        attribute qualifiedName : String [0..1];
        attribute fields : String [0..1];
        attribute relationships : String [0..*];
        attribute inherited : String [0..*];
    }
}

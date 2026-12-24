package SurfaceWebview {
    private import Arch::*;
    private import ScalarValues::*;
    doc /* The messages between the extension and its pages, in both directions, as defined by the protocol types of each page, each traced to the function that does what the message asks. */
    item def WebviewMessage {
        doc /* One message type between the extension and a page (a webview), or the input of a page that has no messages. */
        attribute page : String;
        attribute direction : String;
        attribute payload : String;
    }
    item def DiagramHostToPageDrawMessages {
        doc /* Messages the extension sends to the diagram page to draw, select, lay out and run a command. */
        @Inventory { surface = "webview"; }
        item 'diagram viewSettings' : WebviewMessage {
            doc /* The viewSettings message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "zoomDetail, focusSelected";
        }
        item 'diagram panels' : WebviewMessage {
            doc /* The panels message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "view";
        }
        item 'diagram render' : WebviewMessage {
            doc /* The render message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "viewModel, generation (viewModel = the nodes, lines and lanes to draw; generation = the number of the render the page worked on; a stale one is dropped)";
        }
        item 'diagram command' : WebviewMessage {
            doc /* The command message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "name, whole?, keepPlaced?, turn? (whole = lay out every node, not only the ones without a stored position; keepPlaced = nodes placed by hand keep their box; turn = the layout may run in another direction)";
        }
        item 'diagram layoutGroups' : WebviewMessage {
            doc /* The layoutGroups message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "label, groups, strategy? (label = the name of the edit as it appears in undo; strategy = the layout strategy, or none for automatic)";
        }
        item 'diagram resetHover' : WebviewMessage {
            doc /* The resetHover message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "none";
        }
        item 'diagram select' : WebviewMessage {
            doc /* The select message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "ids, reveal?, focus?, Turns: chosen?, asked? (how many selections of the page and of the extension the sender has counted or seen, so that the newest wins) (reveal = scroll the selection into view; focus = put the keyboard focus on it)";
        }
        item 'diagram inside' : WebviewMessage {
            doc /* The inside message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "InsideState: markers (nodes that have a diagram of their own), path (the levels above the canvas), canGoUp, unsaved";
        }
        item 'diagram relations' : WebviewMessage {
            doc /* The relations message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "RelationsState: node, inside (what Open Inside would do), groups (rows of Connected to, Flows and Shown in)";
        }
        dependency from 'diagram viewSettings' to FnDiagramWebview::Page::KeepViewChoices;
        dependency from 'diagram panels' to FnDiagramWebview::PanelContent::ResizeAndHidePanels;
        dependency from 'diagram render' to FnDiagramWebview::Drawing::DrawDiagram;
        dependency from 'diagram command' to FnDiagramWebview::Page::HandleHostMessages;
        dependency from 'diagram layoutGroups' to FnDiagramWebview::Placement::PlaceLayoutGroups;
        dependency from 'diagram resetHover' to FnDiagramWebview::Page::HandleHostMessages;
        dependency from 'diagram select' to FnDiagramWebview::PointerGestures::SelectAndMoveNodes;
        dependency from 'diagram inside' to FnDiagramWebview::PanelContent::ShowDrillDownPath;
        dependency from 'diagram relations' to FnDiagramWebview::PanelContent::ShowNodeProperties;
    }
    item def DiagramHostToPageReplyMessages {
        doc /* Messages the extension sends to the diagram page to ask for images, metrics and test gestures, to answer its questions and to tell it the result of an edit. */
        @Inventory { surface = "webview"; }
        item 'diagram copyImage' : WebviewMessage {
            doc /* The copyImage message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "requestId, theme (requestId = pairs an answer with its request; theme = the colours of the image)";
        }
        item 'diagram exportPng' : WebviewMessage {
            doc /* The exportPng message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "requestId, theme, svg?, maxWidth?, panels? (requestId = pairs an answer with its request; theme = the colours of the image; svg = answer with the SVG text instead of a PNG)";
        }
        item 'diagram getMetrics' : WebviewMessage {
            doc /* The getMetrics message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "requestId (requestId = pairs an answer with its request)";
        }
        item 'diagram testGesture' : WebviewMessage {
            doc /* The testGesture message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "requestId, gesture (requestId = pairs an answer with its request)";
        }
        item 'diagram highlight' : WebviewMessage {
            doc /* The highlight message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "requestId, node?, selector?, text (requestId = pairs an answer with its request)";
        }
        item 'diagram clearHighlights' : WebviewMessage {
            doc /* The clearHighlights message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "none";
        }
        item 'diagram typeSuggestionsResult' : WebviewMessage {
            doc /* The typeSuggestionsResult message of the diagram page (host to page). It fills the choice list of the type field in the Properties panel. */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "requestId, items (requestId = pairs an answer with its request)";
        }
        item 'diagram nameCheckResult' : WebviewMessage {
            doc /* The nameCheckResult message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "requestId, problem?, suggested? (requestId = pairs an answer with its request)";
        }
        item 'diagram notice' : WebviewMessage {
            doc /* The notice message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "message, quiet? (quiet = show the text but do not speak it)";
        }
        item 'diagram editDone' : WebviewMessage {
            doc /* The editDone message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "text";
        }
        item 'diagram editRejected' : WebviewMessage {
            doc /* The editRejected message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "none";
        }
        item 'diagram editApplied' : WebviewMessage {
            doc /* The editApplied message of the diagram page (host to page). */
            :>> page = "diagram";
            :>> direction = "hostToPage";
            :>> payload = "none";
        }
        dependency from 'diagram copyImage' to FnDiagramWebview::Page::ExportPageAsPng;
        dependency from 'diagram copyImage' to FnDiagramWebview::Drawing::ExportDiagramImage;
        dependency from 'diagram exportPng' to FnDiagramWebview::Page::ExportPageAsPng;
        dependency from 'diagram exportPng' to FnDiagramWebview::Drawing::ExportDiagramImage;
        dependency from 'diagram getMetrics' to FnDiagramWebview::Page::ReportDrawnMetrics;
        dependency from 'diagram testGesture' to FnDiagramWebview::Page::RunTestGesture;
        dependency from 'diagram highlight' to FnDiagramWebview::Support::HighlightForTutor;
        dependency from 'diagram clearHighlights' to FnDiagramWebview::Support::HighlightForTutor;
        dependency from 'diagram typeSuggestionsResult' to FnDiagramWebview::PanelContent::ShowNodeProperties;
        dependency from 'diagram nameCheckResult' to FnDiagramWebview::Keys::EditLabelInline;
        dependency from 'diagram notice' to FnDiagramWebview::Support::AnnounceToScreenReader;
        dependency from 'diagram editDone' to FnDiagramWebview::Support::AnnounceToScreenReader;
        dependency from 'diagram editRejected' to FnDiagramWebview::Support::AnnounceToScreenReader;
        dependency from 'diagram editRejected' to FnDiagramWebview::Drawing::DrawDiagram;
        dependency from 'diagram editApplied' to FnDiagramWebview::Support::AnnounceToScreenReader;
        dependency from 'diagram editApplied' to FnDiagramWebview::Drawing::DrawDiagram;
    }
    item def DiagramPageToHostReportMessages {
        doc /* Messages the diagram page sends to the extension to open, navigate, save and report what it drew and what the user selected. */
        @Inventory { surface = "webview"; }
        item 'diagram ready' : WebviewMessage {
            doc /* The ready message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "none";
        }
        item 'diagram panels' : WebviewMessage {
            doc /* The panels message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "view";
        }
        item 'diagram openInside' : WebviewMessage {
            doc /* The openInside message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id?";
        }
        item 'diagram goUp' : WebviewMessage {
            doc /* The goUp message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "none";
        }
        item 'diagram saveDiagram' : WebviewMessage {
            doc /* The saveDiagram message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "none";
        }
        item 'diagram openLevel' : WebviewMessage {
            doc /* The openLevel message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "index";
        }
        item 'diagram openRelation' : WebviewMessage {
            doc /* The openRelation message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "qualifiedName, within?";
        }
        item 'diagram openShown' : WebviewMessage {
            doc /* The openShown message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "qualifiedName, diagram?, itemId?, table?";
        }
        item 'diagram rendered' : WebviewMessage {
            doc /* The rendered message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "layoutMs, renderMs";
        }
        item 'diagram layoutChanged' : WebviewMessage {
            doc /* The layoutChanged message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "nodes, edges";
        }
        item 'diagram crossings' : WebviewMessage {
            doc /* The crossings message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "edgeCrossings, pairs, intents?, bar?";
        }
        item 'diagram selection' : WebviewMessage {
            doc /* The selection message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "ids, row?, doc?, Turns: chosen?, asked? (how many selections of the page and of the extension the sender has counted or seen, so that the newest wins)";
        }
        item 'diagram announced' : WebviewMessage {
            doc /* The announced message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "text";
        }
        item 'diagram hover' : WebviewMessage {
            doc /* The hover message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id?";
        }
        item 'diagram openAsText' : WebviewMessage {
            doc /* The openAsText message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "none";
        }
        item 'diagram error' : WebviewMessage {
            doc /* The error message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "message";
        }
        dependency from 'diagram ready' to FnExtensionHostDiagram::DiagramEditing::OpenDiagramEditor;
        dependency from 'diagram panels' to FnExtensionHostDiagram::DiagramEditing::RememberPanelChoices;
        dependency from 'diagram openInside' to FnExtensionHostDiagram::DiagramEditing::NavigateDrillDown;
        dependency from 'diagram goUp' to FnExtensionHostDiagram::DiagramEditing::NavigateDrillDown;
        dependency from 'diagram saveDiagram' to FnExtensionHostDiagram::DiagramEditing::SaveDiagram;
        dependency from 'diagram openLevel' to FnExtensionHostDiagram::DiagramEditing::NavigateDrillDown;
        dependency from 'diagram openRelation' to FnExtensionHostDiagram::DiagramEditing::ShowInDiagram;
        dependency from 'diagram openShown' to FnExtensionHostDiagram::DiagramEditing::ShowInDiagram;
        dependency from 'diagram rendered' to FnExtensionHostDiagram::DiagramEditing::TimeDiagramOpen;
        dependency from 'diagram layoutChanged' to FnExtensionHostDiagram::State::TrackDiagramDirtyState;
        dependency from 'diagram crossings' to FnExtensionHostDiagram::DiagramEditing::StoreDrawnCrossings;
        dependency from 'diagram selection' to FnExtensionHostDiagram::DiagramEditing::FollowSelectionIntoTree;
        dependency from 'diagram announced' to FnExtensionHostDiagram::DiagramEditing::HandleWebviewIntent;
        dependency from 'diagram hover' to FnExtensionHostDiagram::DiagramEditing::HandleWebviewIntent;
        dependency from 'diagram openAsText' to FnExtensionHostDiagram::DiagramEditing::HandleWebviewIntent;
        dependency from 'diagram error' to FnExtensionHostDiagram::DiagramEditing::HandleWebviewIntent;
    }
    item def DiagramPageToHostRequestMessages {
        doc /* Messages the diagram page sends to the extension to ask for an edit, a name check, suggestions, a dropped element and the results of image and test requests. */
        @Inventory { surface = "webview"; }
        item 'diagram edit' : WebviewMessage {
            doc /* The edit message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "edit, generation? (generation = the number of the render the page worked on; a stale one is dropped)";
        }
        item 'diagram relink' : WebviewMessage {
            doc /* The relink message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id";
        }
        item 'diagram nodeCommand' : WebviewMessage {
            doc /* The nodeCommand message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "command, id?, ids?, arg?";
        }
        item 'diagram model' : WebviewMessage {
            doc /* The model message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "intent, generation? (generation = the number of the render the page worked on; a stale one is dropped)";
        }
        item 'diagram draft' : WebviewMessage {
            doc /* The draft message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "intent?";
        }
        item 'diagram nameCheck' : WebviewMessage {
            doc /* The nameCheck message of the diagram page (page to host). The host answers whether a name is free and suggests one. */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "requestId, name, kind?, ownerId?, siblingOf?, rename? (requestId = pairs an answer with its request)";
        }
        item 'diagram typeSuggestions' : WebviewMessage {
            doc /* The typeSuggestions message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "requestId, id, query (requestId = pairs an answer with its request)";
        }
        item 'diagram dropElements' : WebviewMessage {
            doc /* The dropElements message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "names, x?, y?";
        }
        item 'diagram dropTreeRows' : WebviewMessage {
            doc /* The dropTreeRows message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "handles, x?, y?";
        }
        item 'diagram pngResult' : WebviewMessage {
            doc /* The pngResult message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "requestId, base64, svg?, error? (requestId = pairs an answer with its request; svg = answer with the SVG text instead of a PNG)";
        }
        item 'diagram copyResult' : WebviewMessage {
            doc /* The copyResult message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "requestId, base64, copied, error? (requestId = pairs an answer with its request)";
        }
        item 'diagram metricsResult' : WebviewMessage {
            doc /* The metricsResult message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "requestId, DiagramMetrics: the measures of the drawn diagram (nodes, edges, overlaps, overflows, diagonal segments and other counts the tests and the agent read) (requestId = pairs an answer with its request)";
        }
        item 'diagram gestureResult' : WebviewMessage {
            doc /* The gestureResult message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "requestId, error?, move? (requestId = pairs an answer with its request)";
        }
        dependency from 'diagram edit' to FnExtensionHostDiagram::DiagramEditing::RejectStaleEdit;
        dependency from 'diagram edit' to FnExtensionHostDiagram::State::EditDiagramLayout;
        dependency from 'diagram relink' to FnExtensionHostDiagram::DiagramEditing::RelinkUnresolvedEntry;
        dependency from 'diagram nodeCommand' to FnExtensionHostDiagram::DiagramEditing::ApplyNodeCommand;
        dependency from 'diagram model' to FnExtensionHostDiagram::DiagramEditing::CheckPageIntent;
        dependency from 'diagram model' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram draft' to FnExtensionHostDiagram::DiagramEditing::KeepOpenFieldDraft;
        dependency from 'diagram nameCheck' to FnExtensionHostDiagram::DiagramEditing::NameNewElement;
        dependency from 'diagram typeSuggestions' to FnExtensionHostDiagram::DiagramEditing::HandleWebviewIntent;
        dependency from 'diagram dropElements' to FnExtensionHostDiagram::DiagramEditing::AddElementsToDiagram;
        dependency from 'diagram dropTreeRows' to FnExtensionHostDiagram::DiagramEditing::HandleWebviewIntent;
        dependency from 'diagram pngResult' to FnExtensionHostDiagram::DiagramEditing::SaveDiagramAsImage;
        dependency from 'diagram pngResult' to FnExtensionHostDiagram::Agent::RenderDiagramImage;
        dependency from 'diagram copyResult' to FnExtensionHostDiagram::DiagramEditing::SaveDiagramAsImage;
        dependency from 'diagram metricsResult' to FnExtensionHostDiagram::Agent::ServeAgentDiagramCall;
        dependency from 'diagram gestureResult' to FnExtensionHostDiagram::Agent::RunGestureForAgent;
    }
    item def DiagramEditKinds {
        doc /* The kinds of layout edit a diagram page sends in an edit message; each one changes the diagram file only, never the model. */
        @Inventory { surface = "webview"; }
        item 'diagram edit.layout' : WebviewMessage {
            doc /* The edit.layout message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "label, boxes, routes?, drop?, pin?, placed? (label = the name of the edit as it appears in undo)";
        }
        item 'diagram edit.autoLayout' : WebviewMessage {
            doc /* The edit.autoLayout message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "boxes, edges, bar?, direction?, replaced?, keptRoutes?, redrawnRoutes?";
        }
        item 'diagram edit.style' : WebviewMessage {
            doc /* The edit.style message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "descriptions?, legend?, containment?, layoutDirection?, quickHandles?, sequenceContext?, swimlanes?";
        }
        item 'diagram edit.compartments' : WebviewMessage {
            doc /* The edit.compartments message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id, hidden";
        }
        item 'diagram edit.edgeLayout' : WebviewMessage {
            doc /* The edit.edgeLayout message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "label, edges (label = the name of the edit as it appears in undo)";
        }
        item 'diagram edit.remove' : WebviewMessage {
            doc /* The edit.remove message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "ids";
        }
        item 'diagram edit.frameText' : WebviewMessage {
            doc /* The edit.frameText message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "part, text";
        }
        item 'diagram edit.groups' : WebviewMessage {
            doc /* The edit.groups message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "label, groups, strategy?, boxes, edges, replaced?, keptRoutes?, redrawnRoutes?, direction? (label = the name of the edit as it appears in undo; strategy = the layout strategy, or none for automatic)";
        }
        dependency from 'diagram edit.layout' to FnExtensionHostDiagram::State::EditDiagramLayout;
        dependency from 'diagram edit.autoLayout' to FnExtensionHostDiagram::State::EditDiagramLayout;
        dependency from 'diagram edit.style' to FnExtensionHostDiagram::State::ApplyStyleAndVisibility;
        dependency from 'diagram edit.compartments' to FnExtensionHostDiagram::State::ApplyStyleAndVisibility;
        dependency from 'diagram edit.edgeLayout' to FnExtensionHostDiagram::State::EditDiagramLayout;
        dependency from 'diagram edit.remove' to FnExtensionHostDiagram::State::EditDiagramLayout;
        dependency from 'diagram edit.frameText' to FnExtensionHostDiagram::State::ApplyStyleAndVisibility;
        dependency from 'diagram edit.groups' to FnExtensionHostDiagram::State::EditLayoutGroups;
    }
    item def DiagramModelIntentKinds {
        doc /* The kinds of model edit a diagram page asks for in a model message; the host asks for missing values, runs the edit and saves the text at once. */
        @Inventory { surface = "webview"; }
        item 'diagram model.add' : WebviewMessage {
            doc /* The model.add message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "paletteKind, ownerId?, x, y, name?";
        }
        item 'diagram model.connect' : WebviewMessage {
            doc /* The model.connect message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "sourceId, targetId, relation?, after?";
        }
        item 'diagram model.relate' : WebviewMessage {
            doc /* The model.relate message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "sourceId, targetId, relation?";
        }
        item 'diagram model.connectNew' : WebviewMessage {
            doc /* The model.connectNew message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "sourceId, relation, paletteKind, x, y, name?, focus? (focus = put the keyboard focus on it)";
        }
        item 'diagram model.connectNewLifeline' : WebviewMessage {
            doc /* The model.connectNewLifeline message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "sourceId, x, y, after?";
        }
        item 'diagram model.reconnect' : WebviewMessage {
            doc /* The model.reconnect message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id, end, nodeId";
        }
        item 'diagram model.setTransition' : WebviewMessage {
            doc /* The model.setTransition message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id, changes";
        }
        item 'diagram model.deleteFromModel' : WebviewMessage {
            doc /* The model.deleteFromModel message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "ids, impact?";
        }
        item 'diagram model.duplicate' : WebviewMessage {
            doc /* The model.duplicate message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "ids";
        }
        item 'diagram model.redefine' : WebviewMessage {
            doc /* The model.redefine message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id";
        }
        item 'diagram model.addItem' : WebviewMessage {
            doc /* The model.addItem message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id";
        }
        item 'diagram model.stateAction' : WebviewMessage {
            doc /* The model.stateAction message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id, op, action";
        }
        item 'diagram model.addTransition' : WebviewMessage {
            doc /* The model.addTransition message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id";
        }
        item 'diagram model.setDirection' : WebviewMessage {
            doc /* The model.setDirection message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id";
        }
        item 'diagram model.rename' : WebviewMessage {
            doc /* The model.rename message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id, name";
        }
        item 'diagram model.setProperties' : WebviewMessage {
            doc /* The model.setProperties message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id, changes";
        }
        item 'diagram model.goToDefinition' : WebviewMessage {
            doc /* The model.goToDefinition message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id";
        }
        item 'diagram model.shownIn' : WebviewMessage {
            doc /* The model.shownIn message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id";
        }
        item 'diagram model.nest' : WebviewMessage {
            doc /* The model.nest message of the diagram page (page to host). */
            :>> page = "diagram";
            :>> direction = "pageToHost";
            :>> payload = "id, targetId?";
        }
        dependency from 'diagram model.add' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.connect' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.relate' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.connectNew' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.connectNewLifeline' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.reconnect' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.setTransition' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.deleteFromModel' to FnExtensionHostDiagram::DiagramEditing::DeleteDiagramSelectionFromModel;
        dependency from 'diagram model.duplicate' to FnExtensionHostDiagram::DiagramEditing::DuplicateDiagramSelection;
        dependency from 'diagram model.redefine' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.addItem' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.stateAction' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.addTransition' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.setDirection' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.rename' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.setProperties' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
        dependency from 'diagram model.goToDefinition' to FnExtensionHostDiagram::DiagramEditing::HandleWebviewIntent;
        dependency from 'diagram model.shownIn' to FnExtensionHostDiagram::DiagramEditing::ShowInDiagram;
        dependency from 'diagram model.nest' to FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram;
    }
    item def RequirementsHostToPageMessages {
        doc /* Messages the extension sends to the requirements page. */
        @Inventory { surface = "webview"; }
        item 'requirements render' : WebviewMessage {
            doc /* The render message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "state, scope, view?, generation (generation = the number of the render the page worked on; a stale one is dropped)";
        }
        item 'requirements notice' : WebviewMessage {
            doc /* The notice message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "level, message";
        }
        item 'requirements editDone' : WebviewMessage {
            doc /* The editDone message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "text";
        }
        item 'requirements reveal' : WebviewMessage {
            doc /* The reveal message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "qn";
        }
        item 'requirements getMetrics' : WebviewMessage {
            doc /* The getMetrics message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "requestId (requestId = pairs an answer with its request)";
        }
        item 'requirements exportPng' : WebviewMessage {
            doc /* The exportPng message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "requestId (requestId = pairs an answer with its request)";
        }
        item 'requirements testGesture' : WebviewMessage {
            doc /* The testGesture message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "requestId, gesture (requestId = pairs an answer with its request)";
        }
        item 'requirements highlight' : WebviewMessage {
            doc /* The highlight message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "requestId, selector, text (requestId = pairs an answer with its request)";
        }
        item 'requirements clearHighlights' : WebviewMessage {
            doc /* The clearHighlights message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "none";
        }
        item 'requirements setView' : WebviewMessage {
            doc /* The setView message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "view";
        }
        item 'requirements testWidth' : WebviewMessage {
            doc /* The testWidth message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "requestId, width (requestId = pairs an answer with its request)";
        }
        item 'requirements conflict' : WebviewMessage {
            doc /* The conflict message of the requirements page (host to page). */
            :>> page = "requirements";
            :>> direction = "hostToPage";
            :>> payload = "fieldKey, current";
        }
        dependency from 'requirements render' to FnRequirementsWebview::Page::DrawRequirementsDocument;
        dependency from 'requirements render' to FnRequirementsWebview::Tables::DrawVerificationMatrix;
        dependency from 'requirements render' to FnRequirementsWebview::Tables::DrawConfigurationsTable;
        dependency from 'requirements render' to FnRequirementsWebview::Page::DrawRequirementsTable;
        dependency from 'requirements notice' to FnRequirementsWebview::Page::AnnounceRequirementsChanges;
        dependency from 'requirements editDone' to FnRequirementsWebview::Page::AnnounceRequirementsChanges;
        dependency from 'requirements reveal' to FnRequirementsWebview::Page::ReportRequirementSelection;
        dependency from 'requirements reveal' to FnRequirementsWebview::Page::KeepRequirementsPageState;
        dependency from 'requirements getMetrics' to FnRequirementsWebview::Page::ReportRequirementsPageMetrics;
        dependency from 'requirements exportPng' to FnRequirementsWebview::Page::ExportRequirementsPagePng;
        dependency from 'requirements testGesture' to FnRequirementsWebview::Page::PerformRequirementsPageGesture;
        dependency from 'requirements highlight' to FnRequirementsWebview::Page::SpotlightRequirementsElement;
        dependency from 'requirements clearHighlights' to FnRequirementsWebview::Page::SpotlightRequirementsElement;
        dependency from 'requirements setView' to FnRequirementsWebview::Page::KeepRequirementsPageState;
        dependency from 'requirements testWidth' to FnRequirementsWebview::Page::PerformRequirementsPageGesture;
        dependency from 'requirements conflict' to FnRequirementsWebview::Page::EditRequirementFields;
    }
    item def RequirementsPageToHostMessages {
        doc /* Messages the requirements page sends to the extension. */
        @Inventory { surface = "webview"; }
        item 'requirements ready' : WebviewMessage {
            doc /* The ready message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "none";
        }
        item 'requirements announced' : WebviewMessage {
            doc /* The announced message of the requirements page (page to host). The host only keeps the last announcement, which sysml_ui_state reports. */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "text";
        }
        item 'requirements selected' : WebviewMessage {
            doc /* The selected message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn?";
        }
        item 'requirements intent' : WebviewMessage {
            doc /* The intent message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "intent";
        }
        item 'requirements viewChanged' : WebviewMessage {
            doc /* The viewChanged message of the requirements page (page to host). The host only keeps the view, which the agent UI driver reads. */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "view";
        }
        item 'requirements error' : WebviewMessage {
            doc /* The error message of the requirements page (page to host). The host only keeps the error, to explain a timeout of an agent request. */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "message";
        }
        item 'requirements metricsResult' : WebviewMessage {
            doc /* The metricsResult message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "requestId, metrics (requestId = pairs an answer with its request)";
        }
        item 'requirements pngResult' : WebviewMessage {
            doc /* The pngResult message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "requestId, base64?, error? (requestId = pairs an answer with its request)";
        }
        item 'requirements gestureResult' : WebviewMessage {
            doc /* The gestureResult message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "requestId, error? (requestId = pairs an answer with its request)";
        }
        dependency from 'requirements ready' to FnExtensionHost::Editor::PublishRequirementsState;
        dependency from 'requirements announced' to FnRequirementsWebview::Page::AnnounceRequirementsChanges;
        dependency from 'requirements announced' to FnMcpServer::UiTools::ReadUiState;
        dependency from 'requirements selected' to FnRequirementsWebview::Page::ReportRequirementSelection;
        dependency from 'requirements selected' to FnExtensionHost::Lifecycle::FollowSelectionAcrossViews;
        dependency from 'requirements selected' to FnExtensionHost::Lifecycle::TrackEditorSelection;
        dependency from 'requirements intent' to FnExtensionHost::Editor::GuardRequirementsMessage;
        dependency from 'requirements intent' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements viewChanged' to FnRequirementsWebview::Page::KeepRequirementsPageState;
        dependency from 'requirements error' to FnMcpServer::AgentHosting::DriveEditorUi;
        dependency from 'requirements metricsResult' to FnRequirementsWebview::Page::ReportRequirementsPageMetrics;
        dependency from 'requirements metricsResult' to FnMcpServer::UiTools::ReadUiState;
        dependency from 'requirements pngResult' to FnRequirementsWebview::Page::ExportRequirementsPagePng;
        dependency from 'requirements pngResult' to FnMcpServer::UiTools::TakeScreenshot;
        dependency from 'requirements gestureResult' to FnRequirementsWebview::Page::PerformRequirementsPageGesture;
        dependency from 'requirements gestureResult' to FnMcpServer::AgentHosting::DriveEditorUi;
    }
    item def RequirementsDocumentIntentKinds {
        doc /* The kinds of intent a requirements page sends to edit the sections and paragraphs of the document view. */
        @Inventory { surface = "webview"; }
        item 'requirements intent.setHeading' : WebviewMessage {
            doc /* The intent.setHeading message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn, value, expected (expected = the text the page last saw; a different one means a conflict)";
        }
        item 'requirements intent.setParagraph' : WebviewMessage {
            doc /* The intent.setParagraph message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "key, value, expected (expected = the text the page last saw; a different one means a conflict)";
        }
        item 'requirements intent.addSection' : WebviewMessage {
            doc /* The intent.addSection message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "parentQn, name, appendix?, afterQn?, beforeQn?";
        }
        item 'requirements intent.addParagraph' : WebviewMessage {
            doc /* The intent.addParagraph message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "pkgQn, text";
        }
        item 'requirements intent.moveSection' : WebviewMessage {
            doc /* The intent.moveSection message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn, how";
        }
        item 'requirements intent.deleteSection' : WebviewMessage {
            doc /* The intent.deleteSection message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn";
        }
        item 'requirements intent.exportDocument' : WebviewMessage {
            doc /* The intent.exportDocument message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "format";
        }
        dependency from 'requirements intent.setHeading' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.setParagraph' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.addSection' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.addParagraph' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.moveSection' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.deleteSection' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.exportDocument' to FnExtensionHost::Editor::ExportRequirementsMarkdown;
    }
    item def RequirementsTableIntentKinds {
        doc /* The kinds of intent a requirements page sends to edit requirements, their relations and parts, and to export the matrix; the host checks each one and changes the model through the model service. */
        @Inventory { surface = "webview"; }
        item 'requirements intent.setCell' : WebviewMessage {
            doc /* The intent.setCell message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn, field, value, expected (expected = the text the page last saw; a different one means a conflict)";
        }
        item 'requirements intent.addRequirement' : WebviewMessage {
            doc /* The intent.addRequirement message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "kind, id, name, ownerQn?, afterQn?, beforeQn?";
        }
        item 'requirements intent.moveRequirement' : WebviewMessage {
            doc /* The intent.moveRequirement message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn, how";
        }
        item 'requirements intent.deleteRequirement' : WebviewMessage {
            doc /* The intent.deleteRequirement message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn";
        }
        item 'requirements intent.addSatisfy' : WebviewMessage {
            doc /* The intent.addSatisfy message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn";
        }
        item 'requirements intent.addVerify' : WebviewMessage {
            doc /* The intent.addVerify message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn";
        }
        item 'requirements intent.addDerivedFrom' : WebviewMessage {
            doc /* The intent.addDerivedFrom message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn";
        }
        item 'requirements intent.addDerives' : WebviewMessage {
            doc /* The intent.addDerives message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn";
        }
        item 'requirements intent.removeSatisfy' : WebviewMessage {
            doc /* The intent.removeSatisfy message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "key";
        }
        item 'requirements intent.removeVerify' : WebviewMessage {
            doc /* The intent.removeVerify message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "key";
        }
        item 'requirements intent.removeDerivation' : WebviewMessage {
            doc /* The intent.removeDerivation message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "connectionKey, derivedQn?";
        }
        item 'requirements intent.navigate' : WebviewMessage {
            doc /* The intent.navigate message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn, to";
        }
        item 'requirements intent.openArtifact' : WebviewMessage {
            doc /* The intent.openArtifact message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn, artifact";
        }
        item 'requirements intent.addRequirementPart' : WebviewMessage {
            doc /* The intent.addRequirementPart message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn, part, expression?, partUsage?";
        }
        item 'requirements intent.addRequirementMember' : WebviewMessage {
            doc /* The intent.addRequirementMember message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn, member, name?";
        }
        item 'requirements intent.removeRequirementPart' : WebviewMessage {
            doc /* The intent.removeRequirementPart message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "qn";
        }
        item 'requirements intent.setVariant' : WebviewMessage {
            doc /* The intent.setVariant message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "rootQn, point, variant?";
        }
        item 'requirements intent.exportMatrix' : WebviewMessage {
            doc /* The intent.exportMatrix message of the requirements page (page to host). */
            :>> page = "requirements";
            :>> direction = "pageToHost";
            :>> payload = "format, attributes?";
        }
        dependency from 'requirements intent.setCell' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.addRequirement' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.moveRequirement' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.deleteRequirement' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.addSatisfy' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.addVerify' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.addDerivedFrom' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.addDerives' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.removeSatisfy' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.removeVerify' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.removeDerivation' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.navigate' to FnExtensionHost::ViewCommands::OpenElementSource;
        dependency from 'requirements intent.navigate' to FnExtensionHostDiagram::DiagramEditing::ShowInDiagram;
        dependency from 'requirements intent.openArtifact' to FnExtensionHost::Editor::OpenRequirementArtifact;
        dependency from 'requirements intent.addRequirementPart' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.addRequirementMember' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.removeRequirementPart' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.setVariant' to FnExtensionHost::Editor::ApplyRequirementIntent;
        dependency from 'requirements intent.exportMatrix' to FnExtensionHost::Editor::ExportVerificationMatrix;
    }
    item def PropertiesAndSearchMessages {
        doc /* Messages of the Properties panel and the search box of the sidebar, in both directions. */
        @Inventory { surface = "webview"; }
        item 'properties state' : WebviewMessage {
            doc /* The state message of the properties page (host to page). */
            :>> page = "properties";
            :>> direction = "hostToPage";
            :>> payload = "state";
        }
        item 'properties ready' : WebviewMessage {
            doc /* The ready message of the properties page (page to host). */
            :>> page = "properties";
            :>> direction = "pageToHost";
            :>> payload = "none";
        }
        item 'properties setProperties' : WebviewMessage {
            doc /* The setProperties message of the properties page (page to host). */
            :>> page = "properties";
            :>> direction = "pageToHost";
            :>> payload = "ref, changes";
        }
        item 'properties navigate' : WebviewMessage {
            doc /* The navigate message of the properties page (page to host). */
            :>> page = "properties";
            :>> direction = "pageToHost";
            :>> payload = "ref";
        }
        item 'properties openShown' : WebviewMessage {
            doc /* The openShown message of the properties page (page to host). */
            :>> page = "properties";
            :>> direction = "pageToHost";
            :>> payload = "ref, place";
        }
        item 'properties redefine' : WebviewMessage {
            doc /* The redefine message of the properties page (page to host). */
            :>> page = "properties";
            :>> direction = "pageToHost";
            :>> payload = "ref, member";
        }
        item 'search set' : WebviewMessage {
            doc /* The set message of the search page (host to page). */
            :>> page = "search";
            :>> direction = "hostToPage";
            :>> payload = "text";
        }
        item 'search query' : WebviewMessage {
            doc /* The query message of the search page (page to host). */
            :>> page = "search";
            :>> direction = "pageToHost";
            :>> payload = "text";
        }
        item 'search ready' : WebviewMessage {
            doc /* The ready message of the search page (page to host). */
            :>> page = "search";
            :>> direction = "pageToHost";
            :>> payload = "none";
        }
        dependency from 'properties state' to FnExtensionHost::Properties::BuildPropertiesState;
        dependency from 'properties ready' to FnExtensionHost::Sidebar::ShowPropertiesPanel;
        dependency from 'properties setProperties' to FnExtensionHost::Properties::ApplyPropertiesEdit;
        dependency from 'properties navigate' to FnExtensionHost::ViewCommands::OpenElementSource;
        dependency from 'properties openShown' to FnExtensionHostDiagram::DiagramEditing::ShowInDiagram;
        dependency from 'properties redefine' to FnExtensionHost::Properties::ApplyPropertiesEdit;
        dependency from 'search set' to FnExtensionHost::Sidebar::SearchTree;
        dependency from 'search query' to FnExtensionHost::Sidebar::SearchTree;
        dependency from 'search ready' to FnExtensionHost::Sidebar::SearchTree;
    }
    item def PagesWithoutMessages {
        doc /* The Markdown preview page and the viewer page: how they get their input, as they post no messages. */
        @Inventory { surface = "webview"; }
        item 'markdown preview data-sysml-vm' : WebviewMessage {
            doc /* The Markdown preview page receives its diagrams as attributes in the page, not as messages. */
            :>> page = "markdown preview";
            :>> direction = "pluginToPage";
            :>> payload = "the placeholder element carries data-sysml-vm (the diagram view model) and data-sysml-report; the page posts no message";
        }
        item 'viewer address' : WebviewMessage {
            doc /* The viewer page is addressed by the part of the web address after #; it exchanges no messages. */
            :>> page = "viewer";
            :>> direction = "addressToPage";
            :>> payload = "#/<case>/<diagram>/<item>, each part one percent-encoded segment; the data is fetched from ../<case>/viewer/";
        }
        dependency from 'markdown preview data-sysml-vm' to FnMarkdownPreview::Script::DrawPreviewDiagrams;
        dependency from 'viewer address' to FnWebViewer::Data::ResolveViewerAddress;
    }
}

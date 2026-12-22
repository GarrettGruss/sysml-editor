package FlowDiagramAuthoring {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* The flows of creating and editing diagrams: create, save, move, edit the model from a diagram, arrange, groups, drill-down, build the list, keyboard and a file that changes on disk. */
    #OperationalActivity use case def CreateDiagram {
        doc /* The modeler chooses an element and a kind (SysML: New Diagram) and gets a new diagram, laid out and drawn, that is not saved until the modeler saves it. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : CreateDiagramFlow;
    }
    #UserFlow action def CreateDiagramFlow {
        doc /* The extension makes an unsaved diagram document for the element, builds its view model, the page lays the nodes out and draws them, and the layout is held in memory. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action chooseRoot : FnExtensionHostDiagram::DiagramEditing::CreateNewDiagram {
                doc /* The extension asks for the element and the kind, and chooses a valid file name that is free. */
            }
            perform action makeDocument : FnExtensionHostDiagram::State::CreateDiagramFromModel {
                doc /* The extension builds the diagram document of the element with the elements and lines it shows. */
            }
            perform action openEditor : FnExtensionHostDiagram::DiagramEditing::OpenDiagramEditor {
                doc /* The extension opens the custom editor on the new document, with no file yet. */
            }
            perform action buildView : FnExtensionHostDiagram::ViewModel::BuildViewModel {
                doc /* The extension computes the nodes, lines, compartments and lanes of the document from the model. */
            }
            perform action keepLayout : FnExtensionHostDiagram::State::EditDiagramLayout {
                doc /* The extension keeps the layout in memory; the diagram is saved only when the modeler saves it. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action layOut : FnDiagramWebview::Page::LayOutOnRequest {
                doc /* The page lays out the nodes that have no stored position. */
            }
            perform action draw : FnDiagramWebview::Drawing::DrawDiagram {
                doc /* The page draws the nodes and lines in the SysML notation. */
            }
            perform action sendLayout : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the positions and routes it chose, which are not an edit of the diagram. */
            }
        }
        first start then host.chooseRoot;
        first host.chooseRoot then host.makeDocument;
        first host.makeDocument then host.openEditor;
        first host.openEditor then host.buildView;
        flow viewModel of InterfacesL1::DiagramViewModel from host.buildView to page.layOut {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.layOut then page.draw;
        first page.draw then page.sendLayout;
        flow layoutResult of InterfacesL1::DiagramIntent from page.sendLayout to host.keepLayout {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.keepLayout then done;
    }
    #OperationalActivity use case def SaveDiagram {
        doc /* The modeler saves the open diagram and its layout and style go to the diagram file; a file that changed on disk meanwhile is never overwritten unseen. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : SaveDiagramFlow;
    }
    #UserFlow action def SaveDiagramFlow {
        doc /* The extension checks whether the file changed on disk since it was opened; if so the user chooses to overwrite or to revert, otherwise the diagram is written in one piece. */
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action pressSave : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page asks the host to save (the save key or the toolbar). */
            }
            perform action showSaved : FnDiagramWebview::Page::HandleHostMessages {
                doc /* The page redraws from the state the host sends, without the unsaved mark. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action saveDiagram : FnExtensionHostDiagram::DiagramEditing::SaveDiagram {
                doc /* The extension reads the file on disk and starts the save through VS Code, which also clears the unsaved mark. */
            }
            perform action decideSave : FnExtensionHostDiagram::State::TrackDiagramDirtyState {
                doc /* The extension decides from the edit count and the file on disk whether this is a clean save, a conflict or a file that does not parse. */
            }
            perform action serialise : FnExtensionHost::Format::SerialiseDiagramDocument {
                doc /* The extension writes the document in the canonical layout, so that equal diagrams give equal text. */
            }
            perform action writeFile : FnExtensionHostDiagram::DiagramEditing::WriteDiagramFile {
                doc /* The extension writes the file so that a reader never sees an empty or partial file, and marks the diagram saved. */
            }
            perform action revertToDisk : FnExtensionHostDiagram::DiagramEditing::RevertDiagram {
                doc /* The extension reloads the file on disk and drops the unsaved changes. */
            }
        }
        attribute fileIsUnchanged : Boolean;
        attribute userOverwrites : Boolean;
        first start then page.pressSave;
        flow saveRequest of InterfacesL1::DiagramIntent from page.pressSave to host.saveDiagram {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.saveDiagram then host.decideSave;
        first host.decideSave then fileChanged;
        decide fileChanged;
        if fileIsUnchanged then host.serialise;
        if userOverwrites then host.serialise;
        else host.revertToDisk;
        first host.serialise then host.writeFile;
        flow savedState of InterfacesL1::DiagramViewModel from host.writeFile to page.showSaved {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        flow reloadedState of InterfacesL1::DiagramViewModel from host.revertToDisk to page.showSaved {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.showSaved then done;
    }
    #OperationalActivity use case def MoveNodeOnDiagram {
        doc /* The modeler moves, resizes or reroutes nodes and lines on a diagram. Only the diagram changes, never the model, and nothing is saved until the modeler saves. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : MoveNodeOnDiagramFlow;
    }
    #UserFlow action def MoveNodeOnDiagramFlow {
        doc /* The page sends the layout edit, the extension checks it came from the current drawing and records it as one undo step, and the page draws the result. */
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action moveNode : FnDiagramWebview::PointerGestures::SelectAndMoveNodes {
                doc /* The modeler drags, snapped to the grid; the gesture ends in one undoable edit. */
            }
            perform action sendEdit : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the layout edit with the generation of the drawing it was made on. */
            }
            perform action drawDiagram : FnDiagramWebview::Drawing::DrawDiagram {
                doc /* The page draws the diagram again. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action checkEdit : FnExtensionHostDiagram::DiagramEditing::CheckPageIntent {
                doc /* The extension checks the shape of the message, which is untrusted input. */
            }
            perform action applyLayout : FnExtensionHostDiagram::State::EditDiagramLayout {
                doc /* The extension changes position, size or route in the open document. */
            }
            perform action recordUndo : FnExtensionHostDiagram::DiagramEditing::RecordDiagramUndoStep {
                doc /* The extension makes the edit one undo step and marks the diagram changed. */
            }
            perform action dropStale : FnExtensionHostDiagram::DiagramEditing::RejectStaleEdit {
                doc /* The extension drops an edit made on an earlier load, tells the user it was not applied and draws again. */
            }
            perform action buildView : FnExtensionHostDiagram::ViewModel::BuildViewModel {
                doc /* The extension computes the view model again. */
            }
        }
        attribute generationMatches : Boolean;
        first start then page.moveNode;
        first page.moveNode then page.sendEdit;
        flow layoutEdit of InterfacesL1::DiagramIntent from page.sendEdit to host.checkEdit {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.checkEdit then drawingIsCurrent;
        decide drawingIsCurrent;
        if generationMatches then host.applyLayout;
        else host.dropStale;
        first host.applyLayout then host.recordUndo;
        first host.recordUndo then host.buildView;
        first host.dropStale then host.buildView;
        flow viewModel of InterfacesL1::DiagramViewModel from host.buildView to page.drawDiagram {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.drawDiagram then done;
    }
    #OperationalActivity use case def EditModelFromDiagram {
        doc /* The modeler adds, connects, renames or deletes an element on a diagram. The element is changed in the model and the text is saved at once; the diagram shows the result. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : EditModelFromDiagramFlow;
    }
    #UserFlow action def EditModelFromDiagramFlow {
        doc /* The page sends the gesture, the extension checks it and asks the server for a plan, the core plans the text edits, and the extension saves them and draws again. A refused edit changes nothing. */
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action sendGesture : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the model intent, for example add, connect, rename or nest. */
            }
            perform action drawDiagram : FnDiagramWebview::Drawing::DrawDiagram {
                doc /* The page draws the diagram with the new element or line. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action checkGesture : FnExtensionHostDiagram::DiagramEditing::CheckPageIntent {
                doc /* The extension checks the shape of the intent, which is untrusted input. */
            }
            perform action makeEdit : FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram {
                doc /* The extension turns the gesture into a model edit and finds the element it is for. */
            }
            perform action checkAllowed : FnExtensionHost::Editing::CheckEditAllowed {
                doc /* The extension refuses library content, a file that is not on disk, an untrusted workspace and a feature a usage only inherits. */
            }
            perform action tellRefusal : FnExtensionHost::Applying::ReportEditOutcome {
                doc /* The extension shows why nothing was changed. */
            }
            perform action askPlan : FnExtensionHost::Editing::ApplyModelEdit {
                doc /* The extension asks the server for the plan and checks it against the current text. */
            }
            perform action saveText : FnCompositeDiagramAuthoring::SaveEditAndFollowDetail {
                doc /* The extension writes and saves the text, brings the diagram along and records one undo step. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeIntent : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server takes the edit intent with the versions of the text it must plan against. */
            }
            perform action sendPlan : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server answers with the plan, which the client applies. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action planEdit : FnRustCoreEdit::Planning::PlanEdit {
                doc /* The core turns the operation, addressed by element ID, into text edits per file and the diagram files that follow. */
            }
        }
        attribute editIsAllowed : Boolean;
        first start then page.sendGesture;
        flow modelIntent of InterfacesL1::DiagramIntent from page.sendGesture to host.checkGesture {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.checkGesture then host.makeEdit;
        first host.makeEdit then host.checkAllowed;
        first host.checkAllowed then editAllowed;
        decide editAllowed;
        if editIsAllowed then host.askPlan;
        else host.tellRefusal;
        first host.tellRefusal then done;
        flow editIntent of InterfacesL1::LspMessage from host.askPlan to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planEdit {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow plan of InterfacesL1::CoreResult from core.planEdit to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow viewModel of InterfacesL1::DiagramViewModel from host.saveText to page.drawDiagram {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.drawDiagram then done;
    }
    part def EditModelFromDiagramSequence {
        doc /* The messages of a model edit from a diagram, in order: gesture, plan request, plan, and the new view model. */
        part page : DiagramWebviewStructure::DiagramWebview;
        part host : ExtensionHostStructure::ExtensionHost;
        part server : LanguageServerStructure::LanguageServer;
        part core : RustCoreStructure::RustCore;
        message modelIntent of InterfacesL1::DiagramIntent from page to host {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        message editIntent of InterfacesL1::LspMessage from host to server {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message operation of InterfacesL1::CoreRequest from server to core {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message plan of InterfacesL1::CoreResult from core to server {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message planAnswer of InterfacesL1::LspReply from server to host {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message viewModel of InterfacesL1::DiagramViewModel from host to page {
            @Via { interfaceName = "diagramPageMessages"; }
        }
    }
    #OperationalActivity use case def ArrangeAutomatically {
        doc /* The modeler presses Auto-layout, or an agent asks for it, and the nodes and lines are arranged so that the diagram meets the readability bar. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        actor agent : Context::AiAgent;
        perform action steps : ArrangeAutomaticallyFlow;
    }
    #UserFlow action def ArrangeAutomaticallyFlow {
        doc /* The page picks an arrangement from the lines between the units of each level, places groups and nodes, routes the lines, measures the result and, if the bar is missed, tries the other arrangements and keeps the best. */
        part shell : DiagramWebviewStructure::PageEntry {
            perform action askLayout : FnDiagramWebview::Page::LayOutOnRequest {
                doc /* The page lays out the whole diagram, or only the selection, when the user or the host asks. */
            }
            perform action sendResult : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the result to the host as one edit that is held in memory until the diagram is saved. */
            }
        }
        part layout : DiagramWebviewStructure::AutoLayout {
            perform action chooseStrategy : FnDiagramWebview::Placement::ChooseLayoutStrategy {
                doc /* The layout decides from the lines between the units of a level which arrangement to try: hub, two sides, columns and others. */
            }
            perform action arrangeGroups : FnDiagramWebview::Placement::PlaceLayoutGroups {
                doc /* Each layout group becomes one more level and its members are arranged as a row, column, tree, radial, stress or grid. */
            }
            perform action placeNodes : FnDiagramWebview::Placement::LayoutDiagramNodes {
                doc /* The layout places the nodes with no stored position one level of nesting at a time; stored positions stay. */
            }
            perform action pickLayout : FnDiagramWebview::Placement::ChooseBestLayout {
                doc /* The layout tries the other arrangements and directions and keeps the one with the fewest problems. */
            }
        }
        part routing : DiagramWebviewStructure::EdgeRouting {
            perform action routeTheLines : FnDiagramWebview::LineRouting::RouteLines {
                doc /* The routing computes orthogonal routes for the lines that have none and names the goals a route fails. */
            }
            perform action measureBar : FnDiagramWebview::LineRouting::MeasureReadabilityBar {
                doc /* The routing counts crossings, lines through nodes, overlaps and labels over nodes, with the rules of the command line grader. */
            }
        }
        attribute meetsReadabilityBar : Boolean;
        first start then shell.askLayout;
        flow layoutRequest of InnerDiagramWebview::LayoutRequest from shell.askLayout to layout.chooseStrategy {
            @Via { interfaceName = "layoutCalls"; }
        }
        first layout.chooseStrategy then layout.arrangeGroups;
        first layout.arrangeGroups then layout.placeNodes;
        flow routingRequest of InnerDiagramWebview::RoutingRequest from layout.placeNodes to routing.routeTheLines {
            @Via { interfaceName = "layoutRoutingCalls"; }
        }
        first routing.routeTheLines then routing.measureBar;
        first routing.measureBar then barIsMet;
        decide barIsMet;
        if meetsReadabilityBar then shell.sendResult;
        else layout.pickLayout;
        flow lineMeasures of InnerDiagramWebview::LineMeasures from routing.measureBar to shell.sendResult {
            @Via { interfaceName = "pageMeasureCalls"; }
        }
        flow candidateRoutes of InnerDiagramWebview::LineRoutes from routing.measureBar to layout.pickLayout {
            @Via { interfaceName = "layoutRoutingCalls"; }
        }
        flow layoutResult of InnerDiagramWebview::LayoutResult from layout.pickLayout to shell.sendResult {
            @Via { interfaceName = "layoutCalls"; }
        }
        first shell.sendResult then done;
    }
    #OperationalActivity use case def ArrangeLayoutGroups {
        doc /* The modeler selects nodes and chooses Group for Layout or Set Layout Strategy, and only those groups are arranged again; the rest of the diagram stays where it is. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : ArrangeLayoutGroupsFlow;
    }
    #UserFlow action def ArrangeLayoutGroupsFlow {
        doc /* The extension changes the groups in the diagram document, which never touches the model, and the page lays out only the groups that changed. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action manageGroups : FnExtensionHostDiagram::DiagramEditing::ManageLayoutGroups {
                doc /* The extension plans the new groups from the selection and the chosen arrangement and hands one change to the editor. */
            }
            perform action editGroups : FnExtensionHostDiagram::State::EditLayoutGroups {
                doc /* The extension makes the group, adds or removes members, nests or dissolves it, and sets its arrangement in the open document. */
            }
            perform action buildView : FnExtensionHostDiagram::ViewModel::BuildViewModel {
                doc /* The extension computes the view model with the groups. */
            }
            perform action keepLayout : FnExtensionHostDiagram::State::EditDiagramLayout {
                doc /* The extension keeps the layout in memory until the diagram is saved. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action redraw : FnDiagramWebview::Page::HandleHostMessages {
                doc /* The page takes the new view model and sees which groups changed. */
            }
            perform action replaceGroups : FnDiagramWebview::Placement::ReplaceChangedGroups {
                doc /* The page lays out only the groups that changed where they stand and moves another node only as far as a group needs its place. */
            }
            perform action arrangeGroup : FnDiagramWebview::Placement::PlaceLayoutGroups {
                doc /* The members of each changed group are arranged by the algorithm of the group. */
            }
            perform action sendLayout : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the new positions as one edit. */
            }
        }
        first start then host.manageGroups;
        first host.manageGroups then host.editGroups;
        first host.editGroups then host.buildView;
        flow viewModel of InterfacesL1::DiagramViewModel from host.buildView to page.redraw {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.redraw then page.replaceGroups;
        first page.replaceGroups then page.arrangeGroup;
        first page.arrangeGroup then page.sendLayout;
        flow layoutResult of InterfacesL1::DiagramIntent from page.sendLayout to host.keepLayout {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.keepLayout then done;
    }
    #OperationalActivity use case def DrillDown {
        doc /* The modeler clicks the mark on a node, or runs Open Inside, and the diagram of what is inside the element opens, with a path that leads back up. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : DrillDownFlow;
    }
    #UserFlow action def DrillDownFlow {
        doc /* The page sends Open Inside, the extension finds the diagrams rooted at the element and opens one, makes a new one when something is inside but nothing is drawn, or says that nothing is inside; the page shows the path. */
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action clickMark : FnDiagramWebview::Drawing::MarkNodesWithDiagrams {
                doc /* The node carries a small square mark when it has a diagram of its own; a click on it opens that diagram. */
            }
            perform action sendOpenInside : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends Open Inside with the node, after its guards on focus and selection. */
            }
            perform action showPath : FnDiagramWebview::PanelContent::ShowDrillDownPath {
                doc /* The page shows the path with Go Up and Open Inside, shortened when it does not fit. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action takeOpenInside : FnExtensionHostDiagram::DiagramEditing::NavigateDrillDown {
                doc /* The extension resolves the node to its element and remembers where the user came from. */
            }
            perform action findInside : FnExtensionHostDiagram::State::FindDiagramsInside {
                doc /* The extension finds the diagrams whose root is the element, or its definition when it has none of its own. */
            }
            perform action openDiagram : FnExtensionHostDiagram::DiagramEditing::OpenDiagramEditor {
                doc /* The extension opens the diagram in a new tab and records the origin of the tab. */
            }
            perform action makeDiagram : FnExtensionHostDiagram::State::CreateDiagramFromModel {
                doc /* Something is inside but no diagram shows it: the extension makes a new unsaved diagram rooted at the element. */
            }
            perform action sendPath : FnExtensionHostDiagram::DiagramEditing::SendDrillDownState {
                doc /* The extension tells the page which nodes have a diagram, the path of the open diagram and the rows of Properties. */
            }
        }
        attribute diagramExists : Boolean;
        attribute somethingToShow : Boolean;
        first start then page.clickMark;
        first page.clickMark then page.sendOpenInside;
        flow openInside of InterfacesL1::DiagramIntent from page.sendOpenInside to host.takeOpenInside {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.takeOpenInside then host.findInside;
        first host.findInside then somethingInside;
        decide somethingInside;
        if diagramExists then host.openDiagram;
        if somethingToShow then host.makeDiagram;
        else done;
        first host.makeDiagram then host.openDiagram;
        first host.openDiagram then host.sendPath;
        flow pathAndMarks of InterfacesL1::DiagramViewModel from host.sendPath to page.showPath {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.showPath then done;
    }
    #OperationalActivity use case def BuildDiagramList {
        doc /* One command builds every diagram of the list diagrams.toml: each file is created or brought up to date, laid out and saved, and a summary names the diagrams that miss the bar. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        actor agent : Context::AiAgent;
        perform action steps : BuildDiagramListFlow;
    }
    #UserFlow action def BuildDiagramListFlow {
        doc /* The extension runs the build tool; the server and the core plan which files to write; the extension writes each file and has the page lay it out, then saves it, skipping a diagram that is open with unsaved changes. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action runCommand : FnExtensionHostDiagram::DiagramEditing::BuildDiagramsCommand {
                doc /* The extension asks which project, with several, and calls the tool for the whole list, with progress. */
            }
            perform action sendToolCall : FnExtensionHost::Server::SendToolCallToServer {
                doc /* The extension sends the call to the server as a sysml/tool request over its language client, with the text of the unsaved diagrams. */
            }
            perform action writeFiles : FnExtensionHostDiagram::Agent::BuildDiagramsForAgent {
                doc /* The extension writes each file in turn; a diagram that is open with unsaved changes is skipped and reported. */
            }
            perform action saveDiagram : FnExtensionHostDiagram::DiagramEditing::SaveDiagram {
                doc /* The extension saves the laid-out diagram. */
            }
            perform action showSummary : FnExtensionHostDiagram::DiagramEditing::BuildDiagramsCommand {
                doc /* The extension shows the summary, writes the details to its output channel and offers the diagrams that failed. */
            }
        }
        part mcp : McpServerStructure::McpServer {
            perform action routeCall : FnMcpServer::AgentHosting::RouteToolCall {
                doc /* The tool call router sends a model tool to the Rust server, which plans the file steps; the layout steps stay in the editor. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeBuild : FnLanguageServer::Serving::RunToolRequest {
                doc /* The server runs the tool on the live model with the text of the open buffers. */
            }
            perform action sendPlan : FnLanguageServer::Serving::RunToolRequest {
                doc /* The server answers with the files to write and the diagrams that need a layout. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action planFiles : FnRustCoreEdit::DiagramToolCalls::BuildDiagramListTool {
                doc /* The core reads the list, matches its element patterns and plans the diagram files to create or bring up to date. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action layOut : FnDiagramWebview::Page::LayOutOnRequest {
                doc /* The page lays the diagram out, keeps a layout that already meets the bar and measures the result. */
            }
        }
        attribute editorHasUnsavedChanges : Boolean;
        first start then host.runCommand;
        flow toolCall of InterfacesL1::ToolCall from host.runCommand to mcp.routeCall {
            @Via { interfaceName = "agentToolHosting"; }
        }
        flow routedCall of InterfacesL1::ToolCall from mcp.routeCall to host.sendToolCall {
            @Via { interfaceName = "agentToolHosting"; }
        }
        flow sysmlTool of InterfacesL1::LspMessage from host.sendToolCall to server.takeBuild {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow listRequest of InterfacesL1::CoreRequest from server.takeBuild to core.planFiles {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow filePlan of InterfacesL1::CoreResult from core.planFiles to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow buildPlan of InterfacesL1::LspReply from server.sendPlan to host.writeFiles {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.writeFiles then diagramHasUnsavedEdits;
        decide diagramHasUnsavedEdits;
        if editorHasUnsavedChanges then host.showSummary;
        else page.layOut;
        flow viewModel of InterfacesL1::DiagramViewModel from host.writeFiles to page.layOut {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        flow layoutResult of InterfacesL1::DiagramIntent from page.layOut to host.saveDiagram {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.saveDiagram then host.showSummary;
        first host.showSummary then done;
    }
    part def BuildDiagramListSequence {
        doc /* The messages of Build Diagrams, in order: the call is routed to the server, the core plans the files, the extension writes them and the page lays each one out. */
        part host : ExtensionHostStructure::ExtensionHost;
        part mcp : McpServerStructure::McpServer;
        part server : LanguageServerStructure::LanguageServer;
        part core : RustCoreStructure::RustCore;
        part page : DiagramWebviewStructure::DiagramWebview;
        message toolCall of InterfacesL1::ToolCall from host to mcp {
            @Via { interfaceName = "agentToolHosting"; }
        }
        message routedCall of InterfacesL1::ToolCall from mcp to host {
            @Via { interfaceName = "agentToolHosting"; }
        }
        message sysmlTool of InterfacesL1::LspMessage from host to server {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message listRequest of InterfacesL1::CoreRequest from server to core {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message filePlan of InterfacesL1::CoreResult from core to server {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message buildPlan of InterfacesL1::LspReply from server to host {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message viewModel of InterfacesL1::DiagramViewModel from host to page {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        message layoutResult of InterfacesL1::DiagramIntent from page to host {
            @Via { interfaceName = "diagramPageMessages"; }
        }
    }
    #OperationalActivity use case def EditByKeyboardAlone {
        doc /* A modeler who cannot or does not want to use the pointer moves, connects and renames nodes with keys alone, and hears what each step did. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : EditByKeyboardAloneFlow;
    }
    #UserFlow action def EditByKeyboardAloneFlow {
        doc /* The page turns keys into actions through one key map, enters a mode that replaces dragging and says what is selected; the edit it ends in is the same one a drag sends, and the host says in words what it did. */
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action pressKey : FnDiagramWebview::Keys::ResolveKeyAction {
                doc /* The page turns the key press into an action through the one key map from which the shortcut list is also made. */
            }
            perform action enterMode : FnDiagramWebview::Keys::EditByKeyboardMode {
                doc /* A mode (move, resize, connect, nest or pick) replaces dragging and says what it does. */
            }
            perform action sayFocus : FnDiagramWebview::Keys::AnnounceSelection {
                doc /* The page says the item reached: its name, lane, place in the Tab order, number of lines and layout group. */
            }
            perform action sendEdit : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The mode ends in the same intent that a drag sends. */
            }
            perform action speak : FnDiagramWebview::Support::AnnounceToScreenReader {
                doc /* The page says it in a hidden live region without moving focus. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action editModel : FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram {
                doc /* A connection or a new element is a model edit: it goes the way of Edit Model From Diagram and is saved at once. */
            }
            perform action editLayout : FnExtensionHostDiagram::State::EditDiagramLayout {
                doc /* A move or a resize changes only the layout. */
            }
            perform action sayResult : FnExtensionHostDiagram::DiagramEditing::AnnounceEditResult {
                doc /* The extension tells the page in words what the edit did. */
            }
        }
        attribute editChangesTheModel : Boolean;
        first start then page.pressKey;
        first page.pressKey then page.enterMode;
        first page.enterMode then page.sayFocus;
        first page.sayFocus then page.sendEdit;
        flow intent of InterfacesL1::DiagramIntent from page.sendEdit to host.editModel {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.sendEdit then changesModel;
        decide changesModel;
        if editChangesTheModel then host.editModel;
        else host.editLayout;
        flow layoutIntent of InterfacesL1::DiagramIntent from page.sendEdit to host.editLayout {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.editModel then host.sayResult;
        first host.editLayout then host.sayResult;
        flow announcement of InterfacesL1::DiagramViewModel from host.sayResult to page.speak {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.speak then done;
    }
    #OperationalActivity use case def KeepDiagramEditsWhenFileChangesOnDisk {
        doc /* A diagram file changes on disk (a pull, an agent, a script) while it is open. A diagram without unsaved changes follows the file; one with unsaved changes keeps them and warns, and the save asks what to do. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : KeepDiagramEditsWhenFileChangesOnDiskFlow;
    }
    #UserFlow action def KeepDiagramEditsWhenFileChangesOnDiskFlow {
        doc /* The file watcher tells the editor, the state decides by the unsaved count whether the diagram may be reloaded, and a reload is checked against the model and drawn again. */
        part commands : ExtensionHostDiagramStructure::DiagramCommands {
            perform action watchFiles : FnExtensionHostDiagram::DiagramEditing::WatchDiagramFiles {
                doc /* The extension watches the diagram files and tells the editor and the index when one changes. */
            }
        }
        part panel : ExtensionHostDiagramStructure::DiagramEditorPanel {
            perform action takeChange : FnExtensionHostDiagram::DiagramEditing::ReloadDiagramOnDiskChange {
                doc /* The editor takes the notice for a file it has open. */
            }
            perform action reloadFile : FnExtensionHostDiagram::DiagramEditing::ReloadDiagramOnDiskChange {
                doc /* A clean diagram is read again from the file. */
            }
            perform action warnUser : FnExtensionHostDiagram::DiagramEditing::ReloadDiagramOnDiskChange {
                doc /* A diagram with unsaved changes is kept as it is and the user is warned; the next save asks to overwrite or revert. */
            }
        }
        part diagramState : ExtensionHostDiagramStructure::DiagramState {
            perform action checkDirty : FnExtensionHostDiagram::State::TrackDiagramDirtyState {
                doc /* The state says whether the diagram is clean or has unsaved changes. */
            }
            perform action reconcile : FnExtensionHostDiagram::State::ReconcileDiagramWithModel {
                doc /* Entries are linked to the model again, renames are found and entries whose element is gone are marked unresolved. */
            }
        }
        part views : ExtensionHostDiagramStructure::DiagramViewModel {
            perform action buildView : FnExtensionHostDiagram::ViewModel::BuildViewModel {
                doc /* The view model of the reloaded diagram is computed. */
            }
        }
        attribute diagramIsClean : Boolean;
        first start then commands.watchFiles;
        flow fileChanged of InnerExtensionHostDiagram::PanelRequest from commands.watchFiles to panel.takeChange {
            @Via { interfaceName = "commandsPanelCalls"; }
        }
        flow diagramQuery of InnerExtensionHostDiagram::DiagramSnapshot from panel.takeChange to diagramState.checkDirty {
            @Via { interfaceName = "panelStateCalls"; }
        }
        first diagramState.checkDirty then hasUnsavedChanges;
        decide hasUnsavedChanges;
        if diagramIsClean then panel.reloadFile;
        else panel.warnUser;
        flow cleanState of InnerExtensionHostDiagram::DiagramSnapshot from diagramState.checkDirty to panel.reloadFile {
            @Via { interfaceName = "panelStateCalls"; }
        }
        flow dirtyState of InnerExtensionHostDiagram::DiagramSnapshot from diagramState.checkDirty to panel.warnUser {
            @Via { interfaceName = "panelStateCalls"; }
        }
        flow reloadedText of InnerExtensionHostDiagram::LayoutEdit from panel.reloadFile to diagramState.reconcile {
            @Via { interfaceName = "panelStateCalls"; }
        }
        flow reconciled of InnerExtensionHostDiagram::ViewModelRequest from diagramState.reconcile to views.buildView {
            @Via { interfaceName = "stateViewModelCalls"; }
        }
        first panel.warnUser then done;
        first views.buildView then done;
    }
}
package FnCompositeDiagramAuthoring {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* Composite functions: a step of a flow that is told on a second level, with its own lanes and steps. */
    #SystemFunction action def SaveEditAndFollowDetail {
        doc /* Write the planned text to the files, bring the open diagrams along and draw again: the text is saved first, then the diagram follows, and one undo step takes both back. */
        part modelEditing : ExtensionHostStructure::ModelEditing {
            perform action writeFiles : FnExtensionHost::Applying::ApplyPlanToWorkspace {
                doc /* Apply the text edits as one workspace edit and save the files, at once. */
            }
            perform action bringAlong : FnExtensionHost::Applying::UpdateDiagramsForEdit {
                doc /* Add the node of a new element to open diagrams and drop the entries of deleted elements. */
            }
        }
        part diagramEditor : ExtensionHostDiagramStructure::DiagramEditor {
            perform action followChange : FnExtensionHostDiagram::State::FollowPlannedModelChange {
                doc /* Take the nodes and lines the edit added or dropped into the open diagram, without its layout. */
            }
            perform action recordUndo : FnExtensionHostDiagram::DiagramEditing::RecordDiagramUndoStep {
                doc /* Make text and diagram one undo step. */
            }
            perform action buildView : FnExtensionHostDiagram::ViewModel::BuildViewModel {
                doc /* Compute the view model of the diagram again. */
            }
        }
        first modelEditing.writeFiles then modelEditing.bringAlong;
        flow diagramChange of InnerExtensionHost::DiagramChange from modelEditing.bringAlong to diagramEditor.followChange {
            @Via { interfaceName = "diagramChangeForcing"; }
        }
        first diagramEditor.followChange then diagramEditor.recordUndo;
        first diagramEditor.recordUndo then diagramEditor.buildView;
    }
}

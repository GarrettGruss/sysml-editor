package FlowDiagramAuthoring {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* The flows of creating and editing diagrams: create, save, move, edit the model from a diagram, undo, arrange, groups, drill-down, build the list, keyboard and a file that changes on disk. */
    #OperationalActivity use case def CreateDiagram {
        doc /* The modeler chooses an element and a kind (SysML: New Diagram) and gets a new diagram, laid out and drawn, in a tab that is marked as new and is not saved until the modeler saves it. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : CreateDiagramFlow;
    }
    #UserFlow action def CreateDiagramFlow {
        doc /* The extension makes an unsaved diagram document for the element, builds its view model, the page lays the nodes out and draws them, and the layout is held in memory. */
        part modeler : Context::Modeler {
            perform action pickKind {
                doc /* The modeler picks the element and the kind of diagram (general, interconnection, requirements, action flow, state transition or sequence) in the pickers. */
            }
            perform action seeDiagram {
                doc /* The modeler sees the diagram in a new tab; the diagram has no file until the first save. */
            }
        }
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
        first start then modeler.pickKind;
        succession flow elementAndKind of ContextInterfaces::UserAction from modeler.pickKind to host.chooseRoot {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first host.chooseRoot then host.makeDocument;
        first host.makeDocument then host.openEditor;
        first host.openEditor then host.buildView;
        succession flow viewModel of InterfacesL1::DiagramToDraw from host.buildView to page.layOut {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.layOut then page.draw;
        first page.draw then page.sendLayout;
        succession flow layoutResult of InterfacesL1::DiagramIntent from page.sendLayout to host.keepLayout {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow newDiagram of ContextInterfaces::ScreenUpdate from page.draw to modeler.seeDiagram {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeDiagram then done;
        first host.keepLayout then done;
    }
    #OperationalActivity use case def SaveDiagram {
        doc /* The modeler saves the open diagram and its layout and style go to the diagram file. A new diagram gets its file now; a file that changed on disk meanwhile is never overwritten unseen: the modeler chooses Overwrite or Revert, and dismissing the question cancels the save and keeps the changes. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : SaveDiagramFlow;
    }
    #UserFlow action def SaveDiagramFlow {
        doc /* The extension reads the file on disk and decides: a file that does not parse is refused, a new diagram is written under a free name, a file that changed on disk is a question for the user, and anything else is written in one piece. */
        part modeler : Context::Modeler {
            perform action pressSave {
                doc /* The modeler saves with the save key, the Save command or the toolbar button of the page. */
            }
            perform action chooseOption {
                doc /* The modeler chooses Overwrite, Revert to file on disk, or dismisses the question. */
            }
            perform action seeResult {
                doc /* The modeler sees the tab without the unsaved mark, or the diagram as the file has it, or a message that says why nothing was saved. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action saveDiagram : FnExtensionHostDiagram::DiagramEditing::SaveDiagram {
                doc /* The extension reads the file on disk and starts the save. */
            }
            perform action decideSave : FnExtensionHostDiagram::State::TrackDiagramDirtyState {
                doc /* The extension decides from the edit count, the text it last saw on disk and the text on disk: write, conflict, or a document that does not parse. */
            }
            perform action refuseSave : FnExtensionHostDiagram::DiagramEditing::SaveDiagram {
                doc /* The extension refuses to save a document that does not parse, changes nothing and says to open it as text. */
            }
            perform action saveNew : FnExtensionHostDiagram::DiagramEditing::SaveNewDiagram {
                doc /* A diagram from New Diagram gets its file; when a file of that name exists the user is asked for another name. */
            }
            perform action askConflict : FnExtensionHostDiagram::DiagramEditing::ChooseOnSaveConflict {
                doc /* The extension says the file changed on disk and offers Overwrite, Revert to file on disk, or dismissing. */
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
        attribute documentDoesNotParse : Boolean;
        attribute diagramIsNew : Boolean;
        attribute fileChangedOnDisk : Boolean;
        attribute overwriteChosen : Boolean;
        attribute revertChosen : Boolean;
        first start then modeler.pressSave;
        succession flow saveCommand of ContextInterfaces::UserAction from modeler.pressSave to host.saveDiagram {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first host.saveDiagram then host.decideSave;
        first host.decideSave then whatToSave;
        decide whatToSave;
        if documentDoesNotParse then host.refuseSave;
        if diagramIsNew then host.saveNew;
        if fileChangedOnDisk then host.askConflict;
        else host.serialise;
        succession flow notSaved of ContextInterfaces::ScreenUpdate from host.refuseSave to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow newFile of ContextInterfaces::ScreenUpdate from host.saveNew to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow conflictQuestion of ContextInterfaces::ScreenUpdate from host.askConflict to modeler.chooseOption {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.chooseOption then conflictAnswer;
        decide conflictAnswer;
        if overwriteChosen then host.serialise;
        if revertChosen then host.revertToDisk;
        else modeler.seeResult;
        flow overwrite of ContextInterfaces::UserAction from modeler.chooseOption to host.serialise {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        flow revert of ContextInterfaces::UserAction from modeler.chooseOption to host.revertToDisk {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first host.serialise then host.writeFile;
        succession flow saved of ContextInterfaces::ScreenUpdate from host.writeFile to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow reloaded of ContextInterfaces::ScreenUpdate from host.revertToDisk to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
    }
    #OperationalActivity use case def MoveNodeOnDiagram {
        doc /* The modeler moves, resizes or reroutes nodes and lines on a diagram. Only the diagram changes, never the model, and nothing is saved until the modeler saves. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : MoveNodeOnDiagramFlow;
    }
    #UserFlow action def MoveNodeOnDiagramFlow {
        doc /* The page sends the layout edit, the extension checks it came from the current drawing and records it as one undo step, and the page draws the result. */
        part modeler : Context::Modeler {
            perform action dragNode {
                doc /* The modeler drags or resizes a node, or drags a bend of a line. */
            }
            perform action seeDiagram {
                doc /* The modeler sees the node in its new place and the tab marked as changed, or a message that the edit was not applied. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action moveNode : FnDiagramWebview::PointerGestures::SelectAndMoveNodes {
                doc /* The page snaps the move to the grid; the gesture ends in one undoable edit. */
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
        first start then modeler.dragNode;
        succession flow drag of ContextInterfaces::UserAction from modeler.dragNode to page.moveNode {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first page.moveNode then page.sendEdit;
        succession flow layoutEdit of InterfacesL1::DiagramIntent from page.sendEdit to host.checkEdit {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.checkEdit then drawingIsCurrent;
        decide drawingIsCurrent;
        if generationMatches then host.applyLayout;
        else host.dropStale;
        first host.applyLayout then host.recordUndo;
        first host.recordUndo then host.buildView;
        first host.dropStale then host.buildView;
        succession flow viewModel of InterfacesL1::DiagramToDraw from host.buildView to page.drawDiagram {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow movedNode of ContextInterfaces::ScreenUpdate from page.drawDiagram to modeler.seeDiagram {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeDiagram then done;
    }
    #OperationalActivity use case def EditModelFromDiagram {
        doc /* The modeler adds, connects, renames or deletes an element on a diagram. The element is changed in the model and the text is saved at once; the diagram shows the result. A refused edit changes nothing and says why. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : EditModelFromDiagramFlow;
    }
    #UserFlow action def EditModelFromDiagramFlow {
        doc /* The page sends the gesture, the extension checks it, refuses what is not allowed, and otherwise asks the server for a plan; the core plans the text edits, and the extension saves them and draws again. */
        part modeler : Context::Modeler {
            perform action dragFromPalette {
                doc /* The modeler drags a kind from the palette onto the diagram, draws a line between two nodes, or types a new name in the name field of a node. */
            }
            perform action seeResult {
                doc /* The modeler sees the element or line in the diagram, and the text of the file already saved, or the reason why nothing was changed. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action sendGesture : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the model intent, for example add, connect, rename or nest. */
            }
            perform action drawDiagram : FnDiagramWebview::Drawing::DrawDiagram {
                doc /* The page draws the diagram with the new element or line. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action makeEdit : FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram {
                doc /* The extension checks the shape of the intent, which is untrusted input, finds the element it is for and turns the gesture into a model edit. A name field that is still open when its tab closes is saved the same way. */
            }
            perform action checkAllowed : FnExtensionHost::Editing::CheckEditAllowed {
                doc /* The extension refuses library content, a file that is not on disk, an untrusted workspace and a feature a usage only inherits. */
            }
            perform action tellRefusal : FnExtensionHost::Applying::ReportEditOutcome {
                doc /* The extension shows why nothing was changed, with the actions it offers; a delete of an item that the model does not know says so and deletes nothing. */
            }
            perform action askPlan : FnExtensionHost::Editing::ApplyModelEdit {
                doc /* The extension asks the server for the plan and checks it against the current text. */
            }
            perform action saveText : FnCompositeDiagramAuthoring::SaveEditAndFollowDetail {
                doc /* The extension writes and saves the text, brings the diagram along, also when its file was moved or deleted meanwhile, and records one undo step. */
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
        first start then modeler.dragFromPalette;
        succession flow gesture of ContextInterfaces::UserAction from modeler.dragFromPalette to page.sendGesture {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow modelIntent of InterfacesL1::DiagramIntent from page.sendGesture to host.makeEdit {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.makeEdit then host.checkAllowed;
        first host.checkAllowed then editAllowed;
        decide editAllowed;
        if editIsAllowed then host.askPlan;
        else host.tellRefusal;
        succession flow refusal of ContextInterfaces::ScreenUpdate from host.tellRefusal to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow editIntent of InterfacesL1::LspMessage from host.askPlan to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planEdit {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow plan of InterfacesL1::CoreResult from core.planEdit to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow viewModel of InterfacesL1::DiagramToDraw from host.saveText to page.drawDiagram {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow newElement of ContextInterfaces::ScreenUpdate from page.drawDiagram to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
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
        message viewModel of InterfacesL1::DiagramToDraw from host to page {
            @Via { interfaceName = "diagramPageMessages"; }
        }
    }
    #OperationalActivity use case def UndoModelEditFromDiagram {
        doc /* The modeler presses Undo after an edit made from a diagram, and the text of the model and the diagram go back together. If the text was changed by something else meanwhile, nothing is undone and the modeler is told. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : UndoModelEditFromDiagramFlow;
    }
    #UserFlow action def UndoModelEditFromDiagramFlow {
        doc /* VS Code calls the undo step that the diagram recorded; the model service computes the reverse text edits and checks them against the current text; if they still fit, they are written and saved and the diagram follows. */
        part modeler : Context::Modeler {
            perform action pressUndo {
                doc /* The modeler presses Undo (Ctrl+Z) in the diagram. */
            }
            perform action seeResult {
                doc /* The modeler sees the diagram and the text as they were before the edit, or the warning that the text was changed. */
            }
        }
        part panel : ExtensionHostDiagramStructure::DiagramEditorPanel {
            perform action takeUndo : FnExtensionHostDiagram::DiagramEditing::RecordDiagramUndoStep {
                doc /* VS Code runs the undo of the entry that the model edit recorded in the undo stack, together with the diagram part of the edit. */
            }
        }
        part service : ExtensionHostStructure::ModelService {
            perform action undoEdit : FnExtensionHost::Editing::UndoModelEdit {
                doc /* The model service computes the reverse text edits and checks them against the current text of the files. */
            }
        }
        part editHost : ExtensionHostStructure::ModelEditHost {
            perform action writeFiles : FnExtensionHost::Applying::ApplyPlanToWorkspace {
                doc /* The reverse edits are applied as one workspace edit and the files are saved. */
            }
            perform action followDiagram : FnExtensionHost::Applying::UpdateDiagramsForEdit {
                doc /* The diagram part is undone: the node the edit added goes, an entry it removed comes back. */
            }
            perform action warnUser : FnExtensionHost::Applying::ReportEditOutcome {
                doc /* The text changed since the edit, so nothing is reverted; the user is told, and the entry is spent. */
            }
        }
        part views : ExtensionHostDiagramStructure::DiagramViewModel {
            perform action buildView : FnExtensionHostDiagram::ViewModel::BuildViewModel {
                doc /* The view model is computed again. */
            }
        }
        part renderer : DiagramWebviewStructure::Renderer {
            perform action drawBefore : FnDiagramWebview::Drawing::DrawDiagram {
                doc /* The page draws the diagram as it was before the edit. */
            }
        }
        attribute textIsUnchanged : Boolean;
        first start then modeler.pressUndo;
        succession flow undo of ContextInterfaces::UserAction from modeler.pressUndo to panel.takeUndo {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow undoRequest of InnerExtensionHost::ModelEditRequest from panel.takeUndo to service.undoEdit {
            @Via { interfaceName = "modelEditCallsDiagramEditor"; }
        }
        first service.undoEdit then textStillFits;
        decide textStillFits;
        if textIsUnchanged then editHost.writeFiles;
        else editHost.warnUser;
        flow reverseEdits of InnerExtensionHost::PlanApplication from service.undoEdit to editHost.writeFiles {
            @Via { interfaceName = "modelHostCalls"; }
        }
        flow undoRefused of InnerExtensionHost::EditOutcome from service.undoEdit to editHost.warnUser {
            @Via { interfaceName = "modelHostCalls"; }
        }
        first editHost.writeFiles then editHost.followDiagram;
        succession flow diagramChange of InnerExtensionHost::DiagramChange from editHost.followDiagram to views.buildView {
            @Via { interfaceName = "diagramChangeForcing"; }
        }
        succession flow viewModel of InterfacesL1::DiagramToDraw from views.buildView to renderer.drawBefore {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow undone of ContextInterfaces::ScreenUpdate from renderer.drawBefore to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow warning of ContextInterfaces::ScreenUpdate from editHost.warnUser to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
    }
    #OperationalActivity use case def ArrangeAutomatically {
        doc /* The modeler presses Auto-layout, or an agent asks for it, and the nodes and lines are arranged so that the diagram meets the readability bar. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        actor agent : Context::AiAgent;
        perform action steps : ArrangeAutomaticallyFlow;
    }
    #UserFlow action def ArrangeAutomaticallyFlow {
        doc /* The page places groups and nodes, routes the lines, takes turns out of them and measures the result. When that is not good enough it chooses another arrangement from the lines between the units of a level and does the same again; the best layout is kept. The lines that the user routed by hand are then carried along to the new places, and the result goes to the host as one edit that stays in memory. When only selected nodes are laid out, they are arranged once, where they stand, and no other arrangement is tried. */
        part modeler : Context::Modeler {
            perform action pressAutoLayout {
                doc /* The modeler presses Auto-layout in the toolbar; an agent asks for the same with the layout tool. */
            }
            perform action seeDiagram {
                doc /* The modeler sees the diagram arranged; the tab is marked as changed. */
            }
        }
        part shell : DiagramWebviewStructure::PageEntry {
            perform action askLayout : FnDiagramWebview::Page::LayOutOnRequest {
                doc /* The page lays out the whole diagram, or only the selection, when the user or the host asks. */
            }
            perform action sendResult : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the result to the host as one edit. */
            }
        }
        part layout : DiagramWebviewStructure::AutoLayout {
            perform action chooseStrategy : FnDiagramWebview::Placement::ChooseLayoutStrategy {
                doc /* The layout decides from the lines between the units of a level which arrangement to try next: hub, two sides, columns and others, and the other direction when nothing meets the bar. With nodes that keep their place, or an arrangement set for the diagram, no other one is tried. */
            }
            perform action placeNodes : FnDiagramWebview::Placement::LayoutDiagramNodes {
                doc /* The layout places the nodes one level of nesting at a time, the first time in the usual layered way or in the arrangement set for the diagram; each layout group is one more level with its own algorithm. A pinned node stays, and for an agent also one that was placed by hand. */
            }
            perform action takeTurns : FnDiagramWebview::Placement::TakeTurnsOutOfLines {
                doc /* For each line the user has not routed the layout compares routes of fewer turns and takes the simpler one when it breaks no routing goal, adds no crossing and leaves room for the label. */
            }
            perform action pickLayout : FnDiagramWebview::Placement::ChooseBestLayout {
                doc /* The layout keeps the best of the layouts it tried, which is the first when that was good enough, and searches the lines of that one again, more thoroughly, for fewer turns. */
            }
            perform action carryHandRoutes : FnDiagramWebview::Placement::KeepHandRoutes {
                doc /* A line the user routed by hand is carried along with its two nodes in the shape the user gave it, and drawn again without the mark where that shape cannot be kept; Reset Route is what removes the mark from a line. */
            }
        }
        part routing : DiagramWebviewStructure::EdgeRouting {
            perform action routeTheLines : FnDiagramWebview::LineRouting::RouteLines {
                doc /* The routing computes orthogonal routes for the lines that have none, keeps an automatic line off the border of a box, and names the goals a route fails. */
            }
            perform action measureBar : FnDiagramWebview::LineRouting::MeasureReadabilityBar {
                doc /* The routing counts crossings, lines through nodes, overlaps and labels over nodes, with the rules of the command line grader. */
            }
        }
        part diagramState : ExtensionHostDiagramStructure::DiagramState {
            perform action keepLayout : FnExtensionHostDiagram::State::EditDiagramLayout {
                doc /* The host keeps the layout in memory until the diagram is saved; the model is not touched. */
            }
        }
        attribute searchIsOver : Boolean {
            doc /* A layout meets the bar with at most 2 crossings (TBR), a later one meets it and is better than the first, or no arrangement is left to try. */
        }
        first start then modeler.pressAutoLayout;
        succession flow autoLayout of ContextInterfaces::UserAction from modeler.pressAutoLayout to shell.askLayout {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow layoutRequest of InnerDiagramWebview::LayoutRequest from shell.askLayout to layout.placeNodes {
            @Via { interfaceName = "layoutCalls"; }
        }
        first layout.chooseStrategy then layout.placeNodes;
        succession flow routingRequest of InnerDiagramWebview::RoutingRequest from layout.placeNodes to routing.routeTheLines {
            @Via { interfaceName = "layoutRoutingCalls"; }
        }
        succession flow routedLines of InnerDiagramWebview::LineRoutes from routing.routeTheLines to layout.takeTurns {
            @Via { interfaceName = "layoutRoutingCalls"; }
        }
        succession flow simplerLines of InnerDiagramWebview::LineRoutes from layout.takeTurns to routing.measureBar {
            @Via { interfaceName = "layoutRoutingCalls"; }
        }
        first routing.measureBar then isItGoodEnough;
        decide isItGoodEnough;
        if searchIsOver then layout.pickLayout;
        else layout.chooseStrategy;
        first layout.pickLayout then layout.carryHandRoutes;
        succession flow layoutResult of InnerDiagramWebview::LayoutResult from layout.carryHandRoutes to shell.sendResult {
            @Via { interfaceName = "layoutCalls"; }
        }
        succession flow layoutEdit of InterfacesL1::DiagramIntent from shell.sendResult to diagramState.keepLayout {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow arranged of ContextInterfaces::ScreenUpdate from shell.sendResult to modeler.seeDiagram {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeDiagram then done;
        first diagramState.keepLayout then done;
    }
    #OperationalActivity use case def ArrangeLayoutGroups {
        doc /* The modeler selects nodes and chooses Group for Layout or Set Layout Strategy, and only those groups are arranged again; the rest of the diagram stays where it is. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : ArrangeLayoutGroupsFlow;
    }
    #UserFlow action def ArrangeLayoutGroupsFlow {
        doc /* The extension changes the groups in the diagram document, which never touches the model, and the page lays out only the groups that changed. */
        part modeler : Context::Modeler {
            perform action chooseGroup {
                doc /* The modeler selects nodes and runs Group for Layout, which asks nothing and arranges the group as a row; the arrangement is changed by a second command, Set Group Layout, which takes the same route. */
            }
            perform action seeGroup {
                doc /* The modeler sees the group outlined and arranged; the tab is marked as changed. */
            }
        }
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
            perform action keepHandRoutes : FnDiagramWebview::Placement::KeepHandRoutes {
                doc /* A line the user routed by hand is carried along with its nodes and keeps its mark; one that cannot be kept is drawn again. */
            }
            perform action sendLayout : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the new positions as one edit. */
            }
        }
        first start then modeler.chooseGroup;
        succession flow groupCommand of ContextInterfaces::UserAction from modeler.chooseGroup to host.manageGroups {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first host.manageGroups then host.editGroups;
        first host.editGroups then host.buildView;
        succession flow viewModel of InterfacesL1::DiagramToDraw from host.buildView to page.redraw {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.redraw then page.replaceGroups;
        first page.replaceGroups then page.arrangeGroup;
        first page.arrangeGroup then page.keepHandRoutes;
        first page.keepHandRoutes then page.sendLayout;
        succession flow layoutResult of InterfacesL1::DiagramIntent from page.sendLayout to host.keepLayout {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow groupedNodes of ContextInterfaces::ScreenUpdate from page.sendLayout to modeler.seeGroup {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeGroup then done;
        first host.keepLayout then done;
    }
    #OperationalActivity use case def DrillDown {
        doc /* The modeler clicks the mark on a node, or runs Open Inside, and the diagram of what is inside the element opens with a path that leads back up. With several diagrams the modeler chooses; with none and something inside, a new unsaved one is made; with nothing inside the modeler is told. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : DrillDownFlow;
    }
    #UserFlow action def DrillDownFlow {
        doc /* The page sends Open Inside, the extension finds the diagrams rooted at the element (or its definition) and opens one, asks which when there are several, makes one when something is inside but nothing is drawn, or says that nothing is inside; the page shows the path. */
        part modeler : Context::Modeler {
            perform action clickMark {
                doc /* The modeler clicks the small mark on a node, or runs Open Inside on the selected node. */
            }
            perform action chooseDiagram {
                doc /* With several diagrams the modeler picks one in a list, or picks New diagram and a kind, or dismisses the list. */
            }
            perform action seeResult {
                doc /* The modeler sees the inside diagram with its path, or the message "Nothing is inside" or "This diagram already shows the inside". */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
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
        attribute nothingInside : Boolean;
        attribute severalDiagrams : Boolean;
        attribute oneDiagram : Boolean;
        attribute existingPicked : Boolean;
        attribute newPicked : Boolean;
        first start then modeler.clickMark;
        succession flow openInside of ContextInterfaces::UserAction from modeler.clickMark to page.sendOpenInside {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow openInsideIntent of InterfacesL1::DiagramIntent from page.sendOpenInside to host.takeOpenInside {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.takeOpenInside then host.findInside;
        first host.findInside then whatIsInside;
        decide whatIsInside;
        if nothingInside then modeler.seeResult;
        if severalDiagrams then modeler.chooseDiagram;
        if oneDiagram then host.openDiagram;
        else host.makeDiagram;
        flow nothingInsideNotice of ContextInterfaces::ScreenUpdate from host.findInside to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        flow diagramList of ContextInterfaces::ScreenUpdate from host.findInside to modeler.chooseDiagram {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.chooseDiagram then pickedDiagram;
        decide pickedDiagram;
        if existingPicked then host.openDiagram;
        if newPicked then host.makeDiagram;
        else modeler.seeResult;
        flow pickExisting of ContextInterfaces::UserAction from modeler.chooseDiagram to host.openDiagram {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        flow pickNew of ContextInterfaces::UserAction from modeler.chooseDiagram to host.makeDiagram {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first host.makeDiagram then host.openDiagram;
        first host.openDiagram then host.sendPath;
        succession flow pathAndMarks of InterfacesL1::DiagramToDraw from host.sendPath to page.showPath {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow insideDiagram of ContextInterfaces::ScreenUpdate from page.showPath to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
    }
    #OperationalActivity use case def GoUpFromInside {
        doc /* The modeler presses Go Up in a diagram that was opened from another, and returns to that diagram with the node he came from selected. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : GoUpFromInsideFlow;
    }
    #UserFlow action def GoUpFromInsideFlow {
        doc /* The page sends Go Up, the extension finds where the tab came from (or the diagrams that show the owner of the root element, and asks which when there are several) and opens it with the node selected; the page shows the path again. */
        part modeler : Context::Modeler {
            perform action pressGoUp {
                doc /* The modeler presses Go Up in the path strip, or runs Go Up. */
            }
            perform action chooseParent {
                doc /* The modeler picks one of the diagrams, or dismisses the list. */
            }
            perform action seeResult {
                doc /* The modeler sees the parent diagram with the node selected, or the message that this diagram has no parent. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action sendGoUp : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends Go Up. */
            }
            perform action showPath : FnDiagramWebview::PanelContent::ShowDrillDownPath {
                doc /* The page shows the path of the parent. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action findParent : FnExtensionHostDiagram::DiagramEditing::RememberDrillDownOrigin {
                doc /* The extension looks up the origin remembered for this tab: the diagram and the node it was opened from; without one it looks for the diagrams above this one. */
            }
            perform action askWhichParent : FnExtensionHostDiagram::DiagramEditing::NavigateDrillDown {
                doc /* With several parents the extension shows a list of them. */
            }
            perform action openParent : FnExtensionHostDiagram::DiagramEditing::NavigateDrillDown {
                doc /* The extension shows the parent diagram, with the node selected, or opens it first. */
            }
            perform action sendPath : FnExtensionHostDiagram::DiagramEditing::SendDrillDownState {
                doc /* The extension tells the page the path of the parent diagram. */
            }
        }
        attribute oneParent : Boolean;
        attribute severalParents : Boolean;
        attribute parentPicked : Boolean;
        first start then modeler.pressGoUp;
        succession flow goUp of ContextInterfaces::UserAction from modeler.pressGoUp to page.sendGoUp {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow goUpIntent of InterfacesL1::DiagramIntent from page.sendGoUp to host.findParent {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.findParent then hasParent;
        decide hasParent;
        if oneParent then host.openParent;
        if severalParents then host.askWhichParent;
        else modeler.seeResult;
        flow noParent of ContextInterfaces::ScreenUpdate from host.findParent to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow parentList of ContextInterfaces::ScreenUpdate from host.askWhichParent to modeler.chooseParent {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.chooseParent then pickedParent;
        decide pickedParent;
        if parentPicked then host.openParent;
        else done;
        first host.openParent then host.sendPath;
        succession flow pathAndMarks of InterfacesL1::DiagramToDraw from host.sendPath to page.showPath {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow parentDiagram of ContextInterfaces::ScreenUpdate from page.showPath to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
    }
    #OperationalActivity use case def BuildDiagramList {
        doc /* One command builds every diagram of the list diagrams.toml: each file is created or brought up to date, laid out and written, and a summary names the diagrams that miss the bar. The build goes through the list one diagram after the other. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        actor agent : Context::AiAgent;
        perform action steps : BuildDiagramListFlow;
    }
    #UserFlow action def BuildDiagramListFlow {
        doc /* The extension runs the build tool; the server and the core plan which files to write; for each diagram the extension writes the file and has the page lay it out in a hidden panel when the diagram is closed; a diagram open with unsaved changes (also one whose file was deleted) is skipped and reported, a listed file deleted under an open editor without changes is written again, and the build goes on with the next. */
        part modeler : Context::Modeler {
            perform action runCommand {
                doc /* The modeler runs SysML: Build Diagrams (an agent calls sysml_build_diagrams; the command line runs sysml diagrams build). */
            }
            perform action seeSummary {
                doc /* The modeler reads the summary and, with failures, picks a failed diagram to open. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action startBuild : FnExtensionHostDiagram::DiagramEditing::BuildDiagramsCommand {
                doc /* The extension asks which project, with several, and calls the tool for the whole list, with progress. */
            }
            perform action sendToolCall : FnExtensionHost::Server::SendToolCallToServer {
                doc /* The extension sends the call to the server as a sysml/tool request over its language client, with the text of the unsaved diagrams. */
            }
            perform action writeFiles : FnExtensionHostDiagram::Agent::BuildDiagramsForAgent {
                doc /* For each diagram the extension writes its file (a file deleted under an open editor without changes is written again); a diagram that is open with unsaved changes is skipped and reported, and the build goes on with the next one, or ends when it was the last. */
            }
            perform action writeLayout : FnExtensionHostDiagram::DiagramEditing::WriteDiagramFile {
                doc /* The extension writes the laid-out diagram to its file, and goes on with the next diagram of the list. */
            }
            perform action showSummary : FnExtensionHostDiagram::DiagramEditing::BuildDiagramsCommand {
                doc /* After the last diagram the extension shows the summary with a note of the lines routed by hand that were kept or drawn again, writes the details to its output channel and offers the diagrams that failed. */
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
                doc /* The page lays the diagram out as Auto-layout does (turns taken out of the lines, lines the user routed by hand carried along) and measures the result; a closed diagram is laid out in a hidden panel. */
            }
        }
        attribute editorHasUnsavedChanges : Boolean;
        attribute moreDiagramsInList : Boolean;
        first start then modeler.runCommand;
        succession flow buildCommand of ContextInterfaces::UserAction from modeler.runCommand to host.startBuild {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow toolCall of InterfacesL1::ToolCall from host.startBuild to mcp.routeCall {
            @Via { interfaceName = "agentToolHosting"; }
        }
        succession flow routedCall of InterfacesL1::ToolCall from mcp.routeCall to host.sendToolCall {
            @Via { interfaceName = "agentToolHosting"; }
        }
        succession flow sysmlTool of InterfacesL1::LspMessage from host.sendToolCall to server.takeBuild {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow listRequest of InterfacesL1::CoreRequest from server.takeBuild to core.planFiles {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow filePlan of InterfacesL1::CoreResult from core.planFiles to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow buildPlan of InterfacesL1::LspReply from server.sendPlan to host.writeFiles {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.writeFiles then diagramHasUnsavedEdits;
        decide diagramHasUnsavedEdits;
        if editorHasUnsavedChanges then moreDiagrams;
        else page.layOut;
        flow viewModel of InterfacesL1::DiagramToDraw from host.writeFiles to page.layOut {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow layoutResult of InterfacesL1::DiagramIntent from page.layOut to host.writeLayout {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.writeLayout then moreDiagrams;
        decide moreDiagrams;
        if moreDiagramsInList then host.writeFiles;
        else host.showSummary;
        succession flow summary of ContextInterfaces::ScreenUpdate from host.showSummary to modeler.seeSummary {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeSummary then done;
    }
    part def BuildDiagramListSequence {
        doc /* The messages of Build Diagrams, in order: the call is routed to the server, the core plans the files, and for each diagram the extension writes the file and the page lays it out. */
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
        message viewModel of InterfacesL1::DiagramToDraw from host to page {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        message layoutResult of InterfacesL1::DiagramIntent from page to host {
            @Via { interfaceName = "diagramPageMessages"; }
        }
    }
    #OperationalActivity use case def EditByKeyboardAlone {
        doc /* A modeler who cannot or does not want to use the pointer moves, resizes, connects and nests nodes with keys alone, and hears what each step did. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : EditByKeyboardAloneFlow;
    }
    #UserFlow action def EditByKeyboardAloneFlow {
        doc /* The page turns keys into actions through one key map and says what Tab reached; a letter then enters a mode that replaces dragging, and the edit it ends in is the same one a drag sends. A model edit is put in words by the host, a layout edit by the page itself. */
        part modeler : Context::Modeler {
            perform action pressKey {
                doc /* The modeler presses a key: Tab to reach a node, a letter for a mode, the arrow keys, Enter to finish. */
            }
            perform action hear {
                doc /* The modeler hears the result with a screen reader and sees the diagram change. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action resolveKey : FnDiagramWebview::Keys::ResolveKeyAction {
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
                doc /* The page says it in a hidden live region without moving focus: the words of the host, or its own prepared text for a layout edit. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action editModel : FnExtensionHostDiagram::DiagramEditing::EditModelFromDiagram {
                doc /* A connection or a nesting is a model edit: it goes the way of Edit Model From Diagram and is saved at once. */
            }
            perform action sayResult : FnExtensionHostDiagram::DiagramEditing::AnnounceEditResult {
                doc /* The extension tells the page in words what the model edit did. */
            }
            perform action editLayout : FnExtensionHostDiagram::State::EditDiagramLayout {
                doc /* A move or a resize changes only the layout; the host answers that the edit was applied. */
            }
        }
        attribute editChangesTheModel : Boolean;
        first start then modeler.pressKey;
        succession flow key of ContextInterfaces::UserAction from modeler.pressKey to page.resolveKey {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first page.resolveKey then page.sayFocus;
        first page.sayFocus then page.enterMode;
        first page.enterMode then page.sendEdit;
        first page.sendEdit then changesModel;
        decide changesModel;
        if editChangesTheModel then host.editModel;
        else host.editLayout;
        flow modelIntent of InterfacesL1::DiagramIntent from page.sendEdit to host.editModel {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        flow layoutIntent of InterfacesL1::DiagramIntent from page.sendEdit to host.editLayout {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.editModel then host.sayResult;
        succession flow announcement of InterfacesL1::DiagramToDraw from host.sayResult to page.speak {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow editApplied of InterfacesL1::DiagramToDraw from host.editLayout to page.speak {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow spokenResult of ContextInterfaces::ScreenUpdate from page.speak to modeler.hear {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.hear then done;
    }
    #OperationalActivity use case def KeepDiagramEditsWhenFileChangesOnDisk {
        doc /* A diagram file changes on disk (a pull, an agent, a script) while it is open. A diagram without unsaved changes follows the file; one with unsaved changes keeps them and warns, and the next save asks what to do. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : KeepDiagramEditsWhenFileChangesOnDiskFlow;
    }
    #UserFlow action def KeepDiagramEditsWhenFileChangesOnDiskFlow {
        doc /* The file watcher tells the editor, the state decides by the unsaved count whether the diagram may be reloaded, and a reload is checked against the model and drawn again. */
        part modeler : Context::Modeler {
            perform action seeResult {
                doc /* The modeler sees the diagram as the file has it, or his own unsaved diagram with a warning that the file changed. */
            }
        }
        part panel : ExtensionHostDiagramStructure::DiagramEditorPanel {
            perform action watchFile : FnExtensionHostDiagram::DiagramEditing::ReloadDiagramOnDiskChange {
                doc /* The open editor watches the file of its own diagram and takes the change; the watcher of the diagram list only serves the index. */
            }
            perform action reloadFile : FnExtensionHostDiagram::DiagramEditing::ReloadDiagramOnDiskChange {
                doc /* A clean diagram is read again from the file; a file that comes back as it was after a deletion receives the model edits made meanwhile. */
            }
            perform action warnUser : FnExtensionHostDiagram::DiagramEditing::ReloadDiagramOnDiskChange {
                doc /* A diagram with unsaved changes is kept as it is and the user is warned once; the next save asks to overwrite or revert. */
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
        first start then panel.watchFile;
        succession flow diagramQuery of InnerExtensionHostDiagram::DiagramSnapshot from panel.watchFile to diagramState.checkDirty {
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
        succession flow reloadedText of InnerExtensionHostDiagram::LayoutEdit from panel.reloadFile to diagramState.reconcile {
            @Via { interfaceName = "panelStateCalls"; }
        }
        succession flow reconciled of InnerExtensionHostDiagram::ViewModelRequest from diagramState.reconcile to views.buildView {
            @Via { interfaceName = "stateViewModelCalls"; }
        }
        succession flow warning of ContextInterfaces::ScreenUpdate from panel.warnUser to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow reloaded of ContextInterfaces::ScreenUpdate from views.buildView to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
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
                doc /* Take the nodes and lines the edit added or dropped into the open diagram, without its layout. When the diagram file was moved, the change is written to the file at its new path; when it was deleted, the change waits in memory and is written when the file comes back. */
            }
            perform action recordUndo : FnExtensionHostDiagram::DiagramEditing::RecordDiagramUndoStep {
                doc /* Make text and diagram one undo step. */
            }
            perform action buildView : FnExtensionHostDiagram::ViewModel::BuildViewModel {
                doc /* Compute the view model of the diagram again. */
            }
        }
        first modelEditing.writeFiles then modelEditing.bringAlong;
        succession flow diagramChange of InnerExtensionHost::DiagramChange from modelEditing.bringAlong to diagramEditor.followChange {
            @Via { interfaceName = "diagramChangeForcing"; }
        }
        first diagramEditor.followChange then diagramEditor.recordUndo;
        first diagramEditor.recordUndo then diagramEditor.buildView;
    }
}

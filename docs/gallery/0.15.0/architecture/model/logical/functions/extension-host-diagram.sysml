package FnExtensionHostDiagram {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import InnerExtensionHostDiagram::*;
    doc /* The functions of the diagram editor of ExtensionHost, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package DiagramEditing {
        doc /* Functions of DiagramEditorPanel and DiagramCommands about diagram editing: opening, intents, model and layout edits, saving, undo, navigation, commands. */
        #SystemFunction action def OpenDiagramEditor {
            doc /* Open a diagram file in the custom editor: read it, resolve it against the model, and send the page its first view model. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async openCustomDocument"; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async resolveCustomEditor"; }
            out item diagramViewModel : InterfacesL1::DiagramToDraw;
        }
        #SystemFunction action def TimeDiagramOpen {
            doc /* Split the time of an open into phases (read, resolved, page ready, drawn) and write them to the log; the server time of the diagram is asked from the server only to be logged. */
            @Code { glob = "src/diagram/open-phases.ts"; }
        }
        #SystemFunction action def ReloadDiagramOnDiskChange {
            doc /* Watch the file of an open diagram and reload it when it changes on disk, or warn when unsaved changes would be overwritten. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "const onDisk = async"; }
            out item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def HandleWebviewIntent {
            doc /* Take a message from the page (a layout edit, a selection, a navigation, a request to save) and apply it to the document or pass it on. Rows dropped from the Model tree arrive as the handles of the rows (the user holds Shift for the drop), and the tree says which elements they are; a drop of anything else, or of an element that is not in the diagram's project, adds nothing and says why. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private onMessage("; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "dropTreeRows"; }
            in item diagramIntent : InterfacesL1::DiagramIntent;
        }
        #SystemFunction action def CheckPageIntent {
            doc /* Check the shape of a model intent from the page, which is untrusted input, before it reaches the model. */
            @Code { glob = "src/diagram/intent-check.ts"; }
            in item diagramIntent : InterfacesL1::DiagramIntent;
        }
        #SystemFunction action def EditModelFromDiagram {
            doc /* Turn a gesture on the diagram into a model edit that is saved at once: add, connect, relate, reconnect, nest, rename, set properties, set a transition, a state action or a direction. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private async onModelIntent"; }
            in item diagramIntent : InterfacesL1::DiagramIntent;
        }
        #SystemFunction action def DeleteDiagramSelectionFromModel {
            doc /* Delete the selected elements from the model, after showing what depends on them when asked. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async deleteSelectionFromModel"; }
        }
        #SystemFunction action def DuplicateDiagramSelection {
            doc /* Duplicate the selected elements in the model and show the copies. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async duplicateSelection"; }
        }
        #SystemFunction action def RejectStaleEdit {
            doc /* Drop an edit made on a render of an earlier load, tell the user it was not applied and draw again. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "dropped an edit from generation"; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "droppedModelEdits++"; }
        }
        #SystemFunction action def ApplyNodeCommand {
            doc /* Apply a command on the selected nodes in the open diagram: ask for what it needs through a picker, then make one layout edit, one model edit or one change of the selection, and say what it did. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async nodeCommand("; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async userNodeCommand("; }
            in item panelRequest : PanelRequest;
            out item layoutEdit : LayoutEdit;
        }
        #SystemFunction action def StyleDiagramNodes {
            doc /* Ask for and apply the style of selected nodes and the frame, banner and legend text of a diagram, as layout edits. */
            @Code { glob = "src/diagram/style-commands.ts"; }
            out item layoutEdit : LayoutEdit;
        }
        #SystemFunction action def ControlNodeVisibility {
            doc /* Hide, fade, pin, filter, expose a package, display paths between nodes, switch icons and inherited members, and select nodes of the same kind or owner, as layout edits. */
            @Code { glob = "src/diagram/visibility-commands.ts"; }
            out item layoutEdit : LayoutEdit;
        }
        #SystemFunction action def ManageLayoutGroups {
            doc /* Group for Layout, Add to Group, Remove from Group, Ungroup, Rename Group, Set Group Layout and Set Layout Strategy: plan the new groups and hand one change to the editor, which lays the changed groups out in one undo step. */
            @Code { glob = "src/diagram/group-commands.ts"; }
            out item layoutEdit : LayoutEdit;
        }
        #SystemFunction action def CopyPasteDiagramNodes {
            doc /* Copy nodes and lines as references, never as model text, and paste them into any open diagram as a layout edit. */
            @Code { glob = "src/diagram/clipboard.ts"; }
            out item layoutEdit : LayoutEdit;
        }
        #SystemFunction action def ToggleLegendAndSwimlanes {
            doc /* Switch the legend and, in an Action Flow view, the swimlanes on or off as a style edit of the diagram. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "toggleLegend(doc"; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "toggleSwimlanes(doc"; }
            out item layoutEdit : LayoutEdit;
        }
        #SystemFunction action def ManageDiagramAspects {
            doc /* Save the style of the diagram as a named aspect, apply one, clear the active one or delete one. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async aspectCommand"; }
            out item layoutEdit : LayoutEdit;
        }
        #SystemFunction action def RelinkUnresolvedEntry {
            doc /* Let the user pick a new element for a diagram entry whose element is gone and link the entry to it. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async relinkInteractive"; }
            out item layoutEdit : LayoutEdit;
        }
        #SystemFunction action def NameNewElement {
            doc /* Choose a default name for an element made from the palette that no member of the owner already has. */
            @Code { glob = "src/diagram/naming.ts"; }
        }
        #SystemFunction action def KeepOpenFieldDraft {
            doc /* Keep the edit that an open name or description field of the page would make, as the page reports it at every change, and make it when the tab is closed, so that the typed text is not lost; an edit that is no longer possible is refused with a warning. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private async saveDraft("; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "p.draft = m.intent"; }
        }
        #SystemFunction action def WriteModelEditToDiagramFile {
            doc /* Write what a model edit changes in an open diagram to its file at once, without the unsaved layout. When the file was moved or renamed the edit follows it; when it was deleted the file is not made again, and the edit is kept and written if the file comes back as it was. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async forceOpen("; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private async followMove("; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private async writeOwed("; }
        }
        #SystemFunction action def SaveDiagram {
            doc /* Save the layout and style of a diagram on request: read the file on disk, refuse a diagram that does not parse, write the file in one piece when it is as the editor last saw it, and leave a changed file to the question of what to do. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async saveCustomDocument("; }
            in item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def ChooseOnSaveConflict {
            doc /* Ask what to do when the file changed on disk since the diagram was opened or last saved: Overwrite the file with this diagram, Revert to the file on disk and drop the unsaved changes, or dismiss the question, which cancels the save and keeps the changes. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "Revert to file on disk"; }
            in item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def SaveNewDiagram {
            doc /* Give a diagram from New Diagram its file at the first save: ask for another name when a file of that name exists, never replace a file made by something else in the meantime, and open the diagram under its new name. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private async saveNew("; }
            in item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def WriteDiagramFile {
            doc /* Write a diagram file so that a reader never sees an empty or partial file, and create a new file only when none exists. */
            @Code { glob = "src/diagram/{write-file,write-uri}.ts"; }
            in item diagramDocumentContent : DiagramDocumentContent;
        }
        #SystemFunction action def RevertDiagram {
            doc /* Reload an open diagram from disk and drop its unsaved changes. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async revertCustomDocument"; }
            out item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def BackUpDiagram {
            doc /* Keep a backup of unsaved diagram text for VS Code, so that a closed window restores it. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async backupCustomDocument"; }
            in item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def RecordDiagramUndoStep {
            doc /* Make each user edit one step of the undo stack of VS Code, together with the model edit it made, and mark the diagram as changed. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "  edit(doc: SysmlDiagramDocument, next: FileDoc"; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "recordModelEdit(uri"; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private fireEdit("; }
            in item layoutEdit : LayoutEdit;
        }
        #SystemFunction action def NavigateDiagramHistory {
            doc /* Go Back and Go Forward through the diagrams opened in one editor group. */
            @Code { glob = "src/diagram/nav-history.ts"; }
        }
        #SystemFunction action def SendDrillDownState {
            doc /* Tell the page which nodes have a diagram of their own, the path of the open diagram and the rows of the Properties panel for the selection, after each change. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private async sendInside("; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private async sendRelations("; }
            out item diagramViewModel : InterfacesL1::DiagramToDraw;
        }
        #SystemFunction action def RememberDrillDownOrigin {
            doc /* Remember where each tab came from when Open Inside opened it, so that Go Up returns there, and follow the renames of diagrams. */
            @Code { glob = "src/diagram/origins.ts"; }
        }
        #SystemFunction action def ReadSettledDiagramFile {
            doc /* Read a diagram file again after a moment when its text is empty or does not parse, because a write may be in progress. */
            @Code { glob = "src/diagram/read-settled.ts"; }
        }
        #SystemFunction action def IndexDiagramFiles {
            doc /* Keep an index of the diagram files of the workspace and which element each shows, parsed once and kept current. */
            @Code { glob = "src/diagram/diagram-index.ts"; }
        }
        #SystemFunction action def FollowSelectionIntoTree {
            doc /* Let a selection in a diagram select the same element in the Model tree only when the tree is showing, and the other way into open diagrams. The newest selection of the user wins: a reveal in the tree that is answered late, is tried again or is never answered does not replace it. */
            @Code { glob = "src/diagram/selection-follow.ts"; }
        }
        #SystemFunction action def SaveDiagramAsImage {
            doc /* Save the diagram as a PNG or SVG file, or copy it as an image, in the light export theme or the editor look. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async saveImage("; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async copyImage("; }
        }
        #SystemFunction action def AnnounceEditResult {
            doc /* Tell the page in words what a model edit or a command did, so that a screen reader says it. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private sayDone("; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private async sayCommand("; }
            out item announcementText : InterfacesL1::AnnouncementText;
        }
        #SystemFunction action def StoreDrawnCrossings {
            doc /* Keep the line crossings and the readability bar that the page last measured, for the lint and the agent tools. */
            @Code { glob = "src/diagram/crossing-store.ts"; }
            in item drawnMeasures : DrawnMeasures;
        }
        #SystemFunction action def RememberPanelChoices {
            doc /* Keep the sizes and hiding of the palette and the Properties panel for the user and send them to every open diagram. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "panelViews?.save(m.view)"; }
        }
        #SystemFunction action def ShowTutorHighlight {
            doc /* Ask the page to dim itself and spotlight a node or element with a callout, for the tutor that the agent drives. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "async highlight(uri"; }
        }
        #SystemFunction action def RedrawOpenDiagrams {
            doc /* Draw the open diagrams again after the model, the settings or the documents change, and drop the entries whose element was deleted. */
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private scheduleRefresh("; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private rerender("; }
            @Code { glob = "src/diagram/diagram-editor.ts"; place = "private async dropVanished"; }
            in item viewModelRequest : ViewModelRequest;
            out item diagramViewModel : InterfacesL1::DiagramToDraw;
        }
        #SystemFunction action def CreateNewDiagram {
            doc /* Make a diagram for a chosen element and kind (SysML: New Diagram), with a valid file name that is free. */
            @Code { glob = "src/diagram/commands.ts"; symbol = "newDiagram"; }
            @Code { glob = "src/diagram/commands.ts"; symbol = "createAndOpen"; }
            @Code { glob = "src/diagram/new-diagram.ts"; }
        }
        #SystemFunction action def BuildDiagramsCommand {
            doc /* Create and lay out all diagrams of the list with progress and a summary (SysML: Build Diagrams); the line that no further check is needed does not by itself offer the details. */
            @Code { glob = "src/diagram/build-command.ts"; }
            in item buildInput : BuildInput;
            out item buildAnswer : BuildAnswer;
        }
        #SystemFunction action def RunDiagramMenuCommand {
            doc /* Register and run the diagram commands of the menus and the command palette that act on the selected nodes (Show or Hide Parts and Ports, Display Related Elements, style, hide, fade, pin, filter, groups, copy and paste), in the active diagram or in the one the Diagram Outline shows. */
            @Code { glob = "src/diagram/commands.ts"; symbol = "registerDiagramCommands"; }
            @Code { glob = "src/diagram/commands.ts"; place = "NODE_COMMANDS.map"; }
            out item panelRequest : PanelRequest;
        }
        #SystemFunction action def NavigateDrillDown {
            doc /* Open Inside and Go Up from the tree, the page or the command palette, with the origin of each tab remembered. */
            @Code { glob = "src/diagram/commands.ts"; symbol = "openInside"; }
            @Code { glob = "src/diagram/commands.ts"; symbol = "goUp"; }
        }
        #SystemFunction action def ShowInDiagram {
            doc /* Show an element in the diagrams that hold it and list where an element is shown (Show in Diagram, Shown In). */
            @Code { glob = "src/diagram/commands.ts"; symbol = "showInDiagram"; }
            @Code { glob = "src/diagram/commands.ts"; symbol = "shownInList"; }
            in item elementQuery : ElementQuery;
            out item diagramHits : DiagramHits;
        }
        #SystemFunction action def AddElementsToDiagram {
            doc /* Add the elements chosen in the tree to the open diagram as a layout edit (Add to Diagram). */
            @Code { glob = "src/diagram/commands.ts"; symbol = "addToActiveDiagram"; }
            out item layoutEdit : LayoutEdit;
        }
        #SystemFunction action def RunDiagramPageCommand {
            doc /* Pass a command that the page runs (Auto-layout, align, arrange, snap, helper lines, focus, zoom detail, palette, properties, shortcuts) to the active diagram. */
            @Code { glob = "src/diagram/commands.ts"; place = "sysml.diagram.autoLayout"; }
            @Code { glob = "src/diagram/commands.ts"; place = "ALIGN_COMMANDS.map"; }
            in item pageCommand : PageCommand;
        }
        #SystemFunction action def WatchDiagramFiles {
            doc /* Watch the diagram files of the workspace and tell the editor and the index when one is created, changed or deleted. */
            @Code { glob = "src/diagram/commands.ts"; place = "export class DiagramFiles"; }
        }
    }

    package State {
        doc /* Functions of DiagramState about state: the open document, reconciling, pure edits and lookups. */
        #SystemFunction action def ReconcileDiagramWithModel {
            doc /* Re-link entries, detect renames and mark unresolved entries after a model change. */
            @Code { glob = "src/diagram/reconcile.ts"; }
            in item diagramDocumentContent : DiagramDocumentContent;
            out item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def ResolveDiagramEntries {
            doc /* Find the model element that each entry of a diagram stands for, and the lines to draw between them. A diagram finds an element by its name, so the file of the diagram's own project comes before a file of a dependency with the same name, and adding the dependency's element is refused (shadowedBy); a file of another project is named in the sources by its manifest name and the path in it (workspaceSourceMapper), also in files older than that. A verify statement of a verification case counts as the case's, and the ends of a line are resolved as sysml check resolves them. */
            @Code { glob = "src/diagram/{resolve,relations}.ts"; }
            @Code { glob = "src/diagram/source-mapper.ts"; }
            in item diagramDocumentContent : DiagramDocumentContent;
            out item resolvedDiagram : InterfacesL1::ResolvedDiagram;
        }
        #SystemFunction action def EditDiagramLayout {
            doc /* Change position, size, route, style or visibility of nodes in the open document, as pure edits that never touch the model. */
            @Code { glob = "src/diagram/edits.ts"; }
            in item layoutEdit : LayoutEdit;
            out item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def ApplyStyleAndVisibility {
            doc /* Keep hidden compartments, the legend, named aspects, hide, fade and pin flags, the exposed package and the view options in the diagram file. */
            @Code { glob = "src/diagram/{style,visibility}.ts"; }
            in item layoutEdit : LayoutEdit;
            out item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def EditLayoutGroups {
            doc /* Make a group of selected nodes, add to and remove from a group, nest, dissolve, rename and set its arrangement; groups are view data and the model is not touched. */
            @Code { glob = "src/diagram/groups.ts"; }
            in item layoutEdit : LayoutEdit;
            out item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def ShowAndHideRelatedElements {
            doc /* Show or hide the parts and ports of a node and pull related elements into the diagram, as layout edits; an element that the project's own element of the same name would replace is left out and the user is told. */
            @Code { glob = "src/diagram/related.ts"; }
            in item layoutEdit : LayoutEdit;
            out item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def CreateDiagramFromModel {
            doc /* Build a diagram document for a root element and add elements to it, with the lines between the elements that were asked for wherever their statements are owned, and the statements that were named; a requirements view leaves out connections and interfaces, and a line between ends that fall on one node is not drawn. In an Action Flow view the steps that part usages owned (or inherited) by the root perform belong to the frame of the root, with its start, done and control nodes, and a step added later goes into the node of its nearest shown owning action, else into the frame; the steps of a part the root does not own stay outside it. */
            @Code { glob = "src/diagram/create.ts"; symbol = "createDiagram"; }
            @Code { glob = "src/diagram/create.ts"; symbol = "addElements"; }
            @Code { glob = "src/diagram/create.ts"; symbol = "performedSteps"; }
            @Code { glob = "src/diagram/create.ts"; place = "function stepParent"; }
            out item diagramDocumentContent : DiagramDocumentContent;
        }
        #SystemFunction action def FindDiagramsInside {
            doc /* Find which diagrams are inside an element, the path and the parent of a diagram, and the remembered origin of a drill-down. */
            @Code { glob = "src/diagram/inside.ts"; }
            out item diagramHits : DiagramHits;
        }
        #SystemFunction action def FindWhereElementIsShown {
            doc /* Find the diagrams and tables that show an element. */
            @Code { glob = "src/diagram/shown-in.ts"; }
            in item elementQuery : ElementQuery;
            out item diagramHits : DiagramHits;
        }
        #SystemFunction action def ListNodeRelations {
            doc /* List what is inside a node, what it is connected to and which flows it has, for the Properties panel. */
            @Code { glob = "src/diagram/connections.ts"; }
        }
        #SystemFunction action def TrackDiagramDirtyState {
            doc /* Count edits and say whether the diagram is clean, dirty or saved; decide how a save and an outside change are handled (write, conflict, reload, ignore). */
            @Code { glob = "src/diagram/session.ts"; place = "export class DiagramState"; }
            @Code { glob = "src/diagram/session.ts"; symbol = "noteExternalChange"; }
            @Code { glob = "src/diagram/session.ts"; symbol = "decideSave"; }
            out item diagramSnapshot : DiagramSnapshot;
        }
        #SystemFunction action def FollowPlannedModelChange {
            doc /* Take the nodes and lines that a planned model edit added or dropped into an open diagram, without its layout. */
            @Code { glob = "src/diagram/planned-change.ts"; }
            in item diagramDocumentContent : DiagramDocumentContent;
            out item followedDocument : DiagramDocumentContent;
        }
        #SystemFunction action def DeriveAllocationLines {
            doc /* Draw each allocation record as a derived line, as the Rust core does; the pattern of a record may hold brace lists, several patterns separated by ; and patterns with a leading ! that leave files out. */
            @Code { glob = "src/diagram/allocation-lines.ts"; }
            in item diagramDocumentContent : DiagramDocumentContent;
        }
        #SystemFunction action def ReportSwimlanes {
            doc /* Decide whether an Action Flow view has lanes by default and list its lanes in an answer. */
            @Code { glob = "src/diagram/lanes.ts"; }
        }
    }

    package ViewModel {
        doc /* Functions of DiagramViewModel about the view model, the lane plan, the outline and the palette. */
        #SystemFunction action def BuildViewModel {
            doc /* Compute nodes, lines, compartments and lanes from a diagram document and the model. Every type is written by its last name, with the owner before it only where two types of the diagram end alike (the model text, the tooltip and the Properties keep the whole name); a parameter drawn as a pin is not listed again in the items compartment; a succession flow is a line of its own kind; a transition that is drawn as a line is not listed again in the transitions compartment, a reply of a sequence is told from a request by the order of the calls it answers, and the types in the actions of a state are written by their last name. */
            @Code { glob = "src/diagram/view-model.ts"; symbol = "buildViewModel"; }
            @Code { glob = "src/diagram/view-model.ts"; symbol = "repliesOf"; }
            @Code { glob = "src/diagram/type-names.ts"; }
            in item viewModelRequest : ViewModelRequest;
            out item diagramViewModel : InterfacesL1::DiagramToDraw;
        }
        #SystemFunction action def AddressUnnamedRows {
            doc /* Give a compartment row whose element has no name (the entry, do and exit actions of a state, and its transitions) an address by which it can be selected, and find its element again; the address of a statement that changed leads to nothing, never to another statement. */
            @Code { glob = "src/diagram/row-address.ts"; symbol = "rowAddress"; }
            @Code { glob = "src/diagram/row-address.ts"; symbol = "elementOfRowAddress"; }
        }
        #SystemFunction action def OrderPageAndHostSelections {
            doc /* Decide who selected last, the diagram page or the extension (the tree, the outline, a command): each side counts its own selections and says with every message how many of the other's it had seen, so that a select of the extension sent before it knew of the newest click of the user does not replace that click. */
            @Code { glob = "src/diagram/selection-turns.ts"; }
        }
        #SystemFunction action def SayWhatLayoutDidToHandRoutes {
            doc /* Tell the user, and the agent in the answer of sysml_layout_diagram, how many lines routed by hand an Auto Layout kept and how many it drew again because their routes no longer fit, and what the kept lines cost in crossings. */
            @Code { glob = "src/diagram/layout-routes.ts"; symbol = "routesSaid"; }
        }
        #SystemFunction action def PlanSwimlanes {
            doc /* Decide each action's lane and the order of lanes and nodes; successions, flows, succession flows, messages and transitions give the order. */
            @Code { glob = "src/diagram/lane-plan.ts"; }
            in item viewModelRequest : ViewModelRequest;
        }
        #SystemFunction action def BuildDiagramOutline {
            doc /* Write the diagram as nested text for screen readers and the Diagram Outline view. */
            @Code { glob = "src/diagram/outline.ts"; }
            in item diagramViewModel : InterfacesL1::DiagramToDraw;
        }
        #SystemFunction action def ListPaletteKinds {
            doc /* Say which element kinds and connection tools a diagram kind can create. */
            @Code { glob = "src/diagram/{palette,authoring}.ts"; }
        }
        #SystemFunction action def SpeakDiagramItems {
            doc /* Say what an item is and what an edit did in short text for people, the kind and the name first. */
            @Code { glob = "src/diagram/spoken.ts"; }
            out item announcementText : InterfacesL1::AnnouncementText;
        }
        #SystemFunction action def KeepOrDropStoredRoute {
            doc /* Decide whether a stored line route still joins its two end boxes: the page then keeps it or draws the line again, and the answers for agents mark it stale. Three separate checks decide a stale line: this one for the end boxes, the check after a hand edit in the page (EditRouteByHand: the route leaves the frame or runs through a node) and the Rust diagram check on saved files (stale-route). */
            @Code { glob = "src/diagram/route-fit.ts"; }
        }
    }

    package Agent {
        doc /* Functions of DiagramAgentService about the diagram tools of agents. */
        #SystemFunction action def ServeAgentDiagramCall {
            doc /* Give the agent tools the diagram service of the open editor: list, read, write, render and look at the editor state. The diagram tools that write, the images and the editor context are answered here; sysml_diagram_check and the reads of saved files are answered by the Rust server. */
            @Code { glob = "src/diagram/agent-service.ts"; place = "export class VsCodeDiagramService"; }
            @Code { glob = "src/diagram/agent-service.ts"; place = "private async gone("; }
            in item agentDiagramRequest : AgentDiagramRequest;
            out item agentDiagramAnswer : AgentDiagramAnswer;
        }
        #SystemFunction action def ListDiagramsForAgent {
            doc /* Answer sysml_list_diagrams in the extension: the diagram files of the workspace within a cap, without a file that was deleted while an editor still holds it. Calls that come through the tool router go to the Rust server, so this handler is not reached by them. */
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; place = "const listDiagrams"; }
        }
        #SystemFunction action def ReadDiagramForAgent {
            doc /* Answer sysml_read_diagram here only when the call asks for an image or the diagram is open with unsaved state; the Rust server reads the saved files for the other calls. */
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; place = "const readDiagram"; }
            out item agentDiagramAnswer : AgentDiagramAnswer;
        }
        #SystemFunction action def CreateDiagramForAgent {
            doc /* Answer sysml_create_diagram: make a diagram for an element and kind; the file name is not one that an open diagram has, even one without a file, and a file deleted under an open editor is written again unless the editor holds unsaved changes. */
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; place = "const createDiagramTool"; }
        }
        #SystemFunction action def ChangeDiagramContentForAgent {
            doc /* Answer sysml_add_to_diagram and sysml_remove_from_diagram: add elements and lines to a diagram or take them out. */
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; place = "const addToDiagram"; }
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; place = "const removeFromDiagram"; }
        }
        #SystemFunction action def LayoutDiagramForAgent {
            doc /* Answer sysml_layout_diagram: lay a diagram out through the page and say how readable the result is; a diagram whose file is gone is answered as not existing, and the answer says when an open editor still holds unsaved changes. */
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; place = "const layoutDiagram"; }
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; symbol = "layoutVerdict"; }
        }
        #SystemFunction action def ApplyDiagramViewForAgent {
            doc /* Answer sysml_apply_diagram_aspect, sysml_show_hide_diagram_members and sysml_diagram_view: change the style, the members shown and the view options of a diagram. */
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; place = "const applyDiagramAspect"; }
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; place = "const showHideMembers"; }
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; place = "const diagramView"; }
        }
        #SystemFunction action def ReadEditorContextTool {
            doc /* Answer sysml_get_editor_context: the open diagrams, the selection and what the user sees. */
            @Code { glob = "src/diagram/agent/diagram-tools.ts"; place = "const getEditorContext"; }
        }
        #SystemFunction action def BuildDiagramsForAgent {
            doc /* Write the files of a build, lay out and save each diagram that needs it, skip a diagram open with unsaved changes, write again a listed file that was deleted under an open editor without changes (and refuse where the editor holds changes), and answer one line for each diagram that is not ok (a count of crossings on the lines as drawn is marked drawn); a build with no FAIL and no diagram open with unsaved changes ends with the line that no further check is needed. */
            @Code { glob = "src/diagram/build-diagrams.ts"; }
            in item buildInput : BuildInput;
            out item buildAnswer : BuildAnswer;
        }
        #SystemFunction action def DescribeDiagramForAgent {
            doc /* Give a bounded description of a diagram with its lanes and nodes; a stored route that no longer joins its end boxes is marked stale by the same rule as in the page (KeepOrDropStoredRoute), where a line to a pin may end up to half a pin outside its action (staleRoutes). */
            @Code { glob = "src/diagram/describe.ts"; }
            out item agentDiagramAnswer : AgentDiagramAnswer;
        }
        #SystemFunction action def RenderDiagramImage {
            doc /* Render a diagram image through the page, one at a time with a bounded queue and within a size cap. */
            @Code { glob = "src/diagram/agent-guards.ts"; }
            @Code { glob = "src/diagram/agent-service.ts"; place = "async renderImage("; }
            out item agentDiagramAnswer : AgentDiagramAnswer;
        }
        #SystemFunction action def RunGestureForAgent {
            doc /* Run a gesture that the agent drives and fail when the editor dropped its model edit for a stale generation. */
            @Code { glob = "src/diagram/gesture-drop.ts"; }
        }
    }

    package Lint {
        doc /* Functions of DiagramLint about the diagram linter and the Problems view. */
        #SystemFunction action def LintDiagram {
            doc /* List size, idle lifeline and routing warnings of a diagram, and a warning when the diagram shows the project's own element of a name that a dependency listed in its sources declares too (shadowed-element). */
            @Code { glob = "src/diagram/lint.ts"; }
            in item crossingMeasures : CrossingMeasures;
        }
        #SystemFunction action def PublishDiagramProblems {
            doc /* Show diagram problems in the Problems view for the saved diagram files, on a schedule. */
            @Code { glob = "src/diagnostics/diagram-publisher.ts"; }
        }
        #SystemFunction action def PlanLintRuns {
            doc /* Decide when the linter may read the index and which files to lint again after a change. */
            @Code { glob = "src/diagnostics/lint-plan.ts"; }
        }
    }
}

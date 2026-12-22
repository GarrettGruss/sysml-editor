package ExtensionHostDiagramStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnExtensionHostDiagram::*;
    doc /* The parts of ExtensionHost (Diagram): its components and, below them, the leaf components that own the code. */

    #Component part def DiagramEditor {
        doc /* The host side of the diagram editor. */
        part diagramEditorPanel : DiagramEditorPanel;
        part diagramState : DiagramState;
        part diagramViewModel : DiagramViewModel;
        part diagramAgentService : DiagramAgentService;
        part diagramLint : DiagramLint;
    }

    #Leaf part def DiagramEditorPanel {
        doc /* The custom editor for .sysmld files: owns documents and the messages with the page, the diagram commands, the clipboard, drill-down, undo and the file watcher, and writes files atomically. */
        @Owns { glob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
        perform action openDiagramEditor : DiagramEditing::OpenDiagramEditor;
        perform action handleWebviewIntent : DiagramEditing::HandleWebviewIntent;
        perform action saveDiagram : DiagramEditing::SaveDiagram;
        perform action createNewDiagram : DiagramEditing::CreateNewDiagram;
        perform action buildDiagramsCommand : DiagramEditing::BuildDiagramsCommand;
        perform action runDiagramMenuCommand : DiagramEditing::RunDiagramMenuCommand;
        perform action copyPasteDiagramNodes : DiagramEditing::CopyPasteDiagramNodes;
        perform action navigateDrillDown : DiagramEditing::NavigateDrillDown;
        perform action showInDiagram : DiagramEditing::ShowInDiagram;
    }

    #Leaf part def DiagramState {
        doc /* The state behind one open diagram: parsed content, edit history and dirty flag, reconciling with the model, layout-only edits (style, visibility, groups, related elements), creation from the model and lookup of what is inside or shown where. */
        @Owns { glob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
        perform action reconcileDiagramWithModel : State::ReconcileDiagramWithModel;
        perform action editDiagramLayout : State::EditDiagramLayout;
        perform action createDiagramFromModel : State::CreateDiagramFromModel;
        perform action findDiagramsInside : State::FindDiagramsInside;
        perform action trackDiagramDirtyState : State::TrackDiagramDirtyState;
    }

    #Leaf part def DiagramViewModel {
        doc /* Computes the plain-JSON view model the page draws and defines the messages between host and page, the lane plan, the spoken text, the outline and the palette. */
        @Owns { glob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
        perform action buildViewModel : ViewModel::BuildViewModel;
        perform action planSwimlanes : ViewModel::PlanSwimlanes;
        perform action buildDiagramOutline : ViewModel::BuildDiagramOutline;
        perform action listPaletteKinds : ViewModel::ListPaletteKinds;
    }

    #Leaf part def DiagramAgentService {
        doc /* The diagram service for agent tools in the open editor: the render queue, the image size cap, descriptions of diagrams and the build steps. */
        @Owns { glob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
        @Owns { glob = "src/diagram/agent/**"; }
        perform action serveAgentDiagramCall : Agent::ServeAgentDiagramCall;
        perform action describeDiagramForAgent : Agent::DescribeDiagramForAgent;
        perform action renderDiagramImage : Agent::RenderDiagramImage;
    }

    #Leaf part def DiagramLint {
        doc /* Warns about diagrams that are too large or have idle lifelines and publishes diagram problems to the Problems view. */
        @Owns { glob = "src/diagnostics/**"; }
        @Owns { glob = "src/diagram/lint.ts"; }
        perform action lintDiagram : Lint::LintDiagram;
        perform action publishDiagramProblems : Lint::PublishDiagramProblems;
    }
}

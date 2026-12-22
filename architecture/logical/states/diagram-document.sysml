package StateDiagramDocument {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The states of a diagram document that is open in the editor, and what moves it from one state to another. */
    item def UserEdit {
        doc /* A change the modeler makes to the diagram: a move, a style, a group, or a node or line added or removed. */
    }
    item def UndoToSavedPoint {
        doc /* Undo or redo that brings the edit count back to the count of the last save. */
    }
    item def SaveRequest {
        doc /* The modeler saves the diagram, with the save key, the toolbar or the Save command. */
    }
    item def DiskChangeWhileDirty {
        doc /* The file changes on disk while the diagram holds unsaved changes: a pull, an agent or a script wrote it. */
    }
    item def DiskChangeWhileClean {
        doc /* The file changes on disk while the diagram has no unsaved changes. */
    }
    item def OverwriteChoice {
        doc /* In the conflict prompt of a save, the modeler chooses to overwrite the file with this diagram. */
    }
    item def RevertChoice {
        doc /* The modeler chooses to revert: drop the unsaved changes and show the file on disk. */
    }
    state def DiagramDocumentLifecycle {
        doc /* The life of one open diagram document. Layout and style changes are held in memory and reach the file only on a save; a model edit made from the diagram never saves them. An outside change to the file never overwrites unsaved changes. */
        entry action opening : FnExtensionHostDiagram::DiagramEditing::OpenDiagramEditor;
        state clean {
            doc /* The diagram equals its file: just opened, reloaded from disk or reverted, or undone back to the last save. */
        }
        state dirty {
            doc /* The diagram has changes that are not in the file. VS Code keeps a backup of them, so that a closed window restores them. */
            do action backUp : FnExtensionHostDiagram::DiagramEditing::BackUpDiagram;
            do action counting : FnExtensionHostDiagram::State::TrackDiagramDirtyState;
        }
        state saved {
            doc /* The diagram was just written in one piece. It stays here until the next edit; it is as clean as a clean diagram, and says that this session saved it. */
            entry action writing : FnExtensionHostDiagram::DiagramEditing::WriteDiagramFile;
        }
        state stale {
            doc /* The file on disk changed while the diagram had unsaved changes. The editor keeps both, warns the user once and decides at the next save. */
            entry action warning : FnExtensionHostDiagram::DiagramEditing::ReloadDiagramOnDiskChange;
        }
        transition firstEdit first clean accept UserEdit then dirty;
        transition editAfterSave first saved accept UserEdit then dirty;
        transition undoToSave first dirty accept UndoToSavedPoint then clean;
        transition save first dirty accept SaveRequest then saved;
        transition reloadFile first clean accept DiskChangeWhileClean then clean;
        transition reloadAfterSave first saved accept DiskChangeWhileClean then clean;
        transition outsideChange first dirty accept DiskChangeWhileDirty then stale;
        transition overwrite first stale accept OverwriteChoice then saved;
        transition revert first stale accept RevertChoice then clean;
        transition keepEditing first stale accept UserEdit then stale;
    }
}

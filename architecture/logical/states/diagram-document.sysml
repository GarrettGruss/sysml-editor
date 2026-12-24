package StateDiagramDocument {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The states of a diagram document that is open in the editor, and what moves it from one state to another. */
    item def FileOpened {
        doc /* The modeler opens an existing diagram file. */
    }
    item def BackupOpened {
        doc /* VS Code opens a diagram from the backup of unsaved text that a closed window left. */
    }
    item def NewDiagramRequested {
        doc /* The modeler makes a diagram with New Diagram, which has no file yet. */
    }
    item def UserEdit {
        doc /* A change the modeler makes to the diagram: a move, a style, a group, or a node or line added or removed. */
    }
    item def UndoToSavedPoint {
        doc /* Undo or redo that brings the edit count back to the count of the last save, or of the file as it was opened. */
    }
    item def UndoEdit {
        doc /* Undo of an edit after a save: the text is no longer the saved one. */
    }
    item def SaveRequest {
        doc /* The modeler saves the diagram, with the save key, the toolbar or the Save command. */
    }
    item def RevertFile {
        doc /* The modeler runs File, Revert File on the diagram: the unsaved changes are dropped and the file on disk is shown. */
    }
    item def DiskChangeWhileDirty {
        doc /* The file changes on disk while the diagram holds unsaved changes: a pull, an agent or a script wrote it. */
    }
    item def DiskChangeWhileClean {
        doc /* The file changes on disk while the diagram has no unsaved changes. */
    }
    item def OverwriteChoice {
        doc /* In the question of a save, the modeler chooses to overwrite the file with this diagram. */
    }
    item def RevertChoice {
        doc /* The modeler chooses to revert: drop the unsaved changes and show the file on disk. */
    }
    item def DismissChoice {
        doc /* The modeler dismisses the question: the save is cancelled and the unsaved changes stay. */
    }
    state def DiagramDocumentLifecycle {
        doc /* The life of one open diagram document. Layout and style changes are held in memory and reach the file only on a save; a model edit made from the diagram never saves them. A model edit never makes a deleted diagram file again: it waits in memory and is written when the file comes back as it was. A change of the file on disk never overwrites unsaved changes: the document then waits in the state changedOnDisk (the stale state of the case; in the code it is the flag conflicted of a dirty document) until the user decides. */
        entry; then opening;
        state opening {
            doc /* The document is being made: read from the file, restored from a backup, or built by New Diagram. */
            do action opening : FnExtensionHostDiagram::DiagramEditing::OpenDiagramEditor;
        }
        state newDiagram {
            doc /* A diagram from New Diagram, with no file yet. It is not marked unsaved until it is edited, or a model edit forces a node into it; VS Code keeps a backup of it. Revert puts back the text that New Diagram made, and the diagram stays new; it does not look for a file. */
            entry action making : FnExtensionHostDiagram::DiagramEditing::CreateNewDiagram;
        }
        state unreadable {
            doc /* The file is not a valid diagram file: damaged JSON, an unsupported version, or a version 2 file that the editor cannot open yet. The document opens with its problems and no drawing; a save is refused with the message to open the file as text, and nothing is written. When the file on disk is valid again, the document reads it and is clean. */
        }
        state clean {
            doc /* The diagram equals its file: just opened, reloaded from disk or reverted. A diagram undone back to the edit count of its last save is shown here too: it is unmarked, even when the file on disk has other text since. */
        }
        state dirty {
            doc /* The diagram has changes that are not in the file. VS Code keeps a backup of them, so that a closed window restores them. */
            do action backUp : FnExtensionHostDiagram::DiagramEditing::BackUpDiagram;
            do action counting : FnExtensionHostDiagram::State::TrackDiagramDirtyState;
        }
        state saved {
            doc /* The diagram was just written in one piece. It is as clean as a clean diagram and says that this session saved it; an undo or a new edit makes it dirty again. */
            entry action writing : FnExtensionHostDiagram::DiagramEditing::WriteDiagramFile;
        }
        state changedOnDisk {
            doc /* The file on disk changed while the diagram had unsaved changes (the stale state). The editor keeps both and warns the user once, on the change itself (not again at each edit); at the next save it asks: Overwrite, Revert, or dismiss, which cancels the save and keeps this state. */
        }
        transition fileOpened first opening accept FileOpened then clean;
        transition backupOpened first opening accept BackupOpened then dirty;
        transition newOpened first opening accept NewDiagramRequested then newDiagram;
        transition damagedOpened first opening accept FileOpenedNotValid then unreadable;
        transition saveRefused first unreadable accept SaveRequest then unreadable;
        transition repaired first unreadable accept DiskChangeWhileClean then clean;
        transition revertNew first newDiagram accept RevertFile then newDiagram;
        transition editNew first newDiagram accept UserEdit then newDiagram;
        transition firstSave first newDiagram accept SaveRequest then saved;
        transition firstEdit first clean accept UserEdit then dirty;
        transition editAfterSave first saved accept UserEdit then dirty;
        transition undoAfterSave first saved accept UndoEdit then dirty;
        transition undoToSave first dirty accept UndoToSavedPoint then clean;
        transition revertDirty first dirty accept RevertFile then clean;
        transition save first dirty accept SaveRequest then saved;
        transition reloadClean first clean accept DiskChangeWhileClean then clean;
        transition reloadSaved first saved accept DiskChangeWhileClean then clean;
        transition outsideChange first dirty accept DiskChangeWhileDirty do action warning : FnExtensionHostDiagram::DiagramEditing::ReloadDiagramOnDiskChange then changedOnDisk;
        transition keepEditing first changedOnDisk accept UserEdit then changedOnDisk;
        transition undoBackToSaved first changedOnDisk accept UndoToSavedPoint then clean;
        transition overwrite first changedOnDisk accept OverwriteChoice then saved;
        transition revert first changedOnDisk accept RevertChoice then clean;
        transition dismissSave first changedOnDisk accept DismissChoice then changedOnDisk;
        transition askOnSave first changedOnDisk accept SaveRequest do action asking : FnExtensionHostDiagram::DiagramEditing::ChooseOnSaveConflict then changedOnDisk;
    }
}

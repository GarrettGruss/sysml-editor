package InnerWebViewer {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces below WebViewer: between the viewer page and the code that reads its data, and between the gallery scripts that write the data and the viewer that reads it. */

    item def ViewerAddress {
        doc /* The address of the page, which names a case, a diagram and an item of it, with the history step that holds how the reader came to the diagram. */
    }
    item def DiagramLevels {
        doc /* Where a diagram sits among the others of a case: the diagrams inside a node, the path of owners above it and the diagram to go up to. */
    }
    item def ViewerDataFormat {
        doc /* The format of the viewer data files: its version number and the way the details of a node or line are worked out from a view model. */
    }

    port def ViewerDataAccessPort {
        doc /* The calling end of ViewerDataAccess: the page sends an address and receives the data and levels it names. */
        out item viewerAddress : ViewerAddress;
        in item viewerData : ViewerCaseFiles;
        in item diagramLevels : DiagramLevels;
    }
    interface def ViewerDataAccess {
        doc /* The page reads the manifest, diagrams and details of a case and works out the levels of a diagram from them, and keeps its address and history in step. */
        end caller : ViewerDataAccessPort;
        end provider : ~ViewerDataAccessPort;
        flow of ViewerAddress from caller.viewerAddress to provider.viewerAddress;
        flow of ViewerCaseFiles from provider.viewerData to caller.viewerData;
        flow of DiagramLevels from provider.diagramLevels to caller.diagramLevels;
    }

    port def ViewerDataFilesPort {
        doc /* The calling end of ViewerDataFiles: the gallery scripts write the data files and take the format from the viewer. */
        out item viewerData : ViewerCaseFiles;
        in item viewerDataFormat : ViewerDataFormat;
    }
    interface def ViewerDataFiles {
        doc /* The export script writes the files in the format that the viewer's data code states, so the page can read them. */
        end caller : ViewerDataFilesPort;
        end provider : ~ViewerDataFilesPort;
        flow of ViewerCaseFiles from caller.viewerData to provider.viewerData;
        flow of ViewerDataFormat from provider.viewerDataFormat to caller.viewerDataFormat;
    }
}

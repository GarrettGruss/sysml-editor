package FnWebViewer {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of WebViewer, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Viewer {
        doc /* Functions of ViewerPage about viewer. */
        #SystemFunction action def ViewDiagramReadOnly {
            doc /* Draw a diagram with the editor's layout and drawing code and let the user pan, zoom and select. */
        }
        #SystemFunction action def ShowElementDetails {
            doc /* Show the details of the selected element as text. */
        }
    }

    package Data {
        doc /* Functions of ViewerData about data. */
        #SystemFunction action def LoadViewerData {
            doc /* Read the manifest and the data files of a case. */
        }
        #SystemFunction action def NavigateViewerLevels {
            doc /* Open inside, go up and keep the path and history in the address. */
        }
    }

    package Build {
        doc /* Functions of GalleryBuild about build. */
        #SystemFunction action def ExportViewerData {
            doc /* Write the files the viewer reads from a model and its diagrams. */
        }
        #SystemFunction action def BuildGallery {
            doc /* Build the gallery pages, diagram images and indexes of a version. */
        }
        #SystemFunction action def AddCaseToGallery {
            doc /* Add a case to an existing gallery. */
        }
    }
}

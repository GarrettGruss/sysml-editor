package WebViewerStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnWebViewer::*;
    doc /* The parts of WebViewer: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def WebViewer {
        doc /* The published gallery: a read-only diagram viewer page that runs in a browser without VS Code, and the scripts that build the gallery from a model and publish it. */
        part viewerUi : ViewerUi;
        part gallery : Gallery;
        port viewerDataExport : ViewerDataExportPort;
        port viewerPreviewResolution : ViewerPreviewResolutionPort;
        port viewerDrawing : ViewerDrawingPort;
        port viewerPageBundle : ~ViewerPageBundlePort;
        port galleryPublishing : ~GalleryPublishingPort;
        port galleryBrowsing : ~GalleryBrowsingPort;
        port githubWebViewer : GitHubServicesPort;
    }

    #Component part def ViewerUi {
        doc /* The viewer page. */
        part viewerPage : ViewerPage;
        part viewerData : ViewerData;
    }

    #Leaf part def ViewerPage {
        doc /* The page: the drawing with pan and zoom, the details panel, the outline beside the drawing and selection of a node or line. */
        @Owns { glob = "src/webview/viewer/{main,details,outline,select,view}.ts"; }
        @Owns { glob = "src/webview/viewer/{viewer.css,index.html,viewer-vars.css}"; }
        perform action viewDiagramReadOnly : Viewer::ViewDiagramReadOnly;
        perform action showElementDetails : Viewer::ShowElementDetails;
    }

    #Leaf part def ViewerData {
        doc /* The data the page reads, where it lives, the addresses and history, and what Open Inside, Go Up and the path do. */
        @Owns { glob = "src/webview/viewer/{data,load,levels,router}.ts"; }
        perform action loadViewerData : Data::LoadViewerData;
        perform action navigateViewerLevels : Data::NavigateViewerLevels;
    }

    #Component part def Gallery {
        doc /* Building the published pages. */
        part galleryBuild : GalleryBuild;
    }

    #Leaf part def GalleryBuild {
        doc /* The scripts that export a model's diagrams and details as viewer data and build and extend the gallery. */
        @Owns { glob = "scripts/{gallery-add,gallery-build,gallery-lib,gallery-viewer,viewer-data}.ts"; }
        perform action exportViewerData : Build::ExportViewerData;
        perform action buildGallery : Build::BuildGallery;
        perform action addCaseToGallery : Build::AddCaseToGallery;
    }
}

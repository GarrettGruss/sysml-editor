package WebViewerStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerWebViewer::*;
    private import FnWebViewer::*;
    doc /* The parts of WebViewer: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def WebViewer {
        doc /* The published gallery of acceptance results, which holds the report, the generated document and the diagrams of each acceptance run by version: a read-only diagram viewer page that runs in a browser without VS Code, and the scripts that write its data and build the gallery pages. */
        part viewerUi : ViewerUi;
        part gallery : Gallery;
        port viewerModelReading : ViewerModelReadingPort;
        port viewerPreviewResolution : ViewerPreviewResolutionPort;
        port viewerDrawing : ViewerDrawingPort;
        port viewerPageBundle : ~ViewerPageBundlePort;
        port galleryPublishing : ~GalleryPublishingPort;
        port galleryBrowsing : ~GalleryBrowsingPort;
        port pagesHosting : PagesHostingPort;
        port commandLineInvocation : CommandLineInvocationPort;
        port galleryAdding : ~GalleryAddingPort;
        bind commandLineInvocation = gallery.commandLineInvocation;
        bind galleryAdding = gallery.galleryAdding;
        bind viewerModelReading = gallery.viewerModelReading;
        bind viewerPreviewResolution = gallery.viewerPreviewResolution;
        bind viewerDrawing = viewerUi.viewerDrawing;
        bind viewerPageBundle = viewerUi.viewerPageBundle;
        bind galleryPublishing = gallery.galleryPublishing;
        bind galleryBrowsing = viewerUi.galleryBrowsing;
        bind pagesHosting = viewerUi.pagesHosting;
        interface viewerDataFiles : ViewerDataFiles connect gallery.viewerDataFiles to viewerUi.viewerDataFiles;
    }

    #Component part def ViewerUi {
        doc /* The viewer page and the code that reads the data it shows. */
        part viewerPage : ViewerPage;
        part viewerData : ViewerData;
        port viewerDrawing : ViewerDrawingPort;
        port viewerPageBundle : ~ViewerPageBundlePort;
        port galleryBrowsing : ~GalleryBrowsingPort;
        port pagesHosting : PagesHostingPort;
        port viewerDataFiles : ~ViewerDataFilesPort;
        bind viewerDrawing = viewerPage.viewerDrawing;
        bind viewerPageBundle = viewerPage.viewerPageBundle;
        bind galleryBrowsing = viewerPage.galleryBrowsing;
        bind pagesHosting = viewerData.pagesHosting;
        bind viewerDataFiles = viewerData.viewerDataFiles;
        interface viewerDataAccess : ViewerDataAccess connect viewerPage.viewerDataAccess to viewerData.viewerDataAccess;
    }

    #Leaf part def ViewerPage {
        doc /* The page: the drawing with pan and zoom, the details panel, the outline beside the drawing, the list of diagrams, search, and the choice of a level to open. */
        @Owns { glob = "src/webview/viewer/{main,details,outline,select,view}.ts"; }
        @Owns { glob = "src/webview/viewer/{viewer.css,index.html,viewer-vars.css}"; }
        port viewerDrawing : ViewerDrawingPort;
        port viewerPageBundle : ~ViewerPageBundlePort;
        port galleryBrowsing : ~GalleryBrowsingPort;
        port viewerDataAccess : ViewerDataAccessPort;
        perform action viewDiagramReadOnly : Viewer::ViewDiagramReadOnly;
        perform action panAndZoomViewer : Viewer::PanAndZoomViewer;
        perform action selectViewerItem : Viewer::SelectViewerItem;
        perform action showElementDetails : Viewer::ShowElementDetails;
        perform action listDiagramOutline : Viewer::ListDiagramOutline;
        perform action findInViewer : Viewer::FindInViewer;
        perform action listCaseDiagrams : Viewer::ListCaseDiagrams;
        perform action openViewerLevel : Viewer::OpenViewerLevel;
        perform action changeViewerOptions : Viewer::ChangeViewerOptions;
    }

    #Leaf part def ViewerData {
        doc /* The data the page reads and where it lives, the addresses and history, what Open Inside, Go Up and the path do, and the format of the data files. */
        @Owns { glob = "src/webview/viewer/{data,load,levels,router}.ts"; }
        port pagesHosting : PagesHostingPort;
        port viewerDataAccess : ~ViewerDataAccessPort;
        port viewerDataFiles : ~ViewerDataFilesPort;
        perform action loadViewerData : Data::LoadViewerData;
        perform action navigateViewerLevels : Data::NavigateViewerLevels;
        perform action resolveViewerAddress : Data::ResolveViewerAddress;
        perform action defineViewerDataFormat : Data::DefineViewerDataFormat;
    }

    #Component part def Gallery {
        doc /* Building the viewer data and the published pages. */
        part galleryBuild : GalleryBuild;
        port viewerModelReading : ViewerModelReadingPort;
        port viewerPreviewResolution : ViewerPreviewResolutionPort;
        port galleryPublishing : ~GalleryPublishingPort;
        port viewerDataFiles : ViewerDataFilesPort;
        port commandLineInvocation : CommandLineInvocationPort;
        port galleryAdding : ~GalleryAddingPort;
        bind commandLineInvocation = galleryBuild.commandLineInvocation;
        bind galleryAdding = galleryBuild.galleryAdding;
        bind viewerModelReading = galleryBuild.viewerModelReading;
        bind viewerPreviewResolution = galleryBuild.viewerPreviewResolution;
        bind galleryPublishing = galleryBuild.galleryPublishing;
        bind viewerDataFiles = galleryBuild.viewerDataFiles;
    }

    #Leaf part def GalleryBuild {
        doc /* The scripts that export a model's diagrams and details as viewer data and build and extend the gallery. */
        @Owns { glob = "scripts/{gallery-add,gallery-build,gallery-lib,viewer-data}.ts"; }
        port viewerModelReading : ViewerModelReadingPort;
        port viewerPreviewResolution : ViewerPreviewResolutionPort;
        port galleryPublishing : ~GalleryPublishingPort;
        port viewerDataFiles : ViewerDataFilesPort;
        port commandLineInvocation : CommandLineInvocationPort;
        port galleryAdding : ~GalleryAddingPort;
        perform action exportViewerData : Build::ExportViewerData;
        perform action buildGallery : Build::BuildGallery;
        perform action addCaseToGallery : Build::AddCaseToGallery;
    }
}

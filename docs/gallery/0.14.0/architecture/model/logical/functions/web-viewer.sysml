package FnWebViewer {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import InnerWebViewer::*;
    doc /* The functions of WebViewer, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Viewer {
        doc /* Functions of ViewerPage: what the reader sees and does on the page. */
        #SystemFunction action def ViewDiagramReadOnly {
            doc /* Draw a diagram with the editor's layout and drawing code and let the reader pan, zoom and select. */
            @Code { glob = "src/webview/viewer/main.ts"; place = "async function open(): Promise<void>"; }
            @Code { glob = "src/webview/viewer/main.ts"; place = "async function draw(vm: ViewModel"; }
            @Code { glob = "src/webview/viewer/main.ts"; place = "function wire(): void"; }
            out item diagramViewModel : DiagramToDraw;
            in item drawnDiagram : DrawnDiagram;
        }
        #SystemFunction action def PanAndZoomViewer {
            doc /* Move and scale the drawing by the wheel, the arrow, plus, minus and zero keys, buttons and two-finger pinch, and fit the whole diagram in the window. */
            @Code { glob = "src/webview/viewer/view.ts"; }
        }
        #SystemFunction action def SelectViewerItem {
            doc /* Select a node or a line by click or key, bring it into view and say what it is, with its two ends for a line. */
            @Code { glob = "src/webview/viewer/select.ts"; }
        }
        #SystemFunction action def ShowElementDetails {
            doc /* Show the details of the selected element as text. */
            @Code { glob = "src/webview/viewer/details.ts"; }
            in item viewerData : ViewerCaseFiles;
        }
        #SystemFunction action def ListDiagramOutline {
            doc /* List the nodes and lines of the open diagram as buttons beside the drawing, so it can be read and chosen without the picture. */
            @Code { glob = "src/webview/viewer/outline.ts"; }
        }
        #SystemFunction action def FindInViewer {
            doc /* Find nodes by their label, step to the next or previous match and say how many there are. */
            @Code { glob = "src/webview/viewer/main.ts"; place = "function findNext(dir"; }
            @Code { glob = "src/webview/viewer/main.ts"; place = "function wireFind("; }
        }
        #SystemFunction action def ListCaseDiagrams {
            doc /* List the diagrams of the open case with their kind and mark the open one. */
            @Code { glob = "src/webview/viewer/main.ts"; place = "function renderList(m: Manifest"; }
            in item viewerData : ViewerCaseFiles;
        }
        #SystemFunction action def OpenViewerLevel {
            doc /* Open the diagram inside a node, with a chooser when there are several, go up to the diagram above, or open a level of the path strip. */
            @Code { glob = "src/webview/viewer/main.ts"; place = "function openInside(node"; }
            @Code { glob = "src/webview/viewer/main.ts"; place = "function goUp(): void"; }
            @Code { glob = "src/webview/viewer/main.ts"; place = "function openLevel(level"; }
            in item diagramLevels : DiagramLevels;
        }
        #SystemFunction action def ChangeViewerOptions {
            doc /* Switch between the light and dark theme and remember it, show less detail when zoomed out, dim everything but the selected element, and show or hide the outline. */
            @Code { glob = "src/webview/viewer/main.ts"; place = "function toggleOption(id"; }
            @Code { glob = "src/webview/viewer/main.ts"; place = "writeTheme(() => localStorage, next)"; }
            @Code { glob = "src/webview/viewer/main.ts"; place = "outline.hidden = !outline.hidden"; }
        }
    }

    package Data {
        doc /* Functions of ViewerData: where the data lives and how the page finds its way in it. */
        #SystemFunction action def LoadViewerData {
            doc /* Read the manifest, a diagram and its details from the files of a case on the page's own site. */
            @Code { glob = "src/webview/viewer/load.ts"; }
            in item viewerAddress : ViewerAddress;
            out item viewerData : ViewerCaseFiles;
        }
        #SystemFunction action def NavigateViewerLevels {
            doc /* Work out what Open Inside, Go Up and the path offer for a diagram from the levels in the manifest and the way the reader came. */
            @Code { glob = "src/webview/viewer/levels.ts"; }
            out item diagramLevels : DiagramLevels;
        }
        #SystemFunction action def ResolveViewerAddress {
            doc /* Read and write the address (case, diagram and item), add a history step when a level is opened, say when an address does not match the case, and keep the chosen theme in browser storage. */
            @Code { glob = "src/webview/viewer/router.ts"; }
            in item viewerAddress : ViewerAddress;
        }
        #SystemFunction action def DefineViewerDataFormat {
            doc /* State the format of the viewer data files and work out the details of every node and line of a view model. */
            @Code { glob = "src/webview/viewer/data.ts"; }
            out item viewerDataFormat : ViewerDataFormat;
        }
    }

    package Build {
        doc /* Functions of GalleryBuild: making the data and the pages that the viewer and the gallery publish. */
        #SystemFunction action def ExportViewerData {
            doc /* Write the files the viewer reads from a model and its diagrams: it runs the sysml binary to read the model and uses the extension's diagram code to build each view model and the levels. */
            @Code { glob = "scripts/viewer-data.ts"; }
            in item modelDocuments : ModelDocuments;
            in item resolvedDiagram : ResolvedDiagram;
            out item viewerData : ViewerCaseFiles;
        }
        #SystemFunction action def BuildGallery {
            doc /* Build the gallery pages of every version and case: the report, downloads, generated document, links to the viewer, an index and a score trend. */
            @Code { glob = "scripts/{gallery-build,gallery-lib}.ts"; }
            in item galleryRequest : GalleryRequest;
            out item galleryPages : GalleryPages;
        }
        #SystemFunction action def AddCaseToGallery {
            doc /* Copy a curated acceptance run into the gallery of a version, and refuse a run whose document has no pictures or links to pictures that are missing. */
            @Code { glob = "scripts/{gallery-add,gallery-lib}.ts"; }
        }
    }
}

package ReqWebViewer {
    private import Arch::*;
    requirement <'WVW'> WebViewerCapability {
        doc /* A read-only web page in the gallery that draws a release's diagrams in a browser, without VS Code or a language server. */
        @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'WVW-01'> ReadOnlyViewer {
            doc /* The gallery SHALL offer a page that draws a release's `.sysmld` diagrams in a browser, without VS Code and without a language server. The page SHALL offer no editing. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Read-only viewer"; }
            @Status { value = "implemented"; }
            requirement <'WVW-01.1'> ReadOnlyItem {
                doc /* WHEN a reader drags a node or presses Delete THEN the diagram does not change */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Read-only viewer: Read only"; }
            }
        }
        requirement <'WVW-02'> SameDrawingAsTheEditor {
            doc /* The viewer SHALL place nodes, lines and labels as the Markdown preview does for the same diagram and model. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Same drawing as the editor"; }
            @Status { value = "implemented"; }
            requirement <'WVW-02.1'> SamePositions {
                doc /* WHEN the viewer and the Markdown preview draw the same diagram in the same browser THEN boxes, line routes and label texts are the same */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Same drawing as the editor: Same positions"; }
            }
        }
        requirement <'WVW-03'> NavigationInADiagram {
            doc /* A reader SHALL be able to pan, zoom and fit the diagram, by pointer, by touch and by keyboard. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Navigation in a diagram"; }
            @Status { value = "implemented"; }
            requirement <'WVW-03.1'> Keyboard {
                doc /* WHEN a reader uses only the keyboard THEN panning, zooming and fitting are possible */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Navigation in a diagram: Keyboard"; }
            }
        }
        requirement <'WVW-04'> SelectionAndDetails {
            doc /* A reader SHALL be able to select a node or a line. The viewer SHALL then show its name, kind, qualified name, type, multiplicity, documentation, owner and relationships, as far as the element has them. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Selection and details"; }
            @Status { value = "implemented"; }
            requirement <'WVW-04.1'> SelectAPart {
                doc /* WHEN a reader selects a part that has documentation THEN the documentation and the part's relationships are shown */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Selection and details: Select a part"; }
            }
        }
        requirement <'WVW-05'> Find {
            doc /* A reader SHALL be able to find nodes of the open diagram by a part of their label. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Find"; }
            @Status { value = "implemented"; }
            requirement <'WVW-05.1'> TwoMatches {
                doc /* WHEN a reader searches for a text that two nodes contain THEN each can be brought into view in turn */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Find: Two matches"; }
            }
        }
        requirement <'WVW-06'> DataPreparedInAdvance {
            doc /* The data of the viewer SHALL be computed when a case is added to the gallery and published as static files. Preparing the same case twice SHALL give the same files. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Data prepared in advance"; }
            @Status { value = "implemented"; }
            requirement <'WVW-06.1'> DiagramThatCannotBeBuilt {
                doc /* WHEN a diagram file of the case cannot be read THEN the preparation fails and names the file */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Data prepared in advance: Diagram that cannot be built"; }
            }
            requirement <'WVW-06.2'> AllocationLines {
                doc /* WHEN a diagram shows both ends of an `@Allocation` record THEN the viewer draws the allocation line, as the editor does */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Data prepared in advance: Allocation lines"; }
            }
        }
        requirement <'WVW-07'> Links {
            doc /* Each diagram, and each node and line in it, SHALL have an address. Opening the address SHALL show the diagram with the item selected and in view. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Links"; }
            @Status { value = "implemented"; }
            requirement <'WVW-07.1'> SharedLink {
                doc /* WHEN a link to a node is opened in a new tab THEN its diagram opens with the node selected and its details shown */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Links: Shared link"; }
            }
        }
        requirement <'WVW-08'> BackAndForward {
            doc /* Opening another diagram SHALL add one step to the browser history. Selecting an item SHALL change the address without adding a step. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Back and Forward"; }
            @Status { value = "implemented"; }
            requirement <'WVW-08.1'> Back {
                doc /* WHEN a reader opens a diagram, selects three nodes, opens another diagram and presses Back THEN the first diagram is shown with the last selected node selected */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Back and Forward: Back"; }
            }
        }
        requirement <'WVW-09'> LinksThatDoNotMatch {
            doc /* An address that does not match the release SHALL show a message and a way to the diagrams that exist. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Links that do not match"; }
            @Status { value = "implemented"; }
            requirement <'WVW-09.1'> UnknownDiagram {
                doc /* WHEN a link names a diagram the case does not contain THEN a message and the list of the case's diagrams appear */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Links that do not match: Unknown diagram"; }
            }
        }
        requirement <'WVW-10'> OneLevelPerView {
            doc /* The viewer SHALL show one diagram at a time, mark each node that has a diagram of its own, open that diagram on Enter, and go up on Shift+Enter with the node the reader came from selected. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "One level per view"; }
            @Status { value = "implemented"; }
            requirement <'WVW-10.1'> OpenAndGoUp {
                doc /* WHEN a reader presses Enter on a marked node and then Shift+Enter THEN the inner diagram is shown, then the outer one with the node selected and in view */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "One level per view: Open and go up"; }
            }
        }
        requirement <'WVW-11'> Breadcrumb {
            doc /* The viewer SHALL show the owners of the open diagram's root, with a link for each that has a diagram. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Breadcrumb"; }
            @Status { value = "implemented"; }
            requirement <'WVW-11.1'> UsageShownThroughItsDefinition {
                doc /* WHEN a reader opens a usage that has no diagram and whose definition has one THEN the definition's diagram opens and the path shows the usage */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Breadcrumb: Usage shown through its definition"; }
            }
        }
        requirement <'WVW-12'> SeveralDiagramsOrNone {
            doc /* When an element has several diagrams the viewer SHALL let the reader choose, with the kind of each. When it has none, the viewer SHALL show its details and create nothing. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Several diagrams or none"; }
            @Status { value = "implemented"; }
            requirement <'WVW-12.1'> Several {
                doc /* WHEN a reader opens an element with two diagrams THEN both are offered with their kinds */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Several diagrams or none: Several"; }
            }
            requirement <'WVW-12.2'> None {
                doc /* WHEN a reader presses Enter on a node without a diagram THEN its details are shown */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Several diagrams or none: None"; }
            }
        }
        requirement <'WVW-13'> OutlineAsTextVersion {
            doc /* The viewer SHALL show every node and line of the open diagram as a nested text list, unresolved ones marked as unresolved. Selecting a row SHALL select the item in the drawing and bring it into view, and selecting in the drawing SHALL mark the row. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Outline as text version"; }
            @Status { value = "implemented"; }
            requirement <'WVW-13.1'> ScreenReader {
                doc /* WHEN a reader uses only the list THEN every node and every line of the diagram can be read and selected */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Outline as text version: Screen reader"; }
            }
        }
        requirement <'WVW-14'> Colours {
            doc /* The viewer SHALL be readable in light, dark and forced colours. Selection and focus SHALL not depend on colour alone. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Colours"; }
            @Status { value = "implemented"; }
            requirement <'WVW-14.1'> ForcedColours {
                doc /* WHEN the browser has forced colours on THEN text, lines and the selection use system colours and the selection has a thicker outline */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Colours: Forced colours"; }
            }
        }
        requirement <'WVW-15'> TouchTargets {
            doc /* Each control outside the drawing SHALL be at least 44 by 44 CSS pixels, and every action offered on an item in the drawing SHALL also be offered by such a control. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Touch targets"; }
            @Status { value = "implemented"; }
            requirement <'WVW-15.1'> MarkerOnASmallScreen {
                doc /* WHEN a reader on a phone selects a marked node THEN a button of at least 44 by 44 pixels opens its diagram */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Touch targets: Marker on a small screen"; }
            }
        }
        requirement <'WVW-16'> BlockedStorage {
            doc /* The viewer SHALL work when every access to browser storage fails. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Blocked storage"; }
            @Status { value = "implemented"; }
            requirement <'WVW-16.1'> StorageThrows {
                doc /* WHEN every storage access throws an error THEN diagrams, links and the theme control work */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Blocked storage: Storage throws"; }
            }
        }
        requirement <'WVW-17'> ViewerKeptWithItsRelease {
            doc /* Each release's gallery SHALL be published with the viewer it was made with, and publishing a later release SHALL not change it. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Viewer kept with its release"; }
            @Status { value = "implemented"; }
            requirement <'WVW-17.1'> LaterRelease {
                doc /* WHEN a later release is published THEN the viewer and data of the earlier release are byte-identical */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Viewer kept with its release: Later release"; }
            }
        }
        requirement <'WVW-18'> GalleriesWithoutViewerData {
            doc /* The pages of a release that has no viewer data SHALL be the same as before this change. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Galleries without viewer data"; }
            @Status { value = "implemented"; }
            requirement <'WVW-18.1'> V0130 {
                doc /* WHEN the gallery is built with the v0.13.0 case, which has no viewer data THEN its page is byte-identical to before and has no link to a viewer */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Galleries without viewer data: v0.13.0"; }
            }
        }
        requirement <'WVW-19'> SizeLimit {
            doc /* The viewer's script SHALL be at most 2 MB, and at most 600 KB when compressed with gzip. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Size limit"; }
            @Status { value = "implemented |"; }
            requirement <'WVW-19.1'> LimitExceeded {
                doc /* WHEN a change makes the script larger than the limit THEN a test fails */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "Size limit: Limit exceeded"; }
            }
        }
        requirement <'WVW-20'> NoOtherSites {
            doc /* The viewer SHALL request files only from the site it was loaded from, and SHALL run under a content security policy that forbids `eval` and other origins. */
            @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "No other sites"; }
            @Status { value = "implemented"; }
            requirement <'WVW-20.1'> RequestLog {
                doc /* WHEN the viewer loads a diagram while its requests are logged THEN every request goes to the page's own origin */
                @SpecRef { spec = "openspec/specs/web-viewer/spec.md"; title = "No other sites: Request log"; }
            }
        }
    }
    satisfy WebViewerCapability::ReadOnlyViewer by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::ReadOnlyViewer by BuildReleaseStructure::Bundling;
    satisfy WebViewerCapability::SameDrawingAsTheEditor by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::SameDrawingAsTheEditor by MarkdownPreviewStructure::PreviewScript;
    satisfy WebViewerCapability::SameDrawingAsTheEditor by DiagramWebviewStructure::AutoLayout;
    satisfy WebViewerCapability::SameDrawingAsTheEditor by DiagramWebviewStructure::Renderer;
    satisfy WebViewerCapability::NavigationInADiagram by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::NavigationInADiagram by DiagramWebviewStructure::Renderer;
    satisfy WebViewerCapability::SelectionAndDetails by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::SelectionAndDetails by WebViewerStructure::GalleryBuild;
    satisfy WebViewerCapability::Find by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::Find by DiagramWebviewStructure::Keyboard;
    satisfy WebViewerCapability::DataPreparedInAdvance by WebViewerStructure::GalleryBuild;
    satisfy WebViewerCapability::Links by WebViewerStructure::ViewerData;
    satisfy WebViewerCapability::Links by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::BackAndForward by WebViewerStructure::ViewerData;
    satisfy WebViewerCapability::BackAndForward by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::LinksThatDoNotMatch by WebViewerStructure::ViewerData;
    satisfy WebViewerCapability::LinksThatDoNotMatch by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::OneLevelPerView by WebViewerStructure::ViewerData;
    satisfy WebViewerCapability::OneLevelPerView by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::Breadcrumb by WebViewerStructure::ViewerData;
    satisfy WebViewerCapability::Breadcrumb by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::SeveralDiagramsOrNone by WebViewerStructure::ViewerData;
    satisfy WebViewerCapability::SeveralDiagramsOrNone by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::OutlineAsTextVersion by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::Colours by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::TouchTargets by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::BlockedStorage by WebViewerStructure::ViewerPage;
    satisfy WebViewerCapability::ViewerKeptWithItsRelease by BuildReleaseStructure::Bundling;
    satisfy WebViewerCapability::ViewerKeptWithItsRelease by BuildReleaseStructure::Workflows;
    satisfy WebViewerCapability::GalleriesWithoutViewerData by WebViewerStructure::GalleryBuild;
    // Proved by scripts/gallery-viewer.test.ts (size of the built bundle); the build only minifies, the check is in that test, outside the model.
    satisfy WebViewerCapability::SizeLimit by BuildReleaseStructure::Bundling;
    satisfy WebViewerCapability::NoOtherSites by WebViewerStructure::ViewerPage;
    // derived from 18 of 19 requirements (leaves of WebViewer satisfy them); not a judgement of its own
    satisfy WebViewerCapability by WebViewerStructure::WebViewer;
    // derived from 3 of 19 requirements (leaves of BuildRelease satisfy them); not a judgement of its own
    satisfy WebViewerCapability by BuildReleaseStructure::BuildRelease;
    // derived from 3 of 19 requirements (leaves of DiagramWebview satisfy them); not a judgement of its own
    satisfy WebViewerCapability by DiagramWebviewStructure::DiagramWebview;
}

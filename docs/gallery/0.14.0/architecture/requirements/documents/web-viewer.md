_Exported from package `ReqWebViewer` on 2026-12-22T23:41:18Z. A snapshot: regenerate it to refresh._

# ReqWebViewer <!-- qn: ReqWebViewer -->

1 **WVW WebViewerCapability** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability -->

A read-only web page in the gallery that draws a release's diagrams in a browser, without VS Code or a language server.

- Satisfied by: WebViewer, BuildRelease, DiagramWebview

1.1 **WVW-01 ReadOnlyViewer** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::ReadOnlyViewer -->

The gallery SHALL offer a page that draws a release's `.sysmld` diagrams in a browser, without VS Code and without a language server. The page SHALL offer no editing.

- Satisfied by: ViewerPage, Bundling

1.1.1 **WVW-01.1 ReadOnlyItem** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::ReadOnlyViewer::ReadOnlyItem -->

WHEN a reader drags a node or presses Delete THEN the diagram does not change

1.2 **WVW-02 SameDrawingAsTheEditor** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::SameDrawingAsTheEditor -->

The viewer SHALL place nodes, lines and labels as the Markdown preview does for the same diagram and model.

- Satisfied by: ViewerPage, PreviewScript, AutoLayout, Renderer

1.2.1 **WVW-02.1 SamePositions** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::SameDrawingAsTheEditor::SamePositions -->

WHEN the viewer and the Markdown preview draw the same diagram in the same browser THEN boxes, line routes and label texts are the same

1.3 **WVW-03 NavigationInADiagram** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::NavigationInADiagram -->

A reader SHALL be able to pan, zoom and fit the diagram, by pointer, by touch and by keyboard.

- Satisfied by: ViewerPage, Renderer

1.3.1 **WVW-03.1 Keyboard** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::NavigationInADiagram::Keyboard -->

WHEN a reader uses only the keyboard THEN panning, zooming and fitting are possible

1.4 **WVW-04 SelectionAndDetails** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::SelectionAndDetails -->

A reader SHALL be able to select a node or a line. The viewer SHALL then show its name, kind, qualified name, type, multiplicity, documentation, owner and relationships, as far as the element has them.

- Satisfied by: ViewerPage, GalleryBuild

1.4.1 **WVW-04.1 SelectAPart** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::SelectionAndDetails::SelectAPart -->

WHEN a reader selects a part that has documentation THEN the documentation and the part's relationships are shown

1.5 **WVW-05 Find** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::Find -->

A reader SHALL be able to find nodes of the open diagram by a part of their label.

- Satisfied by: ViewerPage, Keyboard

1.5.1 **WVW-05.1 TwoMatches** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::Find::TwoMatches -->

WHEN a reader searches for a text that two nodes contain THEN each can be brought into view in turn

1.6 **WVW-06 DataPreparedInAdvance** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::DataPreparedInAdvance -->

The data of the viewer SHALL be computed when a case is added to the gallery and published as static files. Preparing the same case twice SHALL give the same files.

- Satisfied by: GalleryBuild

1.6.1 **WVW-06.1 DiagramThatCannotBeBuilt** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::DataPreparedInAdvance::DiagramThatCannotBeBuilt -->

WHEN a diagram file of the case cannot be read THEN the preparation fails and names the file

1.6.2 **WVW-06.2 AllocationLines** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::DataPreparedInAdvance::AllocationLines -->

WHEN a diagram shows both ends of an `@Allocation` record THEN the viewer draws the allocation line, as the editor does

1.7 **WVW-07 Links** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::Links -->

Each diagram, and each node and line in it, SHALL have an address. Opening the address SHALL show the diagram with the item selected and in view.

- Satisfied by: ViewerData, ViewerPage

1.7.1 **WVW-07.1 SharedLink** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::Links::SharedLink -->

WHEN a link to a node is opened in a new tab THEN its diagram opens with the node selected and its details shown

1.8 **WVW-08 BackAndForward** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::BackAndForward -->

Opening another diagram SHALL add one step to the browser history. Selecting an item SHALL change the address without adding a step.

- Satisfied by: ViewerData, ViewerPage

1.8.1 **WVW-08.1 Back** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::BackAndForward::Back -->

WHEN a reader opens a diagram, selects three nodes, opens another diagram and presses Back THEN the first diagram is shown with the last selected node selected

1.9 **WVW-09 LinksThatDoNotMatch** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::LinksThatDoNotMatch -->

An address that does not match the release SHALL show a message and a way to the diagrams that exist.

- Satisfied by: ViewerData, ViewerPage

1.9.1 **WVW-09.1 UnknownDiagram** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::LinksThatDoNotMatch::UnknownDiagram -->

WHEN a link names a diagram the case does not contain THEN a message and the list of the case's diagrams appear

1.10 **WVW-10 OneLevelPerView** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::OneLevelPerView -->

The viewer SHALL show one diagram at a time, mark each node that has a diagram of its own, open that diagram on Enter, and go up on Shift+Enter with the node the reader came from selected.

- Satisfied by: ViewerData, ViewerPage

1.10.1 **WVW-10.1 OpenAndGoUp** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::OneLevelPerView::OpenAndGoUp -->

WHEN a reader presses Enter on a marked node and then Shift+Enter THEN the inner diagram is shown, then the outer one with the node selected and in view

1.11 **WVW-11 Breadcrumb** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::Breadcrumb -->

The viewer SHALL show the owners of the open diagram's root, with a link for each that has a diagram.

- Satisfied by: ViewerData, ViewerPage

1.11.1 **WVW-11.1 UsageShownThroughItsDefinition** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::Breadcrumb::UsageShownThroughItsDefinition -->

WHEN a reader opens a usage that has no diagram and whose definition has one THEN the definition's diagram opens and the path shows the usage

1.12 **WVW-12 SeveralDiagramsOrNone** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::SeveralDiagramsOrNone -->

When an element has several diagrams the viewer SHALL let the reader choose, with the kind of each. When it has none, the viewer SHALL show its details and create nothing.

- Satisfied by: ViewerData, ViewerPage

1.12.1 **WVW-12.1 Several** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::SeveralDiagramsOrNone::Several -->

WHEN a reader opens an element with two diagrams THEN both are offered with their kinds

1.12.2 **WVW-12.2 None** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::SeveralDiagramsOrNone::None -->

WHEN a reader presses Enter on a node without a diagram THEN its details are shown

1.13 **WVW-13 OutlineAsTextVersion** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::OutlineAsTextVersion -->

The viewer SHALL show every node and line of the open diagram as a nested text list, unresolved ones marked as unresolved. Selecting a row SHALL select the item in the drawing and bring it into view, and selecting in the drawing SHALL mark the row.

- Satisfied by: ViewerPage

1.13.1 **WVW-13.1 ScreenReader** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::OutlineAsTextVersion::ScreenReader -->

WHEN a reader uses only the list THEN every node and every line of the diagram can be read and selected

1.14 **WVW-14 Colours** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::Colours -->

The viewer SHALL be readable in light, dark and forced colours. Selection and focus SHALL not depend on colour alone.

- Satisfied by: ViewerPage

1.14.1 **WVW-14.1 ForcedColours** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::Colours::ForcedColours -->

WHEN the browser has forced colours on THEN text, lines and the selection use system colours and the selection has a thicker outline

1.15 **WVW-15 TouchTargets** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::TouchTargets -->

Each control outside the drawing SHALL be at least 44 by 44 CSS pixels, and every action offered on an item in the drawing SHALL also be offered by such a control.

- Satisfied by: ViewerPage

1.15.1 **WVW-15.1 MarkerOnASmallScreen** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::TouchTargets::MarkerOnASmallScreen -->

WHEN a reader on a phone selects a marked node THEN a button of at least 44 by 44 pixels opens its diagram

1.16 **WVW-16 BlockedStorage** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::BlockedStorage -->

The viewer SHALL work when every access to browser storage fails.

- Satisfied by: ViewerPage

1.16.1 **WVW-16.1 StorageThrows** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::BlockedStorage::StorageThrows -->

WHEN every storage access throws an error THEN diagrams, links and the theme control work

1.17 **WVW-17 ViewerKeptWithItsRelease** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::ViewerKeptWithItsRelease -->

Each release's gallery SHALL be published with the viewer it was made with, and publishing a later release SHALL not change it.

- Satisfied by: Bundling, Workflows

1.17.1 **WVW-17.1 LaterRelease** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::ViewerKeptWithItsRelease::LaterRelease -->

WHEN a later release is published THEN the viewer and data of the earlier release are byte-identical

1.18 **WVW-18 GalleriesWithoutViewerData** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::GalleriesWithoutViewerData -->

The pages of a release that has no viewer data SHALL be the same as before this change.

- Satisfied by: GalleryBuild

1.18.1 **WVW-18.1 V0130** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::GalleriesWithoutViewerData::V0130 -->

WHEN the gallery is built with the v0.13.0 case, which has no viewer data THEN its page is byte-identical to before and has no link to a viewer

1.19 **WVW-19 SizeLimit** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::SizeLimit -->

The viewer's script SHALL be at most 2 MB, and at most 600 KB when compressed with gzip.

- Satisfied by: Bundling

1.19.1 **WVW-19.1 LimitExceeded** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::SizeLimit::LimitExceeded -->

WHEN a change makes the script larger than the limit THEN a test fails

1.20 **WVW-20 NoOtherSites** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::NoOtherSites -->

The viewer SHALL request files only from the site it was loaded from, and SHALL run under a content security policy that forbids `eval` and other origins.

- Satisfied by: ViewerPage

1.20.1 **WVW-20.1 RequestLog** (requirement) <!-- qn: ReqWebViewer::WebViewerCapability::NoOtherSites::RequestLog -->

WHEN the viewer loads a diagram while its requests are logged THEN every request goes to the page's own origin

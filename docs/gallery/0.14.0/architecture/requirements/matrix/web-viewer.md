_Exported from package `ReqWebViewer` on 2026-12-23T21:39:58Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | WVW | WebViewerCapability | WebViewer; BuildRelease; DiagramWebview |  |  | no verification |
| 1.1 | WVW-01 | ReadOnlyViewer | ViewerPage; Bundling |  |  | no verification |
| 1.1.1 | WVW-01.1 | ReadOnlyItem | ViewerPage (via WVW-01 ReadOnlyViewer); Bundling (via WVW-01 ReadOnlyViewer) |  |  | no verification |
| 1.2 | WVW-02 | SameDrawingAsTheEditor | ViewerPage; PreviewScript; AutoLayout; Renderer |  |  | no verification |
| 1.2.1 | WVW-02.1 | SamePositions | ViewerPage (via WVW-02 SameDrawingAsTheEditor); PreviewScript (via WVW-02 SameDrawingAsTheEditor); AutoLayout (via WVW-02 SameDrawingAsTheEditor); Renderer (via WVW-02 SameDrawingAsTheEditor) |  |  | no verification |
| 1.3 | WVW-03 | NavigationInADiagram | ViewerPage; Renderer |  |  | no verification |
| 1.3.1 | WVW-03.1 | Keyboard | ViewerPage (via WVW-03 NavigationInADiagram); Renderer (via WVW-03 NavigationInADiagram) |  |  | no verification |
| 1.4 | WVW-04 | SelectionAndDetails | ViewerPage; GalleryBuild |  |  | no verification |
| 1.4.1 | WVW-04.1 | SelectAPart | ViewerPage (via WVW-04 SelectionAndDetails); GalleryBuild (via WVW-04 SelectionAndDetails) |  |  | no verification |
| 1.5 | WVW-05 | Find | ViewerPage; Keyboard |  |  | no verification |
| 1.5.1 | WVW-05.1 | TwoMatches | ViewerPage (via WVW-05 Find); Keyboard (via WVW-05 Find) |  |  | no verification |
| 1.6 | WVW-06 | DataPreparedInAdvance | GalleryBuild |  |  | no verification |
| 1.6.1 | WVW-06.1 | DiagramThatCannotBeBuilt | GalleryBuild (via WVW-06 DataPreparedInAdvance) |  |  | no verification |
| 1.6.2 | WVW-06.2 | AllocationLines | GalleryBuild (via WVW-06 DataPreparedInAdvance) |  |  | no verification |
| 1.7 | WVW-07 | Links | ViewerData; ViewerPage |  |  | no verification |
| 1.7.1 | WVW-07.1 | SharedLink | ViewerData (via WVW-07 Links); ViewerPage (via WVW-07 Links) |  |  | no verification |
| 1.8 | WVW-08 | BackAndForward | ViewerData; ViewerPage |  |  | no verification |
| 1.8.1 | WVW-08.1 | Back | ViewerData (via WVW-08 BackAndForward); ViewerPage (via WVW-08 BackAndForward) |  |  | no verification |
| 1.9 | WVW-09 | LinksThatDoNotMatch | ViewerData; ViewerPage |  |  | no verification |
| 1.9.1 | WVW-09.1 | UnknownDiagram | ViewerData (via WVW-09 LinksThatDoNotMatch); ViewerPage (via WVW-09 LinksThatDoNotMatch) |  |  | no verification |
| 1.10 | WVW-10 | OneLevelPerView | ViewerData; ViewerPage |  |  | no verification |
| 1.10.1 | WVW-10.1 | OpenAndGoUp | ViewerData (via WVW-10 OneLevelPerView); ViewerPage (via WVW-10 OneLevelPerView) |  |  | no verification |
| 1.11 | WVW-11 | Breadcrumb | ViewerData; ViewerPage |  |  | no verification |
| 1.11.1 | WVW-11.1 | UsageShownThroughItsDefinition | ViewerData (via WVW-11 Breadcrumb); ViewerPage (via WVW-11 Breadcrumb) |  |  | no verification |
| 1.12 | WVW-12 | SeveralDiagramsOrNone | ViewerData; ViewerPage |  |  | no verification |
| 1.12.1 | WVW-12.1 | Several | ViewerData (via WVW-12 SeveralDiagramsOrNone); ViewerPage (via WVW-12 SeveralDiagramsOrNone) |  |  | no verification |
| 1.12.2 | WVW-12.2 | None | ViewerData (via WVW-12 SeveralDiagramsOrNone); ViewerPage (via WVW-12 SeveralDiagramsOrNone) |  |  | no verification |
| 1.13 | WVW-13 | OutlineAsTextVersion | ViewerPage |  |  | no verification |
| 1.13.1 | WVW-13.1 | ScreenReader | ViewerPage (via WVW-13 OutlineAsTextVersion) |  |  | no verification |
| 1.14 | WVW-14 | Colours | ViewerPage |  |  | no verification |
| 1.14.1 | WVW-14.1 | ForcedColours | ViewerPage (via WVW-14 Colours) |  |  | no verification |
| 1.15 | WVW-15 | TouchTargets | ViewerPage |  |  | no verification |
| 1.15.1 | WVW-15.1 | MarkerOnASmallScreen | ViewerPage (via WVW-15 TouchTargets) |  |  | no verification |
| 1.16 | WVW-16 | BlockedStorage | ViewerPage |  |  | no verification |
| 1.16.1 | WVW-16.1 | StorageThrows | ViewerPage (via WVW-16 BlockedStorage) |  |  | no verification |
| 1.17 | WVW-17 | ViewerKeptWithItsRelease | Bundling; Workflows |  |  | no verification |
| 1.17.1 | WVW-17.1 | LaterRelease | Bundling (via WVW-17 ViewerKeptWithItsRelease); Workflows (via WVW-17 ViewerKeptWithItsRelease) |  |  | no verification |
| 1.18 | WVW-18 | GalleriesWithoutViewerData | GalleryBuild |  |  | no verification |
| 1.18.1 | WVW-18.1 | V0130 | GalleryBuild (via WVW-18 GalleriesWithoutViewerData) |  |  | no verification |
| 1.19 | WVW-19 | SizeLimit | Bundling |  |  | no verification |
| 1.19.1 | WVW-19.1 | LimitExceeded | Bundling (via WVW-19 SizeLimit) |  |  | no verification |
| 1.20 | WVW-20 | NoOtherSites | ViewerPage |  |  | no verification |
| 1.20.1 | WVW-20.1 | RequestLog | ViewerPage (via WVW-20 NoOtherSites) |  |  | no verification |

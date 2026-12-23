_Exported from package `ReqDiagramFiles` on 2026-12-22T23:40:24Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | DFI | DiagramFilesCapability | ExtensionHost; RustCore; DiagramWebview |  |  | no verification |
| 1.1 | DFI-01 | SeparateDiagramFile | SharedFormat; DiagramFile |  |  | no verification |
| 1.1.1 | DFI-01.1 | MovingANode | SharedFormat (via DFI-01 SeparateDiagramFile); DiagramFile (via DFI-01 SeparateDiagramFile) |  |  | no verification |
| 1.1.2 | DFI-01.2 | DeletingTheDiagram | SharedFormat (via DFI-01 SeparateDiagramFile); DiagramFile (via DFI-01 SeparateDiagramFile) |  |  | no verification |
| 1.2 | DFI-02 | HumanReadableDiffFriendlyFormat | SharedFormat; DiagramFile |  |  | no verification |
| 1.2.1 | DFI-02.1 | SaveWithoutChanges | SharedFormat (via DFI-02 HumanReadableDiffFriendlyFormat); DiagramFile (via DFI-02 HumanReadableDiffFriendlyFormat) |  |  | no verification |
| 1.3 | DFI-03 | LinkingToModelElements | SharedFormat; DiagramState |  |  | no verification |
| 1.3.1 | DFI-03.1 | ReferenceByQualifiedName | SharedFormat (via DFI-03 LinkingToModelElements); DiagramState (via DFI-03 LinkingToModelElements) |  |  | no verification |
| 1.3.2 | DFI-03.2 | SurvivesRename | SharedFormat (via DFI-03 LinkingToModelElements); DiagramState (via DFI-03 LinkingToModelElements) |  |  | no verification |
| 1.3.3 | DFI-03.3 | UnnamedConnection | SharedFormat (via DFI-03 LinkingToModelElements); DiagramState (via DFI-03 LinkingToModelElements) |  |  | no verification |
| 1.4 | DFI-04 | FormatVersion | SharedFormat; DiagramFile |  |  | no verification |
| 1.4.1 | DFI-04.1 | Version2File | SharedFormat (via DFI-04 FormatVersion); DiagramFile (via DFI-04 FormatVersion) |  |  | no verification |
| 1.4.2 | DFI-04.2 | MigrationWithoutTheFlag | SharedFormat (via DFI-04 FormatVersion); DiagramFile (via DFI-04 FormatVersion) |  |  | no verification |
| 1.5 | DFI-05 | UnresolvedReferences | DiagramState; DiagramViewModel |  |  | no verification |
| 1.5.1 | DFI-05.1 | ExternalDeletion | DiagramState (via DFI-05 UnresolvedReferences); DiagramViewModel (via DFI-05 UnresolvedReferences) |  |  | no verification |
| 1.5.2 | DFI-05.2 | RenameTypedInTheTextEditor | DiagramState (via DFI-05 UnresolvedReferences); DiagramViewModel (via DFI-05 UnresolvedReferences) |  |  | no verification |
| 1.6 | DFI-06 | AgentAuthorableDiagramFiles | SharedFormat; AutoLayout |  |  | no verification |
| 1.6.1 | DFI-06.1 | DiagramWithoutCoordinates | SharedFormat (via DFI-06 AgentAuthorableDiagramFiles); AutoLayout (via DFI-06 AgentAuthorableDiagramFiles) |  |  | no verification |
| 1.7 | DFI-07 | DiagramCreation | DiagramState; DiagramCommands |  |  | no verification |
| 1.7.1 | DFI-07.1 | NewDiagramFromTree | DiagramState (via DFI-07 DiagramCreation); DiagramCommands (via DFI-07 DiagramCreation) |  |  | no verification |
| 1.8 | DFI-08 | ReferenceMaintenanceOnRenameAndMove | DiagramSync; RenameMove |  |  | no verification |
| 1.8.1 | DFI-08.1 | RenameFromTree | DiagramSync (via DFI-08 ReferenceMaintenanceOnRenameAndMove); RenameMove (via DFI-08 ReferenceMaintenanceOnRenameAndMove) |  |  | no verification |
| 1.9 | DFI-09 | NewDiagramStaysUnsaved | DiagramCommands; DiagramFileIo |  |  | no verification |
| 1.9.1 | DFI-09.1 | CloseWithoutEdits | DiagramCommands (via DFI-09 NewDiagramStaysUnsaved); DiagramFileIo (via DFI-09 NewDiagramStaysUnsaved) |  |  | no verification |
| 1.9.2 | DFI-09.2 | ModelEditInUnsavedDiagram | DiagramCommands (via DFI-09 NewDiagramStaysUnsaved); DiagramFileIo (via DFI-09 NewDiagramStaysUnsaved) |  |  | no verification |
| 1.9.3 | DFI-09.3 | EditedThenClosed | DiagramCommands (via DFI-09 NewDiagramStaysUnsaved); DiagramFileIo (via DFI-09 NewDiagramStaysUnsaved) |  |  | no verification |
| 1.9.4 | DFI-09.4 | Save | DiagramCommands (via DFI-09 NewDiagramStaysUnsaved); DiagramFileIo (via DFI-09 NewDiagramStaysUnsaved) |  |  | no verification |
| 1.10 | DFI-10 | AgentDiagramsAreWrittenAtOnce | DiagramTools |  |  | no verification |
| 1.10.1 | DFI-10.1 | AgentCreatesADiagram | DiagramTools (via DFI-10 AgentDiagramsAreWrittenAtOnce) |  |  | no verification |
| 1.11 | DFI-11 | StyleDataForLegendCompartmentsAndAspects | SharedFormat; DiagramFile |  |  | no verification |
| 1.11.1 | DFI-11.1 | RoundTrip | SharedFormat (via DFI-11 StyleDataForLegendCompartmentsAndAspects); DiagramFile (via DFI-11 StyleDataForLegendCompartmentsAndAspects) |  |  | no verification |
| 1.11.2 | DFI-11.2 | OldFile | SharedFormat (via DFI-11 StyleDataForLegendCompartmentsAndAspects); DiagramFile (via DFI-11 StyleDataForLegendCompartmentsAndAspects) |  |  | no verification |
| 1.12 | DFI-12 | SaveAndCopyDiagramAsImage | DiagramCommands; Renderer |  |  | no verification |
| 1.12.1 | DFI-12.1 | SaveSVG | DiagramCommands (via DFI-12 SaveAndCopyDiagramAsImage); Renderer (via DFI-12 SaveAndCopyDiagramAsImage) |  |  | no verification |
| 1.12.2 | DFI-12.2 | Copy | DiagramCommands (via DFI-12 SaveAndCopyDiagramAsImage); Renderer (via DFI-12 SaveAndCopyDiagramAsImage) |  |  | no verification |
| 1.13 | DFI-13 | StoredViewState | DiagramState; SharedFormat |  |  | no verification |
| 1.13.1 | DFI-13.1 | RoundTrip | DiagramState (via DFI-13 StoredViewState); SharedFormat (via DFI-13 StoredViewState) |  |  | no verification |
| 1.14 | DFI-14 | StoredLineEndSnapPoint | EdgeRouting; SharedFormat |  |  | no verification |
| 1.14.1 | DFI-14.1 | RoundTrip | EdgeRouting (via DFI-14 StoredLineEndSnapPoint); SharedFormat (via DFI-14 StoredLineEndSnapPoint) |  |  | no verification |
| 1.14.2 | DFI-14.2 | ModelEditDoesNotSave | EdgeRouting (via DFI-14 StoredLineEndSnapPoint); SharedFormat (via DFI-14 StoredLineEndSnapPoint) |  |  | no verification |
| 1.15 | DFI-15 | HopsAndViewOptionsAreNotStored | Renderer |  |  | no verification |
| 1.15.1 | DFI-15.1 | SaveWithHops | Renderer (via DFI-15 HopsAndViewOptionsAreNotStored) |  |  | no verification |

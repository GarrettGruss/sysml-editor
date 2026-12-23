_Exported from package `ReqModelSynchronization` on 2026-12-23T21:37:36Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | MSY | ModelSynchronizationCapability | RustCore; ExtensionHost |  |  | no verification |
| 1.1 | MSY-01 | SysMLTextIsTheSourceOfTruth | ModelMirror; WorkspaceIndex |  |  | no verification |
| 1.1.1 | MSY-01.1 | ReloadConsistency | ModelMirror (via MSY-01 SysMLTextIsTheSourceOfTruth); WorkspaceIndex (via MSY-01 SysMLTextIsTheSourceOfTruth) |  |  | no verification |
| 1.2 | MSY-02 | FullLanguageCoverage | Parser; Scope; Lexer |  |  | no verification |
| 1.2.1 | MSY-02.1 | OfficialExamplesParse | Parser (via MSY-02 FullLanguageCoverage); Scope (via MSY-02 FullLanguageCoverage); Lexer (via MSY-02 FullLanguageCoverage) |  |  | no verification |
| 1.2.2 | MSY-02.2 | ConstructsThatAreNotDisplayed | Parser (via MSY-02 FullLanguageCoverage); Scope (via MSY-02 FullLanguageCoverage); Lexer (via MSY-02 FullLanguageCoverage) |  |  | no verification |
| 1.3 | MSY-03 | StandardLibraryResolution | LibrarySnapshot; NameResolution |  |  | no verification |
| 1.3.1 | MSY-03.1 | KerMLDefinedType | LibrarySnapshot (via MSY-03 StandardLibraryResolution); NameResolution (via MSY-03 StandardLibraryResolution) |  |  | no verification |
| 1.4 | MSY-04 | TextEditsPropagateToViews | ServerLoop; ModelMirror |  |  | no verification |
| 1.4.1 | MSY-04.1 | LivePropertyChange | ServerLoop (via MSY-04 TextEditsPropagateToViews); ModelMirror (via MSY-04 TextEditsPropagateToViews) |  |  | no verification |
| 1.5 | MSY-05 | DisplayWithSyntaxErrors | ModelMirror; ModelTreeView |  |  | no verification |
| 1.5.1 | MSY-05.1 | BrokenFile | ModelMirror (via MSY-05 DisplayWithSyntaxErrors); ModelTreeView (via MSY-05 DisplayWithSyntaxErrors) |  |  | no verification |
| 1.6 | MSY-06 | GUIEditsProduceMinimalTextEdits | PlanCore; ModelEditHost; PropertyEdits |  |  | no verification |
| 1.6.1 | MSY-06.1 | InsertPreservesFormatting | PlanCore (via MSY-06 GUIEditsProduceMinimalTextEdits); ModelEditHost (via MSY-06 GUIEditsProduceMinimalTextEdits); PropertyEdits (via MSY-06 GUIEditsProduceMinimalTextEdits) |  |  | no verification |
| 1.6.2 | MSY-06.2 | DeleteRemovesWholeDeclaration | PlanCore (via MSY-06 GUIEditsProduceMinimalTextEdits); ModelEditHost (via MSY-06 GUIEditsProduceMinimalTextEdits); PropertyEdits (via MSY-06 GUIEditsProduceMinimalTextEdits) |  |  | no verification |
| 1.7 | MSY-07 | GeneratedTextIsValidSysMLV2 | PlanCore |  |  | no verification |
| 1.7.1 | MSY-07.1 | RoundTrip | PlanCore (via MSY-07 GeneratedTextIsValidSysMLV2) |  |  | no verification |
| 1.8 | MSY-08 | UndoAndRedoAcrossViews | ModelService; DiagramState |  |  | no verification |
| 1.8.1 | MSY-08.1 | UndoAdd | ModelService (via MSY-08 UndoAndRedoAcrossViews); DiagramState (via MSY-08 UndoAndRedoAcrossViews) |  |  | no verification |
| 1.9 | MSY-09 | EditsBlockedOnSyntaxErrors | PlanCore; ModelEditHost |  |  | no verification |
| 1.9.1 | MSY-09.1 | EditBlocked | PlanCore (via MSY-09 EditsBlockedOnSyntaxErrors); ModelEditHost (via MSY-09 EditsBlockedOnSyntaxErrors) |  |  | no verification |
| 1.9.2 | MSY-09.2 | ValidFileWithUndisplayedConstructs | PlanCore (via MSY-09 EditsBlockedOnSyntaxErrors); ModelEditHost (via MSY-09 EditsBlockedOnSyntaxErrors) |  |  | no verification |
| 1.10 | MSY-10 | RenameRefactoring | RenameMove; DiagramSync |  |  | no verification |
| 1.10.1 | MSY-10.1 | RenameDefinition | RenameMove (via MSY-10 RenameRefactoring); DiagramSync (via MSY-10 RenameRefactoring) |  |  | no verification |
| 1.11 | MSY-11 | EditorsAndTextStayInSync | ModelEditHost; ModelService |  |  | no verification |
| 1.11.1 | MSY-11.1 | DiagramEditIsOnDiskAtOnce | ModelEditHost (via MSY-11 EditorsAndTextStayInSync); ModelService (via MSY-11 EditorsAndTextStayInSync) |  |  | no verification |
| 1.11.2 | MSY-11.2 | PendingLayoutIsNotSavedByAModelEdit | ModelEditHost (via MSY-11 EditorsAndTextStayInSync); ModelService (via MSY-11 EditorsAndTextStayInSync) |  |  | no verification |
| 1.11.3 | MSY-11.3 | UndoInTheTextEditor | ModelEditHost (via MSY-11 EditorsAndTextStayInSync); ModelService (via MSY-11 EditorsAndTextStayInSync) |  |  | no verification |
| 1.11.4 | MSY-11.4 | ClosingWithoutSaving | ModelEditHost (via MSY-11 EditorsAndTextStayInSync); ModelService (via MSY-11 EditorsAndTextStayInSync) |  |  | no verification |
| 1.12 | MSY-12 | ReferencesInGeneratedText | PlanCore |  |  | no verification |
| 1.12.1 | MSY-12.1 | AlreadyVisible | PlanCore (via MSY-12 ReferencesInGeneratedText) |  |  | no verification |
| 1.12.2 | MSY-12.2 | ImportAdded | PlanCore (via MSY-12 ReferencesInGeneratedText) |  |  | no verification |
| 1.12.3 | MSY-12.3 | ImportWouldClash | PlanCore (via MSY-12 ReferencesInGeneratedText) |  |  | no verification |
| 1.13 | MSY-13 | NamesAreQuotedWhenNeeded | ElementModel; ModelReader |  |  | no verification |
| 1.13.1 | MSY-13.1 | NameNeedsQuoting | ElementModel (via MSY-13 NamesAreQuotedWhenNeeded); ModelReader (via MSY-13 NamesAreQuotedWhenNeeded) |  |  | no verification |
| 1.14 | MSY-14 | ScaleBudgets | WorkspaceIndex; Renderer |  |  | no verification |
| 1.14.1 | MSY-14.1 | LargeModel | WorkspaceIndex (via MSY-14 ScaleBudgets); Renderer (via MSY-14 ScaleBudgets) |  |  | no verification |
| 1.14.2 | MSY-14.2 | ManyDiagrams | WorkspaceIndex (via MSY-14 ScaleBudgets); Renderer (via MSY-14 ScaleBudgets) |  |  | no verification |
| 1.15 | MSY-15 | EditsFlowThroughTheServer | PlanService; EditRequests; ModelEditHost |  |  | no verification |
| 1.15.1 | MSY-15.1 | DiagramEdit | PlanService (via MSY-15 EditsFlowThroughTheServer); EditRequests (via MSY-15 EditsFlowThroughTheServer); ModelEditHost (via MSY-15 EditsFlowThroughTheServer) |  |  | no verification |

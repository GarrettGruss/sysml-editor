| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | SYNC | modelSynchronizationCapability | workspaceIndex (via children); planEngine (via children); syntaxTreeParser (via children); lexer (via children); librarySnapshot (via children); nameResolver (via children); incrementalEngine (via children); lspRouter (via children); serverModelClient (via children); treeModel (via children); treeProvider (via children); editApplier (via children); modelService (via children); refactorEditor (via children); diagramSyncEditor (via children); planService (via children); elementGraph (via children); diagramIndex (via children); coreSelector (via children); compareMode (via children); nightlyCompare (via children); planClient (via children) [16 of 16 child requirements] |  |  | no verification |  |
| 1.1 | SYNC-01 | sysMLTextIsTheSourceOfTruth | workspaceIndex; planEngine |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | SYNC-01.1 | reloadConsistency | workspaceIndex (via SYNC-01 sysMLTextIsTheSourceOfTruth); planEngine (via SYNC-01 sysMLTextIsTheSourceOfTruth) |  |  | no verification | SpecStatus::implemented |
| 1.2 | SYNC-02 | fullLanguageCoverage | syntaxTreeParser; lexer |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | SYNC-02.1 | officialExamplesParse | syntaxTreeParser (via SYNC-02 fullLanguageCoverage); lexer (via SYNC-02 fullLanguageCoverage) |  |  | no verification | SpecStatus::implemented |
| 1.2.2 | SYNC-02.2 | constructsThatAreNotDisplayed | syntaxTreeParser (via SYNC-02 fullLanguageCoverage); lexer (via SYNC-02 fullLanguageCoverage) |  |  | no verification | SpecStatus::implemented |
| 1.3 | SYNC-03 | standardLibraryResolution | librarySnapshot; nameResolver; planEngine |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | SYNC-03.1 | kerMLDefinedType | librarySnapshot (via SYNC-03 standardLibraryResolution); nameResolver (via SYNC-03 standardLibraryResolution); planEngine (via SYNC-03 standardLibraryResolution) |  |  | no verification | SpecStatus::implemented |
| 1.4 | SYNC-04 | textEditsPropagateToViews | incrementalEngine; lspRouter; serverModelClient |  |  | no verification | SpecStatus::implemented |
| 1.4.1 | SYNC-04.1 | livePropertyChange | incrementalEngine (via SYNC-04 textEditsPropagateToViews); lspRouter (via SYNC-04 textEditsPropagateToViews); serverModelClient (via SYNC-04 textEditsPropagateToViews) |  |  | no verification | SpecStatus::implemented |
| 1.5 | SYNC-05 | displayWithSyntaxErrors | serverModelClient; treeModel; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.5.1 | SYNC-05.1 | brokenFile | serverModelClient (via SYNC-05 displayWithSyntaxErrors); treeModel (via SYNC-05 displayWithSyntaxErrors); treeProvider (via SYNC-05 displayWithSyntaxErrors) |  |  | no verification | SpecStatus::implemented |
| 1.6 | SYNC-06 | guiEditsProduceMinimalTextEdits | planEngine; editApplier |  |  | no verification | SpecStatus::implemented |
| 1.6.1 | SYNC-06.1 | insertPreservesFormatting | planEngine (via SYNC-06 guiEditsProduceMinimalTextEdits); editApplier (via SYNC-06 guiEditsProduceMinimalTextEdits) |  |  | no verification | SpecStatus::implemented |
| 1.6.2 | SYNC-06.2 | deleteRemovesWholeDeclaration | planEngine (via SYNC-06 guiEditsProduceMinimalTextEdits); editApplier (via SYNC-06 guiEditsProduceMinimalTextEdits) |  |  | no verification | SpecStatus::implemented |
| 1.7 | SYNC-07 | generatedTextIsValidSysMLV2 | planEngine |  |  | no verification | SpecStatus::implemented |
| 1.7.1 | SYNC-07.1 | roundTrip | planEngine (via SYNC-07 generatedTextIsValidSysMLV2) |  |  | no verification | SpecStatus::implemented |
| 1.8 | SYNC-08 | undoAndRedoAcrossViews | editApplier; modelService |  |  | no verification | SpecStatus::implemented |
| 1.8.1 | SYNC-08.1 | undoAdd | editApplier (via SYNC-08 undoAndRedoAcrossViews); modelService (via SYNC-08 undoAndRedoAcrossViews) |  |  | no verification | SpecStatus::implemented |
| 1.9 | SYNC-09 | editsBlockedOnSyntaxErrors | planEngine; editApplier |  |  | no verification | SpecStatus::implemented |
| 1.9.1 | SYNC-09.1 | editBlocked | planEngine (via SYNC-09 editsBlockedOnSyntaxErrors); editApplier (via SYNC-09 editsBlockedOnSyntaxErrors) |  |  | no verification | SpecStatus::implemented |
| 1.9.2 | SYNC-09.2 | validFileWithUndisplayedConstructs | planEngine (via SYNC-09 editsBlockedOnSyntaxErrors); editApplier (via SYNC-09 editsBlockedOnSyntaxErrors) |  |  | no verification | SpecStatus::implemented |
| 1.10 | SYNC-10 | renameRefactoring | refactorEditor; diagramSyncEditor |  |  | no verification | SpecStatus::implemented |
| 1.10.1 | SYNC-10.1 | renameDefinition | refactorEditor (via SYNC-10 renameRefactoring); diagramSyncEditor (via SYNC-10 renameRefactoring) |  |  | no verification | SpecStatus::implemented |
| 1.11 | SYNC-11 | editorsAndTextStayInSync | planService; planEngine; editApplier |  |  | no verification | SpecStatus::implemented |
| 1.11.1 | SYNC-11.1 | diagramEditIsOnDiskAtOnce | planService (via SYNC-11 editorsAndTextStayInSync); planEngine (via SYNC-11 editorsAndTextStayInSync); editApplier (via SYNC-11 editorsAndTextStayInSync) |  |  | no verification | SpecStatus::implemented |
| 1.11.2 | SYNC-11.2 | pendingLayoutIsNotSavedByAModel | planService (via SYNC-11 editorsAndTextStayInSync); planEngine (via SYNC-11 editorsAndTextStayInSync); editApplier (via SYNC-11 editorsAndTextStayInSync) |  |  | no verification | SpecStatus::implemented |
| 1.11.3 | SYNC-11.3 | undoInTheTextEditor | planService (via SYNC-11 editorsAndTextStayInSync); planEngine (via SYNC-11 editorsAndTextStayInSync); editApplier (via SYNC-11 editorsAndTextStayInSync) |  |  | no verification | SpecStatus::implemented |
| 1.11.4 | SYNC-11.4 | closingWithoutSaving | planService (via SYNC-11 editorsAndTextStayInSync); planEngine (via SYNC-11 editorsAndTextStayInSync); editApplier (via SYNC-11 editorsAndTextStayInSync) |  |  | no verification | SpecStatus::implemented |
| 1.12 | SYNC-12 | referencesInGeneratedText | refactorEditor |  |  | no verification | SpecStatus::implemented |
| 1.12.1 | SYNC-12.1 | alreadyVisible | refactorEditor (via SYNC-12 referencesInGeneratedText) |  |  | no verification | SpecStatus::implemented |
| 1.12.2 | SYNC-12.2 | importAdded | refactorEditor (via SYNC-12 referencesInGeneratedText) |  |  | no verification | SpecStatus::implemented |
| 1.12.3 | SYNC-12.3 | importWouldClash | refactorEditor (via SYNC-12 referencesInGeneratedText) |  |  | no verification | SpecStatus::implemented |
| 1.13 | SYNC-13 | namesAreQuotedWhenNeeded | elementGraph; refactorEditor |  |  | no verification | SpecStatus::implemented |
| 1.13.1 | SYNC-13.1 | nameNeedsQuoting | elementGraph (via SYNC-13 namesAreQuotedWhenNeeded); refactorEditor (via SYNC-13 namesAreQuotedWhenNeeded) |  |  | no verification | SpecStatus::implemented |
| 1.14 | SYNC-14 | scaleBudgets | incrementalEngine; workspaceIndex; diagramIndex |  |  | no verification | SpecStatus::implemented |
| 1.14.1 | SYNC-14.1 | largeModel | incrementalEngine (via SYNC-14 scaleBudgets); workspaceIndex (via SYNC-14 scaleBudgets); diagramIndex (via SYNC-14 scaleBudgets) |  |  | no verification | SpecStatus::implemented |
| 1.14.2 | SYNC-14.2 | manyDiagrams | incrementalEngine (via SYNC-14 scaleBudgets); workspaceIndex (via SYNC-14 scaleBudgets); diagramIndex (via SYNC-14 scaleBudgets) |  |  | no verification | SpecStatus::implemented |
| 1.15 | SYNC-15 | coreSelectionAndParity | coreSelector; compareMode; nightlyCompare |  |  | no verification | SpecStatus::implemented |
| 1.15.1 | SYNC-15.1 | compare | coreSelector (via SYNC-15 coreSelectionAndParity); compareMode (via SYNC-15 coreSelectionAndParity); nightlyCompare (via SYNC-15 coreSelectionAndParity) |  |  | no verification | SpecStatus::implemented |
| 1.15.2 | SYNC-15.2 | rollback | coreSelector (via SYNC-15 coreSelectionAndParity); compareMode (via SYNC-15 coreSelectionAndParity); nightlyCompare (via SYNC-15 coreSelectionAndParity) |  |  | no verification | SpecStatus::implemented |
| 1.16 | SYNC-16 | editsFlowThroughTheServer | planClient; planService; editApplier |  |  | no verification | SpecStatus::implemented |
| 1.16.1 | SYNC-16.1 | diagramEdit | planClient (via SYNC-16 editsFlowThroughTheServer); planService (via SYNC-16 editsFlowThroughTheServer); editApplier (via SYNC-16 editsFlowThroughTheServer) |  |  | no verification | SpecStatus::implemented |


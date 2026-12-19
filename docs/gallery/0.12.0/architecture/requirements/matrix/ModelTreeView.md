| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | TREE | modelTreeViewCapability | treeModel (via children); treeProvider (via children); activation (via children); serverModelClient (via children); searchBoxHost (via children); searchWebview (via children); modelInteraction (via children); modelService (via children); diagramCommandBinding (via children); diagramCustomEditor (via children); diagramAuthoring (via children); newEntryFlow (via children); relationshipCreator (via children); refactorEditor (via children); findReplaceEngine (via children); memberEditor (via children); diagramIndex (via children) [28 of 28 child requirements] |  |  | no verification |  |
| 1.1 | TREE-01 | nativeTreeViewOfModelHierarchy | treeModel; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | TREE-01.1 | workspaceWithSysMLFilesInFolders | treeModel (via TREE-01 nativeTreeViewOfModelHierarchy); treeProvider (via TREE-01 nativeTreeViewOfModelHierarchy) |  |  | no verification | SpecStatus::implemented |
| 1.1.2 | TREE-01.2 | diagramsView | treeModel (via TREE-01 nativeTreeViewOfModelHierarchy); treeProvider (via TREE-01 nativeTreeViewOfModelHierarchy) |  |  | no verification | SpecStatus::implemented |
| 1.1.3 | TREE-01.3 | workspaceWithoutDiagrams | treeModel (via TREE-01 nativeTreeViewOfModelHierarchy); treeProvider (via TREE-01 nativeTreeViewOfModelHierarchy) |  |  | no verification | SpecStatus::implemented |
| 1.1.4 | TREE-01.4 | allView | treeModel (via TREE-01 nativeTreeViewOfModelHierarchy); treeProvider (via TREE-01 nativeTreeViewOfModelHierarchy) |  |  | no verification | SpecStatus::implemented |
| 1.1.5 | TREE-01.5 | multiRootWorkspace | treeModel (via TREE-01 nativeTreeViewOfModelHierarchy); treeProvider (via TREE-01 nativeTreeViewOfModelHierarchy) |  |  | no verification | SpecStatus::implemented |
| 1.1.6 | TREE-01.6 | workspaceWithoutSysMLFiles | treeModel (via TREE-01 nativeTreeViewOfModelHierarchy); treeProvider (via TREE-01 nativeTreeViewOfModelHierarchy) |  |  | no verification | SpecStatus::implemented |
| 1.1.7 | TREE-01.7 | noWorkspaceFolder | treeModel (via TREE-01 nativeTreeViewOfModelHierarchy); treeProvider (via TREE-01 nativeTreeViewOfModelHierarchy) |  |  | no verification | SpecStatus::implemented |
| 1.2 | TREE-02 | foldersWithoutSysMLFiles | treeModel; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | TREE-02.1 | folderWithNoSysMLFiles | treeModel (via TREE-02 foldersWithoutSysMLFiles); treeProvider (via TREE-02 foldersWithoutSysMLFiles) |  |  | no verification | SpecStatus::implemented |
| 1.2.2 | TREE-02.2 | excludedFolder | treeModel (via TREE-02 foldersWithoutSysMLFiles); treeProvider (via TREE-02 foldersWithoutSysMLFiles) |  |  | no verification | SpecStatus::implemented |
| 1.2.3 | TREE-02.3 | folderCreatedOrDeleted | treeModel (via TREE-02 foldersWithoutSysMLFiles); treeProvider (via TREE-02 foldersWithoutSysMLFiles) |  |  | no verification | SpecStatus::implemented |
| 1.3 | TREE-03 | elementPresentation | treeModel; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | TREE-03.1 | typedUsage | treeModel (via TREE-03 elementPresentation); treeProvider (via TREE-03 elementPresentation) |  |  | no verification | SpecStatus::implemented |
| 1.4 | TREE-04 | navigationFromTree | treeProvider; activation |  |  | no verification | SpecStatus::implemented |
| 1.4.1 | TREE-04.1 | revealInSource | treeProvider (via TREE-04 navigationFromTree); activation (via TREE-04 navigationFromTree) |  |  | no verification | SpecStatus::implemented |
| 1.5 | TREE-05 | treeReflectsModelChanges | treeProvider; serverModelClient |  |  | no verification | SpecStatus::implemented |
| 1.5.1 | TREE-05.1 | textEditAddsElement | treeProvider (via TREE-05 treeReflectsModelChanges); serverModelClient (via TREE-05 treeReflectsModelChanges) |  |  | no verification | SpecStatus::implemented |
| 1.6 | TREE-06 | treeAndTextSelectionSync | treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.6.1 | TREE-06.1 | cursorOnDeclaration | treeProvider (via TREE-06 treeAndTextSelectionSync) |  |  | no verification | SpecStatus::implemented |
| 1.7 | TREE-07 | diagramListKeptCurrentWithoutPollingTheWorkspace | treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.7.1 | TREE-07.1 | diagramDeletedFromAJustCreatedFolder | treeProvider (via TREE-07 diagramListKeptCurrentWithoutPollingTheWorkspace) |  |  | no verification | SpecStatus::implemented |
| 1.7.2 | TREE-07.2 | idleWorkspace | treeProvider (via TREE-07 diagramListKeptCurrentWithoutPollingTheWorkspace) |  |  | no verification | SpecStatus::implemented |
| 1.8 | TREE-08 | searchAboveTheTree | searchBoxHost; searchWebview; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.8.1 | TREE-08.1 | searchBoxIsNotPartOfTheTree | searchBoxHost (via TREE-08 searchAboveTheTree); searchWebview (via TREE-08 searchAboveTheTree); treeProvider (via TREE-08 searchAboveTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.8.2 | TREE-08.2 | searchForAnElement | searchBoxHost (via TREE-08 searchAboveTheTree); searchWebview (via TREE-08 searchAboveTheTree); treeProvider (via TREE-08 searchAboveTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.8.3 | TREE-08.3 | searchInTheDiagramsView | searchBoxHost (via TREE-08 searchAboveTheTree); searchWebview (via TREE-08 searchAboveTheTree); treeProvider (via TREE-08 searchAboveTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.8.4 | TREE-08.4 | noMatch | searchBoxHost (via TREE-08 searchAboveTheTree); searchWebview (via TREE-08 searchAboveTheTree); treeProvider (via TREE-08 searchAboveTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.8.5 | TREE-08.5 | clearSearch | searchBoxHost (via TREE-08 searchAboveTheTree); searchWebview (via TREE-08 searchAboveTheTree); treeProvider (via TREE-08 searchAboveTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.9 | TREE-09 | deleteASysMLFileFromTheTree | modelInteraction; modelService |  |  | no verification | SpecStatus::implemented |
| 1.9.1 | TREE-09.1 | deleteAnUnreferencedFile | modelInteraction (via TREE-09 deleteASysMLFileFromTheTree); modelService (via TREE-09 deleteASysMLFileFromTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.9.2 | TREE-09.2 | deleteAReferencedFile | modelInteraction (via TREE-09 deleteASysMLFileFromTheTree); modelService (via TREE-09 deleteASysMLFileFromTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.9.3 | TREE-09.3 | cancel | modelInteraction (via TREE-09 deleteASysMLFileFromTheTree); modelService (via TREE-09 deleteASysMLFileFromTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.9.4 | TREE-09.4 | unsavedChanges | modelInteraction (via TREE-09 deleteASysMLFileFromTheTree); modelService (via TREE-09 deleteASysMLFileFromTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.10 | TREE-10 | diagramActionsFromTree | diagramCommandBinding; diagramCustomEditor; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.10.1 | TREE-10.1 | showInDiagrams | diagramCommandBinding (via TREE-10 diagramActionsFromTree); diagramCustomEditor (via TREE-10 diagramActionsFromTree); treeProvider (via TREE-10 diagramActionsFromTree) |  |  | no verification | SpecStatus::implemented |
| 1.10.2 | TREE-10.2 | addToActiveDiagram | diagramCommandBinding (via TREE-10 diagramActionsFromTree); diagramCustomEditor (via TREE-10 diagramActionsFromTree); treeProvider (via TREE-10 diagramActionsFromTree) |  |  | no verification | SpecStatus::implemented |
| 1.10.3 | TREE-10.3 | diagramSelection | diagramCommandBinding (via TREE-10 diagramActionsFromTree); diagramCustomEditor (via TREE-10 diagramActionsFromTree); treeProvider (via TREE-10 diagramActionsFromTree) |  |  | no verification | SpecStatus::implemented |
| 1.11 | TREE-11 | treeActionsEditTheModel | modelInteraction; modelService |  |  | no verification | SpecStatus::implemented |
| 1.11.1 | TREE-11.1 | deleteFromTree | modelInteraction (via TREE-11 treeActionsEditTheModel); modelService (via TREE-11 treeActionsEditTheModel) |  |  | no verification | SpecStatus::implemented |
| 1.12 | TREE-12 | addToDiagram | diagramCommandBinding |  |  | no verification | SpecStatus::implemented |
| 1.12.1 | TREE-12.1 | addFromTheContextMenu | diagramCommandBinding (via TREE-12 addToDiagram) |  |  | no verification | SpecStatus::implemented |
| 1.13 | TREE-13 | treeDragIsTestedEndToEnd | treeProvider; diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.13.1 | TREE-13.1 | dropPosition | treeProvider (via TREE-13 treeDragIsTestedEndToEnd); diagramCustomEditor (via TREE-13 treeDragIsTestedEndToEnd) |  |  | no verification | SpecStatus::implemented |
| 1.14 | TREE-14 | newDiagramOnAFile | diagramCommandBinding; diagramAuthoring |  |  | no verification | SpecStatus::implemented |
| 1.14.1 | TREE-14.1 | onePackage | diagramCommandBinding (via TREE-14 newDiagramOnAFile); diagramAuthoring (via TREE-14 newDiagramOnAFile) |  |  | no verification | SpecStatus::implemented |
| 1.14.2 | TREE-14.2 | severalPackages | diagramCommandBinding (via TREE-14 newDiagramOnAFile); diagramAuthoring (via TREE-14 newDiagramOnAFile) |  |  | no verification | SpecStatus::implemented |
| 1.14.3 | TREE-14.3 | emptyFile | diagramCommandBinding (via TREE-14 newDiagramOnAFile); diagramAuthoring (via TREE-14 newDiagramOnAFile) |  |  | no verification | SpecStatus::implemented |
| 1.15 | TREE-15 | titleBarActions | activation; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.15.1 | TREE-15.1 | collapseAll | activation (via TREE-15 titleBarActions); treeProvider (via TREE-15 titleBarActions) |  |  | no verification | SpecStatus::implemented |
| 1.15.2 | TREE-15.2 | refresh | activation (via TREE-15 titleBarActions); treeProvider (via TREE-15 titleBarActions) |  |  | no verification | SpecStatus::implemented |
| 1.16 | TREE-16 | newFileAndNewFolderTarget | newEntryFlow |  |  | no verification | SpecStatus::implemented |
| 1.16.1 | TREE-16.1 | selectedElement | newEntryFlow (via TREE-16 newFileAndNewFolderTarget) |  |  | no verification | SpecStatus::implemented |
| 1.17 | TREE-17 | placeholderRowWithLiveName | newEntryFlow; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.17.1 | TREE-17.1 | liveLabel | newEntryFlow (via TREE-17 placeholderRowWithLiveName); treeProvider (via TREE-17 placeholderRowWithLiveName) |  |  | no verification | SpecStatus::implemented |
| 1.17.2 | TREE-17.2 | create | newEntryFlow (via TREE-17 placeholderRowWithLiveName); treeProvider (via TREE-17 placeholderRowWithLiveName) |  |  | no verification | SpecStatus::implemented |
| 1.17.3 | TREE-17.3 | cancel | newEntryFlow (via TREE-17 placeholderRowWithLiveName); treeProvider (via TREE-17 placeholderRowWithLiveName) |  |  | no verification | SpecStatus::implemented |
| 1.18 | TREE-18 | nameValidation | newEntryFlow |  |  | no verification | SpecStatus::implemented |
| 1.18.1 | TREE-18.1 | duplicate | newEntryFlow (via TREE-18 nameValidation) |  |  | no verification | SpecStatus::implemented |
| 1.19 | TREE-19 | createRelationshipInTheTree | relationshipCreator |  |  | no verification | SpecStatus::implemented |
| 1.19.1 | TREE-19.1 | fromTheTree | relationshipCreator (via TREE-19 createRelationshipInTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.20 | TREE-20 | redefineActionOnInheritedFeatures | modelInteraction; refactorEditor; treeModel |  |  | no verification | SpecStatus::implemented |
| 1.20.1 | TREE-20.1 | redefineFromTheTree | modelInteraction (via TREE-20 redefineActionOnInheritedFeatures); refactorEditor (via TREE-20 redefineActionOnInheritedFeatures); treeModel (via TREE-20 redefineActionOnInheritedFeatures) |  |  | no verification | SpecStatus::implemented |
| 1.20.2 | TREE-20.2 | notRedefinable | modelInteraction (via TREE-20 redefineActionOnInheritedFeatures); refactorEditor (via TREE-20 redefineActionOnInheritedFeatures); treeModel (via TREE-20 redefineActionOnInheritedFeatures) |  |  | no verification | SpecStatus::implemented |
| 1.21 | TREE-21 | findAndReplaceInModel | modelInteraction; findReplaceEngine |  |  | no verification | SpecStatus::implemented |
| 1.21.1 | TREE-21.1 | openFromTheTree | modelInteraction (via TREE-21 findAndReplaceInModel); findReplaceEngine (via TREE-21 findAndReplaceInModel) |  |  | no verification | SpecStatus::implemented |
| 1.22 | TREE-22 | selectionFollowsIntoOpenDiagrams | diagramCustomEditor |  |  | no verification | SpecStatus::implemented |
| 1.22.1 | TREE-22.1 | followSelection | diagramCustomEditor (via TREE-22 selectionFollowsIntoOpenDiagrams) |  |  | no verification | SpecStatus::implemented |
| 1.23 | TREE-23 | treeFiltersAndLibraries | treeModel; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.23.1 | TREE-23.1 | editInLibraryRefused | treeModel (via TREE-23 treeFiltersAndLibraries); treeProvider (via TREE-23 treeFiltersAndLibraries) |  |  | no verification | SpecStatus::implemented |
| 1.24 | TREE-24 | dragAndDropMove | treeProvider; memberEditor |  |  | no verification | SpecStatus::implemented |
| 1.24.1 | TREE-24.1 | invalidTarget | treeProvider (via TREE-24 dragAndDropMove); memberEditor (via TREE-24 dragAndDropMove) |  |  | no verification | SpecStatus::implemented |
| 1.25 | TREE-25 | inheritanceAndStructureTrees | treeModel |  |  | no verification | SpecStatus::implemented |
| 1.25.1 | TREE-25.1 | specializations | treeModel (via TREE-25 inheritanceAndStructureTrees) |  |  | no verification | SpecStatus::implemented |
| 1.26 | TREE-26 | treeOptions | treeModel; treeProvider |  |  | no verification | SpecStatus::implemented |
| 1.26.1 | TREE-26.1 | qualifiedNames | treeModel (via TREE-26 treeOptions); treeProvider (via TREE-26 treeOptions) |  |  | no verification | SpecStatus::implemented |
| 1.27 | TREE-27 | expressionsInTheTree | treeModel |  |  | no verification | SpecStatus::implemented |
| 1.27.1 | TREE-27.1 | showValue | treeModel (via TREE-27 expressionsInTheTree) |  |  | no verification | SpecStatus::implemented |
| 1.28 | TREE-28 | scopedSearchAndShownIn | treeModel; searchBoxHost; diagramIndex; diagramCommandBinding |  |  | no verification | SpecStatus::implemented |
| 1.28.1 | TREE-28.1 | deleteADiagram | treeModel (via TREE-28 scopedSearchAndShownIn); searchBoxHost (via TREE-28 scopedSearchAndShownIn); diagramIndex (via TREE-28 scopedSearchAndShownIn); diagramCommandBinding (via TREE-28 scopedSearchAndShownIn) |  |  | no verification | SpecStatus::implemented |


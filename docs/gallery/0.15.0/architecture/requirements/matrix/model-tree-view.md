_Exported from package `ReqModelTreeView` on 2026-12-24T15:29:18Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | MTV | ModelTreeViewCapability | ExtensionHost; RustCore |  |  | no verification |
| 1.1 | MTV-01 | NativeTreeViewOfModelHierarchy | ModelTreeView |  |  | no verification |
| 1.1.1 | MTV-01.1 | WorkspaceWithSysMLFilesInFolders | ModelTreeView (via MTV-01 NativeTreeViewOfModelHierarchy) |  |  | no verification |
| 1.1.2 | MTV-01.2 | DiagramsView | ModelTreeView (via MTV-01 NativeTreeViewOfModelHierarchy) |  |  | no verification |
| 1.1.3 | MTV-01.3 | WorkspaceWithoutDiagrams | ModelTreeView (via MTV-01 NativeTreeViewOfModelHierarchy) |  |  | no verification |
| 1.1.4 | MTV-01.4 | AllView | ModelTreeView (via MTV-01 NativeTreeViewOfModelHierarchy) |  |  | no verification |
| 1.1.5 | MTV-01.5 | MultiRootWorkspace | ModelTreeView (via MTV-01 NativeTreeViewOfModelHierarchy) |  |  | no verification |
| 1.1.6 | MTV-01.6 | WorkspaceWithoutSysMLFiles | ModelTreeView (via MTV-01 NativeTreeViewOfModelHierarchy) |  |  | no verification |
| 1.1.7 | MTV-01.7 | NoWorkspaceFolder | ModelTreeView (via MTV-01 NativeTreeViewOfModelHierarchy) |  |  | no verification |
| 1.2 | MTV-02 | FoldersWithoutSysMLFiles | ModelTreeView |  |  | no verification |
| 1.2.1 | MTV-02.1 | FolderWithNoSysMLFiles | ModelTreeView (via MTV-02 FoldersWithoutSysMLFiles) |  |  | no verification |
| 1.2.2 | MTV-02.2 | ExcludedFolder | ModelTreeView (via MTV-02 FoldersWithoutSysMLFiles) |  |  | no verification |
| 1.2.3 | MTV-02.3 | FolderCreatedOrDeleted | ModelTreeView (via MTV-02 FoldersWithoutSysMLFiles) |  |  | no verification |
| 1.3 | MTV-03 | ElementPresentation | ModelTreeView |  |  | no verification |
| 1.3.1 | MTV-03.1 | TypedUsage | ModelTreeView (via MTV-03 ElementPresentation) |  |  | no verification |
| 1.4 | MTV-04 | NavigationFromTree | ModelTreeView |  |  | no verification |
| 1.4.1 | MTV-04.1 | RevealInSource | ModelTreeView (via MTV-04 NavigationFromTree) |  |  | no verification |
| 1.5 | MTV-05 | TreeReflectsModelChanges | ModelTreeView; ModelMirror |  |  | no verification |
| 1.5.1 | MTV-05.1 | TextEditAddsElement | ModelTreeView (via MTV-05 TreeReflectsModelChanges); ModelMirror (via MTV-05 TreeReflectsModelChanges) |  |  | no verification |
| 1.6 | MTV-06 | TreeAndTextSelectionSync | ModelTreeView |  |  | no verification |
| 1.6.1 | MTV-06.1 | CursorOnDeclaration | ModelTreeView (via MTV-06 TreeAndTextSelectionSync) |  |  | no verification |
| 1.7 | MTV-07 | DiagramListKeptCurrentWithoutPollingTheWorkspace | ModelTreeView |  |  | no verification |
| 1.7.1 | MTV-07.1 | DiagramDeletedFromAJustCreatedFolder | ModelTreeView (via MTV-07 DiagramListKeptCurrentWithoutPollingTheWorkspace) |  |  | no verification |
| 1.7.2 | MTV-07.2 | IdleWorkspace | ModelTreeView (via MTV-07 DiagramListKeptCurrentWithoutPollingTheWorkspace) |  |  | no verification |
| 1.8 | MTV-08 | SearchAboveTheTree | SidebarViews; ModelTreeView |  |  | no verification |
| 1.8.1 | MTV-08.1 | SearchBoxIsNotPartOfTheTree | SidebarViews (via MTV-08 SearchAboveTheTree); ModelTreeView (via MTV-08 SearchAboveTheTree) |  |  | no verification |
| 1.8.2 | MTV-08.2 | SearchForAnElement | SidebarViews (via MTV-08 SearchAboveTheTree); ModelTreeView (via MTV-08 SearchAboveTheTree) |  |  | no verification |
| 1.8.3 | MTV-08.3 | SearchInTheDiagramsView | SidebarViews (via MTV-08 SearchAboveTheTree); ModelTreeView (via MTV-08 SearchAboveTheTree) |  |  | no verification |
| 1.8.4 | MTV-08.4 | NoMatch | SidebarViews (via MTV-08 SearchAboveTheTree); ModelTreeView (via MTV-08 SearchAboveTheTree) |  |  | no verification |
| 1.8.5 | MTV-08.5 | ClearSearch | SidebarViews (via MTV-08 SearchAboveTheTree); ModelTreeView (via MTV-08 SearchAboveTheTree) |  |  | no verification |
| 1.9 | MTV-09 | DeleteASysMLFileFromTheTree | ModelService; ModelEditHost |  |  | no verification |
| 1.9.1 | MTV-09.1 | DeleteAnUnreferencedFile | ModelService (via MTV-09 DeleteASysMLFileFromTheTree); ModelEditHost (via MTV-09 DeleteASysMLFileFromTheTree) |  |  | no verification |
| 1.9.2 | MTV-09.2 | DeleteAReferencedFile | ModelService (via MTV-09 DeleteASysMLFileFromTheTree); ModelEditHost (via MTV-09 DeleteASysMLFileFromTheTree) |  |  | no verification |
| 1.9.3 | MTV-09.3 | Cancel | ModelService (via MTV-09 DeleteASysMLFileFromTheTree); ModelEditHost (via MTV-09 DeleteASysMLFileFromTheTree) |  |  | no verification |
| 1.9.4 | MTV-09.4 | UnsavedChanges | ModelService (via MTV-09 DeleteASysMLFileFromTheTree); ModelEditHost (via MTV-09 DeleteASysMLFileFromTheTree) |  |  | no verification |
| 1.10 | MTV-10 | DiagramActionsFromTree | DiagramCommands; DiagramEditorPanel |  |  | no verification |
| 1.10.1 | MTV-10.1 | ShowInDiagrams | DiagramCommands (via MTV-10 DiagramActionsFromTree); DiagramEditorPanel (via MTV-10 DiagramActionsFromTree) |  |  | no verification |
| 1.10.2 | MTV-10.2 | AddToActiveDiagram | DiagramCommands (via MTV-10 DiagramActionsFromTree); DiagramEditorPanel (via MTV-10 DiagramActionsFromTree) |  |  | no verification |
| 1.10.3 | MTV-10.3 | DiagramSelection | DiagramCommands (via MTV-10 DiagramActionsFromTree); DiagramEditorPanel (via MTV-10 DiagramActionsFromTree) |  |  | no verification |
| 1.11 | MTV-11 | TreeActionsEditTheModel | ModelEditHost; ModelService |  |  | no verification |
| 1.11.1 | MTV-11.1 | DeleteFromTree | ModelEditHost (via MTV-11 TreeActionsEditTheModel); ModelService (via MTV-11 TreeActionsEditTheModel) |  |  | no verification |
| 1.12 | MTV-12 | TreeDragIsTestedEndToEnd | ModelTreeView; Renderer |  |  | no verification |
| 1.12.1 | MTV-12.1 | DropPosition | ModelTreeView (via MTV-12 TreeDragIsTestedEndToEnd); Renderer (via MTV-12 TreeDragIsTestedEndToEnd) |  |  | no verification |
| 1.13 | MTV-13 | NewDiagramOnAFile | DiagramCommands; DiagramState |  |  | no verification |
| 1.13.1 | MTV-13.1 | OnePackage | DiagramCommands (via MTV-13 NewDiagramOnAFile); DiagramState (via MTV-13 NewDiagramOnAFile) |  |  | no verification |
| 1.13.2 | MTV-13.2 | SeveralPackages | DiagramCommands (via MTV-13 NewDiagramOnAFile); DiagramState (via MTV-13 NewDiagramOnAFile) |  |  | no verification |
| 1.13.3 | MTV-13.3 | EmptyFile | DiagramCommands (via MTV-13 NewDiagramOnAFile); DiagramState (via MTV-13 NewDiagramOnAFile) |  |  | no verification |
| 1.14 | MTV-14 | TitleBarActions | Activation; TreeActions |  |  | no verification |
| 1.14.1 | MTV-14.1 | CollapseAll | Activation (via MTV-14 TitleBarActions); TreeActions (via MTV-14 TitleBarActions) |  |  | no verification |
| 1.14.2 | MTV-14.2 | Refresh | Activation (via MTV-14 TitleBarActions); TreeActions (via MTV-14 TitleBarActions) |  |  | no verification |
| 1.15 | MTV-15 | NewFileAndNewFolderTarget | TreeActions |  |  | no verification |
| 1.15.1 | MTV-15.1 | SelectedElement | TreeActions (via MTV-15 NewFileAndNewFolderTarget) |  |  | no verification |
| 1.16 | MTV-16 | PlaceholderRowWithLiveName | TreeActions |  |  | no verification |
| 1.16.1 | MTV-16.1 | LiveLabel | TreeActions (via MTV-16 PlaceholderRowWithLiveName) |  |  | no verification |
| 1.16.2 | MTV-16.2 | Create | TreeActions (via MTV-16 PlaceholderRowWithLiveName) |  |  | no verification |
| 1.16.3 | MTV-16.3 | Cancel | TreeActions (via MTV-16 PlaceholderRowWithLiveName) |  |  | no verification |
| 1.17 | MTV-17 | NameValidation | TreeActions |  |  | no verification |
| 1.17.1 | MTV-17.1 | Duplicate | TreeActions (via MTV-17 NameValidation) |  |  | no verification |
| 1.18 | MTV-18 | CreateRelationshipInTheTree | TreeActions; RelationEdits; ModelService |  |  | no verification |
| 1.18.1 | MTV-18.1 | FromTheTree | TreeActions (via MTV-18 CreateRelationshipInTheTree); RelationEdits (via MTV-18 CreateRelationshipInTheTree); ModelService (via MTV-18 CreateRelationshipInTheTree) |  |  | no verification |
| 1.19 | MTV-19 | RedefineActionOnInheritedFeatures | ModelEditHost; RelationEdits |  |  | no verification |
| 1.19.1 | MTV-19.1 | RedefineFromTheTree | ModelEditHost (via MTV-19 RedefineActionOnInheritedFeatures); RelationEdits (via MTV-19 RedefineActionOnInheritedFeatures) |  |  | no verification |
| 1.19.2 | MTV-19.2 | NotRedefinable | ModelEditHost (via MTV-19 RedefineActionOnInheritedFeatures); RelationEdits (via MTV-19 RedefineActionOnInheritedFeatures) |  |  | no verification |
| 1.20 | MTV-20 | FindAndReplaceInModel | ModelEditHost; RenameMove |  |  | no verification |
| 1.20.1 | MTV-20.1 | OpenFromTheTree | ModelEditHost (via MTV-20 FindAndReplaceInModel); RenameMove (via MTV-20 FindAndReplaceInModel) |  |  | no verification |
| 1.21 | MTV-21 | SelectionFollowsIntoOpenDiagrams | Activation; DiagramNavigation |  |  | no verification |
| 1.21.1 | MTV-21.1 | FollowSelection | Activation (via MTV-21 SelectionFollowsIntoOpenDiagrams); DiagramNavigation (via MTV-21 SelectionFollowsIntoOpenDiagrams) |  |  | no verification |
| 1.21.2 | MTV-21.2 | ANewerSelectionStays | Activation (via MTV-21 SelectionFollowsIntoOpenDiagrams); DiagramNavigation (via MTV-21 SelectionFollowsIntoOpenDiagrams) |  |  | no verification |
| 1.22 | MTV-22 | TreeFiltersAndLibraries | ModelTreeView |  |  | no verification |
| 1.22.1 | MTV-22.1 | EditInLibraryRefused | ModelTreeView (via MTV-22 TreeFiltersAndLibraries) |  |  | no verification |
| 1.23 | MTV-23 | DragAndDropMove | ModelTreeView; RenameMove; ModelService |  |  | no verification |
| 1.23.1 | MTV-23.1 | InvalidTarget | ModelTreeView (via MTV-23 DragAndDropMove); RenameMove (via MTV-23 DragAndDropMove); ModelService (via MTV-23 DragAndDropMove) |  |  | no verification |
| 1.24 | MTV-24 | InheritanceAndStructureTrees | ModelTreeView |  |  | no verification |
| 1.24.1 | MTV-24.1 | Specializations | ModelTreeView (via MTV-24 InheritanceAndStructureTrees) |  |  | no verification |
| 1.25 | MTV-25 | TreeOptions | ModelTreeView |  |  | no verification |
| 1.25.1 | MTV-25.1 | QualifiedNames | ModelTreeView (via MTV-25 TreeOptions) |  |  | no verification |
| 1.26 | MTV-26 | ExpressionsInTheTree | ModelTreeView |  |  | no verification |
| 1.26.1 | MTV-26.1 | ShowValue | ModelTreeView (via MTV-26 ExpressionsInTheTree) |  |  | no verification |
| 1.27 | MTV-27 | ScopedSearchAndShownIn | ModelTreeView; DiagramState; DiagramCommands |  |  | no verification |
| 1.27.1 | MTV-27.1 | DeleteADiagram | ModelTreeView (via MTV-27 ScopedSearchAndShownIn); DiagramState (via MTV-27 ScopedSearchAndShownIn); DiagramCommands (via MTV-27 ScopedSearchAndShownIn) |  |  | no verification |

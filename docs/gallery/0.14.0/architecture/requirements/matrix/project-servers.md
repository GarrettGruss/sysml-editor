_Exported from package `ReqProjectServers` on 2026-12-23T21:38:57Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PSV | ProjectServersCapability | LanguageServer; ExtensionHost; RustCore |  |  | no verification |
| 1.1 | PSV-01 | OneModelPerProject | ProjectState |  |  | no verification |
| 1.1.1 | PSV-01.1 | SamePackageNameInTwoProjects | ProjectState (via PSV-01 OneModelPerProject) |  |  | no verification |
| 1.2 | PSV-02 | FoldersWithoutAManifest | ProjectState |  |  | no verification |
| 1.2.1 | PSV-02.1 | TwoPlainFolders | ProjectState (via PSV-02 FoldersWithoutAManifest) |  |  | no verification |
| 1.2.2 | PSV-02.2 | RepositoryWithOneProjectInASubfolder | ProjectState (via PSV-02 FoldersWithoutAManifest) |  |  | no verification |
| 1.3 | PSV-03 | ProjectOfAFile | ProjectState; Scope |  |  | no verification |
| 1.3.1 | PSV-03.1 | NestedProject | ProjectState (via PSV-03 ProjectOfAFile); Scope (via PSV-03 ProjectOfAFile) |  |  | no verification |
| 1.4 | PSV-04 | DocumentsOutsideEveryProject | ProjectState |  |  | no verification |
| 1.4.1 | PSV-04.1 | FileFromElsewhere | ProjectState (via PSV-04 DocumentsOutsideEveryProject) |  |  | no verification |
| 1.5 | PSV-05 | DiagramsOfAProject | ProjectState; DiagramFile |  |  | no verification |
| 1.5.1 | PSV-05.1 | ElementOfASiblingProject | ProjectState (via PSV-05 DiagramsOfAProject); DiagramFile (via PSV-05 DiagramsOfAProject) |  |  | no verification |
| 1.6 | PSV-06 | ProjectOfACall | ProjectState; ServerLink |  |  | no verification |
| 1.6.1 | PSV-06.1 | FileDecides | ProjectState (via PSV-06 ProjectOfACall); ServerLink (via PSV-06 ProjectOfACall) |  |  | no verification |
| 1.6.2 | PSV-06.2 | AmbiguousElement | ProjectState (via PSV-06 ProjectOfACall); ServerLink (via PSV-06 ProjectOfACall) |  |  | no verification |
| 1.6.3 | PSV-06.3 | ActiveEditor | ProjectState (via PSV-06 ProjectOfACall); ServerLink (via PSV-06 ProjectOfACall) |  |  | no verification |
| 1.7 | PSV-23 | ProjectNamedWithOneModel | ProjectState; ServerLink |  |  | no verification |
| 1.7.1 | PSV-23.1 | SettingOff | ProjectState (via PSV-23 ProjectNamedWithOneModel); ServerLink (via PSV-23 ProjectNamedWithOneModel) |  |  | no verification |
| 1.8 | PSV-07 | CallsThatList | ProjectState |  |  | no verification |
| 1.8.1 | PSV-07.1 | ListFiles | ProjectState (via PSV-07 CallsThatList) |  |  | no verification |
| 1.9 | PSV-08 | CommandLineInAnOpenWorkspace | HeadlessAccess |  |  | no verification |
| 1.9.1 | PSV-08.1 | RenameFromAProjectFolder | HeadlessAccess (via PSV-08 CommandLineInAnOpenWorkspace) |  |  | no verification |
| 1.10 | PSV-09 | IDFilePerProject | ElementIds; ProjectState |  |  | no verification |
| 1.10.1 | PSV-09.1 | DeleteInOneProject | ElementIds (via PSV-09 IDFilePerProject); ProjectState (via PSV-09 IDFilePerProject) |  |  | no verification |
| 1.11 | PSV-10 | MigrationOfASharedIDFile | ElementIds; ProjectState |  |  | no verification |
| 1.11.1 | PSV-10.1 | TwoRoots | ElementIds (via PSV-10 MigrationOfASharedIDFile); ProjectState (via PSV-10 MigrationOfASharedIDFile) |  |  | no verification |
| 1.11.2 | PSV-10.2 | ProjectHasItsOwnIDFile | ElementIds (via PSV-10 MigrationOfASharedIDFile); ProjectState (via PSV-10 MigrationOfASharedIDFile) |  |  | no verification |
| 1.12 | PSV-11 | MigrationLosesNoEntry | ElementIds |  |  | no verification |
| 1.12.1 | PSV-11.1 | TargetCannotBeWritten | ElementIds (via PSV-11 MigrationLosesNoEntry) |  |  | no verification |
| 1.12.2 | PSV-11.2 | FolderNotOpen | ElementIds (via PSV-11 MigrationLosesNoEntry) |  |  | no verification |
| 1.13 | PSV-12 | DependenciesBetweenOpenProjects | ProjectState |  |  | no verification |
| 1.13.1 | PSV-12.1 | DependencyChange | ProjectState (via PSV-12 DependenciesBetweenOpenProjects) |  |  | no verification |
| 1.14 | PSV-13 | EditingAnOpenDependency | PlanService |  |  | no verification |
| 1.14.1 | PSV-13.1 | EditFromADiagram | PlanService (via PSV-13 EditingAnOpenDependency) |  |  | no verification |
| 1.15 | PSV-14 | RenameAcrossOpenProjects | FollowService; RenameMove |  |  | no verification |
| 1.15.1 | PSV-14.1 | RenameInADependency | FollowService (via PSV-14 RenameAcrossOpenProjects); RenameMove (via PSV-14 RenameAcrossOpenProjects) |  |  | no verification |
| 1.15.2 | PSV-14.2 | RenameFromAReference | FollowService (via PSV-14 RenameAcrossOpenProjects); RenameMove (via PSV-14 RenameAcrossOpenProjects) |  |  | no verification |
| 1.15.3 | PSV-14.3 | DependentCannotFollow | FollowService (via PSV-14 RenameAcrossOpenProjects); RenameMove (via PSV-14 RenameAcrossOpenProjects) |  |  | no verification |
| 1.16 | PSV-24 | FindAndReplaceAcrossOpenProjects | FollowService; RenameMove; ModelEditHost |  |  | no verification |
| 1.16.1 | PSV-24.1 | SeveralNamesInOneReference | FollowService (via PSV-24 FindAndReplaceAcrossOpenProjects); RenameMove (via PSV-24 FindAndReplaceAcrossOpenProjects); ModelEditHost (via PSV-24 FindAndReplaceAcrossOpenProjects) |  |  | no verification |
| 1.16.2 | PSV-24.2 | DependentWithUnsavedText | FollowService (via PSV-24 FindAndReplaceAcrossOpenProjects); RenameMove (via PSV-24 FindAndReplaceAcrossOpenProjects); ModelEditHost (via PSV-24 FindAndReplaceAcrossOpenProjects) |  |  | no verification |
| 1.16.3 | PSV-24.3 | DependentThatCannotFollow | FollowService (via PSV-24 FindAndReplaceAcrossOpenProjects); RenameMove (via PSV-24 FindAndReplaceAcrossOpenProjects); ModelEditHost (via PSV-24 FindAndReplaceAcrossOpenProjects) |  |  | no verification |
| 1.16.4 | PSV-24.4 | DocumentationOnly | FollowService (via PSV-24 FindAndReplaceAcrossOpenProjects); RenameMove (via PSV-24 FindAndReplaceAcrossOpenProjects); ModelEditHost (via PSV-24 FindAndReplaceAcrossOpenProjects) |  |  | no verification |
| 1.17 | PSV-25 | EqualNamesInAProjectAndItsDependency | DiagramState; DiagramLint; CheckReport; RenameMove; PlanCore |  |  | no verification |
| 1.17.1 | PSV-25.1 | RenameInTheDependency | DiagramState (via PSV-25 EqualNamesInAProjectAndItsDependency); DiagramLint (via PSV-25 EqualNamesInAProjectAndItsDependency); CheckReport (via PSV-25 EqualNamesInAProjectAndItsDependency); RenameMove (via PSV-25 EqualNamesInAProjectAndItsDependency); PlanCore (via PSV-25 EqualNamesInAProjectAndItsDependency) |  |  | no verification |
| 1.17.2 | PSV-25.2 | AddTheDependencySElementToADiagram | DiagramState (via PSV-25 EqualNamesInAProjectAndItsDependency); DiagramLint (via PSV-25 EqualNamesInAProjectAndItsDependency); CheckReport (via PSV-25 EqualNamesInAProjectAndItsDependency); RenameMove (via PSV-25 EqualNamesInAProjectAndItsDependency); PlanCore (via PSV-25 EqualNamesInAProjectAndItsDependency) |  |  | no verification |
| 1.18 | PSV-26 | DependencyFilesInADiagram | DiagramState; ServerLoop; DiagramTools |  |  | no verification |
| 1.18.1 | PSV-26.1 | FolderWithAnotherName | DiagramState (via PSV-26 DependencyFilesInADiagram); ServerLoop (via PSV-26 DependencyFilesInADiagram); DiagramTools (via PSV-26 DependencyFilesInADiagram) |  |  | no verification |
| 1.19 | PSV-15 | DeleteAcrossOpenProjects | FollowService; RenameMove; ModelEditHost |  |  | no verification |
| 1.19.1 | PSV-15.1 | ElementUsedInADependent | FollowService (via PSV-15 DeleteAcrossOpenProjects); RenameMove (via PSV-15 DeleteAcrossOpenProjects); ModelEditHost (via PSV-15 DeleteAcrossOpenProjects) |  |  | no verification |
| 1.20 | PSV-16 | DependentsThatAreNotOpen | FollowService |  |  | no verification |
| 1.20.1 | PSV-16.1 | ProjectBelowAnotherProject | FollowService (via PSV-16 DependentsThatAreNotOpen) |  |  | no verification |
| 1.21 | PSV-17 | OtherEditsStayInOneProject | ProjectState; ModelTreeView |  |  | no verification |
| 1.21.1 | PSV-17.1 | MoveBetweenProjects | ProjectState (via PSV-17 OtherEditsStayInOneProject); ModelTreeView (via PSV-17 OtherEditsStayInOneProject) |  |  | no verification |
| 1.21.2 | PSV-17.2 | MoveThatBreaksAReferenceElsewhere | ProjectState (via PSV-17 OtherEditsStayInOneProject); ModelTreeView (via PSV-17 OtherEditsStayInOneProject) |  |  | no verification |
| 1.22 | PSV-18 | UndoWithSeveralProjects | ModelService; ModelEditHost |  |  | no verification |
| 1.22.1 | PSV-18.1 | EditsInTwoProjects | ModelService (via PSV-18 UndoWithSeveralProjects); ModelEditHost (via PSV-18 UndoWithSeveralProjects) |  |  | no verification |
| 1.23 | PSV-19 | AddingAndRemovingFolders | ServerLink; ProjectState |  |  | no verification |
| 1.23.1 | PSV-19.1 | RemoveAFolder | ServerLink (via PSV-19 AddingAndRemovingFolders); ProjectState (via PSV-19 AddingAndRemovingFolders) |  |  | no verification |
| 1.24 | PSV-27 | FromOneProjectToSeveralAndBack | ServerLink |  |  | no verification |
| 1.24.1 | PSV-27.1 | SecondManifest | ServerLink (via PSV-27 FromOneProjectToSeveralAndBack) |  |  | no verification |
| 1.24.2 | PSV-27.2 | ManifestDeleted | ServerLink (via PSV-27 FromOneProjectToSeveralAndBack) |  |  | no verification |
| 1.25 | PSV-20 | ManifestsCreatedAndDeleted | ProjectState; ServerLink |  |  | no verification |
| 1.25.1 | PSV-20.1 | NewManifest | ProjectState (via PSV-20 ManifestsCreatedAndDeleted); ServerLink (via PSV-20 ManifestsCreatedAndDeleted) |  |  | no verification |
| 1.26 | PSV-21 | ModelViewWithSeveralProjects | ModelTreeView |  |  | no verification |
| 1.26.1 | PSV-21.1 | TwoProjects | ModelTreeView (via PSV-21 ModelViewWithSeveralProjects) |  |  | no verification |
| 1.27 | PSV-22 | OneProjectUnchanged | ProjectState |  |  | no verification |
| 1.27.1 | PSV-22.1 | OneProject | ProjectState (via PSV-22 OneProjectUnchanged) |  |  | no verification |

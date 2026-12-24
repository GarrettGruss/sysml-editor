_Exported from package `ReqProjectServers` on 2026-12-23T21:38:47Z. A snapshot: regenerate it to refresh._

# ReqProjectServers <!-- qn: ReqProjectServers -->

1 **PSV ProjectServersCapability** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability -->

Several projects (folders with a `sysml.toml`) in one window, each with its own model: which project an element, an edit, a diagram and an agent call belong to, how dependencies are followed, and how the feature is switched off without losing element IDs.

- Satisfied by: LanguageServer, ExtensionHost, RustCore

1.1 **PSV-01 OneModelPerProject** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::OneModelPerProject -->

The language server SHALL keep a separate model for each project of the workspace in one server process. Names, references, renames, completion and diagnostics of a project SHALL use only that project's files, its declared dependencies and the standard library.

- Satisfied by: ProjectState

1.1.1 **PSV-01.1 SamePackageNameInTwoProjects** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::OneModelPerProject::SamePackageNameInTwoProjects -->

WHEN two projects of one workspace each declare a package named `Vehicle` THEN each resolves and lists its own `Vehicle`, and renaming one changes no file of the other

1.2 **PSV-02 FoldersWithoutAManifest** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FoldersWithoutAManifest -->

Workspace folders that have no `sysml.toml` at or above them SHALL share one model, in which names resolve between the folders.

- Satisfied by: ProjectState

1.2.1 **PSV-02.1 TwoPlainFolders** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FoldersWithoutAManifest::TwoPlainFolders -->

WHEN a workspace has two folders without a manifest and a file in one names a package of the other THEN the name resolves

1.2.2 **PSV-02.2 RepositoryWithOneProjectInASubfolder** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FoldersWithoutAManifest::RepositoryWithOneProjectInASubfolder -->

WHEN the opened folder has no manifest and no model file outside one nested project THEN the workspace has one project

1.3 **PSV-03 ProjectOfAFile** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ProjectOfAFile -->

A file SHALL belong to the project with the nearest root above it.

- Satisfied by: ProjectState, Scope

1.3.1 **PSV-03.1 NestedProject** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ProjectOfAFile::NestedProject -->

WHEN a file lies in a nested project below a workspace folder without a manifest THEN it belongs to the nested project only

1.4 **PSV-04 DocumentsOutsideEveryProject** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DocumentsOutsideEveryProject -->

An open document that belongs to no project and to no dependency of one SHALL belong to the model of the folders without a manifest, and SHALL NOT appear in any project.

- Satisfied by: ProjectState

1.4.1 **PSV-04.1 FileFromElsewhere** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DocumentsOutsideEveryProject::FileFromElsewhere -->

WHEN a user opens a file outside every workspace folder that declares a package of the same name as a project's THEN the project's names and diagnostics do not change

1.5 **PSV-05 DiagramsOfAProject** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DiagramsOfAProject -->

A diagram SHALL resolve in the project that contains its file. It SHALL show elements of another project only when that project is a declared dependency.

- Satisfied by: ProjectState, DiagramFile

1.5.1 **PSV-05.1 ElementOfASiblingProject** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DiagramsOfAProject::ElementOfASiblingProject -->

WHEN a diagram names an element of an open project that is not a declared dependency THEN the node is shown as unresolved

1.6 **PSV-06 ProjectOfACall** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ProjectOfACall -->

A model request or agent tool call SHALL run in the project given by its `project` argument, else in the one project to which every file, diagram and element it names belongs, else in the only project. Any other call SHALL be refused with `project-ambiguous`, the names and roots of the projects, and no change.

- Satisfied by: ProjectState, ServerLink

1.6.1 **PSV-06.1 FileDecides** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ProjectOfACall::FileDecides -->

WHEN an agent calls a tool with a file path inside the second project THEN the call runs in the second project

1.6.2 **PSV-06.2 AmbiguousElement** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ProjectOfACall::AmbiguousElement -->

WHEN an agent calls a write tool with a qualified name that exists in both projects and no `project` THEN the call is refused with `project-ambiguous` and nothing changes

1.6.3 **PSV-06.3 ActiveEditor** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ProjectOfACall::ActiveEditor -->

WHEN the same call is made while a file of the first project is the active editor THEN it is refused in the same way

1.7 **PSV-23 ProjectNamedWithOneModel** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ProjectNamedWithOneModel -->

While all folders share one model, a write call that names a `project` SHALL be refused with no change when it would change a file of another project or when no single open project has that name.

- Satisfied by: ProjectState, ServerLink

1.7.1 **PSV-23.1 SettingOff** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ProjectNamedWithOneModel::SettingOff -->

WHEN `sysml.project.separateModels` is off, both projects declare `Core`, and an agent creates an element in `Core` with the project whose `Core` is not the one found THEN the call is refused and neither project changes

1.8 **PSV-07 CallsThatList** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::CallsThatList -->

A tool call that lists files, diagrams, elements or problems and names no project SHALL answer for every project, each result with its project.

- Satisfied by: ProjectState

1.8.1 **PSV-07.1 ListFiles** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::CallsThatList::ListFiles -->

WHEN `sysml_list_files` runs without arguments in a workspace with two projects THEN the files of both are returned, each with its project

1.9 **PSV-08 CommandLineInAnOpenWorkspace** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::CommandLineInAnOpenWorkspace -->

A CLI command that reaches a running server SHALL act on the project of the folder it was started in.

- Satisfied by: HeadlessAccess

1.9.1 **PSV-08.1 RenameFromAProjectFolder** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::CommandLineInAnOpenWorkspace::RenameFromAProjectFolder -->

WHEN `sysml rename` runs in the folder of the second project while VS Code has both open THEN the element of the second project is renamed

1.10 **PSV-09 IDFilePerProject** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::IDFilePerProject -->

Each project SHALL keep its element IDs in `.sysml/ids.json` at its own root, for its own files only, with paths relative to that root.

- Satisfied by: ElementIds, ProjectState

1.10.1 **PSV-09.1 DeleteInOneProject** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::IDFilePerProject::DeleteInOneProject -->

WHEN a file of project B is deleted THEN project A's `.sysml/ids.json` is not written

1.11 **PSV-10 MigrationOfASharedIDFile** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::MigrationOfASharedIDFile -->

An ID file that holds entries of other open projects SHALL be divided when it is loaded, after a backup copy is made. Each entry SHALL be moved to the ID file of the project its file belongs to, with its ID unchanged. Where that ID file already has entries for the same file, those SHALL be kept instead.

- Satisfied by: ElementIds, ProjectState

1.11.1 **PSV-10.1 TwoRoots** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::MigrationOfASharedIDFile::TwoRoots -->

WHEN a workspace with two projects has one ID file at the first root with files of both THEN after loading, each project's ID file holds its own entries with the same IDs, and a backup of the old file exists

1.11.2 **PSV-10.2 ProjectHasItsOwnIDFile** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::MigrationOfASharedIDFile::ProjectHasItsOwnIDFile -->

WHEN the second project already has an ID file with other IDs for the same elements THEN those IDs are kept, and diagrams that used the other IDs still show the elements they have a hint for

1.12 **PSV-11 MigrationLosesNoEntry** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::MigrationLosesNoEntry -->

An entry SHALL be removed from the old ID file only after it was written to its new one, and an entry whose file belongs to no open project SHALL stay in the old file.

- Satisfied by: ElementIds

1.12.1 **PSV-11.1 TargetCannotBeWritten** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::MigrationLosesNoEntry::TargetCannotBeWritten -->

WHEN the second project's folder is read-only THEN the old ID file keeps its entries

1.12.2 **PSV-11.2 FolderNotOpen** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::MigrationLosesNoEntry::FolderNotOpen -->

WHEN the old ID file has entries of a folder that is not open now THEN they are unchanged after loading

1.13 **PSV-12 DependenciesBetweenOpenProjects** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DependenciesBetweenOpenProjects -->

The model of a project SHALL contain its `path` dependencies that are also open, with their unsaved edits, and SHALL update its diagnostics when they change. Problems in a file SHALL be shown once.

- Satisfied by: ProjectState

1.13.1 **PSV-12.1 DependencyChange** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DependenciesBetweenOpenProjects::DependencyChange -->

WHEN a declaration in project B is deleted in the editor and project A refers to it THEN A's references show as unresolved without a restart

1.14 **PSV-13 EditingAnOpenDependency** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::EditingAnOpenDependency -->

An edit of an element of an open dependency, made from the dependent project, SHALL be made in the element's own project. Elements of dependencies that are not open SHALL be read-only.

- Satisfied by: PlanService

1.14.1 **PSV-13.1 EditFromADiagram** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::EditingAnOpenDependency::EditFromADiagram -->

WHEN a user changes the multiplicity of B's part on a diagram of project A, with both open THEN B's file is changed and saved

1.15 **PSV-14 RenameAcrossOpenProjects** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::RenameAcrossOpenProjects -->

Renaming an element SHALL update its references in the files and diagrams of every open project that depends on its project, directly or through other projects, in one edit that one undo reverses.

- Satisfied by: FollowService, RenameMove

1.15.1 **PSV-14.1 RenameInADependency** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::RenameAcrossOpenProjects::RenameInADependency -->

WHEN an element of B with two references and one diagram node in project A is renamed THEN B and A are changed and saved, nothing in A becomes unresolved, and one undo restores both

1.15.2 **PSV-14.2 RenameFromAReference** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::RenameAcrossOpenProjects::RenameFromAReference -->

WHEN a user presses F2 on a reference in A to an element of B THEN the result is the same

1.15.3 **PSV-14.3 DependentCannotFollow** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::RenameAcrossOpenProjects::DependentCannotFollow -->

WHEN the new name would make a name in A resolve to another element THEN the rename is refused, names project A, and changes nothing

1.16 **PSV-24 FindAndReplaceAcrossOpenProjects** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FindAndReplaceAcrossOpenProjects -->

A Find and Replace that changes names SHALL update the references, diagrams and diagram lists of every open project that depends on the changed project, for all names in one step, in one edit that one undo reverses. A replacement in documentation text SHALL change nothing in dependents.

- Satisfied by: FollowService, RenameMove, ModelEditHost

1.16.1 **PSV-24.1 SeveralNamesInOneReference** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FindAndReplaceAcrossOpenProjects::SeveralNamesInOneReference -->

WHEN a replacement renames `Motor` and its part `motorShaft` in B, and project A writes `Lib::Motor::motorShaft` THEN the preview names A with its reference count, A's text and diagrams use both new names, nothing becomes unresolved, and one undo restores both projects

1.16.2 **PSV-24.2 DependentWithUnsavedText** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FindAndReplaceAcrossOpenProjects::DependentWithUnsavedText -->

WHEN a file of A has unsaved text and refers to a replaced name of B THEN the reference is updated in the editor's text and the unsaved text is kept

1.16.3 **PSV-24.3 DependentThatCannotFollow** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FindAndReplaceAcrossOpenProjects::DependentThatCannotFollow -->

WHEN a new name would make a name in A resolve to another element THEN the preview says that A blocks it, and applying it is refused with A's name and no change

1.16.4 **PSV-24.4 DocumentationOnly** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FindAndReplaceAcrossOpenProjects::DocumentationOnly -->

WHEN the replaced text occurs only in documentation of B THEN no file of A changes and no project A is reported

1.17 **PSV-25 EqualNamesInAProjectAndItsDependency** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::EqualNamesInAProjectAndItsDependency -->

Where a project and its dependency both declare a qualified name, an operation in the project SHALL act on the project's own element, and an edit of the dependency's element SHALL leave the project's own element, its references and its diagram nodes unchanged. The editor SHALL show a problem on the project's package and on a diagram that lists the dependency's file and shows the project's element of such a name.

- Satisfied by: DiagramState, DiagramLint, CheckReport, RenameMove, PlanCore

1.17.1 **PSV-25.1 RenameInTheDependency** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::EqualNamesInAProjectAndItsDependency::RenameInTheDependency -->

WHEN `Core::Frame` of B is renamed while A, which depends on B, has its own `Core::Frame` on a diagram THEN A's text and the node on its diagram are unchanged

1.17.2 **PSV-25.2 AddTheDependencySElementToADiagram** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::EqualNamesInAProjectAndItsDependency::AddTheDependencySElementToADiagram -->

WHEN a user adds B's `Core::Frame` to a diagram of A by drag, command or Display Related Elements THEN it is not added, and the message names both files

1.18 **PSV-26 DependencyFilesInADiagram** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DependencyFilesInADiagram -->

A diagram SHALL name a file of another project in `sources` as the name in that project's manifest followed by the path inside the project, in the editor and on the command line alike, and never by a path of the machine. Diagrams with older entries SHALL still open.

- Satisfied by: DiagramState, ServerLoop, DiagramTools

1.18.1 **PSV-26.1 FolderWithAnotherName** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DependencyFilesInADiagram::FolderWithAnotherName -->

WHEN project `lib` lies in a folder named `lib-checkout` and its element is added to a diagram of A THEN `sources` contains `lib/model.sysml`

1.19 **PSV-15 DeleteAcrossOpenProjects** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DeleteAcrossOpenProjects -->

Deleting an element SHALL list its uses in every open project that depends on its project, with the project of each, before the user confirms and in the result.

- Satisfied by: FollowService, RenameMove, ModelEditHost

1.19.1 **PSV-15.1 ElementUsedInADependent** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DeleteAcrossOpenProjects::ElementUsedInADependent -->

WHEN a user deletes an element of B that A uses twice THEN the confirmation lists the two uses and names project A

1.20 **PSV-16 DependentsThatAreNotOpen** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DependentsThatAreNotOpen -->

The result of a rename, a delete or a Find and Replace of names SHALL name each project inside the workspace folders that is not loaded and depends on the changed project, as not updated.

- Satisfied by: FollowService

1.20.1 **PSV-16.1 ProjectBelowAnotherProject** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::DependentsThatAreNotOpen::ProjectBelowAnotherProject -->

WHEN an element of B is renamed and a folder inside project A holds a manifest with a dependency on B that is not loaded THEN the result names that project as not updated

1.21 **PSV-17 OtherEditsStayInOneProject** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::OtherEditsStayInOneProject -->

An edit that would move or copy content from one project to another SHALL be refused with the names of both. The result of a move inside a project SHALL say how many references in which open dependents no longer resolve.

- Satisfied by: ProjectState, ModelTreeView

1.21.1 **PSV-17.1 MoveBetweenProjects** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::OtherEditsStayInOneProject::MoveBetweenProjects -->

WHEN a user drags an element from one project to a package of another THEN the move is refused and nothing changes

1.21.2 **PSV-17.2 MoveThatBreaksAReferenceElsewhere** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::OtherEditsStayInOneProject::MoveThatBreaksAReferenceElsewhere -->

WHEN a user drags an element of B to another package of B and project A refers to it once by its qualified name THEN the element is moved, no file of A changes, and the message says that one use in A no longer resolves

1.22 **PSV-18 UndoWithSeveralProjects** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::UndoWithSeveralProjects -->

Undo of a model edit SHALL restore the files of that edit, whichever project was edited since.

- Satisfied by: ModelService, ModelEditHost

1.22.1 **PSV-18.1 EditsInTwoProjects** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::UndoWithSeveralProjects::EditsInTwoProjects -->

WHEN a user edits project A, then project B, and undoes both edits THEN both projects have their original text

1.23 **PSV-19 AddingAndRemovingFolders** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::AddingAndRemovingFolders -->

While several projects are open before and after the change, adding or removing a workspace folder SHALL add or remove its project without a restart of the server and without a change to other projects.

- Satisfied by: ServerLink, ProjectState

1.23.1 **PSV-19.1 RemoveAFolder** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::AddingAndRemovingFolders::RemoveAFolder -->

WHEN a workspace folder is removed THEN its problems disappear, its element IDs are saved, and other projects are unchanged

1.24 **PSV-27 FromOneProjectToSeveralAndBack** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FromOneProjectToSeveralAndBack -->

When a workspace folder, a `sysml.toml` or a setting changes a window from one project to several, or back, the editor SHALL ask once to reload the window, and SHALL keep the model layout it started with until then. It SHALL NOT ask at start.

- Satisfied by: ServerLink

1.24.1 **PSV-27.1 SecondManifest** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FromOneProjectToSeveralAndBack::SecondManifest -->

WHEN a window has one project and a `sysml.toml` is created that makes a second one THEN a message asks to reload the window, once, and after the reload each project has its own model

1.24.2 **PSV-27.2 ManifestDeleted** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::FromOneProjectToSeveralAndBack::ManifestDeleted -->

WHEN one of two manifests is deleted THEN a message asks to reload the window

1.25 **PSV-20 ManifestsCreatedAndDeleted** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ManifestsCreatedAndDeleted -->

While several projects are open before and after the change, creating or deleting a `sysml.toml` SHALL move the files below it to the project they now belong to without a restart, keeping their element IDs and open buffers.

- Satisfied by: ProjectState, ServerLink

1.25.1 **PSV-20.1 NewManifest** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ManifestsCreatedAndDeleted::NewManifest -->

WHEN a window has several projects and a `sysml.toml` is created in a subfolder of a workspace folder that has no manifest THEN the files below it form a project of their own and their element IDs are unchanged

1.26 **PSV-21 ModelViewWithSeveralProjects** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ModelViewWithSeveralProjects -->

With two or more projects the Model view SHALL show one top-level node per project that contains that project's tree, and search results SHALL name their project.

- Satisfied by: ModelTreeView

1.26.1 **PSV-21.1 TwoProjects** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::ModelViewWithSeveralProjects::TwoProjects -->

WHEN a workspace has two projects THEN the first level lists both by name, each with its own packages

1.27 **PSV-22 OneProjectUnchanged** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::OneProjectUnchanged -->

In a workspace with one project the requests, replies, Model view and diagnostics SHALL be the same as before this change.

- Satisfied by: ProjectState

1.27.1 **PSV-22.1 OneProject** (requirement) <!-- qn: ReqProjectServers::ProjectServersCapability::OneProjectUnchanged::OneProject -->

WHEN a workspace has one project THEN the tree has no project node, tool replies have no `project` field and every existing golden output is byte-equal

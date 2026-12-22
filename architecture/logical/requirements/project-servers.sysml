package ReqProjectServers {
    private import Arch::*;
    requirement <'PSV'> ProjectServersCapability {
        doc /* Several projects (folders with a `sysml.toml`) in one window, each with its own model: which project an element, an edit, a diagram and an agent call belong to, how dependencies are followed, and how the feature is switched off without losing element IDs. */
        @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'PSV-01'> OneModelPerProject {
            doc /* The language server SHALL keep a separate model for each project of the workspace in one server process. Names, references, renames, completion and diagnostics of a project SHALL use only that project's files, its declared dependencies and the standard library. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "One model per project"; }
            @Status { value = "implemented"; }
            requirement <'PSV-01.1'> SamePackageNameInTwoProjects {
                doc /* WHEN two projects of one workspace each declare a package named `Vehicle` THEN each resolves and lists its own `Vehicle`, and renaming one changes no file of the other */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "One model per project: Same package name in two projects"; }
            }
        }
        requirement <'PSV-02'> FoldersWithoutAManifest {
            doc /* Workspace folders that have no `sysml.toml` at or above them SHALL share one model, in which names resolve between the folders. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Folders without a manifest"; }
            @Status { value = "implemented"; }
            requirement <'PSV-02.1'> TwoPlainFolders {
                doc /* WHEN a workspace has two folders without a manifest and a file in one names a package of the other THEN the name resolves */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Folders without a manifest: Two plain folders"; }
            }
            requirement <'PSV-02.2'> RepositoryWithOneProjectInASubfolder {
                doc /* WHEN the opened folder has no manifest and no model file outside one nested project THEN the workspace has one project */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Folders without a manifest: Repository with one project in a subfolder"; }
            }
        }
        requirement <'PSV-03'> ProjectOfAFile {
            doc /* A file SHALL belong to the project with the nearest root above it. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Project of a file"; }
            @Status { value = "implemented"; }
            requirement <'PSV-03.1'> NestedProject {
                doc /* WHEN a file lies in a nested project below a workspace folder without a manifest THEN it belongs to the nested project only */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Project of a file: Nested project"; }
            }
        }
        requirement <'PSV-04'> DocumentsOutsideEveryProject {
            doc /* An open document that belongs to no project and to no dependency of one SHALL belong to the model of the folders without a manifest, and SHALL NOT appear in any project. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Documents outside every project"; }
            @Status { value = "implemented"; }
            requirement <'PSV-04.1'> FileFromElsewhere {
                doc /* WHEN a user opens a file outside every workspace folder that declares a package of the same name as a project's THEN the project's names and diagnostics do not change */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Documents outside every project: File from elsewhere"; }
            }
        }
        requirement <'PSV-05'> DiagramsOfAProject {
            doc /* A diagram SHALL resolve in the project that contains its file. It SHALL show elements of another project only when that project is a declared dependency. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Diagrams of a project"; }
            @Status { value = "implemented"; }
            requirement <'PSV-05.1'> ElementOfASiblingProject {
                doc /* WHEN a diagram names an element of an open project that is not a declared dependency THEN the node is shown as unresolved */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Diagrams of a project: Element of a sibling project"; }
            }
        }
        requirement <'PSV-06'> ProjectOfACall {
            doc /* A model request or agent tool call SHALL run in the project given by its `project` argument, else in the one project to which every file, diagram and element it names belongs, else in the only project. Any other call SHALL be refused with `project-ambiguous`, the names and roots of the projects, and no change. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Project of a call"; }
            @Status { value = "implemented"; }
            requirement <'PSV-06.1'> FileDecides {
                doc /* WHEN an agent calls a tool with a file path inside the second project THEN the call runs in the second project */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Project of a call: File decides"; }
            }
            requirement <'PSV-06.2'> AmbiguousElement {
                doc /* WHEN an agent calls a write tool with a qualified name that exists in both projects and no `project` THEN the call is refused with `project-ambiguous` and nothing changes */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Project of a call: Ambiguous element"; }
            }
            requirement <'PSV-06.3'> ActiveEditor {
                doc /* WHEN the same call is made while a file of the first project is the active editor THEN it is refused in the same way */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Project of a call: Active editor"; }
            }
        }
        requirement <'PSV-23'> ProjectNamedWithOneModel {
            doc /* While all folders share one model, a write call that names a `project` SHALL be refused with no change when it would change a file of another project or when no single open project has that name. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Project named with one model"; }
            @Status { value = "implemented"; }
            requirement <'PSV-23.1'> SettingOff {
                doc /* WHEN `sysml.project.separateModels` is off, both projects declare `Core`, and an agent creates an element in `Core` with the project whose `Core` is not the one found THEN the call is refused and neither project changes */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Project named with one model: Setting off"; }
            }
        }
        requirement <'PSV-07'> CallsThatList {
            doc /* A tool call that lists files, diagrams, elements or problems and names no project SHALL answer for every project, each result with its project. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Calls that list"; }
            @Status { value = "implemented"; }
            requirement <'PSV-07.1'> ListFiles {
                doc /* WHEN `sysml_list_files` runs without arguments in a workspace with two projects THEN the files of both are returned, each with its project */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Calls that list: List files"; }
            }
        }
        requirement <'PSV-08'> CommandLineInAnOpenWorkspace {
            doc /* A CLI command that reaches a running server SHALL act on the project of the folder it was started in. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Command line in an open workspace"; }
            @Status { value = "implemented"; }
            requirement <'PSV-08.1'> RenameFromAProjectFolder {
                doc /* WHEN `sysml rename` runs in the folder of the second project while VS Code has both open THEN the element of the second project is renamed */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Command line in an open workspace: Rename from a project folder"; }
            }
        }
        requirement <'PSV-09'> IDFilePerProject {
            doc /* Each project SHALL keep its element IDs in `.sysml/ids.json` at its own root, for its own files only, with paths relative to that root. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "ID file per project"; }
            @Status { value = "implemented"; }
            requirement <'PSV-09.1'> DeleteInOneProject {
                doc /* WHEN a file of project B is deleted THEN project A's `.sysml/ids.json` is not written */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "ID file per project: Delete in one project"; }
            }
        }
        requirement <'PSV-10'> MigrationOfASharedIDFile {
            doc /* An ID file that holds entries of other open projects SHALL be divided when it is loaded, after a backup copy is made. Each entry SHALL be moved to the ID file of the project its file belongs to, with its ID unchanged. Where that ID file already has entries for the same file, those SHALL be kept instead. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Migration of a shared ID file"; }
            @Status { value = "implemented"; }
            requirement <'PSV-10.1'> TwoRoots {
                doc /* WHEN a workspace with two projects has one ID file at the first root with files of both THEN after loading, each project's ID file holds its own entries with the same IDs, and a backup of the old file exists */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Migration of a shared ID file: Two roots"; }
            }
            requirement <'PSV-10.2'> ProjectHasItsOwnIDFile {
                doc /* WHEN the second project already has an ID file with other IDs for the same elements THEN those IDs are kept, and diagrams that used the other IDs still show the elements they have a hint for */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Migration of a shared ID file: Project has its own ID file"; }
            }
        }
        requirement <'PSV-11'> MigrationLosesNoEntry {
            doc /* An entry SHALL be removed from the old ID file only after it was written to its new one, and an entry whose file belongs to no open project SHALL stay in the old file. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Migration loses no entry"; }
            @Status { value = "implemented"; }
            requirement <'PSV-11.1'> TargetCannotBeWritten {
                doc /* WHEN the second project's folder is read-only THEN the old ID file keeps its entries */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Migration loses no entry: Target cannot be written"; }
            }
            requirement <'PSV-11.2'> FolderNotOpen {
                doc /* WHEN the old ID file has entries of a folder that is not open now THEN they are unchanged after loading */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Migration loses no entry: Folder not open"; }
            }
        }
        requirement <'PSV-12'> DependenciesBetweenOpenProjects {
            doc /* The model of a project SHALL contain its `path` dependencies that are also open, with their unsaved edits, and SHALL update its diagnostics when they change. Problems in a file SHALL be shown once. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Dependencies between open projects"; }
            @Status { value = "implemented"; }
            requirement <'PSV-12.1'> DependencyChange {
                doc /* WHEN a declaration in project B is deleted in the editor and project A refers to it THEN A's references show as unresolved without a restart */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Dependencies between open projects: Dependency change"; }
            }
        }
        requirement <'PSV-13'> EditingAnOpenDependency {
            doc /* An edit of an element of an open dependency, made from the dependent project, SHALL be made in the element's own project. Elements of dependencies that are not open SHALL be read-only. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Editing an open dependency"; }
            @Status { value = "implemented"; }
            requirement <'PSV-13.1'> EditFromADiagram {
                doc /* WHEN a user changes the multiplicity of B's part on a diagram of project A, with both open THEN B's file is changed and saved */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Editing an open dependency: Edit from a diagram"; }
            }
        }
        requirement <'PSV-14'> RenameAcrossOpenProjects {
            doc /* Renaming an element SHALL update its references in the files and diagrams of every open project that depends on its project, directly or through other projects, in one edit that one undo reverses. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Rename across open projects"; }
            @Status { value = "implemented"; }
            requirement <'PSV-14.1'> RenameInADependency {
                doc /* WHEN an element of B with two references and one diagram node in project A is renamed THEN B and A are changed and saved, nothing in A becomes unresolved, and one undo restores both */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Rename across open projects: Rename in a dependency"; }
            }
            requirement <'PSV-14.2'> RenameFromAReference {
                doc /* WHEN a user presses F2 on a reference in A to an element of B THEN the result is the same */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Rename across open projects: Rename from a reference"; }
            }
            requirement <'PSV-14.3'> DependentCannotFollow {
                doc /* WHEN the new name would make a name in A resolve to another element THEN the rename is refused, names project A, and changes nothing */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Rename across open projects: Dependent cannot follow"; }
            }
        }
        requirement <'PSV-24'> FindAndReplaceAcrossOpenProjects {
            doc /* A Find and Replace that changes names SHALL update the references, diagrams and diagram lists of every open project that depends on the changed project, for all names in one step, in one edit that one undo reverses. A replacement in documentation text SHALL change nothing in dependents. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Find and Replace across open projects"; }
            @Status { value = "implemented"; }
            requirement <'PSV-24.1'> SeveralNamesInOneReference {
                doc /* WHEN a replacement renames `Motor` and its part `motorShaft` in B, and project A writes `Lib::Motor::motorShaft` THEN the preview names A with its reference count, A's text and diagrams use both new names, nothing becomes unresolved, and one undo restores both projects */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Find and Replace across open projects: Several names in one reference"; }
            }
            requirement <'PSV-24.2'> DependentWithUnsavedText {
                doc /* WHEN a file of A has unsaved text and refers to a replaced name of B THEN the reference is updated in the editor's text and the unsaved text is kept */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Find and Replace across open projects: Dependent with unsaved text"; }
            }
            requirement <'PSV-24.3'> DependentThatCannotFollow {
                doc /* WHEN a new name would make a name in A resolve to another element THEN the preview says that A blocks it, and applying it is refused with A's name and no change */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Find and Replace across open projects: Dependent that cannot follow"; }
            }
            requirement <'PSV-24.4'> DocumentationOnly {
                doc /* WHEN the replaced text occurs only in documentation of B THEN no file of A changes and no project A is reported */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Find and Replace across open projects: Documentation only"; }
            }
        }
        requirement <'PSV-25'> EqualNamesInAProjectAndItsDependency {
            doc /* Where a project and its dependency both declare a qualified name, an operation in the project SHALL act on the project's own element, and an edit of the dependency's element SHALL leave the project's own element, its references and its diagram nodes unchanged. The editor SHALL show a problem on the project's package and on a diagram that lists the dependency's file and shows the project's element of such a name. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Equal names in a project and its dependency"; }
            @Status { value = "implemented"; }
            requirement <'PSV-25.1'> RenameInTheDependency {
                doc /* WHEN `Core::Frame` of B is renamed while A, which depends on B, has its own `Core::Frame` on a diagram THEN A's text and the node on its diagram are unchanged */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Equal names in a project and its dependency: Rename in the dependency"; }
            }
            requirement <'PSV-25.2'> AddTheDependencySElementToADiagram {
                doc /* WHEN a user adds B's `Core::Frame` to a diagram of A by drag, command or Display Related Elements THEN it is not added, and the message names both files */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Equal names in a project and its dependency: Add the dependency's element to a diagram"; }
            }
        }
        requirement <'PSV-26'> DependencyFilesInADiagram {
            doc /* A diagram SHALL name a file of another project in `sources` as the name in that project's manifest followed by the path inside the project, in the editor and on the command line alike, and never by a path of the machine. Diagrams with older entries SHALL still open. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Dependency files in a diagram"; }
            @Status { value = "implemented"; }
            requirement <'PSV-26.1'> FolderWithAnotherName {
                doc /* WHEN project `lib` lies in a folder named `lib-checkout` and its element is added to a diagram of A THEN `sources` contains `lib/model.sysml` */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Dependency files in a diagram: Folder with another name"; }
            }
        }
        requirement <'PSV-15'> DeleteAcrossOpenProjects {
            doc /* Deleting an element SHALL list its uses in every open project that depends on its project, with the project of each, before the user confirms and in the result. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Delete across open projects"; }
            @Status { value = "implemented"; }
            requirement <'PSV-15.1'> ElementUsedInADependent {
                doc /* WHEN a user deletes an element of B that A uses twice THEN the confirmation lists the two uses and names project A */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Delete across open projects: Element used in a dependent"; }
            }
        }
        requirement <'PSV-16'> DependentsThatAreNotOpen {
            doc /* The result of a rename, a delete or a Find and Replace of names SHALL name each project inside the workspace folders that is not loaded and depends on the changed project, as not updated. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Dependents that are not open"; }
            @Status { value = "implemented"; }
            requirement <'PSV-16.1'> ProjectBelowAnotherProject {
                doc /* WHEN an element of B is renamed and a folder inside project A holds a manifest with a dependency on B that is not loaded THEN the result names that project as not updated */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Dependents that are not open: Project below another project"; }
            }
        }
        requirement <'PSV-17'> OtherEditsStayInOneProject {
            doc /* An edit that would move or copy content from one project to another SHALL be refused with the names of both. The result of a move inside a project SHALL say how many references in which open dependents no longer resolve. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Other edits stay in one project"; }
            @Status { value = "implemented"; }
            requirement <'PSV-17.1'> MoveBetweenProjects {
                doc /* WHEN a user drags an element from one project to a package of another THEN the move is refused and nothing changes */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Other edits stay in one project: Move between projects"; }
            }
            requirement <'PSV-17.2'> MoveThatBreaksAReferenceElsewhere {
                doc /* WHEN a user drags an element of B to another package of B and project A refers to it once by its qualified name THEN the element is moved, no file of A changes, and the message says that one use in A no longer resolves */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Other edits stay in one project: Move that breaks a reference elsewhere"; }
            }
        }
        requirement <'PSV-18'> UndoWithSeveralProjects {
            doc /* Undo of a model edit SHALL restore the files of that edit, whichever project was edited since. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Undo with several projects"; }
            @Status { value = "implemented"; }
            requirement <'PSV-18.1'> EditsInTwoProjects {
                doc /* WHEN a user edits project A, then project B, and undoes both edits THEN both projects have their original text */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Undo with several projects: Edits in two projects"; }
            }
        }
        requirement <'PSV-19'> AddingAndRemovingFolders {
            doc /* While several projects are open before and after the change, adding or removing a workspace folder SHALL add or remove its project without a restart of the server and without a change to other projects. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Adding and removing folders"; }
            @Status { value = "implemented"; }
            requirement <'PSV-19.1'> RemoveAFolder {
                doc /* WHEN a workspace folder is removed THEN its problems disappear, its element IDs are saved, and other projects are unchanged */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Adding and removing folders: Remove a folder"; }
            }
        }
        requirement <'PSV-27'> FromOneProjectToSeveralAndBack {
            doc /* When a workspace folder, a `sysml.toml` or a setting changes a window from one project to several, or back, the editor SHALL ask once to reload the window, and SHALL keep the model layout it started with until then. It SHALL NOT ask at start. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "From one project to several and back"; }
            @Status { value = "implemented"; }
            requirement <'PSV-27.1'> SecondManifest {
                doc /* WHEN a window has one project and a `sysml.toml` is created that makes a second one THEN a message asks to reload the window, once, and after the reload each project has its own model */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "From one project to several and back: Second manifest"; }
            }
            requirement <'PSV-27.2'> ManifestDeleted {
                doc /* WHEN one of two manifests is deleted THEN a message asks to reload the window */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "From one project to several and back: Manifest deleted"; }
            }
        }
        requirement <'PSV-20'> ManifestsCreatedAndDeleted {
            doc /* While several projects are open before and after the change, creating or deleting a `sysml.toml` SHALL move the files below it to the project they now belong to without a restart, keeping their element IDs and open buffers. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Manifests created and deleted"; }
            @Status { value = "implemented"; }
            requirement <'PSV-20.1'> NewManifest {
                doc /* WHEN a window has several projects and a `sysml.toml` is created in a subfolder of a workspace folder that has no manifest THEN the files below it form a project of their own and their element IDs are unchanged */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Manifests created and deleted: New manifest"; }
            }
        }
        requirement <'PSV-21'> ModelViewWithSeveralProjects {
            doc /* With two or more projects the Model view SHALL show one top-level node per project that contains that project's tree, and search results SHALL name their project. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Model view with several projects"; }
            @Status { value = "implemented"; }
            requirement <'PSV-21.1'> TwoProjects {
                doc /* WHEN a workspace has two projects THEN the first level lists both by name, each with its own packages */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "Model view with several projects: Two projects"; }
            }
        }
        requirement <'PSV-22'> OneProjectUnchanged {
            doc /* In a workspace with one project the requests, replies, Model view and diagnostics SHALL be the same as before this change. */
            @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "One project unchanged"; }
            @Status { value = "implemented"; }
            requirement <'PSV-22.1'> OneProject {
                doc /* WHEN a workspace has one project THEN the tree has no project node, tool replies have no `project` field and every existing golden output is byte-equal */
                @SpecRef { spec = "openspec/specs/project-servers/spec.md"; title = "One project unchanged: One project"; }
            }
        }
    }
    satisfy ProjectServersCapability::OneModelPerProject by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::FoldersWithoutAManifest by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::ProjectOfAFile by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::ProjectOfAFile by RustCoreStructure::Scope;
    satisfy ProjectServersCapability::DocumentsOutsideEveryProject by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::DiagramsOfAProject by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::DiagramsOfAProject by RustCoreStructure::DiagramFile;
    satisfy ProjectServersCapability::ProjectOfACall by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::ProjectOfACall by ExtensionHostStructure::ServerLink;
    satisfy ProjectServersCapability::ProjectNamedWithOneModel by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::ProjectNamedWithOneModel by ExtensionHostStructure::ServerLink;
    satisfy ProjectServersCapability::CallsThatList by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::CommandLineInAnOpenWorkspace by CliStructure::HeadlessAccess;
    satisfy ProjectServersCapability::IDFilePerProject by RustCoreStructure::ElementIds;
    satisfy ProjectServersCapability::IDFilePerProject by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::MigrationOfASharedIDFile by RustCoreStructure::ElementIds;
    satisfy ProjectServersCapability::MigrationOfASharedIDFile by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::MigrationLosesNoEntry by RustCoreStructure::ElementIds;
    satisfy ProjectServersCapability::DependenciesBetweenOpenProjects by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::EditingAnOpenDependency by LanguageServerStructure::PlanService;
    satisfy ProjectServersCapability::RenameAcrossOpenProjects by LanguageServerStructure::FollowService;
    satisfy ProjectServersCapability::RenameAcrossOpenProjects by RustCoreEditStructure::RenameMove;
    satisfy ProjectServersCapability::FindAndReplaceAcrossOpenProjects by LanguageServerStructure::FollowService;
    satisfy ProjectServersCapability::FindAndReplaceAcrossOpenProjects by RustCoreEditStructure::RenameMove;
    satisfy ProjectServersCapability::FindAndReplaceAcrossOpenProjects by ExtensionHostStructure::ModelEditHost;
    satisfy ProjectServersCapability::EqualNamesInAProjectAndItsDependency by ExtensionHostDiagramStructure::DiagramState;
    satisfy ProjectServersCapability::EqualNamesInAProjectAndItsDependency by ExtensionHostDiagramStructure::DiagramLint;
    satisfy ProjectServersCapability::EqualNamesInAProjectAndItsDependency by RustCoreStructure::CheckReport;
    satisfy ProjectServersCapability::EqualNamesInAProjectAndItsDependency by RustCoreEditStructure::RenameMove;
    satisfy ProjectServersCapability::EqualNamesInAProjectAndItsDependency by RustCoreEditStructure::PlanCore;
    satisfy ProjectServersCapability::DependencyFilesInADiagram by ExtensionHostDiagramStructure::DiagramState;
    satisfy ProjectServersCapability::DependencyFilesInADiagram by LanguageServerStructure::ServerLoop;
    satisfy ProjectServersCapability::DependencyFilesInADiagram by RustCoreEditStructure::DiagramTools;
    satisfy ProjectServersCapability::DeleteAcrossOpenProjects by LanguageServerStructure::FollowService;
    satisfy ProjectServersCapability::DeleteAcrossOpenProjects by RustCoreEditStructure::RenameMove;
    satisfy ProjectServersCapability::DeleteAcrossOpenProjects by ExtensionHostStructure::ModelEditHost;
    satisfy ProjectServersCapability::DependentsThatAreNotOpen by LanguageServerStructure::FollowService;
    satisfy ProjectServersCapability::OtherEditsStayInOneProject by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::OtherEditsStayInOneProject by ExtensionHostStructure::ModelTreeView;
    satisfy ProjectServersCapability::UndoWithSeveralProjects by ExtensionHostStructure::ModelService;
    satisfy ProjectServersCapability::UndoWithSeveralProjects by ExtensionHostStructure::ModelEditHost;
    satisfy ProjectServersCapability::AddingAndRemovingFolders by ExtensionHostStructure::ServerLink;
    satisfy ProjectServersCapability::AddingAndRemovingFolders by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::FromOneProjectToSeveralAndBack by ExtensionHostStructure::ServerLink;
    satisfy ProjectServersCapability::ManifestsCreatedAndDeleted by LanguageServerStructure::ProjectState;
    satisfy ProjectServersCapability::ManifestsCreatedAndDeleted by ExtensionHostStructure::ServerLink;
    satisfy ProjectServersCapability::ModelViewWithSeveralProjects by ExtensionHostStructure::ModelTreeView;
    satisfy ProjectServersCapability::OneProjectUnchanged by LanguageServerStructure::ProjectState;
    // derived from 21 of 27 requirements (leaves of LanguageServer satisfy them); not a judgement of its own
    satisfy ProjectServersCapability by LanguageServerStructure::LanguageServer;
    // derived from 12 of 27 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy ProjectServersCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 10 of 27 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy ProjectServersCapability by RustCoreStructure::RustCore;
}

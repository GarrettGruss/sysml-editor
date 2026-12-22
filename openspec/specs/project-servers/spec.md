# project-servers Specification

## Purpose
Several projects (folders with a `sysml.toml`) in one window, each with its own model: which project an element, an edit, a diagram and an agent call belong to, how dependencies are followed, and how the feature is switched off without losing element IDs.

## Requirements

### Requirement: One model per project
The language server SHALL keep a separate model for each project of the workspace in one server process. Names, references, renames, completion and diagnostics of a project SHALL use only that project's files, its declared dependencies and the standard library.

#### Scenario: Same package name in two projects
- **WHEN** two projects of one workspace each declare a package named `Vehicle`
- **THEN** each resolves and lists its own `Vehicle`, and renaming one changes no file of the other

### Requirement: Folders without a manifest
Workspace folders that have no `sysml.toml` at or above them SHALL share one model, in which names resolve between the folders.

#### Scenario: Two plain folders
- **WHEN** a workspace has two folders without a manifest and a file in one names a package of the other
- **THEN** the name resolves

#### Scenario: Repository with one project in a subfolder
- **WHEN** the opened folder has no manifest and no model file outside one nested project
- **THEN** the workspace has one project

### Requirement: Project of a file
A file SHALL belong to the project with the nearest root above it.

#### Scenario: Nested project
- **WHEN** a file lies in a nested project below a workspace folder without a manifest
- **THEN** it belongs to the nested project only

### Requirement: Documents outside every project
An open document that belongs to no project and to no dependency of one SHALL belong to the model of the folders without a manifest, and SHALL NOT appear in any project.

#### Scenario: File from elsewhere
- **WHEN** a user opens a file outside every workspace folder that declares a package of the same name as a project's
- **THEN** the project's names and diagnostics do not change

### Requirement: Diagrams of a project
A diagram SHALL resolve in the project that contains its file. It SHALL show elements of another project only when that project is a declared dependency.

#### Scenario: Element of a sibling project
- **WHEN** a diagram names an element of an open project that is not a declared dependency
- **THEN** the node is shown as unresolved

### Requirement: Project of a call
A model request or agent tool call SHALL run in the project given by its `project` argument, else in the one project to which every file, diagram and element it names belongs, else in the only project. Any other call SHALL be refused with `project-ambiguous`, the names and roots of the projects, and no change.

#### Scenario: File decides
- **WHEN** an agent calls a tool with a file path inside the second project
- **THEN** the call runs in the second project

#### Scenario: Ambiguous element
- **WHEN** an agent calls a write tool with a qualified name that exists in both projects and no `project`
- **THEN** the call is refused with `project-ambiguous` and nothing changes

#### Scenario: Active editor
- **WHEN** the same call is made while a file of the first project is the active editor
- **THEN** it is refused in the same way

### Requirement: Project named with one model
While all folders share one model, a write call that names a `project` SHALL be refused with no change when it would change a file of another project or when no single open project has that name.

#### Scenario: Setting off
- **WHEN** `sysml.project.separateModels` is off, both projects declare `Core`, and an agent creates an element in `Core` with the project whose `Core` is not the one found
- **THEN** the call is refused and neither project changes

### Requirement: Calls that list
A tool call that lists files, diagrams, elements or problems and names no project SHALL answer for every project, each result with its project.

#### Scenario: List files
- **WHEN** `sysml_list_files` runs without arguments in a workspace with two projects
- **THEN** the files of both are returned, each with its project

### Requirement: Command line in an open workspace
A CLI command that reaches a running server SHALL act on the project of the folder it was started in.

#### Scenario: Rename from a project folder
- **WHEN** `sysml rename` runs in the folder of the second project while VS Code has both open
- **THEN** the element of the second project is renamed

### Requirement: ID file per project
Each project SHALL keep its element IDs in `.sysml/ids.json` at its own root, for its own files only, with paths relative to that root.

#### Scenario: Delete in one project
- **WHEN** a file of project B is deleted
- **THEN** project A's `.sysml/ids.json` is not written

### Requirement: Migration of a shared ID file
An ID file that holds entries of other open projects SHALL be divided when it is loaded, after a backup copy is made. Each entry SHALL be moved to the ID file of the project its file belongs to, with its ID unchanged. Where that ID file already has entries for the same file, those SHALL be kept instead.

#### Scenario: Two roots
- **WHEN** a workspace with two projects has one ID file at the first root with files of both
- **THEN** after loading, each project's ID file holds its own entries with the same IDs, and a backup of the old file exists

#### Scenario: Project has its own ID file
- **WHEN** the second project already has an ID file with other IDs for the same elements
- **THEN** those IDs are kept, and diagrams that used the other IDs still show the elements they have a hint for

### Requirement: Migration loses no entry
An entry SHALL be removed from the old ID file only after it was written to its new one, and an entry whose file belongs to no open project SHALL stay in the old file.

#### Scenario: Target cannot be written
- **WHEN** the second project's folder is read-only
- **THEN** the old ID file keeps its entries

#### Scenario: Folder not open
- **WHEN** the old ID file has entries of a folder that is not open now
- **THEN** they are unchanged after loading

### Requirement: Dependencies between open projects
The model of a project SHALL contain its `path` dependencies that are also open, with their unsaved edits, and SHALL update its diagnostics when they change. Problems in a file SHALL be shown once.

#### Scenario: Dependency change
- **WHEN** a declaration in project B is deleted in the editor and project A refers to it
- **THEN** A's references show as unresolved without a restart

### Requirement: Editing an open dependency
An edit of an element of an open dependency, made from the dependent project, SHALL be made in the element's own project. Elements of dependencies that are not open SHALL be read-only.

#### Scenario: Edit from a diagram
- **WHEN** a user changes the multiplicity of B's part on a diagram of project A, with both open
- **THEN** B's file is changed and saved

### Requirement: Rename across open projects
Renaming an element SHALL update its references in the files and diagrams of every open project that depends on its project, directly or through other projects, in one edit that one undo reverses.

#### Scenario: Rename in a dependency
- **WHEN** an element of B with two references and one diagram node in project A is renamed
- **THEN** B and A are changed and saved, nothing in A becomes unresolved, and one undo restores both

#### Scenario: Rename from a reference
- **WHEN** a user presses F2 on a reference in A to an element of B
- **THEN** the result is the same

#### Scenario: Dependent cannot follow
- **WHEN** the new name would make a name in A resolve to another element
- **THEN** the rename is refused, names project A, and changes nothing

### Requirement: Find and Replace across open projects
A Find and Replace that changes names SHALL update the references, diagrams and diagram lists of every open project that depends on the changed project, for all names in one step, in one edit that one undo reverses. A replacement in documentation text SHALL change nothing in dependents.

#### Scenario: Several names in one reference
- **WHEN** a replacement renames `Motor` and its part `motorShaft` in B, and project A writes `Lib::Motor::motorShaft`
- **THEN** the preview names A with its reference count, A's text and diagrams use both new names, nothing becomes unresolved, and one undo restores both projects

#### Scenario: Dependent with unsaved text
- **WHEN** a file of A has unsaved text and refers to a replaced name of B
- **THEN** the reference is updated in the editor's text and the unsaved text is kept

#### Scenario: Dependent that cannot follow
- **WHEN** a new name would make a name in A resolve to another element
- **THEN** the preview says that A blocks it, and applying it is refused with A's name and no change

#### Scenario: Documentation only
- **WHEN** the replaced text occurs only in documentation of B
- **THEN** no file of A changes and no project A is reported

### Requirement: Equal names in a project and its dependency
Where a project and its dependency both declare a qualified name, an operation in the project SHALL act on the project's own element, and an edit of the dependency's element SHALL leave the project's own element, its references and its diagram nodes unchanged. The editor SHALL show a problem on the project's package and on a diagram that lists the dependency's file and shows the project's element of such a name.

#### Scenario: Rename in the dependency
- **WHEN** `Core::Frame` of B is renamed while A, which depends on B, has its own `Core::Frame` on a diagram
- **THEN** A's text and the node on its diagram are unchanged

#### Scenario: Add the dependency's element to a diagram
- **WHEN** a user adds B's `Core::Frame` to a diagram of A by drag, command or Display Related Elements
- **THEN** it is not added, and the message names both files

### Requirement: Dependency files in a diagram
A diagram SHALL name a file of another project in `sources` as the name in that project's manifest followed by the path inside the project, in the editor and on the command line alike, and never by a path of the machine. Diagrams with older entries SHALL still open.

#### Scenario: Folder with another name
- **WHEN** project `lib` lies in a folder named `lib-checkout` and its element is added to a diagram of A
- **THEN** `sources` contains `lib/model.sysml`

### Requirement: Delete across open projects
Deleting an element SHALL list its uses in every open project that depends on its project, with the project of each, before the user confirms and in the result.

#### Scenario: Element used in a dependent
- **WHEN** a user deletes an element of B that A uses twice
- **THEN** the confirmation lists the two uses and names project A

### Requirement: Dependents that are not open
The result of a rename, a delete or a Find and Replace of names SHALL name each project inside the workspace folders that is not loaded and depends on the changed project, as not updated.

#### Scenario: Project below another project
- **WHEN** an element of B is renamed and a folder inside project A holds a manifest with a dependency on B that is not loaded
- **THEN** the result names that project as not updated

### Requirement: Other edits stay in one project
An edit that would move or copy content from one project to another SHALL be refused with the names of both. The result of a move inside a project SHALL say how many references in which open dependents no longer resolve.

#### Scenario: Move between projects
- **WHEN** a user drags an element from one project to a package of another
- **THEN** the move is refused and nothing changes

#### Scenario: Move that breaks a reference elsewhere
- **WHEN** a user drags an element of B to another package of B and project A refers to it once by its qualified name
- **THEN** the element is moved, no file of A changes, and the message says that one use in A no longer resolves

### Requirement: Undo with several projects
Undo of a model edit SHALL restore the files of that edit, whichever project was edited since.

#### Scenario: Edits in two projects
- **WHEN** a user edits project A, then project B, and undoes both edits
- **THEN** both projects have their original text

### Requirement: Adding and removing folders
While several projects are open before and after the change, adding or removing a workspace folder SHALL add or remove its project without a restart of the server and without a change to other projects.

#### Scenario: Remove a folder
- **WHEN** a workspace folder is removed
- **THEN** its problems disappear, its element IDs are saved, and other projects are unchanged

### Requirement: From one project to several and back
When a workspace folder, a `sysml.toml` or a setting changes a window from one project to several, or back, the editor SHALL ask once to reload the window, and SHALL keep the model layout it started with until then. It SHALL NOT ask at start.

#### Scenario: Second manifest
- **WHEN** a window has one project and a `sysml.toml` is created that makes a second one
- **THEN** a message asks to reload the window, once, and after the reload each project has its own model

#### Scenario: Manifest deleted
- **WHEN** one of two manifests is deleted
- **THEN** a message asks to reload the window

### Requirement: Manifests created and deleted
While several projects are open before and after the change, creating or deleting a `sysml.toml` SHALL move the files below it to the project they now belong to without a restart, keeping their element IDs and open buffers.

#### Scenario: New manifest
- **WHEN** a window has several projects and a `sysml.toml` is created in a subfolder of a workspace folder that has no manifest
- **THEN** the files below it form a project of their own and their element IDs are unchanged

### Requirement: Model view with several projects
With two or more projects the Model view SHALL show one top-level node per project that contains that project's tree, and search results SHALL name their project.

#### Scenario: Two projects
- **WHEN** a workspace has two projects
- **THEN** the first level lists both by name, each with its own packages

### Requirement: One project unchanged
In a workspace with one project the requests, replies, Model view and diagnostics SHALL be the same as before this change.

#### Scenario: One project
- **WHEN** a workspace has one project
- **THEN** the tree has no project node, tool replies have no `project` field and every existing golden output is byte-equal

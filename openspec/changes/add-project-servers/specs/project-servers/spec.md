## ADDED Requirements

### Requirement: One model per project
The language server SHALL keep a separate model for each project of the workspace in one server process. Names, references, renames, completion and diagnostics of a project SHALL use only that project's files, its declared dependencies and the standard library.

#### Scenario: Same package name in two projects
- **WHEN** two projects of one workspace each declare a package named `Vehicle`
- **THEN** each resolves and lists its own `Vehicle`, and renaming one changes no file of the other

### Requirement: Folders without a manifest
Each workspace folder that has no `sysml.toml` at or above it SHALL be a project of its own.

#### Scenario: Two plain folders
- **WHEN** a workspace has two folders without a manifest and a file in one names a package of the other
- **THEN** the name is reported as unresolved

#### Scenario: Repository with one project in a subfolder
- **WHEN** the opened folder has no manifest and no model file outside one nested project
- **THEN** the workspace has one project

### Requirement: Project of a file
A file SHALL belong to the project with the nearest root above it.

#### Scenario: Nested project
- **WHEN** a file lies in a nested project below a workspace folder without a manifest
- **THEN** it belongs to the nested project only

### Requirement: Documents outside every project
An open document that belongs to no project SHALL be checked against the standard library and the other such documents only, and SHALL NOT appear in any project.

#### Scenario: Loose file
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
A `path` dependency that is also a project of the workspace SHALL be read-only in the project that depends on it, SHALL include unsaved edits, and SHALL update the dependent's diagnostics when it changes. Problems in a file SHALL be shown once.

#### Scenario: Dependency change
- **WHEN** a declaration in project B is deleted in the editor and project A refers to it
- **THEN** A's references show as unresolved without a restart

#### Scenario: Edit through the dependent
- **WHEN** a user edits an element of B from A's part of the tree
- **THEN** the edit is refused and names project B

### Requirement: Edits stay in one project
An edit SHALL change files of one project only. An edit that would touch another project SHALL be refused with that project's name.

#### Scenario: Move between projects
- **WHEN** a user drags an element from one project to a package of another
- **THEN** the move is refused and nothing changes

### Requirement: References left in dependent projects
The result of renaming, moving or deleting an element SHALL say how many references in which open dependent projects no longer resolve.

#### Scenario: Rename in a dependency
- **WHEN** an element of B with two references in project A is renamed
- **THEN** B changes, A does not, and the result names A with two references

### Requirement: Undo with several projects
Undo of a model edit SHALL restore the files of that edit, whichever project was edited since.

#### Scenario: Edits in two projects
- **WHEN** a user edits project A, then project B, and undoes both edits
- **THEN** both projects have their original text

### Requirement: Adding and removing folders
Adding or removing a workspace folder SHALL add or remove its project without a restart of the server and without a change to other projects.

#### Scenario: Remove a folder
- **WHEN** a workspace folder is removed
- **THEN** its problems disappear, its element IDs are saved, and other projects are unchanged

### Requirement: Manifests created and deleted
Creating or deleting a `sysml.toml` SHALL move the files below it to the project they now belong to, keeping their element IDs and open buffers.

#### Scenario: New manifest
- **WHEN** a `sysml.toml` is created in a subfolder of a workspace folder that has no manifest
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

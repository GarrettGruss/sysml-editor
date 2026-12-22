## ADDED Requirements

### Requirement: One model per project
The language server SHALL keep a separate model for each project root of the workspace, with its own element IDs, ID file, diagnostics and diagram resolution, in one server process that shares the parsed standard library and bundled libraries between projects. Elements of one project SHALL NOT resolve, rename, reference or appear in the model of another project except through a declared dependency.

#### Scenario: Same package name in two projects
- **WHEN** two project roots of one workspace each declare a package named `Vehicle`
- **THEN** each resolves, renames and lists its own `Vehicle`, and renaming one changes no file of the other

#### Scenario: Shared library
- **WHEN** a workspace has four projects
- **THEN** the standard library is parsed once

### Requirement: Project of a file, diagram and element
A file SHALL belong to the project whose root is its nearest ancestor folder with a `sysml.toml` that selects it, or to the workspace folder's own project when there is no manifest. A diagram SHALL belong to the project that contains its file. An element ID SHALL be unique within its project and SHALL identify the project that issued it.

#### Scenario: Nested manifest
- **WHEN** a file lies in a folder with its own `sysml.toml` inside another project
- **THEN** it belongs to the inner project only

#### Scenario: Diagram source in another project
- **WHEN** a diagram lists a source file of a different project that is not a declared dependency
- **THEN** the diagram reports the reference as unresolved and reads nothing from the other project

### Requirement: Project of a request and tool call
Every model request and agent tool call SHALL resolve one project from, in order: an explicit `project` argument; the file, diagram or element it names; the active editor; the only project. A call that cannot resolve one project in a workspace with several SHALL be refused with `project-ambiguous` listing the project names and roots.

#### Scenario: File decides
- **WHEN** an agent calls a tool with a file path inside the second project
- **THEN** the call runs in the second project

#### Scenario: Ambiguous
- **WHEN** an agent calls a write tool with a bare element name in a two-project workspace with no active editor and no `project`
- **THEN** the call is refused with `project-ambiguous` and nothing changes

#### Scenario: Reply names the project
- **WHEN** a tool returns an element in a workspace with two projects
- **THEN** the reply carries the element's project; in a one-project workspace the reply is unchanged from before

### Requirement: List tools across projects
Workspace-wide list tools called without a `project` argument SHALL answer for every project, each result naming its project. A call whose named items belong to different projects SHALL be refused as ambiguous.

#### Scenario: List all
- **WHEN** a list tool runs without `project` in a two-project workspace
- **THEN** results of both projects are returned, each tagged

### Requirement: ID file per project
Each project SHALL keep its `.sysml/ids.json` at its own root, covering only its own files. A workspace written with one ID file at the first root SHALL be migrated once, moving each entry to the ID file of the project holding its file.

#### Scenario: Delete in one project
- **WHEN** a file of project B is deleted
- **THEN** project A's `.sysml/ids.json` is not written

#### Scenario: Migration
- **WHEN** a two-project workspace has a single ID file at the first root listing files of both
- **THEN** after loading, each project's ID file holds its own entries and the element IDs are unchanged

### Requirement: Dependencies between workspace projects
A `path` dependency that resolves to another project of the workspace SHALL be loaded as a read-only dependency of the dependent project. Edits to its elements SHALL be made through its own project, and a plan that touches a file of another project SHALL be refused naming that project. A change in the dependency SHALL revalidate the dependent's diagnostics.

#### Scenario: Edit through the owner
- **WHEN** a user renames an element of project B from project A, which depends on B
- **THEN** the edit is refused as read-only and names project B

#### Scenario: Dependency change
- **WHEN** a declaration in project B is deleted
- **THEN** project A's references to it show as unresolved without a restart

### Requirement: Adding and removing roots
The server SHALL add or remove a project's model when a workspace folder is added or removed, and SHALL move files between projects when a `sysml.toml` is created or deleted, without restarting the server and keeping open buffers.

#### Scenario: Remove a folder
- **WHEN** a workspace folder is removed
- **THEN** its model is dropped, its diagnostics are cleared and other projects are unchanged

#### Scenario: New manifest
- **WHEN** a `sysml.toml` is created in a subfolder of a project
- **THEN** the files below it leave the outer project and form their own project

### Requirement: Model tree with several projects
With two or more projects the Model tree SHALL show one top-level node per project, each holding that project's tree and its dependencies; with one project the tree SHALL be unchanged from before. A single-project workspace SHALL behave exactly as before this change: same requests, replies, tree, ID file location and diagnostics.

#### Scenario: Two projects
- **WHEN** a workspace has two projects
- **THEN** the tree's first level lists both by name, each with its own packages

#### Scenario: One project
- **WHEN** a workspace has one project
- **THEN** the tree has no project node and every existing golden output is byte-equal

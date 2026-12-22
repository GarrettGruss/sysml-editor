# Design

## Context

Decision numbers D230 to D259 are reserved for the three v0.14.0 changes (`add-formatter` D230 to D241, `add-project-servers` D242 to D250, `add-web-viewer` D251 to D259).

### How the extension uses the one client today (read from `src/extension.ts` and `src/client/`)

`startRustClient` (`src/client/index.ts`) starts one `LanguageClient` under a supervisor (crash restart, `sysml.server.path`) and returns one `RustClient` with `requests`, `reverse`, `restart()` and `dependencyFolders()`. `extension.ts` passes that single `rustClient` to:
- the Model tree (`RustModelTree` over `rustClient.requests`: `model/tree`, `model/element`, `model/validate`, `model/changed`);
- the edit service (`ServerPlanner` over `model/plan`, `model/preview`, plans applied by the client; open buffers synced by `sync-open-documents.ts`);
- diagrams (`model/diagram`; `serverDiagramMs`) and the diagram editor's index (`ServerIndex`, 558 lines, a mirror of the server's documents);
- requirements and DoDAF (`sysml/tool` calls `sysml_read_requirements_document` and others);
- the MCP server and agent tools (`tool-routing.ts`: every model tool goes to `sysml/tool`; UI tools stay local);
- the Markdown preview (`src/markdown/preview.ts`, `rust-reader.ts`).
None of these passes a project today. The server answers from its single `Engine` (one `Workspace`, one `IdTable`, `root` = the first workspace root, `.sysml/ids.json` at that root) with `projects: Vec<ProjectState>` only describing scope and dependencies. `sysml/projects` already lists the projects and their dependency folders.

### Two ways to isolate projects

| | A. One server process per project root | B. One server process, one model per project |
|---|---|---|
| Isolation | complete (separate processes) | complete at the model level: separate workspace, ID table, `ids.json`, diagnostics |
| Memory | N processes; each parses the standard library and the bundled libraries (a library parse per process; measure with `ps` RSS on the fixtures, TBR) and holds its own caches; machines in use have 9 GB or less | one parsed `Library` shared through `Arc` (`Workspace::new(lib: Arc<Library>)` already takes one); only project files are per model |
| Client change | N `LanguageClient`s and supervisors, N output channels and status items; `RustClient` (one `requests`, one `reverse`, one `pid`) becomes a collection; tree, edit service, `ServerIndex`, diagram index, MCP routing and Markdown reader each pick a client by file; open-buffer sync per client; a workspace-folder change starts and stops processes | one client; every request gains an optional `project`; client code that has a file or diagram already knows its URI |
| Cross-project features | a project that depends on another by `path` parses the same files in two processes; edits in one are seen by the other only after a disk reload | one process can share the parsed documents of the dependency by `Arc` |
| Failure | one crash affects one project | a crash restarts all projects (as today) |
| Size of change | large: extension host and client, plus per-process supervision and tests | medium: server state split plus request routing; the client change is small |

Recommendation: B (D242). Memory is the constraint, the library parse is shared, the supervisor, restart policy and test setup stay as they are, and the one-client assumption holds across about 20 call sites.

## Decisions

### D242: One server, one model per project
The server holds a `ProjectModel` per project root: its `Workspace`, `IdTable`, sidecar path, published diagnostics, parse cache entries and diagram state. The `Library` (standard library and bundled libraries) is parsed once and shared. `Server.engine`, `ids`, `touch` and `root` become fields of `ProjectModel`; `roots`, `open` buffers, versions and `client_uri` stay on the server because a buffer belongs to one URI whatever the project. The client keeps one `LanguageClient`. This amends the wording of D163 ("one language-server workspace per project root"): the isolation D163 wanted is by model, not by process. The measurement in task 1.1 (RSS of one server with 1, 2 and 4 projects, TBR) is recorded in the PR; if it contradicts the table above, the decision is reopened.

### D243: Which project a file, diagram or element belongs to
- A file belongs to the project whose root is its nearest ancestor containing `sysml.toml` and which selects it by `[scope]`; the project's rule is `find_project_root` (D152). A file under a workspace folder with no manifest belongs to that folder's pseudo-project (today's behaviour). A file selected by no project (excluded) belongs to none and is not indexed.
- A `.sysmld` diagram belongs to the project that contains the file. Its `sources` and `root` resolve in that project's model, and into its dependencies by qualified name (D165). A diagram whose `sources` lie in another project is a warning on the diagram (unresolved), not a cross-project read.
- An element ID belongs to the project whose table issued it. IDs are unique per project only (D245).
- A file opened outside every workspace folder belongs to the project found by searching upward from the file, else to a loose-file pseudo-project, as today.

### D244: Which project a request or tool call means
Order: (1) an explicit `project` argument (project name, or root path when names clash); (2) the project of the URI, file path, diagram path or element ID the call names, checking that all named items agree; (3) for calls with no such argument and an active editor, the active editor's project (`sysml_get_editor_context` and UI tools already know it); (4) the only project, when there is one. Otherwise the call is refused with `project-ambiguous` and the list of project names and roots so the agent or client can retry. Tools that are workspace-wide by nature (`sysml_list_files`, `sysml_guide`, list tools) take `project` and, if none is given, answer for every project with each result tagged by project. Read-only requests that take an element or file never guess across projects. All tool replies that name an element carry `project` when the workspace has more than one project (omitted otherwise, so single-project output stays byte-identical, D250).

### D245: Names and IDs
Qualified names are per project: two projects may both declare package `Vehicle`, and name resolution, rename, find-and-replace, references and workspace symbols run inside one project's model plus its dependencies. Workspace symbol search and the tree's search return results from all projects, each tagged. `.sysml/ids.json` lives at each project root (D154) and covers that project's files only, so deleting or moving a file in one project never touches another's sidecar. The quiet-period write (`ids_dirty_since`) runs per project. A single-project workspace keeps its sidecar where it is today; a workspace-root pseudo-project keeps `<folder>/.sysml/ids.json`; and the first root no longer owns other projects' IDs, so a multi-root workspace written by v0.13.0 (one sidecar at the first root holding all roots' files) migrates on first load: entries are moved to the sidecar of the project that holds each file, once, and the old file is rewritten without them.

### D246: Dependencies between projects in one workspace
A `path` dependency that resolves to a project root open in the workspace is loaded into the dependent project as a read-only dependency, like any other path dependency (D153). Its parsed documents are shared by `Arc` with the dependency's own model where the files are the same text; the dependency's open buffers (unsaved edits) are visible to the dependent. Edits to a dependency's elements are made through the dependency's own project: a plan that touches a file of another project is refused with the project named, as plans outside the roots are today. When the dependency changes, the dependent's diagnostics are revalidated in the same pass as for any workspace change. Cycles remain the resolver's diagnostics (D156); the shared model never holds a cycle.

### D247: Plans, applyPlan and saves
A plan is made for one project and lists files of that project only. The client applies it as today; the project key is part of the plan so that "saved at once" and stale-plan checks use the right model's revision. A rename never changes files of another project, even if they refer to the same qualified name by chance.

### D248: Adding and removing a root, manifest changes
The client sends `workspace/didChangeWorkspaceFolders`; the server adds or drops the `ProjectModel` for the folder's project (a folder inside an already loaded project adds nothing). Creating or deleting a `sysml.toml` (watched, D161) re-runs project discovery for the files below it: files move between projects, affected models reload, and the others stay as they are. Open buffers of moved files are kept. Removing a root drops its model, its diagnostics (cleared to the client), and its open-buffer state. No restart. If `sysml.project.ignoreManifest` is set, today's rules apply (one pseudo-project per folder).

### D249: Model tree
With one project the tree is exactly today's: no project node, same ids, same order. With two or more, the first level is one node per project (the manifest's name, the folder name when there is none, a tooltip with the root path and dependencies), each holding today's tree for that project. Dependency and library nodes appear under the project that declares them. Selecting any node sets the active project for commands that need one (New Element, Add Diagram, tool calls from the tree's context). Search results show the project in their description.

### D250: Single-project workspaces are unchanged
Requests omit `project`, replies carry no `project` field, tree nodes have no extra level, ID files and diagnostics are where they are today. A test replays the existing parity goldens (`tools_parity`, `plan_parity`, `element_tree`) against the new code with one project and requires byte-equal output.

## Open questions

- Q1: Should loose pseudo-projects (several folders with no manifest) share one model, as today, or one model each? Default: one model each, as the folders are separate roots; an unmanifested multi-root workspace then gets the project nodes and name isolation too.
- Q2: May a project's diagram show an element of a sibling project that is not a declared dependency? Default: no; the user adds the dependency with `sysml add`.

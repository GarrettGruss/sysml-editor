# Design

## Context

Decision numbers D230 to D259 are reserved for the three v0.14.0 changes (`add-formatter` D230 to D241, `add-project-servers` D242 to D250, `add-web-viewer` D251 to D259).

### What the server does today (`crates/sysml-ls`)

- One `Server` holds one `Engine` (one `Workspace` with its texts and errors), one `IdTable`, `root` (the first workspace root, home of `.sysml/ids.json`), `touch`, `pending`, `published`, `paths`, `open`, `versions` and `dirty`. `projects: Vec<ProjectState>` describes only scope and dependencies; all files, dependencies included, are in the one model.
- `load_projects` finds the projects: every root with a `sysml.toml`, and below a root without one the nested projects down to three levels. A manifest below a root that has its own manifest is not loaded; its files are only left out of the outer project (D152).
- IDs are kept for files under a root. `rel_of` stores the path relative to the first root; for a file of any other root it stores the document key, an absolute `file:` URI. Such entries are useless on another machine.
- At start `stale_files` turns every stored entry whose file is not loaded into a tombstone.
- The headless CLI keeps `.sysml/ids.json` at the project root (D154). A project opened both ways can therefore have two ID files with different IDs for the same elements. This repository is an example: `architecture/.sysml/ids.json` is committed, and the server writes a second one at the repository root.
- An open document outside every root joins the same model.
- Requests that act on "the workspace": `snapshot`, `split_dependencies`, `run_ops`, `sysml/projects`, `model/documents`, `model/tree`, `workspace/symbol`; the physical tools use `root`. `hub.rs` answers socket clients (`sysml mcp`, CLI verbs) from the same state. Discovery records (`.sysml/server.json`) are written once at start, one per root.
- The standard library is already shared: `Library::embedded()` is one `Arc` per process.

### What the client does today (`src/`)

`extension.ts` starts one `RustClient` and one `ServerIndex`, a mirror of every document of the server's model that implements `ModelReader`. The Model view (`ModelTreeProvider`), Properties, diagrams, requirements, DoDAF, the Markdown preview and the edit service all read that one mirror; about 40 modules call `findByQualifiedName` or `uris()` on it, always across the whole workspace. So name isolation in the server alone is not enough: the mirror must be divided too. A file outside every workspace folder counts as a dependency (`isDependencyUri`), which is wrong for a dependency that is itself open in the workspace.

### Two ways to isolate projects

| | A. One server process per project | B. One process, one model per project |
|---|---|---|
| Isolation | complete | complete at the model level |
| Memory | each process holds its own standard library | the library is shared; project files are held once per model that uses them |
| Client | N clients, supervisors, output channels and status items; open-buffer sync per client; folder changes start and stop processes | one client; requests carry a project |
| Model mirror | one per project | one per project, library documents shared |
| Discovery, CLI | N sockets | one socket, records for every project |
| Failure | a crash affects one project | a crash restarts all, as today |

B is chosen (D242): memory is the constraint (machines in use have 9 GB or less), and the supervisor, restart policy and tests stay as they are. The mirror has to be divided in both cases, so B saves process handling, not all client work.

## Decisions

### D242: One server, one model per project
A `ProjectModel` holds what depends on the project: `Engine`, `IdTable`, root, sidecar state, `touch`, `pending` and the resolved dependencies. The server keeps what belongs to a URI: `open`, `versions`, `dirty`, `paths`, `client_uri`, `published`, the watcher and the parse cache. This amends the wording of D163 ("one language-server workspace per project root"): the isolation is by model, not by process. Task 1.1 records the server's memory with 1, 2 and 4 projects. If four small projects need more than 1.5 times the memory of the same files in one project (TBR), report it before going on.

### D243: Which projects there are, and what belongs to them
- Projects are found as today: each workspace folder stands for the project at or above it; below a folder without a manifest the nested projects down to three levels. A manifest inside another project's folder makes no project of its own until it is opened as a workspace folder; its files stay outside the outer project (D152).
- A workspace folder without a manifest is a **folder project** with its own model (decided by the lead): several such folders no longer share one model, so names no longer resolve from one to the other. To connect them, the user adds manifests and a `path` dependency. The change log says so. With `sysml.project.ignoreManifest` every workspace folder is a folder project.
- A folder project that has nested projects and no model file of its own is left out, so a repository with one project in a subfolder counts as one project.
- A file belongs to the project with the nearest root above it, among the projects found. A file that project's `[scope]` leaves out belongs to it only while it is open, as today.
- A diagram belongs to the project of its file. It resolves in that project's model, dependencies included. It may show a sibling project's element only when that project is a declared dependency (decided by the lead); otherwise the node is unresolved.
- Open documents that belong to no project share one **loose model** with the standard library only. It has no ID file and no tree node, and a document leaves it when it is closed. An open file of a dependency belongs to the projects that depend on it, not to the loose model. With no folder open, the loose model is the only one and everything works as today.

### D244: Which project a request or tool call means
1. The `project` argument: a project root path, or a project name when only one project has it.
2. What the call names. A file, diagram path or document URI has one project. An element ID or qualified name counts when exactly one project has it as its own element. All items must agree.
3. The only project, when there is one.

Otherwise the call is refused with `project-ambiguous` and the names and roots of the projects. Copies of a project (a git worktree, an example copied from another folder) carry the same IDs, so an ID alone can be ambiguous; the extension always sends the project together with an ID.

The active editor decides only for commands the user runs in the extension, which then pass the project explicitly. It is not used for agent calls: the user can change the active editor while an agent works, and a write would land in the wrong project.

Tools that list, called without anything that names a project, answer for every project with each result tagged: `sysml_list_files`, `sysml_list_diagrams`, `sysml_get_element_tree` without `root`, `sysml_validate` without `file`, `sysml_diagram_check` without `paths`. `sysml_find_replace` without `scope` is a write and is refused as ambiguous. The physical tools already have a `project` argument (a folder); it keeps its meaning, and its default is the project of rule 3 instead of the first root. `sysml/applyOps` runs one transaction in one project.

The CLI and `sysml mcp` send the root of the project they were started in, so `sysml rename` in a project folder reaches that project in the running server. Discovery records exist for each project root and follow root changes.

### D245: IDs and their migration
`.sysml/ids.json` lives at each project root with paths relative to it (D154). A folder project keeps `<folder>/.sysml/ids.json`. The save after the quiet period runs per project.

An ID file written before this change can hold entries of other projects; it is the one at the first workspace root, also when that folder is itself no project (D243). On load, for every entry and tombstone whose file belongs to another open project:
1. The entries of one file move together (their owner chains refer to each other), and their paths are rewritten relative to the new root.
2. When the other project's ID file already has entries for that file, those win and the moved ones are dropped. That file is the one the CLI writes and git holds, and `@Allocation` records in the model text use its IDs. Diagrams that used a dropped ID are found again by the hint they store.
3. The old file is first copied to `.sysml/ids.json.bak` (once; an existing copy is kept). Then the other projects' ID files are written, and only when that succeeded the old file is written without the moved entries. A failure or crash in between leaves the entries in the old file, and the next load does the same again.
4. Entries whose file belongs to no open project (a folder that is not open now, a URI of another machine) stay in the old file unchanged and do not become tombstones.

An element cut from one project and pasted into another gets a new ID.

### D246: Dependencies between projects of one workspace
A `path` dependency that is also a project of the workspace is loaded into the dependent's model read-only, with the text of open buffers. Each model may hold its own parsed copy; sharing them is not required. The dependency's elements have IDs only in their own project. A change in a file updates every model that holds it, and the dependents' diagnostics are computed again. Diagnostics of a file are published from its own project's model only, because a client keeps one list per file; a file with no project of its own is published from the first dependent in root order.

### D247: Plans and undo
- A plan is made for one project, names it, and changes only that project's files and diagrams. One that would touch another project is refused with that project's name; this includes move, duplicate, export and drag and drop between projects.
- Renaming or deleting an element that a dependent project refers to does not change the dependent. The result says how many references in which projects no longer resolve, so the user or agent can fix them. Today the shared model updates both; this is the price of isolation and matches what the CLI does.
- The stale-plan check compares the source texts of the plan, as today, so it needs no revision per project.
- Undo needs no change: a record holds the texts of the files one plan changed (`src/model-service/undo.ts`), all of one project, and is applied as text. It works in whatever order edits in different projects were made, and after files changed project.

### D248: Folder and manifest changes
- The server declares `workspace.workspaceFolders.changeNotifications`; the language client then sends `workspace/didChangeWorkspaceFolders`. The server adds or removes projects, watches and discovery records. It also handles manifests created or deleted (D161). No restart.
- Files that change project get their IDs moved as in D245 when both projects are open, so adding a `sysml.toml` in a subfolder keeps the IDs.
- When a project goes away, its ID file is saved first and its diagnostics are cleared. Its open documents stay open and move to the project they now belong to, or to the loose model.
- VS Code restarts all extensions when the first folder is added, removed or replaced; that is a normal start.

### D249: The client's mirror and the Model view
- `ServerIndex` becomes one reader per project over one set of library documents, chosen by a file's URI: `readerFor(uri)`. Each consumer takes the reader of the file it works on. A dependency that is a project of the workspace is read-only in the dependent's reader and writable in its own.
- Notifications `model/changed` name the project.
- With one project the Model view is today's. With two or more, the first level is one node per project: the manifest's name or the folder name, and the folder when two names are equal; the tooltip has the root path. Below each is today's tree for that project, dependencies and libraries included. Node ids contain the project, because VS Code requires unique ids and IDs can repeat (D244). Search results and Go to Symbol name the project.
- Commands run from the tree take the project of the selected node; with nothing selected, that of the active editor; else they ask.

### D250: One project is unchanged, and the change can be merged in steps
With one project, requests need no `project`, replies have no `project` field, and tree, diagnostics and ID file place are as today, except that a single project in a subfolder now keeps its ID file at its own root (D245). The existing parity goldens must stay byte-equal.

Until the client can handle several projects, the server divides the workspace only when the client's initialization option `projects` is true. Task group 7 turns it on in the extension and then removes the option, so the deploy branch works after every PR.

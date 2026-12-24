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
- A project root is a folder with a `sysml.toml`, as D163 says. Only these get a model of their own.
- All workspace folders without a manifest share one model, the **shared model**, exactly as today (decided by the lead): names resolve between them. With `sysml.project.ignoreManifest`, or with no manifest anywhere, it is the only model and nothing changes.
- The shared model counts as a project (in the tree, in lists, in D244) only when a folder without a manifest holds a model file outside the nested projects. A repository with one project in a subfolder and no other model file therefore has one project. Its root for D244 is any of its folders.
- A file belongs to the project with the nearest root above it, among the projects found. A file that project's `[scope]` leaves out belongs to it only while it is open, as today.
- A diagram belongs to the project of its file. It resolves in that project's model, dependencies included. It may show a sibling project's element only when that project is a declared dependency (decided by the lead); otherwise the node is unresolved.
- An open document outside every project belongs to the shared model, as today. It gets no stored IDs, as today, and does not make the shared model count as a project. Exception: an open file of a dependency belongs to the projects that depend on it, because joining the shared model would add its names there a second time.
- What does change: names no longer resolve between a project and a folder without a manifest, in either direction. A project can add a `path` dependency on another project; a folder needs a manifest for that. The change log says so.

### D244: Which project a request or tool call means
1. The `project` argument: a project root path, or a project name when only one project has it.
2. What the call names. A file, diagram path or document URI has one project. An element ID or qualified name counts when exactly one project has it as its own element. All items must agree.
3. The only project, when there is one.

Otherwise the call is refused with `project-ambiguous` and the names and roots of the projects. Copies of a project (a git worktree, an example copied from another folder) carry the same IDs, so an ID alone can be ambiguous; the extension always sends the project together with an ID.

The active editor decides only for commands the user runs in the extension, which then pass the project explicitly. It is not used for agent calls: the user can change the active editor while an agent works, and a write would land in the wrong project.

Tool answers of the server show paths below the project's root, those of tools that run in the extension paths below the workspace folder. A call through the extension may use either: the path is looked up in the project given, else in the workspace folders and every project root. A path that exists in several projects does not decide, and neither does a new file whose path does not lead into a project.

Tools that list, called without anything that names a project, answer for every project with each result tagged: `sysml_list_files`, `sysml_list_diagrams`, `sysml_get_element_tree` without `root`, `sysml_validate` without `file`, `sysml_diagram_check` without `paths`. `sysml_find_replace` without `scope` is a write and is refused as ambiguous. The physical tools already have a `project` argument (a folder); it keeps its meaning, and its default is the project of rule 3, and the first folder for the shared model. `sysml/applyOps` runs one transaction in one project.

The CLI and `sysml mcp` send the folder they were started in as `folder`. A `project` the call gives comes first. A folder inside a project with a manifest means that project. For any other folder, what the call names decides, and the folder only settles equal names or a call that names nothing. So `sysml rename` in a project folder reaches that project in the running server. Discovery records exist for each project root and follow root changes.

### D245: IDs and their migration
`.sysml/ids.json` lives at each project root with paths relative to it (D154). The shared model keeps its file at its first folder, and stores files of its other folders as today. When that folder is removed, the IDs of the remaining files are written to the next one. The save after the quiet period runs per project.

An ID file written before this change can hold entries of other projects; it is the one at the first workspace root, also when that folder is itself no project (D243). On load, for every entry and tombstone whose file belongs to another open project or to the shared model kept elsewhere:
1. The entries of one file move together (their owner chains refer to each other), and their paths are rewritten as the new file stores them.
2. When the other project's ID file already has entries for that file, those win and the moved ones are dropped. When both number the same elements (they share an ID), what came later is kept as well: an element of the file as it is now that only the old file knows, and the new name of an ID whose old name is gone. That file is the one the CLI writes and git holds, and `@Allocation` records in the model text use its IDs. Diagrams that used a dropped ID are found again by the hint they store.
3. The old file is first copied to `.sysml/ids.json.bak` (once; an existing copy is kept). Then the other projects' ID files are written, and only when that succeeded the old file is written without the moved entries. A failure or crash in between leaves the entries in the old file, and the next load does the same again. Until then the project works with the entries that could not be written, so it never gives those elements new IDs. IDs dropped by rule 2 that no backup holds get a numbered backup (`ids.json.bak.2`). An ID file in conflict is not divided. The user is told once.
4. Entries whose file belongs to no open project (a folder that is not open now, a URI of another machine) stay in the old file unchanged and do not become tombstones.

Without the option (`projects` off) the one model reads the ID files of the other projects of the workspace too, by the same rules with the first folder's file as the winner, and writes only that file. So switching the option off and on keeps every ID. The backups are listed in `.sysml/.gitignore`.

An element cut from one project and pasted into another gets a new ID.

### D246: Dependencies between projects of one workspace
A `path` dependency that is also a project of the workspace is loaded into the dependent's model with the text of open buffers. The dependent's model never plans an edit of it. An edit the user or an agent makes to such an element from the dependent (its tree branch, a diagram, F2 on a reference) is planned in the element's own project, so what works today keeps working. Dependencies that are not open stay read-only. Each model may hold its own parsed copy; sharing them is not required. The dependency's elements have IDs only in their own project. A change in a file updates every model that holds it, and the dependents' diagnostics are computed again. Diagnostics of a file are published from its own project's model only, because a client keeps one list per file; a file with no project of its own is published from the first dependent in root order.

### D247: Plans, rename and delete across projects, undo
A plan is made in the model of the edited element's own project and changes that project's files and diagrams. Rename and delete also follow into the **open dependents**: every open project whose resolved dependencies contain the element's project, directly or through others.

**Rename**
1. The own project plans the rename as today, declarations included.
2. In each open dependent's model the element is found by its file and position in the dependency. The dependent scans its own files for references and takes only edits to those files. The scanner already works this way: it walks the project's own documents and resolves against the dependencies too.
3. All edits form one plan with the source texts of every project read. The client applies it as one edit with one undo step and saves the files, as for any plan.
4. If a dependent cannot follow safely (a name would resolve to something else, or a possible reference cannot be judged), the whole rename is refused with that project's name, as today within one model.

What the planner needs for step 2, because the present code assumes the target is an own file:
- `plan_rename` refuses an element of a dependency, so following is a separate function without the declaration edits.
- `with_implicit_redefiners` looks only at own documents; it must look at the dependencies too, or references through an implicit redefinition in the dependency are missed.
- `check_resolution_preserved` compares names before and after with the dependencies unchanged. It must see the dependency's new text and edits, or it reports every updated reference as broken.
- Diagrams of a dependent refer to dependency elements by qualified name (D165), also in version 2 files, where today no text changes on a rename. Those names are rewritten, in files and in open diagrams.

This holds for every way to rename: the tool, the Properties view, a shorthand label, F2 (`Nav::rename` works in one model and must use the same plan), CLI verbs through the server, and a rename in `sysml/applyOps`, where each step keeps the dependents' texts current for the next one.

**Delete**: `sysml_delete_impact`, the confirmation and the result count and list the uses in every open dependent, with the project of each. As today, uses stay behind as unresolved and imports of the deleted element are removed, in the dependents too, in the same undoable edit.

**Dependents that are not open**: the server cannot know every project on disk that depends on this one. It reports those it can find: manifests inside the workspace folders that are not loaded (below another project, or deeper than three levels) and whose `path` dependency leads to this project. The result names them as not updated.

**Other edits** stay in one project. A move, duplicate or export into another project is refused with both names. A move inside a project that changes a qualified name used in an open dependent is made, and the result counts the references there that no longer resolve.

**Undo** needs no change: a record holds the texts of all files a plan changed (`src/model-service/undo.ts`) and is applied as text, so one undo restores a rename in every project. It works in whatever order edits in different projects were made, and after files changed project.

### D248: Folder and manifest changes
- The server declares `workspace.workspaceFolders.changeNotifications`; the language client then sends `workspace/didChangeWorkspaceFolders`. The server adds or removes projects, watches and discovery records. It also handles manifests created or deleted (D161). No restart.
- Files that change project get their IDs moved as in D245 when both projects are open, so adding a `sysml.toml` in a subfolder keeps the IDs.
- When a project goes away, its ID file is saved first and its diagnostics are cleared. Its open documents stay open and move to the project they now belong to, or to the shared model.
- VS Code restarts all extensions when the first folder is added, removed or replaced; that is a normal start.

### D249: The client's mirror and the Model view
- `ServerIndex` becomes one reader per project over one set of library documents, chosen by a file's URI: `readerFor(uri)`. Each consumer takes the reader of the file it works on. A dependency that is a project of the workspace is writable and edited through its own project (D246). `RustClient.dependencyFolders()`, which the edit service uses to refuse edits, must leave out the roots of open projects; today it contains every `path` dependency.
- Notifications `model/changed` name the project.
- With one project the Model view is today's. With two or more, the first level is one node per project: the manifest's name or the folder name, and the folder when two names are equal; the tooltip has the root path. Below each is today's tree for that project, dependencies and libraries included. Node ids contain the project, because VS Code requires unique ids and IDs can repeat (D244). Search results and Go to Symbol name the project.
- Commands run from the tree take the project of the selected node; with nothing selected, that of the active editor; else they ask.

### D250: One project is unchanged, and the change can be merged in steps
With one project, requests need no `project`, replies have no `project` field, and tree, diagnostics and ID file place are as today, except that a single project in a subfolder now keeps its ID file at its own root (D245). The existing parity goldens must stay byte-equal.

The server divides the workspace only when the client's initialization option `projects` is true. The extension sets it when the setting `sysml.project.separateModels` is on and at least two projects are open; the setting is read once when the extension starts, and a change that matters asks for a reload. The option stays for other clients.

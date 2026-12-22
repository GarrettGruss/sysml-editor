## Why

In a multi-root VS Code workspace every project shares one language server and one model (#701). Two projects that declare the same package name clash, an element of one project can be shown or changed in the other, an agent cannot say which project it means, and all element IDs are stored at the first root, with absolute paths for the other roots. D163 of `add-project-manifest` asked for one language-server workspace per project; v0.11.0 deferred it.

## What Changes

- The language server keeps one model per project: its own names, element IDs, `ids.json` and diagram resolution. Projects see each other only through declared dependencies (D242, D243, D246).
- One server process serves all projects. A process per project was compared and rejected (D242).
- A project is a folder with `sysml.toml`. Workspace folders without one keep sharing one model, as today, together with files opened from outside (D243).
- Renaming an element updates its references in every open project that depends on it, in one undoable edit, and deleting lists its uses there (D247).
- Each request and tool call has one project: from its `project` argument or from the files and elements it names. An ambiguous call is refused with the list of projects (D244).
- Existing ID files are divided once, with a backup (D245).
- Changing workspace folders or manifests adds and removes projects without a restart (D248).
- The Model view shows one top-level node per project when there is more than one. A workspace with one project looks and behaves as today (D249, D250).

## Capabilities

### New Capabilities
- `project-servers`: per-project models in one server, project of files, diagrams, requests and tool calls, per-project IDs and their migration, dependencies between open projects, folder changes and the Model view.

## Impact

- `crates/sysml-ls` (state per project, routing, folder events), `crates/sysml-core/src/ids/` and `src/tools/`, `crates/sysml-cli` (project sent to the server, discovery records), `schemas/mcp-tools.schema.json`.
- `src/client/server-index.ts` becomes one reader per project; about 40 modules in `src/` that read the model take the reader of their file. This is the largest part of the change.
- `crates/sysml-core/src/edit/`: rename and delete follow into open dependents (D247).
- Lost against today: names no longer resolve between a project and a folder without a manifest, and elements cannot be moved from one project to another (D243, D247).
- Amends D163: one model per project inside one server.
- Decisions D242 to D250. Milestone v0.14.0. Fixes #701.

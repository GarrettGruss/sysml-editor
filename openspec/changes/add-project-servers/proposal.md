## Why

In a multi-root VS Code workspace every project shares one language server and one model (#701). The server keeps a `ProjectState` per root, but there is a single `Engine`, a single `IdTable` and one `.sysml/ids.json` at the first root. Two projects that declare the same package name clash, an element ID or tree node of one project can reach the other, and an agent tool call cannot say which project it means. D163 of `add-project-manifest` asked for "one language-server workspace per project root"; v0.11.0 deferred it.

## What Changes

- The language server keeps one model per project root: its own workspace, ID table, `ids.json`, diagnostics and diagram resolution. Projects do not see each other's elements except through declared dependencies (D242 to D246).
- One server process serves all projects and shares the parsed standard library between them. A process per root was compared and rejected for memory and for the size of the client rework (D242).
- Every model request and tool call resolves a project from the file, diagram or element it names, the active editor, or an explicit `project` argument; an ambiguous call is refused with the list of projects (D243, D244).
- A project in the workspace that another project depends on by `path` is loaded as a read-only dependency of the dependent, and edited only through its own project (D246).
- Adding or removing a workspace folder, or creating or deleting a `sysml.toml`, adds, removes or re-scopes projects without restarting the server (D248).
- The Model tree shows one top-level node per project when the workspace has more than one; a workspace with one project looks and behaves exactly as today (D249, D250).

## Capabilities

### New Capabilities
- `project-servers`: per-project models in one server, project resolution for files, diagrams, requests and tool calls, per-project IDs, dependencies between workspace projects, root changes and the tree.

## Impact

- `crates/sysml-ls` (state split from one `Engine` to one per project, request routing, folder events), `crates/sysml-core/src/ids/` and `workspace.rs` (shared `Library`), `schemas/mcp-tools.schema.json` and the tool handlers (`project` argument), and the extension's `src/client/` (requests carry the project, the tree), `src/tree/`, `src/diagram/` and `src/mcp/`. The single `LanguageClient` stays (D242), so `src/extension.ts` keeps one `rustClient`.
- Amends D163: "one language-server workspace per project root" means one model per root inside the one server.
- Decisions D242 to D250. Milestone v0.14.0. Fixes #701.

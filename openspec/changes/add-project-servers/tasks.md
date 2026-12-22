# Tasks

Each numbered group is one agent PR and names the files it touches. Do them in the stated order. Decisions D242 to D250 are in design.md. Until group 7 the server divides the workspace only for a client that asks for it (D250), so every group leaves the extension working. Every PR regenerates `architecture/physical/` and `architecture/.sysml/ids.json`, with new modules allocated in `architecture/allocations.sysml`.

## 1. Divide the server state (`crates/sysml-ls`)
- [ ] 1.1 Record server memory with 1, 2 and 4 projects made from fixtures, before and after (D242)
- [ ] 1.2 `ProjectModel` in a new `crates/sysml-ls/src/projects.rs`; `src/lib.rs`, `plan.rs` and `hub.rs` reach the model through it; still one model for the whole workspace, all goldens byte-equal

## 2. Several models (`crates/sysml-ls`)
- [ ] 2.1 Option `projects`; finding projects, folder projects, file to project, loose model (D243)
- [ ] 2.2 Dependencies between open projects, open buffers in every model that holds the file, diagnostics from the owner only (D246)
- [ ] 2.3 Tests in `tests/model.rs` and `tests/lsp.rs`: equal package names, nested project, loose file, dependency edited in a buffer

## 3. ID files (`crates/sysml-core/src/ids/`, `crates/sysml-ls`)
- [ ] 3.1 ID file per project, save per project (D245)
- [ ] 3.2 Migration with backup, order of writes and the four rules of D245; tests for each rule, an unwritable target and a second load

## 4. Requests, tools and the CLI (`crates/sysml-ls`, `crates/sysml-core/src/tools/`, `crates/sysml-cli`, `schemas/mcp-tools.schema.json`)
- [ ] 4.1 `project` on `model/*`, `sysml/tool` and `sysml/applyOps`; resolution and `project-ambiguous`; tagged lists and `project` in replies (D244)
- [ ] 4.2 Plans of one project; count of references left unresolved in dependents (D247)
- [ ] 4.3 CLI verbs, `apply` and `sysml mcp` send their project (`verbs.rs`, `apply_cmd.rs`, `mcp.rs`); discovery records per project (`server_cmd.rs`, `discovery.rs`)

## 5. Folder and manifest changes (`crates/sysml-ls`, `crates/sysml-cli/src/server_cmd.rs`)
- [ ] 5.1 `workspace/didChangeWorkspaceFolders`, manifests created and deleted, IDs moved, diagnostics cleared, watches and records updated (D248)

## 6. Client: one reader per project (`src/client/`, `src/model-service/`, `src/tree/`, `src/extension.ts`)
- [ ] 6.1 `ServerIndex` per project over shared library documents, `readerFor(uri)`, read-only per reader (`server-index.ts`, `project-options.ts`) (D249)
- [ ] 6.2 Edit service, planner requests and undo with the project (`src/model-service/`, `plan-requests.ts`, `model-requests.ts`)
- [ ] 6.3 Model view with project nodes, drag and drop, commands, search (`src/tree/`)

## 7. Client: the other surfaces (`src/diagram/`, `src/requirements/`, `src/dodaf/`, `src/markdown/`, `src/mcp/`, `src/agent-tools/`, `src/agent-integration.ts`, `src/client/tool-routing.ts`)
- [ ] 7.1 Diagram editor, diagram service and Markdown preview read through `readerFor`
- [ ] 7.2 Requirements editor, DoDAF generation and their commands
- [ ] 7.3 Agent tools and routing pass and return `project`; `sysml_get_editor_context` reports it
- [ ] 7.4 The extension asks for several projects; the option `projects` is removed

## 8. Tests and docs
- [ ] 8.1 Integration test of a workspace with two projects of equal package names (CI runs it): tree, rename, diagram, agent call refused as ambiguous
- [ ] 8.2 README section on several projects, `src/skills/sysml-modeling/SKILL.md` (`project` argument) with `src/skills/bundle.generated.ts`, CHANGELOG entry with the changes for folders without a manifest (D243) and for renames across projects (D247)

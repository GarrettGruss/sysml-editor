# Tasks

Each numbered group is one agent PR and names the files it touches. Do them in the stated order. Decisions D242 to D250 are in design.md. Until group 10 the server divides the workspace only for a client that asks for it (D250), so every group leaves the extension working. Every PR regenerates `architecture/physical/` and `architecture/.sysml/ids.json`, with new modules allocated in `architecture/allocations.sysml`.

## 1. Divide the server state (`crates/sysml-ls`)
- [x] 1.1 Record server memory with 1, 2 and 4 projects made from fixtures, before and after (D242)
- [x] 1.2 `ProjectModel` in a new `crates/sysml-ls/src/projects.rs`; `src/lib.rs`, `plan.rs` and `hub.rs` reach the model through it; still one model for the whole workspace, all goldens byte-equal

## 2. Several models (`crates/sysml-ls`)
- [x] 2.1 Option `projects`; finding projects, the shared model, file to project (D243)
- [x] 2.2 Dependencies between open projects, open buffers in every model that holds the file, diagnostics from the owner only (D246)
- [x] 2.3 Tests in `tests/model.rs` and `tests/lsp.rs`: equal package names, nested project, two folders without a manifest, a file outside every folder, dependency edited in a buffer

## 3. ID files (`crates/sysml-core/src/ids/`, `crates/sysml-ls`)
- [x] 3.1 ID file per project, save per project (D245)
- [x] 3.2 Migration with backup, order of writes and the four rules of D245; tests for each rule, an unwritable target and a second load

## 4. Requests, tools and the CLI (`crates/sysml-ls`, `crates/sysml-core/src/tools/`, `crates/sysml-cli`, `schemas/mcp-tools.schema.json`)
- [x] 4.1 `project` on `model/*`, `sysml/tool` and `sysml/applyOps`; resolution and `project-ambiguous`; tagged lists and `project` in replies (D244)
- [x] 4.2 Plans of one project; refusal of moves, duplicates and exports between projects; count of references a move leaves unresolved in dependents (D247)
- [x] 4.3 CLI verbs, `apply` and `sysml mcp` send their project (`verbs.rs`, `apply_cmd.rs`, `mcp.rs`); discovery records per project (`server_cmd.rs`, `discovery.rs`)

## 5. Rename and delete across projects (`crates/sysml-core/src/edit/`, `crates/sysml-core/src/apply.rs`, `crates/sysml-ls/src/`)
- [x] 5.1 Following a rename in a dependent: `rename.rs`, `mod.rs` (dependency texts in the check), `diagrams.rs` (names of dependency elements in version 1 and 2 files); unit tests for an alias, an import, a feature chain, an implicit redefinition, a clash in the dependent (D247)
- [x] 5.2 Uses in dependents for delete and its impact: `delete.rs`, `delete_impact.rs`
- [x] 5.3 One plan from all open dependents, F2 through the same plan, `sysml/applyOps`, dependents that are not loaded: `lib.rs`, `plan.rs`, `hub.rs`, `apply.rs`; tests in `tests/plan.rs` with a chain of three projects

## 6. Folder and manifest changes (`crates/sysml-ls`, `crates/sysml-cli/src/server_cmd.rs`)
- [x] 6.1 `workspace/didChangeWorkspaceFolders`, manifests created and deleted, IDs moved, diagnostics cleared, watches and records updated (D248)

## 7. Client: one reader per project and the edit service (`src/client/`, `src/model-service/`, `src/extension.ts`)
- [x] 7.1 `ServerIndex` per project over shared library documents, `readerFor(uri)` (`server-index.ts`, `project-options.ts`) (D249)
- [x] 7.2 Planner requests with the project, edits of an open dependency through its own project, `dependencyFolders` without open projects (`plan-requests.ts`, `model-requests.ts`, `index.ts`, `src/model-service/`); test that one undo restores a rename in two projects
- [x] 7.3 The delete confirmation and the results of rename and delete show what the server reports of other projects: `dependents` and `notUpdated` of `model/preview` `deleteImpact`, `followed` and `notUpdated` of `model/plan`; a use in a dependent alone also asks for confirmation (`interactive.ts`, `service.ts`)

## 8. Client: Model view (`src/tree/`, `src/client/model-tree.ts`)
- [x] 8.1 Project nodes and ids, commands with the project of the node, drag and drop, search (D249)

## 9. Client: diagrams and documents (`src/diagram/`, `src/markdown/`, `src/requirements/`, `src/dodaf/`)
- [x] 9.1 Diagram editor, diagram service and Markdown preview read through `readerFor`
- [x] 9.2 Requirements editor, DoDAF generation and their commands

## 10. Client: agent tools, and turning it on (`src/agent-tools/`, `src/mcp/`, `src/agent-integration.ts`, `src/client/tool-routing.ts`, `src/client/project-options.ts`, `crates/sysml-ls/src/lib.rs`)
- [x] 10.1 Agent tools and routing pass and return `project`; `sysml_get_editor_context` reports it
- [x] 10.2 The extension asks for several projects (setting `sysml.project.separateModels`); `SYSML_PROJECTS` is removed

## 11. Tests and docs (`test/integration/`, `README.md`, `src/skills/`, `CHANGELOG.md`)
- [x] 11.1 Integration test of a workspace with two projects of equal package names (CI runs it): tree, rename, diagram, agent call refused as ambiguous; and one of a rename that follows into a dependent, with undo
- [x] 11.2 README section on several projects, `src/skills/sysml-modeling/SKILL.md` (`project` argument) with `src/skills/bundle.generated.ts`, CHANGELOG entry with the change for a folder without a manifest beside a project (D243)

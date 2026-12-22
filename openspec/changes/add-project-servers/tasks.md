# Tasks

Each numbered group is sized for one agent PR and names the files it touches. Group 1 first; 2 and 3 follow in order; 4, 5 and 6 depend on 2 and do not overlap each other; 7 last. Decisions D242 to D250 are in design.md.

## 1. Measure and split the server state (`crates/sysml-ls`, `crates/sysml-core`)
- [ ] 1.1 Measure server RSS with 1, 2 and 4 projects on the fixtures for the current build and record it in the PR (TBR figures); confirm D242 or reopen it
- [ ] 1.2 `ProjectModel` (engine, ids, sidecar path, touch set, diagnostics) in `crates/sysml-ls/src/lib.rs` and a new `crates/sysml-ls/src/projects.rs`; `Library` shared by `Arc` through `crates/sysml-core/src/workspace.rs`; file-to-project mapping (D243); one-project output byte-equal to the goldens (D250)

## 2. Request routing (`crates/sysml-ls`, `crates/sysml-core/src/tools`, `schemas/`)
- [ ] 2.1 Optional `project` on `model/*`, `sysml/tool` and `sysml/projects`; resolution order and `project-ambiguous` (D244); `project` in replies only with several projects
- [ ] 2.2 `project` argument in `schemas/mcp-tools.schema.json`, tool descriptions, the tool-contract tests and `src/client/tool-routing.ts` (+ `.test.ts`)
- [ ] 2.3 Plans carry their project; refuse plans that touch another project's files (D247)

## 3. IDs and dependencies (`crates/sysml-core/src/ids/`, `crates/sysml-ls`)
- [ ] 3.1 `ids.json` per project, per-project quiet-period write, one-time migration from the first-root sidecar (D245)
- [ ] 3.2 Workspace-project path dependencies shared read-only, open buffers visible, revalidation on change (D246); tests with two projects

## 4. Root and manifest changes (`crates/sysml-ls`, `src/client/workspace-files.ts`, `src/client/sync-open-documents.ts`)
- [ ] 4.1 `workspace/didChangeWorkspaceFolders`, `sysml.toml` create and delete moving files between projects, cleared diagnostics (D248); client sends the folder events and keeps open buffers

## 5. Model tree and commands (`src/tree/`, `src/client/model-tree.ts`, `src/client/model-requests.ts`)
- [ ] 5.1 Project nodes with several projects, none with one (D249); active project from the selected node for New Element and Add Diagram; search results tagged by project; tree tests

## 6. Diagrams, requirements, MCP, Markdown (`src/diagram/`, `src/requirements/`, `src/mcp/`, `src/markdown/`)
- [ ] 6.1 Pass the project (from the file or diagram URI) in `ServerIndex` (`src/client/server-index.ts`), `model/diagram`, requirements and DoDAF tool calls, `src/markdown/rust-reader.ts`; `sysml_get_editor_context` reports the project

## 7. Tests, docs, architecture
- [ ] 7.1 Server tests with two and three projects (name clash, ambiguity, add/remove root, migration); integration test of a two-root workspace (one VS Code run at a time)
- [ ] 7.2 README multi-root section, `sysml-modeling` skill (`project` argument), amend D163 note in `openspec/changes/add-project-manifest/design.md` only if the maintainer approves; regenerate `architecture/physical/`, `architecture/.sysml/ids.json`, `architecture/allocations.sysml`

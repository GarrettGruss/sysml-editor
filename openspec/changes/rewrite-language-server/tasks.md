# Tasks

Each phase ships something usable and is one or more PRs. The TypeScript core stays until phase 6.

## 0. Preparation

- [ ] 0.1 Apply the approved D132 wording to CLAUDE.md when v0.9.0 work starts

## 1. Rust core and CLI for CI (v0.9.0-alpha)

- [ ] 1.1 Cargo workspace, `rust-toolchain.toml`, CI jobs for `cargo test` and `cargo clippy`; verify CI is green
- [ ] 1.2 Lossless lexer and parser in `crates/sysml-core` (D125); verify with `cargo test` on fixtures
- [ ] 1.3 `scripts/parser-gate.ts` mode and `npm run gate:parser:rust` with the D125 criteria; verify against the recorded baseline
- [ ] 1.4 CLI `parse`, `validate`, `format`, `--format json`, exit codes; verify output against `schemas/cli.schema.json` in `cli/src/cli-schema.test.ts` with Ajv 2020
- [ ] 1.5 Resolve and validate against libraries with the embedded snapshot (D130); verify diagnostics equal the TypeScript ones on the corpus

- [ ] 1.6 CLI `rename`, `delete`, `set`, `relate`, `tool` and the `--pid`/`--prefer-dev` flags parsed (D136, D137) with schema entries; verify in `cli/src/cli-schema.test.ts`

## 2. Language server (opt in)

- [ ] 2.1 `sysml server --stdio`: didOpen/didChange/didClose overlay, diagnostics, definition, references, rename, symbols, hover, completion; verify with an LSP test harness
- [ ] 2.1a Discovery record with version, dev-host flag and start time, dead-record cleanup, `server status` (D137); verify with a test that starts two servers and kills one
- [ ] 2.2 Thin client in `src/client/` with supervisor and crash recovery (D127), setting `sysml.core`; verify with an integration test that kills the server
- [ ] 2.3 Watcher-driven incremental pipeline and cache (D130); verify budgets with `cargo bench` and an integration test
- [ ] 2.4 Platform build matrix and per-platform vsix (D129); verify install on linux-x64 and WSL, macOS, Windows runners

## 3. Tree, stable IDs and diagram files

- [ ] 3.1 `model/tree`, `model/element`, `model/changed`; tree view uses them; verify with existing tree integration tests on `rust`
- [ ] 3.2 Stable ID minting, sidecar `.sysml/ids.json` and reconciler (D126); verify with unit tests for rename, move, outside edit, ambiguity, missing sidecar
- [ ] 3.3 `.sysmld` version 2 in `schemas/sysmld.schema.json`, reader for version 1, `sysml diagram migrate`, backup on save; verify migrating every diagram under `fixtures/` and `test/`
- [ ] 3.4 `compare` mode and nightly difference report (D131)

## 4. Edit planner and webviews

- [ ] 4.1 Port planners to `model/plan` with in-memory validation (D133); verify each planner against its TypeScript tests via shared golden files
- [ ] 4.2 Extension applies WorkspaceEdits as one undo step; diagram and requirements webviews send intents through the extension; verify the integration suites on `rust`, one VS Code run at a time
- [ ] 4.3 `model/diagram` and the 500 ms open budget with `server_ms`; verify with the #395 test

## 5. MCP, CLI completion and default flip

- [ ] 5.1 Tool handlers in `sysml-core`, request `sysml/tool`, `sysml mcp` connecting to the server socket (D128); verify tool contract tests on both cores against `schemas/mcp-tools.schema.json`
- [ ] 5.2 CLI `create`, `index`, `query`, `diagram migrate`, `server`; skills and mcp unchanged; verify CLI schema tests and `cli.test.ts`
- [ ] 5.2a CLI to server routing with headless fallback, ambiguity report and exit 4, `mcp status` listing (D136, D137); verify with two-server tests including the #453 scenario
- [ ] 5.2b Contract test that CLI and MCP return the same result for each model operation (D136)
- [ ] 5.2c Rewrite skills and `sysml_guide` topics to teach CLI first and MCP for UI and live-session tools (D136); verify with a skills test and an acceptance case
- [ ] 5.2d `-h`/`--help` for every command ends with 2 or 3 described examples (Azure CLI style), mirrored in `schemas/cli.schema.json`; verify with a test that parses every example against the command's flags
- [ ] 5.3 Release assets, npm shim, signing; verify `sysml --version` equals extension version
- [ ] 5.4 Flip the default to `rust` once D131 criteria hold for two releases; verify acceptance cases

## 6. Remove the TypeScript core

- [ ] 6.1 Delete `src/parser`, `src/model`, `src/edit`, `src/workspace`, tool handler logic and the Node `cli/` logic; keep UI-driver code; verify `npm run typecheck`, `npm test`, `cargo test`, integration suites
- [ ] 6.2 Apply the approved CLAUDE.md wording (D132) and update docs; verify no remaining references to removed paths

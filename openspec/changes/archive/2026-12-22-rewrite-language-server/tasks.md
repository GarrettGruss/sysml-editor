# Tasks

Each phase ships something usable. Each numbered task is one PR with its own verification. The TypeScript core stays until phase 6. Open questions OQ1 and OQ2 (design.md) were decided on 2026-12-08: no npm shims, and `e_` plus 12 lowercase Crockford base32 characters.

## 0. Preparation

- [x] 0.1 Apply the approved D132 wording to CLAUDE.md when v0.9.0 work starts; verify by diffing against the D132 table (done by v0.14.0; ticked when archived)

## 1. Rust core and CLI for CI (v0.9.0-alpha)

- [x] 1.1 Cargo workspace, `rust-toolchain.toml`, CI jobs for `cargo test` and `cargo clippy`; verify CI is green (done by v0.14.0; ticked when archived)
- [x] 1.2 Lossless lexer in `crates/sysml-core` (D125); verify with `cargo test` tokenizing every file under `fixtures/` (done by v0.14.0; ticked when archived)
- [x] 1.2a Parser for the KerML/SysML grammar into a lossless CST (D125); verify with `cargo test` on release examples (done by v0.14.0; ticked when archived)
- [x] 1.2b Element tree, spans and qualified names from the CST; verify with `cargo test` against golden trees (done by v0.14.0; ticked when archived)
- [x] 1.3 Reference dump mode (Node, dev only) from the vendored ANTLR grammar, and `npm run gate:parser:rust` with the D125 criteria (1) to (4); verify against the recorded baseline (done by v0.14.0; ticked when archived)
- [x] 1.4 CLI skeleton: `parse`, `format`, `--format json` envelope, `--workspace`, `--quiet`, exit codes (D134); verify with `cli/src/cli-schema.test.ts` (created here) using Ajv 2020 (done by v0.14.0; ticked when archived)
- [x] 1.4a `-h`/`--help` renderer with an Examples section and `HelpExamples` loaded from `schemas/cli.schema.json` (see 5.2d for the per-command content check); verify that `sysml parse -h` ends with its examples (done by v0.14.0; ticked when archived)
- [x] 1.5 Resolve and validate against libraries with the embedded snapshot (D130); verify diagnostics equal the TypeScript ones on the corpus (done by v0.14.0; ticked when archived)
- [x] 1.5a CLI `validate` with `--fail-on`, `--rule`, `--max-diagnostics`; verify with `cli/src/cli-schema.test.ts` and a CI step that fails on an error fixture (done by v0.14.0; ticked when archived)
- [x] 1.6 Argument parsing and schema entries only for `rename`, `delete`, `set`, `relate`, `tool` and the `--pid`/`--prefer-dev` flags (D136, D137); behaviour comes in 5.2; verify that usage errors exit 2 in `cli/src/cli-schema.test.ts` (done by v0.14.0; ticked when archived)

## 2. Language server (opt in)

- [x] 2.1 `sysml server --stdio` with didOpen/didChange/didClose overlay and diagnostics; verify with an LSP test harness (done by v0.14.0; ticked when archived)
- [x] 2.1b Definition, references, rename, document and workspace symbols; verify with the same harness (done by v0.14.0; ticked when archived)
- [x] 2.1c Hover and completion; verify with the same harness (done by v0.14.0; ticked when archived)
- [x] 2.1a Discovery record with version, dev-host flag and start time, dead-record cleanup, `server status`, `.sysml/.gitignore` for `server.json` (D137); verify with a test that starts two servers and kills one (done by v0.14.0; ticked when archived)
- [x] 2.2 Thin client in `src/client/` with the `sysml.core` setting; verify with an integration test that diagnostics come from the server (done by v0.14.0; ticked when archived)
- [x] 2.2a Supervisor and crash recovery (D127); verify with an integration test that kills the server, and the fourth-crash scenario (done by v0.14.0; ticked when archived)
- [x] 2.3 Watcher-driven incremental pipeline (D130); verify with `cargo bench` budgets (done by v0.14.0; ticked when archived)
- [x] 2.3a Per-file parse cache and library snapshot loading (D130); verify the warm-start budget with `cargo bench` (done by v0.14.0; ticked when archived)
- [x] 2.4 Platform build matrix producing binaries for the six targets (D129); verify each binary runs `sysml --version` on its runner (done by v0.14.0; ticked when archived)
- [x] 2.4a Per-platform vsix packaging and the version check at start (D129); verify install on linux-x64 and WSL, macOS and Windows runners (done by v0.14.0; ticked when archived)

## 3. Tree, stable IDs and diagram files

- [x] 3.1 `model/tree`, `model/element`, `model/changed`; tree view uses them; verify with existing tree integration tests on `rust` (done by v0.14.0; ticked when archived)
- [x] 3.1a `model/validate` and Problems integration; verify with the existing validation integration tests on `rust` (done by v0.14.0; ticked when archived)
- [x] 3.2 Stable ID minting and the `.sysml/ids.json` sidecar (D126); verify with unit tests for mint, persist and missing sidecar. The ID format is decided (OQ2 A): `e_` plus 12 lowercase Crockford base32 characters, minted in one `mint_id` function (done by v0.14.0; ticked when archived)
- [x] 3.2a Reconciler for rename, move, outside edit, ambiguity and tombstones (D126); verify with unit tests for each rule and `sysml index --check` (done by v0.14.0; ticked when archived)
- [x] 3.3 `.sysmld` version 2 in `schemas/sysmld.schema.json` and the reader/writer, with version 1 still read; verify with schema tests on every diagram under `fixtures/` and `test/` (done by v0.14.0; ticked when archived)
- [x] 3.3a Version 1 to 2 migration on save with `.sysmld.v1.bak`, and `sysml diagram migrate`; verify by migrating every diagram under `fixtures/` and `test/` (done by v0.14.0; ticked when archived)
- [x] 3.4 `compare` mode and nightly difference report (D131); verify with a CI run that reports zero or listed differences (dropped: the TypeScript core it compared against was removed in v0.13.0, D131)

## 4. Edit planner and webviews

- [x] 4.1 `model/plan` protocol, in-memory validation and `refused` (D133) with the create, rename and delete intents; verify against the TypeScript tests via shared golden files (done by v0.14.0; ticked when archived)
- [x] 4.1a Remaining diagram and requirements intents; verify each planner against its TypeScript tests via shared golden files (done by v0.14.0; ticked when archived)
- [x] 4.2 Extension applies WorkspaceEdits as one undo step and handles version mismatch; verify with an integration test of edit, undo, stale document (done by v0.14.0; ticked when archived)
- [x] 4.2a Diagram and requirements webviews send intents through the extension; verify the integration suites on `rust`, one VS Code run at a time (done by v0.14.0; ticked when archived)
- [x] 4.3 `model/diagram` and the 500 ms open budget with `server_ms`; verify with the #395 test (done by v0.14.0; ticked when archived)

## 5. MCP, CLI completion and default flip

- [x] 5.1 `tools::call` with the read tools in `sysml-core` and request `sysml/tool`; verify tool contract tests on both cores against `schemas/mcp-tools.schema.json` (done by v0.14.0; ticked when archived)
- [x] 5.1a Write tools in `sysml-core`; verify the same contract tests (done by v0.14.0; ticked when archived)
- [x] 5.1b `sysml mcp` connecting to the server socket, headless fallback, reverse requests for UI tools (D128); verify with an MCP client test with and without VS Code (done by v0.14.0; ticked when archived)
- [x] 5.2 CLI `create`, `index`, `query`, `diagram migrate`, `server`; skills and mcp unchanged; verify CLI schema tests and `cli.test.ts` (done by v0.14.0; ticked when archived)
- [x] 5.2e CLI `rename`, `delete`, `set`, `relate`, `tool` behaviour (D136), including `tool` rejecting MCP-only names with exit 2; verify with the CLI schema tests (done by v0.14.0; ticked when archived)
- [x] 5.2a CLI to server routing with headless fallback, ambiguity report and exit 4, `mcp status` listing (D136, D137); verify with two-server tests including the #453 scenario (done by v0.14.0; ticked when archived)
- [x] 5.2b Contract test that CLI and MCP return the same result for each model operation (D136); verify it fails when one side is altered
- [x] 5.2c Rewrite skills and `sysml_guide` topics to teach CLI first and MCP for UI and live-session tools (D136); verify with a skills test and an acceptance case
- [x] 5.2d Fill the Examples of every command and subcommand from `HelpExamples` in `schemas/cli.schema.json`; verify with a test that parses every example against the command's flags and requires a `--format json` example where data is returned
- [x] 5.3 Release assets, `curl | sh` installer and signing; verify `sysml --version` equals the extension version
- [x] 5.3a npm shim packages: dropped, OQ1 decided A (no npm package)
- [x] 5.4 Flip the default to `rust` once D131 criteria hold for two releases; verify acceptance cases (done by v0.14.0; ticked when archived)

## 6. Remove the TypeScript core

D131 is complete: the TypeScript core was removed in v0.13.0 (#514).

- [x] 6.1 Delete `src/parser`, `src/model`, `src/edit`; verify `npm run typecheck`, `npm test`, `cargo test`
- [x] 6.1a Delete `src/workspace`, tool handler logic and the Node `cli/` logic; keep UI-driver code; verify integration suites
- [x] 6.2 Apply the approved CLAUDE.md wording (D132) and update docs; verify no remaining references to removed paths

Note (2026-12-22): the requirement "Core selection and parity" of this change (`sysml.core`) was not kept in `openspec/specs/`: the TypeScript core was removed in v0.13.0 (#514) and the setting is deprecated and ignored ("Deprecated core setting").

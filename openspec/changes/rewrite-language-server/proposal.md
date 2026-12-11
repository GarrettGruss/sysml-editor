## Why

The core (parser, model index, edit planner, diagram serialization, agent tool handlers) runs inside the VS Code extension host and a worker thread. That ties every feature to VS Code, costs a 10 MB model several seconds of Node parse time, gives no go-to-definition, rename or completion beyond diagnostics and workspace symbols, and leaves CI with nothing to run. v0.9.0 moves the core into Rust behind a long-running language server and a CLI, and makes the VS Code extension a thin client. The `.sysml` text stays the source of truth; `.sysmld` keeps layout only and refers to elements by stable ID.

## What Changes

- **BREAKING (architecture)**: a Rust core library (`sysml-core`) with a language server (`sysml-ls`, LSP over stdio) and a CLI (`sysml`) as one native binary per platform. The extension starts the server and forwards LSP and custom requests.
- LSP: didOpen/didChange with unsaved text, diagnostics, definition, references, rename, document and workspace symbols, hover, completion; custom requests `model/tree`, `model/element`, `model/plan` (the edit planner), `model/diagram`, `model/validate`.
- Diagram and requirements webviews send intents to `model/plan`; the server returns a `WorkspaceEdit` that the extension applies as undoable text edits; the re-parse refreshes tree and diagram.
- Stable element IDs minted by the server, persisted in a sidecar index (`.sysml/ids.json`), reconciled across outside edits; `.sysmld` version 2 refers to elements by ID, with automatic migration from qualified-name and locator references.
- Rust parser: decision between porting the vendored ANTLR grammar, a hand-written full-grammar parser and tree-sitter, gated by `npm run gate:parser` corpus parity.
- The CLI (`sysml parse | validate | create | format | index | query | rename | delete | set | relate | tool | diagram migrate | server | mcp | skills`) shares the core and is described by `schemas/cli.schema.json` for CI, including the help examples of every command. It is the primary agent interface for model work (D136); the MCP tool contract stays for UI and live-session tools and for clients without a shell.
- The MCP server and agent tools keep `schemas/mcp-tools.schema.json` unchanged and are implemented as server requests; the MCP bridge talks to the server, not the extension host.
- Side-by-side migration behind `sysml.core = "typescript" | "rust" | "compare"` until parity, then the TypeScript core is removed.
- Approved CLAUDE.md rewording (design D132), applied by task 0.1; this change does not edit CLAUDE.md.

## Capabilities

### New Capabilities
- `language-server`: process model, LSP features, custom requests, stable IDs, incremental pipeline, performance budget.
- `cli`: commands, JSON output, diagnostics, exit codes, schema.

### Modified Capabilities
- `agent-integration`: MCP hosted by the language server, not only while VS Code is open.
- `diagram-files`: stable-ID references and migration.
- `model-synchronization`: text edits propagate through the server; parity and rollback.
- `diagram-editor`: open budget kept with the server round trip.

## Impact

- Adds a Rust workspace (`crates/sysml-core`, `crates/sysml-ls`, `crates/sysml-cli`), a thin `src/client/`, and CI jobs for `cargo test`, the parser gate and cross-platform builds. Eventually removes `src/parser`, `src/model`, `src/edit`, `src/workspace`, `src/agent-tools` logic and the `cli/` Node package.
- Touches `package.json` (activation, settings, platform vsix targets), `schemas/`, `scripts/`, CI, and CLAUDE.md (proposed only).
- Decisions D124 to D137. Phases are in tasks.md; each ships something usable. Two questions are open and await the maintainer: npm shim packages and the final stable ID format (design.md, Open Questions).

## Out of scope

- New modeling features (those are `add-syson-parity`); multi-user or remote server features; a web or standalone editor UI (the CLI and server are headless, the UI stays in VS Code); a Rust renderer (layout and drawing stay in the webview).

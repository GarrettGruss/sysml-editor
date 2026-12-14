# Design

## Context

Today: `src/parser` wraps a vendored ANTLR4 TypeScript grammar (D2) with a snapshot-DFA fast path; `src/workspace/parse-worker-client.ts` parses in a worker thread; `src/model` builds the index; `src/edit` plans text edits; `src/model-service` applies and saves them; `src/agent-tools` and `src/mcp` serve the tool contract (`schemas/mcp-tools.schema.json`) from the extension host, with `cli/` only installing skills and bridging MCP; `.sysmld` files reference elements by qualified name or a structural locator (`schemas/sysmld.schema.json`). VS Code gets diagnostics and workspace symbols only. Decision numbers continue after D123.

## Goals / Non-Goals

**Goals:**
- One Rust core behind a language server and a CLI; the extension is a thin LSP client.
- Text stays the source of truth; every model edit is a text edit that is saved at once and undoable.
- Stable element IDs so `.sysmld` survives rename and move.
- Parity with the TypeScript core on the parser gate, the tool contract and the integration suites before it is removed.

**Non-Goals:**
- New modeling features; a second renderer; remote or multi-user servers.

## Decisions

### D124: Architecture
```
VS Code extension (thin)  <--LSP + custom requests-->  sysml-ls  --uses-->  sysml-core
  text editor: didChange (unsaved text)                  watcher -> incremental parse -> resolve/validate
  tree view: model/tree                                   -> model index (stable ID -> text span)
  webviews: intents -> model/plan -> WorkspaceEdit        edit planner, diagram serialization, tool handlers
CLI `sysml` (Rust) --uses-->  sysml-core   (parse, create, validate, format, index, query, server, mcp)
```
`sysml-core` has no LSP and no IO policy of its own beyond a `FileSystem` trait (disk, or overlay of unsaved buffers), so the CLI and server share it. The Cargo workspace has `sysml-core`, `sysml-ls`, `sysml-cli`; the shipped binary is one executable `sysml` whose `server` subcommand is the language server (`sysml-ls` is a thin alias). Rust is used for the CLI because its work is IO-bound and parallel (walk, read, parse thousands of files). The extension keeps only: LSP client, webview hosting, commands, the apply-WorkspaceEdit step, and UI automation (`sysml_ui_*`), which needs VS Code. Layout and drawing stay in the webview.

### D125: Rust parser (a)
Constraint: CLAUDE.md requires the full official grammar and forbids a subset grammar.

| Option | For | Against |
|---|---|---|
| A. Port the vendored ANTLR4 grammar with `antlr4rust` | Same grammar file, same accepted language, no semantic drift | Runtime is a young fork, adaptive LL(*) prediction is slow without our DFA snapshot work, no incremental parse, error recovery weaker |
| B. Hand-written full-grammar parser (recursive descent plus Pratt expressions, lossless CST) | Fast, incremental-friendly, best error recovery, full control of spans for the index | Largest effort; must be proven equal to the grammar |
| C. tree-sitter grammar | Incremental parse and error recovery for free | The grammar must be rewritten in its DSL (a second grammar to keep equal), GLR conflicts on SysML's keyword-heavy syntax, no proof of equivalence |

Settled (user decision): **B**, with the vendored ANTLR grammar kept as the executable specification: a generated test mode (Node, dev only) dumps the reference accept/reject and tree shape per corpus file, and the Rust parser must match. The antlr4rust port (A) is kept only as the fallback if B fails the gate; tree-sitter (C) is dropped because it creates a subset-prone second grammar. This stays inside CLAUDE.md's "full grammar" rule; only the "vendored ANTLR4 TypeScript grammar" wording changes (D132).

Acceptance gate (reuses `npm run gate:parser`): a new `npm run gate:parser:rust` runs `scripts/parser-gate.ts` over the same groups (release examples, kerml examples, standard library, community models) with the same `scripts/expected-invalid.json` excusals, calling `sysml parse --format json`. It passes only if (1) acceptance percentages are not below the recorded TypeScript baseline for every group, (2) every file the reference rejects is rejected (negative corpus), (3) for accepted files the element tree (kind, name, qualified name, span) equals the reference's, (4) the full corpus parses in under 1.5 times the TypeScript fast-path time on one core, and a 10 MB file in under 1 s. Failure of (1) to (3) blocks removal of the TypeScript parser.

### D126: Stable IDs (b)
Mint: when the server first sees an element it assigns an ID `e_` plus 12 lowercase Crockford base32 characters (`0-9a-hjkmnp-tv-z`, 60 random bits; not derived from names, so rename keeps it). Decided in OQ2 (option A). Persist: **a sidecar index** `.sysml/ids.json` at the workspace root, settled as committed to git (sorted, one element per line, so diffs stay clean), mapping ID to `{file, path, kind, ordinal, contentHash}` where `path` is the owner-ID chain plus name. Not a metadata annotation: annotations would put a line in every element, show in text diffs, and break library files that are read-only. An optional `@Id` metadata is out of scope.

Survival of outside edits (git pull, another editor, agent writing files): on each re-parse the reconciler matches new elements to old entries in order: (1) same owner ID, kind and name; (2) same owner, kind and contentHash (rename); (3) same name, kind and contentHash under a different owner (move); (4) for didChange edits, positional mapping of the edit ranges; (5) unmatched old entries become tombstones kept 30 days (a diagram node pointing to one shows as unresolved, as today); unmatched new elements get new IDs. Ambiguity (several candidates) picks none and mints a new ID rather than guess; the CLI `index --check` lists ambiguities. Library elements get deterministic IDs (`lib_` plus hash of library version and qualified name) and are not stored in the sidecar. Where the sidecar is missing (fresh clone without it, CLI in CI), IDs are re-minted and `.sysmld` ID refs fall back to the stored `qn` hint (below).

Migration of `.sysmld`: version 2 nodes and edges carry `id` (stable ID) plus `hint` (last known qualified name, for diffs and for recovery). The first open of a version 1 file resolves each `ref`/`locator` with the existing resolver, writes the sidecar, and rewrites the file (after saving a `.sysmld.v1.bak`) only when the user saves the diagram, because layout stays in memory until saved. `sysml diagram migrate` does it for CI. Unresolved v1 references stay as `hint` with no `id` and show as unresolved. Version 1 is still read forever. A diagram with an ID whose `hint` differs from the current qualified name is updated on save.

### D127: Process model (c)
One server per VS Code window and workspace root (multi-root: one server, several roots). Started on activation, `sysml server --stdio`, supervised by the client: a crash restarts it up to 3 times in 60 s with exponential backoff, then shows an error with "Open log" and "Restart" and falls back to read-only text editing (no custom features); on restart the server rebuilds from disk and the client re-sends open buffers. A request in flight during a crash fails with a retryable error, and edits are never applied twice because `model/plan` is pure (it returns edits; the client applies them with the document version it planned against, and a version mismatch rejects the edit and replans). Parsing uses a thread pool inside the server; the LSP loop never blocks. The webviews never talk to the server directly: they post intents to the extension, which forwards them as `model/*` requests (the CLAUDE.md rule that webviews use only `postMessage` holds). The MCP bridge (`sysml mcp`) is a separate process that connects to the server socket (D128).

### D128: MCP and agent tools (d)
`schemas/mcp-tools.schema.json` is unchanged: same tool names, inputs and outputs. Each tool handler moves into `sysml-core` as `tools::call(name, args)`, and the server exposes it as the LSP custom request `sysml/tool`. `sysml mcp` is the stdio MCP server; it connects to the running workspace server over a local socket (path in `.sysml/server.json`, user-only permissions) so agents see unsaved buffers; if no server is running it starts a headless server for read tools and for write tools that act on disk. This replaces "tools exist only while VS Code is open" for model tools. Tools that need VS Code (`sysml_ui_*`, screenshots, editor context, image export of a live webview) stay in the extension and are served through a reverse request from server to client, and report "VS Code must be open" when no client is attached. Contract tests run each tool against both cores until D131 completes.

### D129: Distribution (e)
Targets: `linux-x64`, `linux-arm64` (WSL on ARM, Linux), `darwin-x64`, `darwin-arm64`, `win32-x64`, `win32-arm64`; Linux builds use musl static linking so WSL and old distros work. Recommendation: **per-platform vsix** (`vsce package --target`) each containing one binary (about 8 to 12 MB), because it works offline and in air-gapped environments, installs atomically with the extension version and needs no download trust decision. Download on activation is rejected for a default (network, checksum and proxy failures) but allowed through `sysml.server.path` for a developer build. The same binaries are attached to GitHub releases for the CLI (`curl | sh` installer). No npm shim packages are published (OQ1, option A); the existing Node `cli/` package users move to the release installer. Binaries are built in CI with `cargo build --release` on native runners, signed on macOS and Windows, and the extension checks `sysml --version` equals its own version at start. WSL: the extension in the remote window uses the Linux vsix target.

### D130: Libraries, caching and performance (f)
Standard libraries (KerML, SysML, domain libraries) are parsed once at build time into a versioned binary snapshot (`libraries.bin`, rkyv or bincode) embedded in the executable and memory-mapped; the server loads it in under 50 ms and never parses library text at start. A snapshot checksum is stored with the library version; a user-supplied library path is parsed at start and cached in a per-user cache dir keyed by file hash. Workspace files are cached the same way (per-file parse result keyed by content hash, in the user cache, validated by mtime plus size). Pipeline: watcher event (notify crate, debounced 50 ms; didChange bypasses the watcher) -> reparse only the changed file -> re-resolve only dependents via a name-to-files reverse index -> revalidate those files -> publish diagnostics and a `model/changed` notification with affected IDs.

Budgets (checked in CI by `cargo bench` and by the extension integration suite): cold workspace of 10 MB and 150,000 elements indexed in under 3 s on a 4-core runner, warm (cache hit) in under 500 ms; a single-file edit to updated diagnostics in under 100 ms for a file of 5,000 lines; `model/tree` of the root in under 30 ms; `model/diagram` for 100 nodes in under 80 ms server time. The existing requirement that a diagram of up to 100 nodes whose model is parsed opens within 500 ms (#395) is kept end to end: server time 80 ms, two postMessage and LSP hops under 20 ms, webview layout and draw within the existing budget, and the phase log (`model ready`, `diagram resolved`, `layout`, `webview ready`) gains a `server_ms` field. The test from #395 runs unchanged against the Rust core.

### D131: Migration (g)
Setting `sysml.core`: `typescript` (default through phase 3), `rust`, `compare`. In `compare`, both cores run, the client uses the TypeScript answer, and differences in diagnostics, tree, planned edits and tool output are logged and counted by a nightly job over the fixtures. Switch the default to `rust` when, for two consecutive releases, parser gate parity holds, the compare difference rate on the corpus is zero apart from listed accepted differences, all unit and integration suites pass on `rust`, and the performance budgets hold. The TypeScript core is removed one release after the default flip (`typescript` setting kept for that release as rollback), and the removal is its own PR. Until removal both cores stay vscode-free as CLAUDE.md requires.

### D132: CLAUDE.md conflicts (h)
This change does not edit CLAUDE.md. The wording below is approved by the user and is applied by task 0.1 when v0.9.0 work starts:

| Current line | Conflict | Proposed wording |
|---|---|---|
| "everything runs inside VS Code's Node runtime, so use the Node toolchain, not Bun" | The core and CLI are Rust | "The extension, webviews and tests run on Node 22 LTS; use the Node toolchain, not Bun. The core, language server and CLI are Rust, built with cargo." |
| "There is no standalone mode: do not add features that work without VS Code running." | The CLI and server run headless | "The VS Code extension is the only user interface. The CLI and language server run without VS Code but add no UI of their own; every feature must still be reachable from the extension." |
| "Runtime: Node 22 LTS" and "Use Node built-ins ... global fetch" | Applies only to TS code | Add "Rust stable (pinned in `rust-toolchain.toml`) for `crates/`." |
| "Build: esbuild via npm run build" | Needs cargo | "`npm run build` bundles TypeScript and calls `cargo build --release` for the server." |
| "Unit tests: Vitest ... " | Rust tests | Add "`cargo test` for crates; `npm run gate:parser:rust` for parser parity." |
| "Parser, model index, edit planner, diagram serialization, and agent tool handlers must not import vscode" | Now Rust crates | "These live in `crates/sysml-core` and must not depend on LSP or VS Code types; the TypeScript copies must stay vscode-free until removed." |
| "The parser is the vendored third-party ANTLR4 grammar (D2). Do not write a subset grammar; the fallback ... our own full-grammar parser in TypeScript." | Parser becomes a hand-written Rust full-grammar parser | "The parser accepts the full official SysML v2 and KerML grammar and passes `gate:parser`. Do not write a subset grammar. The vendored ANTLR4 grammar is the reference for the gate." |
| "Diagrams are laid out and drawn only in the webview" | Unchanged | Keep. |
| "Webviews ... only through postMessage" | Unchanged | Keep; add "the extension forwards intents to the language server". |
| "Every edit ... is saved at once" | Unchanged | Keep; the server plans, the client applies. |
| Agents table | Rust implementation | Add "Rust work uses the same Sonnet low rule". |

### D133: Edit planner protocol
`model/plan` takes `{intent, docVersions}` and returns `{edit: WorkspaceEdit, selection?: ID[], diagnostics?: [...]}` or `{refused: reason}`. The planner validates by re-parsing the edited text in memory before returning (as `validatePlan` does today); a syntax or resolution error returns `refused`. The client applies the edit as one undoable step with `workspace.applyEdit` and saves, so undo is the editor's undo stack. Layout-only changes never call it. Intents are the existing ModelIntent kinds, addressed by stable ID.

### D134: CLI contract
Commands and output are defined in `schemas/cli.schema.json` (version field `schemaVersion`). Every command accepts `--format text|json` (default text; json for CI), `--workspace DIR`, and `--quiet`. JSON output is one object on stdout (an envelope with `schemaVersion`, `command`, `ok`, `data`, `diagnostics`); logs go to stderr. Exit codes: 0 ok, 1 findings at or above `--fail-on` (default error), 2 usage, 3 IO or internal error, 4 server unavailable. CI check: a vitest test (`cli/src/cli-schema.test.ts`) runs each command over fixtures with `--format json` and validates stdout against the matching `$defs` entry with Ajv (draft 2020-12, `ajv/dist/2020`), and a `cargo test` serializes the Rust output types and checks the schema `examples`. There is no `diagram export` command: exporting stays in the VS Code diagram editor, so there is a single renderer. `diagram migrate` is kept.

### D135: Phasing
Each phase ships something usable: (1) Rust CLI parse/validate/format on the corpus for CI; (2) language server with diagnostics, definition, rename, symbols behind `sysml.core=rust`; (3) tree and model requests, stable IDs and `.sysmld` v2; (4) edit planner and webviews; (5) MCP over the server, distribution, default flip; (6) removal of the TypeScript core.

### D136: The CLI is the primary agent interface for model work
Skills and `sysml_guide` topics teach agents to read and edit the model through `sysml` subcommands: `query`, `create`, `validate`, and the edit verbs `rename`, `delete`, `set`, `relate`, plus `sysml tool NAME --args JSON` as the generic verb that reaches every model tool in `schemas/mcp-tools.schema.json` (so no model tool lacks a CLI form). Each call goes to the running workspace server when there is one (D127 socket), so edits stay in step with unsaved buffers, and otherwise runs headless on disk. Reasons: lower token cost (no ~50 tool schemas in agent context), no window discovery, and it works in CI, scripts and any agent with a shell. D128 is unchanged: `sysml mcp` still serves the full tool contract, for clients without a shell and for Copilot language-model tools. `sysml_ui_*`, screenshots, editor context and live-webview tools stay MCP-only because they need the live session. With `--format json`, `data` of `rename`, `delete`, `set`, `relate` and `tool` equals the matching MCP tool's output; `query`, `create` and `validate` return the CLI-defined `QueryResult`, `CreateResult` and `ValidateResult` (they compose or summarise several tools), and the contract test compares the facts they report (elements, resulting file text, diagnostics) with the tool output. The CLI applies the same validation and refusal rules (D133 `refused` becomes exit 1 with an error diagnostic; untrusted workspace and syntax-error files are refused as for the tools). A contract test runs the same model operation through the CLI and through MCP and compares results. Follow-up, not decided now: a later version may slim the MCP tool set to UI and live-session tools.

**Tool-to-verb map.** There are 50 tools: 40 model tools (all reachable from the CLI) and 10 that stay MCP-only. `T` means no named verb: use `sysml tool NAME --args JSON` (`--format json` returns the tool output unchanged).

| Verb | MCP tools it covers | How |
|---|---|---|
| `validate` | `sysml_validate` | `sysml validate [PATH...]` |
| `create` | `sysml_create_element` | `sysml create KIND NAME --in OWNER`; KIND is the tool's `kind` enum |
| `rename` | `sysml_rename_element` | `--qualified-name` or `--id` plus NEW_NAME |
| `delete` | `sysml_delete_element`, `sysml_delete_impact` | `--dry-run` is the impact preview |
| `set` | `sysml_set_element_properties`, `sysml_set_visibility`, `sysml_set_expression` | keys `name`, `shortName`, `type`, `multiplicity`, `direction`, `documentation`, `visibility`, `expression` |
| `relate` | `sysml_create_relationship` | KIND is the tool's `kind` enum; `--dry-run` previews |
| `query` | `sysml_get_element`, `sysml_related_elements` | by name, kind, ID or qualified name |

Reached only through `sysml tool` (T):

| Group | Tools |
|---|---|
| Browse | `sysml_list_files`, `sysml_get_element_tree`, `sysml_shown_in`, `sysml_relationship_kinds`, `sysml_guide` |
| Element edits | `sysml_set_transition`, `sysml_repair_element`, `sysml_redefine_feature`, `sysml_find_replace`, `sysml_duplicate_element`, `sysml_export_package`, `sysml_state_action`, `sysml_add_case_member`, `sysml_create_variation`, `sysml_set_variant`, `sysml_requirement_part` |
| Requirements and reports | `sysml_create_requirement`, `sysml_read_requirements_document`, `sysml_read_verification_matrix`, `sysml_dodaf_generate` |
| Diagram files | `sysml_list_diagrams`, `sysml_read_diagram`, `sysml_create_diagram`, `sysml_add_to_diagram`, `sysml_remove_from_diagram`, `sysml_layout_diagram`, `sysml_apply_diagram_aspect`, `sysml_show_hide_diagram_members`, `sysml_diagram_view` |

MCP-only (they need the live VS Code session; the CLI does not offer them, exit 2): `sysml_get_editor_context`, `sysml_ui_command`, `sysml_ui_answer`, `sysml_ui_state`, `sysml_ui_diagram`, `sysml_ui_requirements`, `sysml_ui_tree`, `sysml_ui_screenshot`, `sysml_ui_highlight`, `sysml_ui_wait_for_user`.

Notes: the diagram-file tools change layout that stays in memory until the diagram is saved, so while a diagram is open in an editor they must go to the live session as the MCP tools do today; headless they edit the `.sysmld` file. `sysml tool` rejects an unknown or MCP-only name with exit 2 and lists the valid names. A frequent `T` tool may later get a named verb without changing this contract.

Every command's help ends with two or three described examples (published in `schemas/cli.schema.json` as `HelpExamples`), in the Azure CLI style; agents learn a verb from `sysml <verb> -h` instead of from tool schemas, which keeps the token saving.

### D137: Server discovery never guesses between windows (issue #453)
When more than one live server matches the target workspace (two VS Code windows on one folder, or a dev host plus an installed extension), `sysml mcp` and the CLI do not pick one. They report the clash, listing each server's pid, extension and server version, start time and whether it is an Extension Development Host, and fail with exit 4 unless the user chose: `--pid PID`, `--prefer-dev`, or `SYSML_SERVER_PID`. The server writes version, dev-host flag and start time into its discovery record (`.sysml/server.json`, or per-user entries) so nothing is probed. `sysml mcp status` and `sysml server status` list every live server with those fields. Records of dead processes are ignored and cleaned up. Scenario from #453: the bridge silently reached an installed 0.6.0 window instead of the v0.8.0 dev host. `.sysml/server.json` holds a socket path and pid, so it is listed in `.sysml/.gitignore` while `.sysml/ids.json` is committed (D126).

## Risks / Trade-offs

- [Hand-written parser misses part of the grammar] -> gate parity, ANTLR reference as oracle, option A fallback.
- [Sidecar missing or stale] -> hint fallback, `index --check`, tombstones.
- [Two cores double the maintenance] -> time-boxed by D131 criteria.
- [Per-platform vsix publishing complexity] -> CI matrix, one binary per vsix.
- [Server crash loses UX] -> supervisor, buffers resent, pure planner.
- [Agents lose tools when VS Code closes] -> headless server covers model tools.
- [CLI and MCP drift apart] -> both call `tools::call`; a contract test compares their results (D136).
- [Two windows on one folder make discovery ambiguous] -> fail and list, never guess (D137).
- [Shell-less agents] -> MCP keeps the full contract (D128, D136).

### D131 override (issue #513, PR #658): the default flips to rust in v0.10.0
The maintainer decided to make `rust` the default of `sysml.core` in v0.10.0 rather than after two consecutive releases that meet the D131 criteria. The other D131 terms stand: `typescript` and `compare` stay selectable as rollback, the compare job keeps running over the fixtures, and the removal of the TypeScript core remains its own PR one release after the flip. The main-window integration run uses `rust`; a second window runs `typescript` so the rollback stays tested. Failures on `rust` at the flip are fixed in the product, not by loosening tests.

## Settled decisions

- CLAUDE.md wording in D132 is approved; it is applied by task 0.1, not by this change.
- Parser is the hand-written Rust full-grammar parser (D125 option B); antlr4rust is the fallback only.
- `.sysml/ids.json` is committed to git (D126).
- No `diagram export` command (D134); `diagram migrate` stays.

## Open Questions

Both were decided by the maintainer on 2026-12-08 (OQ1: A, OQ2: A); D129, D126, task 5.3 and the `ElementId` pattern in `schemas/cli.schema.json` point here.

### OQ1: npm shim packages for the CLI (DECIDED 2026-12-08: A)
Depends on: D129, task 5.3. Release assets with a `curl | sh` installer are settled; the question is whether to also publish to npm so that `npx` and `npm i -D` work in Node-based CI and for agents.

| Option | For | Against |
|---|---|---|
| A. No npm package | Nothing to publish or maintain; no scope to claim; no postinstall trust questions | CI on Node images needs `curl`; `npx sysml ...` does not work; the existing Node `cli/` package users (skills, MCP bridge) must switch installers |
| B. `@sysml/cli` plus one optional-dependency package per platform (six), as esbuild does | Works offline after install, no download at install, `npx` works, a version pin gives a binary pin; replaces the current Node `cli/` entry point | Seven packages to publish in lockstep from CI; the `@sysml` scope must be owned (availability not checked); needs npm provenance and a token |
| C. One package with a postinstall download from the GitHub release | One package only | Network at install, breaks air-gapped and `--ignore-scripts`, needs checksum and proxy handling (the reasons D129 rejects download on activation) |

Recommendation: B, published from the release workflow after task 5.3's binaries exist, under a scope the maintainer confirms. If the maintainer prefers fewer moving parts for 0.9.0, A now and B later is safe, because B adds no requirement the other tasks depend on.

### OQ2: Final stable ID format (DECIDED 2026-12-08: A)
Depends on: D126, the `ElementId` pattern in `schemas/cli.schema.json`, the `.sysmld` version 2 schema (task 3.3), and the `lib_` library IDs. The earlier placeholder mixed alphabets (D126 said `a-z2-7`, the schema allowed `0-9a-z`); option A settles both on lowercase Crockford base32.

| Option | For | Against |
|---|---|---|
| A. Keep the shape: `e_` plus 12 characters of Crockford base32 (60 bits) | Short and readable in diffs and logs; collision odds across 150,000 elements are about 1e-8; fixes the alphabet inconsistency | Not a standard format; random, so a lost sidecar re-mints everything |
| B. ULID or UUIDv7 (26 or 36 characters) | Standard tools and parsers, time-sortable, no collision concern | Long in `.sysmld` and `ids.json` diffs; leaks creation time; the `e_`/`lib_` prefix scheme needs a wrapper |
| C. Random mint, but seeded once from kind, owner path and name (then persisted) | A fresh clone without the sidecar gets mostly the same IDs, which softens the missing-sidecar weakness | Two branches that add the same-named element mint the same ID, which merges silently into one identity; a deleted and re-created element of the same name reuses its ID |

Recommendation: A, with the alphabet fixed to Crockford lowercase and the schema pattern changed to match. It keeps the design as written and the missing-sidecar fallback (qualified-name hint) already covers the gap that C tries to close.

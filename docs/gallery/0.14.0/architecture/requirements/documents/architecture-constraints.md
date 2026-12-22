_Exported from package `ReqArchitectureConstraints` on 2026-12-22T23:40:12Z. A snapshot: regenerate it to refresh._

# ReqArchitectureConstraints <!-- qn: ReqArchitectureConstraints -->

1 **ARC ArchitectureConstraintsCapability** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability -->

The constraints that CLAUDE.md puts on the architecture and the way of working of the SysML Editor.

- Satisfied by: ExtensionHost, BuildRelease, RustCore, Cli, LanguageServer, McpServer

1.1 **ARC-01 NodeToolchain** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::NodeToolchain -->

The extension, webviews and tests run on Node 22 LTS; use the Node toolchain, not Bun. Runtime: Node 22 LTS for TypeScript code; Rust stable (pinned in `rust-toolchain.toml`) for `crates/`.

- Satisfied by: Bundling

1.2 **ARC-02 NoBun** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::NoBun -->

Do not use Bun or any `Bun.*` API anywhere (extension, tests, or scripts).

- Satisfied by: Bundling

1.3 **ARC-03 PackageManager** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::PackageManager -->

Package manager: `npm install`, `npm run <script>`, `npx <package>`.

- Satisfied by: Activation

1.4 **ARC-04 BuildWithEsbuild** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::BuildWithEsbuild -->

Build: esbuild via `npm run build` (calls `cargo build --release` for the server; bundles the extension host as CJS with `vscode` external, the MCP bridge script, and the webviews).

- Satisfied by: Bundling

1.5 **ARC-05 TestCommands** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::TestCommands -->

Unit tests: Vitest via `npm test`. Integration tests: `@vscode/test-electron` via `npm run test:integration`. `cargo test` for crates; `npm run gate:parser:rust` for parser parity.

- Satisfied by: Workflows, ParserGate

1.6 **ARC-06 TypeCheck** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::TypeCheck -->

Type check: `npm run typecheck` (`tsc --noEmit`).

- Satisfied by: Workflows

1.7 **ARC-07 NodeBuiltIns** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::NodeBuiltIns -->

Use Node built-ins (`node:fs/promises`, `node:path`, `node:child_process`) and the global `fetch`. Do not use dotenv unless a task requires it.

- Satisfied by: ExtensionHost

1.8 **ARC-08 RustCoreServerAndCLI** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::RustCoreServerAndCLI -->

The core, language server and CLI are Rust, built with cargo.

- Satisfied by: RustCore, LanguageServer, Cli

1.9 **ARC-09 ExtensionIsTheOnlyInterface** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::ExtensionIsTheOnlyInterface -->

The VS Code extension is the only user interface. The CLI and language server run without VS Code but add no UI of their own; every feature must still be reachable from the extension.

- Satisfied by: ExtensionHost, Cli, LanguageServer

1.10 **ARC-10 CoreIndependentOfVSCode** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::CoreIndependentOfVSCode -->

Parser, model index, edit planner, diagram serialization, and agent tool handlers must not import `vscode`, so they can be unit tested without it. These live in `crates/sysml-core` and must not depend on LSP or VS Code types; the TypeScript copies must stay vscode-free until removed.

- Satisfied by: RustCore, AgentTools, EditSupport, ModelReader, SharedFormat

1.11 **ARC-11 MCPServerForAgents** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::MCPServerForAgents -->

This project is a VS Code extension. It hosts an MCP server for agents.

- Satisfied by: McpServer, SysmlMcpCommand

1.12 **ARC-12 DiagramsDrawnOnlyInTheWebview** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::DiagramsDrawnOnlyInTheWebview -->

Diagrams are laid out and drawn only in the webview; do not add a second renderer in the extension host.

- Satisfied by: AutoLayout, Renderer

1.13 **ARC-13 WebviewsTalkByPostMessage** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::WebviewsTalkByPostMessage -->

Webviews run in a browser sandbox and communicate with the extension host only through `postMessage`; the extension forwards intents to the language server.

- Satisfied by: PageEntry, DiagramViewModel, RequirementsProtocol, EditRequests

1.14 **ARC-14 FixturesAreReadOnly** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::FixturesAreReadOnly -->

`fixtures/` holds the official SysML v2 release and example models. Treat them as read-only test data.

1.15 **ARC-15 PlanningInOpenspec** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::PlanningInOpenspec -->

Planning lives in `openspec/changes/`; completed changes are archived under `openspec/changes/archive/` and the current requirements live in `openspec/specs/`.

1.16 **ARC-16 FullGrammar** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::FullGrammar -->

The parser accepts the full official SysML v2 and KerML grammar and passes `gate:parser`. Do not write a subset grammar. The vendored ANTLR4 grammar is the reference for the gate.

- Satisfied by: Parser, ParserGate

1.17 **ARC-17 EditsAreSavedAtOnce** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::EditsAreSavedAtOnce -->

Every edit that changes the model through the editor or a tool is saved at once (the server plans, the client applies), so the graphical editors and the SysML text never disagree.

- Satisfied by: PlanService, ModelEditHost

1.18 **ARC-18 TextFirstForAgents** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::TextFirstForAgents -->

Agents write new content as SysML text and run `sysml check` after writing, and use the tools for refactors (rename, delete, move, redefine).

- Satisfied by: AgentGuides, CheckAndFormat

1.19 **ARC-19 LayoutStaysInMemory** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::LayoutStaysInMemory -->

Diagram layout and style stay in memory until the user saves the diagram; a model edit must not save them.

- Satisfied by: DiagramState, DiagramFileIo

1.20 **ARC-20 InheritedFeaturesAreNotChanged** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::InheritedFeaturesAreNotChanged -->

Features a usage inherits from its definition must not be changed from the usage.

- Satisfied by: ModelService, RelationEdits

1.21 **ARC-21 MergeOnlyThroughDeployBranches** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::MergeOnlyThroughDeployBranches -->

Work is merged into the version's deploy branch through pull requests that agents may open, close, and merge. Only a human merges the deploy PR into `main`. Never push to `main` or merge into it.

- Satisfied by: Workflows

1.22 **ARC-22 CheapestAgents** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::CheapestAgents -->

Minimize token cost. Use the cheapest model and effort level that can do the job, and delegate to subagents whenever the work can be handed off.

1.23 **ARC-23 OrderOfChanges** (requirement) <!-- qn: ReqArchitectureConstraints::ArchitectureConstraintsCapability::OrderOfChanges -->

Do not start a later change before the earlier one is done.

Not satisfied by a part of the system, on purpose:

- **ARC-14** (out of scope): Test data rule: fixtures/ is read-only test data and ships nowhere.
- **ARC-15** (out of scope): Process rule: where planning documents live; no shipped code.
- **ARC-22** (out of scope): Process rule: how agents and models are chosen; no shipped code.
- **ARC-23** (out of scope): Process rule: the order in which planned changes are started; no shipped code.

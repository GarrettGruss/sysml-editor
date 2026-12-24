package ReqArchitectureConstraints {
    private import Arch::*;
    requirement <'ARC'> ArchitectureConstraintsCapability {
        doc /* The constraints that CLAUDE.md puts on the architecture and the way of working of the SysML Editor. */
        @SpecRef { spec = "CLAUDE.md"; title = "Architecture constraints"; }
        @Status { value = "implemented"; }
        requirement <'ARC-01'> NodeToolchain {
            doc /* The extension, webviews and tests run on Node 22 LTS; use the Node toolchain, not Bun. Runtime: Node 22 LTS for TypeScript code; Rust stable (pinned in `rust-toolchain.toml`) for `crates/`. */
            @SpecRef { spec = "CLAUDE.md"; title = "Node toolchain"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-02'> NoBun {
            doc /* Do not use Bun or any `Bun.*` API anywhere (extension, tests, or scripts). */
            @SpecRef { spec = "CLAUDE.md"; title = "No Bun"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-03'> PackageManager {
            doc /* Package manager: `npm install`, `npm run <script>`, `npx <package>`. */
            @SpecRef { spec = "CLAUDE.md"; title = "Package manager"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-04'> BuildWithEsbuild {
            doc /* Build: esbuild via `npm run build` (calls `cargo build --release` for the server; bundles the extension host as CJS with `vscode` external, the MCP bridge script, and the webviews). */
            @SpecRef { spec = "CLAUDE.md"; title = "Build with esbuild"; }
            @Status { value = "implemented with deviation"; reason = "npm run build (package.json line 4868) runs generate:skills and esbuild.mjs and does not call cargo build --release; scripts/dev.sh and the release workflow build the server."; }
        }
        requirement <'ARC-05'> TestCommands {
            doc /* Unit tests: Vitest via `npm test`. Integration tests: `@vscode/test-electron` via `npm run test:integration`. `cargo test` for crates; `npm run gate:parser:rust` for parser parity. */
            @SpecRef { spec = "CLAUDE.md"; title = "Test commands"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-06'> TypeCheck {
            doc /* Type check: `npm run typecheck` (`tsc --noEmit`). */
            @SpecRef { spec = "CLAUDE.md"; title = "Type check"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-07'> NodeBuiltIns {
            doc /* Use Node built-ins (`node:fs/promises`, `node:path`, `node:child_process`) and the global `fetch`. Do not use dotenv unless a task requires it. */
            @SpecRef { spec = "CLAUDE.md"; title = "Node built-ins"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-08'> RustCoreServerAndCLI {
            doc /* The core, language server and CLI are Rust, built with cargo. */
            @SpecRef { spec = "CLAUDE.md"; title = "Rust core, server and CLI"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-09'> ExtensionIsTheOnlyInterface {
            doc /* The VS Code extension is the only user interface. The CLI and language server run without VS Code but add no UI of their own; every feature must still be reachable from the extension. */
            @SpecRef { spec = "CLAUDE.md"; title = "Extension is the only interface"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-10'> CoreIndependentOfVSCode {
            doc /* Parser, model index, edit planner, diagram serialization, and agent tool handlers must not import `vscode`, so they can be unit tested without it. These live in `crates/sysml-core` and must not depend on LSP or VS Code types; the TypeScript copies must stay vscode-free until removed. */
            @SpecRef { spec = "CLAUDE.md"; title = "Core independent of VS Code"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-11'> MCPServerForAgents {
            doc /* This project is a VS Code extension. It hosts an MCP server for agents. */
            @SpecRef { spec = "CLAUDE.md"; title = "MCP server for agents"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-12'> DiagramsDrawnOnlyInTheWebview {
            doc /* Diagrams are laid out and drawn only in the webview; do not add a second renderer in the extension host. */
            @SpecRef { spec = "CLAUDE.md"; title = "Diagrams drawn only in the webview"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-13'> WebviewsTalkByPostMessage {
            doc /* Webviews run in a browser sandbox and communicate with the extension host only through `postMessage`; the extension forwards intents to the language server. */
            @SpecRef { spec = "CLAUDE.md"; title = "Webviews talk by postMessage"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-14'> FixturesAreReadOnly {
            doc /* `fixtures/` holds the official SysML v2 release and example models. Treat them as read-only test data. */
            @SpecRef { spec = "CLAUDE.md"; title = "Fixtures are read-only"; }
            @Status { value = "out of scope"; reason = "Test data rule: fixtures/ is read-only test data and ships nowhere."; }
        }
        requirement <'ARC-15'> PlanningInOpenspec {
            doc /* Planning lives in `openspec/changes/`; completed changes are archived under `openspec/changes/archive/` and the current requirements live in `openspec/specs/`. */
            @SpecRef { spec = "CLAUDE.md"; title = "Planning in openspec"; }
            @Status { value = "out of scope"; reason = "Process rule: where planning documents live; no shipped code."; }
        }
        requirement <'ARC-16'> FullGrammar {
            doc /* The parser accepts the full official SysML v2 and KerML grammar and passes `gate:parser`. Do not write a subset grammar. The vendored ANTLR4 grammar is the reference for the gate. */
            @SpecRef { spec = "CLAUDE.md"; title = "Full grammar"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-17'> EditsAreSavedAtOnce {
            doc /* Every edit that changes the model through the editor or a tool is saved at once (the server plans, the client applies), so the graphical editors and the SysML text never disagree. */
            @SpecRef { spec = "CLAUDE.md"; title = "Edits are saved at once"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-18'> TextFirstForAgents {
            doc /* Agents write new content as SysML text and run `sysml check` after writing, and use the tools for refactors (rename, delete, move, redefine). */
            @SpecRef { spec = "CLAUDE.md"; title = "Text first for agents"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-19'> LayoutStaysInMemory {
            doc /* Diagram layout and style stay in memory until the user saves the diagram; a model edit must not save them. */
            @SpecRef { spec = "CLAUDE.md"; title = "Layout stays in memory"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-20'> InheritedFeaturesAreNotChanged {
            doc /* Features a usage inherits from its definition must not be changed from the usage. */
            @SpecRef { spec = "CLAUDE.md"; title = "Inherited features are not changed"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-21'> MergeOnlyThroughDeployBranches {
            doc /* Work is merged into the version's deploy branch through pull requests that agents may open, close, and merge. Only a human merges the deploy PR into `main`. Never push to `main` or merge into it. */
            @SpecRef { spec = "CLAUDE.md"; title = "Merge only through deploy branches"; }
            @Status { value = "implemented"; }
        }
        requirement <'ARC-22'> CheapestAgents {
            doc /* Minimize token cost. Use the cheapest model and effort level that can do the job, and delegate to subagents whenever the work can be handed off. */
            @SpecRef { spec = "CLAUDE.md"; title = "Cheapest agents"; }
            @Status { value = "out of scope"; reason = "Process rule: how agents and models are chosen; no shipped code."; }
        }
        requirement <'ARC-23'> OrderOfChanges {
            doc /* Do not start a later change before the earlier one is done. */
            @SpecRef { spec = "CLAUDE.md"; title = "Order of changes"; }
            @Status { value = "out of scope"; reason = "Process rule: the order in which planned changes are started; no shipped code."; }
        }
    }
    satisfy ArchitectureConstraintsCapability::NodeToolchain by BuildReleaseStructure::Bundling;
    // The rule covers extension, tests and scripts alike; the build files and scripts are where the toolchain is chosen.
    satisfy ArchitectureConstraintsCapability::NoBun by BuildReleaseStructure::Bundling;
    // package.json is the contribution manifest of the extension and also holds the npm scripts, so the leaf that owns the file is the satisfier.
    satisfy ArchitectureConstraintsCapability::PackageManager by ExtensionHostStructure::Activation;
    satisfy ArchitectureConstraintsCapability::BuildWithEsbuild by BuildReleaseStructure::Bundling;
    satisfy ArchitectureConstraintsCapability::TestCommands by BuildReleaseStructure::Workflows;
    satisfy ArchitectureConstraintsCapability::TestCommands by BuildReleaseStructure::ParserGate;
    satisfy ArchitectureConstraintsCapability::TypeCheck by BuildReleaseStructure::Workflows;
    // A coding rule for all TypeScript code of the extension host; no single leaf owns it.
    satisfy ArchitectureConstraintsCapability::NodeBuiltIns by ExtensionHostStructure::ExtensionHost;
    // Each of the three Rust programs is one subsystem; the sentence names all three.
    satisfy ArchitectureConstraintsCapability::RustCoreServerAndCLI by RustCoreStructure::RustCore;
    satisfy ArchitectureConstraintsCapability::RustCoreServerAndCLI by LanguageServerStructure::LanguageServer;
    satisfy ArchitectureConstraintsCapability::RustCoreServerAndCLI by CliStructure::Cli;
    // The sentence relates three subsystems: the extension is the interface, the other two add none.
    satisfy ArchitectureConstraintsCapability::ExtensionIsTheOnlyInterface by ExtensionHostStructure::ExtensionHost;
    satisfy ArchitectureConstraintsCapability::ExtensionIsTheOnlyInterface by CliStructure::Cli;
    satisfy ArchitectureConstraintsCapability::ExtensionIsTheOnlyInterface by LanguageServerStructure::LanguageServer;
    satisfy ArchitectureConstraintsCapability::CoreIndependentOfVSCode by RustCoreStructure::RustCore;
    satisfy ArchitectureConstraintsCapability::CoreIndependentOfVSCode by McpServerStructure::AgentTools;
    satisfy ArchitectureConstraintsCapability::CoreIndependentOfVSCode by ExtensionHostStructure::EditSupport;
    satisfy ArchitectureConstraintsCapability::CoreIndependentOfVSCode by ExtensionHostStructure::ModelReader;
    satisfy ArchitectureConstraintsCapability::CoreIndependentOfVSCode by ExtensionHostStructure::SharedFormat;
    satisfy ArchitectureConstraintsCapability::MCPServerForAgents by McpServerStructure::McpServer;
    satisfy ArchitectureConstraintsCapability::MCPServerForAgents by McpServerStructure::SysmlMcpCommand;
    // The extension host has no renderer: layout and drawing are done by the leaves of the diagram page only.
    satisfy ArchitectureConstraintsCapability::DiagramsDrawnOnlyInTheWebview by DiagramWebviewStructure::AutoLayout;
    satisfy ArchitectureConstraintsCapability::DiagramsDrawnOnlyInTheWebview by DiagramWebviewStructure::Renderer;
    satisfy ArchitectureConstraintsCapability::WebviewsTalkByPostMessage by DiagramWebviewStructure::PageEntry;
    satisfy ArchitectureConstraintsCapability::WebviewsTalkByPostMessage by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy ArchitectureConstraintsCapability::WebviewsTalkByPostMessage by RequirementsWebviewStructure::RequirementsProtocol;
    satisfy ArchitectureConstraintsCapability::WebviewsTalkByPostMessage by ExtensionHostStructure::EditRequests;
    satisfy ArchitectureConstraintsCapability::FullGrammar by RustCoreStructure::Parser;
    satisfy ArchitectureConstraintsCapability::FullGrammar by BuildReleaseStructure::ParserGate;
    satisfy ArchitectureConstraintsCapability::EditsAreSavedAtOnce by LanguageServerStructure::PlanService;
    satisfy ArchitectureConstraintsCapability::EditsAreSavedAtOnce by ExtensionHostStructure::ModelEditHost;
    satisfy ArchitectureConstraintsCapability::TextFirstForAgents by McpServerStructure::AgentGuides;
    satisfy ArchitectureConstraintsCapability::TextFirstForAgents by CliStructure::CheckAndFormat;
    satisfy ArchitectureConstraintsCapability::LayoutStaysInMemory by ExtensionHostDiagramStructure::DiagramState;
    satisfy ArchitectureConstraintsCapability::LayoutStaysInMemory by ExtensionHostDiagramStructure::DiagramFileIo;
    satisfy ArchitectureConstraintsCapability::InheritedFeaturesAreNotChanged by ExtensionHostStructure::ModelService;
    satisfy ArchitectureConstraintsCapability::InheritedFeaturesAreNotChanged by RustCoreEditStructure::RelationEdits;
    satisfy ArchitectureConstraintsCapability::MergeOnlyThroughDeployBranches by BuildReleaseStructure::Workflows;
    // derived from 8 of 19 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy ArchitectureConstraintsCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 7 of 19 requirements (leaves of BuildRelease satisfy them); not a judgement of its own
    satisfy ArchitectureConstraintsCapability by BuildReleaseStructure::BuildRelease;
    // derived from 4 of 19 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy ArchitectureConstraintsCapability by RustCoreStructure::RustCore;
    // derived from 3 of 19 requirements (leaves of Cli satisfy them); not a judgement of its own
    satisfy ArchitectureConstraintsCapability by CliStructure::Cli;
    // derived from 3 of 19 requirements (leaves of LanguageServer satisfy them); not a judgement of its own
    satisfy ArchitectureConstraintsCapability by LanguageServerStructure::LanguageServer;
    // derived from 3 of 19 requirements (leaves of McpServer satisfy them); not a judgement of its own
    satisfy ArchitectureConstraintsCapability by McpServerStructure::McpServer;
}

# Conventions of the logical architecture model

The logical model is the SysML v2 description of the SysML Editor itself: who uses it, what it is made of, what it does, which interfaces it offers and the user flows that run through it. This file first says how to read the model, then gives the rules for editing it. The standard the model must meet is `test/acceptance/cases/architecture/case.md`.

## How to read this model

1. Start at `context.sysml`: the actors (`Modeler`, `AiAgent`, `CiPipeline`, `Maintainer`) and the external systems (`VsCode`, `WorkspaceFiles`, `GitHub`) the editor talks to.
2. Read `structure/system.sysml` for levels 0 to 2: `SysMLEditor`, its eleven subsystems (level 1) and their components (level 2), with ports, pair interfaces and delegation (section 3a). The table in section 2 lists them.
3. Read the subsystem files `structure/<subsystem>.sysml` for level 3: the small parts that own source files. The `doc` of each part ends with a `Code:` line naming its source files; every source file belongs to exactly one leaf part.
4. Read `functions.sysml` for what the system does. It has two layers. The coarse functions at the top (`PlanEdit`, `ServeTools`, `RouteLspRequest`, ...) say what a whole component does. The finer functions from the section "Core subcomponents" on say what one level 3 part does. A coarse function is a decomposition: its nested action usages are typed by the finer functions it is made of. Every top-level function is performed by exactly one component (`perform action` in its part def).
5. Read the interface files for the surfaces: `interfaces/cli.sysml` (commands), `interfaces/mcp.sysml` (agent tools), `interfaces/vscode.sysml` (commands, settings, views, language model tool contributions), `interfaces/webview.sysml` (postMessage protocols), `interfaces/lsp.sysml` (language server methods). Each command or tool is an `action def` with a nested `action implementedBy : <Function>;`.
6. Read `flows/` for the user flows: one file per flow, each a use case and an ordered action flow whose steps are `perform action` usages inside the participating components.
7. `data/` holds the shared items, ports and file formats, `requirements.sysml` the constraints and `requirements/` the OpenSpec requirements per capability, `states.sysml` the state machines and `capabilities.sysml` the capabilities.

What `implementedBy` means: it traces a command, tool or VS Code command to the logical function that does the work, and through the function's performer to a component and its code. A trace names the finest function that fits. A flow step is `perform action stepX : T;` inside a component usage, where `T` is a function or a command or tool; a step that names a command or tool continues through that command's `implementedBy`.

## 1. Layout and packages

Every file holds exactly one top-level package. A package cannot be split over two files.

| File | Package | Content |
|---|---|---|
| `metadata.sysml` | `SysMLEditorMetadata` | Tags: `CliCommand`, `AgentTool`, `VsCodeCommand`, `Setting`, `Contribution`, `LspMethod`, `WebviewMessageType`, `FileFormat`, `UserFlow`, and the enums `ToolCategory`, `LspDirection`, `LspKind`, `WebviewDirection`, `ContributionKind` |
| `context.sysml` | `SysMLEditorSystemContext` | Actors (`Modeler`, `AiAgent`, `CiPipeline`, `Maintainer`), external systems (`VsCode`, `WorkspaceFiles`, `GitHub` with `actions`, `releases`, `pages`), part def `SysMLEditorContext` |
| `data/items.sysml` | `SysMLEditorData` | Shared items, shared port defs and interface defs (`LspPort`, `WebviewPort`, `McpStdioPort`, `CliPort`, `FilePort`, `PhysicalPort`, `ModelPort`, `UiPort`, `VsCodeApiPort`, `GitHubPort` and their `...Link` interface defs) |
| `data/formats.sysml` | `SysMLEditorFormats` | File formats and the CLI envelope |
| `structure/system.sysml` | `SysMLEditorComponents` | Levels 0 to 2 of the decomposition, ports, pair interfaces, `bind` delegation |
| `structure/links.sysml` | `SysMLEditorLinks` | One interface def per interacting pair of sibling components (also in the context); imports only `SysMLEditorData` |
| `structure/<subsystem>.sysml` | `StructureCore`, `StructureLanguageServer`, `StructureCli`, `StructurePhysical`, `StructureExtensionHost`, `StructureDiagramWebview`, `StructureRequirementsWebview`, `StructureMarkdownPreview`, `StructureMcp`, `StructureToolchain` | Level 3 subcomponents of that subsystem and their ports |
| `functions.sysml` | `SysMLEditorFunctions` | Logical functions (top-level `action def`), the two pipelines |
| `interfaces/cli.sysml` | `SysMLEditorCli` | CLI commands, the CLI port and interface defs, the five command modules (`InspectCommands`, `EditCommands`, `ProjectCommands`, `PhysicalCommands`, `ServerCommands`) |
| `requirements.sysml` | `SysMLEditorRequirements` | The requirement defs, the architecture constraints of `CLAUDE.md` (`ARCH-01` to `ARCH-16`) and their satisfy links |
| `requirements/<capability>.sysml` | `SysMLEditorRequirements::<Capability>` | The requirements of one OpenSpec capability: capability requirement, spec requirements, acceptance criteria (see section 4, Requirements from OpenSpec) |
| `interfaces/mcp.sysml` | `SysMLEditorMcp` | MCP agent tools, the MCP port and interface defs, the MCP session messages; no part defs |
| `interfaces/vscode.sysml` | `SysMLEditorVsCode` | Commands, settings, views, custom editors, menus, keybindings, walkthroughs, language model tools; no part defs |
| `interfaces/webview.sysml` | `SysMLEditorWebview` | postMessage protocols, one port def and interface def per webview |
| `interfaces/lsp.sysml` | `SysMLEditorLsp` | Standard LSP methods and `sysml/*` methods |
| `flows/<flow>.sysml` | `Flow<Name>` | One use case plus action flow per user flow; 15 files (section 6) |
| `states.sysml` | `SysMLEditorStates` | State machines |
| `capabilities.sysml` | `SysMLEditorCapabilities` | Capabilities |

### Imports and cycles

- `SysMLEditorComponents` imports the surface packages (`SysMLEditorCli`, `SysMLEditorMcp`, `SysMLEditorVsCode`) to type the five CLI command modules (`SysMLEditorCli::InspectCommands` and so on) and by qualified name where a leaf performs a command or tool (`SysMLEditorMcp::sysml_get_element`). So surface packages (`interfaces/*`, `data/*`, `functions.sysml`) must not import `SysMLEditorComponents` or `SysMLEditorSystemContext`. They import `SysMLEditorMetadata`, `SysMLEditorData`, `SysMLEditorFunctions`, `DoDAF` and `ScalarValues` only.
- Flows, states, structure files and requirements may import everything. Use `private import Pkg::*;`.
- Refer to another file's element by qualified name or import. A name that does not resolve is a warning, and `--strict` fails on it.

### SysML text pitfalls

- Reserved words cannot be names: `import`, `export` (avoid), `view`, `render`, `allocate`, `default`, `event`, `connection`, `requirement`, `in`, `out`, `then`, `first`. Use `defaultValue`, `importArchive`, `sidebarView`.
- A `*/` inside a `/* ... */` comment ends the comment. Do not write globs such as `src/**/x.ts` or `crates/*/src` in comments or `doc`. Write `src/webview/diagram` or "every crate" instead.
- Quote names with a space, dot, slash or dash: `'sysml check'`, `'sysml.tree.rename'`, `'sysml/plan'`, `'textDocument/hover'`.
- Do not rename elements by editing the text: it reads as one removed and one added element and breaks the element ID. Use `target/release/sysml rename --qualified-name P::Old New`.

## 2. The decomposition (levels 0 to 2)

Level 0 is `SysMLEditorComponents::SysMLEditor`. Its part usages are the eleven subsystems (level 1). Their parts are the level 2 components. Reference a component by its part def, for example `SysMLEditorComponents::ModelHost`, or by its usage path, for example `SysMLEditor::extensionHost::modelHost`.

| Level 1 usage : part def | Level 2 components (part def : usage) |
|---|---|
| `core : SysmlCore` (crates/sysml-core) | `Parser`, `ModelIndex`, `ElementIds`, `WorkspaceEngine`, `EditorAssist`, `EditPlanner`, `DiagramSerializer`, `ToolHandlers`, `ManifestLoader`, `ProjectArchive`, `ModelChecker` |
| `languageServer : LanguageServer` (crates/sysml-ls) | `LspRouter`, `WorkspaceHub`, `PlanService`, `ServerTransport` |
| `cli : Cli` (crates/sysml-cli) | `CliFrontEnd`, `CliEnvelope`, `CliBackend`, and the command modules `InspectCommands`, `EditCommands`, `ProjectCommands`, `PhysicalCommands`, `ServerCommands`, each owning its `*_cmd.rs` files (usages `inspectCommands`, `editCommands`, `projectCommands`, `physicalCommands`, `serverCommands`; part defs in `SysMLEditorCli`) |
| `physicalModeler : PhysicalModeler` (crates/sysml-physical) | `PhysicalExtractor`, `AllocationManager`, `DriftChecker`, `PhysicalRunner` |
| `extensionHost : VsCodeExtension` (src/) | `ExtensionHost` (usage `host`), `ModelHost`, `DiagramHost`, `UiDriver`, `ModelTree`, `PropertiesView`, `SearchView`, `WebviewHighlighter`, `DodafGenerator` |
| `diagramWebview : DiagramEditor` (src/webview/diagram) | `DiagramLayoutEngine` (`layout`), `DiagramRenderer` (`renderer`), `DiagramInteraction` (`interaction`) |
| `requirementsWebview : RequirementsEditor` | `RequirementsHost` (src/requirements), `RequirementsView` (src/webview/requirements) |
| `markdownPreview : MarkdownPreview` | `MarkdownPlugin` (src/markdown), `MarkdownWebview` (src/webview/markdown) |
| `mcp : McpIntegration` | `McpServer` (`server`), `McpBridge` (`bridge`), `AgentChannels` (`channels`), `AgentSkills` (`skills`) |
| `toolchain : BuildToolchain` | `Bundler`, `ParserGate`, `CiWorkflow`, `ReleaseWorkflow`, `GalleryPublisher` |
| `typeScriptCore : TypeScriptCore` (src/parser, src/model, src/edit, src/agent-tools) | `TsParser`, `TsModelIndex`, `TsEditPlanner`, `TsToolHandlers` (level 2 leaves). The legacy opt-in core (`sysml.core` set to typescript, removed in v0.13.0 by #514); no Rust component uses it, and the extension host, webviews, MCP server and build scripts reach it through the six `...ToTypeScriptCore` interfaces (port `toTypeScriptCore` on the client side) |

The doc of each component names its source folders or modules ("Code: ..."). These lists decide the allocation to code: every Rust module and every top-level folder of `src/` is covered by exactly one leaf component.

Level 3 (subcomponents): define a part def in `structure/<subsystem>.sysml` (package `Structure...`), then add `part x : StructureCore::X;` inside the level 2 part def in `structure/system.sysml`. Do not rename or remove a level 1 or level 2 part def or usage: flows and requirements refer to them by name.

Commands and tools have no components of their own. A CLI command, an MCP tool or a VS Code command is an `action def` in a surface file, and the leaf component that owns its handler code performs it (section 4, Command or tool to performer). The interface packages `SysMLEditorCli`, `SysMLEditorMcp` and `SysMLEditorVsCode` group them by surface; they hold no structural parts, with one exception: the five CLI command modules (`InspectCommands`, `EditCommands`, `ProjectCommands`, `PhysicalCommands`, `ServerCommands`) are real level 2 components of `Cli` because each owns `crates/sysml-cli/src/*_cmd.rs` files; they perform only the commands whose code is in those files. The commands in `commands.rs` (the root command, parse, validate, format, diagram, diagram migrate) are performed by `CommandDispatcher`, those in `verbs.rs` (create, rename, delete, set, relate, tool) by `VerbComposer`. MCP tools are performed by `ReadToolHandlers`, `EditToolHandlers`, `DiagramToolHandlers`, `RequirementsToolHandlers`, `DodafToolHandlers`, `ToolDispatcher` (`write.rs`, `guide_tool.rs`), `PhysicalToolHandlers` and `TsToolHandlers` (the editor tools), according to the Rust or TypeScript file that handles them. VS Code commands are performed by the leaf that owns the file where the command is registered or handled (`DiagramCommandBinding`, `ModelInteraction`, `TreeProvider`, `Activation`, `NewEntryFlow`, `RequirementsCommandSet`, `DodafCommandFlow`, `DodafLibrary`, `ProjectSupport`).

## 3. Qualified-name patterns

All examples below were checked with `sysml check --strict`.

### CLI command

One top-level `action def` per command or subcommand, in `SysMLEditorCli`, named by the full command in quotes, tagged `@CliCommand`. Arguments and flags are `in` parameters, the result is the `out` parameter, the exit code is a second `out`. Put the flags and the exit codes in `doc`. A nested `action implementedBy : <function>` traces the command to the function that implements it (section 4). Do not add `#SystemFunction`: it would put every command in the DoDAF views.

```sysml
action def 'sysml check' {
    doc /* Check files after writing SysML text. Exit 0 no errors, 1 errors (or warnings with --strict), 2 usage, 3 I/O. --format json prints the envelope. */
    @CliCommand { usage = "sysml check [FILE...] [--strict] [--dodaf]"; }
    in files : String [0..*];
    in strict : Boolean;
    out report : ToolResult;
    out exitCode : Integer;
    action implementedBy : CheckModel;
}
```

Qualified name: `SysMLEditorCli::'sysml check'`. Subcommands: `'sysml physical extract'`, `'sysml diagram create'`. The leaf that owns the handler code performs it: in `InspectCommands`, `perform action check : 'sysml check';`. The global flags (`--format`, `--project`, `--no-project`, `--library-path`, `-q`) are described once, in `doc` of `'sysml'` (the root command action def); do not repeat them on each command.

The port def and interface def of the CLI surface go in the same file: `port def CliSurfacePort { in item args : ToolCall; out item output : ToolResult; }` and `interface def CliSurfaceLink { end caller : CliSurfacePort; end tool : ~CliSurfacePort; }`. Reuse `CliPort` and `CliLink` of `SysMLEditorData` where they fit; add a refined port def only to carry more detail.

### MCP tool

One top-level `action def` per tool, in `SysMLEditorMcp`, named exactly by the tool name, tagged `@AgentTool`. Inputs are the properties of `inputSchema`, outputs those of `outputSchema`.

```sysml
action def sysml_get_element {
    doc /* Read one element: kind, owner, relationships, file and lines. */
    @AgentTool { toolName = "sysml_get_element"; category = ToolCategory::read; }
    in qualifiedName : String;
    out element : ToolResult;
    action implementedBy : ServeReadTools;
}
```

Qualified name: `SysMLEditorMcp::sysml_get_element`. Performed by the leaf that owns the handler code: in `ReadToolHandlers`, `perform action getElement : SysMLEditorMcp::sysml_get_element;`. Category enum: `read`, `edit`, `diagram`, `requirements`, `dodaf`, `physical`, `editor` (editor covers `sysml_get_editor_context` and `sysml_ui_*`).

### VS Code command

One top-level `action def` per command in `package.json` `contributes.commands`, in `SysMLEditorVsCode`, named by the command id in quotes, tagged `@VsCodeCommand` (id and title). Mention the menus and keybindings that show it in `doc`.

```sysml
action def 'sysml.tree.rename' {
    doc /* Rename the selected element and its references. Shown in the view item context menu. */
    @VsCodeCommand { commandId = "sysml.tree.rename"; title = "Rename"; }
    in element : String;
    action implementedBy : PlanRename;
    action alsoUsesApplyEdit : ApplyEdit;
}
```

Qualified name: `SysMLEditorVsCode::'sysml.tree.rename'`. Performed by the leaf that owns the file that registers or handles it: in `ModelInteraction`, `perform action treeRename : SysMLEditorVsCode::'sysml.tree.rename';`.

### Setting

An `attribute` in `part def SysMLSettings` (package `SysMLEditorVsCode`), named by the key in quotes, tagged `@Setting` in its body. All values are strings in the tag.

```sysml
part def SysMLSettings {
    attribute 'sysml.core' : String = "rust" {
        @Setting { key = "sysml.core"; valueType = "enum"; defaultValue = "rust"; }
    }
}
```

Qualified name: `SysMLEditorVsCode::SysMLSettings::'sysml.core'`.

### Views, custom editors, menus, keybindings, walkthroughs, language model tools, MCP provider

One `item def` each, tagged `@Contribution` with a `ContributionKind` and the contributed id. Item defs do not count as functions.

```sysml
item def DiagramCustomEditor {
    @Contribution { kind = ContributionKind::customEditor; id = "sysml.diagram"; }
    attribute selector : String = "*.sysmld";
}
```

A language model tool contribution (`LmTool...`) carries only the contribution metadata (`displayName`, `toolReferenceName`, `whenClause`, `tags`) and a `dependency from LmToolX to SysMLEditorMcp::sysml_x;` on the MCP tool it exposes; its description lives on the MCP tool and is not repeated.

Qualified name: `SysMLEditorVsCode::DiagramCustomEditor`. Name views `ModelView`, `PropertiesView...`, menus by the menu id converted to a word (`TreeItemContextMenu` for `view/item/context`).

### LSP method

One `item def` per method in `SysMLEditorLsp`, named by the method string in quotes, tagged `@LspMethod` (method, direction, kind). Attributes are the payload (params and result as fields; use `attribute params`, `attribute result` for structured payloads described in `doc`). An LSP method is not an action def: it does not need an allocation.

```sysml
item def 'sysml/plan' {
    doc /* Compute the edit plan for an intent; the client applies it. */
    @LspMethod { method = "sysml/plan"; direction = LspDirection::clientToServer; kind = LspKind::request; }
    attribute intent : String;
    attribute plan : String;
}
```

Qualified name: `SysMLEditorLsp::'sysml/plan'`. Port def `LspServerPort` and interface def `LspServerLink` for the surface go in the same file (or reuse `LspPort`, `LspLink`). The LSP method is handled by `LspRouter` (or `PlanService` for `sysml/plan*`): say so in `doc`.

### Webview message

One `item def` per message type, in `SysMLEditorWebview`, named `<Webview><MessageType>` in PascalCase, tagged `@WebviewMessageType` with the literal `messageType` string of the protocol file, the webview (`diagram`, `requirements`, `properties`, `search`, `markdown`) and the direction.

```sysml
item def DiagramAddNode {
    @WebviewMessageType { messageType = "addNode"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
    attribute elementId : String;
}
```

Qualified name: `SysMLEditorWebview::DiagramAddNode`. Per webview, one port def and one interface def: `DiagramWebviewPort`, `DiagramWebviewLink`, `RequirementsWebviewPort`, `RequirementsWebviewLink`, and so on, with `in item`/`out item` of the message items. The protocol files are `src/requirements/protocol.ts` and the diagram webview message types in `src/diagram` and `src/webview/diagram/main.ts`.

### File format

One `item def` per format in `SysMLEditorFormats`, tagged `@FileFormat`, with the structure as attributes. Names: `SysmlSourceFile` (.sysml and .kerml), `SysmldDiagramFile`, `SysmlTomlFile`, `SysmlLockFile`, `IdsJsonFile`, `KparArchive`, `AllocationRecord`, `CliEnvelope`.

```sysml
item def SysmldDiagramFile {
    doc /* Diagram document, version 2 (schemas/sysmld-v2.schema.json). */
    @FileFormat { extension = ".sysmld"; }
    attribute version : Integer;
}
```

Qualified name: `SysMLEditorFormats::SysmldDiagramFile`.

### Function

A top-level `#SystemFunction action def` in `SysMLEditorFunctions`, named by a verb phrase in PascalCase, with `in`/`out` items from `SysMLEditorData`. Every function is performed by exactly one component through `perform action x : F;` in that component's part def. Functions come in two layers (see "How to read this model"): a coarse function is made of finer ones through nested action usages (`action rename : PlanRename;`); nested usages are not top-level functions, so they need no allocation. Never rename a function by editing the text; use `sysml rename`, which keeps the element ID the allocations point to.

Qualified name: `SysMLEditorFunctions::PlanEdit`.

### Component

A `#System part def` in `SysMLEditorComponents` (levels 1 and 2) or in a `Structure...` package (level 3), named by a noun phrase, with `doc` that names the code ("Code: crates/...") and `perform action` lines for its functions. Ports: `port lsp : LspPort;` (client side) or `port lsp : ~LspPort;` (provider side). Interfaces and `bind` go in the part def that owns both ends, as described in section 3a.

An interface exists for every runtime interaction: LSP, postMessage, MCP, CLI invocation, file access, in-process model access, VS Code API, GitHub. `McpStdioPort` is only the leg between an agent and the stdio bridge process (`src/mcp/bridge-main.ts`) or `sysml mcp`; the MCP server hosted in the extension host is reached over HTTP (`McpHttpPort`, `McpHttpLink`) on 127.0.0.1 with a bearer token.

Qualified names: `SysMLEditorComponents::ModelHost`; usage path `SysMLEditor::extensionHost::modelHost`.

### 3a. Interfaces: one per pair, detail underneath

Connections follow the hierarchy. An `interface ... connect`, or a `connect`, joins only two direct children of the part def that owns it, and each end is a short path `child.port`:

- in `SysMLEditor` (level 0) the ends are subsystem usages (`cli`, `core`, `extensionHost`, ...);
- in a subsystem part def (`Cli`, `SysmlCore`, `VsCodeExtension`, ...) they are level 2 components;
- in a level 2 part def (`EditPlanner`, `ModelHost`, ...) they are its level 3 leaves;
- in `SysMLEditorContext` they are the system, the actors and the external systems.

For each pair of interacting siblings there is exactly one interface usage, typed by an interface def named for the pair (`ExtensionHostToLanguageServer`, `ModelHostToDiagramHost`, `SysMLEditorToVsCode`), client first. The defs are in `structure/links.sysml` (package `SysMLEditorLinks`). A def specialises the link def of its transport: a runtime protocol pair specialises `LspLink`, `PostMessageLink`, `McpHttpLink`, `PhysicalLink`, `CliLink`, `EmbedLink` or `WorkerLink` (context pairs also `McpLink`, `FileLink`, `VsCodeApiLink`, `GitHubLink`, `UiLink`); an in-process pair specialises `ModelLink` (access to the model of the core) or `CallLink`. The `doc` of the def says what the pair is and lists the code behind it ("Code: N import and call edges from A to B (child -> child; ...)", plus the edges back and examples). The nested `item` usages of a protocol def name what crosses it: the LSP methods (`SysMLEditorLsp`), the webview messages (`SysMLEditorWebview`), the tool calls and commands.

```sysml
interface def ExtensionHostToLanguageServer :> LspLink {
    doc /* The extension host starts the Rust server over stdio. */
    item 'sysml/plan' : SysMLEditorLsp::'sysml/plan';
}
// in SysMLEditor
interface extensionHostToLanguageServer : ExtensionHostToLanguageServer
    connect extensionHost.lsp to languageServer.lsp;
```

The ends are boundary ports of the two children. Each child delegates its boundary port to the component or components inside it that implement it, with `bind <boundaryPort> = <grandchild>.<port>;` in its own part def, and so on down to the leaf that holds the code. Ports of a pair use the names `toB` (client side, facing sibling B) and `fromA` (provider side); a runtime protocol port keeps its protocol name (`lsp`, `diagramView`, `socket`, `panel`, `host`, `embed`, `files`, `vscodeApi`). The same name is used on every part down the path, except that a leaf keeps an existing port name.

```sysml
// in Cli: the interface to the core is delegated to the children that use the core
port toCore : ModelPort;
bind toCore = frontEnd.toCore;
bind toCore = backend.toCore;
```

Rules:

1. **Derive pairs from the code.** A pair of siblings gets an interface when the physical model has at least one `dependency` (import or call edge) between a module of one subtree and a module of the other, after each module is rolled up to its leaf (`allocations.sysml`) and the leaves to their ancestors. The client side is the side with more edges. Edges the other way are listed in the def's `doc`. The cross-crate Rust edges (`cli` to `core`, `languageServer` to `core`, `physicalModeler` to `core`, and so on) are in `physical/model.sysml` since v0.12.0 (the extractor follows `use sysml_core::...`); a call by path without a `use` is not seen. A `mod x;` line or a crate-root re-export makes no edge.
2. **Protocol pairs need no code edge** (nothing imports across a process boundary). They are the list below. Every other interface needs at least one code edge.
3. **A pair has one interface.** The only exception is `AiAgentToSysMLEditor` (MCP on stdio) and `AiAgentToSysMLEditorCli` (shell), two protocols between the same two parts.
4. **No leaf-to-leaf connection across levels.** To add an interaction between two leaves of different components, add the interface at the level of their closest common owner and bind the ports down to the two leaves.
5. **The client side holds the boundary port** `toB`; delegating binds list every part of the child that takes part. Reverse-direction calls are described in the `doc` of the def, not by a second interface.

#### Protocol interface defs

These defs are the runtime protocol pairs. Each carries `@Physical::Protocol;` in its body (metadata def `Protocol` in `architecture/physical/Physical.sysml`), so the architecture check (`architecture-check = true` in `sysml.toml`, D178 rule 4) needs no code edge behind them; `LspLink` carries it too, for the interface usages in the flows. Two pairs are not protocols although they use the `PhysicalLink` transport: `CliToPhysicalModeler` and `LanguageServerToPhysicalModeler` are in-process library calls and need a code edge. Tag a new protocol pair def the same way; never tag an in-process (`ModelLink`, `CallLink`) pair:

| Interface def | Owner | Link def | What |
|---|---|---|---|
| `ExtensionHostToLanguageServer` | `SysMLEditor` | `LspLink` | LSP over stdio between `ServerSupervisor` and `LspRouter` |
| `CliToLanguageServer` | `SysMLEditor` | `LspLink` | the CLI as a socket client of a live server (`sysml/tool`, `sysml/applyOps`) |
| `ExtensionHostToDiagramWebview` | `SysMLEditor` | `PostMessageLink` | diagram custom editor and the diagram webview (postMessage) |
| `CliToPhysicalModeler` | `SysMLEditor` | `PhysicalLink` | the physical commands call the physical runner |
| `LanguageServerToPhysicalModeler` | `SysMLEditor` | `PhysicalLink` | the workspace hub serves the physical tools of `sysml/tool` |
| `ToolchainToCli` | `SysMLEditor` | `CliLink` | CI and the parser gates spawn the sysml binary |
| `BridgeToServer` | `McpIntegration` | `McpHttpLink` | stdio bridge to the hosted MCP server over loopback HTTP |
| `RequirementsHostToRequirementsView` | `RequirementsEditor` | `PostMessageLink` | requirements panel and its webview |
| `PluginToWebview` | `MarkdownPreview` | `EmbedLink` | view model embedded in the rendered HTML |
| `WorkspaceModelToParseWorker` | `ModelHost` | `WorkerLink` | the parse worker thread |
| `PropertiesPanelHostToPropertiesWebview` | `PropertiesView` | `PostMessageLink` | properties view and its webview |
| `SearchBoxHostToSearchWebview` | `SearchView` | `PostMessageLink` | search box and its webview |
| `CiToBundler`, `ReleaseToBundler`, `CiToParserGate` | `BuildToolchain` | `CliLink` | workflows run build and gate scripts |
| `ModelerToVsCode` | `SysMLEditorContext` | `UiLink` | gestures in VS Code |
| `SysMLEditorToVsCode` | `SysMLEditorContext` | `VsCodeApiLink` | the VS Code extension API |
| `AiAgentToSysMLEditor` | `SysMLEditorContext` | `McpLink` | MCP on stdio: bridge process or `sysml mcp` |
| `AiAgentToSysMLEditorCli` | `SysMLEditorContext` | `CliLink` | the agent runs the CLI from a shell |
| `CiPipelineToSysMLEditor` | `SysMLEditorContext` | `CliLink` | CI runs the CLI |
| `SysMLEditorToWorkspaceFiles` | `SysMLEditorContext` | `FileLink` | project files on disk |
| `SysMLEditorToGitHub`, `CiPipelineToGitHub`, `MaintainerToGitHub` | `SysMLEditorContext` | `GitHubLink` | Actions, Releases, Pages, pull requests |

#### The architecture check

`sysml physical check` (with `architecture-check = true`) reports two warnings, and the model must keep both at zero:

- `physical-architecture-violation`: a code edge (import or call) between modules of two components that no interface covers. An interface covers an edge when it joins an ancestor-or-self of an owner of the first module with one of the second; a subsystem-pair interface covers all edges between the leaves beneath it, and an edge between a component and its own descendant is internal. Fix: add the pair interface at the level of the closest common owner (rule 4), or fix the code if the edge is a layering smell (keep the interface that matches the code and say so in its `doc`).
- `physical-interface-unrealized`: an interface with no code edge between the code of its two components, in either direction, and no `@Physical::Protocol`. Fix: remove the interface usage, its def in `links.sysml`, and the boundary ports and `bind` lines that delegated it, or tag it as a protocol if it is one.

Do not write the literal text of the allocation metadata (an at sign followed by `Allocation`) in a `doc` under `logical/`: a file that contains it is read as an allocation file and left out of the logical model, so the check no longer sees its components.

### Port def and interface def per surface

CLI: `CliSurfacePort`, `CliSurfaceLink`. MCP: `McpToolPort`, `McpToolLink`. VS Code: `VsCodeCommandPort`, `VsCodeCommandLink` (the VS Code API surface `VsCodeApiPort`/`VsCodeApiLink` exists in data). Webviews: one pair per webview. LSP: `LspServerPort`, `LspServerLink`. Each carries `doc` naming the transport.

### Use case and its flow

In `flows/<flow>.sysml`, package `Flow<Name>`, three elements:

1. `use case def <Name>` with `subject` and `actor`s typed by the context part defs (`Modeler`, `AiAgent`, `CiPipeline`, `Maintainer`) and an `objective`. Tag with `#Capability` when it realises a capability of `capabilities.sysml`.
2. `part def <Name>Flow` tagged `@UserFlow { title = "..."; }`: the action flow. Each participating component is a part usage typed by a real component part def; each step is a `perform action step... : <Command|Tool|Function>;` inside it; order with `first a.stepX then b.stepY;`.
3. The sequence view in the same part def, for every flow, and it must not skip steps. Every step of the action flow is the target of at least one `message m of <Item> from a.stepX to b.stepY;`, the messages are listed in step order and chained with `first m1 then m2;` (a step done inside one part is a message from the part's previous step to the step itself, drawn as a self message), and a message to or from an actor or an external part (`person`, `files`, `vscode`, `github`) is added where data crosses the boundary (a file read or written, a reply). The first message of a step may come from an actor or the caller instead of the previous step's part when that is who calls. Every payload is the most specific item def: a file is its format def of `data/formats.sysml` (`SysmlTomlFile`, `SysmlLockFile`, `KparArchive`, `SysmldDiagramFile`, `IdsJsonFile`, `ServerDiscoveryRecord`, `McpDiscoveryRecord`, `PhysicalModelFile`, `AllocationRecord`, `CliEnvelope`, `SysmlSourceFile`), a protocol message is its LSP, webview or MCP item def, and anything else is an item def of `data/items.sysml` (add one rather than use a generic `SysmlText`, `ProjectManifest`, `GitHubRequest` or `VsCodeApiCall`). Use `interface x : LspLink connect ...` for the interface a step crosses.

```sysml
use case def EditText {
    subject editor : SysMLEditor;
    actor modeler : Modeler;
    objective { doc /* Text saved with live diagnostics. */ }
}
part def EditTextFlow {
    @UserFlow { title = "Edit text"; }
    part host : ExtensionHost { perform action stepForward : RouteIntentToServer; }
    part ls : LspRouter { perform action stepRoute : RouteLspRequest; }
    first host.stepForward then ls.stepRoute;
    message ask of ToolCall from host.stepForward to ls.stepRoute;
    message answer of ToolResult from ls.stepRoute to host.stepForward;
    first ask then answer;
}
```

Qualified names: `FlowEditTextLive::EditText`, `FlowEditTextLive::EditTextFlow`. Step names must differ from the names of the component's own performs (a usage cannot change an inherited feature: `route` clashes with `LspRouter::route`; use `stepRoute`).

### State machine

A `state def` in `SysMLEditorStates` with `entry; then <state>;`, `state` usages and `transition first A accept Signal then B;`. Signals are `item def`s in the same package. Machines: `LanguageServerLifecycle`, `DiagramDocumentLifecycle` (clean, dirty, saved, stale), `McpBridgeConnection`.

```sysml
state def LanguageServerLifecycle {
    entry; then stopped;
    state stopped; state starting; state running;
    transition first stopped accept StartSignal then starting;
    transition first starting accept ReadySignal then running;
    transition first running accept CrashSignal then stopped;
}
```

Qualified name: `SysMLEditorStates::LanguageServerLifecycle`. Say in `doc` which component owns the machine.

## 4. Tracing

- **Flow step to function.** Every step is `perform action stepX : T;` inside a component usage, where `T` is a function (`SysMLEditorFunctions::...`) or a command or tool action def. A step that names a command or tool still traces to a function through the command's `implementedBy`.
- **Component performs function.** In the component's part def: `perform action plan : PlanEdit;`. Exactly one component performs each function. A `perform action` inside a flow part usage is a step, not the owner.
- **Command or tool to function.** Each command, tool and VS Code command has exactly one nested `action implementedBy : <Function>;`. If a command needs more than one function, add `action alsoUses<Function> : <Function>;`. If no function fits, add a function with a performer instead of tracing to a coarser one.
- **Finest function.** `implementedBy` and flow steps name the finest function that fits. A coarse catch-all (`PlanEdit`, `ServeTools`, `RouteIntentToServer`, `AnalyzeImpact`, `CreateFromTemplate`, `RunCommand`) is used only when the command or step really spans its finer functions.
- **Command or tool to performer.** The leaf component whose code handles the command (the one that owns the module its allocation points to) holds `perform action <shortName> : SysMLEditorMcp::<tool>;` (or `SysMLEditorCli::'sysml ...'`, `SysMLEditorVsCode::'sysml....'`) in its part def, next to its function performs. Each command, tool and VS Code command is performed by exactly one leaf, and that leaf is the only one that owns the module the command is allocated to. There are no command or tool group parts: do not add a part def that only performs commands. When a command moves to another module, move its `perform` with it. The check is `python3 arch-owners.py --traces` (a leaf that owns a module and a different leaf that performs a command allocated to it is reported); it must print nothing.
- **Requirement to component.** `satisfy <Requirement> by SysMLEditor::<usage path>;` in `requirements.sysml` (ARCH) or in the capability file under `requirements/`. Current paths: `SysMLEditor::core`, `SysMLEditor::physicalModeler`, `SysMLEditor::diagramWebview`, `SysMLEditor::extensionHost::host`, `SysMLEditor::core::editPlanner`, `SysMLEditor::core::parser`, `SysMLEditor::cli`, `SysMLEditor::core::modelIndex`.

### Requirements from OpenSpec

`requirements/<capability>.sysml` holds one file per capability, in a nested package of `SysMLEditorRequirements` (the package of the capability in PascalCase). Every requirement of `openspec/specs/*/spec.md`, plus the delta specs of the changes not yet archived (`openspec/changes/*/specs/`, with ADDED, MODIFIED, REMOVED and RENAMED applied in the order rewrite-language-server, add-logical-physical-model, add-project-manifest, add-text-first-authoring, add-agent-acceptance, add-diagram-open-budget, refine-quick-handles, refine-requirements-document-view), appears exactly once at three levels:

- **Capability requirement** (`CapabilityRequirement`), short name `<CAP>`, doc = the Purpose of the spec (for a capability with no Purpose, text written from the proposal of its change, said in the doc), attributes `area` and `spec`.
- **Spec requirement** (`SpecRequirement`), nested in it, short name `<CAP>-NN` in source order, camelCase name from the title, doc = the requirement statement with SHALL kept, attribute `status` (`SpecStatus::implemented` or `SpecStatus::proposed`), and `@OpenSpecSource { spec; title; change; delta }` (metadata def in `metadata.sysml`): the spec file, the exact requirement title and, for a delta requirement, the change and ADDED or MODIFIED. A proposed requirement carries a comment that names the change and the evidence; an implemented one from a delta spec carries a comment with its evidence.
- **Acceptance criterion** (`AcceptanceCriterion`), nested in the spec requirement, short name `<CAP>-NN.k`, name from the scenario title, doc = the WHEN, THEN and AND lines, the status of its requirement.

A comment cannot hold `*/`; the text stores it as `*\/` (the convention of the requirements editor, shown as `*/` in the document view). A status `proposed` means open tasks or no code: it needs no satisfy link. Satisfy links go on the spec requirement (the criteria are covered through it) and go in the capability file after the requirements (`satisfy` of the requirement by the leaf component or subsystem). The old per-capability summary requirements (`SYNC-1` and so on) were removed; `requirements.sysml` keeps `ARCH-01` to `ARCH-16`.

| Code | Capability | Package | Requirements | Scenarios | Source |
|---|---|---|---|---|---|
| `SYNC` | model-synchronization | `ModelSynchronization` | 16 | 26 | openspec/specs/model-synchronization/spec.md |
| `EDIT` | model-editing | `ModelEditing` | 11 | 20 | openspec/specs/model-editing/spec.md |
| `TREE` | model-tree-view | `ModelTreeView` | 28 | 52 | openspec/specs/model-tree-view/spec.md |
| `DGF` | diagram-files | `DiagramFiles` | 14 | 25 | openspec/specs/diagram-files/spec.md |
| `DGE` | diagram-editor | `DiagramEditor` | 91 | 153 | openspec/specs/diagram-editor/spec.md |
| `REQ` | requirements-editor | `RequirementsEditor` | 34 | 49 | openspec/specs/requirements-editor/spec.md |
| `AGT` | agent-integration | `AgentIntegration` | 48 | 96 | openspec/specs/agent-integration/spec.md |
| `DODD` | dodaf-document | `DodafDocument` | 4 | 4 | openspec/specs/dodaf-document/spec.md |
| `DODL` | dodaf-library | `DodafLibrary` | 3 | 3 | openspec/specs/dodaf-library/spec.md |
| `DODT` | dodaf-tables | `DodafTables` | 3 | 3 | openspec/specs/dodaf-tables/spec.md |
| `MDP` | markdown-preview | `MarkdownPreview` | 2 | 3 | openspec/specs/markdown-preview/spec.md |
| `CLI` | cli | `Cli` | 12 | 25 | delta spec of rewrite-language-server |
| `LS` | language-server | `LanguageServer` | 9 | 22 | delta spec of rewrite-language-server |
| `TFA` | text-first-authoring | `TextFirstAuthoring` | 4 | 4 | delta spec of add-text-first-authoring |
| `PHYS` | physical-model | `PhysicalModel` | 5 | 9 | delta spec of add-logical-physical-model |
| `PROJ` | project-manifest | `ProjectManifest` | 13 | 25 | delta spec of add-project-manifest |
| `ACC` | agent-acceptance | `AgentAcceptance` | 6 | 6 | delta spec of add-agent-acceptance |

### The drift check rule

`sysml physical check` treats every top-level `action` or `action def` in `architecture/logical` as a logical function that must be allocated to code. Actions nested in another action do not count; `use case def`, `state def`, `item def`, `part def`, `port def` and `requirement` do not count either. Commands, tools and VS Code commands are top-level action defs on purpose: each is allocated to its handler. Flow steps are `perform action` usages inside part usages, so they never count. Do not write a top-level `action` for anything that is not a function, command or tool. A top-level function, command or tool without an allocation in `architecture/allocations.sysml` is reported by `sysml physical check` as `physical-unallocated-function`.

## 5. DoDAF tags

The model uses the DoDAF library (`private import DoDAF::*;`, dependency `dodaf`).

| Tag | On | When |
|---|---|---|
| `#System` | `part def` of a subsystem or component | always, on levels 1 to 3 |
| `#SystemFunction` | top-level `action def` in `functions.sysml` | always; not on commands, tools or VS Code commands |
| `#Capability` | capability `part def` or the `use case def` of a user flow | in `capabilities.sysml`, and on a use case that realises one |
| none | actors, external systems, items, ports, interface defs, metadata, states | context part defs stay untagged |

Do not invent other tags; run `sysml query --name 'Capability'` to look at the library if you need another.

## 6. User flows

One file and one package each, in `flows/`:

`open-workspace-browse-tree` (`FlowOpenWorkspaceBrowseTree`), `edit-text-live` (`FlowEditTextLive`), `create-edit-diagram` (`FlowCreateEditDiagram`), `edit-model-from-diagram` (`FlowEditModelFromDiagram`), `requirements-authoring` (`FlowRequirementsAuthoring`), `behavior-diagrams` (`FlowBehaviorDiagrams`), `dodaf` (`FlowDodaf`), `markdown-preview` (`FlowMarkdownPreview`), `project-manifest` (`FlowProjectManifest`), `headless-check-ci` (`FlowHeadlessCheckCi`), `agent-session-mcp` (`FlowAgentSessionMcp`), `agent-ui-tutor` (`FlowAgentUiTutor`), `logical-physical` (`FlowLogicalPhysical`), `activation-core-selection` (`FlowActivationCoreSelection`), `release` (`FlowRelease`).

## 7. Rules for editing the model

- Run checks as `flock /tmp/claude-1000/arch-ids.lock target/release/sysml check --strict --project architecture`. Every check writes `architecture/.sysml/ids.json`, so run one at a time and never edit `ids.json` by hand. A change is done when the check reports 0 errors and 0 warnings.
- Do not edit `architecture/physical/` (generated) by hand. `architecture/allocations.sysml` points at logical elements by ID: never delete and recreate a top-level function or a component part def; rename with `sysml rename`, never by text. Adding elements is fine.
- Use the real names from the code and the inventories (`sysml --help` recursively, `schemas/mcp-tools.schema.json`, `package.json`); never invent a command, tool or id.
- Put a one-line `doc` on every element you add. Say what it does and which part performs it; do not restate the name. A function's `doc` names the code it covers.
- A trace or flow step must match the code it names: open the file before you choose the function. Keep notes about the work (who wrote it, what is missing, which function is "nearest") out of the model text.

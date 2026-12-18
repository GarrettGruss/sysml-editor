# Conventions of the logical architecture model

Read this before you edit anything under `architecture/logical/`. The model is written by five builders in parallel, each owning separate files. If everyone follows these rules, the files fit together without coordination. The standard the model must meet is `test/acceptance/cases/architecture/case.md`.

## 1. Layout, packages and owners

Every file holds exactly one top-level package. A package cannot be split over two files. A file header comment names the owner.

| File | Package | Owner | Content |
|---|---|---|---|
| `metadata.sysml` | `SysMLEditorMetadata` | architect (read only) | Tags: `CliCommand`, `AgentTool`, `VsCodeCommand`, `Setting`, `Contribution`, `LspMethod`, `WebviewMessageType`, `FileFormat`, `UserFlow`, and the enums `ToolCategory`, `LspDirection`, `LspKind`, `WebviewDirection`, `ContributionKind` |
| `context.sysml` | `SysMLEditorSystemContext` | architect (B4 may add connections) | Actors (`Modeler`, `AiAgent`, `CiPipeline`, `Maintainer`), external systems (`VsCode`, `WorkspaceFiles`, `GitHub` with `actions`, `releases`, `pages`), part def `SysMLEditorContext` |
| `data/items.sysml` | `SysMLEditorData` | B4 | Shared items, shared port defs and interface defs (`LspPort`, `WebviewPort`, `McpStdioPort`, `CliPort`, `FilePort`, `PhysicalPort`, `ModelPort`, `UiPort`, `VsCodeApiPort`, `GitHubPort` and their `...Link` interface defs) |
| `data/formats.sysml` | `SysMLEditorFormats` | B4 | File formats and the CLI envelope |
| `structure/system.sysml` | `SysMLEditorComponents` | architect created it; B4 owns it from now on | Levels 0 to 2 of the decomposition, ports, connections |
| `structure/<subsystem>.sysml` | `StructureCore`, `StructureLanguageServer`, `StructureCli`, `StructurePhysical`, `StructureExtensionHost`, `StructureDiagramWebview`, `StructureRequirementsWebview`, `StructureMarkdownPreview`, `StructureMcp`, `StructureToolchain` | B4 | Level 3 subcomponents of that subsystem and their ports |
| `functions.sysml` | `SysMLEditorFunctions` | B4 | Logical functions (top-level `action def`), the two pipelines |
| `interfaces/cli.sysml` | `SysMLEditorCli` | B1 | CLI commands, the CLI port and interface defs, the five command groups |
| `requirements.sysml` | `SysMLEditorRequirements` | B1 | Architecture constraints of `CLAUDE.md` and one requirement per capability area of `openspec/specs/` |
| `interfaces/mcp.sysml` | `SysMLEditorMcp` | B2 | MCP agent tools, the MCP port and interface defs, the seven tool groups |
| `interfaces/vscode.sysml` | `SysMLEditorVsCode` | B3 | Commands, settings, views, custom editors, menus, keybindings, walkthroughs, language model tools; the five command groups |
| `interfaces/webview.sysml` | `SysMLEditorWebview` | B3 | postMessage protocols, one port def and interface def per webview |
| `interfaces/lsp.sysml` | `SysMLEditorLsp` | B4 | Standard LSP methods and `sysml/*` methods |
| `flows/<flow>.sysml` | `Flow<Name>` | B5 | One use case plus action flow per user flow; 15 files (section 6) |
| `states.sysml` | `SysMLEditorStates` | B5 | State machines |
| `capabilities.sysml` | `SysMLEditorCapabilities` | B5 | Capabilities (existing; B5 may add) |

Never touch a file you do not own. If you need a new element in a file you do not own, say so in your final report (one line: file, name, why); the lead resolves it. The one exception is the performs listed in section 4.

### Imports and cycles

- `SysMLEditorComponents` imports the surface packages (`SysMLEditorCli`, `SysMLEditorMcp`, `SysMLEditorVsCode`) to type the command and tool groups. So surface packages (`interfaces/*`, `data/*`, `functions.sysml`) must not import `SysMLEditorComponents` or `SysMLEditorSystemContext`. They import `SysMLEditorMetadata`, `SysMLEditorData`, `SysMLEditorFunctions`, `DoDAF` and `ScalarValues` only.
- Flows, states, structure files and requirements may import everything. Use `private import Pkg::*;`.
- Refer to another file's element by qualified name or import. A name that does not resolve is a warning, and `--strict` fails on it.

### SysML text pitfalls found while building the skeleton

- Reserved words cannot be names: `import`, `export` (avoid), `view`, `render`, `allocate`, `default`, `event`, `in`, `out`, `then`, `first`. Use `defaultValue`, `importArchive`, `sidebarView`.
- A `*/` inside a `/* ... */` comment ends the comment. Do not write globs such as `src/**/x.ts` or `crates/*/src` in comments or `doc`. Write `src/webview/diagram` or "every crate" instead.
- Quote names with a space, dot, slash or dash: `'sysml check'`, `'sysml.tree.rename'`, `'sysml/plan'`, `'textDocument/hover'`.
- Do not rename elements by editing the text: it reads as one removed and one added element and breaks the element ID. Use `target/release/sysml rename --qualified-name P::Old New`.

## 2. The decomposition (levels 0 to 2)

Level 0 is `SysMLEditorComponents::SysMLEditor`. Its part usages are the ten subsystems (level 1). Their parts are the level 2 components. Reference a component by its part def, for example `SysMLEditorComponents::ModelHost`, or by its usage path, for example `SysMLEditor::extensionHost::modelHost`.

| Level 1 usage : part def | Level 2 components (part def : usage) |
|---|---|
| `core : SysmlCore` (crates/sysml-core) | `Parser`, `ModelIndex`, `ElementIds`, `WorkspaceEngine`, `EditorAssist`, `EditPlanner`, `DiagramSerializer`, `ToolHandlers`, `ManifestLoader`, `ProjectArchive`, `ModelChecker` |
| `languageServer : LanguageServer` (crates/sysml-ls) | `LspRouter`, `WorkspaceHub`, `PlanService`, `ServerTransport` |
| `cli : Cli` (crates/sysml-cli) | `CliFrontEnd`, `CliEnvelope`, `CliBackend`, and the command groups `InspectCommands`, `EditCommands`, `ProjectCommands`, `PhysicalCommands`, `ServerCommands` (usages `inspectCommands`, `editCommands`, `projectCommands`, `physicalCommands`, `serverCommands`; part defs in `SysMLEditorCli`) |
| `physicalModeler : PhysicalModeler` (crates/sysml-physical) | `PhysicalExtractor`, `AllocationManager`, `DriftChecker`, `PhysicalRunner` |
| `extensionHost : VsCodeExtension` (src/) | `ExtensionHost` (usage `host`), `ModelHost`, `DiagramHost`, `UiDriver`, `ModelTree`, `PropertiesView`, `SearchView`, `WebviewHighlighter`, `DodafGenerator` |
| `diagramWebview : DiagramEditor` (src/webview/diagram) | `DiagramLayoutEngine` (`layout`), `DiagramRenderer` (`renderer`), `DiagramInteraction` (`interaction`) |
| `requirementsWebview : RequirementsEditor` | `RequirementsHost` (src/requirements), `RequirementsView` (src/webview/requirements) |
| `markdownPreview : MarkdownPreview` | `MarkdownPlugin` (src/markdown), `MarkdownWebview` (src/webview/markdown) |
| `mcp : McpIntegration` | `McpServer` (`server`), `McpBridge` (`bridge`), `AgentChannels` (`channels`), `AgentSkills` (`skills`) |
| `toolchain : BuildToolchain` | `Bundler`, `TestSuites`, `ParserGate`, `CiWorkflow`, `ReleaseWorkflow`, `GalleryPublisher` |

The doc of each component names its source folders or modules ("Code: ..."). These lists decide the later allocation: every Rust module and every top-level folder of `src/` is covered by exactly one leaf component.

Level 3 (subcomponents) is B4's job: define a part def in `structure/<subsystem>.sysml` (package `Structure...`), then add `part x : StructureCore::X;` inside the level 2 part def in `structure/system.sysml`. Do not rename or remove a level 1 or level 2 part def or usage: flows and requirements refer to them by name.

Command and tool groups are level 3 components (level 2 under `Cli`): the part defs in `interfaces/*.sysml` that perform the commands and tools. They are already nested in `structure/system.sysml`.

Tool groups and where they sit: `McpReadTools`, `McpEditTools`, `McpDiagramTools`, `McpRequirementsTools` in `ToolHandlers`; `McpDodafTools` in `DodafGenerator`; `McpPhysicalTools` in `PhysicalRunner`; `McpUiTools` in `UiDriver`. Command groups: `VsCodeTreeCommands` in `ModelTree`, `VsCodeDiagramCommands` in `DiagramHost`, `VsCodeRequirementsCommands` in `RequirementsHost`, `VsCodeDodafCommands` in `DodafGenerator`, `VsCodeProjectCommands` in `ExtensionHost`.

## 3. Qualified-name patterns

All examples below were checked with `sysml check --strict`.

### CLI command (B1)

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

Qualified name: `SysMLEditorCli::'sysml check'`. Subcommands: `'sysml physical extract'`, `'sysml diagram create'`. The group part def performs it: in `InspectCommands`, `perform action check : 'sysml check';`. The global flags (`--format`, `--project`, `--no-project`, `--library-path`, `-q`) are described once, in `doc` of `'sysml'` (the root command action def); do not repeat them on each command.

The port def and interface def of the CLI surface go in the same file: `port def CliSurfacePort { in item args : ToolCall; out item output : ToolResult; }` and `interface def CliSurfaceLink { end caller : CliSurfacePort; end tool : ~CliSurfacePort; }`. Reuse `CliPort` and `CliLink` of `SysMLEditorData` where they fit; add a refined port def only to carry more detail.

### MCP tool (B2)

One top-level `action def` per tool, in `SysMLEditorMcp`, named exactly by the tool name, tagged `@AgentTool`. Inputs are the properties of `inputSchema`, outputs those of `outputSchema`.

```sysml
action def sysml_get_element {
    doc /* Read one element: kind, owner, relationships, file and lines. */
    @AgentTool { toolName = "sysml_get_element"; category = ToolCategory::read; }
    in qualifiedName : String;
    out element : ToolResult;
    action implementedBy : QueryModel;
}
```

Qualified name: `SysMLEditorMcp::sysml_get_element`. Performed by one tool group: in `McpReadTools`, `perform action getElement : sysml_get_element;`. Category enum: `read`, `edit`, `diagram`, `requirements`, `dodaf`, `physical`, `editor` (editor covers `sysml_get_editor_context` and `sysml_ui_*`).

### VS Code command (B3)

One top-level `action def` per command in `package.json` `contributes.commands`, in `SysMLEditorVsCode`, named by the command id in quotes, tagged `@VsCodeCommand` (id and title). Mention the menus and keybindings that show it in `doc`.

```sysml
action def 'sysml.tree.rename' {
    doc /* Rename the selected element and its references. Shown in the view item context menu. */
    @VsCodeCommand { commandId = "sysml.tree.rename"; title = "Rename"; }
    in element : String;
    action implementedBy : PlanEdit;
}
```

Qualified name: `SysMLEditorVsCode::'sysml.tree.rename'`. Performed by a group: in `VsCodeTreeCommands`, `perform action rename : 'sysml.tree.rename';`.

### Setting (B3)

An `attribute` in `part def SysMLSettings` (package `SysMLEditorVsCode`), named by the key in quotes, tagged `@Setting` in its body. All values are strings in the tag.

```sysml
part def SysMLSettings {
    attribute 'sysml.core' : String = "rust" {
        @Setting { key = "sysml.core"; valueType = "enum"; defaultValue = "rust"; }
    }
}
```

Qualified name: `SysMLEditorVsCode::SysMLSettings::'sysml.core'`.

### Views, custom editors, menus, keybindings, walkthroughs, language model tools, MCP provider (B3)

One `item def` each, tagged `@Contribution` with a `ContributionKind` and the contributed id. Item defs do not count as functions.

```sysml
item def DiagramCustomEditor {
    @Contribution { kind = ContributionKind::customEditor; id = "sysml.diagram"; }
    attribute selector : String = "*.sysmld";
}
```

Qualified name: `SysMLEditorVsCode::DiagramCustomEditor`. Name views `ModelView`, `PropertiesView...`, menus by the menu id converted to a word (`TreeItemContextMenu` for `view/item/context`).

### LSP method (B4)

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

### Webview message (B3)

One `item def` per message type, in `SysMLEditorWebview`, named `<Webview><MessageType>` in PascalCase, tagged `@WebviewMessageType` with the literal `messageType` string of the protocol file, the webview (`diagram`, `requirements`, `properties`, `search`, `markdown`) and the direction.

```sysml
item def DiagramAddNode {
    @WebviewMessageType { messageType = "addNode"; webview = "diagram"; direction = WebviewDirection::viewToHost; }
    attribute elementId : String;
}
```

Qualified name: `SysMLEditorWebview::DiagramAddNode`. Per webview, one port def and one interface def: `DiagramWebviewPort`, `DiagramWebviewLink`, `RequirementsWebviewPort`, `RequirementsWebviewLink`, and so on, with `in item`/`out item` of the message items. The protocol files are `src/requirements/protocol.ts` and the diagram webview message types in `src/diagram` and `src/webview/diagram/main.ts`.

### File format (B4)

One `item def` per format in `SysMLEditorFormats`, tagged `@FileFormat`, with the structure as attributes. Names: `SysmlSourceFile` (.sysml and .kerml), `SysmldDiagramFile`, `SysmlTomlFile`, `SysmlLockFile`, `IdsJsonFile`, `KparArchive`, `AllocationRecord`, `CliEnvelope`.

```sysml
item def SysmldDiagramFile {
    doc /* Diagram document, version 2 (schemas/sysmld-v2.schema.json). */
    @FileFormat { extension = ".sysmld"; }
    attribute version : Integer;
}
```

Qualified name: `SysMLEditorFormats::SysmldDiagramFile`.

### Function (B4)

A top-level `#SystemFunction action def` in `SysMLEditorFunctions`, named by a verb phrase in PascalCase, with `in`/`out` items from `SysMLEditorData`. Every function is performed by exactly one component through `perform action x : F;` in that component's part def. About 75 functions exist; they cover every component. B4 adds and refines; nobody renames or deletes.

Qualified name: `SysMLEditorFunctions::PlanEdit`.

### Component (B4)

A `#System part def` in `SysMLEditorComponents` (levels 1 and 2) or in a `Structure...` package (level 3), named by a noun phrase, with `doc` that names the code ("Code: crates/...") and `perform action` lines for its functions. Ports: `port lsp : LspPort;` (client side) or `port lsp : ~LspPort;` (provider side). Connections go in the owning subsystem part def or `SysMLEditor`:

```sysml
interface lspLink : LspLink
    connect extensionHost.host.lsp to languageServer.lsp;
```

A connection exists for every runtime interaction: LSP, postMessage, MCP stdio, CLI invocation, file access, in-process model access, VS Code API, GitHub.

Qualified names: `SysMLEditorComponents::ModelHost`; usage path `SysMLEditor::extensionHost::modelHost`.

### Port def and interface def per surface

CLI: `CliSurfacePort`, `CliSurfaceLink` (B1). MCP: `McpToolPort`, `McpToolLink` (B2). VS Code: `VsCodeCommandPort`, `VsCodeCommandLink` (B3; the VS Code API surface `VsCodeApiPort`/`VsCodeApiLink` exists in data). Webviews: one pair per webview (B3). LSP: `LspServerPort`, `LspServerLink` (B4). Each carries `doc` naming the transport.

### Use case and its flow (B5)

In `flows/<flow>.sysml`, package `Flow<Name>`, three elements:

1. `use case def <Name>` with `subject` and `actor`s typed by the context part defs (`Modeler`, `AiAgent`, `CiPipeline`, `Maintainer`) and an `objective`. Tag with `#Capability` when it realises a capability of `capabilities.sysml`.
2. `part def <Name>Flow` tagged `@UserFlow { title = "..."; }`: the action flow. Each participating component is a part usage typed by a real component part def; each step is a `perform action step... : <Command|Tool|Function>;` inside it; order with `first a.stepX then b.stepY;`.
3. For key flows, the sequence view in the same part def: `message m1 of ToolCall from host.stepForward to ls.stepRoute;`, and `interface x : LspLink connect ...` for the interface a step crosses.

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
}
```

Qualified names: `FlowEditTextLive::EditText`, `FlowEditTextLive::EditTextFlow`. Step names must differ from the names of the component's own performs (a usage cannot change an inherited feature: `route` clashes with `LspRouter::route`; use `stepRoute`).

### State machine (B5)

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
- **Command or tool to function.** Each command, tool and VS Code command has exactly one nested `action implementedBy : <Function>;`. If a command needs more than one function, add `action alsoUses<Function> : <Function>;`. If no function fits, use the nearest one and list the gap in your report; only B4 adds functions.
- **Command or tool to performer.** The group part def (`InspectCommands`, `McpEditTools`, `VsCodeTreeCommands`, ...) holds `perform action <shortName> : <command or tool>;`. Each command is performed by exactly one group. B1, B2 and B3 edit the groups in their own surface file; this is the only place where a performer is written outside `structure/`.
- **Requirement to component.** `satisfy <Requirement> by SysMLEditor::<usage path>;` in `requirements.sysml` (B1). Current paths: `SysMLEditor::core`, `SysMLEditor::physicalModeler`, `SysMLEditor::diagramWebview`, `SysMLEditor::extensionHost::host`, `SysMLEditor::core::editPlanner`, `SysMLEditor::core::parser`, `SysMLEditor::cli`, `SysMLEditor::core::modelIndex`.

### The drift check rule

`sysml physical check` treats every top-level `action` or `action def` in `architecture/logical` as a logical function that must be allocated to code. Actions nested in another action do not count; `use case def`, `state def`, `item def`, `part def`, `port def` and `requirement` do not count either. Commands, tools and VS Code commands are top-level action defs on purpose: the later allocation pass allocates each to its handler. Flow steps are `perform action` usages inside part usages, so they never count. Do not write a top-level `action` for anything that is not a function, command or tool. Until the allocation pass, `sysml physical check` reports `physical-unallocated-function` errors; that is expected.

## 5. DoDAF tags

The model uses the DoDAF library (`private import DoDAF::*;`, dependency `dodaf`).

| Tag | On | When |
|---|---|---|
| `#System` | `part def` of a subsystem or component | always, on levels 1 to 3 |
| `#SystemFunction` | top-level `action def` in `functions.sysml` | always; not on commands, tools or VS Code commands |
| `#Capability` | capability `part def` or the `use case def` of a user flow | in `capabilities.sysml`, and on a use case that realises one |
| none | actors, external systems, items, ports, interface defs, metadata, states | context part defs stay untagged |

Do not invent other tags; run `sysml query --name 'Capability'` to look at the library if you need another.

## 6. User flows (B5)

One file and one package each, in `flows/`:

`open-workspace-browse-tree` (`FlowOpenWorkspaceBrowseTree`), `edit-text-live` (`FlowEditTextLive`), `create-edit-diagram` (`FlowCreateEditDiagram`), `edit-model-from-diagram` (`FlowEditModelFromDiagram`), `requirements-authoring` (`FlowRequirementsAuthoring`), `behavior-diagrams` (`FlowBehaviorDiagrams`), `dodaf` (`FlowDodaf`), `markdown-preview` (`FlowMarkdownPreview`), `project-manifest` (`FlowProjectManifest`), `headless-check-ci` (`FlowHeadlessCheckCi`), `agent-session-mcp` (`FlowAgentSessionMcp`), `agent-ui-tutor` (`FlowAgentUiTutor`), `logical-physical` (`FlowLogicalPhysical`), `activation-core-selection` (`FlowActivationCoreSelection`), `release` (`FlowRelease`).

## 7. Rules for builders

- Edit only your own files (section 1).
- Run checks only as `flock /tmp/claude-1000/arch-ids.lock target/release/sysml check --strict --project architecture`. Every check writes `architecture/.sysml/ids.json`; never run it without the flock. Never edit `ids.json` by hand.
- Other builders write at the same time. A syntax error in another builder's file can fail your check: fix only your own diagnostics, wait a minute and run again.
- Do not touch `architecture/physical/` or `architecture/allocations.sysml`. Do not run `sysml physical extract` or `allocate`. `sysml physical check` is read only and may be run (with the flock) to look at unallocated functions.
- Do not run cargo, npm, tests or VS Code.
- Keep every element the allocations point to: the 45 action defs and part defs in `functions.sysml` and `structure/system.sysml` that existed before this change. Rename with `sysml rename`, never by text.
- Every builder ends with a clean `sysml check --strict` of their own files (0 errors, 0 warnings from them) and a report: the file list, counts against the inventory (for example "CLI commands 31/31"), gaps, and any request for another owner.
- Use the real names from the code and the inventories (`sysml --help` recursively, `schemas/mcp-tools.schema.json`, `package.json`); never invent a command, tool or id.
- Put a one-line `doc` on every element you add. Say what it does and which part performs it; do not restate the name.

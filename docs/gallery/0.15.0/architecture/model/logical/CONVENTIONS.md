# Conventions of the architecture model

The rules of this model: where each kind of element goes, how it is named and how the parts are joined. They are checked by `sysml check` and `sysml physical check` and by the scripts in `architecture/tools/` (called `tools/` below). All paths are inside `architecture/`; run the scripts from the repository root with `--project architecture`.
Facts that decide the rules (from `sysml physical check`, `architecture-check = true`, `untraced = "error"`):
- Every `action def` and every `action` usage that is not nested in an action counts as a logical function and must be allocated (error). So: write `action def` only for functions (`Fn*` packages), composite functions and flows; use `perform action` (never `action x : F;`) inside parts.
- Every code edge between two components needs an interface between their ancestors, and every interface needs a code edge or the `@Protocol` tag. `tools/needs.py` lists the pairs.
- Allocations are made by `tools/alloc.py` from the model. Never write allocations, `physical/` or `.sysml/` by hand.

## 1 Files and packages
| File | Package |
|---|---|
| `logical/library.sysml` | `Arch` (stereotypes) |
| `logical/context.sysml` | `ContextInterfaces`, `Context` |
| `logical/structure/system.sysml` | `SystemStructure` (`SysMLEditor`, its subsystems, level-1 connections) |
| `logical/interfaces/level1.sysml` | `InterfacesL1` (interfaces between subsystems and their items) |
| `logical/structure/<area>.sysml` | `<Sub>Structure`: the subsystem, its components, its leaves |
| `logical/functions/<area>.sysml` | `Fn<Sub>`: functions by capability |
| `logical/interfaces/inner-<area>.sysml` | `Inner<Sub>`: interfaces below the subsystem |
| `logical/surfaces/{cli,mcp,vscode,lsp,webview,formats}.sysml` | `Surface<Name>` |
| `logical/flows/<topic>.sysml` | `Flow<Topic>` and `FnComposite<Topic>` |
| `logical/states/<topic>.sysml` | `State<Topic>` |
| `logical/requirements/<cap>.sysml` | `Req<Cap>` |
| `planning/library.sysml` | `Planning` (the type `Artifact`; see 14) |
`<area>` is one of rust-core, rust-core-edit, language-server, cli, physical, mcp-server, extension-host, extension-host-diagram, diagram-webview, requirements-webview, markdown-preview, web-viewer, build-release. Add `private import` lines for the packages a file uses.

## 2 Names
- Definitions UpperCamel; usages, ports, perform lines lowerCamel. Keep the real name where there is one (see 9).
- Part definitions: subsystem and component by what they are (`RustCore`, `EditPlanner`); leaf by its job (`RenameMove`). Names are unique in the whole model.
- Function: UpperCamel verb phrase (`PlanRename`); its perform line is the same in lowerCamel.
- Interface definition: UpperCamel noun phrase for what passes (`PanelStateCalls`, no `Interface` suffix); port definition `<Interface>Port`; the port usage and the interface usage carry the interface name in lowerCamel. Items UpperCamel nouns (`LayoutEdit`).
- Use case: UpperCamel verb phrase (`DiagnoseWhileTyping`); its flow `<Name>Flow`; a composite function `<What>Detail`. States lowerCamel; the machine `<Thing>Lifecycle`.
- Reserved words cannot be names (`flow`, `interface`, `state`, `entry`, `render`, ...): `check` says so; choose another word or quote the name. Real names with dots or spaces are quoted (`'sysml.diagram.autoLayout'`).
- Every definition has `doc /* ... */` in plain words: what it is for, in one or two sentences, no `*/` inside. Lines, names and texts in English. Estimates `(TBR)`, open values `(TBD)`.

## 3 Stereotypes
DoDAF (`private import DoDAF::*;`): `#OperationalPerformer` actors; `#System` the system, subsystems and external systems; `#SystemFunction` functions; `#OperationalActivity` the use case of a user flow. Own (`Arch`): `#Subsystem`, `#Component`, `#Leaf` (level of a part definition); `@Owns { glob = "..."; }` code of a leaf; `@Code { glob = "..."; }` narrows the code of a function; `@Protocol;` inside an interface definition; `#UserFlow` the action definition of a flow; `@Via { interfaceName = "..."; }` in a flow line; `@Inventory { surface = "cli"; }` a list of entries; `@SpecRef { spec; title; }` and `@Status { value; change; reason; }` on requirements.
Every `@Owns` pattern is a glob of `sysml physical`: `*`, `**`, `{a,b}`; a pattern without `/` matches at any depth, so a non-code file at the root is written `./package.json`.

## 4 Decomposition and code ownership
System, subsystem (`part` of `SysMLEditor`), component (part of a subsystem), leaf (owns code). A part definition has at most about 12 direct parts. Component definitions list leaves as `part x : Leaf;`. A component exists only when it groups at least two leaves; a lone leaf stands directly in its subsystem or component and the interfaces join it there. Only leaves have `@Owns`; every file of the shipped code, build files and resources is owned by exactly one leaf (tests and `infrastructure` of `sysml.toml` are out). Check: `tools/coverage.py` (0 files unowned or owned twice). Move code by changing globs, not by editing allocations. Example (leaf):
```sysml
#Leaf part def Parser {
    doc /* Reads the full SysML v2 and KerML grammar and builds the syntax tree. */
    @Owns { glob = "crates/sysml-core/src/parser/**"; }
    perform action parseSource : Reading::ParseSource;
}
```

## 5 Functions
A function is an `#SystemFunction action def` in `Fn<Sub>::<Capability>`. It is performed by exactly one component: the leaf names it in a `perform action` line. A function is allocated, by `tools/alloc.py`, to all code of its performer; add `@Code { glob = "crates/sysml-core/src/parser/**"; }` inside the function when its code is narrower (it must stay inside the performer's code). Detail a function by `in`/`out` item parameters; do not add `action` steps to it. `tools/flowcheck.py` checks the performers.

**Down to the entry point.** The file is not enough where a file is long (over about 400 lines): "Which code" must name the place in it. Each door of a function is one `@Code` line with a file (`glob`) and one of two optional attributes:
- `symbol = "name";` the public function of the physical model (`sysml physical`, `depth = "public"`) where the described thing starts. `tools/alloc.py` then allocates the function to `path::symbol` (not to the whole glob) and reports a PROBLEM when the physical model has no such entry point in the glob. Example: `@Code { glob = "crates/sysml-ls/src/lib.rs"; symbol = "run_stdio"; }`.
- `place = "words";` for a private function (also `pub(crate)`: the physical model lists only the public ones), a method of a class or a handler that the physical model does not list: words that occur in the file and that a reader can search (a method name such as `resolveCustomEditor`, a message type such as `moveNode`, a command id). The allocation stays the file; `tools/alloc.py` reports a PROBLEM when the words do not occur in the files of the glob.
Rules: the entry point is where the thing starts, not a helper with a similar name; give two or three doors (several `@Code` lines) where a function has several; the same symbol for several functions only when they are really different uses of it. A function in a file of over 400 lines has a symbol or a place; `alloc.py --require-place` lists those without. A function with no `@Code` line inherits all code of its performer; a composite function takes the doors of its steps.

## 6 Interfaces, ports, connections
- One interface for each pair of interacting components at each level; detail goes down. Level 1 (between subsystems) is in `InterfacesL1` and connected in `SystemStructure::SysMLEditor`. Below, the interface is written next to the parts that own the pair: `tools/needs.py --under <Sub>Structure::<Part> --missing` lists the pairs the code needs (lowest common ancestor and the two children), `tools/needs.py` also lists ports no `bind` passes on. Definitions may be shared by pairs that carry the same items.
- The interface is connected in the part definition that owns both ends. Ends are ports; the caller's end is the port type, the provider's the conjugate `~`. A port is declared on every part that takes part.
- A port goes down to the leaves that take part: every leaf that imports code of the other side of the interface, or sends it a message, carries the port. `tools/needs.py` checks pairs only at the lowest common ancestor and cannot see a leaf without its port, so this is a rule for the writer and the reviewer.
- Pass a port on to the part that carries it: `bind port = child.port;` in the owner (subsystem port to component, component port to leaf). Do this for every level-1 port of your subsystem.
- An interface that carries `@Protocol` is realised at run time. It may also have code edges between its two sides; its doc then names the code that both sides share, so that the stereotype never hides a dependency. An interface without code edges must carry it (the language server protocol, messages to a page, a spawned program, files, HTTP, build steps and compiled-in files). An interface without `@Protocol` is realised by code dependencies alone.
```sysml
item def LayoutEdit { doc /* A change of position, size, route or style of nodes. */ }
port def PanelStateCallsPort {
    doc /* The editor panel's end of PanelStateCalls: it starts each exchange with a layout edit and receives the snapshot of the diagram. */
    out item layoutEdit : LayoutEdit;
    in item diagramSnapshot : DiagramSnapshot;
}
interface def PanelStateCalls {
    doc /* The editor panel changes the state of an open diagram and reads it back. */
    end caller : PanelStateCallsPort;
    end provider : ~PanelStateCallsPort;
    flow of LayoutEdit from caller.layoutEdit to provider.layoutEdit;
    flow of DiagramSnapshot from provider.diagramSnapshot to caller.diagramSnapshot;
}
// in #Component part def DiagramEditor:  interface panelStateCalls : PanelStateCalls connect diagramEditorPanel.panelStateCalls to diagramState.panelStateCalls;
// in leaf DiagramEditorPanel: port panelStateCalls : PanelStateCallsPort;   in DiagramState: port panelStateCalls : ~PanelStateCallsPort;
```

## 7 User flows and state machines
A flow has two or three parts: a `#OperationalActivity use case def` with `subject editor : SysMLEditor;`, its `actor`s and `perform action steps : <Name>Flow;`; the `#UserFlow action def <Name>Flow`; at most about 12 steps and 6 performers. The flow owns one `part` usage for each performer (the swimlane), typed by a subsystem, component or leaf; every step is a `perform action` typed by a function inside that part. One level of the decomposition in a flow: lanes are all subsystems, or all components or leaves of one part. A step's function must be performed by the lane or by a part below it. A longer flow gets a second level: the step is typed by a composite function (`action def <What>Detail` in `FnComposite<Topic>`, with its own lanes and steps, performed by the lane that owns the step). Between steps in different lanes write `flow <name> of <Item> from a.s to b.t { @Via { interfaceName = "..."; } }` where the name is an interface usage that joins the two lanes and the item is one of its items; in one lane write `first a.s then a.t;`. Start with `first start then ...;` and end with `then done;`. Flows are allocated by `tools/alloc.py` from their performers.
```sysml
#OperationalActivity use case def DiagnoseWhileTyping {
    doc /* The modeler types SysML text and sees problems at once. */
    subject editor : SysMLEditor;
    actor modeler : Modeler;
    perform action steps : DiagnoseWhileTypingFlow;
}
#UserFlow action def DiagnoseWhileTypingFlow {
    doc /* The server takes the new text, asks the core for the problems and publishes them. */
    part server : ServerLoop { perform action take : Serving::ApplyEditorTextChanges; perform action publish : Serving::PublishDiagnostics; }
    part validator : Validator { perform action validate : Problems::ValidateDocument; }
    first start then server.take;
    flow askCore of CoreRequest from server.take to validator.validate { @Via { interfaceName = "serverCoreCalls"; } }
    flow answerCore of CoreResult from validator.validate to server.publish { @Via { interfaceName = "serverCoreCalls"; } }
    first server.publish then done;
}
```
The person in a flow: the actor has an own lane, a `part` usage typed by its definition in `Context` (for example `part modeler : Context::Modeler { perform action pressF2 { doc /* ... */ } }`). Its steps are `perform action` lines without a type, because an act of a person is no function and needs no code; they are the drags, typed names, answers and choices that start or decide a step. The line between the person and the editor is a flow of `ContextInterfaces::UserAction` (to the editor) or `ScreenUpdate` (back) with `@Via { interfaceName = "modelerWorkbench"; }`; other actors use the interface usages of `Context::EditorContext`. A question to the user is a step of the editor that asks, a step of the person that answers and a decision after it with one branch for every answer, cancel included (guards are `attribute name : Boolean;` of the flow). A flow ends with what the user sees last. Two forms of the line between steps: `succession flow name of Item from a.s to b.t { @Via ... }` says that the item passes and that the target step follows the source, and is the form of a line between two steps; a plain `flow` only says that the item passes and is used where the order comes from elsewhere, above all when the line runs from the step before a decision to a step behind it (the decision orders the steps; `succession flow` there would make both answers happen). `flowcheck.py` reports a `succession flow` that runs past a decision and checks that the interface of each line really joins the two lanes. `flowcheck.py` accepts a step without type in a lane whose type is in package `Context`.
State machines: `state def <Thing>Lifecycle { doc ...; entry action starting : Fn::Cap::Function; state a; state b { do action work : ...; } transition t first a accept event then b; }`. Entry, do and exit actions name functions; they are not allocated again.

## 8 Check commands
`sysml check --strict --project architecture` (0 errors, 0 warnings); `sysml fmt FILE --project architecture`; `tools/coverage.py`; `tools/flowcheck.py`; `tools/needs.py` and `tools/needs.py --ports`; `tools/alloc.py --require-place` (lists a `place` or `symbol` that no longer occurs and each function in a long file without one). `tools/alloc.py --apply` regenerates the allocations, and `sysml physical check --project architecture` (0 errors, 0 warnings at the end). None of them tests whether a `doc` is still true: read the code diff (see the README).

## 9 Inventories (surfaces)
An inventory entry is an `item` usage (never a part or an action) named by its real name, quoted when needed, inside a container `item def <Surface><Category>` (at most 20 entries; split by category) tagged `@Inventory { surface = "cli"; }`. The entry's type is a record definition of the same file with the attributes listed below; values are set with `:>> name = value;` (a usage cannot declare an inherited attribute). The entry traces to the function that implements it by an unnamed `dependency from 'entry' to Fn<Sub>::<Cap>::<Function>;` in the container; one function may serve many entries. Write them from the data (script), not by hand.
| Surface | Entry name | Record | Attributes |
|---|---|---|---|
| CLI | command path, e.g. `'physical allocate'` | `CliCommand` | summary, arguments, flags, output, exitCodes |
| MCP | tool name | `McpTool` | category, inputs, outputs, readOnly |
| VS Code | command id; setting key; view id; editor view type; menu group | `VsCodeCommand` (title), `VsCodeSetting` (type, default), `VsCodeView`, `VsCodeEditor`, `VsCodeMenuGroup` | |
| LSP | method name | `LspEntry` | direction (clientToServer, serverToClient), kind (request, notification), payload |
| Webviews | message type, per page | `WebviewMessage` | direction, payload |
| Formats | file name or pattern | `FileFormat` | syntax, written by, read by |
```sysml
item def CliCommands {
    doc /* Every command of the sysml command line. */
    @Inventory { surface = "cli"; }
    item 'check' : CliCommand { doc /* Print the problems of the project after writing text. */ :>> summary = "Check files after writing SysML text"; }
    dependency from 'check' to Checking::RunCheckCommand;
}
```

## 10 Requirements
Source: `openspec/specs/*/spec.md` and the delta specs of changes not archived. Requirement numbers come from the table `tools/requirements/ids.tsv`: a number is fixed once given, a new title gets the next free number, and a title that is gone stops `h_gen.py` until it is corrected by hand in the map file or marked as retired. Every line of `tools/requirements/map/*.txt` carries the title of its requirement after `@@`, and `h_verify.py` stops when a number and its title disagree. One file for each capability, package `Req<CapPascal>`. The tree is `requirement <'CAP'>` (text: the Purpose) → `requirement <'CAP-NN'>` for each `### Requirement:` (text: the statement, SHALL kept) → `requirement <'CAP-NN.k'>` for each `#### Scenario:` (text: WHEN/THEN), nested. Names are PascalCase titles, unique inside the owner. Prefix for CAP: ACC accessibility, AAC agent-acceptance, AGI agent-integration, CLI cli, DED diagram-editor, DFI diagram-files, DSW diagram-swimlanes, DDC dodaf-document, DLB dodaf-library, DTB dodaf-tables, FMT formatter, LSP language-server, MDP markdown-preview, MED model-editing, MSY model-synchronization, MTV model-tree-view, PHM physical-model, PMF project-manifest, PSV project-servers, RQE requirements-editor, TFA text-first-authoring, WVW web-viewer, DLY diagram-layout, PLN planning (built for `cli`; written in the model, section 14).
Each capability and requirement has `@SpecRef { spec = "openspec/specs/<cap>/spec.md"; title = "<requirement title>"; }` and `@Status { value = "..."; change = "..."; reason = "..."; }` (value: implemented, implemented with deviation, proposed or out of scope; change for proposed and for requirements of a change that is not archived; reason for out of scope and for implemented with deviation, which says in what the code differs from the sentence; a requirement in force whose text an open change alters is implemented with deviation until the new part is built; tests and process are out of scope, but a rule of the process that is in force and that a part of the model carries, as the skill in `AgentGuides` or the script in `PlanningScript` do for `PLN-03` to `PLN-05`, is implemented and satisfied by that part; a requirement that only demands a test is implemented with deviation when its code part exists). Satisfaction: `satisfy <Cap>::<Req> by <Pkg>::<Leaf>;` at the end of the file, by the leaves whose code implements it, or by the subsystem for a cross-cutting requirement (a `//` comment gives the reason). Scenarios are covered through their parent. A proposed requirement has no `satisfy` of its own. The matrix still shows it as satisfied through the generated links of its capability, so read `@Status` there; the links go when the capability moves (D272). Use a qualified name for the requirement.
```sysml
requirement <'LSP'> LanguageServerCapability {
    doc /* The language server keeps the model of the open projects and answers the editor. */
    @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Purpose"; }
    requirement <'LSP-01'> ServerStartsOnStdio {
        doc /* The system SHALL start the language server on standard input and output. */
        @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Server start"; }
        @Status { value = "implemented"; }
        requirement <'LSP-01.1'> StartOnStdio { doc /* WHEN `sysml server --stdio` runs THEN it answers initialize. */ }
    }
}
satisfy LanguageServerCapability::ServerStartsOnStdio by LanguageServerStructure::ServerLoop;
```

Code that no requirement names is listed in `logical/requirements/code-without-requirement.sysml` (package `CodeWithoutRequirement`): one comment about the leaf, beginning "requirement missing" (a feature a user sees) or "internal" (a part with no feature of its own).

## 11 Size limits for later diagrams
At most 20 elements in a view, one level of the decomposition in it: a part definition has about 12 direct parts; a flow about 12 steps and 6 performers; an inventory container 20 entries; requirement trees are split by requirement group. Interfaces are shown through the parts that they join, not by package.

## 12 Views of the top level
The system has 11 subsystems and 35 connections between them, and the context has 9 elements and 26 interfaces: too many for one readable picture. The top level is shown in views by meaning; each view has at most 12 elements and about 10 lines, every connection is in at least one view, and a subsystem opens (drill-down) to its own structure diagram. Interfaces are drawn through the parts they join and carry their usage name as the label. Names below are the interface usages in `Context::EditorContext` and `SystemStructure::SysMLEditor`.

Context (first diagram of the model; the title says which view):
| View | Elements | Lines (interface usages) |
|---|---|---|
| C1 People and VS Code | SysMLEditor, Modeler, ReleaseInstaller, Maintainer, VsCode (5) | modelerWorkbench, workbenchUse, modelerCommandLine, galleryBrowsing, releaseInstallation, galleryAdding, vsCodeExtensionApi, markdownPreviewApi, extensionInstallation (9) |
| C2 Agents and pipelines | SysMLEditor, AiAgent, CiPipeline, VsCode (4) | agentToolBridge, agentToolHttp, agentToolRegistration, agentCommandLine, ciCommandLine, ciReleaseInstallation (6) |
| C3 Who touches the user's files | the subsystems ExtensionHost, LanguageServer, Cli, RustCore, SysmlPhysical, McpServer, MarkdownPreview and WorkspaceFiles (8) | fileAccessExtensionHost, fileAccessLanguageServer, fileAccessCli, fileAccessRustCore, fileAccessSysmlPhysical, fileAccessMcpServer, fileReadingMarkdownPreview (7) |
| C4 GitHub | SysMLEditor, GitHub, Maintainer (3) | workflowHosting, releaseDownload, pagesHosting, releaseTrigger (4) |
C3 is drawn with the seven subsystems as boxes, one line from each to WorkspaceFiles, and the sentence of each port (its doc) next to its line; it is not drawn as seven parallel lines between SysMLEditor and WorkspaceFiles, which would not tell the lines apart. The same sentences are the answer to "who can write my files".

System (second diagram of the model, then one per view; the first shows the 11 subsystems as nodes without lines and is the entry to the views):
| View | Elements | Lines (interface usages) |
|---|---|---|
| S1 Text, server and command line | ExtensionHost, LanguageServer, Cli, RustCore, SysmlPhysical (5) | languageServerProtocol, commandLineInvocation, cliCoreCalls, cliServerCalls, cliPhysicalCalls, serverCoreCalls, serverPhysicalCalls, physicalCoreCalls (8) |
| S2 Pages that draw | ExtensionHost, DiagramWebview, RequirementsWebview, MarkdownPreview, WebViewer, Cli (6) | diagramPageMessages, requirementsPageMessages, previewDiagramResolution, previewDrawing, webpageHelpers, viewerModelReading, viewerPreviewResolution, viewerDrawing, viewerCommandLineInvocation (9) |
| S3 Agents | McpServer, ExtensionHost, Cli, LanguageServer, RustCore, SysmlPhysical, DiagramWebview, RequirementsWebview (8) | bridgeCommandHosting, bridgeCoreCalls, bridgePhysicalCalls, localSocketProtocol, agentToolHosting, uiGestureContract, requirementsGestureContract, agentGuideEmbeddingCore, agentGuideEmbeddingCli (9) |
| S4 Build, release and gallery | BuildRelease, ExtensionHost, DiagramWebview, RequirementsWebview, MarkdownPreview, WebViewer, Cli, McpServer (8) | extensionBundle, diagramPageBundle, requirementsPageBundle, previewPageBundle, viewerPageBundle, binaryBuild, buildCommandLineInvocation, toolContractReading, galleryPublishing (9) |
The diagrams of the lower levels and of the flows, states, surfaces and requirements are not tabled here. `tools/gen_diagram_list.py` writes the diagram list `diagrams.toml` and the frame titles from the model and from `tools/views.toml`, which holds only the choices a person makes (the top-level views, the splits of large structures, the themes and groups); `tools/check_views.py` builds the list in a copy, checks the diagrams and reports every view over the bar before anybody draws; and, after `sysml diagrams build`, `tools/apply_diagram_titles.py` sets each frame's title and question. The view W "What runs where" shows the 11 subsystems (11 nodes in 5 groups) without lines, grouped in boxes by the program they run in: the binary `sysml` (RustCore, LanguageServer, Cli, SysmlPhysical), the extension host process of a VS Code window (ExtensionHost and McpServer, with a note that the Rust bridge of McpServer is part of the binary `sysml`), the sandboxed pages (DiagramWebview, RequirementsWebview, MarkdownPreview's script), a browser (WebViewer's page) and GitHub with the developer's computer (BuildRelease). C1 to C4 hold the 26 context interfaces and S1 to S4 the 35 connections of SysMLEditor; a subsystem that appears in several views is the same node and opens the same structure diagram. A view is not cut into numbered parts: an added interface goes into the view whose meaning it has, and a view that gets over 12 elements or 12 lines is split by meaning.
Words (each is explained once, where the thing is defined): the gallery in `ContextInterfaces::GalleryBrowsing`, the bridge in `ContextInterfaces::AgentToolBridge`, the deploy pull request in `Context::Maintainer`, the envelope in `InterfacesL1::Envelope`, resolved in `InterfacesL1::ResolvedDiagram`; core, extension host, page and physical model in the part docs of `SysMLEditor`.

## 13 How the pieces join: adding something
Each recipe names the part that owns the code (find the leaf that owns a file with `tools/coverage.py --verbose` or its `@Owns` globs), the contract file, the tests that must know the change and the script that stops until the model knows it. Afterwards run `sysml check --strict`, `tools/alloc.py --apply`, `sysml physical check`, `tools/flowcheck.py` and `tools/needs.py`, which name what is still missing. The principle behind every recipe that changes the model: the code asks the server for a plan, the editor applies it and the text is saved at once; never write model text yourself.
- **An agent tool.**
  1. The contract, `schemas/mcp-tools.schema.json` (owned by the McpServer leaf `AgentTools`), is the one source. An entry under `tools` has the keys `description`, `readOnly`, `inputSchema` and `outputSchema`. `readOnly: false` marks a tool that changes the model and decides how it is routed; there is no category key. Then run `npm run generate:manifest`, which writes the `languageModelTools` of `package.json` (function `GenerateToolManifest`, leaf `Bundling`); `src/mcp/tool-contract.test.ts` fails while `package.json` is stale or a TypeScript definition differs from the contract.
  2. Decide which side runs it; `src/client/tool-routing.ts` (function `RouteToolCall`) decides by the name and `readOnly`: names starting `sysml_ui_`, `sysml_get_editor_context`, `sysml_dodaf_generate`, every tool with `diagram` in its name that is not read-only, and `sysml_read_diagram` with an image stay in the extension; every other tool goes to the Rust server. Do not name a new tool so that it lands on the wrong side.
  3. A model tool in Rust: write the handler in `crates/sysml-core/src/tools/` (read, write, edit, behaviour, requirements, package or diagram handlers), and add its name in two places in `tools/mod.rs`: the list `CORE_TOOLS` and the `match` of `tools::call`. With only the contract entry the tool is listed to agents and every call is refused ("is not available in the core server yet"); without the name in `CORE_TOOLS` the command line (`sysml tool`, `sysml apply`) refuses it.
  4. A diagram write tool needs both handlers: the Rust one as in step 3, and a TypeScript one in `src/diagram/agent/diagram-tools.ts` that is added to `diagramToolDefinitions`, because through VS Code (hosted server, bridge, language model tools) the TypeScript one runs and through the command line the Rust one.
  5. A UI tool (name `sysml_ui_*`) exists only in TypeScript: the handler in `src/agent-tools/ui-tools.ts`, added to `uiToolDefinitions`; it is never in `CORE_TOOLS`. DoDAF generation, `sysml_dodaf_generate`, is both: it is in `CORE_TOOLS` and in `src/dodaf/dodaf-tools.ts` (`dodafToolDefinitions`), and through VS Code the TypeScript handler runs for every call.
  6. A physical tool is served by `crates/sysml-physical/src/tools.rs`: add a constant, name it in `is_physical_tool` and in `call`; the language server, the command line and the bridge route every `sysml_physical_*` name there, and it is not in `CORE_TOOLS`.
  7. Tests that fail otherwise: `crates/sysml-cli/tests/parity.rs` (every core tool needs a case, and the tool sets of the core and the contract must match, except `sysml_ui_*`, `sysml_get_editor_context` and the physical tools), `src/client/tool-routing-coverage.test.ts` (every contract tool has a route and a handler on that side) and `src/agent-tools/validate-outputs.setup.ts` (a TypeScript handler's output is checked against `outputSchema`).
  8. Model: write the function in the leaf of the handler first, with the tool name in its doc (the generator finds the function by the name in its doc). Then add the tool name to one category of `CATS` in `tools/gen_surface_mcp.py`, which stops with a message until you do, and run `bash architecture/tools/gen_surfaces.sh`.
- **A VS Code command.** Declare it under `contributes.commands` of `package.json` (leaf `Activation` owns the file) with its title; add menu entries under `contributes.menus` (and a `commandPalette` entry with `when` to hide it where it makes no sense) and keybindings if needed. Register it with `registerCommand` from `src/command-events.ts`, never with `vscode.commands.registerCommand` directly: that file records the run, and `sysml_ui_wait_for_user` and the agent's UI driver depend on it. Register in the file of the feature (`src/diagram/commands.ts`, `src/model-service/commands.ts`, `src/requirements/commands.ts`, `src/dodaf/commands.ts`, `src/extension.ts`). A command that changes the model asks the model service for a plan and applies it. Tests: `src/agent-tools/package-commands.test.ts` (every command in a menu or keybinding is defined, and every command named in the agent guides exists) and `src/walkthroughs.test.ts`. Model: the function in the leaf of the registering file; `tools/gen_surface_vscode.py` reads `package.json` and stops with an assertion for any command or setting that it has not put in a family table with its function; add the id there and run `bash architecture/tools/gen_surfaces.sh`.
- **A CLI command.** Add a variant to the `Command` enum in `crates/sysml-cli/src/args.rs` (arguments, flags, help text; the name match in the same file), and its examples to `HelpExamples` in `architecture/logical/requirements/cli/cli.schema.json`, which `help.rs` prints, a handler in the command file of its group in `crates/sysml-cli/src/`, and a match arm in the dispatcher `commands.rs`. Give its result a definition in `architecture/logical/requirements/cli/cli.schema.json`. A command that changes files writes them atomically and, with a live server, goes through the bridge file (`mcp.rs`) like `verbs.rs` does. Tests: `crates/sysml-cli/tests/cli.rs`. Model: the function in the leaf of the handler; `tools/gen_surface_cli.py` reads `sysml -h` recursively, stops when a result type is missing in the schema, and takes the result, exit codes, trace and category from tables at its top: add the command to `RESULT`, `EXITS`, `TRACE` (its functions; without it the script ends in a KeyError), `FILE` (the file of its handler), `CATS` (the container that lists it) and, where the command does something else in some conditions (live server or files, one project or several), `RUNS`, and run `bash architecture/tools/gen_surfaces.sh`.
- **A diagram message.** Define the message type in `src/diagram/protocol.ts` (the host's contract file with the page) and handle it where it arrives: a message from the page in the host's diagram editor (`src/diagram/diagram-editor.ts`, the handler of the page's intents), a message to the page in the `switch` of `src/webview/diagram/main.ts`. The interface `DiagramPageMessages` already joins the two subsystems, so no new interface is needed. The page never reads the model: a message that changes the model carries an intent, and the host asks the server for a plan. A requirements page message is the same with `src/requirements/protocol.ts`, `src/requirements/editor.ts` and `src/webview/requirements/main.ts`. Model: the function that handles the message in the receiving leaf; `tools/gen_surface_webview.py` lists the messages from the protocol files and reports a message that has no `case` in the receiving code; map it to its function in the table `over` of that script and run `bash architecture/tools/gen_surfaces.sh`.
- **A new duty in an existing part.** When the code gets a behaviour with its own entry point (a function that the user or another part starts), write an `action def` in the `Fn<Sub>` package of the leaf, with a plain `doc` and `@Code` doors at the entry point, add the `perform action` line to the leaf, and, if a user sees the result, use it as a step in the flow that shows it (the flow stays within 12 steps and 6 lanes). A change inside an existing duty is only a corrected `doc` and, where the entry point moved, a corrected `@Code`. Run the checks of section 8; `alloc.py` names a door that does not exist.
- **A new code dependency between two parts.** `tools/needs.py` lists the pairs with a code edge and no interface; write the interface as in section 6, at the level of the lowest common ancestor, and put its port on the leaves that import the other side.

## 14 Planned work
Planned work is edited in the model itself; git holds the old texts and the differences (decisions D260 to D275, `docs/adr/1042-sysml-planning.md`). Examples that pass `sysml check --strict` need `private import Planning::*; private import ModelingMetadata::*; private import VerificationCases::*; private import Physical::*;`. `Physical` is known only in a project with a `[physical]` table in `sysml.toml`, as here.

A capability lives in the model when its file in `logical/requirements/` has requirements and no `@SpecRef`; `h_gen.py` and `h_verify.py` leave it out and print its name. Everything in between stops them with a message: a `@SpecRef` left in such a file, an OpenSpec spec or open change for it (also when a merge brings one back), a generated file without its spec, a known capability whose file is empty or gone. `tools/requirements/to_model.py CAPABILITY` moves one, all or nothing (today only `cli` is moved). The comment `// evidence when moved: FILE SYMBOL (note)` above a `satisfy` is what the map file said at that time; no check reads it, and it goes as soon as a scenario of the requirement names its test. Until a capability is moved into the model, its requirements are generated (section 10): planned ones carry `@Status { value = "proposed"; }` and are changed in `openspec/`. The rules below hold for a capability that is written by hand, first `cli`.

**The script.** `python3 architecture/tools/plan.py list [--format md]` prints the open requirements and scenarios by issue and the ADRs that are `proposed`; `python3 architecture/tools/plan.py check [--since BASE]` reports every error of the spec `planning` (an open requirement without an issue, an ADR without status or with a number used twice, a Rationale that names an unknown decision, `done` without a `satisfy`, a scenario without a method or a test that is not there, a word or attribute that the libraries do not define, an `Artifact` without its file or a file without its `Artifact`, an invalid JSON contract; an `@Issue` with a number on a `done` requirement, a link to a requirement that is gone; with `--since`: new or changed text without `open` or `done`, a status `open` or `done` that was only deleted, an approved design that changed) as one line each (`file:line: element: what. what to do`) and exits 1. It runs the `sysml` of `architecture/planning/SYSML_VERSION` on a temporary copy and writes nothing; CI runs it with the base of the pull request, see `architecture/README.md`.
**Which requirements are subject to the rules.** A requirement or scenario with a `@SpecRef` of its own is generated and not yet subject; the generator writes one on each. Every other one is subject. No list of capabilities is kept: when a capability moves into the model (D272) its `@SpecRef` and `@Status` lines go and the rules begin for it. A file is one or the other: the check reports a requirement without `@SpecRef` in a generated file, a `@SpecRef` or `@Status` left behind in a converted one, and a `@StatusInfo` on a generated requirement.

**Status words** are the standard `StatusInfo`. No status: in force. `open`: not true yet, because the requirement is new or its text is. `done`: built, with evidence (a `satisfy` of its own part, and a method named by each scenario, with the test when the method is `test`). `tbc`: a design that waits for approval. `tbd` and `tbr` are not used; unknown values stay `(TBD)` and `(TBR)` in the text. A change in one pull request that needs no approval goes straight to `done`, without an `@Issue`. A scenario that turns out not to be true becomes `open` with an `@Issue` and loses its method and test link; its text is not bent to fit the test, and its requirement is not `done` (`open` when its text is new, else without a status) until the scenario is true.

**Issue and reason.** An open element names its issue with `@Issue` and says why in one sentence with `@Rationale`; when the reason is a decision, the sentence names it (`D264`). The pull request that sets `done` removes the `@Issue`.

**What `--since` takes for the same text.** A requirement with the same text under the same number or the same name, in any file, as a requirement or as a verification case. So a moved file, a new number and the conversion of a generated capability need no status; a generated requirement that was `proposed` needs `open`. Dropped work gets its earlier text back and needs no status either: the check finds that text in the history of the file.

**What counts as the test of a `@CodeRef`.** `path` starts at the root of the repository. `symbol` is the name of a Rust test function (`#[test]`), of a Python test, or the title of a TypeScript test as it reads (`it("...")`, `describe("...")`, or `group > title`). A name that stands only in a comment or a string is no test.

**New requirement.** Write it at its final place, status `open`. Take the next free number by hand.
```sysml
requirement <'CLI-13'> PlanningList {
    doc /* `sysml planning list` SHALL print every open requirement with its issue. */
    @StatusInfo { status = StatusKind::open; }
    @Issue { text = "#1042"; }
    @Rationale { text = "What is not built yet must be a question to the tool, not to a person (D264)."; }
}
```
**Changed requirement.** Put the new text in `doc` and the status `open`; the old text stays in git (`git diff --word-diff`, `git log -p`). Name, number, ID and links stay. When the code is there, `open` becomes `done`.
```sysml
requirement <'CLI-04'> ExitCodes {
    doc /* The exit code SHALL tell a script what went wrong: 2 for a wrong option, 3 for a missing file. */
    @StatusInfo { status = StatusKind::open; }
    @Issue { text = "#1050"; }
    @Rationale { text = "A script has to tell a typing error from a missing file."; }
}
```
**Removed requirement.** Delete it with its links (`sysml delete`), and leave a note so that the number is not used again. Code that has to go is a step in the issue.
```sysml
comment retired /* CLI-14 PlanningNew: dropped, #1042 */
```
**Scenario.** A scenario is a `verification` inside its requirement, with the text WHEN/THEN, usually one for the normal case and one for a failure or a limit. A planned scenario has no method yet; a finished one names its method and, for `test`, the file and the test.
```sysml
verification <'CLI-04.1'> UnknownOption {
    doc /* WHEN an unknown option is given THEN the exit code is 2 */
    @VerificationMethod { kind = VerificationMethodKind::test; }
    @CodeRef { path = "crates/sysml-cli/tests/exit.rs"; symbol = "unknown_option_exits_2"; 'language' = "rust"; }
    objective {
        verify ExitCodes;
    }
}
```
**Artifact.** A file that SysML should not hold (a JSON Schema, an HTML mockup) has one element of the type `Artifact`, in the SysML file that needs it; the file stands in a folder beside that file with the same name, and `path` starts at the folder of the SysML file (`cli/x.json` in `cli.sysml`). A contract that code follows already is `done`. Role `contract` is the exact form of data; role `design` shows what is meant and loses against the requirement.
```sysml
item cliListAnswerSchema : Artifact {
    doc /* The answer of `sysml planning list --format json`. */
    attribute :>> path = "cli/planning-list.schema.json";
    attribute :>> role = ArtifactRole::contract;
    attribute :>> format = "json-schema";
}
dependency from PlanningList to cliListAnswerSchema;
```
**Git, with the commands.**
- Old and new text of a change: the diff of its pull request, or `git diff --word-diff main -- architecture/logical/requirements`.
- What changed in a version: `git diff --word-diff v0.14.0 v0.15.0 -- architecture/logical/requirements`.
- The text before an open change: `git log -p -- architecture/logical/requirements/cli.sysml`.
- Undo: close the pull request, or `git revert <commit>`.
- Two proposals for one requirement conflict in the file; the second author writes one text for both.

**Numbers.** Requirements keep their numbers; a retired number is not used again. Decisions `D<n>` follow the shared sequence and stand in the ADR (`docs/adr/README.md`). The plan, which is the need and the steps, is the GitHub issue; a decision that rejected something gets an ADR.

**The skill `sysml-planning` and what it leaves to this repository.** The skill (`src/skills/sysml-planning/SKILL.md`, copied to `.claude/skills/sysml-planning/` by `sysml planning init`; a test keeps the two equal) is general and names nothing of this project. Here:
- **Choose:** the maintainer approves first when the change is in several pull requests, a design is new, or an ADR is needed; agents merge proposals into a deploy branch only after that approval. For one pull request the maintainer or the agent may ask for it. Issue tracker: GitHub, `@Issue { text = "#1042"; }`.
- **Read:** `python3 architecture/tools/plan.py list` for open work and unconfirmed ADRs; search `docs/adr/` and `openspec/changes/archive/` for the intent of earlier changes. Capabilities that are not moved yet are planned in `openspec/` (`CLAUDE.md`).
- **Write:** requirement numbers `CLI-13`, scenarios `CLI-13.1`; text with SHALL, scenarios WHEN/THEN, at most 500 characters; the `Rationale` names the decision (`D264`). Decisions are `D<n>` of the shared sequence, in `docs/adr/<issue>-<name>.md` (`docs/adr/README.md`). The libraries `Planning` (`architecture/planning/library.sysml`) and `Physical` exist here; do not add a copy.
- **Check:** in this order: `sysml fmt` on the files written by hand, `sysml check --strict`, `sysml physical extract` when code changed (the hint `format-drift` on `physical/model.sysml` is expected: it is generated), `sysml physical check`, then `python3 architecture/tools/plan.py check --since origin/<deploy branch>`; CI runs the same.
- **Finish:** a test is named with `@CodeRef` (path and symbol of the test, language); `sysml physical check --project architecture` proves that the satisfying part has code.

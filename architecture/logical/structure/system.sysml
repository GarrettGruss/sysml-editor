/* Levels 0 to 2 of the SysML Editor: the system, its subsystems and their components. Owner: architect created it; B4 owns it from here (ports, connections, subcomponents, performs). */
package SysMLEditorComponents {
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Decomposition of the SysML Editor.
        Level 0: SysMLEditor, the system of interest.
        Level 1: ten subsystems, the parts of SysMLEditor: core, languageServer, cli, physicalModeler, extensionHost, diagramWebview, requirementsWebview, markdownPreview, mcp, toolchain.
        Level 2: the components of each subsystem, each owning source folders or modules (named in its doc under "Code").
        Level 3 (subcomponents where a component has distinct parts) is added by B4 inside the level 2 part defs, in structure/<subsystem>.sysml.
        Performs: a function (action def of SysMLEditorFunctions) is performed by exactly one level 2 or level 3 component.
        Command and tool groups: the part defs of interfaces/*.sysml (InspectCommands, McpReadTools, VsCodeTreeCommands and so on) perform the commands and tools of their surface. Under Cli they are level 2 components; elsewhere they are level 3 components nested in the level 2 component that hosts them. */

    /* ================= Subsystem 1: Rust core library (crates/sysml-core) ================= */

    #System part def Parser {
        doc /* Lexer, concrete syntax tree and parser for the full SysML v2 and KerML grammar; the formatter works on the same tree.
            Code: crates/sysml-core/src/lexer.rs, cst.rs, syntax_kind.rs, parser/**; TypeScript copy src/parser. */
        perform action parse : Parse;
        perform action format : FormatSource;
    }
    #System part def ModelIndex {
        doc /* Name resolution, the element graph, queries, validation rules and navigation helpers.
            Code: crates/sysml-core/src/model/**, model_api.rs, resolve.rs, resolver.rs, validate.rs, nav.rs; TypeScript copy src/model. */
        perform action index : IndexModel;
        perform action validate : ValidateModel;
        perform action query : QueryModel;
    }
    #System part def ElementIds {
        doc /* Stable element IDs kept in the .sysml/ids.json sidecar and reconciled by qualified name, rename and move.
            Code: crates/sysml-core/src/ids/**. */
        perform action reconcile : ReconcileIds;
    }
    #System part def WorkspaceEngine {
        doc /* Loads the project files, keeps the parsed workspace and re-parses incrementally; caches and serializes snapshots.
            Code: crates/sysml-core/src/lib.rs, engine.rs, pipeline.rs, workspace.rs, cache.rs, snapshot.rs, snapshot_codec.rs. */
        perform action hold : HoldWorkspace;
    }
    #System part def EditorAssist {
        doc /* Completion, hover, go to definition, references, symbols and semantic tokens for the editor.
            Code: crates/sysml-core/src/assist.rs. */
        perform action assist : ProvideEditorAssist;
    }
    #System part def EditPlanner {
        doc /* Plans text edits for rename, delete, create, move, redefine, duplicate, connect, find and replace, package export and behavior edits; applies text edits to sources.
            Code: crates/sysml-core/src/edit/**, apply.rs; TypeScript copy src/edit. */
        perform action plan : PlanEdit;
        perform action impact : AnalyzeImpact;
        perform action findReplace : FindReplace;
        perform action exportPackage : ExportPackage;
        perform action behavior : PlanBehaviorEdit;
        port model : ModelPort;
    }
    #System part def DiagramSerializer {
        doc /* Reads and writes .sysmld diagram files (v2), migrates older files and keeps their element references valid.
            Code: crates/sysml-core/src/diagram/**; the file format and writers in src/diagram. */
        perform action serialize : SerializeDiagram;
        perform action migrate : MigrateDiagram;
    }
    #System part def ToolHandlers {
        doc /* The agent tools: one handler per tool, shared by MCP, the CLI and the editor.
            Code: crates/sysml-core/src/tools/**; TypeScript copy src/agent-tools. */
        perform action serve : ServeTools;
        port model : ~ModelPort;
        part readTools : SysMLEditorMcp::McpReadTools;
        part editTools : SysMLEditorMcp::McpEditTools;
        part diagramTools : SysMLEditorMcp::McpDiagramTools;
        part requirementsTools : SysMLEditorMcp::McpRequirementsTools;
    }
    #System part def ManifestLoader {
        doc /* Project manifest (sysml.toml), lock file (sysml.lock), dependency resolution and project scope.
            Code: crates/sysml-core/src/manifest.rs, lock.rs, dependencies.rs, project.rs. */
        perform action load : LoadProject;
        perform action resolve : ResolveDependencies;
        perform action init : InitProject;
    }
    #System part def ProjectArchive {
        doc /* Exports a project as a KerML project archive (.kpar) and imports one into a new folder.
            Code: crates/sysml-core/src/kpar.rs. */
        perform action exportArchive : ExportArchive;
        perform action importArchive : ImportArchive;
    }
    #System part def ModelChecker {
        doc /* The headless check: parse, index and validate a project and report diagnostics, with optional DoDAF plan gaps.
            Code: crates/sysml-core/src/check.rs. */
        perform action check : CheckModel;
    }
    part def SysmlCore {
        doc /* Subsystem 1, the Rust core library crates/sysml-core: no LSP or VS Code types, so it runs in tests, the CLI and the server. */
        part parser : Parser;
        part modelIndex : ModelIndex;
        part elementIds : ElementIds;
        part workspaceEngine : WorkspaceEngine;
        part editorAssist : EditorAssist;
        part editPlanner : EditPlanner;
        part diagramSerializer : DiagramSerializer;
        part toolHandlers : ToolHandlers;
        part manifestLoader : ManifestLoader;
        part projectArchive : ProjectArchive;
        part modelChecker : ModelChecker;
        port api : ModelPort;
    }

    /* ================= Subsystem 2: language server (crates/sysml-ls) ================= */

    #System part def LspRouter {
        doc /* Answers the standard and custom sysml/* LSP requests and notifications of one client.
            Code: crates/sysml-ls/src/lib.rs. */
        perform action route : RouteLspRequest;
    }
    #System part def WorkspaceHub {
        doc /* Holds the one workspace model that all connections of a server process share.
            Code: crates/sysml-ls/src/hub.rs. */
        perform action share : ShareWorkspaceModel;
    }
    #System part def PlanService {
        doc /* Computes edit plans for sysml/plan* requests: the server plans, the client applies.
            Code: crates/sysml-ls/src/plan.rs. */
        perform action servePlans : ServePlans;
    }
    #System part def ServerTransport {
        doc /* Listens on stdio, a local socket or a Windows pipe and publishes the live server endpoint that the CLI discovers.
            Code: crates/sysml-ls/src/socket.rs, winpipe.rs. */
        perform action publish : PublishServerEndpoint;
    }
    #System part def LanguageServer {
        doc /* Subsystem 2, the language server crates/sysml-ls: holds the workspace model, answers the extension over LSP and publishes the live server for the CLI. */
        part lspRouter : LspRouter;
        part workspaceHub : WorkspaceHub;
        part planService : PlanService;
        part serverTransport : ServerTransport;
        port lsp : ~LspPort;
        port files : FilePort;
        port core : ~ModelPort;
    }

    /* ================= Subsystem 3: command line (crates/sysml-cli) ================= */

    #System part def CliFrontEnd {
        doc /* Parses the arguments and flags, prints help and sets the exit code; dispatches to a command group.
            Code: crates/sysml-cli/src/main.rs, args.rs, help.rs, verbs.rs, commands.rs. */
        perform action run : RunCommand;
    }
    #System part def CliEnvelope {
        doc /* Writes the result of a command as text or as the JSON envelope.
            Code: crates/sysml-cli/src/envelope.rs. */
        perform action write : WriteEnvelope;
    }
    #System part def CliBackend {
        doc /* Chooses between a live language server and a headless run on the files on disk; finds live servers.
            Code: crates/sysml-cli/src/headless.rs, discovery.rs. */
        perform action select : SelectBackend;
    }
    #System part def Cli {
        doc /* Subsystem 3, the sysml command line crates/sysml-cli: check, query, edit, project, physical, server and agent verbs, headless or against a live editor. The command groups are the level 2 components InspectCommands to ServerCommands, defined in interfaces/cli.sysml. */
        part frontEnd : CliFrontEnd;
        part envelope : CliEnvelope;
        part backend : CliBackend;
        part inspectCommands : SysMLEditorCli::InspectCommands;
        part editCommands : SysMLEditorCli::EditCommands;
        part projectCommands : SysMLEditorCli::ProjectCommands;
        part physicalCommands : SysMLEditorCli::PhysicalCommands;
        part serverCommands : SysMLEditorCli::ServerCommands;
        port invocation : ~CliPort;
        port physical : PhysicalPort;
        port files : FilePort;
        port core : ~ModelPort;
    }

    /* ================= Subsystem 4: sysml-physical (crates/sysml-physical) ================= */

    #System part def PhysicalExtractor {
        doc /* Generates the physical SysML model from Rust and TypeScript source, with @CodeRef anchors, reusing element IDs across moves.
            Code: crates/sysml-physical/src/extract/**, model.rs, ids.rs, library.rs. */
        perform action extract : ExtractPhysical;
    }
    #System part def AllocationManager {
        doc /* Reads and writes allocations.sysml: single targets by element ID, folder globs, removal.
            Code: crates/sysml-physical/src/alloc.rs, allocate.rs, glob.rs. */
        perform action allocateLogical : AllocateLogical;
    }
    #System part def DriftChecker {
        doc /* Reports logical functions without allocation, untraced code and allocations to removed code.
            Code: crates/sysml-physical/src/check.rs. */
        perform action check : CheckDrift;
    }
    #System part def PhysicalRunner {
        doc /* Reads the [physical] table of sysml.toml and runs extract, check and allocate for the CLI and the agent tools.
            Code: crates/sysml-physical/src/lib.rs, config.rs, run.rs, tools.rs. */
        perform action run : RunPhysicalVerb;
        part physicalTools : SysMLEditorMcp::McpPhysicalTools;
    }
    #System part def PhysicalModeler {
        doc /* Subsystem 4, the crate sysml-physical: a client of the core, reached from the CLI and the agent tools; the core does not depend on it. */
        part extractor : PhysicalExtractor;
        part allocations : AllocationManager;
        part driftChecker : DriftChecker;
        part runner : PhysicalRunner;
        port core : ~ModelPort;
        port invocation : ~PhysicalPort;
    }

    /* ================= Subsystem 5: VS Code extension host (src/) ================= */

    #System part def ExtensionHost {
        doc /* Activates the extension, selects the Rust or TypeScript core, finds and supervises the language server, forwards intents of the webviews, the tree and the agent tools to it.
            Code: src/extension.ts, src/client/**. */
        perform action activate : ActivateExtension;
        perform action select : SelectCore;
        perform action supervise : SuperviseServer;
        perform action forward : RouteIntentToServer;
        port lsp : LspPort;
        port requirementsView : WebviewPort;
        port vscodeApi : VsCodeApiPort;
        part projectCommands : SysMLEditorVsCode::VsCodeProjectCommands;
    }
    #System part def ModelHost {
        doc /* Keeps the workspace documents in step with disk and editors, scans the workspace in a parse worker, applies edit plans as one workspace edit with undo, and publishes problems.
            Code: src/model-service/**, src/workspace/**, src/diagnostics/**, src/parse-worker.ts. */
        perform action scan : ScanWorkspace;
        perform action apply : ApplyEdit;
        perform action publish : PublishProblems;
    }
    #System part def DiagramHost {
        doc /* Host side of the diagram editor: opens diagram files, talks to the webview, resolves elements against the model, serves the diagram tools and keeps layout and style in memory until the user saves.
            Code: src/diagram/**. */
        perform action host : HostDiagram;
        perform action author : AuthorDiagram;
        perform action style : StyleDiagram;
        port diagramView : WebviewPort;
        part diagramCommands : SysMLEditorVsCode::VsCodeDiagramCommands;
    }
    #System part def UiDriver {
        doc /* The editor-side half of the sysml_ui_* tools: runs allowlisted commands, answers prompts, replays gestures, records what the user did and selected, and guides the user for the tutor.
            Code: src/agent-ui-driver.ts, src/command-events.ts, src/ui-gestures.ts, src/agent-tools/ui-*.ts, editor-surfaces.ts. */
        perform action drive : DriveEditorUi;
        perform action context : ReportEditorContext;
        perform action guide : GuideUser;
        part uiTools : SysMLEditorMcp::McpUiTools;
    }
    #System part def ModelTree {
        doc /* The Model view in the sidebar, with file and element actions, filters, templates and library folders.
            Code: src/tree/**. */
        perform action browse : BrowseModel;
        perform action createFromTemplate : CreateFromTemplate;
        part treeCommands : SysMLEditorVsCode::VsCodeTreeCommands;
    }
    #System part def PropertiesView {
        doc /* The Properties webview in the sidebar: shows and edits the selected element.
            Code: src/webview/properties/**. */
        perform action edit : EditProperties;
    }
    #System part def SearchView {
        doc /* The search webview in the sidebar: finds elements under a package.
            Code: src/webview/search/**. */
        perform action search : SearchModel;
    }
    #System part def WebviewHighlighter {
        doc /* Draws the tutor highlight and callouts inside the webviews.
            Code: src/webview/shared/**. */
        perform action highlight : HighlightElement;
    }
    #System part def DodafGenerator {
        doc /* Adds the DoDAF library, checks the DoDAF plan and builds the DoDAF 2.02 views and exported diagram images from annotated elements.
            Code: src/dodaf/**; the Rust side crates/sysml-core/src/tools/dodaf*.rs. */
        perform action generate : GenerateDoDAF;
        perform action addLibrary : AddDoDAFLibrary;
        perform action plan : CheckDoDAFPlan;
        part dodafTools : SysMLEditorMcp::McpDodafTools;
        part dodafCommands : SysMLEditorVsCode::VsCodeDodafCommands;
    }
    part def VsCodeExtension {
        doc /* Subsystem 5, the VS Code extension host (src/): activation, model and diagram hosts, the model tree and sidebar views, the UI driver and the DoDAF generator. The diagram and requirements webviews and the Markdown preview are their own subsystems. */
        part host : ExtensionHost;
        part modelHost : ModelHost;
        part diagramHost : DiagramHost;
        part uiDriver : UiDriver;
        part modelTree : ModelTree;
        part propertiesView : PropertiesView;
        part searchView : SearchView;
        part webviewHighlighter : WebviewHighlighter;
        part dodafGenerator : DodafGenerator;
    }

    /* ================= Subsystem 6: diagram webview (src/webview/diagram) ================= */

    #System part def DiagramLayoutEngine {
        doc /* Computes node positions and edge routes: structure, selection and sequence layouts, arrange and align.
            Code: src/webview/diagram layout*.ts, selection-layout.ts, sequence-layout.ts, arrange.ts, align.ts, crossings.ts, loops.ts, geometry.ts. */
        perform action layOut : LayOutDiagram;
    }
    #System part def DiagramRenderer {
        doc /* Draws a laid-out diagram as SVG, with labels, legend, frame and export to image.
            Code: src/webview/diagram renderer.ts, labels.ts, legend.ts, export-map.ts, cull.ts, metrics.ts. */
        perform action draw : RenderDiagram;
        perform action exportImage : ExportDiagramImage;
    }
    #System part def DiagramInteraction {
        doc /* Turns pointer and keyboard gestures into diagram edits and edit intents: select, move, resize, connect, route, drop, menu, snap, guides, inline rename, find.
            Code: src/webview/diagram main.ts, interaction.ts, connect.ts, menu.ts, lasso.ts, guides.ts, snap.ts, inline-input.ts, find.ts, pins.ts. */
        perform action gesture : HandleDiagramGesture;
    }
    part def DiagramEditor {
        doc /* Subsystem 6, the diagram webview: lays out and draws diagrams in a browser sandbox and sends gestures to the host by postMessage. Code: src/webview/diagram/**. */
        part layout : DiagramLayoutEngine;
        part renderer : DiagramRenderer;
        part interaction : DiagramInteraction;
        port host : ~WebviewPort;
    }

    /* ================= Subsystem 7: requirements webview ================= */

    #System part def RequirementsHost {
        doc /* Host side of the requirements editor: builds the requirements document, verification matrix and configurations from the model, guards intents and exports Markdown.
            Code: src/requirements/**. */
        perform action document : BuildRequirementsDocument;
        perform action matrix : BuildVerificationMatrix;
        perform action exportMarkdown : ExportRequirementsMarkdown;
        part requirementsCommands : SysMLEditorVsCode::VsCodeRequirementsCommands;
    }
    #System part def RequirementsView {
        doc /* The webview with the requirements document, Document view palette, verification matrix and configurations table.
            Code: src/webview/requirements/**. */
        perform action edit : EditRequirements;
    }
    part def RequirementsEditor {
        doc /* Subsystem 7, the requirements editor: a host side and a webview that talk by postMessage. */
        part requirementsHost : RequirementsHost;
        part requirementsView : RequirementsView;
        port host : ~WebviewPort;
    }

    /* ================= Subsystem 8: Markdown preview ================= */

    #System part def MarkdownPlugin {
        doc /* The markdown-it plugin and host that find diagram links in a Markdown file and resolve them against the model, read-only.
            Code: src/markdown/**. */
        perform action preview : PreviewMarkdownDiagram;
    }
    #System part def MarkdownWebview {
        doc /* The preview script that draws the linked diagram inside the Markdown preview.
            Code: src/webview/markdown/**. */
        perform action drawPreview : RenderMarkdownDiagram;
    }
    part def MarkdownPreview {
        doc /* Subsystem 8, the Markdown preview: shows diagrams linked from Markdown files; writes nothing. */
        part plugin : MarkdownPlugin;
        part webview : MarkdownWebview;
    }

    /* ================= Subsystem 9: MCP server and bridge ================= */

    #System part def McpServer {
        doc /* Serves agent tools over MCP from the model server of the open workspace.
            Code: src/mcp/server.ts, server-controller.ts, discovery.ts. */
        perform action serve : ServeMcpSession;
        port mcp : ~McpStdioPort;
        port core : ~ModelPort;
    }
    #System part def McpBridge {
        doc /* The stdio script an agent starts; it relays calls to the VS Code server of its workspace.
            Code: src/mcp/bridge-core.ts, bridge-main.ts, src/mcp-bridge.ts. */
        perform action bridge : BridgeMcp;
        port agent : ~McpStdioPort;
        port server : McpStdioPort;
    }
    #System part def AgentChannels {
        doc /* Registers the MCP server and the skills with agent clients, per the sysml.agent.channels setting.
            Code: src/agent-channels.ts, agent-integration.ts, agent-paths.ts. */
        perform action register : RegisterAgentChannels;
    }
    #System part def AgentSkills {
        doc /* The skill texts bundled in the extension and the binary, installed by sysml skills.
            Code: src/skills/** (generated bundle, infrastructure). */
        perform action install : InstallAgentSkills;
    }
    part def McpIntegration {
        doc /* Subsystem 9, MCP server and bridge: the way an AI agent reaches the model of the open workspace. */
        part server : McpServer;
        part bridge : McpBridge;
        part channels : AgentChannels;
        part skills : AgentSkills;
    }

    /* ================= Subsystem 10: build, test and release tooling ================= */

    #System part def Bundler {
        doc /* Builds the extension, the webviews, the MCP bridge and the Rust binaries; generates the parser, skills and manifest.
            Code: esbuild.mjs, cli/build.mjs, scripts/generate-*.ts, scripts/package-targets.ts. */
        perform action bundle : BundleExtension;
    }
    #System part def TestSuites {
        doc /* Vitest unit tests, cargo tests, VS Code integration tests (test-electron) and the acceptance cases under test/.
            Code: test folder, the .test.ts files and the tests modules of each crate. */
        perform action runTests : RunTestSuites;
    }
    #System part def ParserGate {
        doc /* Checks the parser against the vendored ANTLR grammar and the official example models, for the TypeScript and the Rust parser.
            Code: scripts/parser-gate*.ts, scripts/compare-*.ts. */
        perform action gate : GateParser;
    }
    #System part def CiWorkflow {
        doc /* The pull request checks: type check, tests, cargo tests, parser gate, check of the architecture model and drift, deploy-branch-only guard, nightly core comparison.
            Code: .github/workflows/ci.yml, deploy-branch-only.yml, nightly-compare.yml. */
        perform action ci : RunCiChecks;
    }
    #System part def ReleaseWorkflow {
        doc /* On a version tag: builds the platform binaries and the VSIX, checks the package and publishes the GitHub release and the installer.
            Code: .github/workflows/release.yml, scripts/check-vsix.ts, scripts/install.sh. */
        perform action release : PublishRelease;
    }
    #System part def GalleryPublisher {
        doc /* Builds the acceptance gallery and deploys it to GitHub Pages.
            Code: scripts/gallery-*.ts, docs/gallery. */
        perform action gallery : BuildGallery;
    }
    part def BuildToolchain {
        doc /* Subsystem 10, build, test and release tooling: not shipped to users. */
        part bundler : Bundler;
        part tests : TestSuites;
        part parserGate : ParserGate;
        part ci : CiWorkflow;
        part release : ReleaseWorkflow;
        part gallery : GalleryPublisher;
    }

    /* ================= Level 0: the system ================= */

    part def SysMLEditor {
        doc /* The whole product: ten subsystems and the connections between processes. */
        perform action editModel : EditModel;

        part core : SysmlCore;
        part languageServer : LanguageServer;
        part cli : Cli;
        part physicalModeler : PhysicalModeler;
        part extensionHost : VsCodeExtension;
        part diagramWebview : DiagramEditor;
        part requirementsWebview : RequirementsEditor;
        part markdownPreview : MarkdownPreview;
        part mcp : McpIntegration;
        part toolchain : BuildToolchain;

        interface lspLink : LspLink
            connect extensionHost.host.lsp to languageServer.lsp;
        interface diagramLink : PostMessageLink
            connect extensionHost.diagramHost.diagramView to diagramWebview.host;
        interface requirementsLink : PostMessageLink
            connect extensionHost.host.requirementsView to requirementsWebview.host;
        interface bridgeLink : McpLink
            connect mcp.bridge.server to mcp.server.mcp;
        interface physicalCore : ModelLink
            connect physicalModeler.core to core.api;
        interface cliPhysical : PhysicalLink
            connect cli.physical to physicalModeler.invocation;
        interface lsCore : ModelLink
            connect languageServer.core to core.api;
        interface cliCore : ModelLink
            connect cli.core to core.api;
        interface mcpCore : ModelLink
            connect mcp.server.core to core.api;
    }
}

/* Logical components of the SysML Editor and the interfaces between them. */
package SysMLEditorComponents {
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* The SysML Editor as a VS Code extension, a Rust core, a language server, a CLI and an MCP server. */

    /* ---- Rust core (crates/sysml-core and crates/sysml-physical): no LSP or VS Code types ---- */

    #System part def Parser {
        doc /* Lexer, parser and syntax tree for the full SysML v2 and KerML grammar. */
        perform action parse : Parse;
    }
    #System part def ModelIndex {
        doc /* Name resolution, the element graph and stable element IDs. */
        perform action index : IndexModel;
        perform action validate : ValidateModel;
    }
    #System part def EditPlanner {
        doc /* Plans text edits for rename, delete, create, move and relationship changes. */
        perform action plan : PlanEdit;
        port model : ModelPort;
    }
    #System part def DiagramSerializer {
        doc /* Reads and writes diagram files and keeps their element references valid. */
        perform action serialize : SerializeDiagram;
    }
    #System part def ToolHandlers {
        doc /* The agent tools: one handler per tool, shared by MCP, the CLI and the editor. */
        perform action serve : ServeTools;
        port model : ~ModelPort;
    }
    #System part def ManifestLoader {
        doc /* Project manifest, lock file, dependency resolution and project scope. */
        perform action load : LoadProject;
    }
    part def SysmlCore {
        doc /* The editor-independent core library. */
        part parser : Parser;
        part modelIndex : ModelIndex;
        part editPlanner : EditPlanner;
        part diagramSerializer : DiagramSerializer;
        part toolHandlers : ToolHandlers;
        part manifestLoader : ManifestLoader;
        port api : ModelPort;
    }

    /* ---- The physical modeler: its own crate (sysml-physical), a client of the core (D179) ---- */

    #System part def PhysicalModeler {
        doc /* Extracts the physical model from source code and checks drift against the logical model. A separate crate that depends on the core and is reached from the command line and the agent tools; the core does not depend on it. */
        perform action extract : ExtractPhysical;
        perform action check : CheckDrift;
        port core : ~ModelPort;
        port invocation : ~PhysicalPort;
    }

    /* ---- Processes that expose the core ---- */

    #System part def LanguageServer {
        doc /* Holds the workspace model and answers the extension over LSP; also publishes the live server for the CLI. */
        perform action route : RouteLspRequest;
        port lsp : ~LspPort;
        port files : FilePort;
        port core : ~ModelPort;
    }
    #System part def Cli {
        doc /* The sysml command line: check, query, edit, project and physical verbs, headless or live. */
        perform action run : RunCommand;
        port invocation : ~CliPort;
        port physical : PhysicalPort;
        port files : FilePort;
        port core : ~ModelPort;
    }
    #System part def McpServer {
        doc /* Serves agent tools over MCP stdio from the model server of the open workspace. */
        perform action serve : ServeTools;
        port mcp : ~McpStdioPort;
        port core : ~ModelPort;
    }
    #System part def McpBridge {
        doc /* The stdio script an agent starts; it relays calls to the VS Code server of its workspace. */
        perform action bridge : BridgeMcp;
        port agent : ~McpStdioPort;
        port server : McpStdioPort;
    }

    /* ---- VS Code extension: the only user interface ---- */

    #System part def ExtensionHost {
        doc /* Activates the extension, supervises the language server connection and forwards intents of the webviews, the tree and the agent tools to it. */
        perform action forward : RouteIntentToServer;
        port lsp : LspPort;
        port requirementsView : WebviewPort;
    }
    #System part def ModelHost {
        doc /* Keeps the workspace documents in step with disk and editors, applies edit plans as one workspace edit with undo, and publishes problems. */
        perform action apply : ApplyEdit;
        perform action publish : PublishProblems;
    }
    #System part def DiagramHost {
        doc /* Host side of the diagram editor: opens diagram files, talks to the webview and holds layout and style in memory until the user saves. */
        perform action host : HostDiagram;
        port diagramView : WebviewPort;
    }
    #System part def MarkdownPreview {
        doc /* Shows diagrams linked from Markdown files inside the Markdown preview. Read-only. */
        perform action preview : PreviewMarkdownDiagram;
    }
    #System part def UiDriver {
        doc /* The editor-side half of the sysml_ui_* tools: runs allowlisted commands, answers prompts, records what the user did and selected, and highlights elements for the tutor. */
        perform action drive : DriveEditorUi;
        perform action context : ReportEditorContext;
    }
    #System part def DiagramEditor {
        doc /* Webview that lays out and draws diagrams and sends gestures to the host. Runs in a browser sandbox. */
        perform action layOut : LayOutDiagram;
        perform action draw : RenderDiagram;
        port host : ~WebviewPort;
    }
    #System part def RequirementsEditor {
        doc /* Webview with the requirements document and verification matrix. */
        perform action edit : EditRequirements;
        port host : ~WebviewPort;
    }
    #System part def ModelTree {
        doc /* The Model view in the sidebar, with file and element actions. */
        perform action browse : BrowseModel;
    }
    #System part def DodafGenerator {
        doc /* Builds the DoDAF 2.02 views from annotated elements and exports diagram images. */
        perform action generate : GenerateDoDAF;
    }
    part def VsCodeExtension {
        doc /* The extension as shipped: host, document and diagram hosts, webviews, tree, preview, UI driver and generators. */
        part host : ExtensionHost;
        part modelHost : ModelHost;
        part diagramHost : DiagramHost;
        part markdownPreview : MarkdownPreview;
        part uiDriver : UiDriver;
        part diagramEditor : DiagramEditor;
        part requirementsEditor : RequirementsEditor;
        part modelTree : ModelTree;
        part dodafGenerator : DodafGenerator;
    }

    /* ---- The system ---- */

    /* ---- Actors outside the system ---- */

    part def AiAgent {
        doc /* An AI agent, such as Claude Code, that reads and edits models through MCP. */
        port mcp : McpStdioPort;
    }
    part def CiPipeline {
        doc /* A continuous integration job that runs the command line checks. */
        port shell : CliPort;
    }

    part def SysMLEditor {
        doc /* The whole product and its connections between processes. */
        part core : SysmlCore;
        part physicalModeler : PhysicalModeler;
        part languageServer : LanguageServer;
        part cli : Cli;
        part mcpServer : McpServer;
        part mcpBridge : McpBridge;
        part extension : VsCodeExtension;

        interface lspLink : LspLink
            connect extension.host.lsp to languageServer.lsp;
        interface diagramLink : PostMessageLink
            connect extension.diagramHost.diagramView to extension.diagramEditor.host;
        interface requirementsLink : PostMessageLink
            connect extension.host.requirementsView to extension.requirementsEditor.host;
        interface bridgeLink : McpLink
            connect mcpBridge.server to mcpServer.mcp;
        interface physicalCore : ModelLink
            connect physicalModeler.core to core.api;
        interface cliPhysical : PhysicalLink
            connect cli.physical to physicalModeler.invocation;
        interface lsCore : ModelLink
            connect languageServer.core to core.api;
        interface cliCore : ModelLink
            connect cli.core to core.api;
        interface mcpCore : ModelLink
            connect mcpServer.core to core.api;
    }

    part def SysMLEditorContext {
        doc /* The editor with the actors that use it. */
        part editor : SysMLEditor;
        part agent : AiAgent;
        part ci : CiPipeline;

        interface agentLink : McpLink
            connect agent.mcp to editor.mcpBridge.agent;
        interface ciLink : CliLink
            connect ci.shell to editor.cli.invocation;
    }
}

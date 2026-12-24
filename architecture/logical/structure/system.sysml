package SystemStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import RustCoreStructure::*;
    private import LanguageServerStructure::*;
    private import CliStructure::*;
    private import SysmlPhysicalStructure::*;
    private import ExtensionHostStructure::*;
    private import DiagramWebviewStructure::*;
    private import RequirementsWebviewStructure::*;
    private import MarkdownPreviewStructure::*;
    private import WebViewerStructure::*;
    private import McpServerStructure::*;
    private import BuildReleaseStructure::*;
    doc /* The structure of the SysML Editor: its subsystems and the interfaces between them. The interfaces with people and outside systems are in Context. */

    #System part def SysMLEditor {
        doc /* The SysML Editor lets people and AI agents write, check and draw SysML v2 models in VS Code or from a command line. SysML v2 is the modelling language of systems engineering; a model is shown as text, diagrams and requirements tables. One principle governs every change to a model: the server plans it as text edits, the editor applies them (without an editor, the server, the command line or the bridge write the files themselves) and the text is saved at once, so the text and the graphical editors never disagree; only the layout and style of a diagram stay in memory until the diagram is saved. It is made of eleven subsystems that run in a few programs. Five parts are one program, the binary sysml: the core library, the language server, the command line, the physical tool and the Rust bridge of the agent server. VS Code's extension starts it as the language server, once for each VS Code window; a person, script, pipeline or agent starts it for one command, or an agent starts it as the bridge (sysml mcp). The extension host and most of the agent server are one Node.js program in each VS Code window. The pages run in sandboxed windows: the host opens four (the diagram and requirements pages, which are subsystems, and the Properties and Search views, which belong to the host), VS Code itself opens the Markdown preview and loads the plugin and script that the extension adds, and the gallery viewer is a page in a browser. The Node bridge (dist/mcp-bridge.js) is a small separate program that an agent starts. Building and releasing run on GitHub and on a developer's computer. */
        part rustCore : RustCore {
            doc /* The core: the Rust library that reads SysML text, holds the model, checks it, plans edits and runs the agent tools. It has no user interface. */
        }
        part languageServer : LanguageServer {
            doc /* The language server: one program for each VS Code window (several can serve one folder), which the extension host starts and which answers the editor about the files that are open, including text not yet saved. It is the binary sysml run as sysml server. */
        }
        part cli : Cli {
            doc /* The command line: the same model operations as the editor, as the program sysml, for people, scripts, pipelines and agents. */
        }
        part sysmlPhysical : SysmlPhysical {
            doc /* The physical tool: it reads the source code into a physical model, that is a model of the code as modules and dependencies, and links the logical model to it. */
        }
        part extensionHost : ExtensionHost {
            doc /* The extension host: the part of the VS Code extension that runs as a Node.js program inside VS Code. It owns the commands, the model tree and the editors, and it opens the pages. It also creates the agent server when it activates, and every command of the extension registers through src/command-events.ts, which the agent server's UI driver owns. */
        }
        part diagramWebview : DiagramWebview {
            doc /* The diagram page: a page, that is a web program in a sandboxed window with no access to the model, which draws a diagram and sends what the user does to the extension host. */
        }
        part requirementsWebview : RequirementsWebview {
            doc /* The requirements page: a page that draws the requirements document and tables and sends what the user does to the extension host. */
        }
        part markdownPreview : MarkdownPreview {
            doc /* The Markdown preview support: it draws diagrams that a Markdown file links, inside the Markdown preview of VS Code. */
        }
        part webViewer : WebViewer {
            doc /* The gallery viewer: a read-only page for a browser that shows the diagrams of an acceptance run, and the scripts that build the gallery of all runs. */
        }
        part mcpServer : McpServer {
            doc /* The agent server: it offers the model tools to AI agents over MCP, through a bridge or over HTTP (see AgentToolBridge and AgentToolHttp in Context), registers its tools with VS Code's own agent features, and also holds the tools that drive the editor's own pages for tests and the tutor. The extension host creates this server, and the commands of the whole extension register through its file src/command-events.ts. */
        }
        part buildRelease : BuildRelease {
            doc /* The build and release tooling: the bundler, the packaging, the install script, the parser parity gate and the workflows that run on GitHub. */
        }

        port modelerWorkbench : ~ModelerWorkbenchPort;
        bind modelerWorkbench = extensionHost.modelerWorkbench;
        port galleryBrowsing : ~GalleryBrowsingPort;
        bind galleryBrowsing = webViewer.galleryBrowsing;
        port modelerCommandLine : ~CommandLineInterfacePort;
        bind modelerCommandLine = cli.modelerCommandLine;
        port agentToolBridge : ~AgentToolBridgePort;
        bind agentToolBridge = mcpServer.agentToolBridge;
        port agentToolHttp : ~AgentToolHttpPort;
        bind agentToolHttp = mcpServer.agentToolHttp;
        port agentToolRegistration : AgentToolRegistrationPort;
        bind agentToolRegistration = mcpServer.agentToolRegistration;
        port agentCommandLine : ~CommandLineInterfacePort;
        bind agentCommandLine = cli.agentCommandLine;
        port ciCommandLine : ~CommandLineInterfacePort;
        bind ciCommandLine = cli.ciCommandLine;
        port releaseInstallation : ~ReleaseInstallationPort;
        bind releaseInstallation = buildRelease.releaseInstallation;
        port galleryAdding : ~GalleryAddingPort;
        bind galleryAdding = webViewer.galleryAdding;
        port vsCodeExtensionApi : VsCodeExtensionApiPort;
        bind vsCodeExtensionApi = extensionHost.vsCodeExtensionApi;
        port markdownPreviewApi : MarkdownPreviewApiPort;
        bind markdownPreviewApi = markdownPreview.markdownPreviewApi;
        port extensionInstallation : ExtensionInstallationPort;
        bind extensionInstallation = buildRelease.extensionInstallation;
        port fileAccessExtensionHost : WorkspaceFileAccessPort;
        bind fileAccessExtensionHost = extensionHost.fileAccessExtensionHost;
        port fileAccessLanguageServer : WorkspaceFileAccessPort;
        bind fileAccessLanguageServer = languageServer.fileAccessLanguageServer;
        port fileAccessCli : WorkspaceFileAccessPort;
        bind fileAccessCli = cli.fileAccessCli;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        bind fileAccessRustCore = rustCore.fileAccessRustCore;
        port fileAccessSysmlPhysical : WorkspaceFileAccessPort;
        bind fileAccessSysmlPhysical = sysmlPhysical.fileAccessSysmlPhysical;
        port fileAccessMcpServer : WorkspaceFileAccessPort;
        bind fileAccessMcpServer = mcpServer.fileAccessMcpServer;
        port fileReadingMarkdownPreview : WorkspaceFileReadingPort;
        bind fileReadingMarkdownPreview = markdownPreview.fileReadingMarkdownPreview;
        port workflowHosting : ~WorkflowHostingPort;
        bind workflowHosting = buildRelease.workflowHosting;
        port releaseDownload : ReleaseDownloadPort;
        bind releaseDownload = buildRelease.releaseDownload;
        port pagesHosting : PagesHostingPort;
        bind pagesHosting = webViewer.pagesHosting;

        interface cliCoreCalls : CliCoreCalls connect cli.cliCoreCalls to rustCore.cliCoreCalls;
        interface cliServerCalls : CliServerCalls connect cli.cliServerCalls to languageServer.cliServerCalls;
        interface cliPhysicalCalls : CliPhysicalCalls connect cli.cliPhysicalCalls to sysmlPhysical.cliPhysicalCalls;
        interface commandLineInvocation : CommandLineInvocation connect extensionHost.commandLineInvocation to cli.commandLineInvocation;
        interface buildCommandLineInvocation : CommandLineInvocation connect buildRelease.commandLineInvocation to cli.commandLineInvocation;
        interface viewerCommandLineInvocation : CommandLineInvocation connect webViewer.commandLineInvocation to cli.commandLineInvocation;
        interface bridgeCommandHosting : BridgeCommandHosting connect cli.bridgeCommandHosting to mcpServer.bridgeCommandHosting;
        interface serverCoreCalls : ServerCoreCalls connect languageServer.serverCoreCalls to rustCore.serverCoreCalls;
        interface serverPhysicalCalls : ServerPhysicalCalls connect languageServer.serverPhysicalCalls to sysmlPhysical.serverPhysicalCalls;
        interface physicalCoreCalls : PhysicalCoreCalls connect sysmlPhysical.physicalCoreCalls to rustCore.physicalCoreCalls;
        interface bridgeCoreCalls : BridgeCoreCalls connect mcpServer.bridgeCoreCalls to rustCore.bridgeCoreCalls;
        interface bridgePhysicalCalls : BridgePhysicalCalls connect mcpServer.bridgePhysicalCalls to sysmlPhysical.bridgePhysicalCalls;
        interface agentGuideEmbeddingCore : AgentGuideEmbedding connect rustCore.agentGuideEmbedding to mcpServer.agentGuideEmbedding;
        interface agentGuideEmbeddingCli : AgentGuideEmbedding connect cli.agentGuideEmbedding to mcpServer.agentGuideEmbedding;
        interface localSocketProtocol : LocalSocketProtocol connect mcpServer.localSocketProtocol to languageServer.localSocketProtocol;
        interface languageServerProtocol : LanguageServerProtocol connect extensionHost.languageServerProtocol to languageServer.languageServerProtocol;
        interface diagramPageMessages : DiagramPageMessages connect extensionHost.diagramPageMessages to diagramWebview.diagramPageMessages;
        interface requirementsPageMessages : RequirementsPageMessages connect extensionHost.requirementsPageMessages to requirementsWebview.requirementsPageMessages;
        interface previewDiagramResolution : PreviewDiagramResolution connect markdownPreview.previewDiagramResolution to extensionHost.previewDiagramResolution;
        interface viewerModelReading : ViewerModelReading connect webViewer.viewerModelReading to extensionHost.viewerModelReading;
        interface viewerPreviewResolution : ViewerPreviewResolution connect webViewer.viewerPreviewResolution to markdownPreview.viewerPreviewResolution;
        interface viewerDrawing : ViewerDrawing connect webViewer.viewerDrawing to diagramWebview.viewerDrawing;
        interface previewDrawing : PreviewDrawing connect markdownPreview.previewDrawing to diagramWebview.previewDrawing;
        interface webpageHelpers : WebpageHelpers connect requirementsWebview.webpageHelpers to diagramWebview.webpageHelpers;
        interface agentToolHosting : AgentToolHosting connect mcpServer.agentToolHosting to extensionHost.agentToolHosting;
        interface uiGestureContract : UiGestureContract connect mcpServer.uiGestureContract to diagramWebview.uiGestureContract;
        interface requirementsGestureContract : RequirementsGestureContract connect mcpServer.requirementsGestureContract to requirementsWebview.requirementsGestureContract;
        interface toolContractReading : ToolContractReading connect buildRelease.toolContractReading to mcpServer.toolContractReading;
        interface extensionBundle : ExtensionBundle connect buildRelease.extensionBundle to extensionHost.extensionBundle;
        interface diagramPageBundle : DiagramPageBundle connect buildRelease.diagramPageBundle to diagramWebview.diagramPageBundle;
        interface requirementsPageBundle : RequirementsPageBundle connect buildRelease.requirementsPageBundle to requirementsWebview.requirementsPageBundle;
        interface previewPageBundle : PreviewPageBundle connect buildRelease.previewPageBundle to markdownPreview.previewPageBundle;
        interface viewerPageBundle : ViewerPageBundle connect buildRelease.viewerPageBundle to webViewer.viewerPageBundle;
        interface binaryBuild : BinaryBuild connect buildRelease.binaryBuild to cli.binaryBuild;
        interface galleryPublishing : GalleryPublishing connect buildRelease.galleryPublishing to webViewer.galleryPublishing;
    }
}

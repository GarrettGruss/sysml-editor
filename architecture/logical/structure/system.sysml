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
    doc /* The structure of the SysML Editor: its subsystems and the interfaces between them. */

    #System part def SysMLEditor {
        doc /* The SysML Editor: a VS Code extension, a Rust language server and command line, and the agent and build tooling around them, for writing SysML v2 models as text, diagrams and requirements. */
        part rustCore : RustCore;
        part languageServer : LanguageServer;
        part cli : Cli;
        part sysmlPhysical : SysmlPhysical;
        part extensionHost : ExtensionHost;
        part diagramWebview : DiagramWebview;
        part requirementsWebview : RequirementsWebview;
        part markdownPreview : MarkdownPreview;
        part webViewer : WebViewer;
        part mcpServer : McpServer;
        part buildRelease : BuildRelease;

        port modelerWorkbench : ~ModelerWorkbenchPort;
        bind modelerWorkbench = extensionHost.modelerWorkbench;
        port galleryBrowsing : ~GalleryBrowsingPort;
        bind galleryBrowsing = webViewer.galleryBrowsing;
        port agentToolChannel : ~AgentToolChannelPort;
        bind agentToolChannel = mcpServer.agentToolChannel;
        port agentCommandLine : ~CommandLineInterfacePort;
        bind agentCommandLine = cli.agentCommandLine;
        port ciCommandLine : ~CommandLineInterfacePort;
        bind ciCommandLine = cli.ciCommandLine;
        port releaseControls : ~ReleaseControlsPort;
        bind releaseControls = buildRelease.releaseControls;
        port vsCodeExtensionApi : VsCodeExtensionApiPort;
        bind vsCodeExtensionApi = extensionHost.vsCodeExtensionApi;
        port markdownPreviewApi : MarkdownPreviewApiPort;
        bind markdownPreviewApi = markdownPreview.markdownPreviewApi;
        port fileAccessExtensionHost : WorkspaceFileAccessPort;
        bind fileAccessExtensionHost = extensionHost.fileAccessExtensionHost;
        port fileAccessLanguageServer : WorkspaceFileAccessPort;
        bind fileAccessLanguageServer = languageServer.fileAccessLanguageServer;
        port fileAccessCli : WorkspaceFileAccessPort;
        bind fileAccessCli = cli.fileAccessCli;
        port githubBuildRelease : GitHubServicesPort;
        bind githubBuildRelease = buildRelease.githubBuildRelease;
        port githubWebViewer : GitHubServicesPort;
        bind githubWebViewer = webViewer.githubWebViewer;

        interface cliCoreCalls : CliCoreCalls connect cli.cliCoreCalls to rustCore.cliCoreCalls;
        interface cliServerCalls : CliServerCalls connect cli.cliServerCalls to languageServer.cliServerCalls;
        interface cliPhysicalCalls : CliPhysicalCalls connect cli.cliPhysicalCalls to sysmlPhysical.cliPhysicalCalls;
        interface commandLineInvocation : CommandLineInvocation connect extensionHost.commandLineInvocation to cli.commandLineInvocation;
        interface bridgeCommandHosting : BridgeCommandHosting connect mcpServer.bridgeCommandHosting to cli.bridgeCommandHosting;
        interface serverCoreCalls : ServerCoreCalls connect languageServer.serverCoreCalls to rustCore.serverCoreCalls;
        interface serverPhysicalCalls : ServerPhysicalCalls connect languageServer.serverPhysicalCalls to sysmlPhysical.serverPhysicalCalls;
        interface physicalCoreCalls : PhysicalCoreCalls connect sysmlPhysical.physicalCoreCalls to rustCore.physicalCoreCalls;
        interface bridgeCoreCalls : BridgeCoreCalls connect mcpServer.bridgeCoreCalls to rustCore.bridgeCoreCalls;
        interface bridgePhysicalCalls : BridgePhysicalCalls connect mcpServer.bridgePhysicalCalls to sysmlPhysical.bridgePhysicalCalls;
        interface localSocketProtocol : LocalSocketProtocol connect mcpServer.localSocketProtocol to languageServer.localSocketProtocol;
        interface languageServerProtocol : LanguageServerProtocol connect extensionHost.languageServerProtocol to languageServer.languageServerProtocol;
        interface diagramPageMessages : DiagramPageMessages connect extensionHost.diagramPageMessages to diagramWebview.diagramPageMessages;
        interface requirementsPageMessages : RequirementsPageMessages connect extensionHost.requirementsPageMessages to requirementsWebview.requirementsPageMessages;
        interface previewDiagramResolution : PreviewDiagramResolution connect markdownPreview.previewDiagramResolution to extensionHost.previewDiagramResolution;
        interface viewerDataExport : ViewerDataExport connect webViewer.viewerDataExport to extensionHost.viewerDataExport;
        interface viewerPreviewResolution : ViewerPreviewResolution connect webViewer.viewerPreviewResolution to markdownPreview.viewerPreviewResolution;
        interface viewerDrawing : ViewerDrawing connect webViewer.viewerDrawing to diagramWebview.viewerDrawing;
        interface previewDrawing : PreviewDrawing connect markdownPreview.previewDrawing to diagramWebview.previewDrawing;
        interface webpageHelpers : WebpageHelpers connect requirementsWebview.webpageHelpers to diagramWebview.webpageHelpers;
        interface agentToolHosting : AgentToolHosting connect mcpServer.agentToolHosting to extensionHost.agentToolHosting;
        interface uiGestureContract : UiGestureContract connect mcpServer.uiGestureContract to diagramWebview.uiGestureContract;
        interface requirementsGestureContract : RequirementsGestureContract connect mcpServer.requirementsGestureContract to requirementsWebview.requirementsGestureContract;
        interface toolContractCheck : ToolContractCheck connect buildRelease.toolContractCheck to mcpServer.toolContractCheck;
        interface extensionBundle : ExtensionBundle connect buildRelease.extensionBundle to extensionHost.extensionBundle;
        interface diagramPageBundle : DiagramPageBundle connect buildRelease.diagramPageBundle to diagramWebview.diagramPageBundle;
        interface requirementsPageBundle : RequirementsPageBundle connect buildRelease.requirementsPageBundle to requirementsWebview.requirementsPageBundle;
        interface previewPageBundle : PreviewPageBundle connect buildRelease.previewPageBundle to markdownPreview.previewPageBundle;
        interface viewerPageBundle : ViewerPageBundle connect buildRelease.viewerPageBundle to webViewer.viewerPageBundle;
        interface binaryBuild : BinaryBuild connect buildRelease.binaryBuild to cli.binaryBuild;
        interface galleryPublishing : GalleryPublishing connect buildRelease.galleryPublishing to webViewer.galleryPublishing;
    }
}

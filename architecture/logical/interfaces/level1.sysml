package InterfacesL1 {
    private import Arch::*;
    doc /* The interfaces between the subsystems of the SysML Editor (level 1) and the items that cross them. One interface joins each pair of subsystems that interact; the detail of who inside each subsystem takes part is added below it. Interfaces marked with the protocol stereotype are realised at run time, not by a code dependency. */
    item def CoreRequest {
        doc /* A call into the Rust core: text or a model snapshot with the operation wanted (parse, validate, format, plan an edit) and its options. */
    }
    item def CoreResult {
        doc /* What the core returns: syntax trees, problem lists, formatted text or a plan of text edits. */
    }
    item def ToolCall {
        doc /* One agent tool call: the tool name and its JSON arguments. */
    }
    item def ToolResult {
        doc /* The JSON answer of a tool, with the edit plan when the tool wrote. */
    }
    item def ServerStartRequest {
        doc /* A request to run the language server inside another program, with its options. */
    }
    item def ModelDocuments {
        doc /* The element model of all documents of a workspace as the server states it. */
    }
    item def PhysicalRequest {
        doc /* A call to the physical model tool: extract, allocate or check, with the project and its settings. */
    }
    item def PhysicalReport {
        doc /* The findings and counts of a physical model operation. */
    }
    item def CommandArguments {
        doc /* The arguments of a sysml command as typed on the command line. */
    }
    item def Envelope {
        doc /* The result of a command as text or as the JSON envelope with its exit code. */
    }
    item def LspMessage {
        doc /* A request or notification of the language server protocol, standard or custom (sysml/*, model/*). */
    }
    item def LspReply {
        doc /* The answer to a language server request. */
    }
    item def DiagramViewModel {
        doc /* The plain-JSON description of what a diagram page draws: nodes, lines, lanes and style. */
    }
    item def DiagramIntent {
        doc /* A request from the diagram page: a layout edit, a model edit, a navigation or a selection. */
    }
    item def RequirementsViewModel {
        doc /* The tables and document the requirements page draws. */
    }
    item def RequirementsIntent {
        doc /* A request from the requirements page: an edit, a move, a link or a selection. */
    }
    item def DiagramLink {
        doc /* A link to a diagram file found in Markdown. */
    }
    item def ResolvedDiagram {
        doc /* A diagram document resolved against the workspace model, ready to be drawn. */
    }
    item def ViewerData {
        doc /* The files the gallery viewer reads for one case: manifest, diagrams and element details. */
    }
    item def DrawnDiagram {
        doc /* A diagram laid out and drawn as SVG. */
    }
    item def AnnouncementText {
        doc /* A short text for a screen reader or a tutor callout. */
    }
    item def UiGesture {
        doc /* A test gesture on the diagram or requirements page, driven by an agent or an integration test. */
    }
    item def ToolContract {
        doc /* The published list of agent tools with their schemas. */
    }
    item def ExtensionPackage {
        doc /* The bundled extension: host script, bridge script, web pages and the platform binary. */
    }
    item def WebBundle {
        doc /* A bundled web page script and its style sheet. */
    }
    item def ReleaseBinary {
        doc /* The built sysml binary of one platform. */
    }
    item def GalleryRequest {
        doc /* A request to build and publish the gallery of a version. */
    }
    item def GalleryPages {
        doc /* The published gallery pages, images and viewer data. */
    }

    port def CliCoreCallsPort {
        doc /* The calling end of the interface CliCoreCalls: what the caller sends and what it receives. */
        out item coreRequest : CoreRequest;
        in item coreResult : CoreResult;
    }
    interface def CliCoreCalls {
        doc /* The command line calls the core library to parse, check, format, plan edits and run tools. */
        end caller : CliCoreCallsPort;
        end provider : ~CliCoreCallsPort;
        flow of CoreRequest from caller.coreRequest to provider.coreRequest;
        flow of CoreResult from provider.coreResult to caller.coreResult;
    }

    port def CliServerCallsPort {
        doc /* The calling end of the interface CliServerCalls: what the caller sends and what it receives. */
        out item serverStartRequest : ServerStartRequest;
        in item modelDocuments : ModelDocuments;
    }
    interface def CliServerCalls {
        doc /* The command line runs the language server in its own process and builds the model documents of a folder without a running server. */
        end caller : CliServerCallsPort;
        end provider : ~CliServerCallsPort;
        flow of ServerStartRequest from caller.serverStartRequest to provider.serverStartRequest;
        flow of ModelDocuments from provider.modelDocuments to caller.modelDocuments;
    }

    port def CliPhysicalCallsPort {
        doc /* The calling end of the interface CliPhysicalCalls: what the caller sends and what it receives. */
        out item physicalRequest : PhysicalRequest;
        in item physicalReport : PhysicalReport;
    }
    interface def CliPhysicalCalls {
        doc /* The command line runs the physical model operations. */
        end caller : CliPhysicalCallsPort;
        end provider : ~CliPhysicalCallsPort;
        flow of PhysicalRequest from caller.physicalRequest to provider.physicalRequest;
        flow of PhysicalReport from provider.physicalReport to caller.physicalReport;
    }

    port def CommandLineInvocationPort {
        doc /* The calling end of the interface CommandLineInvocation: what the caller sends and what it receives. */
        out item commandArguments : CommandArguments;
        in item envelope : Envelope;
    }
    interface def CommandLineInvocation {
        doc /* The extension runs the bundled binary as a program, for example to initialise a project. */
        @Protocol;
        end caller : CommandLineInvocationPort;
        end provider : ~CommandLineInvocationPort;
        flow of CommandArguments from caller.commandArguments to provider.commandArguments;
        flow of Envelope from provider.envelope to caller.envelope;
    }

    port def BridgeCommandHostingPort {
        doc /* The calling end of the interface BridgeCommandHosting: what the caller sends and what it receives. */
        out item commandArguments : CommandArguments;
        in item envelope : Envelope;
    }
    interface def BridgeCommandHosting {
        doc /* The MCP bridge is a subcommand of the sysml binary and uses its argument parsing, envelope and server discovery. */
        end caller : BridgeCommandHostingPort;
        end provider : ~BridgeCommandHostingPort;
        flow of CommandArguments from caller.commandArguments to provider.commandArguments;
        flow of Envelope from provider.envelope to caller.envelope;
    }

    port def ServerCoreCallsPort {
        doc /* The calling end of the interface ServerCoreCalls: what the caller sends and what it receives. */
        out item coreRequest : CoreRequest;
        in item coreResult : CoreResult;
    }
    interface def ServerCoreCalls {
        doc /* The language server calls the core library for every model question and every edit plan. */
        end caller : ServerCoreCallsPort;
        end provider : ~ServerCoreCallsPort;
        flow of CoreRequest from caller.coreRequest to provider.coreRequest;
        flow of CoreResult from provider.coreResult to caller.coreResult;
    }

    port def ServerPhysicalCallsPort {
        doc /* The calling end of the interface ServerPhysicalCalls: what the caller sends and what it receives. */
        out item physicalRequest : PhysicalRequest;
        in item physicalReport : PhysicalReport;
    }
    interface def ServerPhysicalCalls {
        doc /* The language server calls the physical model tools for the agent tools it serves. */
        end caller : ServerPhysicalCallsPort;
        end provider : ~ServerPhysicalCallsPort;
        flow of PhysicalRequest from caller.physicalRequest to provider.physicalRequest;
        flow of PhysicalReport from provider.physicalReport to caller.physicalReport;
    }

    port def PhysicalCoreCallsPort {
        doc /* The calling end of the interface PhysicalCoreCalls: what the caller sends and what it receives. */
        out item coreRequest : CoreRequest;
        in item coreResult : CoreResult;
    }
    interface def PhysicalCoreCalls {
        doc /* The physical tool reads SysML files and element IDs through the core library. */
        end caller : PhysicalCoreCallsPort;
        end provider : ~PhysicalCoreCallsPort;
        flow of CoreRequest from caller.coreRequest to provider.coreRequest;
        flow of CoreResult from provider.coreResult to caller.coreResult;
    }

    port def BridgeCoreCallsPort {
        doc /* The calling end of the interface BridgeCoreCalls: what the caller sends and what it receives. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def BridgeCoreCalls {
        doc /* The bridge lists and runs agent tools of the core library when no editor is needed. */
        end caller : BridgeCoreCallsPort;
        end provider : ~BridgeCoreCallsPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def BridgePhysicalCallsPort {
        doc /* The calling end of the interface BridgePhysicalCalls: what the caller sends and what it receives. */
        out item physicalRequest : PhysicalRequest;
        in item physicalReport : PhysicalReport;
    }
    interface def BridgePhysicalCalls {
        doc /* The bridge runs the physical model tools. */
        end caller : BridgePhysicalCallsPort;
        end provider : ~BridgePhysicalCallsPort;
        flow of PhysicalRequest from caller.physicalRequest to provider.physicalRequest;
        flow of PhysicalReport from provider.physicalReport to caller.physicalReport;
    }

    port def LocalSocketProtocolPort {
        doc /* The calling end of the interface LocalSocketProtocol: what the caller sends and what it receives. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def LocalSocketProtocol {
        doc /* The bridge reaches the live server of a workspace on its local socket with framed JSON-RPC and so sees unsaved text. */
        @Protocol;
        end caller : LocalSocketProtocolPort;
        end provider : ~LocalSocketProtocolPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def LanguageServerProtocolPort {
        doc /* The calling end of the interface LanguageServerProtocol: what the caller sends and what it receives. */
        out item lspMessage : LspMessage;
        in item lspReply : LspReply;
    }
    interface def LanguageServerProtocol {
        doc /* The extension talks to the language server over standard input and output with the language server protocol and the custom sysml/* and model/* requests. */
        @Protocol;
        end caller : LanguageServerProtocolPort;
        end provider : ~LanguageServerProtocolPort;
        flow of LspMessage from caller.lspMessage to provider.lspMessage;
        flow of LspReply from provider.lspReply to caller.lspReply;
    }

    port def DiagramPageMessagesPort {
        doc /* The calling end of the interface DiagramPageMessages: what the caller sends and what it receives. */
        out item diagramViewModel : DiagramViewModel;
        in item diagramIntent : DiagramIntent;
    }
    interface def DiagramPageMessages {
        doc /* The host sends the diagram page its view model and the page sends back intents; the page never reads the model. */
        @Protocol;
        end caller : DiagramPageMessagesPort;
        end provider : ~DiagramPageMessagesPort;
        flow of DiagramViewModel from caller.diagramViewModel to provider.diagramViewModel;
        flow of DiagramIntent from provider.diagramIntent to caller.diagramIntent;
    }

    port def RequirementsPageMessagesPort {
        doc /* The calling end of the interface RequirementsPageMessages: what the caller sends and what it receives. */
        out item requirementsViewModel : RequirementsViewModel;
        in item requirementsIntent : RequirementsIntent;
    }
    interface def RequirementsPageMessages {
        doc /* The host sends the requirements page its tables and document and the page sends back intents. */
        @Protocol;
        end caller : RequirementsPageMessagesPort;
        end provider : ~RequirementsPageMessagesPort;
        flow of RequirementsViewModel from caller.requirementsViewModel to provider.requirementsViewModel;
        flow of RequirementsIntent from provider.requirementsIntent to caller.requirementsIntent;
    }

    port def PreviewDiagramResolutionPort {
        doc /* The calling end of the interface PreviewDiagramResolution: what the caller sends and what it receives. */
        out item diagramLink : DiagramLink;
        in item resolvedDiagram : ResolvedDiagram;
    }
    interface def PreviewDiagramResolution {
        doc /* The Markdown preview asks the host's diagram code to resolve a linked diagram against the model, and the host registers the preview plugin. */
        end caller : PreviewDiagramResolutionPort;
        end provider : ~PreviewDiagramResolutionPort;
        flow of DiagramLink from caller.diagramLink to provider.diagramLink;
        flow of ResolvedDiagram from provider.resolvedDiagram to caller.resolvedDiagram;
    }

    port def ViewerDataExportPort {
        doc /* The calling end of the interface ViewerDataExport: what the caller sends and what it receives. */
        out item modelDocuments : ModelDocuments;
        in item viewerData : ViewerData;
    }
    interface def ViewerDataExport {
        doc /* The gallery scripts read the model through the host's index and diagram code and write the viewer data. */
        end caller : ViewerDataExportPort;
        end provider : ~ViewerDataExportPort;
        flow of ModelDocuments from caller.modelDocuments to provider.modelDocuments;
        flow of ViewerData from provider.viewerData to caller.viewerData;
    }

    port def ViewerPreviewResolutionPort {
        doc /* The calling end of the interface ViewerPreviewResolution: what the caller sends and what it receives. */
        out item diagramLink : DiagramLink;
        in item resolvedDiagram : ResolvedDiagram;
    }
    interface def ViewerPreviewResolution {
        doc /* The gallery scripts reuse the preview's diagram resolution. */
        end caller : ViewerPreviewResolutionPort;
        end provider : ~ViewerPreviewResolutionPort;
        flow of DiagramLink from caller.diagramLink to provider.diagramLink;
        flow of ResolvedDiagram from provider.resolvedDiagram to caller.resolvedDiagram;
    }

    port def ViewerDrawingPort {
        doc /* The calling end of the interface ViewerDrawing: what the caller sends and what it receives. */
        out item diagramViewModel : DiagramViewModel;
        in item drawnDiagram : DrawnDiagram;
    }
    interface def ViewerDrawing {
        doc /* The viewer page uses the diagram page's layout and drawing code without VS Code. */
        end caller : ViewerDrawingPort;
        end provider : ~ViewerDrawingPort;
        flow of DiagramViewModel from caller.diagramViewModel to provider.diagramViewModel;
        flow of DrawnDiagram from provider.drawnDiagram to caller.drawnDiagram;
    }

    port def PreviewDrawingPort {
        doc /* The calling end of the interface PreviewDrawing: what the caller sends and what it receives. */
        out item diagramViewModel : DiagramViewModel;
        in item drawnDiagram : DrawnDiagram;
    }
    interface def PreviewDrawing {
        doc /* The preview script uses the diagram page's layout and drawing code. */
        end caller : PreviewDrawingPort;
        end provider : ~PreviewDrawingPort;
        flow of DiagramViewModel from caller.diagramViewModel to provider.diagramViewModel;
        flow of DrawnDiagram from provider.drawnDiagram to caller.drawnDiagram;
    }

    port def WebpageHelpersPort {
        doc /* The calling end of the interface WebpageHelpers: what the caller sends and what it receives. */
        out item announcementText : AnnouncementText;
    }
    interface def WebpageHelpers {
        doc /* The requirements page uses the helpers the diagram page shares: live region and tutor highlight. */
        end caller : WebpageHelpersPort;
        end provider : ~WebpageHelpersPort;
        flow of AnnouncementText from caller.announcementText to provider.announcementText;
    }

    port def AgentToolHostingPort {
        doc /* The calling end of the interface AgentToolHosting: what the caller sends and what it receives. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def AgentToolHosting {
        doc /* The hosted MCP server and the tool layer call the host's model service, diagram service, client and editor state to answer tools. */
        end caller : AgentToolHostingPort;
        end provider : ~AgentToolHostingPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def UiGestureContractPort {
        doc /* The calling end of the interface UiGestureContract: what the caller sends and what it receives. */
        out item uiGesture : UiGesture;
    }
    interface def UiGestureContract {
        doc /* The agent UI driver and the UI tools use the test gestures that a page defines. */
        end caller : UiGestureContractPort;
        end provider : ~UiGestureContractPort;
        flow of UiGesture from caller.uiGesture to provider.uiGesture;
    }

    port def RequirementsGestureContractPort {
        doc /* The calling end of the interface RequirementsGestureContract: what the caller sends and what it receives. */
        out item uiGesture : UiGesture;
    }
    interface def RequirementsGestureContract {
        doc /* The agent UI driver uses the requirements page's messages. */
        end caller : RequirementsGestureContractPort;
        end provider : ~RequirementsGestureContractPort;
        flow of UiGesture from caller.uiGesture to provider.uiGesture;
    }

    port def ToolContractCheckPort {
        doc /* The calling end of the interface ToolContractCheck: what the caller sends and what it receives. */
        in item toolContract : ToolContract;
    }
    interface def ToolContractCheck {
        doc /* The build generates the manifest from the tool contract. */
        end caller : ToolContractCheckPort;
        end provider : ~ToolContractCheckPort;
        flow of ToolContract from provider.toolContract to caller.toolContract;
    }

    port def ExtensionBundlePort {
        doc /* The calling end of the interface ExtensionBundle: what the caller sends and what it receives. */
        in item extensionPackage : ExtensionPackage;
    }
    interface def ExtensionBundle {
        doc /* The build bundles the extension host script and the package that VS Code installs. */
        @Protocol;
        end caller : ExtensionBundlePort;
        end provider : ~ExtensionBundlePort;
        flow of ExtensionPackage from provider.extensionPackage to caller.extensionPackage;
    }

    port def DiagramPageBundlePort {
        doc /* The calling end of the interface DiagramPageBundle: what the caller sends and what it receives. */
        in item webBundle : WebBundle;
    }
    interface def DiagramPageBundle {
        doc /* The build bundles the diagram page. */
        @Protocol;
        end caller : DiagramPageBundlePort;
        end provider : ~DiagramPageBundlePort;
        flow of WebBundle from provider.webBundle to caller.webBundle;
    }

    port def RequirementsPageBundlePort {
        doc /* The calling end of the interface RequirementsPageBundle: what the caller sends and what it receives. */
        in item webBundle : WebBundle;
    }
    interface def RequirementsPageBundle {
        doc /* The build bundles the requirements page. */
        @Protocol;
        end caller : RequirementsPageBundlePort;
        end provider : ~RequirementsPageBundlePort;
        flow of WebBundle from provider.webBundle to caller.webBundle;
    }

    port def PreviewPageBundlePort {
        doc /* The calling end of the interface PreviewPageBundle: what the caller sends and what it receives. */
        in item webBundle : WebBundle;
    }
    interface def PreviewPageBundle {
        doc /* The build bundles the preview script. */
        @Protocol;
        end caller : PreviewPageBundlePort;
        end provider : ~PreviewPageBundlePort;
        flow of WebBundle from provider.webBundle to caller.webBundle;
    }

    port def ViewerPageBundlePort {
        doc /* The calling end of the interface ViewerPageBundle: what the caller sends and what it receives. */
        in item webBundle : WebBundle;
    }
    interface def ViewerPageBundle {
        doc /* The build bundles the viewer page. */
        @Protocol;
        end caller : ViewerPageBundlePort;
        end provider : ~ViewerPageBundlePort;
        flow of WebBundle from provider.webBundle to caller.webBundle;
    }

    port def BinaryBuildPort {
        doc /* The calling end of the interface BinaryBuild: what the caller sends and what it receives. */
        in item releaseBinary : ReleaseBinary;
    }
    interface def BinaryBuild {
        doc /* The build compiles the sysml binary, which holds the core, the server, the physical tool and the bridge, and packages it per platform. */
        @Protocol;
        end caller : BinaryBuildPort;
        end provider : ~BinaryBuildPort;
        flow of ReleaseBinary from provider.releaseBinary to caller.releaseBinary;
    }

    port def GalleryPublishingPort {
        doc /* The calling end of the interface GalleryPublishing: what the caller sends and what it receives. */
        out item galleryRequest : GalleryRequest;
        in item galleryPages : GalleryPages;
    }
    interface def GalleryPublishing {
        doc /* The release workflow runs the gallery scripts and publishes their pages. */
        @Protocol;
        end caller : GalleryPublishingPort;
        end provider : ~GalleryPublishingPort;
        flow of GalleryRequest from caller.galleryRequest to provider.galleryRequest;
        flow of GalleryPages from provider.galleryPages to caller.galleryPages;
    }
}

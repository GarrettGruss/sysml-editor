package InterfacesL1 {
    private import Arch::*;
    doc /* The interfaces between the subsystems of the SysML Editor (level 1) and the items that pass through them. One interface joins each pair of subsystems that interact; the detail of who inside each subsystem takes part is written below it. An interface marked with the protocol stereotype is realised at run time (a started program, a message, a socket, a build step); where the two sides also share code, the interface says so. An interface without the stereotype is realised by code dependencies. In each interface the caller is the end that starts the exchange. */
    item def CoreRequest {
        doc /* A call into the core library: text or a model snapshot together with the operation wanted (parse, check, format, plan an edit) and its options. */
    }
    item def CoreResult {
        doc /* What the core library returns: a syntax tree, a list of problems, formatted text or a plan of text edits. */
    }
    item def ToolCall {
        doc /* One call of an agent tool: the tool name and its arguments as JSON. */
    }
    item def ToolResult {
        doc /* The JSON answer of an agent tool, with the plan of text edits when the tool changed the model. */
    }
    item def ServerStartRequest {
        doc /* A request to run the language server inside the sysml program (the command sysml server), with its options. */
    }
    item def ServerListening {
        doc /* The language server's announcement, back to the program that started it, that it is listening: the address of its socket and the discovery record that it wrote so that clients can find it. */
    }
    item def EditorContext {
        doc /* What the extension host tells the agent server about the editor: the user's current selection, the file and views that are open, and the diagram or requirements editor in front. */
    }
    item def GuideTexts {
        doc /* The texts of the agent guides (the files of src/skills): how an agent should work with this editor. */
    }
    item def ModelDocuments {
        doc /* The model of a project folder as a list: every element of every file with its name, kind, owner and relationships. It is what the language server answers to model/documents and what sysml model documents prints. */
    }
    item def PhysicalRequest {
        doc /* A call of the physical tool: read the source code into a model of its modules and dependencies, record which code realises a logical element, or check that the three still agree. */
    }
    item def PhysicalReport {
        doc /* What the physical tool found and counted: the modules, the recorded links to code and the differences between the logical model and the code. */
    }
    item def CommandArguments {
        doc /* The words typed after sysml on a command line: the command, its arguments and its options. */
    }
    item def Envelope {
        doc /* The answer of one sysml command, as plain text or as JSON with the same content: the result or the problems found, and a numeric exit code that a script can test. */
    }
    item def LspMessage {
        doc /* A request or notification that the extension host starts, in the language server protocol: a standard one that editors speak or a custom sysml/* or model/* message of this editor. */
    }
    item def LspReply {
        doc /* The language server's answer to a request that the extension host sent. */
    }
    item def LspServerMessage {
        doc /* A request or notification that the language server starts on its own: new problems to show, a changed model, a plan of text edits to apply, a registration of capabilities, or a request to run a tool that needs the editor. */
    }
    item def LspClientAnswer {
        doc /* The extension host's answer to a request that the language server started, for example whether a plan of edits was applied. */
    }
    item def DiagramToDraw {
        doc /* The plain description of what a diagram page draws: its nodes, lines, lanes and style, with no reference to the model behind them. */
    }
    item def DiagramIntent {
        doc /* What the user asked for on the diagram page, sent to the extension host: a change of layout, a change of the model, a move to another diagram or a selection. */
    }
    item def RequirementsViewModel {
        doc /* The tables and the document that the requirements page draws. */
    }
    item def RequirementsIntent {
        doc /* What the user asked for on the requirements page: an edit, a move, a new link or a selection. */
    }
    item def DiagramLink {
        doc /* A link to a .sysmld diagram file that was found in a Markdown document. */
    }
    item def ModelIndex {
        doc /* A read-only copy of the model, held in memory by the extension host and kept in step with the language server, in which names and relationships are looked up. */
    }
    item def ResolvedDiagram {
        doc /* A diagram file whose names have been matched with the elements of the model, so that it can be laid out and drawn. */
    }
    item def ViewerCaseFiles {
        doc /* The files the gallery viewer reads for one case: the list of its diagrams, each diagram as a view model, and the details of each element. */
    }
    item def DrawnDiagram {
        doc /* A diagram laid out and drawn as an SVG picture. */
    }
    item def AnnouncementText {
        doc /* A short text for a screen reader to speak, for example what a key press just did. */
    }
    item def TutorCallout {
        doc /* A dimmed highlight over one element of a page with a short explaining text beside it, used by the tutor. */
    }
    item def UiGesture {
        doc /* One test gesture for a page: a click, a drag, a key, a request for a measurement or for a picture. An agent or an integration test sends it. */
    }
    item def UiGestureResult {
        doc /* The page's answer to a test gesture: that it was done, what moved, measured sizes, a picture of the page, or an error. */
    }
    item def ToolContract {
        doc /* The published list of agent tools with their inputs and outputs (schemas/mcp-tools.schema.json). */
    }
    item def BundleSource {
        doc /* The source files a bundling step starts from: the entry script of the extension host, of the bridge or of a page, its style sheet and the files they import. */
    }
    item def BinarySource {
        doc /* The Rust crates that are compiled into the single sysml program (core library, language server, physical tool, bridge and command line). */
    }
    item def GalleryRequest {
        doc /* A request to build the pages of the gallery from the acceptance results in the repository. */
    }
    item def GalleryPages {
        doc /* The built pages of the gallery: its index, the reports and documents, the images and the viewer data. */
    }

    port def CliCoreCallsPort {
        doc /* The command line's end: it starts every call by sending a request and receives the result. */
        out item coreRequest : CoreRequest;
        in item coreResult : CoreResult;
    }
    interface def CliCoreCalls {
        doc /* The command line asks the core library to parse, check, format, plan edits and run model tools, and prints what it gets back. */
        end caller : CliCoreCallsPort;
        end provider : ~CliCoreCallsPort;
        flow of CoreRequest from caller.coreRequest to provider.coreRequest;
        flow of CoreResult from provider.coreResult to caller.coreResult;
    }

    port def CliServerCallsPort {
        doc /* The command line's end: it starts a call either to run the server, which tells it when it is listening, or to list the model documents of a folder, and receives the documents. */
        out item serverStartRequest : ServerStartRequest;
        in item serverListening : ServerListening;
        in item modelDocuments : ModelDocuments;
    }
    interface def CliServerCalls {
        doc /* The command line runs the language server inside its own program (sysml server) and lists the model of a project folder without a running server. */
        end caller : CliServerCallsPort;
        end provider : ~CliServerCallsPort;
        flow of ServerStartRequest from caller.serverStartRequest to provider.serverStartRequest;
        flow of ServerListening from provider.serverListening to caller.serverListening;
        flow of ModelDocuments from provider.modelDocuments to caller.modelDocuments;
    }

    port def CliPhysicalCallsPort {
        doc /* The command line's end: it starts a call with a request for one physical operation and receives the report. */
        out item physicalRequest : PhysicalRequest;
        in item physicalReport : PhysicalReport;
    }
    interface def CliPhysicalCalls {
        doc /* The command line runs the physical tool for sysml physical extract, allocate and check. */
        end caller : CliPhysicalCallsPort;
        end provider : ~CliPhysicalCallsPort;
        flow of PhysicalRequest from caller.physicalRequest to provider.physicalRequest;
        flow of PhysicalReport from provider.physicalReport to caller.physicalReport;
    }

    port def CommandLineInvocationPort {
        doc /* The calling program's end: it starts the command by passing the arguments and reads the envelope that comes back. */
        out item commandArguments : CommandArguments;
        in item envelope : Envelope;
    }
    interface def CommandLineInvocation {
        doc /* A program of this system starts the sysml program with arguments and reads its answer and exit code: the extension host (for example to create a project), the build and release workflows (validate, check, physical check) and the gallery scripts (model documents). */
        @Protocol;
        end caller : CommandLineInvocationPort;
        end provider : ~CommandLineInvocationPort;
        flow of CommandArguments from caller.commandArguments to provider.commandArguments;
        flow of Envelope from provider.envelope to caller.envelope;
    }

    port def BridgeCommandHostingPort {
        doc /* The command line's end: it starts a bridge subcommand or forwards a tool call, and receives the envelope or the tool result. */
        out item commandArguments : CommandArguments;
        in item envelope : Envelope;
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def BridgeCommandHosting {
        doc /* The command line starts the bridge's subcommands (sysml mcp, sysml mcp install, sysml mcp status) and sends the tool calls of query, validate, check, apply and the diagram commands to the live language server through the bridge's code, so the command line reaches a running server through the McpServer subsystem. In the other direction the bridge's file uses the command line's argument parsing, envelope and server discovery code. */
        end caller : BridgeCommandHostingPort;
        end provider : ~BridgeCommandHostingPort;
        flow of CommandArguments from caller.commandArguments to provider.commandArguments;
        flow of Envelope from provider.envelope to caller.envelope;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def ServerCoreCallsPort {
        doc /* The language server's end: it starts each call by sending a request and receives the result. */
        out item coreRequest : CoreRequest;
        in item coreResult : CoreResult;
    }
    interface def ServerCoreCalls {
        doc /* The language server asks the core library every model question and every edit plan. */
        end caller : ServerCoreCallsPort;
        end provider : ~ServerCoreCallsPort;
        flow of CoreRequest from caller.coreRequest to provider.coreRequest;
        flow of CoreResult from provider.coreResult to caller.coreResult;
    }

    port def ServerPhysicalCallsPort {
        doc /* The language server's end: it starts a call with a physical request and receives the report. */
        out item physicalRequest : PhysicalRequest;
        in item physicalReport : PhysicalReport;
    }
    interface def ServerPhysicalCalls {
        doc /* The language server runs the physical tool when an agent tool asks for the physical model. */
        end caller : ServerPhysicalCallsPort;
        end provider : ~ServerPhysicalCallsPort;
        flow of PhysicalRequest from caller.physicalRequest to provider.physicalRequest;
        flow of PhysicalReport from provider.physicalReport to caller.physicalReport;
    }

    port def PhysicalCoreCallsPort {
        doc /* The physical tool's end: it starts each call by asking for files or IDs and receives the result. */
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
        doc /* The bridge's end: it starts a tool call and receives the tool result. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def BridgeCoreCalls {
        doc /* When no editor is running, the bridge lists and runs the agent tools of the core library itself. */
        end caller : BridgeCoreCallsPort;
        end provider : ~BridgeCoreCallsPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def BridgePhysicalCallsPort {
        doc /* The bridge's end: it starts a call with a physical request and receives the report. */
        out item physicalRequest : PhysicalRequest;
        in item physicalReport : PhysicalReport;
    }
    interface def BridgePhysicalCalls {
        doc /* The bridge runs the physical tools for an agent. */
        end caller : BridgePhysicalCallsPort;
        end provider : ~BridgePhysicalCallsPort;
        flow of PhysicalRequest from caller.physicalRequest to provider.physicalRequest;
        flow of PhysicalReport from provider.physicalReport to caller.physicalReport;
    }

    port def LocalSocketProtocolPort {
        doc /* The bridge's end: it opens the connection and sends each tool call, then reads the result. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def LocalSocketProtocol {
        doc /* The bridge reaches the live language server of a workspace on its local socket with framed JSON-RPC messages, and so sees text that is not yet saved. The bridge's Rust program is compiled into the same binary as the server and uses the server's socket and discovery code directly. */
        @Protocol;
        end caller : LocalSocketProtocolPort;
        end provider : ~LocalSocketProtocolPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def LanguageServerProtocolPort {
        doc /* The extension host's end: it starts the server and sends each request or notification, receives the replies, and also receives what the server starts and answers it. */
        out item lspMessage : LspMessage;
        in item lspReply : LspReply;
        in item lspServerMessage : LspServerMessage;
        out item lspClientAnswer : LspClientAnswer;
    }
    interface def LanguageServerProtocol {
        doc /* The extension host starts the language server and talks to it over standard input and output with the language server protocol and the custom sysml/* and model/* messages. Both sides start messages: the host asks questions and sends the editor's text changes, and the server on its own publishes problems, reports model changes, asks the host to apply a plan of edits and asks it to run tools that need the editor. */
        @Protocol;
        end caller : LanguageServerProtocolPort;
        end provider : ~LanguageServerProtocolPort;
        flow of LspMessage from caller.lspMessage to provider.lspMessage;
        flow of LspReply from provider.lspReply to caller.lspReply;
        flow of LspServerMessage from provider.lspServerMessage to caller.lspServerMessage;
        flow of LspClientAnswer from caller.lspClientAnswer to provider.lspClientAnswer;
    }

    port def DiagramPageMessagesPort {
        doc /* The extension host's end: it sends the view model when a diagram opens or changes and receives the user's intents. */
        out item diagramToDraw : DiagramToDraw;
        in item diagramIntent : DiagramIntent;
    }
    interface def DiagramPageMessages {
        doc /* The extension host sends the diagram page what to draw and the page sends back what the user asked for, as messages; the page never reads the model itself. The two sides also share code: the host imports the page's route-edit module to adjust a route, and the page imports the host's route-fit and lane-plan modules and its view-model definitions, so that both compute routes and lanes alike. */
        @Protocol;
        end caller : DiagramPageMessagesPort;
        end provider : ~DiagramPageMessagesPort;
        flow of DiagramToDraw from caller.diagramToDraw to provider.diagramToDraw;
        flow of DiagramIntent from provider.diagramIntent to caller.diagramIntent;
    }

    port def RequirementsPageMessagesPort {
        doc /* The extension host's end: it sends the view model when the requirements change and receives the user's intents. */
        out item requirementsViewModel : RequirementsViewModel;
        in item requirementsIntent : RequirementsIntent;
    }
    interface def RequirementsPageMessages {
        doc /* The extension host sends the requirements page its tables and document and the page sends back what the user asked for, as messages. The two sides share the message and view-model definitions (protocol.ts, matrix-shape.ts, configurations-shape.ts), which belong to the page's side. */
        @Protocol;
        end caller : RequirementsPageMessagesPort;
        end provider : ~RequirementsPageMessagesPort;
        flow of RequirementsViewModel from caller.requirementsViewModel to provider.requirementsViewModel;
        flow of RequirementsIntent from provider.requirementsIntent to caller.requirementsIntent;
    }

    port def PreviewDiagramResolutionPort {
        doc /* The preview's end: it starts each lookup with a diagram link, reads the model copy and receives the diagram ready to draw. */
        out item diagramLink : DiagramLink;
        in item modelIndex : ModelIndex;
        in item resolvedDiagram : ResolvedDiagram;
    }
    interface def PreviewDiagramResolution {
        doc /* The Markdown preview finds a diagram file and matches its names with the model by reusing the extension host's diagram code and reading its model copy; the extension host creates the preview with that copy and hands VS Code its plugin. */
        end caller : PreviewDiagramResolutionPort;
        end provider : ~PreviewDiagramResolutionPort;
        flow of DiagramLink from caller.diagramLink to provider.diagramLink;
        flow of ModelIndex from provider.modelIndex to caller.modelIndex;
        flow of ResolvedDiagram from provider.resolvedDiagram to caller.resolvedDiagram;
    }

    port def ViewerModelReadingPort {
        doc /* The gallery script's end: it starts the work by handing over the model documents and receives the index and the diagram view models. */
        out item modelDocuments : ModelDocuments;
        in item modelIndex : ModelIndex;
        in item diagramToDraw : DiagramToDraw;
    }
    interface def ViewerModelReading {
        doc /* The gallery scripts turn the model documents of a case into the diagrams and element details that the viewer shows, by reusing the extension host's model index and diagram code; the viewer page imports the shape of the diagram view model from the same code. */
        end caller : ViewerModelReadingPort;
        end provider : ~ViewerModelReadingPort;
        flow of ModelDocuments from caller.modelDocuments to provider.modelDocuments;
        flow of ModelIndex from provider.modelIndex to caller.modelIndex;
        flow of DiagramToDraw from provider.diagramToDraw to caller.diagramToDraw;
    }

    port def ViewerPreviewResolutionPort {
        doc /* The gallery script's end: it starts each lookup with a diagram link and receives the diagram ready to draw. */
        out item diagramLink : DiagramLink;
        in item resolvedDiagram : ResolvedDiagram;
    }
    interface def ViewerPreviewResolution {
        doc /* The gallery scripts reuse the Markdown preview's code that finds and resolves a linked diagram. */
        end caller : ViewerPreviewResolutionPort;
        end provider : ~ViewerPreviewResolutionPort;
        flow of DiagramLink from caller.diagramLink to provider.diagramLink;
        flow of ResolvedDiagram from provider.resolvedDiagram to caller.resolvedDiagram;
    }

    port def ViewerDrawingPort {
        doc /* The viewer page's end: it calls the drawing code with a view model and receives the drawn diagram. */
        out item diagramToDraw : DiagramToDraw;
        in item drawnDiagram : DrawnDiagram;
    }
    interface def ViewerDrawing {
        doc /* The viewer page lays out and draws diagrams with the diagram page's code, in a browser without VS Code. */
        end caller : ViewerDrawingPort;
        end provider : ~ViewerDrawingPort;
        flow of DiagramToDraw from caller.diagramToDraw to provider.diagramToDraw;
        flow of DrawnDiagram from provider.drawnDiagram to caller.drawnDiagram;
    }

    port def PreviewDrawingPort {
        doc /* The preview script's end: it calls the drawing code with a view model and receives the drawn diagram. */
        out item diagramToDraw : DiagramToDraw;
        in item drawnDiagram : DrawnDiagram;
    }
    interface def PreviewDrawing {
        doc /* The preview script in the Markdown preview lays out and draws diagrams with the diagram page's code. */
        end caller : PreviewDrawingPort;
        end provider : ~PreviewDrawingPort;
        flow of DiagramToDraw from caller.diagramToDraw to provider.diagramToDraw;
        flow of DrawnDiagram from provider.drawnDiagram to caller.drawnDiagram;
    }

    port def WebpageHelpersPort {
        doc /* The requirements page's end: it calls a helper with a text or a callout; nothing comes back. */
        out item announcementText : AnnouncementText;
        out item tutorCallout : TutorCallout;
    }
    interface def WebpageHelpers {
        doc /* The requirements page uses two helpers that the diagram page also uses: the live region that speaks an announcement and the tutor's highlight with its callout. */
        end caller : WebpageHelpersPort;
        end provider : ~WebpageHelpersPort;
        flow of AnnouncementText from caller.announcementText to provider.announcementText;
        flow of TutorCallout from caller.tutorCallout to provider.tutorCallout;
    }

    port def AgentToolHostingPort {
        doc /* The tool layer's end: it starts each call with the agent's tool call or test gesture and receives the result from the host's services; it also receives the editor context that the host reports (the user's selection and open views). */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
        out item uiGesture : UiGesture;
        in item uiGestureResult : UiGestureResult;
        in item editorContext : EditorContext;
    }
    interface def AgentToolHosting {
        doc /* The tool layer and the MCP server that run inside the extension host answer agent tool calls with the host's model service, diagram service, client and editor state; the UI driver also asks the diagram editor and the requirements editor of the host to send a test gesture to their page and gets the page's answer back, and asks the model reader which projects declare a package (to refuse a package name that more than one declares), and the host tells the tool layer the user's selection and the open views so that agent tools can read them. The host also creates the agent server (its activation starts the MCP server, the agent integration and the UI driver and wires the router), and every command of the extension registers through registerCommand in src/command-events.ts, which belongs to the UI driver, so that the driver sees which commands run. */
        end caller : AgentToolHostingPort;
        end provider : ~AgentToolHostingPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
        flow of UiGesture from caller.uiGesture to provider.uiGesture;
        flow of UiGestureResult from provider.uiGestureResult to caller.uiGestureResult;
        flow of EditorContext from provider.editorContext to caller.editorContext;
    }

    port def UiGestureContractPort {
        doc /* The UI driver's end: the gesture and result definitions that it uses. */
        out item uiGesture : UiGesture;
        in item uiGestureResult : UiGestureResult;
    }
    interface def UiGestureContract {
        doc /* The UI driver and the diagram page agree on the same definitions of the test gestures and of the answers (ui-gestures.ts), which is the code they share. The driver never reaches the page itself: it calls the diagram editor in the extension host (AgentToolHosting), which posts the gesture to the page (DiagramPageMessages). */
        end caller : UiGestureContractPort;
        end provider : ~UiGestureContractPort;
        flow of UiGesture from caller.uiGesture to provider.uiGesture;
        flow of UiGestureResult from provider.uiGestureResult to caller.uiGestureResult;
    }

    port def RequirementsGestureContractPort {
        doc /* The UI driver's end: the gesture and result definitions that it uses. */
        out item uiGesture : UiGesture;
        in item uiGestureResult : UiGestureResult;
    }
    interface def RequirementsGestureContract {
        doc /* The UI driver and the requirements page agree on the same definitions of the test gestures and of the answers (protocol.ts, ui-gestures.ts), which is the code they share. The driver never reaches the page itself: it calls the requirements editor in the extension host (AgentToolHosting), which posts the gesture to the page (RequirementsPageMessages). */
        end caller : RequirementsGestureContractPort;
        end provider : ~RequirementsGestureContractPort;
        flow of UiGesture from caller.uiGesture to provider.uiGesture;
        flow of UiGestureResult from provider.uiGestureResult to caller.uiGestureResult;
    }

    port def AgentGuideEmbeddingPort {
        doc /* The embedding end (the core library or the command line): it takes the guide texts when it is compiled; it sends nothing. */
        in item guideTexts : GuideTexts;
    }
    interface def AgentGuideEmbedding {
        doc /* The agent guides that the McpServer subsystem keeps (the skill files in src/skills) are compiled into the core library, which serves them in the tool sysml_guide, and into the command line, which installs them with sysml skills. No code imports them; the build embeds the files. */
        @Protocol;
        end caller : AgentGuideEmbeddingPort;
        end provider : ~AgentGuideEmbeddingPort;
        flow of GuideTexts from provider.guideTexts to caller.guideTexts;
    }

    port def ToolContractReadingPort {
        doc /* The build's end: it reads the tool contract; it sends nothing. */
        in item toolContract : ToolContract;
    }
    interface def ToolContractReading {
        doc /* The build reads the published list of agent tools and generates from it the tool entries of the extension manifest (package.json). */
        end caller : ToolContractReadingPort;
        end provider : ~ToolContractReadingPort;
        flow of ToolContract from provider.toolContract to caller.toolContract;
    }

    port def ExtensionBundlePort {
        doc /* The build's end: it takes the sources of the extension and starts the bundling step. */
        in item bundleSource : BundleSource;
    }
    interface def ExtensionBundle {
        doc /* The build bundles the extension host script and the bridge script, copies the standard library, skills and resources next to them, and so makes the files that VS Code loads. */
        @Protocol;
        end caller : ExtensionBundlePort;
        end provider : ~ExtensionBundlePort;
        flow of BundleSource from provider.bundleSource to caller.bundleSource;
    }

    port def DiagramPageBundlePort {
        doc /* The build's end: it takes the page's source and starts the bundling step. */
        in item bundleSource : BundleSource;
    }
    interface def DiagramPageBundle {
        doc /* The build bundles the diagram page into one script and one style sheet that the extension host loads into a webview. */
        @Protocol;
        end caller : DiagramPageBundlePort;
        end provider : ~DiagramPageBundlePort;
        flow of BundleSource from provider.bundleSource to caller.bundleSource;
    }

    port def RequirementsPageBundlePort {
        doc /* The build's end: it takes the page's source and starts the bundling step. */
        in item bundleSource : BundleSource;
    }
    interface def RequirementsPageBundle {
        doc /* The build bundles the requirements page into one script and one style sheet. */
        @Protocol;
        end caller : RequirementsPageBundlePort;
        end provider : ~RequirementsPageBundlePort;
        flow of BundleSource from provider.bundleSource to caller.bundleSource;
    }

    port def PreviewPageBundlePort {
        doc /* The build's end: it takes the script's source and starts the bundling step. */
        in item bundleSource : BundleSource;
    }
    interface def PreviewPageBundle {
        doc /* The build bundles the preview script and its style sheet for the Markdown preview. */
        @Protocol;
        end caller : PreviewPageBundlePort;
        end provider : ~PreviewPageBundlePort;
        flow of BundleSource from provider.bundleSource to caller.bundleSource;
    }

    port def ViewerPageBundlePort {
        doc /* The build's end: it takes the page's source and starts the bundling step. */
        in item bundleSource : BundleSource;
    }
    interface def ViewerPageBundle {
        doc /* The build bundles the viewer page for the gallery, so that it runs in a browser. The bundler also imports the gallery's folder name from the gallery scripts (gallery-lib.ts). */
        @Protocol;
        end caller : ViewerPageBundlePort;
        end provider : ~ViewerPageBundlePort;
        flow of BundleSource from provider.bundleSource to caller.bundleSource;
    }

    port def BinaryBuildPort {
        doc /* The build's end: it takes the Rust sources and starts the compile step. */
        in item binarySource : BinarySource;
    }
    interface def BinaryBuild {
        doc /* The build compiles the Rust crates into the sysml program for each platform; that program holds the core library, the language server, the physical tool, the bridge and the command line. */
        @Protocol;
        end caller : BinaryBuildPort;
        end provider : ~BinaryBuildPort;
        flow of BinarySource from provider.binarySource to caller.binarySource;
    }

    port def GalleryPublishingPort {
        doc /* The workflow's end: it starts the build with a request and receives the built pages. */
        out item galleryRequest : GalleryRequest;
        in item galleryPages : GalleryPages;
    }
    interface def GalleryPublishing {
        doc /* The release workflow runs the gallery scripts to build the gallery pages from the acceptance results in the repository and publishes them. */
        @Protocol;
        end caller : GalleryPublishingPort;
        end provider : ~GalleryPublishingPort;
        flow of GalleryRequest from caller.galleryRequest to provider.galleryRequest;
        flow of GalleryPages from provider.galleryPages to caller.galleryPages;
    }
}

package McpServerStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerMcpServer::*;
    private import FnMcpServer::*;
    doc /* The parts of McpServer: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def McpServer {
        doc /* Gives AI agents and other clients the model tools: the MCP server hosted in the extension, the Node bridge and the sysml mcp command an agent starts, the TypeScript tool layer for the editor's UI, the guides agents read and the integration with VS Code's agent features. */
        part httpServer : HttpServer;
        part nodeBridge : NodeBridge;
        part sysmlMcpCommand : SysmlMcpCommand;
        part agentTools : AgentTools;
        part agentGuides : AgentGuides;
        part integration : Integration;
        port bridgeCommandHosting : ~BridgeCommandHostingPort;
        port bridgeCoreCalls : BridgeCoreCallsPort;
        port bridgePhysicalCalls : BridgePhysicalCallsPort;
        port localSocketProtocol : LocalSocketProtocolPort;
        port agentToolHosting : AgentToolHostingPort;
        port uiGestureContract : UiGestureContractPort;
        port requirementsGestureContract : RequirementsGestureContractPort;
        port toolContractReading : ~ToolContractReadingPort;
        port agentToolBridge : ~AgentToolBridgePort;
        port agentToolHttp : ~AgentToolHttpPort;
        port agentToolRegistration : AgentToolRegistrationPort;
        port fileAccessMcpServer : WorkspaceFileAccessPort;
        port agentGuideEmbedding : ~AgentGuideEmbeddingPort;
        bind fileAccessMcpServer = sysmlMcpCommand.fileAccessMcpServer;
        bind agentGuideEmbedding = agentGuides.agentGuideEmbedding;
        bind bridgeCommandHosting = sysmlMcpCommand.bridgeCommandHosting;
        bind bridgeCoreCalls = sysmlMcpCommand.bridgeCoreCalls;
        bind bridgePhysicalCalls = sysmlMcpCommand.bridgePhysicalCalls;
        bind localSocketProtocol = sysmlMcpCommand.localSocketProtocol;
        bind agentToolHosting = integration.agentToolHosting;
        bind agentToolHosting = agentTools.agentToolHosting;
        bind uiGestureContract = agentTools.uiGestureContract;
        bind requirementsGestureContract = integration.requirementsGestureContract;
        bind toolContractReading = httpServer.toolContractReading;
        bind agentToolHttp = httpServer.agentToolHttp;
        bind agentToolBridge = nodeBridge.agentToolBridge;
        bind agentToolBridge = sysmlMcpCommand.agentToolBridge;
        bind agentToolRegistration = integration.agentToolRegistration;
        interface hostedServerLink : McpHostedServerLink connect nodeBridge.hostedServerLink to httpServer.hostedServerLink;
        interface mcpServerHosting : McpServerHosting connect integration.mcpServerHosting to httpServer.mcpServerHosting;
        interface mcpToolCalls : McpToolCalls connect httpServer.mcpToolCalls to agentTools.mcpToolCalls;
        interface mcpToolRouting : McpToolRouting connect integration.mcpToolRouting to agentTools.mcpToolRouting;
        interface mcpUiDriving : McpUiDriving connect agentTools.mcpUiDriving to integration.mcpUiDriving;
        interface mcpGuideReading : McpGuideReading connect httpServer.mcpGuideReading to agentGuides.mcpGuideReading;
    }

    #Leaf part def HttpServer {
        doc /* The MCP server the extension hosts: it serves the agent tools over streamable HTTP on loopback with a per-session token, offers the bundled skills as prompts, loads the published tool contract and writes the discovery record that lets clients find the server. */
        @Owns { glob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
        port toolContractReading : ~ToolContractReadingPort;
        port agentToolHttp : ~AgentToolHttpPort;
        port hostedServerLink : ~McpHostedServerLinkPort;
        port mcpServerHosting : ~McpServerHostingPort;
        port mcpToolCalls : McpToolCallsPort;
        port mcpGuideReading : McpGuideReadingPort;
        perform action serveMcpTools : Hosting::ServeMcpTools;
        perform action serveAgentGuides : Hosting::ServeAgentGuides;
        perform action publishServerDiscovery : Hosting::PublishServerDiscovery;
        perform action loadToolContract : Hosting::LoadToolContract;
        perform action sequenceServerStartStop : Hosting::SequenceServerStartStop;
    }

    #Leaf part def NodeBridge {
        doc /* The Node program an agent starts (dist/mcp-bridge.js): it forwards the MCP messages on standard input to the server hosted by the extension over HTTP, finds that server from its discovery record and keeps running when the server goes away. */
        @Owns { glob = "src/mcp-bridge.ts"; }
        @Owns { glob = "src/mcp/{bridge-core,bridge-main}.ts"; }
        port agentToolBridge : ~AgentToolBridgePort;
        port hostedServerLink : McpHostedServerLinkPort;
        perform action bridgeMcpOverStdio : Bridging::BridgeMcpOverStdio;
        perform action findLiveServer : Bridging::FindLiveServer;
    }

    #Leaf part def SysmlMcpCommand {
        doc /* The sysml mcp command, written in Rust: it answers an agent on standard input as an MCP server, sends tool calls to the live language server over its socket or runs them on the files, writes the entry for itself into the agent configuration and shows whether a server is live. The command line verbs use its socket calls to reach a running server. */
        @Owns { glob = "crates/sysml-cli/src/mcp.rs"; }
        port bridgeCommandHosting : ~BridgeCommandHostingPort;
        port bridgeCoreCalls : BridgeCoreCallsPort;
        port bridgePhysicalCalls : BridgePhysicalCallsPort;
        port localSocketProtocol : LocalSocketProtocolPort;
        port agentToolBridge : ~AgentToolBridgePort;
        port fileAccessMcpServer : WorkspaceFileAccessPort;
        perform action serveMcpOnStdio : Bridging::ServeMcpOnStdio;
        perform action callLiveServerOnce : Bridging::CallLiveServerOnce;
        perform action runToolHeadless : Bridging::RunToolHeadless;
        perform action registerMcpWithAgent : Bridging::RegisterMcpWithAgent;
        perform action showMcpStatus : Bridging::ShowMcpStatus;
    }

    #Leaf part def AgentTools {
        doc /* The tool layer in TypeScript: the tool list built from the contract file, the check of every input against its schema, the UI-control tools (run a command, answer prompts, read the UI state, screenshots, highlights) and the reader of what the user selected. */
        @Owns { glob = "src/agent-tools/**"; }
        @Owns { glob = "schemas/mcp-tools.schema.json"; }
        port uiGestureContract : UiGestureContractPort;
        port agentToolHosting : AgentToolHostingPort;
        port mcpToolCalls : ~McpToolCallsPort;
        port mcpToolRouting : ~McpToolRoutingPort;
        port mcpUiDriving : McpUiDrivingPort;
        perform action checkToolInput : UiTools::CheckToolInput;
        perform action gateUiControl : UiTools::GateUiControl;
        perform action runEditorCommand : UiTools::RunEditorCommand;
        perform action answerEditorPrompt : UiTools::AnswerEditorPrompt;
        perform action readUiState : UiTools::ReadUiState;
        perform action takeScreenshot : UiTools::TakeScreenshot;
        perform action guideUser : UiTools::GuideUser;
        perform action readEditorContext : UiTools::ReadEditorContext;
    }

    #Leaf part def AgentGuides {
        doc /* The guides that agents read: one SKILL.md for each topic (modeling, DoDAF, the DoDAF reference, the tutor, UI testing, and planning, which holds the rules for proposing, building, finishing and dropping a change of a requirement), the bundle generated from them and the short instructions the MCP server sends to every client (one text, instructions.md, which the command sysml mcp also compiles in). The Rust core embeds the same files for the sysml_guide tool and the sysml skills command installs them. */
        @Owns { glob = "src/skills/**"; }
        port mcpGuideReading : ~McpGuideReadingPort;
        port agentGuideEmbedding : ~AgentGuideEmbeddingPort;
        perform action provideAgentSkills : Guides::ProvideAgentSkills;
        perform action provideServerInstructions : Guides::ProvideServerInstructions;
    }

    #Component part def Integration {
        doc /* The VS Code side of the agent tools: the channels and the hosted server, the routing of each tool call, and the driver of the editor's UI. */
        part agentChannelHost : AgentChannelHost;
        part toolCallRouter : ToolCallRouter;
        part editorUiDriver : EditorUiDriver;
        port agentToolHosting : AgentToolHostingPort;
        port requirementsGestureContract : RequirementsGestureContractPort;
        port agentToolRegistration : AgentToolRegistrationPort;
        port mcpServerHosting : McpServerHostingPort;
        port mcpToolRouting : McpToolRoutingPort;
        port mcpUiDriving : ~McpUiDrivingPort;
        bind agentToolHosting = agentChannelHost.agentToolHosting;
        bind agentToolHosting = toolCallRouter.agentToolHosting;
        bind agentToolHosting = editorUiDriver.agentToolHosting;
        bind requirementsGestureContract = editorUiDriver.requirementsGestureContract;
        bind agentToolRegistration = agentChannelHost.agentToolRegistration;
        bind mcpServerHosting = agentChannelHost.mcpServerHosting;
        bind mcpToolRouting = agentChannelHost.mcpToolRouting;
        bind mcpUiDriving = editorUiDriver.mcpUiDriving;
        bind mcpToolRouting = toolCallRouter.mcpToolRouting;
        interface channelRouting : McpChannelRouting connect agentChannelHost.channelRouting to toolCallRouter.channelRouting;
    }

    #Leaf part def AgentChannelHost {
        doc /* Registers the language model tools and the hosted MCP server with VS Code, and switches them on or off by the sysml.agent.channels setting. It also builds the tool context from the workspace and the editor services and runs the tools that the extension answers itself (the diagram tools, DoDAF generation and the UI tools). */
        @Owns { glob = "src/{agent-integration,agent-channels}.ts"; }
        port agentToolRegistration : AgentToolRegistrationPort;
        port agentToolHosting : AgentToolHostingPort;
        port mcpServerHosting : McpServerHostingPort;
        port mcpToolRouting : McpToolRoutingPort;
        port channelRouting : McpChannelRoutingPort;
        perform action registerAgentChannels : AgentHosting::RegisterAgentChannels;
        perform action registerHostedMcpServer : AgentHosting::RegisterHostedMcpServer;
        perform action serveLanguageModelTools : AgentHosting::ServeLanguageModelTools;
        perform action runLocalToolHandler : AgentHosting::RunLocalToolHandler;
    }

    #Leaf part def ToolCallRouter {
        doc /* Decides for each tool call whether the Rust server or a TypeScript handler of the extension answers it, applies a write plan through the editor, and maps the paths agents see to workspace files. */
        @Owns { glob = "src/client/tool-routing.ts"; }
        @Owns { glob = "src/agent-paths.ts"; }
        port agentToolHosting : AgentToolHostingPort;
        port channelRouting : ~McpChannelRoutingPort;
        port mcpToolRouting : McpToolRoutingPort;
        perform action routeToolCall : AgentHosting::RouteToolCall;
        perform action refuseConflictingPlan : AgentHosting::RefuseConflictingPlan;
        perform action mapAgentPaths : AgentHosting::MapAgentPaths;
    }

    #Leaf part def EditorUiDriver {
        doc /* Runs the commands and gestures of the UI tools in the editor behind the gate and writes the audit line. It also owns command-events.ts, through which the commands of eight leaves of the extension are registered so that wait-for-user can see what the user did; a command registered with VS Code directly would be invisible to the tutor. */
        @Owns { glob = "src/{agent-ui-driver,command-events}.ts"; }
        port requirementsGestureContract : RequirementsGestureContractPort;
        port agentToolHosting : AgentToolHostingPort;
        port mcpUiDriving : ~McpUiDrivingPort;
        perform action driveEditorUi : AgentHosting::DriveEditorUi;
        perform action recordUserCommands : AgentHosting::RecordUserCommands;
    }
}

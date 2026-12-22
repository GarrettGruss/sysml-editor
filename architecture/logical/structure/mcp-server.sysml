package McpServerStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerMcpServer::*;
    private import FnMcpServer::*;
    doc /* The parts of McpServer: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def McpServer {
        doc /* Gives AI agents and other clients the model tools: the MCP server hosted in the extension, the stdio bridge an agent starts, the TypeScript tool layer for the editor's UI and the integration with VS Code's agent features. */
        part hostedServer : HostedServer;
        part bridge : Bridge;
        part tools : Tools;
        part integration : Integration;
        port bridgeCommandHosting : BridgeCommandHostingPort;
        port bridgeCoreCalls : BridgeCoreCallsPort;
        port bridgePhysicalCalls : BridgePhysicalCallsPort;
        port localSocketProtocol : LocalSocketProtocolPort;
        port agentToolHosting : AgentToolHostingPort;
        port uiGestureContract : UiGestureContractPort;
        port requirementsGestureContract : RequirementsGestureContractPort;
        port toolContractReading : ~ToolContractReadingPort;
        port agentToolChannel : ~AgentToolChannelPort;
        bind bridgeCommandHosting = bridge.bridgeCommandHosting;
        bind bridgeCoreCalls = bridge.bridgeCoreCalls;
        bind bridgePhysicalCalls = bridge.bridgePhysicalCalls;
        bind localSocketProtocol = bridge.localSocketProtocol;
        bind agentToolHosting = integration.agentToolHosting;
        bind uiGestureContract = tools.uiGestureContract;
        bind requirementsGestureContract = integration.requirementsGestureContract;
        bind toolContractReading = hostedServer.toolContractReading;
        bind agentToolChannel = bridge.agentToolChannel;
        interface mcpDiscoveryLookup : McpDiscoveryLookup connect bridge.mcpDiscoveryLookup to hostedServer.mcpDiscoveryLookup;
        interface mcpServerHosting : McpServerHosting connect integration.mcpServerHosting to hostedServer.mcpServerHosting;
        interface mcpToolCalls : McpToolCalls connect hostedServer.mcpToolCalls to tools.mcpToolCalls;
        interface mcpToolRouting : McpToolRouting connect integration.mcpToolRouting to tools.mcpToolRouting;
    }

    #Component part def HostedServer {
        doc /* The hosted server. */
        part httpServer : HttpServer;
        port toolContractReading : ~ToolContractReadingPort;
        port mcpDiscoveryLookup : ~McpDiscoveryLookupPort;
        port mcpServerHosting : ~McpServerHostingPort;
        port mcpToolCalls : McpToolCallsPort;
        bind toolContractReading = httpServer.toolContractReading;
        bind mcpDiscoveryLookup = httpServer.mcpDiscoveryLookup;
        bind mcpServerHosting = httpServer.mcpServerHosting;
        bind mcpToolCalls = httpServer.mcpToolCalls;
    }

    #Leaf part def HttpServer {
        doc /* Serves the agent tools over streamable HTTP on loopback with a per-session token, offers the bundled skills as prompts, loads the published tool contract and writes the discovery record that lets clients find the server. */
        @Owns { glob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
        port toolContractReading : ~ToolContractReadingPort;
        port mcpDiscoveryLookup : ~McpDiscoveryLookupPort;
        port mcpServerHosting : ~McpServerHostingPort;
        port mcpToolCalls : McpToolCallsPort;
        perform action serveMcpTools : Hosting::ServeMcpTools;
        perform action serveAgentGuides : Hosting::ServeAgentGuides;
        perform action publishServerDiscovery : Hosting::PublishServerDiscovery;
        perform action loadToolContract : Hosting::LoadToolContract;
        perform action sequenceServerStartStop : Hosting::SequenceServerStartStop;
    }

    #Component part def Bridge {
        doc /* The programs an agent starts. */
        part stdioBridge : StdioBridge;
        port bridgeCommandHosting : BridgeCommandHostingPort;
        port bridgeCoreCalls : BridgeCoreCallsPort;
        port bridgePhysicalCalls : BridgePhysicalCallsPort;
        port localSocketProtocol : LocalSocketProtocolPort;
        port agentToolChannel : ~AgentToolChannelPort;
        port mcpDiscoveryLookup : McpDiscoveryLookupPort;
        bind bridgeCommandHosting = stdioBridge.bridgeCommandHosting;
        bind bridgeCoreCalls = stdioBridge.bridgeCoreCalls;
        bind bridgePhysicalCalls = stdioBridge.bridgePhysicalCalls;
        bind localSocketProtocol = stdioBridge.localSocketProtocol;
        bind agentToolChannel = stdioBridge.agentToolChannel;
        bind mcpDiscoveryLookup = stdioBridge.mcpDiscoveryLookup;
    }

    #Leaf part def StdioBridge {
        doc /* The two programs an agent starts to reach the model tools on standard input and output: the Node bridge (dist/mcp-bridge.js), which forwards MCP messages to the server hosted by the extension, and the subcommand sysml mcp, which sends tool calls to the live language server on its socket or runs them on the files. It also registers the server with an agent and shows whether one is live, and keeps running when the server goes away. */
        @Owns { glob = "src/mcp-bridge.ts"; }
        @Owns { glob = "src/mcp/{bridge-core,bridge-main}.ts"; }
        @Owns { glob = "crates/sysml-cli/src/mcp.rs"; }
        port bridgeCommandHosting : BridgeCommandHostingPort;
        port bridgeCoreCalls : BridgeCoreCallsPort;
        port bridgePhysicalCalls : BridgePhysicalCallsPort;
        port localSocketProtocol : LocalSocketProtocolPort;
        port agentToolChannel : ~AgentToolChannelPort;
        port mcpDiscoveryLookup : McpDiscoveryLookupPort;
        perform action bridgeMcpOverStdio : Bridging::BridgeMcpOverStdio;
        perform action findLiveServer : Bridging::FindLiveServer;
        perform action serveMcpOnStdio : Bridging::ServeMcpOnStdio;
        perform action callLiveServerOnce : Bridging::CallLiveServerOnce;
        perform action runToolHeadless : Bridging::RunToolHeadless;
        perform action registerMcpWithAgent : Bridging::RegisterMcpWithAgent;
        perform action showMcpStatus : Bridging::ShowMcpStatus;
    }

    #Component part def Tools {
        doc /* The tools in TypeScript. */
        part agentTools : AgentTools;
        port uiGestureContract : UiGestureContractPort;
        port mcpToolCalls : ~McpToolCallsPort;
        port mcpToolRouting : ~McpToolRoutingPort;
        bind uiGestureContract = agentTools.uiGestureContract;
        bind mcpToolCalls = agentTools.mcpToolCalls;
        bind mcpToolRouting = agentTools.mcpToolRouting;
    }

    #Leaf part def AgentTools {
        doc /* The tool layer in TypeScript: the tool list built from the contract file, the check of every input against its schema, the UI-control tools (run a command, answer prompts, read the UI state, screenshots, highlights) and the reader of what the user selected. */
        @Owns { glob = "src/agent-tools/**"; }
        @Owns { glob = "schemas/mcp-tools.schema.json"; }
        port uiGestureContract : UiGestureContractPort;
        port mcpToolCalls : ~McpToolCallsPort;
        port mcpToolRouting : ~McpToolRoutingPort;
        perform action checkToolInput : UiTools::CheckToolInput;
        perform action gateUiControl : UiTools::GateUiControl;
        perform action runEditorCommand : UiTools::RunEditorCommand;
        perform action answerEditorPrompt : UiTools::AnswerEditorPrompt;
        perform action readUiState : UiTools::ReadUiState;
        perform action takeScreenshot : UiTools::TakeScreenshot;
        perform action guideUser : UiTools::GuideUser;
        perform action readEditorContext : UiTools::ReadEditorContext;
    }

    #Component part def Integration {
        doc /* The VS Code side of the agent tools. */
        part agentIntegration : AgentIntegration;
        port agentToolHosting : AgentToolHostingPort;
        port requirementsGestureContract : RequirementsGestureContractPort;
        port mcpServerHosting : McpServerHostingPort;
        port mcpToolRouting : McpToolRoutingPort;
        bind agentToolHosting = agentIntegration.agentToolHosting;
        bind requirementsGestureContract = agentIntegration.requirementsGestureContract;
        bind mcpServerHosting = agentIntegration.mcpServerHosting;
        bind mcpToolRouting = agentIntegration.mcpToolRouting;
    }

    #Leaf part def AgentIntegration {
        doc /* The language model tools adapter, the registration of the hosted server, the choice of channels, the mapping of paths, the UI driver with its gate and audit, the record of commands the user runs, and the routing of each tool call to the Rust server or a TypeScript handler. */
        @Owns { glob = "src/{agent-integration,agent-channels,agent-paths,agent-ui-driver,command-events}.ts"; }
        @Owns { glob = "src/client/tool-routing.ts"; }
        port agentToolHosting : AgentToolHostingPort;
        port requirementsGestureContract : RequirementsGestureContractPort;
        port mcpServerHosting : McpServerHostingPort;
        port mcpToolRouting : McpToolRoutingPort;
        perform action routeToolCall : AgentHosting::RouteToolCall;
        perform action registerAgentChannels : AgentHosting::RegisterAgentChannels;
        perform action registerHostedMcpServer : AgentHosting::RegisterHostedMcpServer;
        perform action serveLanguageModelTools : AgentHosting::ServeLanguageModelTools;
        perform action mapAgentPaths : AgentHosting::MapAgentPaths;
        perform action driveEditorUi : AgentHosting::DriveEditorUi;
        perform action recordUserCommands : AgentHosting::RecordUserCommands;
    }
}

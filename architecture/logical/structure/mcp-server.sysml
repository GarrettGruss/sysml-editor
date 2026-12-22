package McpServerStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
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
        port toolContractCheck : ~ToolContractCheckPort;
        port agentToolChannel : ~AgentToolChannelPort;
    }

    #Component part def HostedServer {
        doc /* The hosted server. */
        part httpServer : HttpServer;
    }

    #Leaf part def HttpServer {
        doc /* Serves the agent tools over streamable HTTP on loopback with a per-session token, loads the published tool contract and writes the discovery record that lets clients find the server. */
        @Owns { glob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
        perform action serveMcpTools : Hosting::ServeMcpTools;
        perform action publishServerDiscovery : Hosting::PublishServerDiscovery;
        perform action loadToolContract : Hosting::LoadToolContract;
    }

    #Component part def Bridge {
        doc /* The program an agent starts. */
        part stdioBridge : StdioBridge;
    }

    #Leaf part def StdioBridge {
        doc /* The program an agent starts (sysml mcp): it forwards MCP messages on stdio to the live server of the workspace, registers the server with an agent and keeps running when the server goes away. */
        @Owns { glob = "src/mcp-bridge.ts"; }
        @Owns { glob = "src/mcp/{bridge-core,bridge-main}.ts"; }
        @Owns { glob = "crates/sysml-cli/src/mcp.rs"; }
        perform action bridgeMcpOverStdio : Bridging::BridgeMcpOverStdio;
        perform action findLiveServer : Bridging::FindLiveServer;
        perform action registerMcpWithAgent : Bridging::RegisterMcpWithAgent;
    }

    #Component part def Tools {
        doc /* The tools in TypeScript. */
        part agentTools : AgentTools;
    }

    #Leaf part def AgentTools {
        doc /* The tool layer in TypeScript: the contract file, the UI-control tools (run a command, answer prompts, read the UI state, screenshots, highlights) and the reader of what the user selected. */
        @Owns { glob = "src/agent-tools/**"; }
        @Owns { glob = "schemas/mcp-tools.schema.json"; }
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
    }

    #Leaf part def AgentIntegration {
        doc /* The language model tools adapter, the registration of the hosted server, the choice of channels, the mapping of paths, the UI driver with its gate and audit, the record of commands the user runs, and the routing of each tool call to the Rust server or a TypeScript handler. */
        @Owns { glob = "src/{agent-integration,agent-channels,agent-paths,agent-ui-driver,command-events}.ts"; }
        @Owns { glob = "src/client/tool-routing.ts"; }
        perform action routeToolCall : AgentHosting::RouteToolCall;
        perform action registerAgentChannels : AgentHosting::RegisterAgentChannels;
        perform action mapAgentPaths : AgentHosting::MapAgentPaths;
        perform action driveEditorUi : AgentHosting::DriveEditorUi;
        perform action recordUserCommands : AgentHosting::RecordUserCommands;
    }
}

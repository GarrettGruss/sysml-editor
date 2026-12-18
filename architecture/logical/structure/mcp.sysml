/* Structure of the McpIntegration: level 3 subcomponents, ports and their code. */
package StructureMcp {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of McpIntegration and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- McpServer ---- */
    #System part def McpHttpServer {
        doc /* The MCP server on loopback HTTP with a token, stateless: every POST gets a fresh transport, lists the tools and forwards each call to the tool handlers.
            Code: src/mcp/server.ts. */
        perform action serve : ServeMcpSession;
        port fromChannels : ~CallPort;
        port fromMcpServerController : ~CallPort;
        port mcp : ~McpHttpPort;
        port toTypeScriptCore : ModelPort;
        port toMcpDiscoveryFile : CallPort;
        port toSkills : CallPort;
    }
    #System part def McpServerController {
        doc /* Sequences the start and stop of the hosted server so a dispose that races a slow start never leaves a server running.
            Code: src/mcp/server-controller.ts. */
        perform action control : ControlMcpServer;
        port fromChannels : ~CallPort;
        port toMcpHttpServer : CallPort;
    }
    #System part def McpDiscoveryFile {
        doc /* Writes and reads the discovery file per workspace folder in the home folder (port, token, pid), mode 0600, so the stdio bridge finds the server.
            Code: src/mcp/discovery.ts. */
        perform action publish : PublishMcpDiscovery;
        port files : FilePort;
        port fromMcpHttpServer : ~CallPort;
    }

    /* ---- McpBridge ---- */
    #System part def BridgeRelay {
        doc /* The stdio-to-HTTP forwarding logic: when the upstream goes away it re-resolves the live server, replays initialize and sends the pending message.
            Code: src/mcp/bridge-core.ts. */
        perform action bridge : BridgeMcp;
        port files : FilePort;
        port fromBridgeProcess : ~CallPort;
        port server : McpHttpPort;
    }
    #System part def BridgeProcess {
        doc /* The bridge process entry: reads JSON-RPC from stdin, resolves the server from the discovery file and writes the answers to stdout; also used by the sysml mcp wrapper.
            Code: src/mcp/bridge-main.ts; src/mcp-bridge.ts. */
        perform action run : RunBridgeProcess;
        port agent : ~McpStdioPort;
        port toBridgeRelay : CallPort;
    }

    /* ---- AgentChannels ---- */
    #System part def ChannelPlanner {
        doc /* Decides which agent channels are active for each value of sysml.agent.channels and maps file system paths to the workspace-relative paths agents see.
            Code: src/agent-channels.ts; src/agent-paths.ts. */
        perform action plan : PlanAgentChannels;
        port fromAgentIntegrationAdapter : ~CallPort;
        port fromExtensionHost : ~CallPort;
        port toTypeScriptCore : ModelPort;
    }
    #System part def AgentIntegrationAdapter {
        doc /* Registers the tools with VS Code language model tools, hosts the MCP server and registers it with VS Code's MCP provider, switched by sysml.agent.channels.
            Code: src/agent-integration.ts. */
        perform action register : RegisterAgentChannels;
        port fromExtensionHost : ~CallPort;
        port toChannelPlanner : CallPort;
        port toTypeScriptCore : ModelPort;
        port toServer : CallPort;
        port vscodeApi : VsCodeApiPort;
    }

}

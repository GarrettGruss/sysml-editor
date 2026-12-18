/* Structure of the McpIntegration: level 3 subcomponents, ports and their code. Owner: B4. */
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
        port call : CallPort;
    }
    #System part def McpServerController {
        doc /* Sequences the start and stop of the hosted server so a dispose that races a slow start never leaves a server running.
            Code: src/mcp/server-controller.ts. */
        perform action control : ControlMcpServer;
    }
    #System part def McpDiscoveryFile {
        doc /* Writes and reads the discovery file per workspace folder in the home folder (port, token, pid), mode 0600, so the stdio bridge finds the server.
            Code: src/mcp/discovery.ts. */
        perform action publish : PublishMcpDiscovery;
        port callApi : ~CallPort;
    }

    /* ---- McpBridge ---- */
    #System part def BridgeRelay {
        doc /* The stdio-to-HTTP forwarding logic: when the upstream goes away it re-resolves the live server, replays initialize and sends the pending message.
            Code: src/mcp/bridge-core.ts. */
        perform action bridge : BridgeMcp;
        port callApi : ~CallPort;
    }
    #System part def BridgeProcess {
        doc /* The bridge process entry: reads JSON-RPC from stdin, resolves the server from the discovery file and writes the answers to stdout; also used by the sysml mcp wrapper.
            Code: src/mcp/bridge-main.ts; src/mcp-bridge.ts. */
        perform action run : RunBridgeProcess;
        port call : CallPort;
    }

    /* ---- AgentChannels ---- */
    #System part def ChannelPlanner {
        doc /* Decides which agent channels are active for each value of sysml.agent.channels and maps file system paths to the workspace-relative paths agents see.
            Code: src/agent-channels.ts; src/agent-paths.ts. */
        perform action plan : PlanAgentChannels;
        port callApi : ~CallPort;
    }
    #System part def AgentIntegrationAdapter {
        doc /* Registers the tools with VS Code language model tools, hosts the MCP server and registers it with VS Code's MCP provider, switched by sysml.agent.channels.
            Code: src/agent-integration.ts. */
        perform action register : RegisterAgentChannels;
        port call : CallPort;
    }

}

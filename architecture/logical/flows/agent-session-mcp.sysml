/* User flow: AI agent session over MCP (read context, write SysML text, sysml check, refactor with a tool). Owner: B5. */
package FlowAgentSessionMcp {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: an AI agent works on a model through MCP and the command line.
        Traced through src/mcp/bridge-main.ts and bridge-core.ts (the stdio bridge the agent starts), discovery.ts (the file ~/.sysml-editor/servers/HASH.json that holds the port and token of the server of a workspace), server.ts (the hosted MCP server: ListTools, CallTool over HTTP on 127.0.0.1 with a bearer token), src/agent-integration.ts, src/client/tool-routing.ts (routeTool), src/client/reverse-requests.ts, crates/sysml-ls/src/lib.rs (request sysml/tool) and crates/sysml-core/src/tools.
        Path of one tool call: the agent sends a JSON-RPC tools/call on the stdio of the bridge; the bridge forwards it over HTTP to the MCP server hosted in the extension host; the host routes it. The tools that need the open editor (sysml_ui_*, sysml_get_editor_context, diagram writes, a read of an open diagram, and model writes while a diagram is open) run in the extension; every other model tool goes to the language server as the request sysml/tool, where the tool handlers answer it. A write tool returns a plan; the extension applies it through the same apply path as every model edit (ModelService.applyExternalPlan: one WorkspaceEdit, saved at once) and then answers the agent.
        The agent writes new content as SysML text with its own file tools (outside this system) and then checks it with sysml check; the language server's file watcher reloads the changed file, so the editor sees it at once. Refactors (rename, delete, move, redefine) use the tools. With no editor open, sysml mcp (the command line bridge) serves the same tools headless, from the files on disk. */

    #Capability use case def AgentSession {
        doc /* An AI agent reads the model context, writes SysML text, checks it and refactors with a tool. */
        subject editor : SysMLEditor;
        actor agent : AiAgent;
        objective { doc /* Model changes made by an agent are checked, saved and visible in the editor at once. */ }
    }

    part def AgentSessionFlow {
        doc /* Action flow and sequence view of AgentSession, in the order the code runs. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "AI agent session over MCP"; }

        part agent : AiAgent;
        part files : WorkspaceFiles;
        part bridge : McpBridge {
            doc /* One bridge step per tool call: resolve the live server from its discovery file, relay, reconnect once if the upstream is gone (see state machine McpBridgeConnection). */
            perform action stepBridgeContext : BridgeMcp;
            perform action stepBridgeTree : BridgeMcp;
            perform action stepBridgeRename : BridgeMcp;
        }
        part server : McpServer {
            doc /* The hosted MCP server of the extension host. */
            perform action stepServeContext : ServeMcpSession;
            perform action stepServeTree : ServeMcpSession;
            perform action stepServeRename : ServeMcpSession;
        }
        part uiDriver : UiDriver {
            doc /* sysml_get_editor_context is answered in the extension: it reports the diagram selection, tree and text selections. */
            perform action stepContext : SysMLEditorMcp::sysml_get_editor_context;
        }
        part host : ExtensionHost {
            doc /* routeTool sends the model tools to the server as sysml/tool. */
            perform action stepForwardTree : RouteIntentToServer;
            perform action stepForwardRename : RouteIntentToServer;
        }
        part router : LspRouter {
            perform action stepRouteTree : RouteLspRequest;
            perform action stepRouteRename : RouteLspRequest;
        }
        part tools : ToolHandlers {
            perform action stepTree : SysMLEditorMcp::sysml_get_element_tree;
            perform action stepRename : SysMLEditorMcp::sysml_rename_element;
        }
        part planner : EditPlanner { perform action stepPlan : PlanEdit; }
        part engine : WorkspaceEngine {
            doc /* The server watches the workspace files; a file written by the agent is re-read after a short debounce. */
            perform action stepReloadFromDisk : HoldWorkspace;
        }
        part frontEnd : CliFrontEnd { perform action stepRun : RunCommand; }
        part inspect : SysMLEditorCli::InspectCommands { perform action stepCheck : SysMLEditorCli::'sysml check'; }
        part checker : ModelChecker { perform action stepCheckModel : CheckModel; }
        part envelope : CliEnvelope { perform action stepWrite : WriteEnvelope; }
        part modelHost : ModelHost { perform action stepApply : ApplyEdit; }

        part cli : Cli { doc /* The sysml command line process; carries the invocation, file and physical ports. */ }

        interface agentMcp : McpLink connect agent.mcp to bridge.agent;
        interface bridgeLink : McpHttpLink connect bridge.server to server.mcp;
        interface lspLink : LspLink connect host.lsp to router.lsp;
        interface agentCli : CliLink connect agent.shell to cli.invocation;
        interface cliFiles : FileLink connect cli.files to files.store;

        first bridge.stepBridgeContext then server.stepServeContext;
        first server.stepServeContext then uiDriver.stepContext;
        first uiDriver.stepContext then bridge.stepBridgeTree;
        first bridge.stepBridgeTree then server.stepServeTree;
        first server.stepServeTree then host.stepForwardTree;
        first host.stepForwardTree then router.stepRouteTree;
        first router.stepRouteTree then tools.stepTree;
        first tools.stepTree then engine.stepReloadFromDisk;
        first engine.stepReloadFromDisk then frontEnd.stepRun;
        first frontEnd.stepRun then inspect.stepCheck;
        first inspect.stepCheck then checker.stepCheckModel;
        first checker.stepCheckModel then envelope.stepWrite;
        first envelope.stepWrite then bridge.stepBridgeRename;
        first bridge.stepBridgeRename then server.stepServeRename;
        first server.stepServeRename then host.stepForwardRename;
        first host.stepForwardRename then router.stepRouteRename;
        first router.stepRouteRename then tools.stepRename;
        first tools.stepRename then planner.stepPlan;
        first planner.stepPlan then modelHost.stepApply;

        /* Sequence view. Wire names: JSON-RPC tools/call on stdio, HTTP POST /mcp with the bearer token, request sysml/tool, the agent's file write, textDocument or watched-file change, shell command sysml check --format json, WorkspaceEdit and save. */
        message msgContextCall of ToolCall from agent to bridge.stepBridgeContext;
        message msgContextForward of ToolCall from bridge.stepBridgeContext to server.stepServeContext;
        message msgContextAsk of ToolCall from server.stepServeContext to uiDriver.stepContext;
        message msgTreeCall of ToolCall from agent to bridge.stepBridgeTree;
        message msgTreeForward of ToolCall from bridge.stepBridgeTree to server.stepServeTree;
        message msgTreeRoute of ToolCall from server.stepServeTree to host.stepForwardTree;
        message msgSysmlTool of SysMLEditorLsp::'sysml/tool' from host.stepForwardTree to router.stepRouteTree;
        message msgTreeAsk of ToolCall from router.stepRouteTree to tools.stepTree;
        message msgTreeResult of ToolResult from tools.stepTree to bridge.stepBridgeTree;
        message msgWriteText of SysmlText from agent to files;
        message msgWatchedFile of SysmlText from files to engine.stepReloadFromDisk;
        message msgCheckCommand of ToolCall from agent to frontEnd.stepRun;
        message msgCheckResult of ToolResult from envelope.stepWrite to agent;
        message msgRenameCall of ToolCall from agent to bridge.stepBridgeRename;
        message msgRenameForward of ToolCall from bridge.stepBridgeRename to server.stepServeRename;
        message msgRenameRoute of ToolCall from server.stepServeRename to host.stepForwardRename;
        message msgSysmlToolRename of SysMLEditorLsp::'sysml/tool' from host.stepForwardRename to router.stepRouteRename;
        message msgRenameAsk of ToolCall from router.stepRouteRename to tools.stepRename;
        message msgRenameIntent of EditIntent from tools.stepRename to planner.stepPlan;
        message msgRenamePlan of EditPlan from planner.stepPlan to modelHost.stepApply;
        message msgRenameSaved of SysmlText from modelHost.stepApply to files;
        message msgRenameResult of ToolResult from modelHost.stepApply to bridge.stepBridgeRename;
    }
}

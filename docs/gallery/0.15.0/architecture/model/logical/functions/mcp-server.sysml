package FnMcpServer {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import InnerMcpServer::*;
    doc /* The functions of McpServer, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Hosting {
        doc /* Functions of HttpServer about hosting. */
        #SystemFunction action def ServeMcpTools {
            doc /* List and call the tools over streamable HTTP on the loopback address only, with a fresh protocol server for each request, and refuse requests from browsers, with a wrong host or without the token of the session. */
            @Code { glob = "src/mcp/server.ts"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ServeAgentGuides {
            doc /* Give MCP clients the server instructions and offer the bundled skills as prompts they can read. */
            @Code { glob = "src/mcp/server.ts"; }
        }
        #SystemFunction action def PublishServerDiscovery {
            doc /* Write the record that lets a client find the server of a workspace, remove it when the server stops, and look up the live servers that are recorded; a window with several folders writes one record for each folder and counts as one server, so only two windows are ambiguous. */
            @Code { glob = "src/mcp/discovery.ts"; }
            out item mcpDiscoveryRecord : McpDiscoveryRecord;
        }
        #SystemFunction action def LoadToolContract {
            doc /* Read the name, description, read-only flag and schemas of every tool from the contract file, which is also the source of the tool manifest of the extension. */
            @Code { glob = "src/mcp/tool-contract.ts"; }
            out item toolContract : ToolContract;
        }
        #SystemFunction action def SequenceServerStartStop {
            doc /* Order the start and stop of the hosted server so that a stop that races a slow start never leaves a server or its discovery record behind. */
            @Code { glob = "src/mcp/server-controller.ts"; }
            in item mcpHostOptions : McpHostOptions;
            out item mcpRunningServer : McpRunningServer;
        }
    }
    package Bridging {
        doc /* Functions of NodeBridge and SysmlMcpCommand about bridging. */
        #SystemFunction action def BridgeMcpOverStdio {
            doc /* Forward each message from an agent on standard input to the hosted server of the workspace over HTTP and bring back the answer, keeping running when the server goes away. */
            @Code { glob = "src/{mcp-bridge,mcp/bridge-core,mcp/bridge-main}.ts"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def FindLiveServer {
            doc /* Find the hosted server of a workspace from its discovery record, say so when VS Code is not open or the record is stale, and on the next message look again, open a new connection and replay the handshake. */
            @Code { glob = "src/mcp/bridge-core.ts"; }
            in item mcpDiscoveryRecord : McpDiscoveryRecord;
        }
        #SystemFunction action def ServeMcpOnStdio {
            doc /* Answer an agent on standard input and output as an MCP server (sysml mcp): list the tools of the contract, send each call to the live language server of the workspace, and run it on the files when none is live. At initialize it sends the same instructions as the hosted server, without the lines that need a running editor when the workspace has none. */
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; symbol = "serve"; }
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; place = "fn handle("; }
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; place = "fn instructions(editor"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def CallLiveServerOnce {
            doc /* Send one tool call, one list of operations or one question about unsaved text to the live language server over its socket, and bring back the answer or say that the server cannot be reached; the command line verbs use it. A late server is waited for up to 5 s, a server that runs but does not answer fails the call with nothing written, and a server on the other side of WSL or a container is named once in the answer. */
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; symbol = "call_once"; }
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; symbol = "apply_ops_once"; }
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; symbol = "unsaved_once"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RunToolHeadless {
            doc /* Run a tool on the files of the workspace when no server is live, apply its plan to the files, and refuse the tools that need the editor. */
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; place = "fn headless_call"; }
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; place = "fn apply_plan"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RegisterMcpWithAgent {
            doc /* Write the entry for the sysml MCP server into the agent configuration of the project (sysml mcp install). */
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; place = "fn install("; }
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; place = "McpSub::Install"; }
        }
        #SystemFunction action def ShowMcpStatus {
            doc /* Show whether a server is live for the workspace, with its process and version (sysml mcp status). */
            @Code { glob = "crates/sysml-cli/src/mcp.rs"; place = "McpSub::Status"; }
        }
    }
    package UiTools {
        doc /* Functions of AgentTools about tool input and ui tools. */
        #SystemFunction action def CheckToolInput {
            doc /* Check the input of every tool call against the schema of the contract before a handler sees it, and answer wrong input with a message that names the field. */
            @Code { glob = "src/agent-tools/{index,schema}.ts"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def GateUiControl {
            doc /* Refuse the UI tools unless the user has switched UI control on and the workspace is trusted, and say which setting to change. */
            @Code { glob = "src/agent-tools/ui-tools.ts"; symbol = "gateReason"; }
            @Code { glob = "src/agent-tools/ui-support.ts"; symbol = "gateFor"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RunEditorCommand {
            doc /* Run an allowlisted editor command for an agent, with arguments checked as paths inside the workspace, and report the prompts it opened (sysml_ui_command). */
            @Code { glob = "src/agent-tools/ui-tools.ts"; place = "const sysmlUiCommand"; }
            @Code { glob = "src/agent-tools/ui-support.ts"; symbol = "isAllowedCommand"; }
            @Code { glob = "src/agent-tools/ui-support.ts"; symbol = "validateCommandArgs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def AnswerEditorPrompt {
            doc /* Answer an open prompt of the editor: an input box, a pick list, a confirmation or a save dialog (sysml_ui_answer). */
            @Code { glob = "src/agent-tools/ui-tools.ts"; place = "const sysmlUiAnswer"; }
            @Code { glob = "src/agent-tools/ui-support.ts"; symbol = "saveAnswerAllowed"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadUiState {
            doc /* Report the editor state (sysml_ui_state), and act in a diagram, the requirements editor or the tree and report what is seen (sysml_ui_diagram, sysml_ui_requirements, sysml_ui_tree). A diagram file that is not there is refused at once, a relative path is looked for in each workspace folder in turn, and a package that several open projects declare is refused until the call names its project. */
            @Code { glob = "src/agent-tools/ui-tools.ts"; place = "const sysmlUiState"; }
            @Code { glob = "src/agent-tools/ui-tools.ts"; place = "const sysmlUiRequirements"; }
            @Code { glob = "src/agent-tools/ui-tools.ts"; place = "const sysmlUiTree"; }
            @Code { glob = "src/agent-tools/ui-tools.ts"; place = "function diagramPath"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def TakeScreenshot {
            doc /* Take a picture of the editor window (sysml_ui_screenshot). */
            @Code { glob = "src/agent-tools/ui-tools.ts"; place = "const sysmlUiScreenshot"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def GuideUser {
            doc /* Highlight an element and wait for the user to act on it (sysml_ui_highlight, sysml_ui_wait_for_user). */
            @Code { glob = "src/agent-tools/ui-tools.ts"; place = "const sysmlUiHighlight"; }
            @Code { glob = "src/agent-tools/ui-tools.ts"; place = "const sysmlUiWaitForUser"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadEditorContext {
            doc /* Keep which surface the user used last and what is selected in the model tree, the requirements editor and the text editor, for the answer of sysml_get_editor_context, which joins it with the diagram selection. */
            @Code { glob = "src/agent-tools/editor-surfaces.ts"; }
        }
    }
    package Guides {
        doc /* Functions of AgentGuides about guides. */
        #SystemFunction action def ProvideAgentSkills {
            doc /* Give the text of each skill guide (modeling, DoDAF, DoDAF reference, tutor, UI testing) as the files an agent installs and as the bundle the hosted server offers as prompts. */
            @Code { glob = "src/skills/**"; }
            out item agentGuideText : AgentGuideText;
        }
        #SystemFunction action def ProvideServerInstructions {
            doc /* Give the short instructions that the MCP server sends to every client when it connects: the core rules and the topics of the guides. One text, instructions.md, is the source of both servers; its lines that need a running editor are marked, and the bundle generator copies the whole text for the hosted server. */
            @Code { glob = "src/skills/instructions.ts"; }
            @Code { glob = "src/skills/instructions.md"; }
            out item agentGuideText : AgentGuideText;
        }
    }
    package AgentHosting {
        doc /* Functions of AgentChannelHost, ToolCallRouter and EditorUiDriver about agent hosting. */
        #SystemFunction action def RouteToolCall {
            doc /* Send a model tool to the Rust server and keep in the extension the UI tools, the editor context, a read of a diagram with its image or of an open diagram, every tool that writes a diagram, and DoDAF generation, because those change diagram files that an open diagram holds unsaved layout of; apply a write plan through the apply path of the editor, and send a tool the server cannot serve back to the extension; the diagrams handed to the server with a call are the open ones, those whose file was deleted left out for a read and kept for an edit that must follow into them. */
            @Code { glob = "src/client/tool-routing.ts"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RefuseConflictingPlan {
            doc /* Before a plan that came over the server's socket is applied, bring the open documents up to date with the disk and refuse the plan when it edits a file that has unsaved text in the editor and also changed on disk, so that the user's text is never overwritten; the reason goes back to the agent. */
            @Code { glob = "src/client/tool-routing.ts"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RegisterAgentChannels {
            doc /* Switch the hosted MCP server and the language model tools on or off by the sysml.agent.channels setting. */
            @Code { glob = "src/{agent-channels,agent-integration}.ts"; }
        }
        #SystemFunction action def RegisterHostedMcpServer {
            doc /* Start the hosted MCP server for the workspace folders, register it with VS Code as an MCP server provider and stop it with the window. */
            @Code { glob = "src/agent-integration.ts"; }
            in item mcpHostOptions : McpHostOptions;
            out item mcpRunningServer : McpRunningServer;
        }
        #SystemFunction action def ServeLanguageModelTools {
            doc /* Offer the tools of the contract to the language model tools of VS Code and run a call with the workspace and its trust. */
            @Code { glob = "src/agent-integration.ts"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RunLocalToolHandler {
            doc /* Build the tool context from the workspace and the editor services and run a tool that the extension answers itself: the diagram tools, DoDAF generation and the UI tools. */
            @Code { glob = "src/agent-integration.ts"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def MapAgentPaths {
            doc /* Give agents workspace-relative paths, with the folder name in front for other folders, map them back to files, and tell a file that is gone from a path that cannot be looked at. */
            @Code { glob = "src/agent-paths.ts"; }
        }
        #SystemFunction action def DriveEditorUi {
            doc /* Run commands and gestures for the UI tools behind the gate and write the audit line; record the questions the editor asks while an agent drives it. */
            @Code { glob = "src/agent-ui-driver.ts"; place = "runCommand(id: string"; }
            @Code { glob = "src/agent-ui-driver.ts"; place = "diagramGesture(path"; }
            @Code { glob = "src/agent-ui-driver.ts"; place = "audit(line: string)"; }
            in item mcpUiAction : McpUiAction;
            out item mcpUiObservation : McpUiObservation;
        }
        #SystemFunction action def RecordUserCommands {
            doc /* Note what the user does, kinds and ids only and never text: each command of the extension (all commands pass through one registration file), each selection in the tree, a change of the open editor and each gesture in a diagram or the requirements editor. The agent's own actions are left out, so that wait-for-user and the tutor see only what the user did. */
            @Code { glob = "src/command-events.ts"; symbol = "registerCommand"; }
            @Code { glob = "src/agent-ui-driver.ts"; place = "const user = (e: UserEvent)"; }
        }
    }
}

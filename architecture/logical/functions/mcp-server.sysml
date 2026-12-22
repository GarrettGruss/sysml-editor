package FnMcpServer {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of McpServer, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Hosting {
        doc /* Functions of HttpServer about hosting. */
        #SystemFunction action def ServeMcpTools {
            doc /* Answer tool calls over HTTP and refuse requests without the token. */
        }
        #SystemFunction action def PublishServerDiscovery {
            doc /* Write and remove the record that lets a client find the server of a workspace. */
        }
        #SystemFunction action def LoadToolContract {
            doc /* Read the name, description and schemas of every tool from the contract file. */
        }
    }

    package Bridging {
        doc /* Functions of StdioBridge about bridging. */
        #SystemFunction action def BridgeMcpOverStdio {
            doc /* Forward each tool call from stdio to the workspace server and bring back the answer. */
        }
        #SystemFunction action def FindLiveServer {
            doc /* Find the server of a workspace from its discovery record and wait if it is away. */
        }
        #SystemFunction action def RegisterMcpWithAgent {
            doc /* Register the server with an agent (sysml mcp install) and show whether one is live (sysml mcp status). */
        }
    }

    package UiTools {
        doc /* Functions of AgentTools about ui tools. */
        #SystemFunction action def RunEditorCommand {
            doc /* Run an allowlisted editor command for an agent (sysml_ui_command). */
        }
        #SystemFunction action def AnswerEditorPrompt {
            doc /* Answer an open prompt of the editor (sysml_ui_answer). */
        }
        #SystemFunction action def ReadUiState {
            doc /* Report the editor state, a diagram, the requirements editor or the tree (sysml_ui_state, sysml_ui_diagram, sysml_ui_requirements, sysml_ui_tree). */
        }
        #SystemFunction action def TakeScreenshot {
            doc /* Take a picture of the editor window (sysml_ui_screenshot). */
        }
        #SystemFunction action def GuideUser {
            doc /* Highlight an element and wait for the user to act (sysml_ui_highlight, sysml_ui_wait_for_user). */
        }
        #SystemFunction action def ReadEditorContext {
            doc /* Report what the user selected in the diagram, tree, requirements editor or text (sysml_get_editor_context). */
        }
    }

    package AgentHosting {
        doc /* Functions of AgentIntegration about agent hosting. */
        #SystemFunction action def RouteToolCall {
            doc /* Send a model tool to the Rust server and keep UI and live-session tools in the extension. */
        }
        #SystemFunction action def RegisterAgentChannels {
            doc /* Switch the MCP server and the language model tools on or off by the sysml.agent.channels setting. */
        }
        #SystemFunction action def MapAgentPaths {
            doc /* Give agents workspace-relative paths and map them back to files. */
        }
        #SystemFunction action def DriveEditorUi {
            doc /* Run commands and gestures for the UI tools behind the gate and write the audit line. */
        }
        #SystemFunction action def RecordUserCommands {
            doc /* Note the commands the user ran so that wait-for-user can see them. */
        }
    }
}

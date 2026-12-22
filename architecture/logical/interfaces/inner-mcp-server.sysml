package InnerMcpServer {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces below the McpServer subsystem: how the bridge finds the hosted server, how the extension starts it, and how a tool call reaches the tool layer and its UI driver. */
    item def McpDiscoveryRecord {
        doc /* The record that a hosted server writes for a workspace: port, secret token, process and workspace folder, so that a client outside the editor can find and reach it. */
    }
    item def McpHostOptions {
        doc /* What the extension gives the hosted server to start: the workspace folders, the way to run a tool and a log. */
    }
    item def McpRunningServer {
        doc /* A started hosted server: its address and token, and the way to stop it. */
    }
    item def McpUiAction {
        doc /* An action a UI tool asks the editor to run: a command with arguments, an answer to a prompt, a gesture on a diagram or a screenshot. */
    }
    item def AgentGuideText {
        doc /* The text of the agent guides: the skills for each topic and the server instructions. */
    }
    item def McpUiObservation {
        doc /* What the editor reports about itself for the UI tools: its state, the open prompts and messages, the diagram, the requirements editor and the tree. */
    }

    port def McpHostedServerLinkPort {
        doc /* The calling end of McpHostedServerLink: the Node bridge reads the discovery record and sends tool calls to the hosted server. */
        in item mcpDiscoveryRecord : McpDiscoveryRecord;
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def McpHostedServerLink {
        doc /* The Node bridge reads the discovery record that the hosted server writes for a workspace and then sends every tool call and list request to that server over HTTP with its token. */
        end caller : McpHostedServerLinkPort;
        end provider : ~McpHostedServerLinkPort;
        flow of McpDiscoveryRecord from provider.mcpDiscoveryRecord to caller.mcpDiscoveryRecord;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def McpServerHostingPort {
        doc /* The calling end of McpServerHosting: the extension starts the server and receives its handle. */
        out item mcpHostOptions : McpHostOptions;
        in item mcpRunningServer : McpRunningServer;
    }
    interface def McpServerHosting {
        doc /* The extension starts the hosted server for its workspace folders, stops it with the window, and keeps a slow start from leaving a server behind. */
        end caller : McpServerHostingPort;
        end provider : ~McpServerHostingPort;
        flow of McpHostOptions from caller.mcpHostOptions to provider.mcpHostOptions;
        flow of McpRunningServer from provider.mcpRunningServer to caller.mcpRunningServer;
    }

    port def McpToolCallsPort {
        doc /* The calling end of McpToolCalls: the hosted server passes a call and the tool contract and receives the result. */
        out item toolCall : ToolCall;
        out item toolContract : ToolContract;
        in item toolResult : ToolResult;
    }
    interface def McpToolCalls {
        doc /* The hosted server lists and calls the tools of the tool layer, and the tool layer takes its tool definitions from the published contract the server loads. */
        end caller : McpToolCallsPort;
        end provider : ~McpToolCallsPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolContract from caller.toolContract to provider.toolContract;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def McpToolRoutingPort {
        doc /* The calling end of McpToolRouting: the channel host runs tools of the tool layer and receives their result. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def McpToolRouting {
        doc /* The extension side, which holds the tool context, calls the tool layer to list tools and to run the tools the extension answers itself, and brings back the result. */
        end caller : McpToolRoutingPort;
        end provider : ~McpToolRoutingPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def McpUiDrivingPort {
        doc /* The calling end of McpUiDriving: the tool layer asks for an action and receives what the editor shows. */
        out item mcpUiAction : McpUiAction;
        in item mcpUiObservation : McpUiObservation;
    }
    interface def McpUiDriving {
        doc /* A UI tool asks the UI driver of the extension to act on the editor, and the driver answers with what the editor shows. */
        end caller : McpUiDrivingPort;
        end provider : ~McpUiDrivingPort;
        flow of McpUiAction from caller.mcpUiAction to provider.mcpUiAction;
        flow of McpUiObservation from provider.mcpUiObservation to caller.mcpUiObservation;
    }

    port def McpGuideReadingPort {
        doc /* The calling end of McpGuideReading: the hosted server reads the guide texts. */
        in item agentGuideText : AgentGuideText;
    }
    interface def McpGuideReading {
        doc /* The hosted server reads the bundled skills, which it offers as prompts, and the short instructions it sends to every client. */
        end caller : McpGuideReadingPort;
        end provider : ~McpGuideReadingPort;
        flow of AgentGuideText from provider.agentGuideText to caller.agentGuideText;
    }

    port def McpChannelRoutingPort {
        doc /* The calling end of McpChannelRouting: the channel host hands over a tool call and receives the result. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def McpChannelRouting {
        doc /* The channel host, which registers the language model tools and the hosted server, sends each tool call to the router and uses its mapping of agent paths. */
        end caller : McpChannelRoutingPort;
        end provider : ~McpChannelRoutingPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }
}

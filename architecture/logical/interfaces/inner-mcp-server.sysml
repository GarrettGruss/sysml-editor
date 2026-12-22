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
    item def McpUiObservation {
        doc /* What the editor reports about itself for the UI tools: its state, the open prompts and messages, the diagram, the requirements editor and the tree. */
    }

    port def McpDiscoveryLookupPort {
        doc /* The calling end of McpDiscoveryLookup: the bridge asks for the record of a workspace. */
        in item mcpDiscoveryRecord : McpDiscoveryRecord;
    }
    interface def McpDiscoveryLookup {
        doc /* The bridge reads the discovery records that the hosted server writes, to find the live server of a workspace. */
        end caller : McpDiscoveryLookupPort;
        end provider : ~McpDiscoveryLookupPort;
        flow of McpDiscoveryRecord from provider.mcpDiscoveryRecord to caller.mcpDiscoveryRecord;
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
        doc /* The calling end of McpToolRouting: the integration runs tools and implements the UI driver. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
        in item mcpUiAction : McpUiAction;
        out item mcpUiObservation : McpUiObservation;
    }
    interface def McpToolRouting {
        doc /* The extension side calls the tool layer for the tools it keeps, and the tool layer asks the extension's UI driver to act on the editor and to report what it shows. */
        end caller : McpToolRoutingPort;
        end provider : ~McpToolRoutingPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
        flow of McpUiAction from provider.mcpUiAction to caller.mcpUiAction;
        flow of McpUiObservation from caller.mcpUiObservation to provider.mcpUiObservation;
    }
}

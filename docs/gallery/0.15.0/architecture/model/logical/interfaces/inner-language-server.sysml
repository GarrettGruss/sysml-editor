package InnerLanguageServer {
    private import Arch::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    doc /* The interfaces below the LanguageServer subsystem: how the request loop reaches the services that hold project state, plan edits, format text and follow a change into dependent projects, and how it serves local socket clients. */
    item def ServerSocketEvent {
        doc /* Something a local client did on the socket: it connected, sent a request or a notification, or left. */
    }
    item def ServerProjectQuery {
        doc /* A question about which project a file, an element name or a tool call belongs to. */
    }
    item def ServerProjectChoice {
        doc /* The project model that answers a request, or a refusal that names the projects when the choice is ambiguous. */
    }
    item def ServerPlanRequest {
        doc /* An edit intent or a diagram question from the client, with the project it is for. */
    }
    item def ServerPlanAnswer {
        doc /* The plan of text edits and file changes that an intent produced, or the diagram model that was asked for. */
    }
    item def ServerFormatRequest {
        doc /* A request to format one file, a range of it, or every file of a project, with the options of the request. */
    }
    item def ServerFormatEdits {
        doc /* The line edits that bring the text to its formatted form, or a message that says why it cannot be formatted. */
    }
    item def ServerFollowRequest {
        doc /* A rename or delete done in one project, to be carried into the open projects that depend on it. */
    }
    item def ServerFollowPlan {
        doc /* The changes in each dependent project, and the dependents that are only known on disk. */
    }

    port def ServerSocketHandlingPort {
        doc /* The calling end of ServerSocketHandling: the request loop hands over socket events and takes back the tool calls clients make. */
        out item serverSocketEvent : ServerSocketEvent;
        in item toolCall : ToolCall;
        out item toolResult : ToolResult;
    }
    interface def ServerSocketHandling {
        doc /* The request loop passes every event of the local socket to the clients part, which answers model requests on the loop's model, asks it to run tools and operations, and brings the results back to the clients. */
        end caller : ServerSocketHandlingPort;
        end provider : ~ServerSocketHandlingPort;
        flow of ServerSocketEvent from caller.serverSocketEvent to provider.serverSocketEvent;
        flow of ToolCall from provider.toolCall to caller.toolCall;
        flow of ToolResult from caller.toolResult to provider.toolResult;
    }

    port def ServerProjectLookupPort {
        doc /* The calling end of ServerProjectLookup: the loop asks which project holds something and receives the model. */
        out item serverProjectQuery : ServerProjectQuery;
        in item serverProjectChoice : ServerProjectChoice;
    }
    interface def ServerProjectLookup {
        doc /* The request loop asks the project state which project model a file, an element or a request belongs to, and keeps the answer's project label and ID bookkeeping. */
        end caller : ServerProjectLookupPort;
        end provider : ~ServerProjectLookupPort;
        flow of ServerProjectQuery from caller.serverProjectQuery to provider.serverProjectQuery;
        flow of ServerProjectChoice from provider.serverProjectChoice to caller.serverProjectChoice;
    }

    port def ServerPlanRoutingPort {
        doc /* The calling end of ServerPlanRouting: the loop passes an intent and receives the plan. */
        out item serverPlanRequest : ServerPlanRequest;
        in item serverPlan : ServerPlanAnswer;
    }
    interface def ServerPlanRouting {
        doc /* The request loop hands model/plan, model/preview and model/diagram requests to the plan service, which answers from the live model. */
        end caller : ServerPlanRoutingPort;
        end provider : ~ServerPlanRoutingPort;
        flow of ServerPlanRequest from caller.serverPlanRequest to provider.serverPlanRequest;
        flow of ServerPlanAnswer from provider.serverPlan to caller.serverPlan;
    }

    port def ServerFormatRoutingPort {
        doc /* The calling end of ServerFormatRouting: the loop passes a format request and receives the edits. */
        out item serverFormatRequest : ServerFormatRequest;
        in item serverFormatEdits : ServerFormatEdits;
    }
    interface def ServerFormatRouting {
        doc /* The request loop hands the formatting requests to the format service, which works on the text of the open buffers. */
        end caller : ServerFormatRoutingPort;
        end provider : ~ServerFormatRoutingPort;
        flow of ServerFormatRequest from caller.serverFormatRequest to provider.serverFormatRequest;
        flow of ServerFormatEdits from provider.serverFormatEdits to caller.serverFormatEdits;
    }

    port def ServerFollowRoutingPort {
        doc /* The calling end of ServerFollowRouting: the loop passes a rename or delete and receives the follow-up plan. */
        out item serverFollowRequest : ServerFollowRequest;
        in item serverFollowPlan : ServerFollowPlan;
    }
    interface def ServerFollowRouting {
        doc /* The request loop asks the follow service to carry a rename or delete into the open projects that depend on the edited one. */
        end caller : ServerFollowRoutingPort;
        end provider : ~ServerFollowRoutingPort;
        flow of ServerFollowRequest from caller.serverFollowRequest to provider.serverFollowRequest;
        flow of ServerFollowPlan from provider.serverFollowPlan to caller.serverFollowPlan;
    }
}

package FlowAgentSessions {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    private import InterfacesL1::*;
    private import Context::*;
    private import SystemStructure::*;
    private import CliStructure::Cli;
    private import RustCoreStructure::RustCore;
    private import LanguageServerStructure::LanguageServer;
    private import ExtensionHostStructure::ExtensionHost;
    private import McpServerStructure::McpServer;
    private import DiagramWebviewStructure::DiagramWebview;
    doc /* The flows of an AI agent that works on a model through the tools of the editor: a refactor and how the editor applies it, reading what the user looks at, reading unsaved text from the command line, the editor following the agent's text, driving the editor, and teaching the user. An agent writes SysML text itself and runs sysml check, which reads only the files on disk (see CheckModelInCi); the tools are for refactors, diagrams and what only the editor knows. */

    #OperationalActivity use case def AgentRefactorsWithTool {
        doc /* An AI agent renames an element with a model tool; the server plans it and the open editor applies it to all files, or the server writes the files itself when no editor is attached. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        perform action steps : AgentRefactorsWithToolFlow;
    }
    #UserFlow action def AgentRefactorsWithToolFlow {
        doc /* The agent starts sysml mcp, which sends the tool call to the live language server over its local socket. The core plans the rename. With an editor attached the server hands the plan to it and waits for its answer (EditorAppliesAgentPlan); without one the server writes the files itself. The answer goes back to the agent. */
        attribute editorIsAttached : Boolean;
        attribute serverIsLive : Boolean;
        part aiAgent : Context::AiAgent {
            perform action callRenameTool {
                doc /* The agent calls sysml_rename_element with the qualified name and the new name. */
            }
            perform action readAnswer {
                doc /* The agent reads what was changed, or the reason why nothing was (also that a server did not answer), and the note about a server on the other side. */
            }
        }
        part mcpServer : McpServer {
            perform action takeToolCall : FnMcpServer::Bridging::ServeMcpOnStdio {
                doc /* The command sysml mcp takes the tools/call message from the agent on standard input. */
            }
            perform action sendToLiveServer : FnMcpServer::Bridging::CallLiveServerOnce {
                doc /* The command finds the live server from the discovery records of the workspace folder and of the folders above it, waits up to 5 seconds for a server that answers late, and sends the call over the local socket. If a server runs and still does not answer, or has no socket, the call fails with what to do and nothing is written to the files. */
            }
            perform action runOnFiles : FnMcpServer::Bridging::RunToolHeadless {
                doc /* No live server (the usual case without VS Code): the command runs the tool on the files of the workspace itself, applies the plan to the files and refuses the tools that need the editor. When a server on the other side of WSL or in a container left a record, the answer says so once. */
            }
            perform action replyToAgent : FnMcpServer::Bridging::ServeMcpOnStdio {
                doc /* The command writes the answer to the agent on standard output. */
            }
        }
        part languageServer : LanguageServer {
            perform action runTool : FnLanguageServer::Serving::RunToolRequest {
                doc /* The server runs the tool on its live model, with the text of the open buffers. */
            }
            perform action handPlanToEditor : FnLanguageServer::Sockets::RelayReverseRequest {
                doc /* The server passes the plan to the editor as a request of its own and waits for the editor's answer. */
            }
            perform action bringBackAnswer : FnLanguageServer::Sockets::RelayReverseRequest {
                doc /* The server takes the editor's answer, that the plan was applied or why not, back to the socket client. */
            }
            perform action writePlanToDisk : FnLanguageServer::Serving::WritePlanToDisk {
                doc /* With no editor attached the server writes the plan to the files itself, all or none, and loads them again. */
            }
        }
        part rustCore : RustCore {
            perform action callTool : FnRustCoreEdit::Dispatch::CallTool {
                doc /* The core finds the tool by name, checks its input and runs it on the model snapshot. */
            }
            perform action planRename : FnRustCoreEdit::Refactoring::PlanRename {
                doc /* The core plans the rename of the element and of every reference to it, or refuses when a name would then resolve to something else. */
            }
        }
        first start then aiAgent.callRenameTool;
        succession flow toolCallFromAgent of ToolCall from aiAgent.callRenameTool to mcpServer.takeToolCall {
            @Via { interfaceName = "agentToolBridge"; }
        }
        decide liveCheck;
        first mcpServer.takeToolCall then liveCheck;
        first liveCheck if serverIsLive then mcpServer.sendToLiveServer;
        first liveCheck if not serverIsLive then mcpServer.runOnFiles;
        first mcpServer.runOnFiles then mcpServer.replyToAgent;
        succession flow toolCall of ToolCall from mcpServer.sendToLiveServer to languageServer.runTool {
            @Via { interfaceName = "localSocketProtocol"; }
        }
        succession flow askTool of CoreRequest from languageServer.runTool to rustCore.callTool {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first rustCore.callTool then rustCore.planRename;
        decide editorCheck;
        first rustCore.planRename then editorCheck;
        first editorCheck if editorIsAttached then languageServer.handPlanToEditor;
        first editorCheck if not editorIsAttached then languageServer.writePlanToDisk;
        flow plannedForEditor of CoreResult from rustCore.planRename to languageServer.handPlanToEditor {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow plannedForDisk of CoreResult from rustCore.planRename to languageServer.writePlanToDisk {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first languageServer.handPlanToEditor then languageServer.bringBackAnswer;
        succession flow answerFromEditor of ToolResult from languageServer.bringBackAnswer to mcpServer.replyToAgent {
            @Via { interfaceName = "localSocketProtocol"; }
        }
        succession flow answerFromDisk of ToolResult from languageServer.writePlanToDisk to mcpServer.replyToAgent {
            @Via { interfaceName = "localSocketProtocol"; }
        }
        succession flow answerToAgent of ToolResult from mcpServer.replyToAgent to aiAgent.readAnswer {
            @Via { interfaceName = "agentToolBridge"; }
        }
        first aiAgent.readAnswer then done;
    }

    #OperationalActivity use case def EditorAppliesAgentPlan {
        doc /* The open editor applies a plan that the server made for an agent, as it applies every model edit, and protects the text of the user. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : EditorAppliesAgentPlanFlow;
    }
    #UserFlow action def EditorAppliesAgentPlanFlow {
        doc /* The extension brings its open documents up to date with the disk; a plan that edits a file with unsaved text that also changed on disk is refused, and so is a plan made for text that has changed since. The user sees the edit appear, saved; a refusal is only a reason that goes back to the agent. */
        attribute noConflictWithDisk : Boolean;
        attribute planIsCurrent : Boolean;
        part languageServer : LanguageServer {
            perform action handPlanToEditor : FnLanguageServer::Sockets::RelayReverseRequest {
                doc /* The server sends the plan to the editor as the request sysml/applyPlan. */
            }
            perform action bringBackAnswer : FnLanguageServer::Sockets::RelayReverseRequest {
                doc /* The server takes the editor's answer back to the agent's connection. */
            }
        }
        part extensionHost : ExtensionHost {
            perform action takeServerRequest : FnExtensionHost::Server::AnswerServerRequest {
                doc /* The extension takes the server's request and starts the check of the plan. */
            }
            perform action applyExternalPlan : FnExtensionHost::Editing::ApplyExternalPlan {
                doc /* The extension applies the plan through the same path as every model edit, after checking that the text it was planned for is still the text of the editors. */
            }
            perform action writeAndSave : FnExtensionHost::Applying::ApplyPlanToWorkspace {
                doc /* The edits are applied as one workspace edit, new files are created, the files are saved and the open diagrams follow. */
            }
            perform action answerRefused : FnExtensionHost::Server::AnswerServerRequest {
                doc /* The extension answers that nothing was changed and gives the reason; the user sees no message. */
            }
        }
        part mcpServer : McpServer {
            perform action checkAgainstDisk : FnMcpServer::AgentHosting::RefuseConflictingPlan {
                doc /* The router brings the open documents up to date with the disk and looks for a file of the plan that has unsaved text and also changed on disk. */
            }
        }
        part modeler : Context::Modeler {
            perform action seeEdit {
                doc /* The modeler sees the renamed names in the open files, already saved. */
            }
        }
        first start then languageServer.handPlanToEditor;
        succession flow applyPlanRequest of LspServerMessage from languageServer.handPlanToEditor to extensionHost.takeServerRequest {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow planToCheck of ToolResult from extensionHost.takeServerRequest to mcpServer.checkAgainstDisk {
            @Via { interfaceName = "agentToolHosting"; }
        }
        decide diskCheck;
        first mcpServer.checkAgainstDisk then diskCheck;
        first diskCheck if noConflictWithDisk then extensionHost.applyExternalPlan;
        first diskCheck if not noConflictWithDisk then extensionHost.answerRefused;
        flow planAllowed of ToolCall from mcpServer.checkAgainstDisk to extensionHost.applyExternalPlan {
            @Via { interfaceName = "agentToolHosting"; }
        }
        flow conflictReason of ToolCall from mcpServer.checkAgainstDisk to extensionHost.answerRefused {
            @Via { interfaceName = "agentToolHosting"; }
        }
        decide staleCheck;
        first extensionHost.applyExternalPlan then staleCheck;
        first staleCheck if planIsCurrent then extensionHost.writeAndSave;
        first staleCheck if not planIsCurrent then extensionHost.answerRefused;
        succession flow applied of LspClientAnswer from extensionHost.writeAndSave to languageServer.bringBackAnswer {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow refused of LspClientAnswer from extensionHost.answerRefused to languageServer.bringBackAnswer {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow editShown of ContextInterfaces::ScreenUpdate from extensionHost.writeAndSave to modeler.seeEdit {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first languageServer.bringBackAnswer then done;
        first modeler.seeEdit then done;
    }
    part def AgentRefactorsWithToolSequence {
        doc /* The order of the messages between the command sysml mcp, the server, the core and the editor when an agent renames an element. */
        part mcpServer : McpServer;
        part languageServer : LanguageServer;
        part rustCore : RustCore;
        part extensionHost : ExtensionHost;
        message toolCall of ToolCall from mcpServer to languageServer;
        message askTool of CoreRequest from languageServer to rustCore;
        message plannedForEditor of CoreResult from rustCore to languageServer;
        message applyPlanRequest of LspServerMessage from languageServer to extensionHost;
        message planToCheck of ToolResult from extensionHost to mcpServer;
        message planAllowed of ToolCall from mcpServer to extensionHost;
        message applied of LspClientAnswer from extensionHost to languageServer;
        message answerFromEditor of ToolResult from languageServer to mcpServer;
    }

    #OperationalActivity use case def AgentReadsEditorContext {
        doc /* An AI agent asks what the user is looking at and gets the open surface and the selected elements. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        actor aiAgent : AiAgent;
        perform action steps : AgentReadsEditorContextFlow;
    }
    #UserFlow action def AgentReadsEditorContextFlow {
        doc /* The editor notes each selection of the user; when the agent calls sysml_get_editor_context the hosted server checks who calls, the router sends the tool to the extension, the input is checked against the schema, and the extension joins the noted selection with the open diagram. */
        part modeler : Context::Modeler {
            perform action selectElement {
                doc /* The modeler selects an element in the Model view, a diagram or the requirements editor. */
            }
        }
        part aiAgent : Context::AiAgent {
            perform action askContext {
                doc /* The agent calls sysml_get_editor_context over HTTP. */
            }
            perform action readContext {
                doc /* The agent reads the surface, the selection and the open diagram. */
            }
        }
        part extensionHost : ExtensionHost {
            perform action noteSelection : FnExtensionHost::Lifecycle::TrackEditorSelection {
                doc /* The extension remembers which tree nodes, text range, diagram items and requirements are selected; the newest selection stays, and the late echo of an older one never replaces it. */
            }
            perform action joinWithOpenDiagram : FnExtensionHostDiagram::Agent::ReadEditorContextTool {
                doc /* The extension joins the noted selection with the diagram that is open and answers. */
            }
        }
        part mcpServer : McpServer {
            perform action keepSelection : FnMcpServer::UiTools::ReadEditorContext {
                doc /* The tool layer keeps which surface the user used last and what is selected in it. */
            }
            perform action acceptCall : FnMcpServer::Hosting::ServeMcpTools {
                doc /* The hosted server accepts the call only from the loopback address, with the right host name and the secret token, and not from a browser. */
            }
            perform action routeCall : FnMcpServer::AgentHosting::RouteToolCall {
                doc /* The router keeps this tool in the extension, because only the extension knows the open diagram. */
            }
            perform action checkInput : FnMcpServer::UiTools::CheckToolInput {
                doc /* The tool layer checks the input against the schema of the tool before the handler sees it. */
            }
            perform action replyToAgent : FnMcpServer::Hosting::ServeMcpTools {
                doc /* The hosted server returns the answer to the agent. */
            }
        }
        first start then modeler.selectElement;
        succession flow selectionMade of ContextInterfaces::UserAction from modeler.selectElement to extensionHost.noteSelection {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow selectionNoted of EditorContext from extensionHost.noteSelection to mcpServer.keepSelection {
            @Via { interfaceName = "agentToolHosting"; }
        }
        first mcpServer.keepSelection then aiAgent.askContext;
        succession flow contextCall of ToolCall from aiAgent.askContext to mcpServer.acceptCall {
            @Via { interfaceName = "agentToolHttp"; }
        }
        first mcpServer.acceptCall then mcpServer.routeCall;
        first mcpServer.routeCall then mcpServer.checkInput;
        succession flow askContext of ToolCall from mcpServer.checkInput to extensionHost.joinWithOpenDiagram {
            @Via { interfaceName = "agentToolHosting"; }
        }
        succession flow contextAnswer of EditorContext from extensionHost.joinWithOpenDiagram to mcpServer.replyToAgent {
            @Via { interfaceName = "agentToolHosting"; }
        }
        succession flow answerToAgent of ToolResult from mcpServer.replyToAgent to aiAgent.readContext {
            @Via { interfaceName = "agentToolHttp"; }
        }
        first aiAgent.readContext then done;
    }

    #OperationalActivity use case def QueryWithUnsavedEditorText {
        doc /* An AI agent or a script queries or validates the model from the command line and sees the text the editor holds, not only the saved files. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        perform action steps : QueryWithUnsavedEditorTextFlow;
    }
    #UserFlow action def QueryWithUnsavedEditorTextFlow {
        doc /* sysml query and sysml validate look for the live server of the folder. When one answers they ask it which open documents have unsaved edits and read those texts over the files; without a server they read the files alone. Several servers and no choice (--pid), a server that runs but does not answer within 5 seconds of waiting, or one that does not answer the question within 10 seconds, end with exit code 4. (sysml check does not do this: it reads only the disk.) */
        attribute serverChoiceIsClear : Boolean;
        attribute serverIsLive : Boolean;
        part aiAgent : Context::AiAgent {
            perform action typeQuery {
                doc /* The agent types sysml query with a name pattern or a kind. */
            }
            perform action readMatches {
                doc /* The agent reads the matching elements with their SysML kind (for example part def) and their lines counted from 1, and a note that says which files were read from the editor. */
            }
        }
        part cli : Cli {
            perform action runQuery : FnCli::Verbs::QueryElements {
                doc /* The command takes the options and the folder. */
            }
            perform action findLiveServer : FnCli::Access::RouteToLiveServer {
                doc /* The command reads the discovery records of the folder and of the folders above it, drops the dead ones, waits up to 5 seconds for a server that answers late, and chooses the server. */
            }
            perform action askForUnsavedText : FnCli::Verbs::ReadUnsavedEditorText {
                doc /* The command asks the server which open documents have unsaved edits. */
            }
            perform action loadFilesAndUnsavedText : FnCli::Access::LoadWorkspaceFromDisk {
                doc /* The command reads the files and lays the unsaved texts over them; nothing is written. */
            }
            perform action printMatches : FnCli::Commands::WrapInEnvelope {
                doc /* The command prints the matches with kind and lines, and the note (once, also about a server on the other side), as text or JSON. */
            }
            perform action printServerProblem : FnCli::Commands::WrapInEnvelope {
                doc /* The command says which servers match, or that the server runs but did not answer, and exits with 4; no file is read instead. */
            }
        }
        part mcpServer : McpServer {
            perform action askLiveServer : FnMcpServer::Bridging::CallLiveServerOnce {
                doc /* The socket code sends the question sysml/unsaved to the server and waits up to 10 seconds. */
            }
        }
        part languageServer : LanguageServer {
            perform action listUnsavedDocuments : FnLanguageServer::Serving::ReportUnsavedText {
                doc /* The server answers the path and text of each open document with unsaved edits. */
            }
        }
        part rustCore : RustCore {
            perform action indexModel : FnRustCore::Indexing::IndexWorkspace {
                doc /* The core indexes the files with the unsaved texts and answers the query. */
            }
        }
        first start then aiAgent.typeQuery;
        succession flow typedQuery of CommandArguments from aiAgent.typeQuery to cli.runQuery {
            @Via { interfaceName = "agentCommandLine"; }
        }
        first cli.runQuery then cli.findLiveServer;
        decide liveServerFound;
        first cli.findLiveServer then liveServerFound;
        first liveServerFound if not serverChoiceIsClear then cli.printServerProblem;
        first liveServerFound if serverChoiceIsClear and serverIsLive then cli.askForUnsavedText;
        first liveServerFound if serverChoiceIsClear and not serverIsLive then cli.loadFilesAndUnsavedText;
        succession flow askUnsaved of ToolCall from cli.askForUnsavedText to mcpServer.askLiveServer {
            @Via { interfaceName = "bridgeCommandHosting"; }
        }
        succession flow unsavedQuestion of ToolCall from mcpServer.askLiveServer to languageServer.listUnsavedDocuments {
            @Via { interfaceName = "localSocketProtocol"; }
        }
        succession flow unsavedTexts of ToolResult from languageServer.listUnsavedDocuments to mcpServer.askLiveServer {
            @Via { interfaceName = "localSocketProtocol"; }
        }
        succession flow textsBackToCommand of ToolResult from mcpServer.askLiveServer to cli.loadFilesAndUnsavedText {
            @Via { interfaceName = "bridgeCommandHosting"; }
        }
        succession flow askIndex of CoreRequest from cli.loadFilesAndUnsavedText to rustCore.indexModel {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        succession flow elements of CoreResult from rustCore.indexModel to cli.printMatches {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        succession flow matchesOutput of Envelope from cli.printMatches to aiAgent.readMatches {
            @Via { interfaceName = "agentCommandLine"; }
        }
        succession flow exitFour of Envelope from cli.printServerProblem to aiAgent.readMatches {
            @Via { interfaceName = "agentCommandLine"; }
        }
        first aiAgent.readMatches then done;
    }
    part def QueryWithUnsavedEditorTextSequence {
        doc /* The order of the calls when sysml query asks a running editor for its unsaved text. */
        part cli : Cli;
        part mcpServer : McpServer;
        part languageServer : LanguageServer;
        part rustCore : RustCore;
        message askUnsaved of ToolCall from cli to mcpServer;
        message unsavedQuestion of ToolCall from mcpServer to languageServer;
        message unsavedTexts of ToolResult from languageServer to mcpServer;
        message textsBackToCommand of ToolResult from mcpServer to cli;
        message askIndex of CoreRequest from cli to rustCore;
        message elements of CoreResult from rustCore to cli;
    }

    #OperationalActivity use case def EditorFollowsAgentTextEdits {
        doc /* An AI agent writes SysML text into a file and the open editor shows the new problems and the new model at once. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        actor modeler : Modeler;
        perform action steps : EditorFollowsAgentTextEditsFlow;
    }
    #UserFlow action def EditorFollowsAgentTextEditsFlow {
        doc /* The agent writes the file with its own tools, outside the editor. The server sees the change on disk, reparses that file and checks it at once, sends its problems and announces the change so that the editor refreshes its model; the files that depend on it are checked afterwards, when the server has nothing else to do, which keeps typing fast. */
        part languageServer : LanguageServer {
            perform action seeFileChange : FnLanguageServer::Serving::WatchWorkspaceFiles {
                doc /* The server learns that a file changed on disk, from its own watcher and from the language client's. */
            }
            perform action sendProblems : FnLanguageServer::Serving::PublishDiagnostics {
                doc /* The server sends the problems of the changed file to the editor. */
            }
            perform action announceChange : FnLanguageServer::Serving::AnnounceModelChange {
                doc /* The server tells the editor which documents changed, and which others are affected, with the new revision. */
            }
            perform action sendDependentProblems : FnLanguageServer::Serving::PublishDiagnostics {
                doc /* The server sends the problems of the dependent files, a few at a time, when it is idle. */
            }
        }
        part rustCore : RustCore {
            perform action reparseFile : FnRustCore::Indexing::UpdateDocument {
                doc /* The core reads the new text of that one file and refreshes the name indexes it touches. */
            }
            perform action findAffectedFiles : FnRustCore::Indexing::FindDependentDocuments {
                doc /* The core finds the files whose names or problems can change with it. */
            }
            perform action checkChangedFile : FnRustCore::Indexing::DiagnoseChangedDocuments {
                doc /* The core checks the changed file now. */
            }
            perform action checkDependents : FnRustCore::Indexing::DiagnoseChangedDocuments {
                doc /* Later the core checks the dependent files, one chunk at a time, against the newest text. */
            }
        }
        part extensionHost : ExtensionHost {
            perform action refreshMirror : FnExtensionHost::Mirror::MirrorServerModel {
                doc /* The extension fetches the changed documents into its copy of the model. */
            }
            perform action refreshTree : FnExtensionHost::Tree::RefreshModelTree {
                doc /* The Model view refreshes and keeps its selection. */
            }
        }
        part modeler : Context::Modeler {
            perform action seeNewModel {
                doc /* The modeler sees the problem markers and the new tree. */
            }
        }
        first start then languageServer.seeFileChange;
        succession flow askReparse of CoreRequest from languageServer.seeFileChange to rustCore.reparseFile {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first rustCore.reparseFile then rustCore.findAffectedFiles;
        first rustCore.findAffectedFiles then rustCore.checkChangedFile;
        succession flow problems of CoreResult from rustCore.checkChangedFile to languageServer.sendProblems {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first languageServer.sendProblems then languageServer.announceChange;
        succession flow modelChanged of LspServerMessage from languageServer.announceChange to extensionHost.refreshMirror {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first extensionHost.refreshMirror then extensionHost.refreshTree;
        succession flow treeShown of ContextInterfaces::ScreenUpdate from extensionHost.refreshTree to modeler.seeNewModel {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow secondPass of CoreRequest from languageServer.announceChange to rustCore.checkDependents {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow dependentProblems of CoreResult from rustCore.checkDependents to languageServer.sendDependentProblems {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first modeler.seeNewModel then done;
        first languageServer.sendDependentProblems then done;
    }

    #OperationalActivity use case def AgentDrivesEditorUi {
        doc /* An AI agent performs a gesture on the open diagram as a user would, when the user has allowed it. The same checks apply to every UI tool; running a command and taking a screenshot are further calls of the same kind. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        perform action steps : AgentDrivesEditorUiFlow;
    }
    #UserFlow action def AgentDrivesEditorUiFlow {
        doc /* One tool call: the hosted server accepts it, the router keeps it in the extension, the input is checked against the schema, and the gate (a user setting and a trusted workspace) lets it pass or answers with the setting to change. Then the driver sends the gesture to the diagram editor, which posts it to the page; the result goes back the same way. */
        attribute uiControlAllowed : Boolean;
        part aiAgent : Context::AiAgent {
            perform action callGestureTool {
                doc /* The agent calls sysml_ui_diagram with a gesture, for example a click on a node. */
            }
            perform action readAnswer {
                doc /* The agent reads the observation of the diagram after the gesture, or the setting it must ask the user to turn on. */
            }
        }
        part mcpServer : McpServer {
            perform action acceptCall : FnMcpServer::Hosting::ServeMcpTools {
                doc /* The hosted server accepts the call only from the loopback address, with the right host name and the secret token, and not from a browser. */
            }
            perform action routeCall : FnMcpServer::AgentHosting::RouteToolCall {
                doc /* The router keeps every UI tool in the extension. */
            }
            perform action checkInput : FnMcpServer::UiTools::CheckToolInput {
                doc /* The tool layer checks the input against the schema of the tool. */
            }
            perform action checkGate : FnMcpServer::UiTools::GateUiControl {
                doc /* The tool layer writes the audit line and checks that the user turned UI control on in the user settings and that the workspace is trusted. */
            }
            perform action sayWhichSettingToChange : FnMcpServer::UiTools::GateUiControl {
                doc /* The tool layer refuses and names the setting to change; nothing in the editor is touched. */
            }
            perform action sendGesture : FnMcpServer::AgentHosting::DriveEditorUi {
                doc /* The driver runs the gesture as an action of the agent, so that the user's own events are not mixed with it. */
            }
            perform action replyToAgent : FnMcpServer::Hosting::ServeMcpTools {
                doc /* The hosted server returns the observation to the agent. */
            }
        }
        part extensionHost : ExtensionHost {
            perform action runGesture : FnExtensionHostDiagram::Agent::RunGestureForAgent {
                doc /* The diagram editor posts the gesture to the page and waits for what the page measured. */
            }
            perform action returnResult : FnExtensionHostDiagram::Agent::RunGestureForAgent {
                doc /* The diagram editor fails the call when it dropped a model edit for a stale generation, else returns the result. */
            }
        }
        part diagramWebview : DiagramWebview {
            perform action performGesture : FnDiagramWebview::Page::RunTestGesture {
                doc /* The page performs the gesture as a user would and reports what moved. */
            }
        }
        first start then aiAgent.callGestureTool;
        succession flow toolCall of ToolCall from aiAgent.callGestureTool to mcpServer.acceptCall {
            @Via { interfaceName = "agentToolHttp"; }
        }
        first mcpServer.acceptCall then mcpServer.routeCall;
        first mcpServer.routeCall then mcpServer.checkInput;
        first mcpServer.checkInput then mcpServer.checkGate;
        decide gate;
        first mcpServer.checkGate then gate;
        first gate if uiControlAllowed then mcpServer.sendGesture;
        first gate if not uiControlAllowed then mcpServer.sayWhichSettingToChange;
        succession flow gestureCall of UiGesture from mcpServer.sendGesture to extensionHost.runGesture {
            @Via { interfaceName = "agentToolHosting"; }
        }
        succession flow gestureMessage of DiagramToDraw from extensionHost.runGesture to diagramWebview.performGesture {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow pageAnswer of DiagramIntent from diagramWebview.performGesture to extensionHost.returnResult {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow gestureResult of UiGestureResult from extensionHost.returnResult to mcpServer.replyToAgent {
            @Via { interfaceName = "agentToolHosting"; }
        }
        succession flow answerToAgent of ToolResult from mcpServer.replyToAgent to aiAgent.readAnswer {
            @Via { interfaceName = "agentToolHttp"; }
        }
        succession flow refusalToAgent of ToolResult from mcpServer.sayWhichSettingToChange to aiAgent.readAnswer {
            @Via { interfaceName = "agentToolHttp"; }
        }
        first aiAgent.readAnswer then done;
    }

    #OperationalActivity use case def TutorGuidesUser {
        doc /* An AI agent teaches the user by highlighting an element of the open diagram and waiting until the user acts on it. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        actor modeler : Modeler;
        perform action steps : TutorGuidesUserFlow;
    }
    #UserFlow action def TutorGuidesUserFlow {
        doc /* Highlight and wait are two tool calls of the agent. The highlight passes the gate (the tutor setting or UI control, in a trusted workspace) and is drawn on the diagram page; the user's click goes back to the extension and is noted as a user event, which ends the agent's wait. The wait can also time out. */
        attribute tutorAllowed : Boolean;
        part aiAgent : Context::AiAgent {
            perform action callHighlightTool {
                doc /* The agent calls sysml_ui_highlight with a short callout, then sysml_ui_wait_for_user. */
            }
            perform action readEvent {
                doc /* The agent reads the kind and id of what the user did, or that the wait timed out, and checks the model before it goes on. */
            }
        }
        part mcpServer : McpServer {
            perform action checkGate : FnMcpServer::UiTools::GateUiControl {
                doc /* The tool layer checks that the tutor or UI control setting is on and that the workspace is trusted. */
            }
            perform action sayWhichSettingToChange : FnMcpServer::UiTools::GateUiControl {
                doc /* The tool layer refuses and names the setting to change. */
            }
            perform action askForHighlight : FnMcpServer::UiTools::GuideUser {
                doc /* The tool layer asks the diagram editor to highlight the node with the callout. */
            }
            perform action noteUserAction : FnMcpServer::AgentHosting::RecordUserCommands {
                doc /* The driver notes the kind and id of what the user did, and leaves out the agent's own actions. */
            }
            perform action endWait : FnMcpServer::UiTools::GuideUser {
                doc /* The waiting call returns the event, or reports a time-out after the time the agent allowed. */
            }
        }
        part extensionHost : ExtensionHost {
            perform action sendHighlight : FnExtensionHostDiagram::DiagramEditing::ShowTutorHighlight {
                doc /* The diagram editor asks the page to dim itself and spotlight the node. */
            }
            perform action takeUserIntent : FnExtensionHostDiagram::DiagramEditing::HandleWebviewIntent {
                doc /* The diagram editor takes what the user asked for on the page and tells the driver that the user did something. */
            }
        }
        part diagramWebview : DiagramWebview {
            perform action drawHighlight : FnDiagramWebview::Support::HighlightForTutor {
                doc /* The page draws the dimmed backdrop, the frame around the node and the callout with a close button. */
            }
            perform action takeUserClick : FnDiagramWebview::PointerGestures::SelectAndMoveNodes {
                doc /* The page takes the user's click on the node as a selection. */
            }
        }
        part modeler : Context::Modeler {
            perform action clickHighlightedNode {
                doc /* The modeler tries the step that the callout asks for. */
            }
        }
        first start then aiAgent.callHighlightTool;
        succession flow highlightCall of ToolCall from aiAgent.callHighlightTool to mcpServer.checkGate {
            @Via { interfaceName = "agentToolBridge"; }
        }
        decide gate;
        first mcpServer.checkGate then gate;
        first gate if tutorAllowed then mcpServer.askForHighlight;
        first gate if not tutorAllowed then mcpServer.sayWhichSettingToChange;
        succession flow highlightRequest of ToolCall from mcpServer.askForHighlight to extensionHost.sendHighlight {
            @Via { interfaceName = "agentToolHosting"; }
        }
        succession flow showHighlight of DiagramToDraw from extensionHost.sendHighlight to diagramWebview.drawHighlight {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first diagramWebview.drawHighlight then modeler.clickHighlightedNode;
        succession flow click of ContextInterfaces::UserAction from modeler.clickHighlightedNode to diagramWebview.takeUserClick {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow userIntent of DiagramIntent from diagramWebview.takeUserClick to extensionHost.takeUserIntent {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow userActed of ToolResult from extensionHost.takeUserIntent to mcpServer.noteUserAction {
            @Via { interfaceName = "agentToolHosting"; }
        }
        first mcpServer.noteUserAction then mcpServer.endWait;
        succession flow eventToAgent of ToolResult from mcpServer.endWait to aiAgent.readEvent {
            @Via { interfaceName = "agentToolBridge"; }
        }
        succession flow refusalToAgent of ToolResult from mcpServer.sayWhichSettingToChange to aiAgent.readEvent {
            @Via { interfaceName = "agentToolBridge"; }
        }
        first aiAgent.readEvent then done;
    }
}

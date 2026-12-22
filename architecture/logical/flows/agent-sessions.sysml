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
    doc /* The flows of an AI agent that works on a model through the tools of the editor: a refactor, reading what the user looks at, reading unsaved text from the command line, driving the editor, and teaching the user. */

    #OperationalActivity use case def AgentRefactorsWithTool {
        doc /* An AI agent renames an element with a model tool and the open editor applies the change to all files at once, saved. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        actor modeler : Modeler;
        perform action steps : AgentRefactorsWithToolFlow;
    }
    #UserFlow action def AgentRefactorsWithToolFlow {
        doc /* The agent's tool call reaches the live language server over its local socket; the core plans the rename, the server hands the plan to the editor, which applies it unless the text has changed meanwhile, and the answer goes back to the agent. */
        attribute planIsCurrent : Boolean;
        part mcpServer : McpServer {
            perform action takeToolCall : FnMcpServer::Bridging::ServeMcpOnStdio;
            perform action sendToLiveServer : FnMcpServer::Bridging::CallLiveServerOnce;
            perform action replyToAgent : FnMcpServer::Bridging::ServeMcpOnStdio;
        }
        part languageServer : LanguageServer {
            perform action runTool : FnLanguageServer::Serving::RunToolRequest;
            perform action handPlanToEditor : FnLanguageServer::Sockets::RelayReverseRequest;
            perform action bringBackAnswer : FnLanguageServer::Sockets::RelayReverseRequest;
        }
        part rustCore : RustCore {
            perform action callTool : FnRustCoreEdit::Dispatch::CallTool;
            perform action planRename : FnRustCoreEdit::Refactoring::PlanRename;
        }
        part extensionHost : ExtensionHost {
            perform action takeServerRequest : FnExtensionHost::Server::AnswerServerRequest;
            perform action checkPlanAgainstText : FnExtensionHost::Editing::ApplyExternalPlan;
            perform action writeAndSaveFiles : FnExtensionHost::Applying::ApplyPlanToWorkspace;
            perform action refuseStalePlan : FnExtensionHost::Applying::ReportEditOutcome;
        }
        first start then mcpServer.takeToolCall;
        first mcpServer.takeToolCall then mcpServer.sendToLiveServer;
        flow toolCall of ToolCall from mcpServer.sendToLiveServer to languageServer.runTool {
            @Via { interfaceName = "localSocketProtocol"; }
        }
        flow askTool of CoreRequest from languageServer.runTool to rustCore.callTool {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first rustCore.callTool then rustCore.planRename;
        flow planned of CoreResult from rustCore.planRename to languageServer.handPlanToEditor {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow applyPlanRequest of LspServerMessage from languageServer.handPlanToEditor to extensionHost.takeServerRequest {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first extensionHost.takeServerRequest then extensionHost.checkPlanAgainstText;
        decide stillCurrent;
        first extensionHost.checkPlanAgainstText then stillCurrent;
        first stillCurrent if planIsCurrent then extensionHost.writeAndSaveFiles;
        first stillCurrent if not planIsCurrent then extensionHost.refuseStalePlan;
        flow applied of LspClientAnswer from extensionHost.writeAndSaveFiles to languageServer.bringBackAnswer {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow refused of LspClientAnswer from extensionHost.refuseStalePlan to languageServer.bringBackAnswer {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow toolResult of ToolResult from languageServer.bringBackAnswer to mcpServer.replyToAgent {
            @Via { interfaceName = "localSocketProtocol"; }
        }
        first mcpServer.replyToAgent then done;
    }
    part def AgentRefactorsWithToolSequence {
        doc /* The order of the messages between the bridge, the server, the core and the editor when an agent renames an element. */
        part mcpServer : McpServer;
        part languageServer : LanguageServer;
        part rustCore : RustCore;
        part extensionHost : ExtensionHost;
        message toolCall of ToolCall from mcpServer to languageServer;
        message askTool of CoreRequest from languageServer to rustCore;
        message planned of CoreResult from rustCore to languageServer;
        message applyPlanRequest of LspServerMessage from languageServer to extensionHost;
        message applied of LspClientAnswer from extensionHost to languageServer;
        message toolResult of ToolResult from languageServer to mcpServer;
    }

    #OperationalActivity use case def AgentReadsEditorContext {
        doc /* An AI agent asks what the user is looking at and gets the open surface and the selected elements. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        actor aiAgent : AiAgent;
        perform action steps : AgentReadsEditorContextFlow;
    }
    #UserFlow action def AgentReadsEditorContextFlow {
        doc /* The editor notes each selection of the user; when the agent calls sysml_get_editor_context the hosted server checks the call and the extension joins the noted selection with the open diagram. */
        part extensionHost : ExtensionHost {
            perform action noteSelection : FnExtensionHost::Lifecycle::TrackEditorSelection;
            perform action joinWithOpenDiagram : FnExtensionHostDiagram::Agent::ReadEditorContextTool;
        }
        part mcpServer : McpServer {
            perform action keepSelection : FnMcpServer::UiTools::ReadEditorContext;
            perform action takeToolCall : FnMcpServer::Hosting::ServeMcpTools;
            perform action checkInput : FnMcpServer::UiTools::CheckToolInput;
            perform action routeCall : FnMcpServer::AgentHosting::RouteToolCall;
            perform action replyToAgent : FnMcpServer::Hosting::ServeMcpTools;
        }
        first start then extensionHost.noteSelection;
        flow selectionNoted of EditorContext from extensionHost.noteSelection to mcpServer.keepSelection {
            @Via { interfaceName = "agentToolHosting"; }
        }
        first mcpServer.keepSelection then mcpServer.takeToolCall;
        first mcpServer.takeToolCall then mcpServer.checkInput;
        first mcpServer.checkInput then mcpServer.routeCall;
        flow askContext of ToolCall from mcpServer.routeCall to extensionHost.joinWithOpenDiagram {
            @Via { interfaceName = "agentToolHosting"; }
        }
        flow contextAnswer of ToolResult from extensionHost.joinWithOpenDiagram to mcpServer.replyToAgent {
            @Via { interfaceName = "agentToolHosting"; }
        }
        first mcpServer.replyToAgent then done;
    }

    #OperationalActivity use case def QueryWithUnsavedEditorText {
        doc /* An AI agent or a script queries or validates the model from the command line and sees the text the editor holds, not only the saved files. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        perform action steps : QueryWithUnsavedEditorTextFlow;
    }
    #UserFlow action def QueryWithUnsavedEditorTextFlow {
        doc /* sysml query and sysml validate look for the live server of the folder; when one answers they ask it which open documents have unsaved edits and read those texts over the files, and without a server they read the files alone. */
        attribute serverIsLive : Boolean;
        part cli : Cli {
            perform action runQuery : FnCli::Verbs::QueryElements;
            perform action findLiveServer : FnCli::Access::RouteToLiveServer;
            perform action askForUnsavedText : FnCli::Verbs::ReadUnsavedEditorText;
            perform action loadFilesAndUnsavedText : FnCli::Access::LoadWorkspaceFromDisk;
            perform action printMatches : FnCli::Commands::WrapInEnvelope;
        }
        part mcpServer : McpServer {
            perform action askLiveServer : FnMcpServer::Bridging::CallLiveServerOnce;
        }
        part languageServer : LanguageServer {
            perform action listUnsavedDocuments : FnLanguageServer::Serving::ReportUnsavedText;
        }
        part rustCore : RustCore {
            perform action indexModel : FnRustCore::Indexing::IndexWorkspace;
        }
        first start then cli.runQuery;
        first cli.runQuery then cli.findLiveServer;
        decide liveServerFound;
        first cli.findLiveServer then liveServerFound;
        first liveServerFound if serverIsLive then cli.askForUnsavedText;
        first liveServerFound if not serverIsLive then cli.loadFilesAndUnsavedText;
        flow askUnsaved of ToolCall from cli.askForUnsavedText to mcpServer.askLiveServer {
            @Via { interfaceName = "bridgeCommandHosting"; }
        }
        flow unsavedQuestion of ToolCall from mcpServer.askLiveServer to languageServer.listUnsavedDocuments {
            @Via { interfaceName = "localSocketProtocol"; }
        }
        flow unsavedTexts of ToolResult from languageServer.listUnsavedDocuments to mcpServer.askLiveServer {
            @Via { interfaceName = "localSocketProtocol"; }
        }
        flow textsBackToCommand of ToolResult from mcpServer.askLiveServer to cli.loadFilesAndUnsavedText {
            @Via { interfaceName = "bridgeCommandHosting"; }
        }
        flow askIndex of CoreRequest from cli.loadFilesAndUnsavedText to rustCore.indexModel {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        flow elements of CoreResult from rustCore.indexModel to cli.printMatches {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first cli.printMatches then done;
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
        doc /* The server sees that a file changed on disk, reparses it, checks the files that depend on it, sends the problems to the editor and announces the change so that the editor refreshes its model. The agent's own check afterwards, sysml check, reads only the files on disk and runs as in CheckModelInCi. */
        part languageServer : LanguageServer {
            perform action seeFileChange : FnLanguageServer::Serving::WatchWorkspaceFiles;
            perform action sendProblems : FnLanguageServer::Serving::PublishDiagnostics;
            perform action announceChange : FnLanguageServer::Serving::AnnounceModelChange;
        }
        part rustCore : RustCore {
            perform action reparseFile : FnRustCore::Indexing::UpdateDocument;
            perform action findAffectedFiles : FnRustCore::Indexing::FindDependentDocuments;
            perform action checkAffectedFiles : FnRustCore::Indexing::DiagnoseChangedDocuments;
        }
        part extensionHost : ExtensionHost {
            perform action refreshMirror : FnExtensionHost::Mirror::MirrorServerModel;
            perform action refreshTree : FnExtensionHost::Tree::RefreshModelTree;
        }
        first start then languageServer.seeFileChange;
        flow askReparse of CoreRequest from languageServer.seeFileChange to rustCore.reparseFile {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first rustCore.reparseFile then rustCore.findAffectedFiles;
        first rustCore.findAffectedFiles then rustCore.checkAffectedFiles;
        flow problems of CoreResult from rustCore.checkAffectedFiles to languageServer.sendProblems {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first languageServer.sendProblems then languageServer.announceChange;
        flow modelChanged of LspServerMessage from languageServer.announceChange to extensionHost.refreshMirror {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first extensionHost.refreshMirror then extensionHost.refreshTree;
        first extensionHost.refreshTree then done;
    }

    #OperationalActivity use case def AgentDrivesEditorUi {
        doc /* An AI agent runs an editor command, performs a gesture on the open diagram and takes a picture of the result, as a user would, when the user has allowed it. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        perform action steps : AgentDrivesEditorUiFlow;
    }
    #UserFlow action def AgentDrivesEditorUiFlow {
        doc /* The hosted server checks the call against its schema and the gate (a setting and a trusted workspace), then runs the editor command, sends the gesture to the diagram page and takes a screenshot; a closed gate answers with the setting to change. */
        attribute uiControlAllowed : Boolean;
        part mcpServer : McpServer {
            perform action takeToolCall : FnMcpServer::Bridging::BridgeMcpOverStdio;
            perform action checkInput : FnMcpServer::UiTools::CheckToolInput;
            perform action checkGate : FnMcpServer::UiTools::GateUiControl;
            perform action sayWhichSettingToChange : FnMcpServer::UiTools::GateUiControl;
            perform action routeCall : FnMcpServer::AgentHosting::RouteToolCall;
            perform action runCommand : FnMcpServer::UiTools::RunEditorCommand;
            perform action sendGesture : FnMcpServer::AgentHosting::DriveEditorUi;
            perform action takePicture : FnMcpServer::UiTools::TakeScreenshot;
        }
        part extensionHost : ExtensionHost {
            perform action createDiagram : FnExtensionHostDiagram::DiagramEditing::CreateNewDiagram;
        }
        part diagramWebview : DiagramWebview {
            perform action performGesture : FnDiagramWebview::Page::RunTestGesture;
        }
        first start then mcpServer.takeToolCall;
        first mcpServer.takeToolCall then mcpServer.checkInput;
        first mcpServer.checkInput then mcpServer.checkGate;
        decide gate;
        first mcpServer.checkGate then gate;
        first gate if uiControlAllowed then mcpServer.routeCall;
        first gate if not uiControlAllowed then mcpServer.sayWhichSettingToChange;
        first mcpServer.routeCall then mcpServer.runCommand;
        flow commandCall of ToolCall from mcpServer.runCommand to extensionHost.createDiagram {
            @Via { interfaceName = "agentToolHosting"; }
        }
        flow commandDone of ToolResult from extensionHost.createDiagram to mcpServer.sendGesture {
            @Via { interfaceName = "agentToolHosting"; }
        }
        flow gesture of UiGesture from mcpServer.sendGesture to diagramWebview.performGesture {
            @Via { interfaceName = "uiGestureContract"; }
        }
        flow gestureResult of UiGestureResult from diagramWebview.performGesture to mcpServer.takePicture {
            @Via { interfaceName = "uiGestureContract"; }
        }
        first mcpServer.takePicture then done;
        first mcpServer.sayWhichSettingToChange then done;
    }

    #OperationalActivity use case def TutorGuidesUser {
        doc /* An AI agent teaches the user by highlighting an element of the open diagram and waiting until the user acts on it. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        actor modeler : Modeler;
        perform action steps : TutorGuidesUserFlow;
    }
    #UserFlow action def TutorGuidesUserFlow {
        doc /* After the same input and gate checks, the agent's highlight is drawn on the diagram page; the user's click goes back to the extension, is noted as a user command, and ends the agent's wait. */
        part mcpServer : McpServer {
            perform action checkInput : FnMcpServer::UiTools::CheckToolInput;
            perform action checkGate : FnMcpServer::UiTools::GateUiControl;
            perform action askForHighlight : FnMcpServer::UiTools::GuideUser;
            perform action noteUserAction : FnMcpServer::AgentHosting::RecordUserCommands;
            perform action endWait : FnMcpServer::UiTools::GuideUser;
        }
        part extensionHost : ExtensionHost {
            perform action sendHighlight : FnExtensionHostDiagram::DiagramEditing::ShowTutorHighlight;
            perform action takeUserIntent : FnExtensionHostDiagram::DiagramEditing::HandleWebviewIntent;
        }
        part diagramWebview : DiagramWebview {
            perform action drawHighlight : FnDiagramWebview::Support::HighlightForTutor;
            perform action takeUserClick : FnDiagramWebview::PointerGestures::SelectAndMoveNodes;
        }
        first start then mcpServer.checkInput;
        first mcpServer.checkInput then mcpServer.checkGate;
        first mcpServer.checkGate then mcpServer.askForHighlight;
        flow highlightCall of ToolCall from mcpServer.askForHighlight to extensionHost.sendHighlight {
            @Via { interfaceName = "agentToolHosting"; }
        }
        flow showHighlight of DiagramToDraw from extensionHost.sendHighlight to diagramWebview.drawHighlight {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first diagramWebview.drawHighlight then diagramWebview.takeUserClick;
        flow userIntent of DiagramIntent from diagramWebview.takeUserClick to extensionHost.takeUserIntent {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        flow userActed of ToolResult from extensionHost.takeUserIntent to mcpServer.noteUserAction {
            @Via { interfaceName = "agentToolHosting"; }
        }
        first mcpServer.noteUserAction then mcpServer.endWait;
        first mcpServer.endWait then done;
    }
}

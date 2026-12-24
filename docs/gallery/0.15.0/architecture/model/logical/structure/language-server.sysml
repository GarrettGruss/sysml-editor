package LanguageServerStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerLanguageServer::*;
    private import FnLanguageServer::*;
    doc /* The parts of LanguageServer: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def LanguageServer {
        doc /* The language server (sysml server --stdio): one process per workspace that answers the editor over the language server protocol, keeps the model of every open project in step with the editor's unsaved text, plans edits, and serves local clients such as the MCP bridge on a socket. */
        part requestServer : RequestServer;
        part clients : Clients;
        port cliServerCalls : ~CliServerCallsPort;
        port serverCoreCalls : ServerCoreCallsPort;
        port serverPhysicalCalls : ServerPhysicalCallsPort;
        port localSocketProtocol : ~LocalSocketProtocolPort;
        port languageServerProtocol : ~LanguageServerProtocolPort;
        port fileAccessLanguageServer : WorkspaceFileAccessPort;
        bind cliServerCalls = requestServer.cliServerCalls;
        bind serverCoreCalls = requestServer.serverCoreCalls;
        bind serverPhysicalCalls = requestServer.serverPhysicalCalls;
        bind localSocketProtocol = clients.localSocketProtocol;
        bind languageServerProtocol = requestServer.languageServerProtocol;
        bind fileAccessLanguageServer = requestServer.fileAccessLanguageServer;
        bind cliServerCalls = clients.cliServerCalls;
        bind localSocketProtocol = requestServer.localSocketProtocol;
        bind serverPhysicalCalls = clients.serverPhysicalCalls;
        bind serverCoreCalls = clients.serverCoreCalls;
        interface serverSocketHandling : ServerSocketHandling connect requestServer.serverSocketHandling to clients.serverSocketHandling;
    }

    #Component part def RequestServer {
        doc /* The request loop and the services it calls. */
        part serverLoop : ServerLoop;
        part projectState : ProjectState;
        part planService : PlanService;
        part formatService : FormatService;
        part followService : FollowService;
        port cliServerCalls : ~CliServerCallsPort;
        port serverCoreCalls : ServerCoreCallsPort;
        port serverPhysicalCalls : ServerPhysicalCallsPort;
        port languageServerProtocol : ~LanguageServerProtocolPort;
        port fileAccessLanguageServer : WorkspaceFileAccessPort;
        port serverSocketHandling : ServerSocketHandlingPort;
        port localSocketProtocol : ~LocalSocketProtocolPort;
        bind cliServerCalls = serverLoop.cliServerCalls;
        bind serverCoreCalls = serverLoop.serverCoreCalls;
        bind serverPhysicalCalls = projectState.serverPhysicalCalls;
        bind languageServerProtocol = serverLoop.languageServerProtocol;
        bind fileAccessLanguageServer = serverLoop.fileAccessLanguageServer;
        bind serverSocketHandling = serverLoop.serverSocketHandling;
        bind localSocketProtocol = serverLoop.localSocketProtocol;
        bind serverCoreCalls = projectState.serverCoreCalls;
        bind serverCoreCalls = planService.serverCoreCalls;
        bind serverCoreCalls = formatService.serverCoreCalls;
        bind serverCoreCalls = followService.serverCoreCalls;
        interface serverProjectLookup : ServerProjectLookup connect serverLoop.serverProjectLookup to projectState.serverProjectLookup;
        interface serverPlanRouting : ServerPlanRouting connect serverLoop.serverPlanRouting to planService.serverPlanRouting;
        interface serverFormatRouting : ServerFormatRouting connect serverLoop.serverFormatRouting to formatService.serverFormatRouting;
        interface serverFollowRouting : ServerFollowRouting connect serverLoop.serverFollowRouting to followService.serverFollowRouting;
    }

    #Leaf part def ServerLoop {
        doc /* The single-threaded protocol loop: start-up, indexing of the workspace folders, document sync, file watching, diagnostics, hover, completion, definition, references, rename, symbols, inlay hints, semantic tokens, and the custom sysml/* and model/* requests. */
        @Owns { glob = "crates/sysml-ls/src/lib.rs"; }
        @Owns { glob = "crates/sysml-ls/Cargo.toml"; }
        port cliServerCalls : ~CliServerCallsPort;
        port serverCoreCalls : ServerCoreCallsPort;
        port languageServerProtocol : ~LanguageServerProtocolPort;
        port fileAccessLanguageServer : WorkspaceFileAccessPort;
        port serverSocketHandling : ServerSocketHandlingPort;
        port serverProjectLookup : ServerProjectLookupPort;
        port serverPlanRouting : ServerPlanRoutingPort;
        port serverFormatRouting : ServerFormatRoutingPort;
        port serverFollowRouting : ServerFollowRoutingPort;
        port localSocketProtocol : ~LocalSocketProtocolPort;
        perform action runLanguageServer : Serving::RunLanguageServer;
        perform action applyEditorTextChanges : Serving::ApplyEditorTextChanges;
        perform action watchWorkspaceFiles : Serving::WatchWorkspaceFiles;
        perform action publishDiagnostics : Serving::PublishDiagnostics;
        perform action announceModelChange : Serving::AnnounceModelChange;
        perform action answerLanguageQuery : Serving::AnswerLanguageQuery;
        perform action answerHover : Serving::AnswerHover;
        perform action answerCompletion : Serving::AnswerCompletion;
        perform action answerDefinition : Serving::AnswerDefinition;
        perform action answerReferences : Serving::AnswerReferences;
        perform action renameSymbol : Serving::RenameSymbol;
        perform action answerSymbols : Serving::AnswerSymbols;
        perform action showInlayHints : Serving::ShowInlayHints;
        perform action colorSemanticTokens : Serving::ColorSemanticTokens;
        perform action answerModelRequest : Serving::AnswerModelRequest;
        perform action answerDocumentsRequest : Serving::AnswerDocumentsRequest;
        perform action listProjects : Serving::ListProjects;
        perform action runToolRequest : Serving::RunToolRequest;
        perform action runOperationsRequest : Serving::RunOperationsRequest;
        perform action writePlanToDisk : Serving::WritePlanToDisk;
        perform action reportUnsavedText : Serving::ReportUnsavedText;
        perform action trustWorkspace : Serving::TrustWorkspace;
    }

    #Leaf part def ProjectState {
        doc /* The state of one project: its engine, element IDs and bookkeeping, and the mapping of files to projects when a workspace holds several. It also decides which project answers a request and runs listing tools across all projects. */
        @Owns { glob = "crates/sysml-ls/src/projects.rs"; }
        port serverPhysicalCalls : ServerPhysicalCallsPort;
        port serverProjectLookup : ~ServerProjectLookupPort;
        port serverCoreCalls : ServerCoreCallsPort;
        perform action routeFileToProject : Projects::RouteFileToProject;
        perform action keepProjectIds : Projects::KeepProjectIds;
        perform action runToolInAllProjects : Projects::RunToolInAllProjects;
        perform action labelProjectReplies : Projects::LabelProjectReplies;
    }

    #Leaf part def PlanService {
        doc /* Answers model/plan, model/preview and model/diagram: edit intents become plans that the client applies, and diagram requests are answered from the model. */
        @Owns { glob = "crates/sysml-ls/src/plan.rs"; }
        port serverPlanRouting : ~ServerPlanRoutingPort;
        port serverCoreCalls : ServerCoreCallsPort;
        perform action planEditIntent : Planning::PlanEditIntent;
        perform action previewEditIntent : Planning::PreviewEditIntent;
        perform action serveDiagramModel : Planning::ServeDiagramModel;
    }

    #Leaf part def FormatService {
        doc /* Answers the formatting requests: whole file, range and project. */
        @Owns { glob = "crates/sysml-ls/src/format.rs"; }
        port serverFormatRouting : ~ServerFormatRoutingPort;
        port serverCoreCalls : ServerCoreCallsPort;
        perform action answerFormatRequest : Formatting::AnswerFormatRequest;
        perform action answerProjectFormat : Formatting::AnswerProjectFormat;
    }

    #Leaf part def FollowService {
        doc /* Carries a rename, a Find and Replace of names or a delete into the open projects that depend on the edited one, and keeps a write that names a project to that project. */
        @Owns { glob = "crates/sysml-ls/src/follow.rs"; }
        port serverFollowRouting : ~ServerFollowRoutingPort;
        port serverCoreCalls : ServerCoreCallsPort;
        perform action followIntoDependents : Following::FollowIntoDependents;
        perform action narrowWriteToProject : Following::NarrowWriteToProject;
    }

    #Component part def Clients {
        doc /* Local programs that share the server's model. */
        part socketHub : SocketHub;
        part documentsSnapshot : DocumentsSnapshot;
        port localSocketProtocol : ~LocalSocketProtocolPort;
        port serverSocketHandling : ~ServerSocketHandlingPort;
        port cliServerCalls : ~CliServerCallsPort;
        port serverPhysicalCalls : ServerPhysicalCallsPort;
        port serverCoreCalls : ServerCoreCallsPort;
        bind localSocketProtocol = socketHub.localSocketProtocol;
        bind serverSocketHandling = socketHub.serverSocketHandling;
        bind cliServerCalls = socketHub.cliServerCalls;
        bind serverPhysicalCalls = socketHub.serverPhysicalCalls;
        bind serverCoreCalls = socketHub.serverCoreCalls;
    }

    #Leaf part def SocketHub {
        doc /* The local socket (Unix socket or Windows named pipe) on which the MCP bridge and other local tools work on the same model as the editor, unsaved text included. */
        @Owns { glob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
        port localSocketProtocol : ~LocalSocketProtocolPort;
        port serverSocketHandling : ~ServerSocketHandlingPort;
        port cliServerCalls : ~CliServerCallsPort;
        port serverPhysicalCalls : ServerPhysicalCallsPort;
        port serverCoreCalls : ServerCoreCallsPort;
        perform action listenOnLocalSocket : Sockets::ListenOnLocalSocket;
        perform action serveSocketClient : Sockets::ServeSocketClient;
        perform action relayReverseRequest : Sockets::RelayReverseRequest;
    }

    #Leaf part def DocumentsSnapshot {
        doc /* Produces the model/documents answer for a folder without a running server. */
        @Owns { glob = "crates/sysml-ls/src/documents.rs"; }
        perform action snapshotWorkspaceModel : Snapshots::SnapshotWorkspaceModel;
    }
}

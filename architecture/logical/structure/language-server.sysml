package LanguageServerStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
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
    }

    #Component part def RequestServer {
        doc /* The request loop and the services it calls. */
        part serverLoop : ServerLoop;
        part projectState : ProjectState;
        part planService : PlanService;
        part formatService : FormatService;
        part followService : FollowService;
    }

    #Leaf part def ServerLoop {
        doc /* The single-threaded protocol loop: start-up, indexing of the workspace folders, document sync, diagnostics, hover, completion, definition, references, rename, symbols, inlay hints, and the custom sysml/* and model/* requests. */
        @Owns { glob = "crates/sysml-ls/src/lib.rs"; }
        @Owns { glob = "crates/sysml-ls/Cargo.toml"; }
        perform action runLanguageServer : Serving::RunLanguageServer;
        perform action applyEditorTextChanges : Serving::ApplyEditorTextChanges;
        perform action publishDiagnostics : Serving::PublishDiagnostics;
        perform action answerLanguageQuery : Serving::AnswerLanguageQuery;
        perform action answerModelRequest : Serving::AnswerModelRequest;
        perform action runToolRequest : Serving::RunToolRequest;
    }

    #Leaf part def ProjectState {
        doc /* The state of one project: its engine, element IDs and bookkeeping, and the mapping of files to projects when a workspace holds several. */
        @Owns { glob = "crates/sysml-ls/src/projects.rs"; }
        perform action routeFileToProject : Projects::RouteFileToProject;
        perform action keepProjectIds : Projects::KeepProjectIds;
    }

    #Leaf part def PlanService {
        doc /* Answers model/plan and model/diagram: edit intents become plans that the client applies, and diagram requests are answered from the model. */
        @Owns { glob = "crates/sysml-ls/src/plan.rs"; }
        perform action planEditIntent : Planning::PlanEditIntent;
        perform action serveDiagramModel : Planning::ServeDiagramModel;
    }

    #Leaf part def FormatService {
        doc /* Answers the formatting requests: whole file, range and project. */
        @Owns { glob = "crates/sysml-ls/src/format.rs"; }
        perform action answerFormatRequest : Formatting::AnswerFormatRequest;
    }

    #Leaf part def FollowService {
        doc /* Carries a rename or delete into the open projects that depend on the edited one. */
        @Owns { glob = "crates/sysml-ls/src/follow.rs"; }
        perform action followIntoDependents : Following::FollowIntoDependents;
    }

    #Component part def Clients {
        doc /* Local programs that share the server's model. */
        part socketHub : SocketHub;
        part documentsSnapshot : DocumentsSnapshot;
    }

    #Leaf part def SocketHub {
        doc /* The local socket (Unix socket or Windows named pipe) on which the MCP bridge and other local tools work on the same model as the editor, unsaved text included. */
        @Owns { glob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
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

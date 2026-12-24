package FnLanguageServer {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerLanguageServer::*;
    doc /* The functions of LanguageServer, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Serving {
        doc /* Functions of ServerLoop about serving. */
        #SystemFunction action def RunLanguageServer {
            doc /* Start on standard input and output, take the options of the client (project mode, trust, bundled libraries), index the workspace folders, answer requests until shutdown, save the ID files on the way out and exit with 1 when the client leaves without shutdown. */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; symbol = "run_stdio"; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; symbol = "run_with"; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn serve_loop"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def ApplyEditorTextChanges {
            doc /* Take the editor's opened, changed and closed text as the newest version of each file, and mark a file clean when it is saved (textDocument/didOpen, didChange, didClose, didSave). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "DidOpenTextDocument::METHOD"; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "DidChangeTextDocument::METHOD"; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "textDocument/didSave"; }
            in item lspMessage : LspMessage;
        }
        #SystemFunction action def WatchWorkspaceFiles {
            doc /* Watch the workspace folders on disk and take the client's watched-file and workspace-folder events, so that files and projects that change, appear or go away are loaded again (workspace/didChangeWatchedFiles, workspace/didChangeWorkspaceFolders). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn start_watcher"; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "DidChangeWatchedFiles::METHOD"; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "workspace/didChangeWorkspaceFolders"; }
            in item lspMessage : LspMessage;
        }
        #SystemFunction action def PublishDiagnostics {
            doc /* Send the problems of each changed file to the editor, only when they differ from what was sent before (textDocument/publishDiagnostics); a package of the project that has the name of a package of an open dependency gets the warning dependency-shadowed, as sysml check reports it. */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn publish("; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn shadow_diagnostics"; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn send("; }
            out item lspReply : LspReply;
        }
        #SystemFunction action def AnnounceModelChange {
            doc /* Tell the client after every change which documents changed and which others are affected, with the new revision of the model (model/changed). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "model/changed"; }
            out item lspReply : LspReply;
        }
        #SystemFunction action def AnswerLanguageQuery {
            doc /* Route a request of the standard text-document family to the model of its project, turn the position of the editor into a position in the text, and hand it to the matching answer; refuse bad parameters with an error. */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn request("; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn dispatch("; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def AnswerHover {
            doc /* Answer what an element is at a position: its kind and name, qualified name, relations, multiplicity and documentation (textDocument/hover). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "textDocument/hover"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def AnswerCompletion {
            doc /* Offer the names and keywords that fit at a position (textDocument/completion). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "textDocument/completion"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def AnswerDefinition {
            doc /* Answer where the element named at a position is defined, also in a dependency (textDocument/definition). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "textDocument/definition"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def AnswerReferences {
            doc /* Answer every place that refers to the element at a position (textDocument/references). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "textDocument/references"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def RenameSymbol {
            doc /* Check that the name at a position can be renamed and answer the edits that rename it and its references, refusing library elements (textDocument/prepareRename, textDocument/rename). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "textDocument/prepareRename"; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "textDocument/rename"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def AnswerSymbols {
            doc /* Answer the outline of a document and the search over the symbols of the workspace (textDocument/documentSymbol, workspace/symbol). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "textDocument/documentSymbol"; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "workspace/symbol"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def ShowInlayHints {
            doc /* Answer the hints that the editor shows inline, such as inherited types and implicit specializations (textDocument/inlayHint). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "textDocument/inlayHint"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def ColorSemanticTokens {
            doc /* Answer the semantic tokens of a document or a range for syntax colouring (textDocument/semanticTokens/full, range). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "textDocument/semanticTokens/full"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def AnswerModelRequest {
            doc /* Answer the questions of the model tree, an element's details and the problems of a document from the live model (model/tree, model/element, model/validate). The editor's Model view now reads the element model of model/documents; these requests stay for other clients and tests. */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "model/tree"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def AnswerDocumentsRequest {
            doc /* Answer the element model of the documents of the workspace, with the library documents they use when asked (model/documents). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "model/documents"; }
            in item lspMessage : LspMessage;
            out item modelDocuments : ModelDocuments;
        }
        #SystemFunction action def ListProjects {
            doc /* List the projects of the workspace and the folders of their dependencies, which the editor treats as read-only (sysml/projects). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "sysml/projects"; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def RunToolRequest {
            doc /* Run an agent tool on the live model, with the text of the open buffers, and answer its result and plan (sysml/tool). A file of another open project is named to the tool as the project and the path in it, the same on every machine. */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn tool("; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn stable_dependency_file"; }
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "The agent tools (design D128)"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RunOperationsRequest {
            doc /* Run a list of tool operations as one all-or-nothing transaction on the live model and answer its plan and the IDs it ended with (sysml/applyOps). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn run_ops("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def WritePlanToDisk {
            doc /* Write a plan to the files, all or none, when no editor is attached to the server, and load the changed files again so that the IDs follow. */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn apply_to_disk"; }
        }
        #SystemFunction action def ReportUnsavedText {
            doc /* Answer which open documents have unsaved edits, in every project of a folder, so that a command line or agent knows what the files on disk miss (sysml/unsaved). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "fn unsaved("; }
            in item lspMessage : LspMessage;
            out item lspReply : LspReply;
        }
        #SystemFunction action def TrustWorkspace {
            doc /* Take the editor's statement whether the workspace is trusted, which decides whether tools may write (sysml/trust). */
            @Code { glob = "crates/sysml-ls/src/lib.rs"; place = "client_trust = n.params"; }
            in item lspMessage : LspMessage;
        }
    }
    package Projects {
        doc /* Functions of ProjectState about projects. */
        #SystemFunction action def RouteFileToProject {
            doc /* Decide which project model a file, an element name or a tool call belongs to, or refuse with the names of the projects when it is ambiguous. */
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn model_for"; }
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn owner_of_path"; }
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn owners_of_element"; }
            in item serverProjectQuery : ServerProjectQuery;
            out item serverProjectChoice : ServerProjectChoice;
        }
        #SystemFunction action def KeepProjectIds {
            doc /* Keep each project's ID file in step with its files and note when it must be saved. */
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn keep_foreign_ids"; }
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn migrate_ids"; }
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn ids_dirty_since"; }
        }
        #SystemFunction action def RunToolInAllProjects {
            doc /* Run a listing tool in every project of the workspace and join the answers. */
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn tool_all"; }
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn lists_all"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def LabelProjectReplies {
            doc /* Name the project in a reply and in its problems when more than one project answers, so that the client can tell them apart. */
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn tag_reply"; }
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn name_project"; }
            @Code { glob = "crates/sysml-ls/src/projects.rs"; place = "fn name_other_projects"; }
        }
    }
    package Planning {
        doc /* Functions of PlanService about planning. */
        #SystemFunction action def PlanEditIntent {
            doc /* Turn an edit intent from the client into a plan of text edits with the versions it was planned against (model/plan). */
            @Code { glob = "crates/sysml-ls/src/plan.rs"; place = "fn plan_request"; }
            @Code { glob = "crates/sysml-ls/src/plan.rs"; symbol = "ts_plan"; }
            in item serverPlanRequest : ServerPlanRequest;
            out item serverPlan : ServerPlanAnswer;
        }
        #SystemFunction action def PreviewEditIntent {
            doc /* Show what an edit intent would change, without making a plan the client applies (model/preview); the preview of a Find and Replace also says how many references each open dependent project would follow, or why one cannot. */
            @Code { glob = "crates/sysml-ls/src/plan.rs"; place = "fn preview_request"; }
            in item serverPlanRequest : ServerPlanRequest;
            out item serverPlan : ServerPlanAnswer;
        }
        #SystemFunction action def ServeDiagramModel {
            doc /* Answer a diagram request from the live model: the elements and relations a diagram shows (model/diagram). The editor asks for it only to time the opening of a diagram. */
            @Code { glob = "crates/sysml-ls/src/plan.rs"; place = "fn diagram_request"; }
            in item serverPlanRequest : ServerPlanRequest;
            out item serverPlan : ServerPlanAnswer;
        }
    }
    package Formatting {
        doc /* Functions of FormatService about formatting. */
        #SystemFunction action def AnswerFormatRequest {
            doc /* Compute the line edits that format a whole file or a range of it from the text of the open buffer (textDocument/formatting, textDocument/rangeFormatting). */
            in item serverFormatRequest : ServerFormatRequest;
            out item serverFormatEdits : ServerFormatEdits;
        }
        #SystemFunction action def AnswerProjectFormat {
            doc /* Compute the format edits of all own files of a project, honouring its format settings (sysml/format). */
            in item serverFormatRequest : ServerFormatRequest;
            out item serverFormatEdits : ServerFormatEdits;
        }
    }
    package Following {
        doc /* Functions of FollowService about following. */
        #SystemFunction action def FollowIntoDependents {
            doc /* Find the open projects that depend on an edited one and plan the rename, the Find and Replace of names or the delete in each, tell for a move which references of a dependent no longer resolve, and name the dependents that are only found on disk. The sentence of the plan names the counts in the other projects too. */
            @Code { glob = "crates/sysml-ls/src/follow.rs"; place = "fn find_replace_dependents"; }
            in item serverFollowRequest : ServerFollowRequest;
            out item serverFollowPlan : ServerFollowPlan;
        }
        #SystemFunction action def NarrowWriteToProject {
            doc /* When all folders share one model and a tool call names a project, keep a write to that project: a plan that would change, create or delete a file of another project, or a name that is not exactly one open project, is refused whole and nothing is changed. */
            @Code { glob = "crates/sysml-ls/src/follow.rs"; place = "fn narrow_to_project"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
    }
    package Sockets {
        doc /* Functions of SocketHub about sockets. */
        #SystemFunction action def ListenOnLocalSocket {
            doc /* Open the socket (a Unix socket for the user only, or a named pipe on Windows) and accept local clients, each with a reader that passes its messages to the loop. The socket opens right after initialize, before the workspace is loaded, so that a command that comes in meanwhile finds the server and waits; a pipe on Windows has a time limit. */
            @Code { glob = "crates/sysml-ls/src/{socket,winpipe}.rs"; }
        }
        #SystemFunction action def ServeSocketClient {
            doc /* Answer a socket client's initialize, shutdown, unsaved-text, tool and operation requests, and the model requests, on the live model of the editor. */
            @Code { glob = "crates/sysml-ls/src/hub.rs"; place = "fn event("; }
            @Code { glob = "crates/sysml-ls/src/hub.rs"; place = "fn message("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RelayReverseRequest {
            doc /* Pass a plan to apply or a tool only the editor serves from the server to the extension as a request of the server, and bring back its answer to the socket client. */
            @Code { glob = "crates/sysml-ls/src/hub.rs"; place = "fn reverse("; }
            @Code { glob = "crates/sysml-ls/src/hub.rs"; place = "fn response("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
    }
    package Snapshots {
        doc /* Functions of DocumentsSnapshot about snapshots. */
        #SystemFunction action def SnapshotWorkspaceModel {
            doc /* Build the same element model of documents as the server from the files on disk, with a cache of library documents between requests. */
            out item modelDocuments : ModelDocuments;
        }
    }
}

package SurfaceLsp {
    private import Arch::*;
    private import ScalarValues::*;
    doc /* The messages between the editor and the language server: the standard ones the server implements and the sysml/* and model/* ones of this product, each traced to the function that answers or sends it. */
    item def LspEntry {
        doc /* One message of the language server protocol that the server handles or sends. */
        attribute direction : String;
        attribute kind : String;
        attribute payload : String;
        attribute sentBy : String;
        attribute carriedOn : String;
    }
    item def LspLifecycleMessages {
        doc /* The messages that start and stop a language server session. */
        @Inventory { surface = "lsp"; }
        item 'initialize' : LspEntry {
            doc /* The initialize request, sent by the extension (through the VS Code language client); local socket clients (the command line and the MCP bridge). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "options of the client (project mode, trust, bundled libraries) -> server capabilities";
            :>> sentBy = "the extension (through the VS Code language client); local socket clients (the command line and the MCP bridge)";
            :>> carriedOn = "both: the stdio session of the extension, and each local socket (the hub answers it there)";
        }
        item 'initialized' : LspEntry {
            doc /* The initialized notification, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "none; the server then registers its file watchers";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension (a socket client sends none)";
        }
        item 'shutdown' : LspEntry {
            doc /* The shutdown request, sent by the extension (through the VS Code language client); local socket clients (the command line and the MCP bridge). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "none -> null; the server saves the ID files";
            :>> sentBy = "the extension (through the VS Code language client); local socket clients (the command line and the MCP bridge)";
            :>> carriedOn = "both";
        }
        item 'exit' : LspEntry {
            doc /* The exit notification, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "none; the server ends";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        dependency from 'initialize' to FnLanguageServer::Serving::RunLanguageServer;
        dependency from 'initialized' to FnLanguageServer::Serving::RunLanguageServer;
        dependency from 'initialized' to FnLanguageServer::Serving::WatchWorkspaceFiles;
        dependency from 'shutdown' to FnLanguageServer::Serving::RunLanguageServer;
        dependency from 'exit' to FnLanguageServer::Serving::RunLanguageServer;
    }
    item def LspDocumentSyncMessages {
        doc /* The messages by which the editor tells the server about open text, files and trust. */
        @Inventory { surface = "lsp"; }
        item 'textDocument/didOpen' : LspEntry {
            doc /* The textDocument/didOpen notification, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "document uri, version and full text";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/didChange' : LspEntry {
            doc /* The textDocument/didChange notification, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "document uri, version and the full new text";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/didClose' : LspEntry {
            doc /* The textDocument/didClose notification, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "document uri";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/didSave' : LspEntry {
            doc /* The textDocument/didSave notification, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "document uri; the server marks the file clean";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'workspace/didChangeWorkspaceFolders' : LspEntry {
            doc /* The workspace/didChangeWorkspaceFolders notification, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "folders added and removed";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'workspace/didChangeWatchedFiles' : LspEntry {
            doc /* The workspace/didChangeWatchedFiles notification, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "list of changed file uris with the kind of change";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'sysml/trust' : LspEntry {
            doc /* The sysml/trust notification, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "trusted: true or false, the trust of the workspace";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        dependency from 'textDocument/didOpen' to FnLanguageServer::Serving::ApplyEditorTextChanges;
        dependency from 'textDocument/didChange' to FnLanguageServer::Serving::ApplyEditorTextChanges;
        dependency from 'textDocument/didClose' to FnLanguageServer::Serving::ApplyEditorTextChanges;
        dependency from 'textDocument/didSave' to FnLanguageServer::Serving::ApplyEditorTextChanges;
        dependency from 'workspace/didChangeWorkspaceFolders' to FnLanguageServer::Serving::WatchWorkspaceFiles;
        dependency from 'workspace/didChangeWatchedFiles' to FnLanguageServer::Serving::WatchWorkspaceFiles;
        dependency from 'sysml/trust' to FnLanguageServer::Serving::TrustWorkspace;
    }
    item def LspLanguageFeatureRequests {
        doc /* The standard requests that give the editor hover, completion, navigation, rename, formatting, hints and colours. */
        @Inventory { surface = "lsp"; }
        item 'textDocument/definition' : LspEntry {
            doc /* The textDocument/definition request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and position -> locations of the definition";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/references' : LspEntry {
            doc /* The textDocument/references request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and position -> locations that refer to the element";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/prepareRename' : LspEntry {
            doc /* The textDocument/prepareRename request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and position -> range and placeholder, or a refusal";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/rename' : LspEntry {
            doc /* The textDocument/rename request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document, position and new name -> workspace edit";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/hover' : LspEntry {
            doc /* The textDocument/hover request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and position -> markdown text";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/completion' : LspEntry {
            doc /* The textDocument/completion request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and position -> completion items";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/formatting' : LspEntry {
            doc /* The textDocument/formatting request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document -> text edits";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/rangeFormatting' : LspEntry {
            doc /* The textDocument/rangeFormatting request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and range -> text edits";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/inlayHint' : LspEntry {
            doc /* The textDocument/inlayHint request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and range -> inlay hints";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/semanticTokens/full' : LspEntry {
            doc /* The textDocument/semanticTokens/full request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document -> semantic tokens";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/semanticTokens/range' : LspEntry {
            doc /* The textDocument/semanticTokens/range request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and range -> semantic tokens";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'textDocument/documentSymbol' : LspEntry {
            doc /* The textDocument/documentSymbol request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document -> symbol outline";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'workspace/symbol' : LspEntry {
            doc /* The workspace/symbol request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "query text -> symbols of the workspace";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        dependency from 'textDocument/definition' to FnLanguageServer::Serving::AnswerDefinition;
        dependency from 'textDocument/references' to FnLanguageServer::Serving::AnswerReferences;
        dependency from 'textDocument/prepareRename' to FnLanguageServer::Serving::RenameSymbol;
        dependency from 'textDocument/rename' to FnLanguageServer::Serving::RenameSymbol;
        dependency from 'textDocument/hover' to FnLanguageServer::Serving::AnswerHover;
        dependency from 'textDocument/completion' to FnLanguageServer::Serving::AnswerCompletion;
        dependency from 'textDocument/formatting' to FnLanguageServer::Formatting::AnswerFormatRequest;
        dependency from 'textDocument/rangeFormatting' to FnLanguageServer::Formatting::AnswerFormatRequest;
        dependency from 'textDocument/inlayHint' to FnLanguageServer::Serving::ShowInlayHints;
        dependency from 'textDocument/semanticTokens/full' to FnLanguageServer::Serving::ColorSemanticTokens;
        dependency from 'textDocument/semanticTokens/range' to FnLanguageServer::Serving::ColorSemanticTokens;
        dependency from 'textDocument/documentSymbol' to FnLanguageServer::Serving::AnswerSymbols;
        dependency from 'workspace/symbol' to FnLanguageServer::Serving::AnswerSymbols;
    }
    item def LspModelRequests {
        doc /* The requests of this product that read, plan and change the model: sysml/* and model/*. */
        @Inventory { surface = "lsp"; }
        item 'sysml/projects' : LspEntry {
            doc /* The sysml/projects request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "none -> projects and the folders of their dependencies";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'sysml/unsaved' : LspEntry {
            doc /* The sysml/unsaved request, sent by local socket clients (the command line and the MCP bridge). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "folder -> open documents that have unsaved edits";
            :>> sentBy = "local socket clients (the command line and the MCP bridge)";
            :>> carriedOn = "the local socket only; the extension never sends it";
        }
        item 'sysml/tool' : LspEntry {
            doc /* The sysml/tool request, sent by the extension (through the VS Code language client) (the tool router and the requirements export); local socket clients (the command line and the MCP bridge) (sysml create, rename, delete, set, relate, tool, and sysml mcp). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "name, arguments, trusted, open diagrams -> text, isError, structured, plan, needsEditor, tsPlan";
            :>> sentBy = "the extension (through the VS Code language client) (the tool router and the requirements export); local socket clients (the command line and the MCP bridge) (sysml create, rename, delete, set, relate, tool, and sysml mcp)";
            :>> carriedOn = "both";
        }
        item 'sysml/applyOps' : LspEntry {
            doc /* The sysml/applyOps request, sent by local socket clients (the command line and the MCP bridge): sysml apply and the bridge. */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "list of operations -> result and plan, all or nothing";
            :>> sentBy = "local socket clients (the command line and the MCP bridge): sysml apply and the bridge";
            :>> carriedOn = "the local socket only; the extension never sends it";
        }
        item 'sysml/format' : LspEntry {
            doc /* The sysml/format request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "project root -> format edits of every own file and the files skipped";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'model/documents' : LspEntry {
            doc /* The model/documents request, sent by the extension (through the VS Code language client) (the model mirror that every view reads). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "uris, library flag -> element model of the documents";
            :>> sentBy = "the extension (through the VS Code language client) (the model mirror that every view reads)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'model/tree' : LspEntry {
            doc /* The model/tree request, sent by the extension (through the VS Code language client) only through its test interface (rustTree, used by test/integration/rust-core.ts). The Model view is ModelTreeProvider over the mirror built from model/documents; the header of client/model-tree.ts that calls RustTreeProvider the Model view is out of date. */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "parent id (none for the roots) -> child nodes";
            :>> sentBy = "the extension (through the VS Code language client) only through its test interface (rustTree, used by test/integration/rust-core.ts). The Model view is ModelTreeProvider over the mirror built from model/documents; the header of client/model-tree.ts that calls RustTreeProvider the Model view is out of date";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'model/element' : LspEntry {
            doc /* The model/element request, sent by the extension (through the VS Code language client) only through its test interface (rustTree), as model/tree. */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "element id -> details of the element";
            :>> sentBy = "the extension (through the VS Code language client) only through its test interface (rustTree), as model/tree";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'model/validate' : LspEntry {
            doc /* The model/validate request, sent by the extension (through the VS Code language client) only through its test interface (rustTree), as model/tree. */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document uri (none for all) -> problems";
            :>> sentBy = "the extension (through the VS Code language client) only through its test interface (rustTree), as model/tree";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'model/plan' : LspEntry {
            doc /* The model/plan request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "edit intent and the versions it is planned against -> plan of text edits";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'model/preview' : LspEntry {
            doc /* The model/preview request, sent by the extension (through the VS Code language client). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "edit intent -> what the edit would change";
            :>> sentBy = "the extension (through the VS Code language client)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'model/diagram' : LspEntry {
            doc /* The model/diagram request, sent by the extension (through the VS Code language client) only to log how long the server took when a diagram opens. */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "diagram uri -> elements and relations the diagram shows";
            :>> sentBy = "the extension (through the VS Code language client) only to log how long the server took when a diagram opens";
            :>> carriedOn = "the stdio session of the extension";
        }
        dependency from 'sysml/projects' to FnLanguageServer::Serving::ListProjects;
        dependency from 'sysml/unsaved' to FnLanguageServer::Serving::ReportUnsavedText;
        dependency from 'sysml/tool' to FnLanguageServer::Serving::RunToolRequest;
        dependency from 'sysml/applyOps' to FnLanguageServer::Serving::RunOperationsRequest;
        dependency from 'sysml/format' to FnLanguageServer::Formatting::AnswerProjectFormat;
        dependency from 'model/documents' to FnLanguageServer::Serving::AnswerDocumentsRequest;
        dependency from 'model/tree' to FnLanguageServer::Serving::AnswerModelRequest;
        dependency from 'model/element' to FnLanguageServer::Serving::AnswerModelRequest;
        dependency from 'model/validate' to FnLanguageServer::Serving::AnswerModelRequest;
        dependency from 'model/plan' to FnLanguageServer::Planning::PlanEditIntent;
        dependency from 'model/preview' to FnLanguageServer::Planning::PreviewEditIntent;
        dependency from 'model/diagram' to FnLanguageServer::Planning::ServeDiagramModel;
    }
    item def LspServerMessages {
        doc /* The messages the server sends to the editor. */
        @Inventory { surface = "lsp"; }
        item 'textDocument/publishDiagnostics' : LspEntry {
            doc /* The textDocument/publishDiagnostics notification, sent by the server. */
            :>> direction = "serverToClient";
            :>> kind = "notification";
            :>> payload = "document uri and its problems";
            :>> sentBy = "the server";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'model/changed' : LspEntry {
            doc /* The model/changed notification, sent by the server. */
            :>> direction = "serverToClient";
            :>> kind = "notification";
            :>> payload = "documents that changed, documents affected and the new revision";
            :>> sentBy = "the server";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'window/showMessage' : LspEntry {
            doc /* The window/showMessage notification, sent by the server. */
            :>> direction = "serverToClient";
            :>> kind = "notification";
            :>> payload = "type and message, to show the user";
            :>> sentBy = "the server";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'window/logMessage' : LspEntry {
            doc /* The window/logMessage notification, sent by the server. */
            :>> direction = "serverToClient";
            :>> kind = "notification";
            :>> payload = "type and message, for the log";
            :>> sentBy = "the server";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'client/registerCapability' : LspEntry {
            doc /* The client/registerCapability request, sent by the server (it registers its file watchers). */
            :>> direction = "serverToClient";
            :>> kind = "request";
            :>> payload = "registration of the file watchers for .sysml, .kerml, sysml.toml and sysml.lock";
            :>> sentBy = "the server (it registers its file watchers)";
            :>> carriedOn = "the stdio session of the extension";
        }
        item 'sysml/applyPlan' : LspEntry {
            doc /* The sysml/applyPlan request, sent by the server, for a local socket client whose edit the editor must apply. */
            :>> direction = "serverToClient";
            :>> kind = "request";
            :>> payload = "tool name and plan of edits for the editor to apply";
            :>> sentBy = "the server, for a local socket client whose edit the editor must apply";
            :>> carriedOn = "the stdio session of the extension (the request starts at a socket client)";
        }
        item 'sysml/uiTool' : LspEntry {
            doc /* The sysml/uiTool request, sent by the server, for a local socket client whose tool only the editor serves. */
            :>> direction = "serverToClient";
            :>> kind = "request";
            :>> payload = "name and arguments of a tool only the editor serves";
            :>> sentBy = "the server, for a local socket client whose tool only the editor serves";
            :>> carriedOn = "the stdio session of the extension (the request starts at a socket client)";
        }
        dependency from 'textDocument/publishDiagnostics' to FnLanguageServer::Serving::PublishDiagnostics;
        dependency from 'model/changed' to FnLanguageServer::Serving::AnnounceModelChange;
        dependency from 'window/showMessage' to FnLanguageServer::Formatting::AnswerFormatRequest;
        dependency from 'window/showMessage' to FnLanguageServer::Projects::KeepProjectIds;
        dependency from 'window/logMessage' to FnLanguageServer::Projects::KeepProjectIds;
        dependency from 'client/registerCapability' to FnLanguageServer::Serving::WatchWorkspaceFiles;
        dependency from 'sysml/applyPlan' to FnLanguageServer::Sockets::RelayReverseRequest;
        dependency from 'sysml/uiTool' to FnLanguageServer::Sockets::RelayReverseRequest;
    }
}

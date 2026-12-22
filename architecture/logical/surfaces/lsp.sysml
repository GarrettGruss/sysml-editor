package SurfaceLsp {
    private import Arch::*;
    private import ScalarValues::*;
    doc /* The messages between the editor and the language server: the standard ones the server implements and the sysml/* and model/* ones of this product, each traced to the function that answers or sends it. */
    item def LspEntry {
        doc /* One message of the language server protocol that the server handles or sends. */
        attribute direction : String;
        attribute kind : String;
        attribute payload : String;
    }
    item def LspLifecycleMessages {
        doc /* The messages that start and stop a language server session. */
        @Inventory { surface = "lsp"; }
        item 'initialize' : LspEntry {
            doc /* The initialize request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "options of the client (project mode, trust, bundled libraries) -> server capabilities";
        }
        item 'initialized' : LspEntry {
            doc /* The initialized notification (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "none; the server then registers its file watchers";
        }
        item 'shutdown' : LspEntry {
            doc /* The shutdown request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "none -> null; the server saves the ID files";
        }
        item 'exit' : LspEntry {
            doc /* The exit notification (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "none; the server ends";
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
            doc /* The textDocument/didOpen notification (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "document uri, version and full text";
        }
        item 'textDocument/didChange' : LspEntry {
            doc /* The textDocument/didChange notification (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "document uri, version and the full new text";
        }
        item 'textDocument/didClose' : LspEntry {
            doc /* The textDocument/didClose notification (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "document uri";
        }
        item 'textDocument/didSave' : LspEntry {
            doc /* The textDocument/didSave notification (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "document uri; the server marks the file clean";
        }
        item 'workspace/didChangeWorkspaceFolders' : LspEntry {
            doc /* The workspace/didChangeWorkspaceFolders notification (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "folders added and removed";
        }
        item 'workspace/didChangeWatchedFiles' : LspEntry {
            doc /* The workspace/didChangeWatchedFiles notification (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "list of changed file uris with the kind of change";
        }
        item 'sysml/trust' : LspEntry {
            doc /* The sysml/trust notification (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "notification";
            :>> payload = "trusted: true or false, the trust of the workspace";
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
            doc /* The textDocument/definition request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and position -> locations of the definition";
        }
        item 'textDocument/references' : LspEntry {
            doc /* The textDocument/references request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and position -> locations that refer to the element";
        }
        item 'textDocument/prepareRename' : LspEntry {
            doc /* The textDocument/prepareRename request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and position -> range and placeholder, or a refusal";
        }
        item 'textDocument/rename' : LspEntry {
            doc /* The textDocument/rename request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document, position and new name -> workspace edit";
        }
        item 'textDocument/hover' : LspEntry {
            doc /* The textDocument/hover request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and position -> markdown text";
        }
        item 'textDocument/completion' : LspEntry {
            doc /* The textDocument/completion request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and position -> completion items";
        }
        item 'textDocument/formatting' : LspEntry {
            doc /* The textDocument/formatting request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document -> text edits";
        }
        item 'textDocument/rangeFormatting' : LspEntry {
            doc /* The textDocument/rangeFormatting request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and range -> text edits";
        }
        item 'textDocument/inlayHint' : LspEntry {
            doc /* The textDocument/inlayHint request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and range -> inlay hints";
        }
        item 'textDocument/semanticTokens/full' : LspEntry {
            doc /* The textDocument/semanticTokens/full request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document -> semantic tokens";
        }
        item 'textDocument/semanticTokens/range' : LspEntry {
            doc /* The textDocument/semanticTokens/range request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document and range -> semantic tokens";
        }
        item 'textDocument/documentSymbol' : LspEntry {
            doc /* The textDocument/documentSymbol request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document -> symbol outline";
        }
        item 'workspace/symbol' : LspEntry {
            doc /* The workspace/symbol request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "query text -> symbols of the workspace";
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
            doc /* The sysml/projects request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "none -> projects and the folders of their dependencies";
        }
        item 'sysml/unsaved' : LspEntry {
            doc /* The sysml/unsaved request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "folder -> open documents that have unsaved edits";
        }
        item 'sysml/tool' : LspEntry {
            doc /* The sysml/tool request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "name, arguments, trusted, open diagrams -> text, isError, structured, plan, needsEditor, tsPlan";
        }
        item 'sysml/applyOps' : LspEntry {
            doc /* The sysml/applyOps request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "list of operations -> result and plan, all or nothing";
        }
        item 'sysml/format' : LspEntry {
            doc /* The sysml/format request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "project root -> format edits of every own file and the files skipped";
        }
        item 'model/documents' : LspEntry {
            doc /* The model/documents request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "uris, library flag -> element model of the documents";
        }
        item 'model/tree' : LspEntry {
            doc /* The model/tree request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "parent id (none for the roots) -> child nodes";
        }
        item 'model/element' : LspEntry {
            doc /* The model/element request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "element id -> details of the element";
        }
        item 'model/validate' : LspEntry {
            doc /* The model/validate request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "document uri (none for all) -> problems";
        }
        item 'model/plan' : LspEntry {
            doc /* The model/plan request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "edit intent and the versions it is planned against -> plan of text edits";
        }
        item 'model/preview' : LspEntry {
            doc /* The model/preview request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "edit intent -> what the edit would change";
        }
        item 'model/diagram' : LspEntry {
            doc /* The model/diagram request (the editor sends it). */
            :>> direction = "clientToServer";
            :>> kind = "request";
            :>> payload = "diagram uri -> elements and relations the diagram shows";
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
            doc /* The textDocument/publishDiagnostics notification (the server sends it). */
            :>> direction = "serverToClient";
            :>> kind = "notification";
            :>> payload = "document uri and its problems";
        }
        item 'model/changed' : LspEntry {
            doc /* The model/changed notification (the server sends it). */
            :>> direction = "serverToClient";
            :>> kind = "notification";
            :>> payload = "documents that changed, documents affected and the new revision";
        }
        item 'window/showMessage' : LspEntry {
            doc /* The window/showMessage notification (the server sends it). */
            :>> direction = "serverToClient";
            :>> kind = "notification";
            :>> payload = "type and message, to show the user";
        }
        item 'window/logMessage' : LspEntry {
            doc /* The window/logMessage notification (the server sends it). */
            :>> direction = "serverToClient";
            :>> kind = "notification";
            :>> payload = "type and message, for the log";
        }
        item 'client/registerCapability' : LspEntry {
            doc /* The client/registerCapability request (the server sends it). */
            :>> direction = "serverToClient";
            :>> kind = "request";
            :>> payload = "registration of the file watchers for .sysml, .kerml, sysml.toml and sysml.lock";
        }
        item 'sysml/applyPlan' : LspEntry {
            doc /* The sysml/applyPlan request (the server sends it). */
            :>> direction = "serverToClient";
            :>> kind = "request";
            :>> payload = "tool name and plan of edits for the editor to apply";
        }
        item 'sysml/uiTool' : LspEntry {
            doc /* The sysml/uiTool request (the server sends it). */
            :>> direction = "serverToClient";
            :>> kind = "request";
            :>> payload = "name and arguments of a tool only the editor serves";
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

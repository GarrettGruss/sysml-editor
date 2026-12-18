/* Interface inventory: the language server protocol. Owner: B4. */
package SysMLEditorLsp {
    private import ScalarValues::*;
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;

    doc /* The standard LSP methods the server implements and every custom request and notification, with direction and payload: one item def per method, tagged LspMethod. The server (crates/sysml-ls) is the provider; the client is the VS Code extension (src/client) or, for the local socket, a socket client such as sysml mcp. Custom methods use the prefixes sysml/ and model/. Payload attributes are the fields of params and result; those marked result are in the response. A method name with a slash is quoted. Handled by LspRouter, WorkspaceHub or PlanService as each doc says. */

    port def LspServerPort :> LspPort {
        doc /* The language server surface: JSON-RPC 2.0 with Content-Length framing over the stdio of the server process (extension host) or over the local socket or Windows pipe (socket clients). Requests and notifications flow both ways. */
        in item notification : LspMessage;
        out item serverRequest : LspMessage;
    }
    interface def LspServerLink :> LspLink {
        doc /* A client of the language server: the extension host over stdio, or a socket client over the local socket. */
    }

    item def 'initialize' {
        doc /* Start the session: the client sends its root folders, capabilities and the sysml initialization options; the server answers its capabilities. Handled by LspRouter (lib.rs run_with); a socket client gets an empty capabilities object and serverInfo from WorkspaceHub. */
        @LspMethod { method = "initialize"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute processId : Integer; /* the client process */
        attribute rootUri : String [0..1]; /* deprecated root, used when no workspace folders are sent */
        attribute workspaceFolders : String [0..*]; /* folder URIs; each stands for the project that holds it (nearest sysml.toml upward) */
        attribute capabilitiesWatchDynamicRegistration : Boolean; /* capabilities.workspace.didChangeWatchedFiles.dynamicRegistration, decides whether the server registers its own file watchers */
        attribute initializationOptions : String [0..1]; /* JSON object, see the fields below */
        attribute exclude : String [0..*]; /* option exclude: the sysml.exclude globs */
        attribute libraryPaths : String [0..*]; /* option libraryPaths: library folders for path and library dependencies */
        attribute noProject : Boolean; /* option noProject: ignore sysml.toml manifests (sysml.project.ignoreManifest) */
        attribute bundledLibraries : String [0..1]; /* option bundledLibraries: map from bundled project name to its folder in the extension */
        attribute reverseRequests : Boolean; /* option reverseRequests: this client answers sysml/applyPlan and sysml/uiTool */
        attribute trusted : Boolean; /* option trusted: the workspace is trusted, so write tools may run */
        attribute capabilities : String; /* result: textDocumentSync (full, open and close, save without text), definitionProvider, referencesProvider, renameProvider with prepareProvider, documentSymbolProvider, hoverProvider, completionProvider with trigger characters . and :, workspaceSymbolProvider */
        attribute serverInfo : String [0..1]; /* result for socket clients: name sysml and the crate version */
    }
    item def 'initialized' {
        doc /* The client is ready. The server then registers watchers for .sysml, .kerml, sysml.toml and sysml.lock files with client/registerCapability when the client supports dynamic registration. Handled by LspRouter. */
        @LspMethod { method = "initialized"; direction = LspDirection::clientToServer; kind = LspKind::notification; }
    }
    item def 'shutdown' {
        doc /* Ask the server to stop: the ID sidecar is saved and the result is null. Handled by LspRouter (lsp-server handle_shutdown); socket clients get null from WorkspaceHub. */
        @LspMethod { method = "shutdown"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute result : String [0..1]; /* null */
    }
    item def 'exit' {
        doc /* End the process after shutdown: exit code 0 after shutdown, 1 without it. The sidecar is saved first. Handled by LspRouter. */
        @LspMethod { method = "exit"; direction = LspDirection::clientToServer; kind = LspKind::notification; }
    }
    item def 'textDocument/didOpen' {
        doc /* A document was opened in the editor: its text replaces the disk text in the model and its diagnostics are always published. Handled by LspRouter. */
        @LspMethod { method = "textDocument/didOpen"; direction = LspDirection::clientToServer; kind = LspKind::notification; }
        attribute uri : String;
        attribute languageId : String;
        attribute version : Integer;
        attribute text : String;
    }
    item def 'textDocument/didChange' {
        doc /* The text of an open document changed. Full sync: the last content change carries the whole text; only this document is re-parsed. Handled by LspRouter. */
        @LspMethod { method = "textDocument/didChange"; direction = LspDirection::clientToServer; kind = LspKind::notification; }
        attribute uri : String;
        attribute version : Integer;
        attribute text : String; /* the whole new text */
    }
    item def 'textDocument/didClose' {
        doc /* A document was closed: the model returns to the disk text. Handled by LspRouter. */
        @LspMethod { method = "textDocument/didClose"; direction = LspDirection::clientToServer; kind = LspKind::notification; }
        attribute uri : String;
    }
    item def 'textDocument/didSave' {
        doc /* A document was saved: it is no longer dirty, so a later delete notice of the file is honoured. Handled by LspRouter. */
        @LspMethod { method = "textDocument/didSave"; direction = LspDirection::clientToServer; kind = LspKind::notification; }
        attribute uri : String;
    }
    item def 'workspace/didChangeWatchedFiles' {
        doc /* Files changed on disk (created, changed, deleted): model files are reloaded, a changed sysml.toml reloads the projects, a change in a dependency refreshes sysml.lock. Handled by LspRouter, which also watches the folders itself and debounces those events. */
        @LspMethod { method = "workspace/didChangeWatchedFiles"; direction = LspDirection::clientToServer; kind = LspKind::notification; }
        attribute uri : String [0..*]; /* one per change */
        attribute type : Integer [0..*]; /* 1 created, 2 changed, 3 deleted */
    }
    item def 'textDocument/definition' {
        doc /* Go to the definition of the reference at a position. Handled by LspRouter with ModelNavigator. */
        @LspMethod { method = "textDocument/definition"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute uri : String;
        attribute line : Integer;
        attribute character : Integer;
        attribute location : String [0..1]; /* result: uri and range of the definition, or null */
    }
    item def 'textDocument/references' {
        doc /* Find every reference to the element at a position, with or without its declaration. Handled by LspRouter with ModelNavigator. */
        @LspMethod { method = "textDocument/references"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute uri : String;
        attribute line : Integer;
        attribute character : Integer;
        attribute includeDeclaration : Boolean;
        attribute locations : String [0..*]; /* result: uri and range of each reference */
    }
    item def 'textDocument/prepareRename' {
        doc /* Check that the element at a position can be renamed and return the range of its name; the error message says why not. Handled by LspRouter with ModelNavigator. */
        @LspMethod { method = "textDocument/prepareRename"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute uri : String;
        attribute line : Integer;
        attribute character : Integer;
        attribute range : String; /* result: range of the name */
    }
    item def 'textDocument/rename' {
        doc /* Rename the element at a position and every reference to it; the result is a WorkspaceEdit with changes per URI that the client applies. Handled by LspRouter with ModelNavigator (the editor's own rename goes through model/plan). */
        @LspMethod { method = "textDocument/rename"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute uri : String;
        attribute line : Integer;
        attribute character : Integer;
        attribute newName : String;
        attribute edit : String; /* result: WorkspaceEdit, changes per document URI */
    }
    item def 'textDocument/hover' {
        doc /* Describe the element at a position: kind and name, qualified name, relations, multiplicity, documentation and whether it is standard library, as Markdown. Handled by LspRouter with EditorAssist. */
        @LspMethod { method = "textDocument/hover"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute uri : String;
        attribute line : Integer;
        attribute character : Integer;
        attribute contents : String [0..1]; /* result: Markdown */
        attribute range : String [0..1]; /* result: range of the hovered name */
    }
    item def 'textDocument/completion' {
        doc /* Complete keywords and symbols at a position. Trigger characters are . and :; an automatic trigger may return an incomplete list. Handled by LspRouter with EditorAssist. */
        @LspMethod { method = "textDocument/completion"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute uri : String;
        attribute line : Integer;
        attribute character : Integer;
        attribute triggerKind : Integer; /* 1 invoked, 2 trigger character */
        attribute items : String [0..*]; /* result: label, kind, detail and insert text of each item */
        attribute isIncomplete : Boolean; /* result */
    }
    item def 'textDocument/documentSymbol' {
        doc /* List the symbols of a document as a tree for the outline. Handled by LspRouter with ModelNavigator. */
        @LspMethod { method = "textDocument/documentSymbol"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute uri : String;
        attribute symbols : String [0..*]; /* result: name, kind, range and children */
    }
    item def 'workspace/symbol' {
        doc /* Find named elements of the workspace by a query, at most 200. Handled by LspRouter with ModelNavigator. */
        @LspMethod { method = "workspace/symbol"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute query : String;
        attribute symbols : String [0..*]; /* result: name, kind, containerName and location */
    }
    item def 'textDocument/publishDiagnostics' {
        doc /* Publish the diagnostics of a document after a change, only when they differ from the last ones sent; an open document is always published. Sent by LspRouter, shown by ProblemsPublisher through VS Code's language client. */
        @LspMethod { method = "textDocument/publishDiagnostics"; direction = LspDirection::serverToClient; kind = LspKind::notification; }
        attribute uri : String;
        attribute diagnostics : String [0..*]; /* range, severity, code and message of each */
    }
    item def 'client/registerCapability' {
        doc /* The server registers file watchers for .sysml, .kerml, sysml.toml and sysml.lock with the client after initialized. Sent by LspRouter. */
        @LspMethod { method = "client/registerCapability"; direction = LspDirection::serverToClient; kind = LspKind::request; }
        attribute watchers : String [0..*]; /* glob patterns, method workspace/didChangeWatchedFiles */
    }
    item def 'sysml/projects' {
        doc /* List the open projects and the folders of their dependencies; the extension treats those folders as read-only library content. Handled by LspRouter; used by ProjectSupport. */
        @LspMethod { method = "sysml/projects"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute projects : String [0..*]; /* result: root, name and dependencies of each project */
        attribute dependencies : String [0..*]; /* result, per project: name, version, source (path, library, bundled) and root folder */
    }
    item def 'sysml/tool' {
        doc /* Run one agent tool on the server's model. A write tool also returns its plan for the client to apply. From the editor the reply carries tsPlan with UTF-16 offsets and needsEditor when the tool needs VS Code; a socket client may ask apply, which sends the plan to the attached editor as sysml/applyPlan or writes it to disk. Handled by LspRouter (editor) or WorkspaceHub (socket clients). */
        @LspMethod { method = "sysml/tool"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute name : String; /* tool name such as sysml_get_element */
        attribute arguments : String; /* JSON object of the tool inputs */
        attribute apply : Boolean; /* socket clients: apply the plan (default true) */
        attribute trusted : Boolean; /* editor path: workspace trust of the caller, absent means untrusted so write tools refuse */
        attribute text : String; /* result */
        attribute isError : Boolean; /* result */
        attribute structured : String [0..1]; /* result: the structured JSON of the tool */
        attribute plan : String [0..1]; /* result: the edit plan in byte offsets */
        attribute tsPlan : String [0..1]; /* result: the same plan in UTF-16 offsets */
        attribute needsEditor : Boolean; /* result: the tool needs the editor */
    }
    item def 'sysml/applyOps' {
        doc /* Socket clients only: run many tool operations as one all-or-nothing transaction on one snapshot and apply the one plan. Handled by WorkspaceHub with OperationBatch. */
        @LspMethod { method = "sysml/applyOps"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute ops : String; /* JSON array of operations {tool, arguments} */
        attribute apply : Boolean; /* default true */
        attribute text : String; /* result */
        attribute isError : Boolean; /* result */
        attribute structured : String [0..1]; /* result: operations with their summaries and the files written, or the failed operation */
    }
    item def 'sysml/trust' {
        doc /* The workspace was granted trust: write tools may now run for the client and for socket clients that inherit its trust. Sent by ServerSupervisor, handled by LspRouter. */
        @LspMethod { method = "sysml/trust"; direction = LspDirection::clientToServer; kind = LspKind::notification; }
        attribute trusted : Boolean;
    }
    item def 'model/documents' {
        doc /* Fetch the element trees of documents, with their text and syntax errors, for the client's mirror of the model. Handled by LspRouter with ModelQueryApi; used by ServerModelClient. */
        @LspMethod { method = "model/documents"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute uris : String [0..*]; /* restrict to these documents; absent means every workspace document */
        attribute 'library' : Boolean; /* include the standard-library documents */
        attribute revision : Integer; /* result */
        attribute documents : String [0..*]; /* result: uri, library, text, errors, roots and elements of each */
        attribute missing : String [0..*]; /* result: requested documents the server does not have */
    }
    item def 'model/tree' {
        doc /* Fetch the children of one element, or the roots, for the Model view; elements are addressed by stable ID. Handled by LspRouter with ModelQueryApi; used by ServerModelClient. */
        @LspMethod { method = "model/tree"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute parent : String [0..1]; /* element ID; absent means the roots */
        attribute revision : Integer; /* result */
        attribute nodes : String [0..*]; /* result: id, kind, icon, label, description, qualifiedName, uri, isRoot, hasChildren, range and selectionRange */
    }
    item def 'model/element' {
        doc /* Fetch the details of one element by ID: kind, names, owner, members, types, specializations, multiplicity, direction, visibility, ranges and documentation. Handled by LspRouter with ModelQueryApi. */
        @LspMethod { method = "model/element"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute id : String;
        attribute element : String; /* result: the details */
    }
    item def 'model/validate' {
        doc /* Validate the workspace or one document and return the diagnostics with the error and warning counts. Handled by LspRouter with ModelQueryApi. */
        @LspMethod { method = "model/validate"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute uri : String [0..1]; /* one document; absent means all */
        attribute revision : Integer; /* result */
        attribute errors : Integer; /* result */
        attribute warnings : Integer; /* result */
        attribute files : String [0..*]; /* result: uri and diagnostics of each document */
    }
    item def 'model/plan' {
        doc /* Plan an edit: intents in, a plan out; the client applies it. Nothing changes on the server. A plan made against a document that changed since is refused as stale. Handled by PlanService. */
        @LspMethod { method = "model/plan"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute intent : String; /* JSON operation or array of operations, elements by $el reference, ID or qualified name */
        attribute docVersions : String [0..1]; /* JSON object uri to document version the client planned against */
        attribute diagrams : String [0..*]; /* open diagram files {uri, text} the plan should keep in step */
        attribute edit : String [0..1]; /* result: documentChanges with UTF-16 ranges per document */
        attribute plan : String [0..1]; /* result: edits, new files, diagram updates */
        attribute selection : String [0..*]; /* result: IDs of the affected elements */
        attribute description : String [0..1]; /* result */
        attribute refused : String [0..1]; /* result: why the plan was refused */
        attribute stale : Boolean; /* result: the refusal is a stale document version */
    }
    item def 'model/preview' {
        doc /* Read-only reports of the planner: the planned changes of a find and replace, what deleting an element affects, or the relationship kinds valid between two elements. Handled by PlanService. */
        @LspMethod { method = "model/preview"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute kind : String; /* findReplace, deleteImpact or relationshipKinds */
        attribute options : String [0..1]; /* findReplace: find, replace, scope, matchCase, wholeWord */
        attribute id : String [0..1]; /* deleteImpact: element ID, $el reference or qualified name */
        attribute diagrams : String [0..*]; /* deleteImpact: open diagram files */
        attribute source : String [0..1]; /* relationshipKinds: first element */
        attribute target : String [0..1]; /* relationshipKinds: second element, absent lists the candidates */
        attribute deep : Boolean; /* relationshipKinds: look at inherited features, default true */
        attribute report : String; /* result: the report, or refused with the reason */
    }
    item def 'model/diagram' {
        doc /* Read a .sysmld file (from uri on disk, or the given text), upgrade version 1 to version 2 in memory without writing, refresh its element references and say what each element is now. Handled by PlanService with DiagramFileCodec and DiagramMigrator. */
        @LspMethod { method = "model/diagram"; direction = LspDirection::clientToServer; kind = LspKind::request; }
        attribute uri : String [0..1]; /* a .sysmld file */
        attribute text : String [0..1]; /* or the file text */
        attribute diagram : String; /* result: the version 2 diagram */
        attribute migrated : Boolean; /* result: it was version 1 */
        attribute unresolved : String [0..*]; /* result: key and hint of references that no longer resolve */
        attribute elements : String; /* result: per element ID kind, name, qualifiedName and uri */
        attribute server_ms : Real; /* result: time on the server */
    }
    item def 'model/changed' {
        doc /* The model changed: the new revision, the changed documents and every affected document, so the client mirror refetches only those. Sent by LspRouter after every change; handled by ServerModelClient. */
        @LspMethod { method = "model/changed"; direction = LspDirection::serverToClient; kind = LspKind::notification; }
        attribute revision : Integer;
        attribute changed : String [0..*]; /* document URIs whose text changed */
        attribute affected : String [0..*]; /* document URIs whose validation may change */
    }
    item def 'sysml/applyPlan' {
        doc /* Reverse request: the server asks the editor to apply the plan of a tool called by a socket client, through the editor's own apply path (document versions checked, saved at once, open diagrams following, createOnly honoured). Sent by WorkspaceHub, handled by ReverseRequestHandler, which answers ok, reason, stale and unsaved. */
        @LspMethod { method = "sysml/applyPlan"; direction = LspDirection::serverToClient; kind = LspKind::request; }
        attribute tool : String; /* the tool or sysml/applyOps */
        attribute plan : String; /* the plan with UTF-16 offset edits */
        attribute ok : Boolean; /* result */
        attribute reason : String [0..1]; /* result: why the editor refused */
        attribute stale : Boolean; /* result: a document changed since the plan was made */
        attribute unsaved : String [0..*]; /* result: files applied but not saved */
    }
    item def 'sysml/uiTool' {
        doc /* Reverse request: the server asks the editor to run a tool only the editor serves (sysml_ui_*, DoDAF image drawing, tools the core refuses with VS Code must be open). Sent by WorkspaceHub, handled by ReverseRequestHandler and UiDriver. */
        @LspMethod { method = "sysml/uiTool"; direction = LspDirection::serverToClient; kind = LspKind::request; }
        attribute name : String;
        attribute arguments : String; /* JSON object */
        attribute text : String; /* result */
        attribute isError : Boolean; /* result */
        attribute structured : String [0..1]; /* result */
        attribute image : String [0..1]; /* result: base64 PNG when the tool returns one */
    }
}

/* User flow: edit SysML text with live diagnostics, hover, completion and rename. */
package FlowEditTextLive {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: edit SysML text with live diagnostics, hover, completion and rename.
        Traced through the vscode-languageclient in src/client/index.ts (it sends the document notifications and requests; the extension adds no function of its own for them) and crates/sysml-ls/src/lib.rs (serve_loop, the didOpen, didChange and didSave handlers, the request handlers, publish).
        With sysml.core rust (the default) the text editor, hover, completion, definition, references and rename are VS Code's own features fed by the server; the extension adds no text UI. Typing sends textDocument/didChange (full sync); the server re-parses, re-indexes, validates and sends textDocument/publishDiagnostics and, to the extension, model/changed.
        Rename: the server answers textDocument/rename with a WorkspaceEdit (NavigateModel, nav.rs rename, not the edit planner); VS Code applies it to the open buffers. No extension code saves that edit; the buffer is saved by the user or by files.autoSave. This differs from the Model view rename (sysml.tree.rename), which the extension applies and saves at once (flow FlowEditModelFromDiagram shows that path; its text is planned by PlanRename). */

    #Capability use case def EditText {
        doc /* The modeler edits SysML or KerML text and gets problems, hover, completion, definition and rename while typing. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        objective { doc /* Text that is checked as it is typed, with names resolved across the workspace. */ }
    }

    part def EditTextFlow {
        doc /* Action flow of EditText: typing, diagnostics, hover, completion, rename. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Edit SysML text with live diagnostics, hover, completion and rename"; }

        part person : Modeler;
        part host : ExtensionHost {
            doc /* The language client: vscode-languageclient inside the host (src/client/index.ts) sends the document notifications and the requests, and hands the WorkspaceEdit of a rename to VS Code. */
        }
        part router : LspRouter {
            doc /* The server side of the language protocol in crates/sysml-ls/src/lib.rs. */
            perform action stepSync : SyncDocuments;
            perform action stepRoute : RouteLspRequest;
            perform action stepPublish : PublishServerDiagnostics;
        }
        part engine : WorkspaceEngine { perform action stepReparse : HoldWorkspace; }
        part syntax : Parser { perform action stepParse : Parse; }
        part resolver : ModelIndex {
            perform action stepIndex : IndexModel;
            perform action stepValidate : ValidateModel;
        }
        part assist : EditorAssist { perform action stepAssist : ProvideEditorAssist; }
        part navigator : StructureCore::ModelNavigator {
            doc /* The text rename is computed by the navigation helpers of the core (nav.rs rename), not by the model edit planner; the Model view rename goes through PlanRename instead. */
            perform action stepRename : NavigateModel;
        }

        part vscode : VsCode;

        interface lspLink : LspLink connect host.lsp to router.lsp;
        interface apiLink : VsCodeApiLink connect host.vscodeApi to vscode.api;
        interface modelerUi : UiLink connect person.ui to vscode.ui;

        first router.stepSync then router.stepRoute;
        first router.stepRoute then engine.stepReparse;
        first engine.stepReparse then syntax.stepParse;
        first syntax.stepParse then resolver.stepIndex;
        first resolver.stepIndex then resolver.stepValidate;
        first resolver.stepValidate then router.stepPublish;
        first router.stepPublish then assist.stepAssist;
        first assist.stepAssist then navigator.stepRename;

        /* Sequence view. Wire names: textDocument/didChange, textDocument/publishDiagnostics, textDocument/hover, textDocument/completion, textDocument/prepareRename, textDocument/rename. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgTyping of UserGesture from person to host;
        message msgDidChange of SysMLEditorLsp::'textDocument/didChange' from host to router.stepSync;
        message msgRouteChange of SysMLEditorFormats::SysmlSourceFile from router.stepSync to router.stepRoute;
        message msgHoldChange of SysMLEditorFormats::SysmlSourceFile from router.stepRoute to engine.stepReparse;
        message msgParseText of SysMLEditorFormats::SysmlSourceFile from engine.stepReparse to syntax.stepParse;
        message msgSyntaxTree of SyntaxTree from syntax.stepParse to resolver.stepIndex;
        message msgIndexedModel of ModelSnapshot from resolver.stepIndex to resolver.stepValidate;
        message msgDiagnostics of Diagnostic from resolver.stepValidate to router.stepPublish;
        message msgPublishDiagnostics of SysMLEditorLsp::'textDocument/publishDiagnostics' from router.stepPublish to host;
        message msgHover of SysMLEditorLsp::'textDocument/hover' from host to assist.stepAssist;
        message msgCompletion of SysMLEditorLsp::'textDocument/completion' from host to assist.stepAssist;
        message msgHoverResult of SysMLEditorLsp::'textDocument/hover' from assist.stepAssist to host;
        message msgRename of SysMLEditorLsp::'textDocument/rename' from host to navigator.stepRename;
        message msgWorkspaceEdit of SysMLEditorLsp::'textDocument/rename' from navigator.stepRename to host;

        first msgTyping then msgDidChange;
        first msgDidChange then msgRouteChange;
        first msgRouteChange then msgHoldChange;
        first msgHoldChange then msgParseText;
        first msgParseText then msgSyntaxTree;
        first msgSyntaxTree then msgIndexedModel;
        first msgIndexedModel then msgDiagnostics;
        first msgDiagnostics then msgPublishDiagnostics;
        first msgPublishDiagnostics then msgHover;
        first msgHover then msgCompletion;
        first msgCompletion then msgHoverResult;
        first msgHoverResult then msgRename;
        first msgRename then msgWorkspaceEdit;
    }
}

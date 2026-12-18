/* User flow: edit SysML text with live diagnostics, hover, completion and rename. Owner: B5. */
package FlowEditTextLive {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: edit SysML text with live diagnostics, hover, completion and rename.
        Traced through the vscode-languageclient in src/client/index.ts and crates/sysml-ls/src/lib.rs (serve_loop, request handlers, publish).
        With sysml.core rust (the default) the text editor, hover, completion, definition, references and rename are VS Code's own features fed by the server; the extension adds no text UI. Typing sends textDocument/didChange (full sync); the server re-parses, re-indexes, validates and sends textDocument/publishDiagnostics and, to the extension, model/changed.
        Rename: the server answers textDocument/rename with a WorkspaceEdit (nav.rs, ModelIndex); VS Code applies it to the open buffers. No extension code saves that edit; the buffer is saved by the user or by files.autoSave. This differs from the Model view rename (sysml.tree.rename), which the extension applies and saves at once (flow FlowEditModelFromDiagram shows that path). */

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
            doc /* The language client: document sync, requests and the WorkspaceEdit of a rename are carried by vscode-languageclient inside the host (src/client/index.ts). RouteIntentToServer is the nearest function; there is no separate function for document sync. */
            perform action stepSync : RouteIntentToServer;
        }
        part router : LspRouter { perform action stepRoute : RouteLspRequest; }
        part engine : WorkspaceEngine { perform action stepReparse : HoldWorkspace; }
        part syntax : Parser { perform action stepParse : Parse; }
        part resolver : ModelIndex {
            perform action stepIndex : IndexModel;
            perform action stepValidate : ValidateModel;
        }
        part assist : EditorAssist { perform action stepAssist : ProvideEditorAssist; }
        part planner : EditPlanner {
            doc /* The text rename is computed by nav.rs (ModelIndex navigation helpers); PlanEdit is the nearest function. */
            perform action stepRename : PlanEdit;
        }
        part problems : ModelHost {
            doc /* With sysml.core rust the language client shows the server's diagnostics itself; PublishProblems is the nearest function (the TypeScript core path publishes through src/diagnostics). */
            perform action stepShow : PublishProblems;
        }

        part vscode : VsCode;

        interface lspLink : LspLink connect host.lsp to router.lsp;
        interface apiLink : VsCodeApiLink connect host.vscodeApi to vscode.api;
        interface modelerUi : UiLink connect person.ui to vscode.ui;

        first host.stepSync then router.stepRoute;
        first router.stepRoute then engine.stepReparse;
        first engine.stepReparse then syntax.stepParse;
        first syntax.stepParse then resolver.stepIndex;
        first resolver.stepIndex then resolver.stepValidate;
        first resolver.stepValidate then problems.stepShow;
        first problems.stepShow then assist.stepAssist;
        first assist.stepAssist then planner.stepRename;

        /* Sequence view. Wire names: textDocument/didChange, textDocument/publishDiagnostics, textDocument/hover, textDocument/completion, textDocument/prepareRename, textDocument/rename. */
        message msgTyping of UserGesture from person to host.stepSync;
        message msgDidChange of SysMLEditorLsp::'textDocument/didChange' from host.stepSync to router.stepRoute;
        message msgPublishDiagnostics of SysMLEditorLsp::'textDocument/publishDiagnostics' from router.stepRoute to problems.stepShow;
        message msgHover of SysMLEditorLsp::'textDocument/hover' from host.stepSync to assist.stepAssist;
        message msgCompletion of SysMLEditorLsp::'textDocument/completion' from host.stepSync to assist.stepAssist;
        message msgHoverResult of SysMLEditorLsp::'textDocument/hover' from assist.stepAssist to host.stepSync;
        message msgRename of SysMLEditorLsp::'textDocument/rename' from host.stepSync to planner.stepRename;
        message msgWorkspaceEdit of SysMLEditorLsp::'textDocument/rename' from planner.stepRename to host.stepSync;
    }
}

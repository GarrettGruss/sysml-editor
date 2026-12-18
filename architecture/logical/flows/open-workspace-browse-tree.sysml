/* User flow: open a workspace and browse the Model tree. Owner: B5. */
package FlowOpenWorkspaceBrowseTree {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: open a workspace and browse the Model tree.
        Traced through src/extension.ts activate, src/client/index.ts startRustClient, crates/sysml-ls/src/lib.rs run_with and serve_loop, src/client/server-index.ts and src/tree/tree-provider.ts.
        Order in the code: VS Code activates the extension on a *.sysml or *.kerml file in the workspace; activate reads sysml.core; with rust (the default) startRustClient finds the binary and checks its version, then the Supervisor spawns "sysml server --stdio"; the server finds the project roots (nearest sysml.toml), loads and indexes every file, listens on a local socket, writes its discovery record, publishes diagnostics and answers model/documents; the ServerIndex mirror fills, the Model view reads it. */

    #Capability use case def BrowseModelTree {
        doc /* The modeler opens a folder and sees every element of the workspace in the Model view, with filter, search and go to source. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        objective { doc /* The Model view shows the packages and elements of every project file, ready to open and select. */ }
    }

    part def BrowseModelTreeFlow {
        doc /* Action flow of BrowseModelTree, from activation to selecting an element. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Open a workspace and browse the Model tree"; }

        part person : Modeler;
        part vscode : VsCode;
        part host : ExtensionHost {
            doc /* Activation, core selection, supervision and the model requests of src/client. */
            perform action stepActivate : ActivateExtension;
            perform action stepSelectCore : SelectCore;
            perform action stepSupervise : SuperviseServer;
            perform action stepFetch : RouteIntentToServer;
        }
        part manifest : ManifestLoader { perform action stepLoadProject : LoadProject; }
        part engine : WorkspaceEngine { perform action stepHold : HoldWorkspace; }
        part syntax : Parser { perform action stepParse : Parse; }
        part resolver : ModelIndex {
            perform action stepIndex : IndexModel;
            perform action stepValidate : ValidateModel;
        }
        part ids : ElementIds { perform action stepReconcile : ReconcileIds; }
        part transport : ServerTransport { perform action stepPublish : PublishServerEndpoint; }
        part router : LspRouter { perform action stepRoute : RouteLspRequest; }
        part tree : ModelTree {
            perform action stepBrowse : BrowseModel;
            perform action stepChangeView : SysMLEditorVsCode::'sysml.tree.changeView';
            perform action stepOpenSource : SysMLEditorVsCode::'sysml.tree.openRelated';
        }
        part search : SearchView { perform action stepSearch : SearchModel; }
        part properties : PropertiesView { perform action stepShowProperties : EditProperties; }


        interface lspLink : LspLink connect host.lsp to router.lsp;
        interface apiLink : VsCodeApiLink connect host.vscodeApi to vscode.api;
        interface modelerUi : UiLink connect person.ui to vscode.ui;

        first host.stepActivate then host.stepSelectCore;
        first host.stepSelectCore then host.stepSupervise;
        first host.stepSupervise then manifest.stepLoadProject;
        first manifest.stepLoadProject then engine.stepHold;
        first engine.stepHold then syntax.stepParse;
        first syntax.stepParse then resolver.stepIndex;
        first resolver.stepIndex then ids.stepReconcile;
        first ids.stepReconcile then transport.stepPublish;
        first transport.stepPublish then resolver.stepValidate;
        first resolver.stepValidate then router.stepRoute;
        first router.stepRoute then host.stepFetch;
        first host.stepFetch then tree.stepBrowse;
        first tree.stepBrowse then tree.stepChangeView;
        first tree.stepChangeView then search.stepSearch;
        first search.stepSearch then tree.stepOpenSource;
        first tree.stepOpenSource then properties.stepShowProperties;

        /* Wire names: activation event, initialize, publishDiagnostics, model/documents, model/changed. */
        message msgActivationEvent of VsCodeApiCall from vscode to host.stepActivate;
        message msgInitialize of SysMLEditorLsp::'initialize' from host.stepSupervise to engine.stepHold;
        message msgModelDocuments of SysMLEditorLsp::'model/documents' from host.stepFetch to router.stepRoute;
        message msgModelDocumentsResult of SysMLEditorLsp::'model/documents' from router.stepRoute to host.stepFetch;
        message msgOpenFolder of UserGesture from person to vscode;
        message msgSelectNode of UserGesture from person to tree.stepBrowse;
        message msgSearchText of UserGesture from person to search.stepSearch;
    }
}

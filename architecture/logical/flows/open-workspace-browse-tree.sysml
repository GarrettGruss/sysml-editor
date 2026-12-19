/* User flow: open a workspace and browse the Model tree. */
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
        part files : WorkspaceFiles;
        part host : ExtensionHost {
            doc /* Activation, core selection, supervision and the model requests of src/client. */
            perform action stepActivate : ActivateExtension;
            perform action stepSelectCore : SelectCore;
            perform action stepSupervise : SuperviseServer;
            perform action stepFetch : MirrorServerModel;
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
        part backend : CliBackend { perform action stepWriteRecord : WriteServerRecord; }
        part router : LspRouter { perform action stepRoute : RouteLspRequest; }
        part tree : ModelTree {
            perform action stepBrowse : BrowseModel;
            perform action stepChangeView : SysMLEditorVsCode::'sysml.tree.changeView';
            perform action stepFilter : SearchModel;
            perform action stepOpenSource : SysMLEditorVsCode::'sysml.tree.openRelated';
        }
        part search : SearchView { perform action stepSearch : ReadSearchQuery; }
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
        first transport.stepPublish then backend.stepWriteRecord;
        first backend.stepWriteRecord then resolver.stepValidate;
        first resolver.stepValidate then router.stepRoute;
        first router.stepRoute then host.stepFetch;
        first host.stepFetch then tree.stepBrowse;
        first tree.stepBrowse then tree.stepChangeView;
        first tree.stepChangeView then search.stepSearch;
        first search.stepSearch then tree.stepFilter;
        first tree.stepFilter then tree.stepOpenSource;
        first tree.stepOpenSource then properties.stepShowProperties;

        /* Wire names: activation event, initialize, publishDiagnostics, model/documents, model/changed. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgOpenFolder of UserGesture from person to vscode;
        message msgActivationEvent of ActivationEvent from vscode to host.stepActivate;
        message msgCoreSetting of CoreSetting from host.stepActivate to host.stepSelectCore;
        message msgServerBinary of ServerBinary from host.stepSelectCore to host.stepSupervise;
        message msgInitialize of SysMLEditorLsp::'initialize' from host.stepSupervise to manifest.stepLoadProject;
        message msgReadManifest of SysMLEditorFormats::SysmlTomlFile from files to manifest.stepLoadProject;
        message msgProjectScope of ProjectScope from manifest.stepLoadProject to engine.stepHold;
        message msgReadSources of SysMLEditorFormats::SysmlSourceFile from files to engine.stepHold;
        message msgParseText of SysMLEditorFormats::SysmlSourceFile from engine.stepHold to syntax.stepParse;
        message msgSyntaxTree of SyntaxTree from syntax.stepParse to resolver.stepIndex;
        message msgIndexedModel of ModelSnapshot from resolver.stepIndex to ids.stepReconcile;
        message msgIdsFile of SysMLEditorFormats::IdsJsonFile from ids.stepReconcile to files;
        message msgWorkspaceLoaded of ModelSnapshot from ids.stepReconcile to transport.stepPublish;
        message msgListening of ServerEndpoint from transport.stepPublish to backend.stepWriteRecord;
        message msgServerRecord of SysMLEditorFormats::ServerDiscoveryRecord from backend.stepWriteRecord to files;
        message msgValidateModel of ModelSnapshot from transport.stepPublish to resolver.stepValidate;
        message msgDiagnostics of Diagnostic from resolver.stepValidate to router.stepRoute;
        message msgModelDocuments of SysMLEditorLsp::'model/documents' from host.stepFetch to router.stepRoute;
        message msgModelDocumentsResult of SysMLEditorLsp::'model/documents' from router.stepRoute to host.stepFetch;
        message msgModelTree of SysMLEditorLsp::'model/tree' from host.stepFetch to tree.stepBrowse;
        message msgSelectNode of UserGesture from person to tree.stepBrowse;
        message msgChangeView of UserGesture from person to tree.stepChangeView;
        message msgSearchText of UserGesture from person to search.stepSearch;
        message msgSearchQuery of SysMLEditorWebview::SearchQuery from search.stepSearch to tree.stepFilter;
        message msgOpenSource of UserGesture from person to tree.stepOpenSource;
        message msgShowProperties of SysMLEditorWebview::PropertiesStateMessage from tree.stepOpenSource to properties.stepShowProperties;

        first msgOpenFolder then msgActivationEvent;
        first msgActivationEvent then msgCoreSetting;
        first msgCoreSetting then msgServerBinary;
        first msgServerBinary then msgInitialize;
        first msgInitialize then msgReadManifest;
        first msgReadManifest then msgProjectScope;
        first msgProjectScope then msgReadSources;
        first msgReadSources then msgParseText;
        first msgParseText then msgSyntaxTree;
        first msgSyntaxTree then msgIndexedModel;
        first msgIndexedModel then msgIdsFile;
        first msgIdsFile then msgWorkspaceLoaded;
        first msgWorkspaceLoaded then msgListening;
        first msgListening then msgServerRecord;
        first msgServerRecord then msgValidateModel;
        first msgValidateModel then msgDiagnostics;
        first msgDiagnostics then msgModelDocuments;
        first msgModelDocuments then msgModelDocumentsResult;
        first msgModelDocumentsResult then msgModelTree;
        first msgModelTree then msgSelectNode;
        first msgSelectNode then msgChangeView;
        first msgChangeView then msgSearchText;
        first msgSearchText then msgSearchQuery;
        first msgSearchQuery then msgOpenSource;
        first msgOpenSource then msgShowProperties;
    }
}

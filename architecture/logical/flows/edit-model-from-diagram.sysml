/* User flow: edit the model from a diagram, the text saved at once. */
package FlowEditModelFromDiagram {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: edit the model from a diagram (add an element, connect two elements, rename, delete) with the SysML text saved at once.
        Traced through src/webview/diagram (gesture, postMessage "model"), src/diagram/diagram-editor.ts (onMessage case "model", onModelIntent), src/model-service/service.ts (ModelService.run), src/client/plan-requests.ts (ServerPlanner, request model/plan), crates/sysml-ls/src/lib.rs and plan.rs (the server plans), src/model-service/vscode-host.ts (applyAndSave), src/client/model-requests.ts and server-index.ts (the model/changed notification and the refetch).
        The server plans and the client applies: the planner returns the text edits, the extension applies them as one WorkspaceEdit and saves the document at once, then diagram files are updated, so the graphical editor and the text never disagree. The saved text reaches the server as the ordinary textDocument/didChange and didSave of the language client; the server re-reads it, validates it, publishes the diagnostics of the changed documents and then announces model/changed, which the extension's model mirror answers by refetching the changed documents. The diagnostics shown in the Problems view are the server's (PublishServerDiagnostics); the extension's own problems publisher is only for diagram-file lint. A plan made from older text is rejected (stale) and planned again, at most twice. The same path serves the Model view, the Properties view, the requirements editor and the agent write tools. Behaviours the Rust planner does not plan yet fall back to the TypeScript planner in src/edit; the model shows the Rust path. */

    #Capability use case def EditModelFromDiagram {
        doc /* The modeler adds, connects, renames or deletes elements on a diagram and the model text changes and is saved at once. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        objective { doc /* One gesture gives one saved text edit, one undo step, refreshed diagnostics and an updated diagram. */ }
    }

    part def EditModelFromDiagramFlow {
        doc /* Action flow and sequence view of EditModelFromDiagram, in the order the code runs. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Edit the model from a diagram, text saved at once"; }

        part person : Modeler;
        part vscode : VsCode;
        part files : WorkspaceFiles;
        part interaction : DiagramInteraction {
            doc /* Palette drop, connect and rename gestures in the diagram webview. */
            perform action stepGesture : HandleDiagramGesture;
        }
        part diagramHost : DiagramHost {
            perform action stepIntent : HostDiagram;
            perform action stepPlace : HostDiagram;
            perform action stepRefresh : HostDiagram;
        }
        part modelService : StructureExtensionHost::ModelService {
            doc /* ModelService.run (src/model-service/service.ts): builds the operation from the diagram intent, asks the planner, hands the plan to the applier. */
            perform action stepRun : RunModelOperation;
        }
        part host : ExtensionHost {
            doc /* ServerPlanner sends model/plan (src/client/plan-requests.ts). */
            perform action stepForward : RouteIntentToServer;
        }
        part mirror : StructureExtensionHost::ServerModelClient {
            doc /* ServerIndex refetches the changed documents after model/changed (src/client/server-index.ts, model-requests.ts). */
            perform action stepMirror : MirrorServerModel;
        }
        part router : LspRouter {
            doc /* Server side (crates/sysml-ls/src/lib.rs): model/plan is routed to the plan service; the saved text arrives as didChange and didSave, is validated, published and announced. */
            perform action stepRoutePlan : RouteLspRequest;
            perform action stepSync : SyncDocuments;
            perform action stepPublish : PublishServerDiagnostics;
            perform action stepAnnounce : AnnounceModelChange;
        }
        part planService : PlanService { perform action stepServePlans : ServePlans; }
        part planner : EditPlanner { perform action stepPlan : PlanEdit; }
        part modelHost : ModelHost {
            doc /* ModelService and VsCodeModelHost: staleness check, one WorkspaceEdit, save, undo entry. */
            perform action stepApply : ApplyEdit;
        }
        part engine : StructureCore::IncrementalEngine { perform action stepReload : ReparseIncrementally; }
        part resolver : ModelIndex { perform action stepValidate : ValidateModel; }
        part layout : DiagramLayoutEngine { perform action stepLayout : LayOutDiagram; }
        part renderer : DiagramRenderer { perform action stepDraw : RenderDiagram; }

        part diagramWebview : DiagramEditor { doc /* The diagram webview process; carries the postMessage port. */ }

        interface lspLink : LspLink connect host.lsp to router.lsp;
        interface apiLink : VsCodeApiLink connect modelHost.vscodeApi to vscode.api;
        interface modelerUi : UiLink connect person.ui to vscode.ui;
        interface diagramLink : PostMessageLink connect diagramHost.diagramView to diagramWebview.host;

        first interaction.stepGesture then diagramHost.stepIntent;
        first diagramHost.stepIntent then modelService.stepRun;
        first modelService.stepRun then host.stepForward;
        first host.stepForward then router.stepRoutePlan;
        first router.stepRoutePlan then planService.stepServePlans;
        first planService.stepServePlans then planner.stepPlan;
        first planner.stepPlan then modelHost.stepApply;
        first modelHost.stepApply then diagramHost.stepPlace;
        first diagramHost.stepPlace then router.stepSync;
        first router.stepSync then engine.stepReload;
        first engine.stepReload then resolver.stepValidate;
        first resolver.stepValidate then router.stepPublish;
        first router.stepPublish then router.stepAnnounce;
        first router.stepAnnounce then mirror.stepMirror;
        first mirror.stepMirror then diagramHost.stepRefresh;
        first diagramHost.stepRefresh then layout.stepLayout;
        first layout.stepLayout then renderer.stepDraw;

        /* Sequence view. Wire names: postMessage model, request model/plan, WorkspaceEdit (workspace.applyEdit), document.save, textDocument/didChange and didSave, publishDiagnostics, notification model/changed, request model/documents, postMessage render. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgGesture of UserGesture from person to interaction.stepGesture;
        message msgModelIntent of SysMLEditorWebview::DiagramModel from interaction.stepGesture to diagramHost.stepIntent;
        message msgIntent of EditIntent from diagramHost.stepIntent to modelService.stepRun;
        message msgRunIntent of EditIntent from modelService.stepRun to host.stepForward;
        message msgModelPlanRequest of SysMLEditorLsp::'model/plan' from host.stepForward to router.stepRoutePlan;
        message msgPlanIntent of EditIntent from router.stepRoutePlan to planService.stepServePlans;
        message msgPlanOps of EditIntent from planService.stepServePlans to planner.stepPlan;
        message msgEditPlan of EditPlan from planner.stepPlan to modelHost.stepApply;
        message msgApplyEdit of WorkspaceEditCall from modelHost.stepApply to vscode;
        message msgSavedText of SysMLEditorFormats::SysmlSourceFile from modelHost.stepApply to files;
        message msgDiagramPlacement of DiagramChange from modelHost.stepApply to diagramHost.stepPlace;
        message msgDiagramFileSaved of SysMLEditorFormats::SysmldDiagramFile from diagramHost.stepPlace to files;
        message msgDidChange of SysMLEditorLsp::'textDocument/didChange' from vscode to router.stepSync;
        message msgReparse of SysMLEditorFormats::SysmlSourceFile from router.stepSync to engine.stepReload;
        message msgReparsedModel of ModelSnapshot from engine.stepReload to resolver.stepValidate;
        message msgDiagnostics of Diagnostic from resolver.stepValidate to router.stepPublish;
        message msgPublishDiagnostics of SysMLEditorLsp::'textDocument/publishDiagnostics' from router.stepPublish to vscode;
        message msgAnnounceChange of SysMLEditorLsp::'model/changed' from router.stepPublish to router.stepAnnounce;
        message msgModelChanged of SysMLEditorLsp::'model/changed' from router.stepAnnounce to mirror.stepMirror;
        message msgRefresh of ModelSnapshot from mirror.stepMirror to diagramHost.stepRefresh;
        message msgRenderAgain of SysMLEditorWebview::DiagramRender from diagramHost.stepRefresh to layout.stepLayout;
        message msgScene of DiagramScene from layout.stepLayout to renderer.stepDraw;

        first msgGesture then msgModelIntent;
        first msgModelIntent then msgIntent;
        first msgIntent then msgRunIntent;
        first msgRunIntent then msgModelPlanRequest;
        first msgModelPlanRequest then msgPlanIntent;
        first msgPlanIntent then msgPlanOps;
        first msgPlanOps then msgEditPlan;
        first msgEditPlan then msgApplyEdit;
        first msgApplyEdit then msgSavedText;
        first msgSavedText then msgDiagramPlacement;
        first msgDiagramPlacement then msgDiagramFileSaved;
        first msgDiagramFileSaved then msgDidChange;
        first msgDidChange then msgReparse;
        first msgReparse then msgReparsedModel;
        first msgReparsedModel then msgDiagnostics;
        first msgDiagnostics then msgPublishDiagnostics;
        first msgPublishDiagnostics then msgAnnounceChange;
        first msgAnnounceChange then msgModelChanged;
        first msgModelChanged then msgRefresh;
        first msgRefresh then msgRenderAgain;
        first msgRenderAgain then msgScene;
    }
}

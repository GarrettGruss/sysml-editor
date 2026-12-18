/* User flow: edit the model from a diagram, the text saved at once. Owner: B5. */
package FlowEditModelFromDiagram {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: edit the model from a diagram (add an element, connect two elements, rename, delete) with the SysML text saved at once.
        Traced through src/webview/diagram (gesture, postMessage "model"), src/diagram/diagram-editor.ts (onMessage case "model", onModelIntent), src/model-service/service.ts (ModelService.run), src/client/plan-requests.ts (ServerPlanner, request model/plan), crates/sysml-ls/src/lib.rs and plan.rs (the server plans), src/model-service/vscode-host.ts (applyAndSave), src/client/server-index.ts (model/changed).
        The server plans and the client applies: the planner returns the text edits, the extension applies them as one WorkspaceEdit and saves the document at once, then diagram files are updated, so the graphical editor and the text never disagree. A plan made from older text is rejected (stale) and planned again, at most twice. The same path serves the Model view, the Properties view, the requirements editor and the agent write tools. Behaviours the Rust planner does not plan yet fall back to the TypeScript planner in src/edit; the model shows the Rust path. */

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
        part host : ExtensionHost {
            doc /* ServerPlanner sends model/plan; ServerIndex fetches the changed documents after model/changed. */
            perform action stepForward : RouteIntentToServer;
            perform action stepMirror : RouteIntentToServer;
        }
        part router : LspRouter {
            perform action stepRoutePlan : RouteLspRequest;
            perform action stepRouteChange : RouteLspRequest;
        }
        part planService : PlanService { perform action stepServePlans : ServePlans; }
        part planner : EditPlanner { perform action stepPlan : PlanEdit; }
        part modelHost : ModelHost {
            doc /* ModelService and VsCodeModelHost: staleness check, one WorkspaceEdit, save, undo entry. */
            perform action stepApply : ApplyEdit;
            perform action stepPublish : PublishProblems;
        }
        part engine : WorkspaceEngine { perform action stepReload : HoldWorkspace; }
        part resolver : ModelIndex { perform action stepValidate : ValidateModel; }
        part layout : DiagramLayoutEngine { perform action stepLayout : LayOutDiagram; }
        part renderer : DiagramRenderer { perform action stepDraw : RenderDiagram; }

        part diagramWebview : DiagramEditor { doc /* The diagram webview process; carries the postMessage port. */ }

        interface lspLink : LspLink connect host.lsp to router.lsp;
        interface apiLink : VsCodeApiLink connect modelHost.vscodeApi to vscode.api;
        interface modelerUi : UiLink connect person.ui to vscode.ui;
        interface diagramLink : PostMessageLink connect diagramHost.diagramView to diagramWebview.host;

        first interaction.stepGesture then diagramHost.stepIntent;
        first diagramHost.stepIntent then host.stepForward;
        first host.stepForward then router.stepRoutePlan;
        first router.stepRoutePlan then planService.stepServePlans;
        first planService.stepServePlans then planner.stepPlan;
        first planner.stepPlan then modelHost.stepApply;
        first modelHost.stepApply then diagramHost.stepPlace;
        first diagramHost.stepPlace then router.stepRouteChange;
        first router.stepRouteChange then engine.stepReload;
        first engine.stepReload then resolver.stepValidate;
        first resolver.stepValidate then modelHost.stepPublish;
        first modelHost.stepPublish then host.stepMirror;
        first host.stepMirror then diagramHost.stepRefresh;
        first diagramHost.stepRefresh then layout.stepLayout;
        first layout.stepLayout then renderer.stepDraw;

        /* Sequence view. Wire names: postMessage model, request model/plan, WorkspaceEdit (workspace.applyEdit), document.save, textDocument/didChange and didSave, publishDiagnostics, notification model/changed, request model/documents, postMessage render. */
        message msgGesture of UserGesture from person to interaction.stepGesture;
        message msgModelIntent of SysMLEditorWebview::DiagramModel from interaction.stepGesture to diagramHost.stepIntent;
        message msgIntent of EditIntent from diagramHost.stepIntent to host.stepForward;
        message msgModelPlanRequest of SysMLEditorLsp::'model/plan' from host.stepForward to router.stepRoutePlan;
        message msgPlanIntent of EditIntent from router.stepRoutePlan to planService.stepServePlans;
        message msgPlanOps of EditIntent from planService.stepServePlans to planner.stepPlan;
        message msgEditPlan of EditPlan from planner.stepPlan to modelHost.stepApply;
        message msgApplyEdit of VsCodeApiCall from modelHost.stepApply to vscode;
        message msgSavedText of SysmlText from modelHost.stepApply to files;
        message msgDiagramPlacement of EditPlan from modelHost.stepApply to diagramHost.stepPlace;
        message msgDidChange of SysMLEditorLsp::'textDocument/didChange' from vscode to router.stepRouteChange;
        message msgPublishDiagnostics of SysMLEditorLsp::'textDocument/publishDiagnostics' from resolver.stepValidate to modelHost.stepPublish;
        message msgModelChanged of SysMLEditorLsp::'model/changed' from router.stepRouteChange to host.stepMirror;
        message msgRefresh of ModelSnapshot from host.stepMirror to diagramHost.stepRefresh;
        message msgRenderAgain of SysMLEditorWebview::DiagramRender from diagramHost.stepRefresh to layout.stepLayout;
    }
}

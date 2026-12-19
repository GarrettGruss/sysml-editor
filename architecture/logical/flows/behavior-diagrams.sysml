/* User flow: behaviour diagrams (state machine, action flow, sequence). */
package FlowBehaviorDiagrams {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: draw and edit behaviour in a state transition, action flow or sequence diagram.
        Traced through src/diagram/new-diagram.ts (the six diagram kinds: general, interconnection, requirements, actionFlow, stateTransition, sequence), src/diagram/diagram-editor.ts (onModelIntent cases add, connectNew, connectNewLifeline, setTransition, stateAction, addTransition), src/model-service/service.ts (addTransition, setTransition, stateAction call the server planner with ops addTransition and setTransition) and crates/sysml-core/src/edit/mod.rs (Op::AddTransition, Op::SetTransition).
        The three kinds differ in what the palette offers and in the layout: a state transition diagram draws states with entry, do and exit actions and transitions with trigger, guard and effect; an action flow diagram draws actions, start and done nodes, control nodes, successions and flows; a sequence diagram draws lifelines and the messages between them in time order (the sequence layout of the diagram webview). Each change is a model edit saved at once through the path of flow FlowEditModelFromDiagram; the flow below follows one transition from the first gesture to the redrawn diagram, and the same hops serve every other behaviour edit. */

    #Capability use case def DrawBehavior {
        doc /* The modeler draws states and transitions, actions and successions, or lifelines and messages, and the behaviour is written to SysML text. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        objective { doc /* A behaviour diagram whose elements and relations exist in the model text. */ }
    }

    part def DrawBehaviorFlow {
        doc /* Action flow of DrawBehavior. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Behaviour diagrams: state machine, action flow, sequence"; }

        part person : Modeler;
        part diagramHost : DiagramHost {
            perform action stepNew : SysMLEditorVsCode::'sysml.newDiagram';
            perform action stepOpen : HostDiagram;
            perform action stepIntent : HostDiagram;
            perform action stepRefresh : HostDiagram;
        }
        part layout : DiagramLayoutEngine {
            doc /* Structure, selection and sequence layouts (src/webview/diagram sequence-layout.ts). */
            perform action stepLayout : LayOutDiagram;
            perform action stepRelayout : LayOutDiagram;
        }
        part renderer : DiagramRenderer {
            perform action stepDraw : RenderDiagram;
            perform action stepRedraw : RenderDiagram;
        }
        part interaction : DiagramInteraction {
            doc /* Palette drop of a state, action or lifeline; drag from a node to draw a transition, succession or message. */
            perform action stepGesture : HandleDiagramGesture;
        }
        part host : ExtensionHost {
            perform action stepForward : RouteIntentToServer;
            perform action stepMirror : MirrorServerModel;
        }
        part router : LspRouter { perform action stepRoute : RouteLspRequest; }
        part planService : PlanService { perform action stepServePlans : ServePlans; }
        part planner : EditPlanner {
            perform action stepPlanBehavior : PlanBehaviorEdit;
        }
        part modelHost : ModelHost { perform action stepApply : ApplyEdit; }

        part vscode : VsCode;
        part files : WorkspaceFiles;
        part diagramWebview : DiagramEditor { doc /* The diagram webview process; carries the postMessage port. */ }

        interface lspLink : LspLink connect host.lsp to router.lsp;
        interface apiLink : VsCodeApiLink connect modelHost.vscodeApi to vscode.api;
        interface modelerUi : UiLink connect person.ui to vscode.ui;
        interface diagramLink : PostMessageLink connect diagramHost.diagramView to diagramWebview.host;

        first diagramHost.stepNew then diagramHost.stepOpen;
        first diagramHost.stepOpen then layout.stepLayout;
        first layout.stepLayout then renderer.stepDraw;
        first renderer.stepDraw then interaction.stepGesture;
        first interaction.stepGesture then diagramHost.stepIntent;
        first diagramHost.stepIntent then host.stepForward;
        first host.stepForward then router.stepRoute;
        first router.stepRoute then planService.stepServePlans;
        first planService.stepServePlans then planner.stepPlanBehavior;
        first planner.stepPlanBehavior then modelHost.stepApply;
        first modelHost.stepApply then host.stepMirror;
        first host.stepMirror then diagramHost.stepRefresh;
        first diagramHost.stepRefresh then layout.stepRelayout;
        first layout.stepRelayout then renderer.stepRedraw;

        /* Wire names: postMessage render, model (intents add, connectNew with relation transition or succession, connectNewLifeline, setTransition, stateAction), request model/plan (ops addTransition, setTransition), WorkspaceEdit. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgNewBehaviorDiagram of UserGesture from person to diagramHost.stepNew;
        message msgNewDiagramFile of SysMLEditorFormats::SysmldDiagramFile from diagramHost.stepNew to diagramHost.stepOpen;
        message msgRender of SysMLEditorWebview::DiagramRender from diagramHost.stepOpen to layout.stepLayout;
        message msgScene of DiagramScene from layout.stepLayout to renderer.stepDraw;
        message msgGesture of UserGesture from person to interaction.stepGesture;
        message msgConnectNew of SysMLEditorWebview::DiagramIntentConnectNew from interaction.stepGesture to diagramHost.stepIntent;
        message msgIntent of EditIntent from diagramHost.stepIntent to host.stepForward;
        message msgModelPlan of SysMLEditorLsp::'model/plan' from host.stepForward to router.stepRoute;
        message msgPlanIntent of EditIntent from router.stepRoute to planService.stepServePlans;
        message msgBehaviorOps of EditIntent from planService.stepServePlans to planner.stepPlanBehavior;
        message msgEditPlan of EditPlan from planner.stepPlanBehavior to modelHost.stepApply;
        message msgSavedText of SysMLEditorFormats::SysmlSourceFile from modelHost.stepApply to files;
        message msgModelChanged of SysMLEditorLsp::'model/changed' from router.stepRoute to host.stepMirror;
        message msgRefresh of ModelSnapshot from host.stepMirror to diagramHost.stepRefresh;
        message msgRenderAgain of SysMLEditorWebview::DiagramRender from diagramHost.stepRefresh to layout.stepRelayout;
        message msgSceneAgain of DiagramScene from layout.stepRelayout to renderer.stepRedraw;

        first msgNewBehaviorDiagram then msgNewDiagramFile;
        first msgNewDiagramFile then msgRender;
        first msgRender then msgScene;
        first msgScene then msgGesture;
        first msgGesture then msgConnectNew;
        first msgConnectNew then msgIntent;
        first msgIntent then msgModelPlan;
        first msgModelPlan then msgPlanIntent;
        first msgPlanIntent then msgBehaviorOps;
        first msgBehaviorOps then msgEditPlan;
        first msgEditPlan then msgSavedText;
        first msgSavedText then msgModelChanged;
        first msgModelChanged then msgRefresh;
        first msgRefresh then msgRenderAgain;
        first msgRenderAgain then msgSceneAgain;
    }
}

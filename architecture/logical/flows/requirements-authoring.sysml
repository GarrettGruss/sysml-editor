/* User flow: requirements (create, Document view palette, satisfy and verify trace, verification matrix, Markdown export). */
package FlowRequirementsAuthoring {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: author requirements in the requirements editor.
        Traced through src/requirements/commands.ts (sysml.openRequirementsEditor), editor.ts (RequirementsEditor: panel, onMessage, exportMatrix), controller.ts (RequirementsController.handle), intent-guard.ts, view-model.ts, matrix.ts, src/webview/requirements and src/requirements/protocol.ts.
        The editor is a webview panel with two views: the Document view (headings, paragraphs, requirement items, a palette to add sections, paragraphs and requirements) and the verification matrix and configurations table. The webview never edits text: it posts an intent; the host guards it (intent-guard) and the controller calls ModelService, so every change takes the saved-at-once path of flow FlowEditModelFromDiagram. Satisfy and verify questions (which element, which verification case) are asked in VS Code pickers on the host side.
        Markdown export: the Export Markdown button of the matrix writes the matrix as Markdown (editor.ts exportMatrix; CSV is the other format). The requirements document itself as Markdown (document-markdown.ts) is served only by the agent tool sysml_read_requirements_document; no editor button writes it. The matrix is rendered by matrixToMarkdown and matrixToCsv in matrix.ts (BuildVerificationMatrix).
        Planning: adding a requirement is a member creation (PlanMemberChange, edit/add_element.rs) and satisfy is a relationship (PlanConnection, connect.rs plan_satisfy). Verify, derive, sections and paragraphs, which this flow does not show, are PlanRequirementEdit. */

    #Capability use case def AuthorRequirements {
        doc /* The modeler creates requirements in a document, traces them to design elements and verification cases, reads the verification matrix and exports it. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        objective { doc /* Requirements, satisfy and verify relations saved in SysML text, and a matrix the modeler can export. */ }
    }

    part def AuthorRequirementsFlow {
        doc /* Action flow of AuthorRequirements. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Author requirements: document, palette, trace, matrix, export"; }

        part person : Modeler;
        part vscode : VsCode;
        part files : WorkspaceFiles;
        part reqHost : RequirementsHost {
            doc /* Host side (src/requirements/editor.ts, controller.ts, intent-guard.ts): opens the panel, builds the document and matrix, checks each intent and hands it to the controller. */
            perform action stepOpen : SysMLEditorVsCode::'sysml.openRequirementsEditor';
            perform action stepDocument : BuildRequirementsDocument;
            perform action stepRebuild : BuildRequirementsDocument;
            perform action stepMatrix : BuildVerificationMatrix;
            perform action stepExportMatrix : BuildVerificationMatrix;
            perform action stepHandle : HostRequirementsEditor;
            perform action stepTraceHandle : HostRequirementsEditor;
        }
        part reqView : RequirementsView {
            doc /* The webview (src/webview/requirements). */
            perform action stepShow : EditRequirements;
            perform action stepPalette : EditRequirements;
            perform action stepTrace : EditRequirements;
            perform action stepMatrixTab : EditRequirements;
            perform action stepExportClick : EditRequirements;
        }
        part host : ExtensionHost {
            doc /* The controller hands each model change to ModelService, which forwards the intent as a model/plan request (ServerPlanner, src/client/plan-requests.ts). */
            perform action stepForward : RouteIntentToServer;
            perform action stepTraceForward : RouteIntentToServer;
        }
        part router : LspRouter {
            perform action stepRoute : RouteLspRequest;
            perform action stepTraceRoute : RouteLspRequest;
        }
        part planner : EditPlanner {
            perform action stepPlan : PlanMemberChange;
            perform action stepTracePlan : PlanConnection;
        }
        part modelHost : ModelHost {
            perform action stepApply : ApplyEdit;
            perform action stepTraceApply : ApplyEdit;
        }


        interface lspLink : LspLink connect host.lsp to router.lsp;
        interface apiLink : VsCodeApiLink connect modelHost.vscodeApi to vscode.api;
        interface modelerUi : UiLink connect person.ui to vscode.ui;
        interface requirementsLink : PostMessageLink connect reqHost.panel to reqView.host;

        first reqHost.stepOpen then reqHost.stepDocument;
        first reqHost.stepDocument then reqView.stepShow;
        first reqView.stepShow then reqView.stepPalette;
        first reqView.stepPalette then reqHost.stepHandle;
        first reqHost.stepHandle then host.stepForward;
        first host.stepForward then router.stepRoute;
        first router.stepRoute then planner.stepPlan;
        first planner.stepPlan then modelHost.stepApply;
        first modelHost.stepApply then reqHost.stepRebuild;
        first reqHost.stepRebuild then reqView.stepTrace;
        first reqView.stepTrace then reqHost.stepTraceHandle;
        first reqHost.stepTraceHandle then host.stepTraceForward;
        first host.stepTraceForward then router.stepTraceRoute;
        first router.stepTraceRoute then planner.stepTracePlan;
        first planner.stepTracePlan then modelHost.stepTraceApply;
        first modelHost.stepTraceApply then reqView.stepMatrixTab;
        first reqView.stepMatrixTab then reqHost.stepMatrix;
        first reqHost.stepMatrix then reqView.stepExportClick;
        first reqView.stepExportClick then reqHost.stepExportMatrix;

        /* Wire names: postMessage ready, render, intent (addRequirement, addSatisfy, addVerify, exportMatrix), viewChanged; request model/plan; workspace.applyEdit. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgOpenEditor of UserGesture from person to reqHost.stepOpen;
        message msgBuildDocument of ModelSnapshot from reqHost.stepOpen to reqHost.stepDocument;
        message msgRender of SysMLEditorWebview::RequirementsRender from reqHost.stepDocument to reqView.stepShow;
        message msgPaletteGesture of UserGesture from person to reqView.stepPalette;
        message msgAddRequirement of SysMLEditorWebview::RequirementsIntentAddRequirement from reqView.stepPalette to reqHost.stepHandle;
        message msgAddRequirementIntent of EditIntent from reqHost.stepHandle to host.stepForward;
        message msgModelPlan of SysMLEditorLsp::'model/plan' from host.stepForward to router.stepRoute;
        message msgPlanIntent of EditIntent from router.stepRoute to planner.stepPlan;
        message msgEditPlan of EditPlan from planner.stepPlan to modelHost.stepApply;
        message msgSavedText of SysMLEditorFormats::SysmlSourceFile from modelHost.stepApply to files;
        message msgRebuild of ModelSnapshot from modelHost.stepApply to reqHost.stepRebuild;
        message msgRenderAgain of SysMLEditorWebview::RequirementsRender from reqHost.stepRebuild to reqView.stepTrace;
        message msgTraceGesture of UserGesture from person to reqView.stepTrace;
        message msgAddSatisfy of SysMLEditorWebview::RequirementsIntentAddSatisfy from reqView.stepTrace to reqHost.stepTraceHandle;
        message msgAddSatisfyIntent of EditIntent from reqHost.stepTraceHandle to host.stepTraceForward;
        message msgModelPlanTrace of SysMLEditorLsp::'model/plan' from host.stepTraceForward to router.stepTraceRoute;
        message msgPlanTraceIntent of EditIntent from router.stepTraceRoute to planner.stepTracePlan;
        message msgEditPlanTrace of EditPlan from planner.stepTracePlan to modelHost.stepTraceApply;
        message msgSavedTextTrace of SysMLEditorFormats::SysmlSourceFile from modelHost.stepTraceApply to files;
        message msgMatrixTabGesture of UserGesture from person to reqView.stepMatrixTab;
        message msgViewChanged of SysMLEditorWebview::RequirementsViewChanged from reqView.stepMatrixTab to reqHost.stepMatrix;
        message msgRenderMatrix of SysMLEditorWebview::RequirementsRender from reqHost.stepMatrix to reqView.stepExportClick;
        message msgExportMatrix of SysMLEditorWebview::RequirementsIntentExportMatrix from reqView.stepExportClick to reqHost.stepExportMatrix;
        message msgMatrixFile of MarkdownDocument from reqHost.stepExportMatrix to files;

        first msgOpenEditor then msgBuildDocument;
        first msgBuildDocument then msgRender;
        first msgRender then msgPaletteGesture;
        first msgPaletteGesture then msgAddRequirement;
        first msgAddRequirement then msgAddRequirementIntent;
        first msgAddRequirementIntent then msgModelPlan;
        first msgModelPlan then msgPlanIntent;
        first msgPlanIntent then msgEditPlan;
        first msgEditPlan then msgSavedText;
        first msgSavedText then msgRebuild;
        first msgRebuild then msgRenderAgain;
        first msgRenderAgain then msgTraceGesture;
        first msgTraceGesture then msgAddSatisfy;
        first msgAddSatisfy then msgAddSatisfyIntent;
        first msgAddSatisfyIntent then msgModelPlanTrace;
        first msgModelPlanTrace then msgPlanTraceIntent;
        first msgPlanTraceIntent then msgEditPlanTrace;
        first msgEditPlanTrace then msgSavedTextTrace;
        first msgSavedTextTrace then msgMatrixTabGesture;
        first msgMatrixTabGesture then msgViewChanged;
        first msgViewChanged then msgRenderMatrix;
        first msgRenderMatrix then msgExportMatrix;
        first msgExportMatrix then msgMatrixFile;
    }
}

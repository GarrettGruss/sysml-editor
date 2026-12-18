/* User flow: requirements (create, Document view palette, satisfy and verify trace, verification matrix, Markdown export). Owner: B5. */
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
        Markdown export: the Export Markdown button of the matrix writes the matrix as Markdown (editor.ts exportMatrix; CSV is the other format). The requirements document itself as Markdown (document-markdown.ts) is served only by the agent tool sysml_read_requirements_document; no editor button writes it. The step stepExportMatrix names ExportRequirementsMarkdown as the nearest function. */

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
            doc /* Host side: opens the panel, builds the document and matrix, guards intents. */
            perform action stepOpen : SysMLEditorVsCode::'sysml.openRequirementsEditor';
            perform action stepDocument : BuildRequirementsDocument;
            perform action stepRebuild : BuildRequirementsDocument;
            perform action stepMatrix : BuildVerificationMatrix;
            perform action stepExportMatrix : ExportRequirementsMarkdown;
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
            doc /* The controller hands each model change to ModelService, which forwards the intent as a model/plan request; RouteIntentToServer is the nearest function. */
            perform action stepForward : RouteIntentToServer;
            perform action stepTraceForward : RouteIntentToServer;
        }
        part router : LspRouter {
            perform action stepRoute : RouteLspRequest;
            perform action stepTraceRoute : RouteLspRequest;
        }
        part planner : EditPlanner {
            perform action stepPlan : PlanEdit;
            perform action stepTracePlan : PlanEdit;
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
        first reqView.stepPalette then host.stepForward;
        first host.stepForward then router.stepRoute;
        first router.stepRoute then planner.stepPlan;
        first planner.stepPlan then modelHost.stepApply;
        first modelHost.stepApply then reqHost.stepRebuild;
        first reqHost.stepRebuild then reqView.stepTrace;
        first reqView.stepTrace then host.stepTraceForward;
        first host.stepTraceForward then router.stepTraceRoute;
        first router.stepTraceRoute then planner.stepTracePlan;
        first planner.stepTracePlan then modelHost.stepTraceApply;
        first modelHost.stepTraceApply then reqView.stepMatrixTab;
        first reqView.stepMatrixTab then reqHost.stepMatrix;
        first reqHost.stepMatrix then reqView.stepExportClick;
        first reqView.stepExportClick then reqHost.stepExportMatrix;

        /* Wire names: postMessage ready, render, intent (addRequirement, addSatisfy, addVerify, exportMatrix), viewChanged; request model/plan; workspace.applyEdit. */
        message msgOpenEditor of UserGesture from person to reqHost.stepOpen;
        message msgRender of SysMLEditorWebview::RequirementsRender from reqHost.stepDocument to reqView.stepShow;
        message msgAddRequirement of SysMLEditorWebview::RequirementsIntentAddRequirement from reqView.stepPalette to host.stepForward;
        message msgModelPlan of SysMLEditorLsp::'model/plan' from host.stepForward to router.stepRoute;
        message msgEditPlan of EditPlan from planner.stepPlan to modelHost.stepApply;
        message msgSavedText of SysmlText from modelHost.stepApply to files;
        message msgRenderAgain of SysMLEditorWebview::RequirementsRender from reqHost.stepRebuild to reqView.stepTrace;
        message msgAddSatisfy of SysMLEditorWebview::RequirementsIntentAddSatisfy from reqView.stepTrace to host.stepTraceForward;
        message msgModelPlanTrace of SysMLEditorLsp::'model/plan' from host.stepTraceForward to router.stepTraceRoute;
        message msgEditPlanTrace of EditPlan from planner.stepTracePlan to modelHost.stepTraceApply;
        message msgViewChanged of SysMLEditorWebview::RequirementsViewChanged from reqView.stepMatrixTab to reqHost.stepMatrix;
        message msgExportMatrix of SysMLEditorWebview::RequirementsIntentExportMatrix from reqView.stepExportClick to reqHost.stepExportMatrix;
        message msgMatrixFile of MarkdownDocument from reqHost.stepExportMatrix to files;
    }
}

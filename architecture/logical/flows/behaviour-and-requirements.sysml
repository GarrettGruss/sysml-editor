package FlowRequirementsAndBehaviour {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* The flows of the requirements editor (create, trace, matrix, Markdown export) and of the behaviour diagrams (state machine, action flow, sequence). */
    #OperationalActivity use case def CreateRequirementInDocument {
        doc /* The modeler drags a new requirement from the Document view palette to a place between sections, and the requirement is written to the model text and saved. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : CreateRequirementInDocumentFlow;
    }
    #UserFlow action def CreateRequirementInDocumentFlow {
        doc /* The page sends the drop, the extension checks it and has the model service add the requirement; the server and the core plan the text, which is saved at once, and the page draws the document again. */
        part page : RequirementsWebviewStructure::RequirementsWebview {
            perform action dropGhost : FnRequirementsWebview::Page::PlaceRequirementAtDropPlace {
                doc /* The modeler drags a ghost to a drop place, or places it by keys; the page knows the places a new or moved requirement can land. */
            }
            perform action sendIntent : FnRequirementsWebview::Page::SendRequirementIntent {
                doc /* The page posts the request to add the requirement to the host. */
            }
            perform action drawDocument : FnRequirementsWebview::Page::DrawRequirementsDocument {
                doc /* The page draws the numbered document with the new requirement selected. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action guardMessage : FnExtensionHost::Editor::GuardRequirementsMessage {
                doc /* The extension checks the shape and size of the message, which is untrusted input. */
            }
            perform action runIntent : FnExtensionHost::Editor::ApplyRequirementIntent {
                doc /* The extension runs the request through the model service. */
            }
            perform action makeRequirement : FnExtensionHost::Editing::EditRequirementContent {
                doc /* The model service creates the requirement with its ID as short name, a name and documentation, before the requirement it was dropped on. */
            }
            perform action askPlan : FnExtensionHost::Editing::ApplyModelEdit {
                doc /* The extension asks the server for the plan and checks it against the current text. */
            }
            perform action saveText : FnExtensionHost::Applying::ApplyPlanToWorkspace {
                doc /* The extension applies the edits as one workspace edit and saves the file. */
            }
            perform action publishState : FnExtensionHost::Editor::PublishRequirementsState {
                doc /* The extension sends the new view models of the Table, Document and Matrix to the page. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeIntent : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server takes the edit intent with the versions of the text. */
            }
            perform action sendPlan : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server answers with the plan. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action planAddMember : FnRustCoreEdit::Planning::PlanAddMember {
                doc /* The core writes the new requirement into its owner in the style of the file, with the import it needs. */
            }
        }
        attribute shapeIsValid : Boolean;
        first start then page.dropGhost;
        first page.dropGhost then page.sendIntent;
        flow addIntent of InterfacesL1::RequirementsIntent from page.sendIntent to host.guardMessage {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        first host.guardMessage then messageIsValid;
        decide messageIsValid;
        if shapeIsValid then host.runIntent;
        else done;
        first host.runIntent then host.makeRequirement;
        first host.makeRequirement then host.askPlan;
        flow editIntent of InterfacesL1::LspMessage from host.askPlan to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planAddMember {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow plan of InterfacesL1::CoreResult from core.planAddMember to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then host.publishState;
        flow viewModels of InterfacesL1::RequirementsViewModel from host.publishState to page.drawDocument {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        first page.drawDocument then done;
    }
    part def CreateRequirementInDocumentSequence {
        doc /* The messages of creating a requirement in the Document view, in order: the intent, the plan request, the plan and the new view model. */
        part page : RequirementsWebviewStructure::RequirementsWebview;
        part host : ExtensionHostStructure::ExtensionHost;
        part server : LanguageServerStructure::LanguageServer;
        part core : RustCoreStructure::RustCore;
        message addIntent of InterfacesL1::RequirementsIntent from page to host {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        message editIntent of InterfacesL1::LspMessage from host to server {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message operation of InterfacesL1::CoreRequest from server to core {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message plan of InterfacesL1::CoreResult from core to server {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message planAnswer of InterfacesL1::LspReply from server to host {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message viewModels of InterfacesL1::RequirementsViewModel from host to page {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
    }
    #OperationalActivity use case def TraceRequirement {
        doc /* The modeler links a requirement to the part that satisfies it, or to the case that verifies it, from the action menu of the Document view; the link is written as text and its trace status shows at once. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : TraceRequirementFlow;
    }
    #UserFlow action def TraceRequirementFlow {
        doc /* The page sends the link, the extension has the model service connect the two elements, the server and the core write a satisfy statement or a verify link, and the document is built again with its trace status. */
        part page : RequirementsWebviewStructure::RequirementsWebview {
            perform action openMenu : FnRequirementsWebview::Page::ShowRequirementActionMenu {
                doc /* The page shows what can be done with the requirement, with the trace actions among them. */
            }
            perform action sendLink : FnRequirementsWebview::Page::SendRequirementIntent {
                doc /* The page posts the link request, with the requirement and the other end. */
            }
            perform action drawDocument : FnRequirementsWebview::Page::DrawRequirementsDocument {
                doc /* The page draws each requirement coloured by its trace status. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action makeLink : FnExtensionHost::Editing::ConnectModelElements {
                doc /* The model service adds a satisfy, verify or derivation link between the two elements. */
            }
            perform action askPlan : FnExtensionHost::Editing::ApplyModelEdit {
                doc /* The extension asks the server for the plan. */
            }
            perform action saveText : FnExtensionHost::Applying::ApplyPlanToWorkspace {
                doc /* The extension applies the plan and saves the file. */
            }
            perform action readRelations : FnExtensionHost::Derivation::ReadRequirementLinks {
                doc /* The extension reads the satisfy, verify and derivation relations from the model again. */
            }
            perform action publishState : FnExtensionHost::Editor::PublishRequirementsState {
                doc /* The extension sends the view models, with the trace status of each requirement. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeIntent : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server takes the edit intent. */
            }
            perform action sendPlan : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server answers with the plan. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action planSatisfy : FnRustCoreEdit::Relationships::PlanRelationship {
                doc /* The core writes a satisfy statement. */
            }
            perform action planVerify : FnRustCoreEdit::Requirements::PlanRequirementLink {
                doc /* The core writes a verify or derivation link, or removes a satisfy statement. */
            }
        }
        attribute linkIsSatisfy : Boolean;
        first start then page.openMenu;
        first page.openMenu then page.sendLink;
        flow linkIntent of InterfacesL1::RequirementsIntent from page.sendLink to host.makeLink {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        first host.makeLink then host.askPlan;
        flow editIntent of InterfacesL1::LspMessage from host.askPlan to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first server.takeIntent then linkKind;
        decide linkKind;
        if linkIsSatisfy then core.planSatisfy;
        else core.planVerify;
        flow satisfyOperation of InterfacesL1::CoreRequest from server.takeIntent to core.planSatisfy {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow verifyOperation of InterfacesL1::CoreRequest from server.takeIntent to core.planVerify {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow satisfyPlan of InterfacesL1::CoreResult from core.planSatisfy to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow verifyPlan of InterfacesL1::CoreResult from core.planVerify to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then host.readRelations;
        first host.readRelations then host.publishState;
        flow viewModels of InterfacesL1::RequirementsViewModel from host.publishState to page.drawDocument {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        first page.drawDocument then done;
    }
    #OperationalActivity use case def ReadVerificationMatrix {
        doc /* The modeler opens the verification matrix of a package, sees which requirements are satisfied and verified, filters to the gaps and exports the table. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : ReadVerificationMatrixFlow;
    }
    #UserFlow action def ReadVerificationMatrixFlow {
        doc /* The extension derives one row for each requirement from the trace relations and sends it to the page, which draws it and filters it; the export is written by the extension. */
        part page : RequirementsWebviewStructure::RequirementsWebview {
            perform action drawMatrix : FnRequirementsWebview::Tables::DrawVerificationMatrix {
                doc /* The page draws a row for each requirement, with cells that link to the declarations that satisfy and verify it. */
            }
            perform action filterGaps : FnRequirementsWebview::Tables::FilterVerificationMatrix {
                doc /* The modeler shows only the gaps or one trace status; the page says how many requirements are left. */
            }
            perform action sendExport : FnRequirementsWebview::Page::SendRequirementIntent {
                doc /* The modeler asks for CSV or Markdown with the chosen attribute columns. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action openEditor : FnExtensionHost::Editor::OpenRequirementsEditor {
                doc /* The extension opens the requirements editor on the package, with the Matrix view. */
            }
            perform action readRelations : FnExtensionHost::Derivation::ReadRequirementLinks {
                doc /* The extension reads which requirements are satisfied, verified or derived, by what and with which method. */
            }
            perform action buildMatrix : FnExtensionHost::Derivation::BuildVerificationMatrix {
                doc /* The extension computes a row for each requirement: satisfied by, method, verified by, status and the attribute columns. */
            }
            perform action publishState : FnExtensionHost::Editor::PublishRequirementsState {
                doc /* The extension sends the matrix to the page, and again when the model changes. */
            }
            perform action exportMatrix : FnExtensionHost::Editor::ExportVerificationMatrix {
                doc /* The extension saves the matrix as a file. */
            }
        }
        first start then host.openEditor;
        first host.openEditor then host.readRelations;
        first host.readRelations then host.buildMatrix;
        first host.buildMatrix then host.publishState;
        flow matrix of InterfacesL1::RequirementsViewModel from host.publishState to page.drawMatrix {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        first page.drawMatrix then page.filterGaps;
        first page.filterGaps then page.sendExport;
        flow exportRequest of InterfacesL1::RequirementsIntent from page.sendExport to host.exportMatrix {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        first host.exportMatrix then done;
    }
    #OperationalActivity use case def ExportRequirementsMarkdown {
        doc /* The modeler exports the requirements of a package as one Markdown document with numbers and a table of contents, for people who do not use the editor. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : ExportRequirementsMarkdownFlow;
    }
    #UserFlow action def ExportRequirementsMarkdownFlow {
        doc /* The extension asks the server for the package as a specification document, the core writes it with numbers and a table of contents, and the extension saves the file. */
        part page : RequirementsWebviewStructure::RequirementsWebview {
            perform action sendExport : FnRequirementsWebview::Page::SendRequirementIntent {
                doc /* The page asks the host to export the Document view. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action guardMessage : FnExtensionHost::Editor::GuardRequirementsMessage {
                doc /* The extension checks the message. */
            }
            perform action askDocument : FnExtensionHost::Editor::ExportRequirementsMarkdown {
                doc /* The extension asks for the requirements document of the package, with the verification matrix when chosen. */
            }
            perform action saveFile : FnExtensionHost::Editor::ExportRequirementsMarkdown {
                doc /* The extension saves the text in the file the user chose. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeTool : FnLanguageServer::Serving::RunToolRequest {
                doc /* The server runs the requirements document tool on the live model. */
            }
            perform action sendDocument : FnLanguageServer::Serving::RunToolRequest {
                doc /* The server answers with the text. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action readDocument : FnRustCoreEdit::RequirementToolCalls::ReadRequirementsDocument {
                doc /* The core writes the package as a Markdown document with numbered sections, requirements and a table of contents. */
            }
        }
        first start then page.sendExport;
        flow exportIntent of InterfacesL1::RequirementsIntent from page.sendExport to host.guardMessage {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        first host.guardMessage then host.askDocument;
        flow toolCall of InterfacesL1::LspMessage from host.askDocument to server.takeTool {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow packageToRead of InterfacesL1::CoreRequest from server.takeTool to core.readDocument {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow documentText of InterfacesL1::CoreResult from core.readDocument to server.sendDocument {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow toolResult of InterfacesL1::LspReply from server.sendDocument to host.saveFile {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveFile then done;
    }
    #OperationalActivity use case def EditStateMachineFromDiagram {
        doc /* The modeler draws a transition between two states in a state diagram, with a trigger, a guard and an effect, and the transition is written into the state machine text. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : EditStateMachineFromDiagramFlow;
    }
    #UserFlow action def EditStateMachineFromDiagramFlow {
        doc /* The page connects the states, the extension turns the gesture into a transition edit, the core writes the transition from its parts, and the page draws it, a transition from a state to itself as a loop outside the node. */
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action connectStates : FnDiagramWebview::PointerGestures::ConnectNodes {
                doc /* The modeler drags a line from one state to another, or a state to itself. */
            }
            perform action sendTransition : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the model intent for a new transition. */
            }
            perform action placeLoops : FnDiagramWebview::LineRouting::PlaceSelfLoops {
                doc /* The page gives each self-transition its own loop outside the node and stacks the labels. */
            }
            perform action drawStates : FnDiagramWebview::Drawing::DrawDiagram {
                doc /* The page draws the states and transitions. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action makeTransition : FnExtensionHost::Editing::EditBehaviour {
                doc /* The extension turns it into the edit of a transition with its trigger, guard and effect. */
            }
            perform action askPlan : FnExtensionHost::Editing::ApplyModelEdit {
                doc /* The extension asks the server for the plan. */
            }
            perform action saveText : FnCompositeDiagramAuthoring::SaveEditAndFollowDetail {
                doc /* The extension saves the text, brings the diagram along and records one undo step. */
            }
            perform action readBehaviour : FnExtensionHost::Reader::AnalyseBehaviour {
                doc /* The extension reads the states, transitions and actions from the text of the machine. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeIntent : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server takes the edit intent. */
            }
            perform action sendPlan : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server answers with the plan. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action planTransition : FnRustCoreEdit::Behaviour::PlanTransition {
                doc /* The core writes the transition again from its parts. */
            }
        }
        first start then page.connectStates;
        first page.connectStates then page.sendTransition;
        flow transitionIntent of InterfacesL1::DiagramIntent from page.sendTransition to host.makeTransition {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.makeTransition then host.askPlan;
        flow editIntent of InterfacesL1::LspMessage from host.askPlan to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planTransition {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow plan of InterfacesL1::CoreResult from core.planTransition to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then host.readBehaviour;
        flow viewModel of InterfacesL1::DiagramToDraw from host.readBehaviour to page.placeLoops {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.placeLoops then page.drawStates;
        first page.drawStates then done;
    }
    #OperationalActivity use case def EditActionFlowWithSwimlanes {
        doc /* The modeler adds actions and successions in an action flow, and each action shows in the lane of the part that performs it. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : EditActionFlowWithSwimlanesFlow;
    }
    #UserFlow action def EditActionFlowWithSwimlanesFlow {
        doc /* The page connects the actions, the core writes the succession, and the extension decides each action's lane from the performers before the page draws one lane for each. */
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action connectActions : FnDiagramWebview::PointerGestures::ConnectNodes {
                doc /* The modeler drags a line from one action to the next. */
            }
            perform action sendSuccession : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the model intent for a new succession. */
            }
            perform action drawLanes : FnDiagramWebview::Drawing::DrawSwimlanes {
                doc /* The page places the actions in one lane for each performer, in flow order, with a dashed frame that lines may cross. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action makeSuccession : FnExtensionHost::Editing::EditBehaviour {
                doc /* The extension turns it into the edit of a succession between the two actions. */
            }
            perform action askPlan : FnExtensionHost::Editing::ApplyModelEdit {
                doc /* The extension asks the server for the plan. */
            }
            perform action saveText : FnCompositeDiagramAuthoring::SaveEditAndFollowDetail {
                doc /* The extension saves the text, brings the diagram along and records one undo step. */
            }
            perform action readBehaviour : FnExtensionHost::Reader::AnalyseBehaviour {
                doc /* The extension reads the successions, flows and control nodes from the text. */
            }
            perform action planLanes : FnExtensionHostDiagram::ViewModel::PlanSwimlanes {
                doc /* The extension decides the lane of each action from the part that performs it, and the order of lanes and nodes. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeIntent : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server takes the edit intent. */
            }
            perform action sendPlan : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server answers with the plan. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action planSuccession : FnRustCoreEdit::Behaviour::PlanSuccession {
                doc /* The core writes the succession, with the start or done node when an end is one. */
            }
        }
        first start then page.connectActions;
        first page.connectActions then page.sendSuccession;
        flow successionIntent of InterfacesL1::DiagramIntent from page.sendSuccession to host.makeSuccession {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.makeSuccession then host.askPlan;
        flow editIntent of InterfacesL1::LspMessage from host.askPlan to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planSuccession {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow plan of InterfacesL1::CoreResult from core.planSuccession to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then host.readBehaviour;
        first host.readBehaviour then host.planLanes;
        flow viewModel of InterfacesL1::DiagramToDraw from host.planLanes to page.drawLanes {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.drawLanes then done;
    }
    #OperationalActivity use case def EditSequenceDiagram {
        doc /* The modeler draws a message between two lifelines in a sequence diagram; the message is written in time order into the interaction and the diagram lays the lifelines in columns and the messages down the page. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : EditSequenceDiagramFlow;
    }
    #UserFlow action def EditSequenceDiagramFlow {
        doc /* The page connects the lifelines, the core writes the message in time order, and the page lays out only the lifeline columns and widths, never the order of the messages. */
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action connectLifelines : FnDiagramWebview::PointerGestures::ConnectNodes {
                doc /* The modeler drags a line from one lifeline to another. */
            }
            perform action sendMessage : FnDiagramWebview::Page::PostIntentToHost {
                doc /* The page sends the model intent for a new message, with an optional item type. */
            }
            perform action layOutSequence : FnDiagramWebview::Placement::LayoutSequenceView {
                doc /* The page places the lifelines in columns and the messages down the page in time order; only column order and widths are stored. */
            }
            perform action drawDiagram : FnDiagramWebview::Drawing::DrawDiagram {
                doc /* The page draws the lifelines and messages. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action makeMessage : FnExtensionHost::Editing::EditBehaviour {
                doc /* The extension turns it into the edit of a message in the interaction. */
            }
            perform action askPlan : FnExtensionHost::Editing::ApplyModelEdit {
                doc /* The extension asks the server for the plan. */
            }
            perform action saveText : FnCompositeDiagramAuthoring::SaveEditAndFollowDetail {
                doc /* The extension saves the text, brings the diagram along and records one undo step. */
            }
            perform action readBehaviour : FnExtensionHost::Reader::AnalyseBehaviour {
                doc /* The extension reads the messages and their time order from the text. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeIntent : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server takes the edit intent. */
            }
            perform action sendPlan : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server answers with the plan. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action planMessage : FnRustCoreEdit::Behaviour::PlanMessage {
                doc /* The core writes the message after the last one, with a new part for the receiver when it has none. */
            }
        }
        first start then page.connectLifelines;
        first page.connectLifelines then page.sendMessage;
        flow messageIntent of InterfacesL1::DiagramIntent from page.sendMessage to host.makeMessage {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first host.makeMessage then host.askPlan;
        flow editIntent of InterfacesL1::LspMessage from host.askPlan to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planMessage {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow plan of InterfacesL1::CoreResult from core.planMessage to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then host.readBehaviour;
        flow viewModel of InterfacesL1::DiagramToDraw from host.readBehaviour to page.layOutSequence {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        first page.layOutSequence then page.drawDiagram;
        first page.drawDiagram then done;
    }
}

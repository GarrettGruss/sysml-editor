package FlowRequirementsAndBehaviour {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* The flows of the requirements editor (create, trace, matrix, Markdown export, opening a linked file) and of the behaviour diagrams (state machine, action flow, sequence). */
    #OperationalActivity use case def CreateRequirementInDocument {
        doc /* The modeler drags a new requirement from the Document view palette to a place between sections, and the requirement is written to the model text and saved. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : CreateRequirementInDocumentFlow;
    }
    #UserFlow action def CreateRequirementInDocumentFlow {
        doc /* The page sends the drop, the extension checks it and has the model service add the requirement; the server and the core plan the text, which is saved at once, and the page draws the document again. */
        part modeler : Context::Modeler {
            perform action dragGhost {
                doc /* The modeler drags a new requirement, or a child requirement or a section, from the palette to a drop place, or places it by keys. */
            }
            perform action seeDocument {
                doc /* The modeler sees the new requirement in the document, ready to type its text. */
            }
        }
        part page : RequirementsWebviewStructure::RequirementsWebview {
            perform action dropGhost : FnRequirementsWebview::Page::PlaceRequirementAtDropPlace {
                doc /* The page knows the places a new or moved requirement can land, puts it there and posts the request to the host. */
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
                doc /* The model service creates the requirement with its ID as short name, a name and documentation, before the requirement it was dropped on, and asks the server for the plan. */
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
        first start then modeler.dragGhost;
        succession flow drop of ContextInterfaces::UserAction from modeler.dragGhost to page.dropGhost {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow addIntent of InterfacesL1::RequirementsIntent from page.dropGhost to host.guardMessage {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        first host.guardMessage then messageIsValid;
        decide messageIsValid;
        if shapeIsValid then host.runIntent;
        else done;
        first host.runIntent then host.makeRequirement;
        succession flow editIntent of InterfacesL1::LspMessage from host.makeRequirement to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planAddMember {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow plan of InterfacesL1::CoreResult from core.planAddMember to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then host.publishState;
        succession flow viewModels of InterfacesL1::RequirementsViewModel from host.publishState to page.drawDocument {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        succession flow newRequirement of ContextInterfaces::ScreenUpdate from page.drawDocument to modeler.seeDocument {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeDocument then done;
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
        doc /* The modeler chooses Satisfy by, Verify in or Derived from in the action menu of a requirement, picks the other end in a list, and the link is written as text; its trace status shows at once. Cancel changes nothing. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : TraceRequirementFlow;
    }
    #UserFlow action def TraceRequirementFlow {
        doc /* The page sends only the requirement; the extension asks the user for the other end, the server and the core write a satisfy statement or a verify or derivation link, and the document is built again with its trace status. */
        part modeler : Context::Modeler {
            perform action chooseTrace {
                doc /* The modeler opens the action menu of a requirement and chooses a trace action, for example Satisfy by. */
            }
            perform action pickTarget {
                doc /* The modeler picks the other end in the list, names a new verification case, or cancels. */
            }
            perform action seeStatus {
                doc /* The modeler sees the requirement with its new trace status; after Cancel nothing changed. */
            }
        }
        part page : RequirementsWebviewStructure::RequirementsWebview {
            perform action sendLink : FnRequirementsWebview::Page::SendRequirementIntent {
                doc /* The page posts the request with the requirement only; the other end is not known yet. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askTarget : FnExtensionHost::Editor::AskForTraceTarget {
                doc /* The extension checks the message, then asks for the element that satisfies, the verification case (or the name of a new one) or the original it derives from. */
            }
            perform action makeLink : FnExtensionHost::Editing::ConnectModelElements {
                doc /* The model service turns the choice into the edit of a satisfy, verify or derivation link between the two elements and asks the server for the plan. */
            }
            perform action saveText : FnExtensionHost::Applying::ApplyPlanToWorkspace {
                doc /* The extension applies the plan and saves the file. */
            }
            perform action publishState : FnExtensionHost::Editor::PublishRequirementsState {
                doc /* The extension reads the trace relations again and sends the view models with the trace status of each requirement; the page draws each requirement coloured by it, and an open requirement with a calm mark instead of a gap. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeIntent : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server takes the edit intent with the two ends. */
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
                doc /* The core writes a verify or derivation link. */
            }
        }
        attribute targetChosen : Boolean;
        attribute linkIsSatisfy : Boolean;
        first start then modeler.chooseTrace;
        succession flow traceAction of ContextInterfaces::UserAction from modeler.chooseTrace to page.sendLink {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow linkIntent of InterfacesL1::RequirementsIntent from page.sendLink to host.askTarget {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        succession flow targetList of ContextInterfaces::ScreenUpdate from host.askTarget to modeler.pickTarget {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.pickTarget then targetPicked;
        decide targetPicked;
        if targetChosen then host.makeLink;
        else done;
        flow target of ContextInterfaces::UserAction from modeler.pickTarget to host.makeLink {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow editIntent of InterfacesL1::LspMessage from host.makeLink to server.takeIntent {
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
        succession flow satisfyPlan of InterfacesL1::CoreResult from core.planSatisfy to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow verifyPlan of InterfacesL1::CoreResult from core.planVerify to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then host.publishState;
        succession flow traceStatus of ContextInterfaces::ScreenUpdate from host.publishState to modeler.seeStatus {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeStatus then done;
    }
    #OperationalActivity use case def ReadVerificationMatrix {
        doc /* The modeler opens the verification matrix of a package, sees which requirements are satisfied and verified, filters to the gaps and exports the table as CSV or Markdown. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : ReadVerificationMatrixFlow;
    }
    #UserFlow action def ReadVerificationMatrixFlow {
        doc /* The extension derives one row for each requirement from the trace relations and sends it to the page, which draws it and filters it; the extension writes the export to the file the modeler chose. */
        part modeler : Context::Modeler {
            perform action openMatrix {
                doc /* The modeler runs Open Requirements Editor on a package and chooses the Matrix view. */
            }
            perform action chooseFilter {
                doc /* The modeler shows only the gaps or one status, for example no method or open. */
            }
            perform action chooseExport {
                doc /* The modeler asks for CSV or Markdown with the chosen attribute columns and picks the file. */
            }
            perform action seeMatrix {
                doc /* The modeler sees the matrix with its summary line, and the exported file. */
            }
        }
        part page : RequirementsWebviewStructure::RequirementsWebview {
            perform action drawMatrix : FnRequirementsWebview::Tables::DrawVerificationMatrix {
                doc /* The page draws a row for each requirement, with cells that link to the declarations that satisfy and verify it. */
            }
            perform action filterGaps : FnRequirementsWebview::Tables::FilterVerificationMatrix {
                doc /* The page keeps the matching rows and says how many requirements are left, with the count of each status in the summary line. */
            }
            perform action sendExport : FnRequirementsWebview::Page::SendRequirementIntent {
                doc /* The page posts the export request. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action openEditor : FnExtensionHost::Editor::OpenRequirementsEditor {
                doc /* The extension opens the requirements editor on the package, with the Matrix view. */
            }
            perform action readLinks : FnExtensionHost::Derivation::ReadRequirementLinks {
                doc /* The extension reads which requirements are satisfied, verified or derived, by what and with which method. */
            }
            perform action buildMatrix : FnExtensionHost::Derivation::BuildVerificationMatrix {
                doc /* The extension computes a row for each requirement: satisfied by, method, verified by, status and the attribute columns. The status is open (not counted as a gap), not satisfied, partly satisfied, no verification, no method (a case names no method) or covered; a usage counts the verification of its definition unless it claims something of its own. */
            }
            perform action publishState : FnExtensionHost::Editor::PublishRequirementsState {
                doc /* The extension sends the matrix to the page, and again when the model changes. */
            }
            perform action exportMatrix : FnExtensionHost::Editor::ExportVerificationMatrix {
                doc /* The extension asks for the file when it was not picked and writes the matrix to it; the page does not wait for the write. */
            }
        }
        first start then modeler.openMatrix;
        succession flow matrixCommand of ContextInterfaces::UserAction from modeler.openMatrix to host.openEditor {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first host.openEditor then host.readLinks;
        first host.readLinks then host.buildMatrix;
        first host.buildMatrix then host.publishState;
        succession flow matrix of InterfacesL1::RequirementsViewModel from host.publishState to page.drawMatrix {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        succession flow matrixView of ContextInterfaces::ScreenUpdate from page.drawMatrix to modeler.chooseFilter {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow filterChoice of ContextInterfaces::UserAction from modeler.chooseFilter to page.filterGaps {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow filteredRows of ContextInterfaces::ScreenUpdate from page.filterGaps to modeler.chooseExport {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow exportChoice of ContextInterfaces::UserAction from modeler.chooseExport to page.sendExport {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow exportRequest of InterfacesL1::RequirementsIntent from page.sendExport to host.exportMatrix {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        succession flow exportedFile of ContextInterfaces::ScreenUpdate from host.exportMatrix to modeler.seeMatrix {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeMatrix then done;
    }
    #OperationalActivity use case def ExportRequirementsMarkdown {
        doc /* The modeler exports the requirements of a package as one Markdown document with numbers and a table of contents, for people who do not use the editor, and picks the file. Cancelling the file dialog asks for nothing and writes nothing. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : ExportRequirementsMarkdownFlow;
    }
    #UserFlow action def ExportRequirementsMarkdownFlow {
        doc /* The extension first asks where to save the file; only when one is picked does it ask the server for the package as a specification document, which the core writes with numbers and a table of contents, and the extension saves it. It shows no message of its own when the file is written. */
        part modeler : Context::Modeler {
            perform action pressExport {
                doc /* The modeler chooses Export Markdown in the Document view. */
            }
            perform action pickFile {
                doc /* The modeler picks the file, or cancels the dialog. */
            }
            perform action seeFile {
                doc /* The modeler finds the Markdown file at the place he picked; the editor shows no message. */
            }
        }
        part page : RequirementsWebviewStructure::RequirementsWebview {
            perform action sendExport : FnRequirementsWebview::Page::SendRequirementIntent {
                doc /* The page asks the host to export the Document view. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action guardMessage : FnExtensionHost::Editor::GuardRequirementsMessage {
                doc /* The extension checks the message. */
            }
            perform action askFile : FnExtensionHost::Editor::ExportRequirementsMarkdown {
                doc /* The extension asks where to save the Markdown file. */
            }
            perform action askDocument : FnExtensionHost::Editor::ExportRequirementsMarkdown {
                doc /* With a file picked, the extension asks for the requirements document of the package; this export never includes the verification matrix. */
            }
            perform action saveFile : FnExtensionHost::Editor::ExportRequirementsMarkdown {
                doc /* The extension writes the text to the file. */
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
                doc /* The core writes the package as a Markdown document with numbered sections, requirements and a table of contents; each requirement has its status, rationale, issue and attribute lines, its linked files (artifacts) and its scenarios with method and test. */
            }
        }
        attribute filePicked : Boolean;
        first start then modeler.pressExport;
        succession flow export of ContextInterfaces::UserAction from modeler.pressExport to page.sendExport {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow exportIntent of InterfacesL1::RequirementsIntent from page.sendExport to host.guardMessage {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        first host.guardMessage then host.askFile;
        succession flow saveDialog of ContextInterfaces::ScreenUpdate from host.askFile to modeler.pickFile {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.pickFile then fileChosen;
        decide fileChosen;
        if filePicked then host.askDocument;
        else done;
        flow file of ContextInterfaces::UserAction from modeler.pickFile to host.askDocument {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow toolCall of InterfacesL1::LspMessage from host.askDocument to server.takeTool {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow packageToRead of InterfacesL1::CoreRequest from server.takeTool to core.readDocument {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow documentText of InterfacesL1::CoreResult from core.readDocument to server.sendDocument {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow toolResult of InterfacesL1::LspReply from server.sendDocument to host.saveFile {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow savedFile of ContextInterfaces::ScreenUpdate from host.saveFile to modeler.seeFile {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeFile then done;
    }
    #OperationalActivity use case def OpenFileOfRequirement {
        doc /* The modeler opens a file that is linked to a requirement, such as a JSON schema or an HTML mockup, from the requirements document: a page in the browser, also from a remote window, any other file in VS Code. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : OpenFileOfRequirementFlow;
    }
    #UserFlow action def OpenFileOfRequirementFlow {
        doc /* The page names the requirement and the artifact, never a path; the extension reads the path from the model, checks it and opens the file: an HTML page in the browser of the user's computer, any other file beside the document. In a remote window the page is first served on the loopback address, because the browser cannot read a file of the remote machine. */
        part modeler : Context::Modeler {
            perform action clickFile {
                doc /* The modeler clicks the path of a file under a requirement in the Document view. */
            }
            perform action seeFile {
                doc /* The modeler sees the file in the editor or the page in the browser, or reads in the document why it was not opened. */
            }
        }
        part page : RequirementsWebviewStructure::RequirementsWebview {
            perform action sendRequest : FnRequirementsWebview::Page::SendRequirementIntent {
                doc /* The page posts the request with the names of the requirement and of the artifact. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action checkFile : FnExtensionHost::Editor::OpenRequirementArtifact {
                doc /* The extension reads the path of the artifact from the model and checks that the workspace is trusted, that the file exists and that it lies inside the workspace, links followed. */
            }
            perform action openInEditor : FnExtensionHost::Editor::OpenRequirementArtifact {
                doc /* Any file that is not an HTML page opens in VS Code beside the document. */
            }
            perform action servePage : FnExtensionHost::Editor::ServeArtifactPage {
                doc /* In a remote window (WSL, SSH, container, Codespaces) the extension serves the bytes it read at the click on the loopback address, under a random address that ends after 5 minutes; VS Code forwards the port. */
            }
            perform action openInBrowser : FnExtensionHost::Editor::OpenRequirementArtifact {
                doc /* The extension has VS Code open the page in the browser; when the browser cannot be opened, the text of the page opens in the editor with a message. */
            }
            perform action sayWhyNot : FnExtensionHost::Editor::OpenRequirementArtifact {
                doc /* The extension answers why the file was not opened, and the page shows the reason. */
            }
        }
        attribute isOtherFile : Boolean;
        attribute isPageInLocalWindow : Boolean;
        attribute isPageInRemoteWindow : Boolean;
        first start then modeler.clickFile;
        succession flow fileClick of ContextInterfaces::UserAction from modeler.clickFile to page.sendRequest {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow openRequest of InterfacesL1::RequirementsIntent from page.sendRequest to host.checkFile {
            @Via { interfaceName = "requirementsPageMessages"; }
        }
        first host.checkFile then whatToOpen;
        decide whatToOpen;
        if isOtherFile then host.openInEditor;
        if isPageInLocalWindow then host.openInBrowser;
        if isPageInRemoteWindow then host.servePage;
        else host.sayWhyNot;
        first host.servePage then host.openInBrowser;
        succession flow openedFile of ContextInterfaces::ScreenUpdate from host.openInEditor to modeler.seeFile {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow openedPage of ContextInterfaces::ScreenUpdate from host.openInBrowser to modeler.seeFile {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow reason of ContextInterfaces::ScreenUpdate from host.sayWhyNot to modeler.seeFile {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeFile then done;
    }
    #OperationalActivity use case def EditStateMachineFromDiagram {
        doc /* The modeler draws a transition between two states in a state diagram; a bare transition is written into the state machine text. Trigger, guard and effect are set afterwards by changing the transition. What differs from any model edit is the transition itself and the loops. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : EditStateMachineFromDiagramFlow;
    }
    #UserFlow action def EditStateMachineFromDiagramFlow {
        doc /* The page connects the states, the core writes the bare transition, the extension saves it as for any model edit (see Edit Model From Diagram), and the page draws it, a transition from a state to itself as a loop outside the node. */
        part modeler : Context::Modeler {
            perform action dragTransition {
                doc /* The modeler drags a line from one state to another, or from a state to itself. */
            }
            perform action seeStates {
                doc /* The modeler sees the transition between the states, or a loop on one state. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action connectStates : FnDiagramWebview::PointerGestures::ConnectNodes {
                doc /* The page draws the ghost line and says which states the tool may connect. */
            }
            perform action placeLoops : FnDiagramWebview::LineRouting::PlaceSelfLoops {
                doc /* The page gives each self-transition its own loop outside the node and stacks the labels. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action makeTransition : FnExtensionHost::Editing::EditBehaviour {
                doc /* The extension turns the gesture into the edit of a transition without trigger, guard or effect, and asks the server for the plan. */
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
                doc /* The core writes the transition with its parts, so that trigger, guard and effect can be added later. */
            }
        }
        first start then modeler.dragTransition;
        succession flow drag of ContextInterfaces::UserAction from modeler.dragTransition to page.connectStates {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow transitionIntent of InterfacesL1::DiagramIntent from page.connectStates to host.makeTransition {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow editIntent of InterfacesL1::LspMessage from host.makeTransition to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planTransition {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow plan of InterfacesL1::CoreResult from core.planTransition to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then host.readBehaviour;
        succession flow viewModel of InterfacesL1::DiagramToDraw from host.readBehaviour to page.placeLoops {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow newTransition of ContextInterfaces::ScreenUpdate from page.placeLoops to modeler.seeStates {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeStates then done;
    }
    #OperationalActivity use case def EditActionFlowWithSwimlanes {
        doc /* The modeler adds actions and successions in an action flow, and each action shows in the lane of the part that performs it. What differs from any model edit is the succession and the lanes. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : EditActionFlowWithSwimlanesFlow;
    }
    #UserFlow action def EditActionFlowWithSwimlanesFlow {
        doc /* The page connects the actions, the core writes the succession, the extension saves it as for any model edit, and decides each action's lane from the performers before the page draws one lane for each. */
        part modeler : Context::Modeler {
            perform action dragSuccession {
                doc /* The modeler drags a line from one action to the next. */
            }
            perform action seeLanes {
                doc /* The modeler sees the actions in the lane of their performer, in flow order. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action connectActions : FnDiagramWebview::PointerGestures::ConnectNodes {
                doc /* The page draws the ghost line and says which nodes the tool may connect. */
            }
            perform action drawLanes : FnDiagramWebview::Drawing::DrawSwimlanes {
                doc /* The page places the actions in one lane for each performer, in flow order, with a dashed frame that lines may cross. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action makeSuccession : FnExtensionHost::Editing::EditBehaviour {
                doc /* The extension turns the gesture into the edit of a succession between the two actions, and asks the server for the plan. */
            }
            perform action saveText : FnCompositeDiagramAuthoring::SaveEditAndFollowDetail {
                doc /* The extension saves the text, brings the diagram along and records one undo step. */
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
        first start then modeler.dragSuccession;
        succession flow drag of ContextInterfaces::UserAction from modeler.dragSuccession to page.connectActions {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow successionIntent of InterfacesL1::DiagramIntent from page.connectActions to host.makeSuccession {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow editIntent of InterfacesL1::LspMessage from host.makeSuccession to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planSuccession {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow plan of InterfacesL1::CoreResult from core.planSuccession to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then host.planLanes;
        succession flow viewModel of InterfacesL1::DiagramToDraw from host.planLanes to page.drawLanes {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow lanes of ContextInterfaces::ScreenUpdate from page.drawLanes to modeler.seeLanes {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeLanes then done;
    }
    #OperationalActivity use case def EditSequenceDiagram {
        doc /* The modeler draws a message between two lifelines in a sequence diagram and names it; the message is written in time order into the interaction. What differs from any model edit is the name prompt (an empty name is allowed) and the layout in time order: the message goes in at the height where its line was started, which is not always last. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : EditSequenceDiagramFlow;
    }
    #UserFlow action def EditSequenceDiagramFlow {
        doc /* The page connects the lifelines, the extension asks for the name of the message, the core writes the message in time order, and the page lays out only the lifeline columns and widths, never the order of the messages. */
        part modeler : Context::Modeler {
            perform action dragMessage {
                doc /* The modeler drags a line from one lifeline to another; the height at which the line starts decides the place of the message in time order. */
            }
            perform action typeName {
                doc /* The modeler types the name, or cancels; an empty name is allowed and gives an unnamed message. */
            }
            perform action seeMessage {
                doc /* The modeler sees the message as an arrow between the two lifelines, at that place in time order. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action connectLifelines : FnDiagramWebview::PointerGestures::ConnectNodes {
                doc /* The page draws the ghost line between the lifelines and posts the intent. */
            }
            perform action layOutSequence : FnDiagramWebview::Placement::LayoutSequenceView {
                doc /* The page places the lifelines in columns and the messages down the page in time order; only column order and widths are stored. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askName : FnExtensionHost::Applying::AskEditQuestion {
                doc /* The extension asks for the name of the message. */
            }
            perform action makeMessage : FnExtensionHost::Editing::EditBehaviour {
                doc /* The extension turns it into the edit of a message in the interaction, and asks the server for the plan. */
            }
            perform action saveText : FnCompositeDiagramAuthoring::SaveEditAndFollowDetail {
                doc /* The extension saves the text, brings the diagram along and records one undo step. */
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
                doc /* The core writes the message at the place in time order that matches the height where its line was started, with a new part for the receiver when it has none. */
            }
        }
        attribute nameTyped : Boolean;
        first start then modeler.dragMessage;
        succession flow drag of ContextInterfaces::UserAction from modeler.dragMessage to page.connectLifelines {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow messageIntent of InterfacesL1::DiagramIntent from page.connectLifelines to host.askName {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow nameQuestion of ContextInterfaces::ScreenUpdate from host.askName to modeler.typeName {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.typeName then nameGiven;
        decide nameGiven;
        if nameTyped then host.makeMessage;
        else done;
        flow name of ContextInterfaces::UserAction from modeler.typeName to host.makeMessage {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow editIntent of InterfacesL1::LspMessage from host.makeMessage to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planMessage {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow plan of InterfacesL1::CoreResult from core.planMessage to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow viewModel of InterfacesL1::DiagramToDraw from host.saveText to page.layOutSequence {
            @Via { interfaceName = "diagramPageMessages"; }
        }
        succession flow newMessage of ContextInterfaces::ScreenUpdate from page.layOutSequence to modeler.seeMessage {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeMessage then done;
    }
}

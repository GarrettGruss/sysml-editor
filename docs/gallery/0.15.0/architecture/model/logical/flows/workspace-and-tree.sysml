package FlowWorkspaceAndTree {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* How a modeler opens a folder and gets the Model tree, and how the model is changed from the tree and the Properties panel: delete with impact, change a property, find and replace. */
    #OperationalActivity use case def BrowseModelTree {
        doc /* The modeler opens a folder with SysML files and sees its model as a tree in the Model view, ready to open, search and edit. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : BrowseModelTreeFlow;
    }
    #UserFlow action def BrowseModelTreeFlow {
        doc /* The extension starts the server and, without waiting for it, asks for the documents until the server answers; the server answers when the core has indexed the files, and the extension builds the tree from its copy. */
        part modeler : Context::Modeler {
            perform action openFolder {
                doc /* The modeler opens a folder in VS Code. */
            }
            perform action seeTree {
                doc /* The modeler sees the Model view with the root packages of the project and can expand, search and open elements. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action startServer : FnExtensionHost::Server::StartLanguageClient {
                doc /* The extension starts the language server for the folder and opens the language client on it. */
            }
            perform action copyModel : FnExtensionHost::Mirror::MirrorServerModel {
                doc /* The extension keeps its own copy of the model, one index for each project, and asks for the documents again until the server answers. */
            }
            perform action drawTree : FnExtensionHost::Tree::BuildModelTree {
                doc /* The extension computes the tree nodes from its copy of the model and the tree settings, and VS Code draws the Model view. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action indexFolders : FnLanguageServer::Serving::RunLanguageServer {
                doc /* The server answers initialize and indexes the workspace folders; it publishes the first problems and does not announce the model. */
            }
            perform action takeDocumentsRequest : FnLanguageServer::Serving::AnswerDocumentsRequest {
                doc /* The server takes the request for the elements of the documents; it answers when the index is ready. */
            }
            perform action sendDocuments : FnLanguageServer::Serving::AnswerDocumentsRequest {
                doc /* The server answers with the element model of the documents. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action readFiles : FnRustCore::Indexing::IndexWorkspace {
                doc /* The core reads and parses the project files on all cores and indexes their elements by name. */
            }
            perform action describeElements : FnRustCoreEdit::ModelRequests::AnswerModelDocuments {
                doc /* The core describes every element of the documents with its kind, names, owner and members. */
            }
        }
        first start then modeler.openFolder;
        succession flow workspaceFolder of ContextInterfaces::UserAction from modeler.openFolder to host.startServer {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow initialize of InterfacesL1::LspMessage from host.startServer to server.indexFolders {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow filesToRead of InterfacesL1::CoreRequest from server.indexFolders to core.readFiles {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first host.startServer then host.copyModel;
        succession flow documentsRequest of InterfacesL1::LspMessage from host.copyModel to server.takeDocumentsRequest {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow indexedFiles of InterfacesL1::CoreResult from core.readFiles to server.takeDocumentsRequest {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow elementsRequest of InterfacesL1::CoreRequest from server.takeDocumentsRequest to core.describeElements {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow elements of InterfacesL1::CoreResult from core.describeElements to server.sendDocuments {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow documents of InterfacesL1::LspReply from server.sendDocuments to host.drawTree {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow modelView of ContextInterfaces::ScreenUpdate from host.drawTree to modeler.seeTree {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeTree then done;
    }
    part def BrowseModelTreeSequence {
        doc /* The messages of opening a workspace, in order: the extension starts the server and asks for the documents; the server indexes the files through the core and answers when it has them. */
        part host : ExtensionHostStructure::ExtensionHost;
        part server : LanguageServerStructure::LanguageServer;
        part core : RustCoreStructure::RustCore;
        message initialize of InterfacesL1::LspMessage from host to server {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message filesToRead of InterfacesL1::CoreRequest from server to core {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message documentsRequest of InterfacesL1::LspMessage from host to server {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message indexedFiles of InterfacesL1::CoreResult from core to server {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message elementsRequest of InterfacesL1::CoreRequest from server to core {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message elements of InterfacesL1::CoreResult from core to server {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message documents of InterfacesL1::LspReply from server to host {
            @Via { interfaceName = "languageServerProtocol"; }
        }
    }
    #OperationalActivity use case def DeleteElementWithImpact {
        doc /* The modeler deletes an element in the Model view. Before anything changes, the editor shows what depends on it and asks for confirmation; Cancel changes nothing. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : DeleteElementWithImpactFlow;
    }
    #UserFlow action def DeleteElementWithImpactFlow {
        doc /* The extension asks the server what a delete would remove or break, shows it and asks; only after the modeler agrees it asks for the plan, and the text is saved at once and the diagrams that show the element follow. */
        part modeler : Context::Modeler {
            perform action pressDelete {
                doc /* The modeler chooses Delete on an element in the Model view. */
            }
            perform action answerConfirm {
                doc /* The modeler confirms the delete, or cancels. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askImpact : FnExtensionHost::Applying::DeleteElementCommand {
                doc /* The extension asks the server for the impact of deleting the element: what goes with it, which references break, which diagrams show it. */
            }
            perform action askConfirm : FnExtensionHost::Applying::AskEditQuestion {
                doc /* The extension shows the impact and asks the modeler to confirm. */
            }
            perform action deleteElement : FnExtensionHost::Editing::DeleteModelElement {
                doc /* The model service asks the server for the plan of the delete. */
            }
            perform action saveText : FnCompositeDiagramAuthoring::SaveEditAndFollowDetail {
                doc /* The extension saves the text and drops the entries of open diagrams that showed the element, as one undo step; the Model view then no longer lists the element and the modeler sees the result there, with no message of its own. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takePreview : FnLanguageServer::Planning::PreviewEditIntent {
                doc /* The server takes the preview request; it plans nothing that the client applies. */
            }
            perform action sendPreview : FnLanguageServer::Planning::PreviewEditIntent {
                doc /* The server answers with the report. */
            }
            perform action takePlan : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server takes the edit intent. */
            }
            perform action sendPlan : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server answers with the plan. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action listImpact : FnRustCoreEdit::Refactoring::ListDeleteImpact {
                doc /* The core lists the elements that go with the element, the references that would break and the diagram nodes that would lose their element. */
            }
            perform action planDelete : FnRustCoreEdit::Refactoring::PlanDelete {
                doc /* The core removes the declaration with its attached comments and the imports and statements that point at it. */
            }
        }
        attribute deleteConfirmed : Boolean;
        first start then modeler.pressDelete;
        succession flow deleteCommand of ContextInterfaces::UserAction from modeler.pressDelete to host.askImpact {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow previewRequest of InterfacesL1::LspMessage from host.askImpact to server.takePreview {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow impactRequest of InterfacesL1::CoreRequest from server.takePreview to core.listImpact {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow impact of InterfacesL1::CoreResult from core.listImpact to server.sendPreview {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow impactReport of InterfacesL1::LspReply from server.sendPreview to host.askConfirm {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow impactQuestion of ContextInterfaces::ScreenUpdate from host.askConfirm to modeler.answerConfirm {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.answerConfirm then confirmed;
        decide confirmed;
        if deleteConfirmed then host.deleteElement;
        else done;
        flow confirm of ContextInterfaces::UserAction from modeler.answerConfirm to host.deleteElement {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow editIntent of InterfacesL1::LspMessage from host.deleteElement to server.takePlan {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow operation of InterfacesL1::CoreRequest from server.takePlan to core.planDelete {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow plan of InterfacesL1::CoreResult from core.planDelete to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then done;
    }
    #OperationalActivity use case def ChangeElementInPropertiesPanel {
        doc /* The modeler selects an element and changes its name, type, multiplicity, direction, visibility or documentation in the Properties panel; the change is written to the model text and saved at once. A feature that a usage only inherits is read-only and offers Redefine instead. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : ChangeElementInPropertiesPanelFlow;
    }
    #UserFlow action def ChangeElementInPropertiesPanelFlow {
        doc /* The panel posts the edit, the extension checks it is for the element still shown and lets the model service change it; a refusal is told, otherwise the server and the core plan the text edit, which is saved at once with the diagrams that show the element. */
        part modeler : Context::Modeler {
            perform action selectElement {
                doc /* The modeler selects an element in the Model view or in a diagram. */
            }
            perform action editField {
                doc /* The modeler changes a field, for example the name or the multiplicity, and leaves it. */
            }
            perform action seeResult {
                doc /* The modeler sees the new value in the panel, in the tree and in the diagrams, or the reason why nothing changed. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action showProperties : FnExtensionHost::Sidebar::ShowPropertiesPanel {
                doc /* The extension draws the fields of the selected element, its relationships and its inherited features, which are read-only. */
            }
            perform action applyEdit : FnExtensionHost::Properties::ApplyPropertiesEdit {
                doc /* The extension checks that the edit is for the element still shown and hands it to the model service. */
            }
            perform action changeProperties : FnExtensionHost::Editing::ChangeElementProperties {
                doc /* The model service turns the edit into a change of the element, or applies a shorthand label. */
            }
            perform action checkAllowed : FnExtensionHost::Editing::CheckEditAllowed {
                doc /* The extension refuses library content, a file that is not on disk, an untrusted workspace and a feature a usage only inherits. */
            }
            perform action tellRefusal : FnExtensionHost::Applying::ReportEditOutcome {
                doc /* The extension shows why nothing was changed, with the action it offers. */
            }
            perform action saveText : FnCompositeDiagramAuthoring::SaveEditAndFollowDetail {
                doc /* The extension saves the text, brings the open diagrams along and records one undo step. */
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
            perform action planProperties : FnRustCoreEdit::PropertyEditing::PlanSetProperties {
                doc /* The core writes the new short name, multiplicity, visibility, type or direction into the declaration; a documentation text is written as a doc comment that stands in front of a prefix keyword (then, return, entry) which starts the first member. */
            }
        }
        attribute editIsAllowed : Boolean;
        first start then modeler.selectElement;
        succession flow selection of ContextInterfaces::UserAction from modeler.selectElement to host.showProperties {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow fields of ContextInterfaces::ScreenUpdate from host.showProperties to modeler.editField {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow fieldEdit of ContextInterfaces::UserAction from modeler.editField to host.applyEdit {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first host.applyEdit then host.changeProperties;
        first host.changeProperties then host.checkAllowed;
        first host.checkAllowed then editAllowed;
        decide editAllowed;
        if editIsAllowed then server.takeIntent;
        else host.tellRefusal;
        succession flow refusal of ContextInterfaces::ScreenUpdate from host.tellRefusal to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        flow editIntent of InterfacesL1::LspMessage from host.checkAllowed to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planProperties {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow plan of InterfacesL1::CoreResult from core.planProperties to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow newValue of ContextInterfaces::ScreenUpdate from host.saveText to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
    }
    #OperationalActivity use case def FindAndReplaceInModel {
        doc /* The modeler replaces a name or a text of documentation in the whole model (SysML: Find and Replace in Model): every match is listed first, and nothing changes until the modeler agrees. A rename is carried into the open projects that depend on this one. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : FindAndReplaceInModelFlow;
    }
    #UserFlow action def FindAndReplaceInModelFlow {
        doc /* The extension asks the server what would change, shows the list and asks; after the answer the server plans the change through the rename planner of the core, follows it into the dependent projects, and the extension saves all files at once; a name clash refuses the whole replace. */
        part modeler : Context::Modeler {
            perform action typeFindReplace {
                doc /* The modeler runs Find and Replace in Model and types the text to find, the replacement and the scope (names, documentation or both). */
            }
            perform action answerConfirm {
                doc /* The modeler agrees, or cancels. */
            }
            perform action seeResult {
                doc /* The modeler sees the new text in the files, and the list of files and projects changed, or the reason why the whole replace was refused (the project that blocks it is named). One undo restores every project. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askTexts : FnExtensionHost::Applying::FindReplaceCommand {
                doc /* The extension takes the two texts and asks the server for a preview of every match; the core lists the matches, and the modeler can untick single ones, which asks for the preview again before anything changes. */
            }
            perform action askConfirm : FnExtensionHost::Applying::AskEditQuestion {
                doc /* The extension shows what would change, with the references of the other projects, and asks the modeler to apply it. */
            }
            perform action applyReplace : FnExtensionHost::Editing::FindAndReplaceInModel {
                doc /* The model service asks the server for the plan of the replace. */
            }
            perform action saveText : FnExtensionHost::Applying::ApplyPlanToWorkspace {
                doc /* The extension applies all edits as one workspace edit and saves the files. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takePreview : FnLanguageServer::Planning::PreviewEditIntent {
                doc /* The server asks the core for the matches and, for a replace of names, says for each open dependent project how many references would follow or why it cannot; nothing is planned that the client applies. */
            }
            perform action takePlan : FnLanguageServer::Planning::PlanEditIntent {
                doc /* The server takes the edit intent. */
            }
            perform action followDependents : FnLanguageServer::Following::FollowIntoDependents {
                doc /* The server finds the open projects that depend on this one and has the replace planned in each, all its names in one step; a project it only finds on disk is named in the answer. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action planReplace : FnRustCoreEdit::Refactoring::PlanFindReplace {
                doc /* The core changes names through the rename planner and documentation as text, and refuses a name clash for the whole replace. */
            }
        }
        attribute replaceConfirmed : Boolean;
        first start then modeler.typeFindReplace;
        succession flow findReplace of ContextInterfaces::UserAction from modeler.typeFindReplace to host.askTexts {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow previewRequest of InterfacesL1::LspMessage from host.askTexts to server.takePreview {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow matches of InterfacesL1::LspReply from server.takePreview to host.askConfirm {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow matchList of ContextInterfaces::ScreenUpdate from host.askConfirm to modeler.answerConfirm {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.answerConfirm then confirmed;
        decide confirmed;
        if replaceConfirmed then host.applyReplace;
        else done;
        flow confirm of ContextInterfaces::UserAction from modeler.answerConfirm to host.applyReplace {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow editIntent of InterfacesL1::LspMessage from host.applyReplace to server.takePlan {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow operation of InterfacesL1::CoreRequest from server.takePlan to core.planReplace {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow plan of InterfacesL1::CoreResult from core.planReplace to server.followDependents {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow planAnswer of InterfacesL1::LspReply from server.followDependents to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow replaced of ContextInterfaces::ScreenUpdate from host.saveText to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
    }
}

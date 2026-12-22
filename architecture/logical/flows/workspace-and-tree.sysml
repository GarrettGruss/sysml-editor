package FlowWorkspaceAndTree {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* How a modeler opens a folder and gets the Model tree, and how an element is deleted with its impact shown. */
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
        flow workspaceFolder of ContextInterfaces::UserAction from modeler.openFolder to host.startServer {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        flow initialize of InterfacesL1::LspMessage from host.startServer to server.indexFolders {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow filesToRead of InterfacesL1::CoreRequest from server.indexFolders to core.readFiles {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first host.startServer then host.copyModel;
        flow documentsRequest of InterfacesL1::LspMessage from host.copyModel to server.takeDocumentsRequest {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow indexedFiles of InterfacesL1::CoreResult from core.readFiles to server.takeDocumentsRequest {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow elementsRequest of InterfacesL1::CoreRequest from server.takeDocumentsRequest to core.describeElements {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow elements of InterfacesL1::CoreResult from core.describeElements to server.sendDocuments {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow documents of InterfacesL1::LspReply from server.sendDocuments to host.drawTree {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow modelView of ContextInterfaces::ScreenUpdate from host.drawTree to modeler.seeTree {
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
                doc /* The extension saves the text and drops the entries of open diagrams that showed the element, as one undo step. */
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
        flow deleteCommand of ContextInterfaces::UserAction from modeler.pressDelete to host.askImpact {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        flow previewRequest of InterfacesL1::LspMessage from host.askImpact to server.takePreview {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow impactRequest of InterfacesL1::CoreRequest from server.takePreview to core.listImpact {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow impact of InterfacesL1::CoreResult from core.listImpact to server.sendPreview {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow impactReport of InterfacesL1::LspReply from server.sendPreview to host.askConfirm {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow impactQuestion of ContextInterfaces::ScreenUpdate from host.askConfirm to modeler.answerConfirm {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.answerConfirm then confirmed;
        decide confirmed;
        if deleteConfirmed then host.deleteElement;
        else done;
        flow confirm of ContextInterfaces::UserAction from modeler.answerConfirm to host.deleteElement {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        flow editIntent of InterfacesL1::LspMessage from host.deleteElement to server.takePlan {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow operation of InterfacesL1::CoreRequest from server.takePlan to core.planDelete {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow plan of InterfacesL1::CoreResult from core.planDelete to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then done;
    }
}

package FlowWorkspaceAndTree {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* How a modeler opens a folder and gets the Model tree. */
    #OperationalActivity use case def BrowseModelTree {
        doc /* The modeler opens a folder with SysML files and sees its model as a tree in the Model view, ready to open, search and edit. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : BrowseModelTreeFlow;
    }
    #UserFlow action def BrowseModelTreeFlow {
        doc /* The extension starts the server, the server reads every file into the core, and the extension copies the resulting model to build the tree. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action startServer : FnExtensionHost::Server::StartLanguageClient {
                doc /* The extension starts the language server for the folder and opens the language client on it. */
            }
            perform action copyModel : FnExtensionHost::Mirror::MirrorServerModel {
                doc /* The extension keeps its own copy of the model, one index for each project, and asks for the documents it does not have. */
            }
            perform action drawTree : FnExtensionHost::Tree::BuildModelTree {
                doc /* The extension computes the tree nodes from its copy of the model and the tree settings, and VS Code draws the Model view. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action indexFolders : FnLanguageServer::Serving::RunLanguageServer {
                doc /* The server answers initialize and indexes the workspace folders. */
            }
            perform action announceModel : FnLanguageServer::Serving::AnnounceModelChange {
                doc /* The server tells the client that the model has a new revision and which documents it holds. */
            }
            perform action takeDocumentsRequest : FnLanguageServer::Serving::AnswerDocumentsRequest {
                doc /* The server takes the request for the elements of the documents. */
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
        first start then host.startServer;
        flow initialize of InterfacesL1::LspMessage from host.startServer to server.indexFolders {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow filesToRead of InterfacesL1::CoreRequest from server.indexFolders to core.readFiles {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow indexedFiles of InterfacesL1::CoreResult from core.readFiles to server.announceModel {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow modelChanged of InterfacesL1::LspReply from server.announceModel to host.copyModel {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow documentsRequest of InterfacesL1::LspMessage from host.copyModel to server.takeDocumentsRequest {
            @Via { interfaceName = "languageServerProtocol"; }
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
        first host.drawTree then done;
    }
    part def BrowseModelTreeSequence {
        doc /* The messages of opening a workspace, in order: the extension starts the server, the server reads the files through the core and announces the model, and the extension asks for the documents to build the tree. */
        part host : ExtensionHostStructure::ExtensionHost;
        part server : LanguageServerStructure::LanguageServer;
        part core : RustCoreStructure::RustCore;
        message initialize of InterfacesL1::LspMessage from host to server {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message filesToRead of InterfacesL1::CoreRequest from server to core {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message indexedFiles of InterfacesL1::CoreResult from core to server {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message modelChanged of InterfacesL1::LspReply from server to host {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message documentsRequest of InterfacesL1::LspMessage from host to server {
            @Via { interfaceName = "languageServerProtocol"; }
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
}

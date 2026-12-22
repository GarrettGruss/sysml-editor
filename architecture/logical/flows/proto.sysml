package FlowProto {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import Context::*;
    private import ExtensionHostStructure::*;
    private import LanguageServerStructure::*;
    private import RustCoreStructure::*;
    private import SystemStructure::*;
    private import FnExtensionHost::*;
    private import FnLanguageServer::*;
    private import FnRustCore::*;
    doc /* proto */
    #OperationalActivity use case def DiagnoseWhileTyping {
        doc /* The modeler types SysML text and sees problems at once. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : DiagnoseWhileTypingFlow;
    }
    #UserFlow action def DiagnoseWhileTypingFlow {
        doc /* The server takes the new text, asks the core for the problems and publishes them. */
        part host : ExtensionHost { perform action relay : Server::StartLanguageClient; }
        part server : LanguageServer { perform action take : Serving::ApplyEditorTextChanges; perform action publish : Serving::PublishDiagnostics; }
        part core : RustCore { perform action validate : Problems::ValidateDocument; }
        first start then host.relay;
        flow sendText of LspMessage from host.relay to server.take { @Via { interfaceName = "languageServerProtocol"; } }
        first server.take then core.validate;
    }
}

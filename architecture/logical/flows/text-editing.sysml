package FlowTextEditing {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* The flows of editing SysML text: problems while typing, hover and completion, rename, formatting a file and a project, and a file that changes on disk. */
    #OperationalActivity use case def DiagnoseWhileTyping {
        doc /* The modeler types SysML text and sees problems in the editor and the Problems view at once, without saving. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : DiagnoseWhileTypingFlow;
    }
    #UserFlow action def DiagnoseWhileTypingFlow {
        doc /* VS Code sends each change to the server, the core parses the new text and checks the files it can affect, and the server publishes the problems only when they differ from the last ones. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action sendText : FnExtensionHost::Server::StartLanguageClient {
                doc /* The language client sends the opened, changed and closed text to the server. */
            }
            perform action copyModel : FnExtensionHost::Mirror::MirrorServerModel {
                doc /* The extension takes the changed documents into its copy of the model, so that the tree and open diagrams follow the text. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeEdit : FnLanguageServer::Serving::ApplyEditorTextChanges {
                doc /* The server takes the new text as the newest version of the file and marks the file unsaved. */
            }
            perform action publishProblems : FnLanguageServer::Serving::PublishDiagnostics {
                doc /* The server sends the problems of each changed file to the editor. */
            }
            perform action announceModel : FnLanguageServer::Serving::AnnounceModelChange {
                doc /* The server tells the client which documents changed, with the new revision. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action updateText : FnRustCore::Indexing::UpdateDocument {
                doc /* The core replaces the text of that one file, parses only it and refreshes the name indexes it touches. */
            }
            perform action findProblems : FnRustCore::Indexing::DiagnoseChangedDocuments {
                doc /* The core checks the changed file and every file whose names can change with it. */
            }
        }
        attribute problemsDiffer : Boolean;
        first start then host.sendText;
        flow typedText of InterfacesL1::LspMessage from host.sendText to server.takeEdit {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow newText of InterfacesL1::CoreRequest from server.takeEdit to core.updateText {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first core.updateText then core.findProblems;
        first core.findProblems then problemsChanged;
        decide problemsChanged;
        if problemsDiffer then server.publishProblems;
        else server.announceModel;
        flow problems of InterfacesL1::CoreResult from core.findProblems to server.publishProblems {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow noNewProblems of InterfacesL1::CoreResult from core.findProblems to server.announceModel {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first server.publishProblems then server.announceModel;
        flow modelChanged of InterfacesL1::LspReply from server.announceModel to host.copyModel {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.copyModel then done;
    }
    part def DiagnoseWhileTypingSequence {
        doc /* The messages of one keystroke, in order: the text goes to the server and the core, the problems come back, and the model change reaches the extension. */
        part host : ExtensionHostStructure::ExtensionHost;
        part server : LanguageServerStructure::LanguageServer;
        part core : RustCoreStructure::RustCore;
        message typedText of InterfacesL1::LspMessage from host to server {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message newText of InterfacesL1::CoreRequest from server to core {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message problems of InterfacesL1::CoreResult from core to server {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message publishedProblems of InterfacesL1::LspReply from server to host {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message modelChanged of InterfacesL1::LspReply from server to host {
            @Via { interfaceName = "languageServerProtocol"; }
        }
    }
    #OperationalActivity use case def HoverAndComplete {
        doc /* The modeler rests the pointer on a name to see what it is, or types in a place where a name or keyword is expected and picks from a list. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : HoverAndCompleteFlow;
    }
    #UserFlow action def HoverAndCompleteFlow {
        doc /* The server turns the editor position into a text position and asks the core, which looks the element up or lists what fits; the editor shows the answer. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askServer : FnExtensionHost::Server::StartLanguageClient {
                doc /* The language client sends the hover or completion request with the position. */
            }
            perform action showAnswer : FnExtensionHost::Server::StartLanguageClient {
                doc /* VS Code shows the hover text or the completion list. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action routeQuery : FnLanguageServer::Serving::AnswerLanguageQuery {
                doc /* The server finds the project of the file and turns the editor position into a position in the text (Go to Definition and Find References take the same route). */
            }
            perform action answerHover : FnLanguageServer::Serving::AnswerHover {
                doc /* The server adds the relations and multiplicity and answers the hover. */
            }
            perform action answerCompletion : FnLanguageServer::Serving::AnswerCompletion {
                doc /* The server turns the offered names into completion items and answers. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action readElement : FnRustCore::Assistance::ProvideHover {
                doc /* The core says what the element under the cursor is: kind, qualified name, type and documentation. */
            }
            perform action listNames : FnRustCore::Assistance::ProvideCompletion {
                doc /* The core offers the names, keywords and members that fit at the cursor, at most 200. */
            }
        }
        attribute isHover : Boolean;
        first start then host.askServer;
        flow position of InterfacesL1::LspMessage from host.askServer to server.routeQuery {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first server.routeQuery then requestKind;
        decide requestKind;
        if isHover then core.readElement;
        else core.listNames;
        flow hoverRequest of InterfacesL1::CoreRequest from server.routeQuery to core.readElement {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow completionRequest of InterfacesL1::CoreRequest from server.routeQuery to core.listNames {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow elementFacts of InterfacesL1::CoreResult from core.readElement to server.answerHover {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow candidates of InterfacesL1::CoreResult from core.listNames to server.answerCompletion {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow hoverAnswer of InterfacesL1::LspReply from server.answerHover to host.showAnswer {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow completionAnswer of InterfacesL1::LspReply from server.answerCompletion to host.showAnswer {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.showAnswer then done;
    }
    #OperationalActivity use case def RenameInTextEditor {
        doc /* The modeler presses F2 on a name in the text and renames the element and every reference to it, in all files, and the files are saved. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : RenameInTextEditorFlow;
    }
    #UserFlow action def RenameInTextEditorFlow {
        doc /* The core checks the name can be renamed and computes the edits, refusing when a reference would then mean something else; the extension saves the files the rename changed. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askRename : FnExtensionHost::Server::StartLanguageClient {
                doc /* The language client sends prepareRename and then rename with the new name. */
            }
            perform action saveFiles : FnExtensionHost::Requests::SaveRenamedFiles {
                doc /* VS Code applies the edits; the extension saves the files the rename changed and leaves those that already had unsaved edits. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeRename : FnLanguageServer::Serving::RenameSymbol {
                doc /* The server refuses library elements and takes the position and the new name. */
            }
            perform action sendEdits : FnLanguageServer::Serving::RenameSymbol {
                doc /* The server answers with the edits of all files. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action checkName : FnRustCore::Navigating::PrepareRename {
                doc /* The core says whether the name under the cursor can be renamed and which range the new name replaces. */
            }
            perform action planEdits : FnRustCore::Navigating::ComputeRenameEdits {
                doc /* The core computes the text edits of every reference and refuses when one would resolve to something else afterwards. */
            }
        }
        attribute referencesStayTheSame : Boolean;
        first start then host.askRename;
        flow renameRequest of InterfacesL1::LspMessage from host.askRename to server.takeRename {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow namePosition of InterfacesL1::CoreRequest from server.takeRename to core.checkName {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first core.checkName then core.planEdits;
        first core.planEdits then renameAllowed;
        decide renameAllowed;
        if referencesStayTheSame then server.sendEdits;
        else done;
        flow renameEdits of InterfacesL1::CoreResult from core.planEdits to server.sendEdits {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow workspaceEdit of InterfacesL1::LspReply from server.sendEdits to host.saveFiles {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveFiles then done;
    }
    part def RenameInTextEditorSequence {
        doc /* The messages of a text rename, in order: request, check, edits and the saving of the files. */
        part host : ExtensionHostStructure::ExtensionHost;
        part server : LanguageServerStructure::LanguageServer;
        part core : RustCoreStructure::RustCore;
        message renameRequest of InterfacesL1::LspMessage from host to server {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        message namePosition of InterfacesL1::CoreRequest from server to core {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message renameEdits of InterfacesL1::CoreResult from core to server {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message workspaceEdit of InterfacesL1::LspReply from server to host {
            @Via { interfaceName = "languageServerProtocol"; }
        }
    }
    #OperationalActivity use case def FormatFile {
        doc /* The modeler formats the open file (Format Document, or format on save) and the text is laid out in the one style of the editor. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : FormatFileFlow;
    }
    #UserFlow action def FormatFileFlow {
        doc /* The core rewrites the whole file and proves it kept every token before the server hands the line edits to the editor; a file with syntax errors is left as it is. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askFormat : FnExtensionHost::Server::StartLanguageClient {
                doc /* The language client sends the formatting request for the file. */
            }
            perform action showFormatted : FnExtensionHost::Server::StartLanguageClient {
                doc /* VS Code applies the edits as one undo step. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeFormat : FnLanguageServer::Formatting::AnswerFormatRequest {
                doc /* The server takes the text of the open buffer, which may be unsaved. */
            }
            perform action sendLineEdits : FnLanguageServer::Formatting::AnswerFormatRequest {
                doc /* The server turns the new text into line edits and answers. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action layOutText : FnRustCore::Formatting::FormatDocument {
                doc /* The core rewrites the whole file in the standard layout and refuses a file that has syntax errors. */
            }
            perform action proveSameTokens : FnRustCore::Formatting::VerifyFormatResult {
                doc /* The core parses the result again and compares tokens and tree with the original, so formatting never changes meaning. */
            }
        }
        attribute fileHasNoSyntaxErrors : Boolean;
        first start then host.askFormat;
        flow formatRequest of InterfacesL1::LspMessage from host.askFormat to server.takeFormat {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow bufferText of InterfacesL1::CoreRequest from server.takeFormat to core.layOutText {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first core.layOutText then textParses;
        decide textParses;
        if fileHasNoSyntaxErrors then core.proveSameTokens;
        else done;
        flow formattedText of InterfacesL1::CoreResult from core.proveSameTokens to server.sendLineEdits {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow lineEdits of InterfacesL1::LspReply from server.sendLineEdits to host.showFormatted {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.showFormatted then done;
    }
    #OperationalActivity use case def FormatProject {
        doc /* The modeler formats every own file of the project with one command (SysML: Format Project) and is told how many files changed, were already formatted or were skipped. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : FormatProjectFlow;
    }
    #UserFlow action def FormatProjectFlow {
        doc /* The server computes the edits of all files from the open text, the extension applies them as one undo step and saves the files that were clean before. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action runCommand : FnExtensionHost::Requests::FormatProjectCommand {
                doc /* The extension picks the project of the active file and asks the server for the format edits. */
            }
            perform action applyAndSave : FnExtensionHost::Requests::FormatProjectCommand {
                doc /* The extension applies all edits as one undo step, saves the files that had no unsaved edits before and leaves the others unsaved. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeProjectRequest : FnLanguageServer::Formatting::AnswerProjectFormat {
                doc /* The server lists the own files of the project, honouring its format settings. */
            }
            perform action sendProjectEdits : FnLanguageServer::Formatting::AnswerProjectFormat {
                doc /* The server answers with the edits of each file, the hash of the text they belong to and the files it skipped. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action layOutFiles : FnRustCore::Formatting::FormatDocument {
                doc /* The core rewrites each file in the standard layout. */
            }
            perform action proveSameTokens : FnRustCore::Formatting::VerifyFormatResult {
                doc /* The core compares the tokens of each result with the original. */
            }
        }
        attribute fileHasNoSyntaxErrors : Boolean;
        first start then host.runCommand;
        flow formatProjectRequest of InterfacesL1::LspMessage from host.runCommand to server.takeProjectRequest {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow projectFiles of InterfacesL1::CoreRequest from server.takeProjectRequest to core.layOutFiles {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first core.layOutFiles then fileParses;
        decide fileParses;
        if fileHasNoSyntaxErrors then core.proveSameTokens;
        else server.sendProjectEdits;
        flow skippedFile of InterfacesL1::CoreResult from core.layOutFiles to server.sendProjectEdits {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow formattedFiles of InterfacesL1::CoreResult from core.proveSameTokens to server.sendProjectEdits {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow projectEdits of InterfacesL1::LspReply from server.sendProjectEdits to host.applyAndSave {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.applyAndSave then done;
    }
    #OperationalActivity use case def KeepEditsWhenFileChangesOnDisk {
        doc /* Another program (git, an agent, a script) changes a model file on disk. The modeler keeps unsaved edits of that file and is asked what to do; a file without unsaved edits is simply read again. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : KeepEditsWhenFileChangesOnDiskFlow;
    }
    #UserFlow action def KeepEditsWhenFileChangesOnDiskFlow {
        doc /* The extension compares the file on disk with the open text; with unsaved edits it tells the user and never overwrites them, otherwise the server reads the new file and the model follows. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action checkConflict : FnExtensionHost::Requests::SyncOpenDocuments {
                doc /* The extension compares the file on disk with the open document by content, not by time. */
            }
            perform action tellUser : FnExtensionHost::Requests::NotifyDiskChange {
                doc /* The extension tells the user once, without a dialog that blocks, and offers Compare, Keep Mine and Use the File on Disk. */
            }
            perform action copyModel : FnExtensionHost::Mirror::MirrorServerModel {
                doc /* The extension takes the changed documents into its copy of the model. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeFileEvent : FnLanguageServer::Serving::WatchWorkspaceFiles {
                doc /* The server takes the watched-file event and reloads the file; an open file with unsaved edits keeps the editor text. */
            }
            perform action announceModel : FnLanguageServer::Serving::AnnounceModelChange {
                doc /* The server tells the client which documents changed. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action readFileAgain : FnRustCore::Indexing::UpdateDocument {
                doc /* The core replaces the text of that file and refreshes the indexes it touches. */
            }
        }
        attribute editsAreUnsaved : Boolean;
        first start then host.checkConflict;
        first host.checkConflict then unsavedEditsAndNewFile;
        decide unsavedEditsAndNewFile;
        if editsAreUnsaved then host.tellUser;
        else server.takeFileEvent;
        first host.tellUser then done;
        flow fileEvent of InterfacesL1::LspMessage from host.checkConflict to server.takeFileEvent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow fileToRead of InterfacesL1::CoreRequest from server.takeFileEvent to core.readFileAgain {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow newFileText of InterfacesL1::CoreResult from core.readFileAgain to server.announceModel {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow modelChanged of InterfacesL1::LspReply from server.announceModel to host.copyModel {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.copyModel then done;
    }
}

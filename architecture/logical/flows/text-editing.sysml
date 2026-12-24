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
        doc /* VS Code sends each change to the server; the core parses the changed file and checks it at once, and the server publishes the problems only when they differ; the files that depend on it are checked later, when the server is idle, which keeps typing fast. */
        part modeler : Context::Modeler {
            perform action typeText {
                doc /* The modeler types or deletes text in a .sysml or .kerml file. */
            }
            perform action seeProblems {
                doc /* The modeler sees the problems as squiggles in the text and in the Problems view, first of the file he is typing in, a moment later of the files that depend on it. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action relayText : FnExtensionHost::Server::RelayEditorText {
                doc /* The language client sends the changed text to the server as it happens, saved or not. */
            }
            perform action copyModel : FnExtensionHost::Mirror::MirrorServerModel {
                doc /* The extension takes the changed documents into its copy of the model, so that the tree and open diagrams follow the text. */
            }
            perform action showProblems : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client hands the published problems to VS Code. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeEdit : FnLanguageServer::Serving::ApplyEditorTextChanges {
                doc /* The server takes the new text as the newest version of the file and marks the file unsaved. */
            }
            perform action publishProblems : FnLanguageServer::Serving::PublishDiagnostics {
                doc /* The server sends the problems of the changed file, when they differ from the last ones sent. */
            }
            perform action announceModel : FnLanguageServer::Serving::AnnounceModelChange {
                doc /* The server tells the client which documents changed, with the new revision. */
            }
            perform action publishLater : FnLanguageServer::Serving::PublishDiagnostics {
                doc /* The server sends the problems of those files. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action updateText : FnRustCore::Indexing::UpdateDocument {
                doc /* The core replaces the text of that one file, parses only it and refreshes the name indexes it touches. */
            }
            perform action findProblems : FnRustCore::Indexing::DiagnoseChangedDocuments {
                doc /* The core checks the changed file at once. */
            }
            perform action checkDependents : FnRustCore::Indexing::DiagnoseChangedDocuments {
                doc /* Later, when the server is idle, the core checks the files whose names can change with the edit. */
            }
        }
        attribute problemsDiffer : Boolean;
        first start then modeler.typeText;
        succession flow keystrokes of ContextInterfaces::UserAction from modeler.typeText to host.relayText {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow typedText of InterfacesL1::LspMessage from host.relayText to server.takeEdit {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow newText of InterfacesL1::CoreRequest from server.takeEdit to core.updateText {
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
        succession flow publishedProblems of InterfacesL1::LspReply from server.publishProblems to host.showProblems {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow modelChanged of InterfacesL1::LspReply from server.announceModel to host.copyModel {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow dependentFiles of InterfacesL1::CoreRequest from server.announceModel to core.checkDependents {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow laterProblems of InterfacesL1::CoreResult from core.checkDependents to server.publishLater {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow publishedLater of InterfacesL1::LspReply from server.publishLater to host.showProblems {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow squiggles of ContextInterfaces::ScreenUpdate from host.showProblems to modeler.seeProblems {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeProblems then done;
        first host.copyModel then done;
    }
    part def DiagnoseWhileTypingSequence {
        doc /* The messages of one keystroke, in order: the text goes to the server and the core, the problems of the changed file come back at once, and the problems of the dependent files later. */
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
        message dependentFiles of InterfacesL1::CoreRequest from server to core {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message laterProblems of InterfacesL1::CoreResult from core to server {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        message publishedLater of InterfacesL1::LspReply from server to host {
            @Via { interfaceName = "languageServerProtocol"; }
        }
    }
    #OperationalActivity use case def HoverAndComplete {
        doc /* The modeler rests the pointer on a name to see what it is, or types where a name or keyword is expected and picks from a list. Go to Definition and Find References take the same route. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : HoverAndCompleteFlow;
    }
    #UserFlow action def HoverAndCompleteFlow {
        doc /* The server turns the editor position into a text position and asks the core, which looks the element up or lists what fits; VS Code shows the answer. */
        part modeler : Context::Modeler {
            perform action pointOrType {
                doc /* The modeler rests the pointer on a name, or types in a place where a name is expected. */
            }
            perform action seeAnswer {
                doc /* The modeler reads the hover text, or picks a name from the list. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askServer : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client sends the hover or completion request with the position. */
            }
            perform action bringBack : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client hands the answer to VS Code. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action routeQuery : FnLanguageServer::Serving::AnswerLanguageQuery {
                doc /* The server finds the project of the file and turns the editor position into a position in the text. */
            }
            perform action answerHover : FnLanguageServer::Serving::AnswerHover {
                doc /* The server lays out what the core found (kind, relations, multiplicity, documentation) as Markdown and answers the hover. */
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
        first start then modeler.pointOrType;
        succession flow position of ContextInterfaces::UserAction from modeler.pointOrType to host.askServer {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow request of InterfacesL1::LspMessage from host.askServer to server.routeQuery {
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
        succession flow elementFacts of InterfacesL1::CoreResult from core.readElement to server.answerHover {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow candidates of InterfacesL1::CoreResult from core.listNames to server.answerCompletion {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow hoverAnswer of InterfacesL1::LspReply from server.answerHover to host.bringBack {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow completionAnswer of InterfacesL1::LspReply from server.answerCompletion to host.bringBack {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow hoverOrList of ContextInterfaces::ScreenUpdate from host.bringBack to modeler.seeAnswer {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeAnswer then done;
    }
    #OperationalActivity use case def RenameInTextEditor {
        doc /* The modeler presses F2 on a name in the text, types the new name, and the element and every reference to it are renamed in all files, which are saved. A rename that would change what a reference means is refused with a message. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : RenameInTextEditorFlow;
    }
    #UserFlow action def RenameInTextEditorFlow {
        doc /* VS Code first asks whether the name can be renamed and lets the modeler type the new name, then asks for the edits; the core refuses when a reference would resolve to something else afterwards; the extension saves the renamed files. */
        part modeler : Context::Modeler {
            perform action typeNewName {
                doc /* The modeler presses F2 on a name; VS Code asks the server if it can be renamed (prepareRename) and the modeler types the new name. */
            }
            perform action seeResult {
                doc /* The modeler sees the new name everywhere, or the message that says why nothing changed. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askRename : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client sends the rename request with the new name, through the extension that saves the files afterwards. */
            }
            perform action bringBack : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client hands the edits or the error to VS Code, which applies the edits or shows the error. */
            }
            perform action saveFiles : FnExtensionHost::Requests::SaveRenamedFiles {
                doc /* The extension saves the files the rename changed, as every other model edit is saved, and leaves files that had unsaved edits unsaved. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeRename : FnLanguageServer::Serving::RenameSymbol {
                doc /* The server refuses library elements and takes the position and the new name. */
            }
            perform action sendEdits : FnLanguageServer::Serving::RenameSymbol {
                doc /* The server answers with the edits of all files. */
            }
            perform action refuse : FnLanguageServer::Serving::RenameSymbol {
                doc /* The server answers with an error that names the reference that would change its meaning. */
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
        attribute editsWereApplied : Boolean;
        first start then modeler.typeNewName;
        succession flow newName of ContextInterfaces::UserAction from modeler.typeNewName to host.askRename {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow renameRequest of InterfacesL1::LspMessage from host.askRename to server.takeRename {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow namePosition of InterfacesL1::CoreRequest from server.takeRename to core.checkName {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first core.checkName then core.planEdits;
        first core.planEdits then renameAllowed;
        decide renameAllowed;
        if referencesStayTheSame then server.sendEdits;
        else server.refuse;
        flow renameEdits of InterfacesL1::CoreResult from core.planEdits to server.sendEdits {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow renameRefusal of InterfacesL1::CoreResult from core.planEdits to server.refuse {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow workspaceEdit of InterfacesL1::LspReply from server.sendEdits to host.bringBack {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow renameError of InterfacesL1::LspReply from server.refuse to host.bringBack {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.bringBack then renameWasDone;
        decide renameWasDone;
        if editsWereApplied then host.saveFiles;
        else modeler.seeResult;
        flow refusalMessage of ContextInterfaces::ScreenUpdate from host.bringBack to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow newNames of ContextInterfaces::ScreenUpdate from host.saveFiles to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
    }
    part def RenameInTextEditorSequence {
        doc /* The messages of a text rename, in order: the rename request with the new name, the check and the edits (or the refusal), and the saving of the files. */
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
        doc /* The modeler formats the open file (Format Document, or format on save) and the text is laid out in the one style of the editor. A file with syntax errors is left as it is, with a message. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : FormatFileFlow;
    }
    #UserFlow action def FormatFileFlow {
        doc /* The core rewrites the whole file and proves it kept every token before the server hands the line edits to the editor; a file with syntax errors is refused. */
        part modeler : Context::Modeler {
            perform action pressFormat {
                doc /* The modeler runs Format Document, or saves with format on save. */
            }
            perform action seeResult {
                doc /* The modeler sees the text in the new layout as one undo step, or the warning. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askFormat : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client sends the formatting request for the file. */
            }
            perform action bringBack : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client hands the edits, or the refusal as a warning, to VS Code. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeFormat : FnLanguageServer::Formatting::AnswerFormatRequest {
                doc /* The server takes the text of the open buffer, which may be unsaved. */
            }
            perform action sendLineEdits : FnLanguageServer::Formatting::AnswerFormatRequest {
                doc /* The server turns the new text into line edits and answers. */
            }
            perform action refuseFile : FnLanguageServer::Formatting::AnswerFormatRequest {
                doc /* The server answers that the file has syntax errors and was not formatted. */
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
        first start then modeler.pressFormat;
        succession flow formatCommand of ContextInterfaces::UserAction from modeler.pressFormat to host.askFormat {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow formatRequest of InterfacesL1::LspMessage from host.askFormat to server.takeFormat {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow bufferText of InterfacesL1::CoreRequest from server.takeFormat to core.layOutText {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first core.layOutText then textParses;
        decide textParses;
        if fileHasNoSyntaxErrors then core.proveSameTokens;
        else server.refuseFile;
        succession flow formattedText of InterfacesL1::CoreResult from core.proveSameTokens to server.sendLineEdits {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow syntaxErrors of InterfacesL1::CoreResult from core.layOutText to server.refuseFile {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow lineEdits of InterfacesL1::LspReply from server.sendLineEdits to host.bringBack {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow refusal of InterfacesL1::LspReply from server.refuseFile to host.bringBack {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow newLayout of ContextInterfaces::ScreenUpdate from host.bringBack to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
    }
    #OperationalActivity use case def FormatProject {
        doc /* The modeler formats every own file of the project with one command (SysML: Format Project) and is told how many files changed, were already formatted or were skipped. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : FormatProjectFlow;
    }
    #UserFlow action def FormatProjectFlow {
        doc /* The server computes the edits of all files from the open text, the extension applies them as one undo step and saves the files that were clean before; files with unsaved edits stay unsaved. */
        part modeler : Context::Modeler {
            perform action runCommand {
                doc /* The modeler runs SysML: Format Project. */
            }
            perform action seeSummary {
                doc /* The modeler reads the summary: how many files were formatted, were already formatted or were skipped, and which stay unsaved. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askEdits : FnExtensionHost::Requests::FormatProjectCommand {
                doc /* The extension picks the project of the active file and asks the server for the format edits of all its files. */
            }
            perform action applyEdits : FnExtensionHost::Requests::ApplyFormatEdits {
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
        first start then modeler.runCommand;
        succession flow formatProject of ContextInterfaces::UserAction from modeler.runCommand to host.askEdits {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow formatProjectRequest of InterfacesL1::LspMessage from host.askEdits to server.takeProjectRequest {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow projectFiles of InterfacesL1::CoreRequest from server.takeProjectRequest to core.layOutFiles {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first core.layOutFiles then fileParses;
        decide fileParses;
        if fileHasNoSyntaxErrors then core.proveSameTokens;
        else server.sendProjectEdits;
        flow skippedFile of InterfacesL1::CoreResult from core.layOutFiles to server.sendProjectEdits {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow formattedFiles of InterfacesL1::CoreResult from core.proveSameTokens to server.sendProjectEdits {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow projectEdits of InterfacesL1::LspReply from server.sendProjectEdits to host.applyEdits {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow summary of ContextInterfaces::ScreenUpdate from host.applyEdits to modeler.seeSummary {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeSummary then done;
    }
    #OperationalActivity use case def KeepEditsWhenFileChangesOnDisk {
        doc /* Another program (git, an agent, a script) changes a model file on disk. A file without unsaved edits is read again; a file with unsaved edits keeps them and the modeler chooses Compare, Keep Mine or Use the File on Disk. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : KeepEditsWhenFileChangesOnDiskFlow;
    }
    #UserFlow action def KeepEditsWhenFileChangesOnDiskFlow {
        doc /* Two things happen at once: the server reads the file again, keeping the editor text of an open file with unsaved edits; and the extension compares the file with the open text and, on a real conflict, tells the user and waits for the choice, never overwriting the edits. Several files with unsaved edits that changed together, as in a git checkout, share one notice that offers Review One by One and Keep Mine. */
        part modeler : Context::Modeler {
            perform action chooseAction {
                doc /* The modeler reads the notice and chooses one of its buttons (Compare, Keep Mine, Use the File on Disk, or for a notice of several files Review One by One and Keep Mine), or ignores it. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action checkConflict : FnExtensionHost::Requests::SyncOpenDocuments {
                doc /* The extension compares the file on disk with the open document by content, not by time, and says whether unsaved edits and a changed file meet. */
            }
            perform action tellUser : FnExtensionHost::Requests::NotifyDiskChange {
                doc /* The extension tells the user once, without a dialog that blocks, and offers Compare, Keep Mine and Use the File on Disk. */
            }
            perform action tellGroup : FnExtensionHost::Requests::NotifyDiskChange {
                doc /* For several files with unsaved edits that changed together the extension tells the user once, naming the first three, and offers Review One by One and Keep Mine; Review One by One then shows the notice of each file in turn. */
            }
            perform action showDifference : FnExtensionHost::Requests::NotifyDiskChange {
                doc /* Compare opens the file on disk beside the editor text; nothing is changed. */
            }
            perform action loadDiskText : FnExtensionHost::Requests::NotifyDiskChange {
                doc /* Use the File on Disk reverts the open document to the file; the unsaved edits are gone and Undo brings them back. */
            }
            perform action copyModel : FnExtensionHost::Mirror::MirrorServerModel {
                doc /* The extension takes the changed documents into its copy of the model. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeFileEvent : FnLanguageServer::Serving::WatchWorkspaceFiles {
                doc /* The server takes the event of the file watcher; a file that is open with unsaved edits keeps the editor text, any other file is loaded again. */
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
        attribute oneFileConflicts : Boolean;
        attribute severalFilesConflict : Boolean;
        attribute reviewChosen : Boolean;
        attribute compareChosen : Boolean;
        attribute useDiskChosen : Boolean;
        first start then host.checkConflict;
        first start then server.takeFileEvent;
        first host.checkConflict then unsavedEditsAndNewFile;
        decide unsavedEditsAndNewFile;
        if oneFileConflicts then host.tellUser;
        if severalFilesConflict then host.tellGroup;
        else done;
        succession flow notice of ContextInterfaces::ScreenUpdate from host.tellUser to modeler.chooseAction {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow groupNotice of ContextInterfaces::ScreenUpdate from host.tellGroup to modeler.chooseAction {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.chooseAction then userChoice;
        decide userChoice;
        if reviewChosen then host.tellUser;
        if compareChosen then host.showDifference;
        if useDiskChosen then host.loadDiskText;
        else done;
        flow compare of ContextInterfaces::UserAction from modeler.chooseAction to host.showDifference {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        flow useDisk of ContextInterfaces::UserAction from modeler.chooseAction to host.loadDiskText {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow fileToRead of InterfacesL1::CoreRequest from server.takeFileEvent to core.readFileAgain {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow newFileText of InterfacesL1::CoreResult from core.readFileAgain to server.announceModel {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow modelChanged of InterfacesL1::LspReply from server.announceModel to host.copyModel {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.showDifference then host.tellUser;
        first host.loadDiskText then done;
        first host.copyModel then done;
    }
}

package FnExtensionHost {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import InnerExtensionHost::*;
    doc /* The functions of ExtensionHost (the runtime, model editing, model tree, requirements editor, DoDAF generator and shared model; the diagram editor's functions are in FnExtensionHostDiagram), grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Lifecycle {
        doc /* Functions of Activation: starting and stopping the extension, declaring what it contributes and connecting its views. */
        #SystemFunction action def ActivateExtension {
            doc /* Create the language client, the model copy and every service, register the commands, views, editors and walkthroughs and connect them to each other. The extension stops with an install message when no sysml binary is found. */
            @Code { glob = "src/extension.ts"; symbol = "activate"; }
        }
        #SystemFunction action def DisposeExtension {
            doc /* Stop the services and the language server when the window closes, by disposing what activation registered in the extension context. */
            @Code { glob = "src/extension.ts"; symbol = "deactivate"; }
        }
        #SystemFunction action def DeclareContributions {
            doc /* Declare to VS Code, in the manifest, the commands, settings, views, menus, keybindings, custom editor, languages and walkthroughs that the extension adds. */
            @Code { glob = "src/extension.ts"; place = "context.extension.packageJSON"; }
        }
        #SystemFunction action def HighlightSyntax {
            doc /* Colour SysML and KerML text with the grammars that the manifest contributes and set the brackets and comment markers of the two languages. */
            @Code { glob = "syntaxes/**"; }
            @Code { glob = "./language-configuration.json"; }
        }
        #SystemFunction action def OfferWalkthroughs {
            doc /* Offer the First Steps walkthrough: connect, browse the model tree, create a file, create a diagram, use the palette, open the requirements editor and save a diagram. */
            @Code { glob = "media/**"; }
        }
        #SystemFunction action def FollowSelectionAcrossViews {
            doc /* Select in the open diagrams what the user selects in the Model view (setting sysml.tree.selectInDiagrams) and reveal in the tree what the user selects in a diagram or in the requirements editor, without one echoing the other. */
            @Code { glob = "src/extension.ts"; place = "const followTreeSelection"; }
            @Code { glob = "src/extension.ts"; place = "diagrams.revealInTree = (el, cause"; }
            @Code { glob = "src/extension.ts"; place = "diagrams.followInTree = (el, cause"; }
        }
        #SystemFunction action def TrackEditorSelection {
            doc /* Remember which tree nodes, text range, diagram items and requirements the user has selected, so that the agent tools can answer what the user is looking at. */
            @Code { glob = "src/extension.ts"; place = "const surfaces = new SurfaceTracker"; }
            @Code { glob = "src/extension.ts"; place = "const noteTreeSelection"; }
            @Code { glob = "src/extension.ts"; place = "const noteTextSelection"; }
        }
    }

    package ViewCommands {
        doc /* Functions of Activation: the commands of the Model view that are registered at activation. */
        #SystemFunction action def OpenElementSource {
            doc /* Open the source of an element in the text editor and select its name (Go to Definition, Go to Source). */
            @Code { glob = "src/extension.ts"; place = "sysml.tree.openRelated"; }
            @Code { glob = "src/extension.ts"; place = "sysml.goToDefinition"; }
            in item node : TreeNodeHandle;
        }
        #SystemFunction action def ChangeModelViewFilter {
            doc /* Ask whether the Model view shows Elements, Diagrams or All, and apply the choice. */
            @Code { glob = "src/extension.ts"; place = "sysml.tree.changeView"; }
        }
        #SystemFunction action def SearchWithinElement {
            doc /* Put a search that is limited to one element and its contents into the search box (Search Within). */
            @Code { glob = "src/extension.ts"; place = "sysml.searchUnder"; }
            in item node : TreeNodeHandle;
        }
        #SystemFunction action def StepSearchResults {
            doc /* Select the next or the previous element that matches the search. */
            @Code { glob = "src/extension.ts"; place = "sysml.search.next"; }
            @Code { glob = "src/extension.ts"; place = "sysml.search.previous"; }
        }
        #SystemFunction action def ClearSearch {
            doc /* Empty the search box and show the whole tree again. */
            @Code { glob = "src/extension.ts"; place = "sysml.tree.clearSearch"; }
        }
        #SystemFunction action def StartNewFileOrFolder {
            doc /* Start the New File or New Folder entry in the folder that the user selected. */
            @Code { glob = "src/extension.ts"; place = "sysml.tree.newFile"; }
            @Code { glob = "src/extension.ts"; place = "sysml.tree.newFolder"; }
        }
        #SystemFunction action def RefreshModel {
            doc /* Read the model from the server again and redraw the Model view. */
            @Code { glob = "src/extension.ts"; place = "sysml.tree.refresh"; }
        }
    }

    package Server {
        doc /* Functions of ServerLink: finding, starting and supervising the language server and talking to it. */
        #SystemFunction action def LocateServerBinary {
            doc /* Find the sysml binary: the setting sysml.server.path, the platform build bundled in the package or, in a development window, the cargo build. Show the install link when there is none. */
            @Code { glob = "src/client/core-setting.ts"; }
            @Code { glob = "src/client/index.ts"; }
        }
        #SystemFunction action def StartLanguageClient {
            doc /* Run the server over standard input and output and open the language client for .sysml and .kerml files, so that VS Code shows the diagnostics, hover, completion, definition, rename, formatting, colours and inlay hints that the server computes. Show the server state in the status bar and tell the server when the workspace becomes trusted. */
            @Code { glob = "src/client/index.ts"; }
            out item lspMessage : LspMessage;
            in item lspReply : LspReply;
        }
        #SystemFunction action def SuperviseServer {
            doc /* Watch the running server and start it again with growing delays when it dies, up to three times in 60 seconds. A restarted server gets the open documents sent again and the views read the model again. At the fourth crash it stops trying, tells the user and offers Open log and Restart, and the files stay plain text until the user restarts it. */
            @Code { glob = "src/client/supervisor.ts"; }
            @Code { glob = "src/client/restart-policy.ts"; }
            @Code { glob = "src/client/index.ts"; }
        }
        #SystemFunction action def CheckServerVersion {
            doc /* Run the binary with --version before the first start and refuse one whose version differs from the extension: the server stays failed, the status bar says so and the user can open the log. */
            @Code { glob = "src/client/restart-policy.ts"; }
            @Code { glob = "src/client/index.ts"; }
        }
        #SystemFunction action def PassServerOptions {
            doc /* Give the server the settings that it reads once at start-up (sysml.exclude, sysml.libraryPaths, sysml.project.ignoreManifest, sysml.project.separateModels and sysml.inlayHints.*) and start it again when one of them changes. */
            @Code { glob = "src/client/project-options.ts"; }
            @Code { glob = "src/client/index.ts"; }
        }
        #SystemFunction action def AskToReloadWindow {
            doc /* Tell the user, once, that the window should be reloaded when it goes from one project to several or back (a workspace folder or a sysml.toml is added, created or deleted, or sysml.project.separateModels changes), because the readers are built once; it does not ask at the start or when the window is back at the layout it started with, and a checkout that deletes and writes manifests in turn is waited out. */
            @Code { glob = "src/client/index.ts"; place = "const reloadIfChanged"; }
            @Code { glob = "src/client/project-options.ts"; symbol = "layoutNotice"; }
        }
        #SystemFunction action def ReadServerProjects {
            doc /* Ask the server which projects the workspace holds and keep the folders of their dependencies as read-only library content, and the manifest names of the projects and dependencies by which a diagram names a file of another project. */
            @Code { glob = "src/client/index.ts"; }
            @Code { glob = "src/client/project-options.ts"; }
        }
        #SystemFunction action def InitialiseProjectCommand {
            doc /* Run sysml init of the bundled binary for a folder and show what the extensions added, or why it failed (SysML: Initialise Project). Not in an untrusted workspace. */
            @Code { glob = "src/client/project-commands.ts"; }
            out item commandArguments : CommandArguments;
            in item envelope : Envelope;
        }
        #SystemFunction action def AnswerServerRequest {
            doc /* Answer the server's requests that only the editor can serve: apply a plan to open documents and run an editor tool. */
            @Code { glob = "src/client/reverse-requests.ts"; }
            @Code { glob = "src/client/index.ts"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RelayEditorText {
            doc /* Send the opened, changed, saved and closed text of .sysml and .kerml documents, and the events of the file watcher, to the server as they happen, so that the server holds what the editor shows, saved or not. */
            @Code { glob = "src/client/index.ts"; place = "synchronize"; }
            out item lspMessage : LspMessage;
        }
        #SystemFunction action def ForwardEditorRequests {
            doc /* Pass the requests of VS Code (hover, completion, definition, references, rename, formatting, symbols, colours, inlay hints) to the server and bring its answers and the problems it publishes back, which VS Code shows; a rename answer goes through the saving of the renamed files. */
            @Code { glob = "src/client/index.ts"; place = "documentSelector"; }
            @Code { glob = "src/client/index.ts"; place = "provideRenameEdits"; }
            out item lspMessage : LspMessage;
            in item lspReply : LspReply;
        }
        #SystemFunction action def SendToolCallToServer {
            doc /* Send an agent tool call to the server as a sysml/tool request over the language client, with the trust of the workspace and the text of unsaved diagrams, and bring back its result and plan. */
            @Code { glob = "src/client/index.ts"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ChooseProjectForCall {
            doc /* Decide which project a tool call that runs in the editor acts on when the workspace holds several, and refuse a call that does not say. */
            @Code { glob = "src/client/project-gate.ts"; }
        }
    }

    package Mirror {
        doc /* Functions of ModelMirror: the client's copy of the server's model. */
        #SystemFunction action def MirrorServerModel {
            doc /* Keep the index of documents and elements in step with the server: fetch it, apply the model/changed notices and take files that changed outside the editor. */
            @Code { glob = "src/client/server-index.ts"; place = "constructor(private readonly source"; }
            @Code { glob = "src/client/server-index.ts"; place = "changedOnDisk(key: string)"; }
            @Code { glob = "src/client/documents-index.ts"; }
            in item modelDocuments : ModelDocuments;
        }
        #SystemFunction action def DivideModelByProject {
            doc /* With several projects keep one index for each project over one set of library documents; with one project keep a single index that names no project. Of equal names in a project and its dependency the project's own element comes first. */
            @Code { glob = "src/client/model-readers.ts"; }
        }
        #SystemFunction action def SettleModel {
            doc /* Let readers and planners wait until the server holds the text that the editors show and the files that were written from outside. */
            @Code { glob = "src/client/server-index.ts"; place = "async settled(timeoutMs"; }
            @Code { glob = "src/client/server-index.ts"; place = "expectFiles(created"; }
        }
        #SystemFunction action def ReadElementDetails {
            doc /* Send the model/tree, model/element and model/validate requests to the server and turn the answers into tree nodes and element details. The Model view does not use them: it reads the client copy of the model (MirrorServerModel). They are kept for the tests that check the server's answers. */
            @Code { glob = "src/client/model-requests.ts"; }
            @Code { glob = "src/client/model-tree.ts"; }
            in item modelQuery : ModelQuery;
            out item elementFacts : ElementFacts;
        }
    }

    package Requests {
        doc /* Functions of EditRequests: asking the server for edits and keeping the files and the editor in step. */
        #SystemFunction action def RequestEditPlan {
            doc /* Turn an edit intent into a model/plan request and the answer into a plan that the apply path takes. */
            @Code { glob = "src/client/plan-requests.ts"; }
            in item editIntent : EditIntent;
            out item serverEditPlan : ServerEditPlan;
        }
        #SystemFunction action def SaveRenamedFiles {
            doc /* Save the files that a text rename (F2) changed, as every other model edit is saved, and leave files that had unsaved edits before it unsaved. */
            @Code { glob = "src/client/rename-save.ts"; }
        }
        #SystemFunction action def FormatProjectCommand {
            doc /* Format every own file of the project with the edits that the server computes from the open text (SysML: Format Project). */
            @Code { glob = "src/client/format-host.ts"; }
            @Code { glob = "src/client/format-commands.ts"; }
        }
        #SystemFunction action def ApplyFormatEdits {
            doc /* Apply the format edits of all files of the project as one undo step, save the files that had no unsaved edits before, leave the others unsaved, skip read-only files and files that changed while formatting, and tell how many files changed, were already formatted or were skipped. */
            @Code { glob = "src/client/format-commands.ts"; }
            @Code { glob = "src/client/format-host.ts"; }
        }
        #SystemFunction action def ListUnformattedFiles {
            doc /* List the files of the project that formatting would change, without changing them (SysML: List Files to Format). */
            @Code { glob = "src/client/format-host.ts"; }
            @Code { glob = "src/client/format-commands.ts"; }
        }
        #SystemFunction action def SyncOpenDocuments {
            doc /* Bring open documents up to date with files that were written from outside, before a tool reads or plans, and say whether an open file with unsaved edits also changed on disk, which the notice of a disk change uses. */
            @Code { glob = "src/client/sync-open-documents.ts"; }
        }
        #SystemFunction action def NotifyDiskChange {
            doc /* Tell the user once, without a dialog that blocks, that a file with unsaved edits changed on disk and offer Compare, Keep Mine and Use the File on Disk; for files changed together, such as after a git checkout, one notice names the first three and offers Review One by One, which shows the notice of each file, and Keep Mine. A file that is notified again within 30 seconds waits. */
            @Code { glob = "src/client/disk-change-notice.ts"; }
        }
        #SystemFunction action def SelectModelFiles {
            doc /* Decide which workspace files belong to the model (setting sysml.exclude and the search exclude setting) and tell when folders are created or deleted. */
            @Code { glob = "src/client/workspace-files.ts"; }
        }
    }

    package Editing {
        doc /* Functions of ModelService: the model-changing operations, one at a time. */
        #SystemFunction action def ApplyModelEdit {
            doc /* Run one edit at a time: ask the server for the plan, check it against the current text, hand it to the host to apply, and plan again once when the text changed in between. */
            @Code { glob = "src/model-service/service.ts"; place = "private async run("; }
            @Code { glob = "src/model-service/server-ops.ts"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def CheckEditAllowed {
            doc /* Refuse an edit in standard library content, in a library folder, in a file of a dependency of the project (which is changed in its own project), in a file that is not on disk, outside the workspace or in an excluded file, and say why. */
            @Code { glob = "src/model-service/service.ts"; place = "blockedReason(uri: string)"; }
            @Code { glob = "src/model-service/service.ts"; place = "private guard(uris"; }
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def AddModelElement {
            doc /* Add a declaration of a kind that is allowed there inside an owner, with its name, type, multiplicity and place in the owner. */
            @Code { glob = "src/model-service/service.ts"; place = "addElement(owner: Element, spec: AddSpec"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def DeleteModelElement {
            doc /* Delete an element, with the report of what depends on it. */
            @Code { glob = "src/model-service/service.ts"; place = "deleteElement(t: Target"; }
            @Code { glob = "src/model-service/service.ts"; place = "async deleteImpact(el: Element"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def RenameModelElement {
            doc /* Rename an element and every reference to it, in all files and diagrams. */
            @Code { glob = "src/model-service/service.ts"; place = "rename(t: Target, newName"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def ChangeElementProperties {
            doc /* Change the name, type, multiplicity, direction, visibility, value or documentation of an element, add or remove its tags and annotations, or apply a shorthand label. */
            @Code { glob = "src/model-service/service.ts"; place = "setProperties(t: Target, props"; }
            @Code { glob = "src/model-service/service.ts"; place = "applyShorthand(t: Target"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def ConnectModelElements {
            doc /* Add a line between two elements: a connection, binding, interface, flow, succession, transition, message, allocation, satisfy, verify, derivation, dependency, specialization, subsetting or include. */
            @Code { glob = "src/model-service/service.ts"; place = "connect(owner: Element, source"; }
            @Code { glob = "src/model-service/service.ts"; place = "async relate(source: Element"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def MoveModelElement {
            doc /* Move an element to another owner or position, or nest it into another by dropping it. */
            @Code { glob = "src/model-service/service.ts"; place = "moveMember(element: Element"; }
            @Code { glob = "src/model-service/service.ts"; place = "nest(t: Target, owner"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def DuplicateModelElements {
            doc /* Copy elements with or without their contents and references under a free name. */
            @Code { glob = "src/model-service/service.ts"; place = "duplicate(elements: readonly Element[], opts: DuplicateOptions"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def ExportAndImportPackage {
            doc /* Move or copy a package into a file of its own, keeping every name resolvable, or add an import of a package from another file. */
            @Code { glob = "src/model-service/service.ts"; place = "exportPackage(pkg: Element"; }
            @Code { glob = "src/model-service/service.ts"; place = "importPackage(owner: Element"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def RedefineFeature {
            doc /* Redefine an inherited feature in a usage, also through a path of nested usages. */
            @Code { glob = "src/model-service/service.ts"; place = "redefine(usage: Element, member"; }
            @Code { glob = "src/model-service/service.ts"; place = "redefinePath(usage: Element"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def ChangeElementKind {
            doc /* Convert an element to another kind, replace one referenced element by another, or reverse a relationship. */
            @Code { glob = "src/model-service/service.ts"; place = "convert(element: Element, newKind"; }
            @Code { glob = "src/model-service/service.ts"; place = "replaceReference(holder: Element"; }
            @Code { glob = "src/model-service/service.ts"; place = "reverse(relationship: Element"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def EditRequirementContent {
            doc /* Create requirements, add or remove their require, assume, stakeholder and frame parts, and write the sections and paragraphs of a requirements document. */
            @Code { glob = "src/model-service/service.ts"; place = "createRequirement(owner: Element"; }
            @Code { glob = "src/model-service/service.ts"; place = "addRequirementPart(owner: Element"; }
            @Code { glob = "src/model-service/service.ts"; place = "addSection(parent: Element"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def EditVariability {
            doc /* Create a variation with its variants, mark a variant and choose the variant of a variation point. */
            @Code { glob = "src/model-service/service.ts"; place = "createVariation(owner: Element"; }
            @Code { glob = "src/model-service/service.ts"; place = "markVariant(element: Element"; }
            @Code { glob = "src/model-service/service.ts"; place = "setVariant(usage: Element"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def EditBehaviour {
            doc /* Edit state machines, action flows and sequences: add and change transitions and state actions, add connected nodes and messages and move the end of a line. */
            @Code { glob = "src/model-service/service.ts"; place = "addTransition(owner: Element"; }
            @Code { glob = "src/model-service/service.ts"; place = "stateAction(t: Target"; }
            @Code { glob = "src/model-service/service.ts"; place = "addConnectedNode(source: Element"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def FindAndReplaceInModel {
            doc /* Preview and apply a find and replace over names and documentation of the model; with changes in other open projects the preview names their reference counts, and the whole change, the other projects included, is one edit that one undo reverses. */
            @Code { glob = "src/model-service/service.ts"; place = "previewFindReplace(o: FindReplaceOptions"; }
            @Code { glob = "src/model-service/service.ts"; place = "findReplace(o: FindReplaceOptions"; }
            in item modelEditRequest : ModelEditRequest;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def ApplyExternalPlan {
            doc /* Apply a plan that the server made for a tool outside the editor, after checking that it is not out of date. */
            @Code { glob = "src/model-service/service.ts"; place = "applyExternalPlan(plan: PlanOk"; }
            in item serverEditPlan : ServerEditPlan;
            out item editOutcome : EditOutcome;
        }
        #SystemFunction action def UndoModelEdit {
            doc /* Undo or redo a model edit as new text edits checked against the current text. */
            @Code { glob = "src/model-service/service.ts"; place = "undo(result: OpOk)"; }
            @Code { glob = "src/model-service/service.ts"; place = "redo(result: OpOk)"; }
            @Code { glob = "src/model-service/undo.ts"; symbol = "planUndo"; }
            in item editOutcome : EditOutcome;
            out item planApplication : PlanApplication;
        }
        #SystemFunction action def ListAddableKinds {
            doc /* Say which declaration kinds can be added where. */
            @Code { glob = "src/model-service/kinds.ts"; }
        }
        #SystemFunction action def BrowseModel {
            doc /* Offer a quick-pick tree over the model to choose an element. */
            @Code { glob = "src/model-service/browser.ts"; }
        }
    }

    package Applying {
        doc /* Functions of ModelEditHost: applying edits in VS Code and the commands that start them. */
        #SystemFunction action def ApplyPlanToWorkspace {
            doc /* Apply the text edits of a plan as one workspace edit and save the files it touched, create new files and write the diagram files that are not open. */
            @Code { glob = "src/model-service/vscode-host.ts"; }
            in item planApplication : PlanApplication;
            out item planOutcome : PlanOutcome;
        }
        #SystemFunction action def UpdateDiagramsForEdit {
            doc /* Add the node of a new element to open diagrams and remove the entries of deleted elements, and undo them together with the edit. */
            @Code { glob = "src/model-service/diagram-changes.ts"; symbol = "placeElementChange"; }
            @Code { glob = "src/model-service/diagram-changes.ts"; symbol = "removeEntriesChange"; }
            out item diagramChange : DiagramChange;
        }
        #SystemFunction action def AskEditQuestion {
            doc /* Ask the user for a name, a choice or a confirmation around an edit. */
            @Code { glob = "src/model-service/interactive.ts"; place = "private readonly ui: () => DiagramUi"; }
            out item userQuestion : UserQuestion;
            in item userAnswer : UserAnswer;
        }
        #SystemFunction action def ReportEditOutcome {
            doc /* Show the refusal of an edit with the actions it offers, or the warnings of an edit that was made. */
            @Code { glob = "src/model-service/interactive.ts"; place = "async report(r: OpResult"; }
            in item editOutcome : EditOutcome;
        }
        #SystemFunction action def AddChildCommand {
            doc /* Choose a kind and a name and add the new element inside the selected one (Add Child). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.addChild"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async addChild(owner"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def RenameElementCommand {
            doc /* Ask for a new name and rename the selected element (Rename). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.rename"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async rename(target"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def FindReplaceCommand {
            doc /* Ask for the text to find and its replacement, show what would change, with the references that follow in other open projects and the projects that cannot follow, and apply it after the user agrees (Find and Replace in Model); the message names the other projects and says that one undo restores everything. */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.findReplace"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async findReplace()"; }
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def ConvertKindCommand {
            doc /* Choose the new kind of the selected element and convert it (Convert Kind). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.convert"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async convert(target"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def RedefineFeatureCommand {
            doc /* Choose one of the features that a usage inherits and write its redefinition in the usage (Redefine Inherited Feature). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.redefine"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async redefine(usage"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def ReplaceReferenceCommand {
            doc /* Choose which referenced element to swap and its replacement of the same kind (Replace Reference). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.replaceReference"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async replaceReference(target"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def SetTypeCommand {
            doc /* Browse the model for a definition that can type the selected usage and set it (Set Type). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.setType"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async setType(target"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def ReverseRelationshipCommand {
            doc /* Swap the two ends of the selected relationship (Reverse Relationship). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.reverse"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async reverse(target"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def CreateRelationshipCommand {
            doc /* Start the creation of a relationship from the selected element (Create Relationship). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.createRelationship"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async createRelationship(target"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def EditExpressionCommand {
            doc /* Type the expression of an attribute value, constraint, succession or transition; text that does not parse is refused and nothing is saved (Edit Expression). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.editExpression"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async editExpression(target"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def DuplicateElementsCommand {
            doc /* Ask for the owner of the copy and the options, then copy the selected elements (Duplicate). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.duplicate"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async duplicate(elements"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def ExportPackageCommand {
            doc /* Move or copy the selected package into a file that the user names (Export Package to File). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.exportPackage"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async exportPackage(pkg"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def ImportPackageCommand {
            doc /* Choose a package from another file and add an import of it to the selected element (Import Package). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.importPackage"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async importPackage(owner"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def NewFromTemplateCommand {
            doc /* Choose a bundled template and a file name and write the new file in the selected folder (New File from Template). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.newFromTemplate"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async chooseTemplate(at"; }
            in item node : TreeNodeHandle;
        }
        #SystemFunction action def DeleteElementCommand {
            doc /* Show what depends on the selected element, ask the user to confirm and delete it (Delete). */
            @Code { glob = "src/model-service/commands.ts"; place = "sysml.tree.delete"; }
            @Code { glob = "src/model-service/interactive.ts"; place = "async delete(target"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def DeleteFileCommand {
            doc /* Show which references from other files stop resolving, close the editors of the file and move it to the trash (Delete File). */
            @Code { glob = "src/model-service/commands.ts"; }
            in item node : TreeNodeHandle;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def DuplicateDiagramSelectionCommand {
            doc /* Copy the model elements of the selected diagram nodes (Duplicate in a diagram). */
            @Code { glob = "src/model-service/commands.ts"; }
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def ShowDeleteImpactCommand {
            doc /* Show what deleting the selected diagram nodes from the model would remove or break, then delete after confirmation (Show Deletion Impact and Delete). */
            @Code { glob = "src/model-service/commands.ts"; }
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def DeleteFromModelCommand {
            doc /* Delete the model elements of the selected diagram nodes (Delete from Model). */
            @Code { glob = "src/model-service/commands.ts"; }
            out item modelEditRequest : ModelEditRequest;
        }
    }

    package Properties {
        doc /* Functions of PropertiesState: the Properties panel. */
        #SystemFunction action def BuildPropertiesState {
            doc /* Build what the Properties panel shows for the selected element: its fields, relationships, inherited features and the diagrams that show it. */
            @Code { glob = "src/model-service/properties.ts"; }
            out item elementFacts : ElementFacts;
        }
        #SystemFunction action def ApplyPropertiesEdit {
            doc /* Check that an edit posted by the panel is for the element still shown and hand it to the model service. */
            @Code { glob = "src/model-service/properties.ts"; }
            out item modelEditRequest : ModelEditRequest;
        }
    }

    package Tree {
        doc /* Functions of ModelTreeView: the Model view. */
        #SystemFunction action def BuildModelTree {
            doc /* Compute the tree nodes from the model, with the sort order, qualified names, the relations and structure branches and the expression internals that the sysml.tree.* settings choose, one root for each project, and the Elements, Diagrams or All view. */
            @Code { glob = "src/tree/tree-provider.ts"; place = "getChildren(node?: ModelNode)"; }
            @Code { glob = "src/tree/tree-model.ts"; symbol = "childNodes"; }
            @Code { glob = "src/tree/project-roots.ts"; symbol = "treeRoots"; }
            @Code { glob = "src/tree/options.ts"; }
            @Code { glob = "src/tree/related.ts"; }
            in item elementFacts : ElementFacts;
        }
        #SystemFunction action def HideLibraryContent {
            doc /* Show or hide memberships, standard libraries, user library folders and root namespaces (sysml.tree.show* and sysml.libraries.folders) and say which folders are read-only libraries. */
            @Code { glob = "src/tree/filters.ts"; }
        }
        #SystemFunction action def FilterModelTree {
            doc /* Keep the nodes that match the search text with its kind:, in:, under: and doc: filters, and step from one match to the next. */
            @Code { glob = "src/tree/tree-provider.ts"; place = "setQuery(text: string): void"; }
            @Code { glob = "src/tree/tree-model.ts"; symbol = "parseSearchQuery"; }
            @Code { glob = "src/tree/tree-provider.ts"; place = "async stepMatch(view"; }
        }
        #SystemFunction action def FollowCursorInTree {
            doc /* Select in the tree the element under the text cursor (setting sysml.tree.followCursor). */
            @Code { glob = "src/tree/tree-provider.ts"; symbol = "registerCursorSync"; }
        }
        #SystemFunction action def MoveByDrop {
            doc /* Move an element by dropping it on another in the tree. */
            @Code { glob = "src/tree/tree-provider.ts"; place = "handleDrop(target"; }
            @Code { glob = "src/tree/drop.ts"; symbol = "planTreeDrop"; }
            @Code { glob = "src/tree/tree-provider.ts"; place = "async dropElements("; }
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def DragElementsFromTree {
            doc /* Offer the dragged elements to a diagram that takes the drop. A diagram page gets from VS Code only the handles of the dragged rows, and only when the user holds Shift while dropping, so the tree remembers the last drag and gives back the elements of those rows. */
            @Code { glob = "src/tree/tree-provider.ts"; place = "handleDrag(source"; }
            @Code { glob = "src/tree/tree-provider.ts"; place = "draggedRows(handles"; }
            out item draggedElements : DraggedElements;
        }
        #SystemFunction action def RefreshModelTree {
            doc /* Refresh on model changes, keep the selection through the refresh and look again at new folders. */
            @Code { glob = "src/tree/tree-provider.ts"; place = "private onModelChange(uris"; }
            @Code { glob = "src/tree/tree-provider.ts"; symbol = "keepSelectionAcrossRefresh"; }
            @Code { glob = "src/tree/tree-provider.ts"; place = "private async rescanCreatedFolder("; }
            @Code { glob = "src/tree/hold-selection.ts"; }
            @Code { glob = "src/tree/rescan-scheduler.ts"; }
        }
    }

    package Actions {
        doc /* Functions of TreeActions: actions on tree items. */
        #SystemFunction action def CreateFileOrFolder {
            doc /* Add a file or folder row in the tree and let the user type its name in place. */
            @Code { glob = "src/tree/new-entry-flow.ts"; }
            @Code { glob = "src/tree/new-entry.ts"; }
        }
        #SystemFunction action def OfferFileTemplates {
            doc /* Offer the bundled file templates and a package name that is free in the project. */
            @Code { glob = "src/tree/templates.ts"; }
        }
        #SystemFunction action def CreateRelationshipFromTree {
            doc /* Pick the other end among the elements that fit, then the kind, and create the relationship. */
            @Code { glob = "src/tree/create-relationship.ts"; }
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def AddLibraryFolder {
            doc /* Record a folder as a read-only library in the workspace settings (sysml.libraries.folders), never in the model. */
            @Code { glob = "src/tree/library-commands.ts"; }
        }
        #SystemFunction action def SearchWorkspaceSymbols {
            doc /* Filter the named elements of the model by a quick-open query and give the project of each. No command calls it today: the server answers workspace symbol requests itself. */
            @Code { glob = "src/tree/symbols.ts"; }
            in item elementFacts : ElementFacts;
        }
    }

    package Sidebar {
        doc /* Functions of SidebarViews: the small views beside the tree. */
        #SystemFunction action def ShowDiagramOutline {
            doc /* Show the text version of the open diagram as a tree of its nodes and its lines, and select a node or line in the diagram from its row; a selection made in the diagram selects its row. */
            @Code { glob = "src/tree/outline-view.ts"; }
            in item outlineRows : OutlineRows;
        }
        #SystemFunction action def ShowPropertiesPanel {
            doc /* Draw the properties of the selected element in a small page and post its edits. */
            @Code { glob = "src/tree/properties-view.ts"; }
            @Code { glob = "src/webview/properties/**"; }
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def SearchTree {
            doc /* Show the search box above the tree and send each text that is typed to the tree filter; the host can also set its text (Search Within, Clear Search). */
            @Code { glob = "src/tree/search-view.ts"; }
            @Code { glob = "src/webview/search/**"; }
        }
    }

    package Editor {
        doc /* Functions of RequirementsHost: the requirements editor panel. */
        #SystemFunction action def OpenRequirementsEditor {
            doc /* Open the requirements editor on a package or file (Open Requirements Editor). */
            @Code { glob = "src/requirements/commands.ts"; place = "sysml.openRequirementsEditor"; }
            @Code { glob = "src/requirements/editor.ts"; place = "async open(scope: RequirementsScope"; }
            in item requirementsScope : RequirementsScope;
        }
        #SystemFunction action def OpenConfigurationsTable {
            doc /* Open the configurations table of the selected part, item or other element that has variation points (Open Configurations Table). */
            @Code { glob = "src/requirements/commands.ts"; place = "sysml.openConfigurationsTable"; }
            @Code { glob = "src/requirements/editor.ts"; place = "async open(scope: RequirementsScope"; }
        }
        #SystemFunction action def PublishRequirementsState {
            doc /* Send the view models of the table, document and matrix to the page and send them again when the model changes. */
            @Code { glob = "src/requirements/editor.ts"; place = "private async render(p: Panel"; }
            @Code { glob = "src/requirements/editor.ts"; place = "private schedule(): void"; }
            out item requirementsViewModel : RequirementsViewModel;
        }
        #SystemFunction action def KeepRequirementsPanelState {
            doc /* Keep what the page reports about itself: the view it shows (Table, Document or Matrix), used when the panel is drawn again or opened again; the last announcement it spoke, which the UI tools read; and its errors, which are quoted when a request to the page runs out of time. */
            @Code { glob = "src/requirements/editor.ts"; place = "viewChanged"; }
            @Code { glob = "src/requirements/editor.ts"; place = "announced"; }
            @Code { glob = "src/requirements/editor.ts"; place = "announcements(): { name: string"; }
            in item requirementsIntent : RequirementsIntent;
        }
        #SystemFunction action def GuardRequirementsMessage {
            doc /* Check the shape and size of every message from the page before it is acted on. */
            @Code { glob = "src/requirements/intent-guard.ts"; }
            in item requirementsIntent : RequirementsIntent;
        }
        #SystemFunction action def ApplyRequirementIntent {
            doc /* Run a request of the page through the model service: add, rename, move and delete requirements and their parts, set a cell, choose a variant, add and remove satisfy, verify and derivation links, and change the headings, paragraphs and sections of the document; the answer says what was done or why it was refused. */
            @Code { glob = "src/requirements/controller.ts"; place = "async handle(intent: Intent)"; }
            in item requirementsIntent : RequirementsIntent;
            out item modelEditRequest : ModelEditRequest;
        }
        #SystemFunction action def OpenRequirementArtifact {
            doc /* Open an artifact of a requirement (a schema, a mockup or another file that is linked to it) when the user clicks its path: text goes to the editor beside, an HTML page to the browser, only files inside the workspace, not through a link that leaves it, and not in an untrusted workspace; the answer says why a file was not opened. */
            @Code { glob = "src/requirements/controller.ts"; place = "nav.openArtifact"; }
            @Code { glob = "src/requirements/editor.ts"; place = "openArtifact: async"; }
            @Code { glob = "src/requirements/artifact-path.ts"; symbol = "resolveArtifactPath"; }
        }
        #SystemFunction action def ServeArtifactPage {
            doc /* In a window on a remote machine (WSL, SSH, container, Codespaces) serve the bytes of a page that were read at the click from loopback with a random token in the path, a time limit and a restrictive content security policy, so that the browser on the user's computer can open it through the port that VS Code forwards. One server for the window. */
            @Code { glob = "src/requirements/artifact-server.ts"; place = "class ArtifactServer"; }
        }
        #SystemFunction action def AskForTraceTarget {
            doc /* Ask the user for the other end of a trace link that the page asked for: the element that satisfies, the verification case (or the name of a new one), or the original it derives from; Cancel leaves the model as it is. */
            @Code { glob = "src/requirements/controller.ts"; place = "addSatisfy"; }
            @Code { glob = "src/requirements/controller.ts"; place = "addVerify"; }
            out item requirementsScope : RequirementsScope;
        }
        #SystemFunction action def ExportRequirementsMarkdown {
            doc /* Save the Document view as a Markdown file: the server's requirements document tool writes it with numbers and a table of contents and the host saves the file the user picks. */
            @Code { glob = "src/requirements/editor.ts"; place = "private async exportDocument("; }
            @Code { glob = "src/requirements/editor.ts"; place = "exportDocumentText?:"; }
            @Code { glob = "src/requirements/document-markdown.ts"; }
        }
        #SystemFunction action def ExportVerificationMatrix {
            doc /* Save the verification matrix as CSV or Markdown with the attribute columns that the user chose. */
            @Code { glob = "src/requirements/editor.ts"; place = "private async exportMatrix("; }
        }
        #SystemFunction action def CopyDocumentAnnotations {
            doc /* Copy the document annotations library into a workspace folder without replacing an existing copy (Copy Document Annotations Library to Workspace). */
            @Code { glob = "src/requirements/commands.ts"; }
            @Code { glob = "src/requirements/DocumentAnnotations.sysml"; }
        }
    }

    package Derivation {
        doc /* Functions of RequirementsModel: what the requirements views show, computed from the model. */
        #SystemFunction action def BuildRequirementsDocument {
            doc /* Project a package as a numbered document of sections, paragraphs and requirements, with a table of contents; the verification cases inside a requirement are its scenarios, each with its method and its test. */
            @Code { glob = "src/requirements/document-model.ts"; }
            in item elementFacts : ElementFacts;
        }
        #SystemFunction action def ReadPlannedWork {
            doc /* Read what the standard metadata says about the work on an element: its status (its own or that of the nearest owner), the reasons, the issue, and the files that a dependency links to it as artifacts. */
            @Code { glob = "src/requirements/planning.ts"; symbol = "planned"; }
            @Code { glob = "src/requirements/planning.ts"; symbol = "effectiveStatus"; }
            @Code { glob = "src/requirements/planning.ts"; symbol = "artifactsOf"; }
        }
        #SystemFunction action def BuildVerificationMatrix {
            doc /* Compute one row for each requirement with satisfied by, verification method, verified by, status and the attribute columns of the requirement definitions. A requirement whose verification names no method, or with a scenario without one, is "no method" and a gap; an open requirement is neither covered nor a gap. */
            @Code { glob = "src/requirements/matrix.ts"; }
            @Code { glob = "src/requirements/matrix-attributes.ts"; }
            in item elementFacts : ElementFacts;
        }
        #SystemFunction action def BuildConfigurationsTable {
            doc /* Compute one row for each feature path of a usage or definition with its variation points and the variant that it chooses. */
            @Code { glob = "src/requirements/configurations.ts"; }
        }
        #SystemFunction action def ReadRequirementLinks {
            doc /* Read satisfy, verify and derivation relations from the model. */
            @Code { glob = "src/requirements/relations.ts"; }
        }
        #SystemFunction action def ListRequirements {
            doc /* List the requirements within a package or file with their documentation and relations. */
            @Code { glob = "src/requirements/queries.ts"; }
        }
        #SystemFunction action def BuildRequirementsState {
            doc /* Build the view models that the page draws: rows of the table, blocks of the document and the matrix, and what may be edited. */
            @Code { glob = "src/requirements/view-model.ts"; }
            out item requirementsViewModel : RequirementsViewModel;
        }
    }

    package Planning {
        doc /* Functions of DodafPlan: deciding what can be produced. */
        #SystemFunction action def PlanDodafViews {
            doc /* Say which of the 17 views can be produced from the tags of the model and what is missing for the others. */
            @Code { glob = "src/dodaf/plan.ts"; }
            out item dodafViewPlan : DodafViewPlan;
        }
        #SystemFunction action def CheckDodafGaps {
            doc /* Plan checks beyond the tables: report views that are intentionally empty, a requirement without a measurable target, a missing Standard annotation and weak SV-4 flows. */
            @Code { glob = "src/dodaf/checks.ts"; }
        }
        #SystemFunction action def MapDodafViews {
            doc /* Hold the DoDAF 2.02 views with their titles and forms, and the table that maps UAF names to DoDAF names. */
            @Code { glob = "src/dodaf/mapping.ts"; }
        }
        #SystemFunction action def ResolveDodafTags {
            doc /* Find the elements that carry a DoDAF annotation, and say which annotation names exist. */
            @Code { glob = "src/dodaf/library.ts"; }
            out item dodafTags : DodafTags;
        }
        #SystemFunction action def ChooseDiagramBuilds {
            doc /* Decide which element and which content each diagram view is drawn from, and make the diagram file. */
            @Code { glob = "src/dodaf/diagram-builds.ts"; }
            out item diagramContentRequest : DiagramContentRequest;
            in item builtDiagram : BuiltDiagram;
        }
        #SystemFunction action def PlanStructureDiagrams {
            doc /* Plan the SV-1 structure diagrams: a general view of the system definitions with composition, reference, specialisation and typing, kept to the size limit of a diagram. */
            @Code { glob = "src/dodaf/structure.ts"; }
        }
        #SystemFunction action def FindFunctionHomes {
            doc /* Say which system performs each system function: the structure that owns it, else the system it is allocated to. */
            @Code { glob = "src/dodaf/allocation.ts"; }
        }
    }

    package Generation {
        doc /* Functions of DodafGenerate: producing the document and starting it. */
        #SystemFunction action def RunGenerateCommand {
            doc /* Ask for the architecture root and the output folder, run the generator and show what it wrote (Generate DoDAF Document). */
            @Code { glob = "src/dodaf/command-flow.ts"; }
            @Code { glob = "src/dodaf/commands.ts"; }
            out item dodafRequest : DodafRequest;
        }
        #SystemFunction action def ServeDodafGenerateTool {
            doc /* Answer the agent tool sysml_dodaf_generate: generate, plan only, refresh diagrams or copy the library, and return the report as JSON. The server does not answer this tool: tool routing keeps it in the extension, like the diagram write tools, because it writes diagram files that an open editor may hold unsaved. */
            @Code { glob = "src/dodaf/dodaf-tools.ts"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def GenerateDodafDocument {
            doc /* Create or reuse the diagrams, ask for their images, write the tables and the document and report what was written, skipped or empty. */
            @Code { glob = "src/dodaf/generate.ts"; symbol = "generateDocument"; }
            in item dodafRequest : DodafRequest;
            in item dodafViewPlan : DodafViewPlan;
        }
        #SystemFunction action def BuildDodafTableViews {
            doc /* Build the table views (AV-1, AV-2, CV-1, OV-4, OV-5a, SV-5a, StdV-1, DIV-2) from the model and write them as Markdown tables and CSV. */
            @Code { glob = "src/dodaf/tables/**"; }
            @Code { glob = "src/dodaf/render.ts"; }
            in item elementFacts : ElementFacts;
        }
        #SystemFunction action def WriteDodafDocument {
            doc /* Write the document file from the rendered sections, replace only the sections of a refresh and drop images that no section uses. */
            @Code { glob = "src/dodaf/document.ts"; }
        }
        #SystemFunction action def WriteDodafFiles {
            doc /* Read and write the workspace files of the generator and refuse paths outside the workspace folders. */
            @Code { glob = "src/dodaf/workspace-files.ts"; }
        }
        #SystemFunction action def AddDodafLibrary {
            doc /* Copy the DoDAF annotation library into the workspace or the chosen project without replacing an existing copy (Add DoDAF Library). */
            @Code { glob = "src/dodaf/commands.ts"; }
            @Code { glob = "resources/dodaf/**"; }
        }
        #SystemFunction action def AddNasaSeLibrary {
            doc /* Copy the NASA SE requirements library into the workspace or the chosen project without replacing an existing copy (Add NASA SE Library). */
            @Code { glob = "src/dodaf/commands.ts"; }
            @Code { glob = "resources/nasa-se/**"; }
        }
    }

    package Format {
        doc /* Functions of SharedFormat: the diagram file format. */
        #SystemFunction action def ParseDiagramDocument {
            doc /* Read a diagram file into a validated document and list its problems; a version 2 file is refused with the message to write version 1 again with sysml diagram migrate. */
            @Code { glob = "src/shared/diagram-format.ts"; }
            out item diagramFileData : DiagramFileData;
        }
        #SystemFunction action def SerialiseDiagramDocument {
            doc /* Write a diagram document in the canonical layout, so that equal documents give equal text. */
            @Code { glob = "src/shared/diagram-format.ts"; }
            out item diagramFileData : DiagramFileData;
        }
        #SystemFunction action def ResolveLayoutGroups {
            doc /* Read the layout groups of a diagram, resolve their members and report groups that name nothing. */
            @Code { glob = "src/shared/diagram-groups.ts"; }
        }
        #SystemFunction action def KeyElementReferences {
            doc /* Make stable keys for the element references and line ends of a diagram, and say which declarations nest into each other. */
            @Code { glob = "src/shared/reference-key.ts"; }
            @Code { glob = "src/shared/nest-family.ts"; }
        }
        #SystemFunction action def ParseShorthandLabel {
            doc /* Read a label such as name : Type [1..*] as its parts. */
            @Code { glob = "src/shared/shorthand-parse.ts"; }
        }
        #SystemFunction action def EscapeDocTerminator {
            doc /* Escape and unescape the comment terminator inside documentation text. */
            @Code { glob = "src/shared/terminator.ts"; }
        }
    }

    package Reader {
        doc /* Functions of ModelReader: reading the element model. */
        #SystemFunction action def ReadElementModel {
            doc /* Define the elements and the reader that gives access to the documents of a project, with the project of a file, the home element of a name and the read-only library test. */
            @Code { glob = "src/shared/model/types.ts"; }
            @Code { glob = "src/shared/model/reader.ts"; }
            @Code { glob = "src/shared/model/library-uri.ts"; }
            out item elementFacts : ElementFacts;
        }
        #SystemFunction action def ListInheritedFeatures {
            doc /* List the features a usage or definition inherits through typing and specialization. */
            @Code { glob = "src/shared/model/inherited.ts"; }
            out item elementFacts : ElementFacts;
        }
        #SystemFunction action def AnalyseBehaviour {
            doc /* Read successions, flows, succession flows, control nodes, state machines with their transitions and actions, and interactions with their messages and time order from the source text. A flow end that goes through the parts which perform the steps (from user.press to host.save), or through a part to a step declared in its definition, is that step, and a message between the steps of an action is read as a flow between them. */
            @Code { glob = "src/shared/model/behavior.ts"; symbol = "analyze"; }
            @Code { glob = "src/shared/model/behavior.ts"; symbol = "interactionOf"; }
            @Code { glob = "src/shared/model/behavior.ts"; symbol = "stateActions"; }
            out item elementFacts : ElementFacts;
        }
        #SystemFunction action def ReadVariability {
            doc /* Read variation points and variants from the declaration, which the parsed model does not keep. */
            @Code { glob = "src/shared/model/variability.ts"; }
        }
        #SystemFunction action def SplitNames {
            doc /* Cut source text into tokens, quote and unquote names, split qualified names and hold the reserved words of the language. */
            @Code { glob = "src/shared/model/tokenizer.ts"; }
            @Code { glob = "src/shared/model/names.ts"; }
            @Code { glob = "src/shared/model/keywords.ts"; }
        }
    }

    package Support {
        doc /* Functions of EditSupport: plan data and the checks made before the server is asked. */
        #SystemFunction action def DetectStalePlan {
            doc /* Say whether the text that a plan was made from is still the text of the file, by length and hash. */
            @Code { glob = "src/shared/edit/hash.ts"; }
            @Code { glob = "src/shared/edit/types.ts"; }
            in item serverEditPlan : ServerEditPlan;
        }
        #SystemFunction action def ApplyClientTextEdits {
            doc /* Apply non-overlapping text edits to a text and group edits by file. */
            @Code { glob = "src/shared/edit/text.ts"; }
        }
        #SystemFunction action def CheckRedefinition {
            doc /* Say why a usage cannot redefine a feature, including through a path of nested usages. */
            @Code { glob = "src/shared/edit/redefine.ts"; }
        }
        #SystemFunction action def CheckSpecialization {
            doc /* Say why one element cannot specialize, subset or include another. */
            @Code { glob = "src/shared/edit/specialize.ts"; }
            @Code { glob = "src/shared/edit/use-case.ts"; }
        }
        #SystemFunction action def CheckNameClash {
            doc /* Say whether a new name clashes with a member of the owner, and why an element cannot be copied into an owner. */
            @Code { glob = "src/shared/edit/insert.ts"; }
            @Code { glob = "src/shared/edit/duplicate.ts"; }
            @Code { glob = "src/shared/edit/guard.ts"; }
        }
        #SystemFunction action def LocateExpression {
            doc /* Find the text span of the value, constraint body or guard of an element and refuse text that is not an expression. */
            @Code { glob = "src/shared/edit/expression.ts"; }
        }
        #SystemFunction action def ListLegalRelationshipKinds {
            doc /* List the relationship kinds that can join two elements, with the reason for each that cannot. */
            @Code { glob = "src/shared/edit/relationship-kinds.ts"; }
        }
        #SystemFunction action def ListConversionTargets {
            doc /* List the kinds an element can be converted to and say whether it can have a direction. */
            @Code { glob = "src/shared/edit/repair.ts"; }
            @Code { glob = "src/shared/edit/direction.ts"; }
        }
        #SystemFunction action def DescribeDeleteImpact {
            doc /* Describe what a deletion would remove or break as text. */
            @Code { glob = "src/shared/edit/delete-impact.ts"; }
        }
    }
}

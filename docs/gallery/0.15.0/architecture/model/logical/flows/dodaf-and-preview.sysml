package FlowDodafAndPreview {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* The flows of DoDAF (add the library, tag, plan, generate) and of the Markdown preview of a diagram. */
    #OperationalActivity use case def AddDodafLibrary {
        doc /* The modeler adds the DoDAF annotation library to the workspace (SysML: Add DoDAF Library) so that elements can be tagged with the DoDAF stereotypes; a copy that is already there is left as it is. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : AddDodafLibraryFlow;
    }
    #UserFlow action def AddDodafLibraryFlow {
        doc /* The extension copies the library files into the workspace, or the chosen project, without replacing a copy; the server reads the new files so that completion and checks know the DoDAF names. */
        part modeler : Context::Modeler {
            perform action runAdd {
                doc /* The modeler runs SysML: Add DoDAF Library, and picks the project when there are several. */
            }
            perform action seeLibrary {
                doc /* The modeler sees the library files in the folder and the DoDAF names in completion; when the copy was already there, a message says so. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action addLibrary : FnExtensionHost::Generation::AddDodafLibrary {
                doc /* The extension copies the bundled DoDAF library into the workspace, or into the chosen project, without replacing an existing copy. */
            }
            perform action copyModel : FnExtensionHost::Mirror::MirrorServerModel {
                doc /* The extension takes the library into its copy of the model. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action takeFileEvent : FnLanguageServer::Serving::WatchWorkspaceFiles {
                doc /* The server takes the event for the new files. */
            }
            perform action announceModel : FnLanguageServer::Serving::AnnounceModelChange {
                doc /* The server tells the client which documents are new. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action readNewFiles : FnRustCore::Indexing::UpdateDocument {
                doc /* The core parses the new files and indexes their elements. */
            }
        }
        attribute copyIsMissing : Boolean;
        first start then modeler.runAdd;
        succession flow addCommand of ContextInterfaces::UserAction from modeler.runAdd to host.addLibrary {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first host.addLibrary then libraryIsThere;
        decide libraryIsThere;
        if copyIsMissing then server.takeFileEvent;
        else modeler.seeLibrary;
        flow alreadyThere of ContextInterfaces::ScreenUpdate from host.addLibrary to modeler.seeLibrary {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        flow fileEvent of InterfacesL1::LspMessage from host.addLibrary to server.takeFileEvent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow filesToRead of InterfacesL1::CoreRequest from server.takeFileEvent to core.readNewFiles {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow newFiles of InterfacesL1::CoreResult from core.readNewFiles to server.announceModel {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow modelChanged of InterfacesL1::LspReply from server.announceModel to host.copyModel {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow libraryFiles of ContextInterfaces::ScreenUpdate from host.copyModel to modeler.seeLibrary {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeLibrary then done;
    }
    #OperationalActivity use case def TagElementForDodaf {
        doc /* The modeler tags an element with a DoDAF stereotype by typing it in the text (for example #OperationalPerformer before a part), with the names from the DoDAF library offered in the completion list. The Properties panel does not write tags; an agent writes them with sysml_set_element_properties. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : TagElementForDodafFlow;
    }
    #UserFlow action def TagElementForDodafFlow {
        doc /* The completion list is built by the core from the library files; the tag is then text like any other, checked while typing; the plan of the views is a separate step (Plan Dodaf Views). */
        part modeler : Context::Modeler {
            perform action typeTag {
                doc /* The modeler types # or @ before a declaration to tag it, and the first letters of the name; Ctrl+Space also asks for the list, which # or @ alone does not open. */
            }
            perform action pickName {
                doc /* The modeler picks a name, or types it in full. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action askServer : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client sends the completion request with the position. */
            }
            perform action bringBack : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client hands the answer to VS Code. */
            }
        }
        part server : LanguageServerStructure::LanguageServer {
            perform action routeQuery : FnLanguageServer::Serving::AnswerLanguageQuery {
                doc /* The server finds the project and turns the position into a position in the text. */
            }
            perform action answerCompletion : FnLanguageServer::Serving::AnswerCompletion {
                doc /* The server turns the offered names into completion items and answers. */
            }
        }
        part core : RustCoreStructure::RustCore {
            perform action listNames : FnRustCore::Assistance::ProvideCompletion {
                doc /* The core offers the stereotype and annotation names that fit, among them those of the DoDAF library files. */
            }
        }
        first start then modeler.typeTag;
        succession flow tagStart of ContextInterfaces::UserAction from modeler.typeTag to host.askServer {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow request of InterfacesL1::LspMessage from host.askServer to server.routeQuery {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow completionRequest of InterfacesL1::CoreRequest from server.routeQuery to core.listNames {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow candidates of InterfacesL1::CoreResult from core.listNames to server.answerCompletion {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow completionAnswer of InterfacesL1::LspReply from server.answerCompletion to host.bringBack {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow names of ContextInterfaces::ScreenUpdate from host.bringBack to modeler.pickName {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.pickName then done;
    }
    #OperationalActivity use case def PlanDodafViews {
        doc /* An agent (or the modeler through the Generate command) asks which of the 17 DoDAF views the tags of the model fill and what is missing for the others, without generating anything. */
        subject editor : SystemStructure::SysMLEditor;
        actor agent : Context::AiAgent;
        actor modeler : Context::Modeler;
        perform action steps : PlanDodafViewsFlow;
    }
    #UserFlow action def PlanDodafViewsFlow {
        doc /* The tool call is routed to the editor, where the plan reads the tags, says which views can be made and reports the gaps; nothing is written. */
        part agent : Context::AiAgent {
            perform action askPlan {
                doc /* The agent calls sysml_dodaf_generate with plan: true (or runs sysml check --dodaf for the gaps only). */
            }
            perform action readPlan {
                doc /* The agent reads the views, the gaps and what to add, and tags more elements. */
            }
        }
        part router : McpServerStructure::ToolCallRouter {
            perform action routeCall : FnMcpServer::AgentHosting::RouteToolCall {
                doc /* The call is a live-session tool, so it stays in the extension. */
            }
        }
        part generate : ExtensionHostStructure::DodafGenerate {
            perform action serveTool : FnExtensionHost::Generation::ServeDodafGenerateTool {
                doc /* The extension runs the tool in plan-only mode. */
            }
            perform action report : FnExtensionHost::Generation::ServeDodafGenerateTool {
                doc /* The extension returns the plan as JSON. */
            }
        }
        part plan : ExtensionHostStructure::DodafPlan {
            perform action resolveTags : FnExtensionHost::Planning::ResolveDodafTags {
                doc /* The plan finds the elements that carry a DoDAF annotation. */
            }
            perform action planViews : FnExtensionHost::Planning::PlanDodafViews {
                doc /* The plan says which of the 17 views the tags fill. */
            }
            perform action checkGaps : FnExtensionHost::Planning::CheckDodafGaps {
                doc /* The plan reports missing documentation, measurable requirements and standards, empty views and weak flows. */
            }
        }
        first start then agent.askPlan;
        succession flow toolCall of InterfacesL1::ToolCall from agent.askPlan to router.routeCall {
            @Via { interfaceName = "agentToolHttp"; }
        }
        succession flow routedCall of InterfacesL1::ToolCall from router.routeCall to generate.serveTool {
            @Via { interfaceName = "agentToolHosting"; }
        }
        succession flow tagQuery of InnerExtensionHost::DodafRequest from generate.serveTool to plan.resolveTags {
            @Via { interfaceName = "dodafViewPlanning"; }
        }
        first plan.resolveTags then plan.planViews;
        first plan.planViews then plan.checkGaps;
        succession flow viewPlan of InnerExtensionHost::DodafViewPlan from plan.checkGaps to generate.report {
            @Via { interfaceName = "dodafViewPlanning"; }
        }
        succession flow toolResult of InterfacesL1::ToolResult from generate.report to agent.readPlan {
            @Via { interfaceName = "agentToolHttp"; }
        }
        first agent.readPlan then done;
    }
    #OperationalActivity use case def GenerateDodafDocument {
        doc /* The modeler generates the architecture description from a tagged model (SysML: Generate DoDAF Document): diagrams with their images, tables in Markdown and CSV, and one document file. Without the DoDAF library the editor offers to add it and, when the modeler agrees, runs the generation again at once. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : GenerateDodafDocumentFlow;
    }
    #UserFlow action def GenerateDodafDocumentFlow {
        doc /* The command asks for the root and the folder and routes the generate tool to its handler in the editor; the plan decides the views from the tags; the diagram service draws each diagram and its image through the page; then the tables and the document are written. */
        part modeler : Context::Modeler {
            perform action runCommand {
                doc /* The modeler runs Generate DoDAF Document and picks the architecture root and the output folder. */
            }
            perform action answerOffer {
                doc /* The modeler chooses Add DoDAF Library, or dismisses the message. */
            }
            perform action seeReport {
                doc /* The modeler sees the report with the files written and opens the document. */
            }
        }
        part generate : ExtensionHostStructure::DodafGenerate {
            perform action askAndCall : FnExtensionHost::Generation::RunGenerateCommand {
                doc /* The extension asks for the root and the folder and calls the generate tool. */
            }
            perform action serveTool : FnExtensionHost::Generation::ServeDodafGenerateTool {
                doc /* The extension runs the tool: generate, plan only, refresh diagrams or copy the library. */
            }
            perform action offerLibrary : FnExtensionHost::Generation::RunGenerateCommand {
                doc /* The library is missing: the extension shows the error with an Add DoDAF Library button. */
            }
            perform action addLibrary : FnExtensionHost::Generation::AddDodafLibrary {
                doc /* The extension copies the library into the workspace, and the command runs the tool again at once. */
            }
            perform action writeDocument : FnExtensionHost::Generation::GenerateDodafDocument {
                doc /* The extension builds the tables, writes the document and the tables as Markdown and CSV, drops images no section uses, and reports what was written, skipped or empty. */
            }
        }
        part router : McpServerStructure::ToolCallRouter {
            perform action routeCall : FnMcpServer::AgentHosting::RouteToolCall {
                doc /* The call is a live-session tool, so it stays in the extension. */
            }
        }
        part plan : ExtensionHostStructure::DodafPlan {
            perform action planViews : FnExtensionHost::Planning::PlanDodafViews {
                doc /* The plan says which views the tags fill, reports the gaps and decides which element and which content each diagram view is drawn from. */
            }
        }
        part images : ExtensionHostDiagramStructure::DiagramAgentService {
            perform action makeDiagrams : FnExtensionHostDiagram::Agent::CreateDiagramForAgent {
                doc /* The diagram service makes or reuses the diagram of each view and lays it out through the page. */
            }
            perform action renderImages : FnExtensionHostDiagram::Agent::RenderDiagramImage {
                doc /* The diagram service renders the image of each diagram through the page, one at a time. */
            }
        }
        attribute hasDodafLibrary : Boolean;
        attribute addChosen : Boolean;
        first start then modeler.runCommand;
        succession flow generateCommand of ContextInterfaces::UserAction from modeler.runCommand to generate.askAndCall {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow toolCall of InterfacesL1::ToolCall from generate.askAndCall to router.routeCall {
            @Via { interfaceName = "agentToolHosting"; }
        }
        succession flow generateCall of InterfacesL1::ToolCall from router.routeCall to generate.serveTool {
            @Via { interfaceName = "agentToolHosting"; }
        }
        first generate.serveTool then libraryPresent;
        decide libraryPresent;
        if hasDodafLibrary then plan.planViews;
        else generate.offerLibrary;
        succession flow missingLibrary of ContextInterfaces::ScreenUpdate from generate.offerLibrary to modeler.answerOffer {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.answerOffer then offerAnswer;
        decide offerAnswer;
        if addChosen then generate.addLibrary;
        else done;
        flow add of ContextInterfaces::UserAction from modeler.answerOffer to generate.addLibrary {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow runAgain of InterfacesL1::ToolCall from generate.addLibrary to router.routeCall {
            @Via { interfaceName = "agentToolHosting"; }
        }
        flow viewPlan of InnerExtensionHost::DodafViewPlan from generate.serveTool to plan.planViews {
            @Via { interfaceName = "dodafViewPlanning"; }
        }
        succession flow diagramRequest of InnerExtensionHost::DiagramContentRequest from plan.planViews to images.makeDiagrams {
            @Via { interfaceName = "dodafDiagramBuilding"; }
        }
        first images.makeDiagrams then images.renderImages;
        succession flow builtDiagrams of InnerExtensionHost::BuiltDiagram from images.renderImages to generate.writeDocument {
            @Via { interfaceName = "dodafDiagramBuilding"; }
        }
        succession flow report of ContextInterfaces::ScreenUpdate from generate.writeDocument to modeler.seeReport {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeReport then done;
    }
    #OperationalActivity use case def PreviewDiagramInMarkdown {
        doc /* The modeler writes a link to a .sysmld file in a Markdown file and sees the diagram, read-only and drawn from the current model, in the Markdown preview. A link that cannot be resolved shows its reason in place of the drawing. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : PreviewDiagramInMarkdownFlow;
    }
    #UserFlow action def PreviewDiagramInMarkdownFlow {
        doc /* The preview plugin keeps the link and adds a placeholder; the extension side resolves the diagram against the model like the diagram editor; the preview script lays the diagram out and draws it with the code of the diagram page. */
        part modeler : Context::Modeler {
            perform action openPreview {
                doc /* The modeler opens the Markdown preview of a file that links to a .sysmld diagram. */
            }
            perform action seePreview {
                doc /* The modeler sees the drawing with its text summary, or the text that says why the diagram is not shown. */
            }
        }
        part preview : MarkdownPreviewStructure::MarkdownPreview {
            perform action markLink : FnMarkdownPreview::Plugin::MarkLinkedDiagrams {
                doc /* The plugin keeps the link to the diagram file and adds a placeholder after it, that carries the resolved diagram or the reason there is none. */
            }
            perform action resolveLink : FnMarkdownPreview::Resolve::ResolveLinkedDiagram {
                doc /* The preview reads the linked file, checks it lies inside the workspace and resolves it against the model. */
            }
            perform action keepResolved : FnMarkdownPreview::Resolve::KeepResolvedDiagrams {
                doc /* The preview asks its cache first and reuses the resolved diagram until its file or the model changes. */
            }
            perform action drawPreview : FnMarkdownPreview::Script::DrawPreviewDiagrams {
                doc /* The preview script draws each placeholder, one pass at a time. */
            }
            perform action listAsText : FnMarkdownPreview::Script::ListPreviewDiagramAsText {
                doc /* The preview adds a text summary under the drawing for readers who cannot see it. */
            }
        }
        part host : ExtensionHostStructure::ExtensionHost {
            perform action buildView : FnExtensionHostDiagram::ViewModel::BuildViewModel {
                doc /* The extension gives the view model of the diagram as the diagram editor would. */
            }
        }
        part page : DiagramWebviewStructure::DiagramWebview {
            perform action layOutNodes : FnDiagramWebview::Placement::LayoutDiagramNodes {
                doc /* The page code places the nodes that have no stored position. */
            }
            perform action drawNodes : FnDiagramWebview::Drawing::DrawDiagram {
                doc /* The page code draws the nodes and lines as a picture. */
            }
        }
        attribute fileIsInWorkspace : Boolean;
        first start then modeler.openPreview;
        succession flow previewCommand of ContextInterfaces::UserAction from modeler.openPreview to preview.markLink {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first preview.markLink then preview.keepResolved;
        first preview.keepResolved then preview.resolveLink;
        first preview.resolveLink then linkResolves;
        decide linkResolves;
        if fileIsInWorkspace then host.buildView;
        else modeler.seePreview;
        flow reason of ContextInterfaces::ScreenUpdate from preview.resolveLink to modeler.seePreview {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        flow diagramLink of InterfacesL1::DiagramLink from preview.resolveLink to host.buildView {
            @Via { interfaceName = "previewDiagramResolution"; }
        }
        succession flow resolvedDiagram of InterfacesL1::ResolvedDiagram from host.buildView to preview.drawPreview {
            @Via { interfaceName = "previewDiagramResolution"; }
        }
        succession flow viewModel of InterfacesL1::DiagramToDraw from preview.drawPreview to page.layOutNodes {
            @Via { interfaceName = "previewDrawing"; }
        }
        first page.layOutNodes then page.drawNodes;
        succession flow drawnDiagram of InterfacesL1::DrawnDiagram from page.drawNodes to preview.listAsText {
            @Via { interfaceName = "previewDrawing"; }
        }
        succession flow picture of ContextInterfaces::ScreenUpdate from preview.listAsText to modeler.seePreview {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seePreview then done;
    }
}

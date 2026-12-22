package FlowDodafAndPreview {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* The flows of DoDAF (add the library, tag, generate the document) and of the Markdown preview of a diagram. */
    #OperationalActivity use case def AddDodafLibrary {
        doc /* The modeler adds the DoDAF annotation library to the workspace (SysML: Add DoDAF Library) so that elements can be tagged with the DoDAF stereotypes. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : AddDodafLibraryFlow;
    }
    #UserFlow action def AddDodafLibraryFlow {
        doc /* The extension copies the library files into the workspace without replacing a copy that is there, and the server reads the new files so that the tags can be written and checked. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action addLibrary : FnExtensionHost::Generation::AddDodafLibrary {
                doc /* The extension copies the bundled DoDAF library into the workspace, or into the chosen project, without replacing an existing copy. */
            }
            perform action writeFiles : FnExtensionHost::Generation::WriteDodafFiles {
                doc /* The extension writes the files and refuses paths outside the workspace folders. */
            }
            perform action copyModel : FnExtensionHost::Mirror::MirrorServerModel {
                doc /* The extension takes the library into its copy of the model, so that completion and the tree know the DoDAF names. */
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
        first start then host.addLibrary;
        first host.addLibrary then libraryIsThere;
        decide libraryIsThere;
        if copyIsMissing then host.writeFiles;
        else done;
        flow fileEvent of InterfacesL1::LspMessage from host.writeFiles to server.takeFileEvent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow filesToRead of InterfacesL1::CoreRequest from server.takeFileEvent to core.readNewFiles {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow newFiles of InterfacesL1::CoreResult from core.readNewFiles to server.announceModel {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow modelChanged of InterfacesL1::LspReply from server.announceModel to host.copyModel {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.copyModel then done;
    }
    #OperationalActivity use case def TagElementForDodaf {
        doc /* The modeler tags an element with a DoDAF stereotype in the Properties panel, or by typing it in the text, and sees at once which of the 17 views the model can now produce. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : TagElementForDodafFlow;
    }
    #UserFlow action def TagElementForDodafFlow {
        doc /* The extension has the model service write the tag, the server and the core plan it as text that is saved at once, and the DoDAF plan reads the tags again and lists what is still missing. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action applyEdit : FnExtensionHost::Properties::ApplyPropertiesEdit {
                doc /* The extension checks that the edit is for the element still shown and hands it to the model service. */
            }
            perform action changeProperties : FnExtensionHost::Editing::ChangeElementProperties {
                doc /* The model service changes the element, here by adding the tag. */
            }
            perform action askPlan : FnExtensionHost::Editing::ApplyModelEdit {
                doc /* The extension asks the server for the plan. */
            }
            perform action saveText : FnExtensionHost::Applying::ApplyPlanToWorkspace {
                doc /* The extension applies the plan and saves the file. */
            }
            perform action resolveTags : FnExtensionHost::Planning::ResolveDodafTags {
                doc /* The DoDAF plan finds the elements that carry a DoDAF annotation. */
            }
            perform action planViews : FnExtensionHost::Planning::PlanDodafViews {
                doc /* The plan says which of the 17 views the tags fill and what is missing for the others. */
            }
            perform action checkGaps : FnExtensionHost::Planning::CheckDodafGaps {
                doc /* The plan reports missing documentation, measurable requirements and standards, and weak flows. */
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
            perform action planTagging : FnRustCoreEdit::Relationships::PlanTagging {
                doc /* The core adds the tag or annotation with its values to the declaration. */
            }
        }
        first start then host.applyEdit;
        first host.applyEdit then host.changeProperties;
        first host.changeProperties then host.askPlan;
        flow editIntent of InterfacesL1::LspMessage from host.askPlan to server.takeIntent {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow operation of InterfacesL1::CoreRequest from server.takeIntent to core.planTagging {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow plan of InterfacesL1::CoreResult from core.planTagging to server.sendPlan {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow planAnswer of InterfacesL1::LspReply from server.sendPlan to host.saveText {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first host.saveText then host.resolveTags;
        first host.resolveTags then host.planViews;
        first host.planViews then host.checkGaps;
        first host.checkGaps then done;
    }
    #OperationalActivity use case def GenerateDodafDocument {
        doc /* The modeler generates the architecture description from a tagged model (SysML: Generate DoDAF Document): diagrams with their images, tables in Markdown and CSV, and one document file. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        actor agent : Context::AiAgent;
        perform action steps : GenerateDodafDocumentFlow;
    }
    #UserFlow action def GenerateDodafDocumentFlow {
        doc /* The extension asks for the root and the folder, routes the generate tool to its handler in the editor, plans the views from the tags, draws the diagrams, builds the tables and writes the document; a missing library is offered to be added. */
        part host : ExtensionHostStructure::ExtensionHost {
            perform action runCommand : FnExtensionHost::Generation::RunGenerateCommand {
                doc /* The extension asks for the architecture root and the output folder and calls the generate tool. */
            }
            perform action serveTool : FnExtensionHost::Generation::ServeDodafGenerateTool {
                doc /* The extension runs the tool: generate, plan only, refresh diagrams or copy the library. */
            }
            perform action addLibrary : FnExtensionHost::Generation::AddDodafLibrary {
                doc /* The library is missing: the extension offers to add it and stops, so that the modeler tags the model and runs the command again. */
            }
            perform action planViews : FnExtensionHost::Planning::PlanDodafViews {
                doc /* The plan says which views the tags fill. */
            }
            perform action checkGaps : FnExtensionHost::Planning::CheckDodafGaps {
                doc /* The plan reports what is missing for the other views. */
            }
            perform action chooseBuilds : FnExtensionHost::Planning::ChooseDiagramBuilds {
                doc /* The plan decides which element and which content each diagram view is drawn from. */
            }
            perform action drawImages : FnCompositeDodafAndPreview::DrawViewImagesDetail {
                doc /* The extension makes each diagram and its image. */
            }
            perform action buildTables : FnExtensionHost::Generation::BuildDodafTableViews {
                doc /* The extension builds the table views from the model and writes Markdown tables and CSV. */
            }
            perform action writeDocument : FnExtensionHost::Generation::WriteDodafDocument {
                doc /* The extension writes the document from the sections and drops images no section uses. */
            }
            perform action showReport : FnExtensionHost::Generation::RunGenerateCommand {
                doc /* The extension shows what was written, skipped or empty. */
            }
        }
        part mcp : McpServerStructure::McpServer {
            perform action routeCall : FnMcpServer::AgentHosting::RouteToolCall {
                doc /* The tool call is a live-session tool, so it stays in the extension. */
            }
        }
        attribute hasDodafLibrary : Boolean;
        first start then host.runCommand;
        flow toolCall of InterfacesL1::ToolCall from host.runCommand to mcp.routeCall {
            @Via { interfaceName = "agentToolHosting"; }
        }
        flow generateCall of InterfacesL1::ToolCall from mcp.routeCall to host.serveTool {
            @Via { interfaceName = "agentToolHosting"; }
        }
        first host.serveTool then libraryPresent;
        decide libraryPresent;
        if hasDodafLibrary then host.planViews;
        else host.addLibrary;
        first host.addLibrary then done;
        first host.planViews then host.checkGaps;
        first host.checkGaps then host.chooseBuilds;
        first host.chooseBuilds then host.drawImages;
        first host.drawImages then host.buildTables;
        first host.buildTables then host.writeDocument;
        first host.writeDocument then host.showReport;
        first host.showReport then done;
    }
    #OperationalActivity use case def PreviewDiagramInMarkdown {
        doc /* The modeler writes a link to a .sysmld file in a Markdown file and sees the diagram, read-only and drawn from the current model, in the Markdown preview. */
        subject editor : SystemStructure::SysMLEditor;
        actor modeler : Context::Modeler;
        perform action steps : PreviewDiagramInMarkdownFlow;
    }
    #UserFlow action def PreviewDiagramInMarkdownFlow {
        doc /* The preview plugin keeps the link and adds a placeholder; the extension side resolves the diagram against the model like the diagram editor; the preview script lays the diagram out and draws it with the code of the diagram page. */
        part preview : MarkdownPreviewStructure::MarkdownPreview {
            perform action markLink : FnMarkdownPreview::Plugin::MarkLinkedDiagrams {
                doc /* The plugin keeps the link to the diagram file and adds a placeholder after it. */
            }
            perform action resolveLink : FnMarkdownPreview::Resolve::ResolveLinkedDiagram {
                doc /* The preview reads the linked file, checks it lies inside the workspace and resolves it against the model. */
            }
            perform action keepResolved : FnMarkdownPreview::Resolve::KeepResolvedDiagrams {
                doc /* The preview reuses the resolved diagram until its file or the model changes. */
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
        first start then preview.markLink;
        first preview.markLink then preview.resolveLink;
        first preview.resolveLink then linkResolves;
        decide linkResolves;
        if fileIsInWorkspace then host.buildView;
        else done;
        flow diagramLink of InterfacesL1::DiagramLink from preview.resolveLink to host.buildView {
            @Via { interfaceName = "previewDiagramResolution"; }
        }
        flow resolvedDiagram of InterfacesL1::ResolvedDiagram from host.buildView to preview.keepResolved {
            @Via { interfaceName = "previewDiagramResolution"; }
        }
        first preview.keepResolved then preview.drawPreview;
        flow viewModel of InterfacesL1::DiagramToDraw from preview.drawPreview to page.layOutNodes {
            @Via { interfaceName = "previewDrawing"; }
        }
        first page.layOutNodes then page.drawNodes;
        flow drawnDiagram of InterfacesL1::DrawnDiagram from page.drawNodes to preview.listAsText {
            @Via { interfaceName = "previewDrawing"; }
        }
        first preview.listAsText then done;
    }
}
package FnCompositeDodafAndPreview {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    doc /* Composite functions: a step of a flow that is told on a second level, with its own lanes and steps. */
    #SystemFunction action def DrawViewImagesDetail {
        doc /* Make the picture of each DoDAF diagram view: create or reuse the diagram of the view, fill it from the model, lay it out and render its image; the layout and the image come from the diagram page. */
        part agentService : ExtensionHostDiagramStructure::DiagramAgentService {
            perform action createDiagram : FnExtensionHostDiagram::Agent::CreateDiagramForAgent {
                doc /* Make a diagram file for the root element and the kind of the view. */
            }
            perform action layOutDiagram : FnExtensionHostDiagram::Agent::LayoutDiagramForAgent {
                doc /* Lay the diagram out through the page and say how readable it is. */
            }
            perform action renderImage : FnExtensionHostDiagram::Agent::RenderDiagramImage {
                doc /* Render the image of the diagram through the page, one at a time and within a size cap. */
            }
        }
        part diagramState : ExtensionHostDiagramStructure::DiagramState {
            perform action fillDiagram : FnExtensionHostDiagram::State::CreateDiagramFromModel {
                doc /* Build the diagram document with the elements and lines of the view. */
            }
        }
        flow rootAndKind of InnerExtensionHostDiagram::DiagramSnapshot from agentService.createDiagram to diagramState.fillDiagram {
            @Via { interfaceName = "agentStateCalls"; }
        }
        flow content of InnerExtensionHostDiagram::DiagramSnapshot from diagramState.fillDiagram to agentService.layOutDiagram {
            @Via { interfaceName = "agentStateCalls"; }
        }
        first agentService.layOutDiagram then agentService.renderImage;
    }
}

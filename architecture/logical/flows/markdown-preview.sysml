/* User flow: Markdown preview of a diagram. */
package FlowMarkdownPreview {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: see a diagram inside the Markdown preview.
        Traced through src/markdown/plugin.ts (the markdown-it plugin: a link to a .sysmld file keeps its link and gets a placeholder carrying the resolved view model), resolve.ts (resolveLinkedDiagram: reads the diagram file and resolves its references against the model), preview.ts (MarkdownPreview: extendMarkdownIt, refresh) and src/webview/markdown/preview.ts (draws the placeholder with the diagram webview's layout and SVG code: layoutDiagram, buildSvg).
        The preview never writes: it reads the diagram file and the model only. VS Code's built-in Markdown preview calls extendMarkdownIt (contributed as markdown.markdownItPlugins) when it renders a file, and loads dist/webview/markdown-preview.js (markdown.previewScripts) into the preview. A change of the model or of a .sysmld file refreshes the open preview through the command markdown.preview.refresh, debounced, and only when a drawn link would draw differently. Layout runs in the preview script, in the browser sandbox, not in the extension host. */

    #Capability use case def PreviewDiagramInMarkdown {
        doc /* The modeler links a diagram file from a Markdown file and sees it drawn in the Markdown preview. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        objective { doc /* The preview shows the current diagram, drawn from the current model, and stays in step with changes. */ }
    }

    part def PreviewDiagramInMarkdownFlow {
        doc /* Action flow and sequence view of PreviewDiagramInMarkdown. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Markdown preview of a diagram"; }

        part person : Modeler;
        part vscode : VsCode;
        part files : WorkspaceFiles;
        part plugin : MarkdownPlugin {
            doc /* The plugin and the resolver run in the extension host while VS Code renders the Markdown. */
            perform action stepPreview : PreviewMarkdownDiagram;
            perform action stepDecorate : DecorateDiagramLinks;
            perform action stepRefresh : PreviewMarkdownDiagram;
        }
        part linkResolver : StructureMarkdownPreview::DiagramLinkResolver {
            doc /* Reads the linked .sysmld file and resolves it against the model mirror (ServerIndex with sysml.core rust) into a view model; read-only (src/markdown/resolve.ts). */
            perform action stepResolve : ResolveLinkedDiagram;
        }
        part webview : MarkdownWebview { perform action stepDrawPreview : RenderMarkdownDiagram; }
        part layout : DiagramLayoutEngine { perform action stepLayout : LayOutDiagram; }
        part renderer : DiagramRenderer { perform action stepDraw : RenderDiagram; }


        interface modelerUi : UiLink connect person.ui to vscode.ui;
        interface pluginApi : VsCodeApiLink connect plugin.vscodeApi to vscode.api;

        first plugin.stepPreview then plugin.stepDecorate;
        first plugin.stepDecorate then linkResolver.stepResolve;
        first linkResolver.stepResolve then webview.stepDrawPreview;
        first webview.stepDrawPreview then layout.stepLayout;
        first layout.stepLayout then renderer.stepDraw;
        first renderer.stepDraw then plugin.stepRefresh;

        /* Wire names: extendMarkdownIt, read of the .sysmld file, HTML placeholder with data-sysml-vm, markdown.preview.refresh. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgOpenPreview of UserGesture from person to vscode;
        message msgRenderMarkdown of MarkdownDocument from vscode to plugin.stepPreview;
        message msgDecorateLinks of MarkdownDocument from plugin.stepPreview to plugin.stepDecorate;
        message msgResolveLink of DiagramLink from plugin.stepDecorate to linkResolver.stepResolve;
        message msgReadDiagram of SysMLEditorFormats::SysmldDiagramFile from files to linkResolver.stepResolve;
        message msgViewModel of DiagramViewModel from linkResolver.stepResolve to plugin.stepDecorate;
        message msgPlaceholder of SysMLEditorWebview::MarkdownDiagramPlaceholder from plugin.stepDecorate to webview.stepDrawPreview;
        message msgLayoutRequest of DiagramViewModel from webview.stepDrawPreview to layout.stepLayout;
        message msgScene of DiagramScene from layout.stepLayout to renderer.stepDraw;
        message msgDrawn of SysMLEditorWebview::MarkdownDrawnReport from renderer.stepDraw to plugin.stepRefresh;
        message msgRefreshCommand of VsCodeCommandCall from plugin.stepRefresh to vscode;

        first msgOpenPreview then msgRenderMarkdown;
        first msgRenderMarkdown then msgDecorateLinks;
        first msgDecorateLinks then msgResolveLink;
        first msgResolveLink then msgReadDiagram;
        first msgReadDiagram then msgViewModel;
        first msgViewModel then msgPlaceholder;
        first msgPlaceholder then msgLayoutRequest;
        first msgLayoutRequest then msgScene;
        first msgScene then msgDrawn;
        first msgDrawn then msgRefreshCommand;
    }
}

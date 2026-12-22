package MarkdownPreviewStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerMarkdownPreview::*;
    private import FnMarkdownPreview::*;
    doc /* The parts of MarkdownPreview: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def MarkdownPreview {
        doc /* The Markdown preview support: a markdown-it plugin turns links to .sysmld diagrams into read-only drawings in the VS Code Markdown preview, laid out and drawn with the same code as the diagram page. */
        part extensionSide : PreviewExtensionSide;
        part previewPage : PreviewPage;
        port previewDiagramResolution : PreviewDiagramResolutionPort;
        port viewerPreviewResolution : ~ViewerPreviewResolutionPort;
        port previewDrawing : PreviewDrawingPort;
        port previewPageBundle : ~PreviewPageBundlePort;
        port markdownPreviewApi : MarkdownPreviewApiPort;
        bind previewDiagramResolution = extensionSide.previewDiagramResolution;
        bind viewerPreviewResolution = extensionSide.viewerPreviewResolution;
        bind previewDrawing = previewPage.previewDrawing;
        bind previewPageBundle = previewPage.previewPageBundle;
        bind markdownPreviewApi = extensionSide.markdownPreviewApi;
        interface diagramPlaceholders : DiagramPlaceholders connect extensionSide.diagramPlaceholders to previewPage.diagramPlaceholders;
    }

    #Component part def PreviewExtensionSide {
        doc /* The extension side of the preview: the plugin that marks diagram links and the code that resolves them against the model. */
        part previewPlugin : PreviewPlugin;
        part previewResolve : PreviewResolve;
        port previewDiagramResolution : PreviewDiagramResolutionPort;
        port viewerPreviewResolution : ~ViewerPreviewResolutionPort;
        port markdownPreviewApi : MarkdownPreviewApiPort;
        port diagramPlaceholders : DiagramPlaceholdersPort;
        bind previewDiagramResolution = previewResolve.previewDiagramResolution;
        bind viewerPreviewResolution = previewResolve.viewerPreviewResolution;
        bind markdownPreviewApi = previewPlugin.markdownPreviewApi;
        bind diagramPlaceholders = previewPlugin.diagramPlaceholders;
        interface diagramLinkResolution : DiagramLinkResolution connect previewPlugin.diagramLinkResolution to previewResolve.diagramLinkResolution;
    }

    #Leaf part def PreviewPlugin {
        doc /* The markdown-it plugin and the preview glue: it keeps a link to a diagram file and adds a placeholder after it, and draws the preview again when a diagram or the model changes. */
        @Owns { glob = "src/markdown/{plugin,preview}.ts"; }
        port markdownPreviewApi : MarkdownPreviewApiPort;
        port diagramPlaceholders : DiagramPlaceholdersPort;
        port diagramLinkResolution : DiagramLinkResolutionPort;
        perform action markLinkedDiagrams : Plugin::MarkLinkedDiagrams;
        perform action refreshDiagramPreview : Plugin::RefreshDiagramPreview;
    }

    #Leaf part def PreviewResolve {
        doc /* Reads a linked diagram file and resolves it against the workspace model like the diagram editor; it is also used by the gallery scripts. */
        @Owns { glob = "src/markdown/resolve.ts"; }
        port previewDiagramResolution : PreviewDiagramResolutionPort;
        port viewerPreviewResolution : ~ViewerPreviewResolutionPort;
        port diagramLinkResolution : ~DiagramLinkResolutionPort;
        perform action resolveLinkedDiagram : Resolve::ResolveLinkedDiagram;
        perform action keepResolvedDiagrams : Resolve::KeepResolvedDiagrams;
    }

    #Component part def PreviewPage {
        doc /* The script that runs inside the preview page. */
        part previewScript : PreviewScript;
        port previewDrawing : PreviewDrawingPort;
        port previewPageBundle : ~PreviewPageBundlePort;
        port diagramPlaceholders : ~DiagramPlaceholdersPort;
        bind previewDrawing = previewScript.previewDrawing;
        bind previewPageBundle = previewScript.previewPageBundle;
        bind diagramPlaceholders = previewScript.diagramPlaceholders;
    }

    #Leaf part def PreviewScript {
        doc /* Draws each placeholder read-only, one pass at a time, with the diagram page's layout and drawing code, and adds a text summary under each drawing. */
        @Owns { glob = "src/webview/markdown/**"; }
        port previewDrawing : PreviewDrawingPort;
        port previewPageBundle : ~PreviewPageBundlePort;
        port diagramPlaceholders : ~DiagramPlaceholdersPort;
        perform action drawPreviewDiagrams : Script::DrawPreviewDiagrams;
        perform action listPreviewDiagramAsText : Script::ListPreviewDiagramAsText;
        perform action drawOnePassAtATime : Script::DrawOnePassAtATime;
    }
}

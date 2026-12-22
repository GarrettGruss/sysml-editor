package MarkdownPreviewStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnMarkdownPreview::*;
    doc /* The parts of MarkdownPreview: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def MarkdownPreview {
        doc /* The Markdown preview support: a markdown-it plugin turns links to .sysmld diagrams into live, read-only drawings in the VS Code Markdown preview, with the same layout and drawing code as the diagram page. */
        part host : Host;
        part previewPage : PreviewPage;
        port previewDiagramResolution : PreviewDiagramResolutionPort;
        port viewerPreviewResolution : ~ViewerPreviewResolutionPort;
        port previewDrawing : PreviewDrawingPort;
        port previewPageBundle : ~PreviewPageBundlePort;
        port markdownPreviewApi : MarkdownPreviewApiPort;
    }

    #Component part def Host {
        doc /* The extension side of the preview. */
        part previewPlugin : PreviewPlugin;
        part previewResolve : PreviewResolve;
    }

    #Leaf part def PreviewPlugin {
        doc /* The markdown-it plugin and the preview glue: keeps a link to a diagram file and adds a placeholder after it, and refreshes the preview on change. */
        @Owns { glob = "src/markdown/{plugin,preview}.ts"; }
        perform action markLinkedDiagrams : Plugin::MarkLinkedDiagrams;
    }

    #Leaf part def PreviewResolve {
        doc /* Reads a linked diagram file and resolves it against the workspace model like the diagram editor. */
        @Owns { glob = "src/markdown/resolve.ts"; }
        perform action resolveLinkedDiagram : Resolve::ResolveLinkedDiagram;
    }

    #Component part def PreviewPage {
        doc /* The page script of the preview. */
        part previewScript : PreviewScript;
    }

    #Leaf part def PreviewScript {
        doc /* Draws each placeholder read-only, one run at a time, with the diagram page's layout and drawing code. */
        @Owns { glob = "src/webview/markdown/**"; }
        perform action drawPreviewDiagrams : Script::DrawPreviewDiagrams;
    }
}

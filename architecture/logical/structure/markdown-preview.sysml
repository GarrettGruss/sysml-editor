/* Structure of the MarkdownPreview: level 3 subcomponents, ports and their code. */
package StructureMarkdownPreview {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of MarkdownPreview and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- MarkdownPlugin ---- */
    #System part def LinkDecorator {
        doc /* The markdown-it plugin: a link to a .sysmld file keeps its link and gets a placeholder after it that carries the view model.
            Code: src/markdown/plugin.ts. */
        perform action decorate : DecorateDiagramLinks;
        port embed : EmbedPort;
        port fromDiagramLinkResolver : ~CallPort;
        port fromPreviewHost : ~CallPort;
        port toExtensionHost : CallPort;
    }
    #System part def DiagramLinkResolver {
        doc /* Resolves a diagram linked from a Markdown file: reads the file, resolves it against the model and builds its view model, read-only.
            Code: src/markdown/resolve.ts. */
        perform action resolve : ResolveLinkedDiagram;
        port fromPreviewHost : ~ModelPort;
        port toTypeScriptCore : ModelPort;
        port toExtensionHost : CallPort;
        port toLinkDecorator : CallPort;
    }
    #System part def PreviewHost {
        doc /* The glue to the VS Code Markdown preview: the markdown-it extension point and the refresh on change; it never writes.
            Code: src/markdown/preview.ts. */
        perform action preview : PreviewMarkdownDiagram;
        port toTypeScriptCore : ModelPort;
        port toDiagramLinkResolver : ModelPort;
        port toExtensionHost : CallPort;
        port toLinkDecorator : CallPort;
        port vscodeApi : VsCodeApiPort;
    }

}

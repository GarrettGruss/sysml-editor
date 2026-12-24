package ReqMarkdownPreview {
    private import Arch::*;
    requirement <'MDP'> MarkdownPreviewCapability {
        doc /* Diagrams in the Markdown preview: linked diagram blocks and inline error display. */
        @SpecRef { spec = "openspec/specs/markdown-preview/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'MDP-01'> LinkedDiagramsInTheMarkdownPreview {
            doc /* The Markdown preview SHALL draw a diagram linked as `[text](path.sysmld)` read-only, using the saved layout or an unsaved auto-layout, resolved against the workspace model. The link SHALL still open the diagram editor. The host SHALL send resolved data and SHALL NOT render. */
            @SpecRef { spec = "openspec/specs/markdown-preview/spec.md"; title = "Linked diagrams in the Markdown preview"; }
            @Status { value = "implemented"; }
            requirement <'MDP-01.1'> WorkingLink {
                doc /* WHEN a Markdown file links a valid `.sysmld` file and the preview opens THEN the diagram is drawn without palette or editing, and clicking the link opens the editor */
                @SpecRef { spec = "openspec/specs/markdown-preview/spec.md"; title = "Linked diagrams in the Markdown preview: Working link"; }
            }
            requirement <'MDP-01.2'> LiveUpdate {
                doc /* WHEN the model changes while the preview is open THEN the drawn diagram updates */
                @SpecRef { spec = "openspec/specs/markdown-preview/spec.md"; title = "Linked diagrams in the Markdown preview: Live update"; }
            }
        }
        requirement <'MDP-02'> PreviewErrorsAreInline {
            doc /* A missing file, parse failure or model error SHALL show a short inline message under the link, and the rest of the preview SHALL still render. */
            @SpecRef { spec = "openspec/specs/markdown-preview/spec.md"; title = "Preview errors are inline"; }
            @Status { value = "implemented"; }
            requirement <'MDP-02.1'> MissingFile {
                doc /* WHEN the link points to a file that does not exist THEN a message appears under the link and other content renders */
                @SpecRef { spec = "openspec/specs/markdown-preview/spec.md"; title = "Preview errors are inline: Missing file"; }
            }
        }
    }
    satisfy MarkdownPreviewCapability::LinkedDiagramsInTheMarkdownPreview by MarkdownPreviewStructure::PreviewPlugin;
    satisfy MarkdownPreviewCapability::LinkedDiagramsInTheMarkdownPreview by MarkdownPreviewStructure::PreviewResolve;
    satisfy MarkdownPreviewCapability::LinkedDiagramsInTheMarkdownPreview by MarkdownPreviewStructure::PreviewScript;
    satisfy MarkdownPreviewCapability::PreviewErrorsAreInline by MarkdownPreviewStructure::PreviewScript;
    satisfy MarkdownPreviewCapability::PreviewErrorsAreInline by MarkdownPreviewStructure::PreviewResolve;
    // derived from 2 of 2 requirements (leaves of MarkdownPreview satisfy them); not a judgement of its own
    satisfy MarkdownPreviewCapability by MarkdownPreviewStructure::MarkdownPreview;
}

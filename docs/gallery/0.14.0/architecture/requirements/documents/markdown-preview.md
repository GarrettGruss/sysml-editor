_Exported from package `ReqMarkdownPreview` on 2026-12-23T21:36:46Z. A snapshot: regenerate it to refresh._

# ReqMarkdownPreview <!-- qn: ReqMarkdownPreview -->

1 **MDP MarkdownPreviewCapability** (requirement) <!-- qn: ReqMarkdownPreview::MarkdownPreviewCapability -->

Diagrams in the Markdown preview: linked diagram blocks and inline error display.

- Satisfied by: MarkdownPreview

1.1 **MDP-01 LinkedDiagramsInTheMarkdownPreview** (requirement) <!-- qn: ReqMarkdownPreview::MarkdownPreviewCapability::LinkedDiagramsInTheMarkdownPreview -->

The Markdown preview SHALL draw a diagram linked as `[text](path.sysmld)` read-only, using the saved layout or an unsaved auto-layout, resolved against the workspace model. The link SHALL still open the diagram editor. The host SHALL send resolved data and SHALL NOT render.

- Satisfied by: PreviewPlugin, PreviewResolve, PreviewScript

1.1.1 **MDP-01.1 WorkingLink** (requirement) <!-- qn: ReqMarkdownPreview::MarkdownPreviewCapability::LinkedDiagramsInTheMarkdownPreview::WorkingLink -->

WHEN a Markdown file links a valid `.sysmld` file and the preview opens THEN the diagram is drawn without palette or editing, and clicking the link opens the editor

1.1.2 **MDP-01.2 LiveUpdate** (requirement) <!-- qn: ReqMarkdownPreview::MarkdownPreviewCapability::LinkedDiagramsInTheMarkdownPreview::LiveUpdate -->

WHEN the model changes while the preview is open THEN the drawn diagram updates

1.2 **MDP-02 PreviewErrorsAreInline** (requirement) <!-- qn: ReqMarkdownPreview::MarkdownPreviewCapability::PreviewErrorsAreInline -->

A missing file, parse failure or model error SHALL show a short inline message under the link, and the rest of the preview SHALL still render.

- Satisfied by: PreviewScript, PreviewResolve

1.2.1 **MDP-02.1 MissingFile** (requirement) <!-- qn: ReqMarkdownPreview::MarkdownPreviewCapability::PreviewErrorsAreInline::MissingFile -->

WHEN the link points to a file that does not exist THEN a message appears under the link and other content renders

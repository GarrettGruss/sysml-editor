# MarkdownPreview <!-- qn: SysMLEditorRequirements::MarkdownPreview -->

1 **MDP markdownPreviewCapability** (requirement) <!-- qn: SysMLEditorRequirements::MarkdownPreview::markdownPreviewCapability -->

Linked .sysmld diagrams drawn read-only in the VS Code Markdown preview. (The spec states "TBD - created by archiving change add-syson-parity"; this text is written from its requirements.)

1.1 **MDP-01 linkedDiagramsInTheMarkdownPreview** (requirement) <!-- qn: SysMLEditorRequirements::MarkdownPreview::markdownPreviewCapability::linkedDiagramsInTheMarkdownPreview -->

The Markdown preview SHALL draw a diagram linked as `[text](path.sysmld)` read-only, using the saved layout or an unsaved auto-layout, resolved against the workspace model. The link SHALL still open the diagram editor. The host SHALL send resolved data and SHALL NOT render.

- Satisfied by: linkDecorator, diagramLinkResolver, previewHost, webview

1.1.1 **MDP-01.1 workingLink** (requirement) <!-- qn: SysMLEditorRequirements::MarkdownPreview::markdownPreviewCapability::linkedDiagramsInTheMarkdownPreview::workingLink -->

WHEN a Markdown file links a valid `.sysmld` file and the preview opens THEN the diagram is drawn without palette or editing, and clicking the link opens the editor

1.1.2 **MDP-01.2 liveUpdate** (requirement) <!-- qn: SysMLEditorRequirements::MarkdownPreview::markdownPreviewCapability::linkedDiagramsInTheMarkdownPreview::liveUpdate -->

WHEN the model changes while the preview is open THEN the drawn diagram updates

1.2 **MDP-02 previewErrorsAreInline** (requirement) <!-- qn: SysMLEditorRequirements::MarkdownPreview::markdownPreviewCapability::previewErrorsAreInline -->

A missing file, parse failure or model error SHALL show a short inline message under the link, and the rest of the preview SHALL still render.

- Satisfied by: diagramLinkResolver, linkDecorator, webview

1.2.1 **MDP-02.1 missingFile** (requirement) <!-- qn: SysMLEditorRequirements::MarkdownPreview::markdownPreviewCapability::previewErrorsAreInline::missingFile -->

WHEN the link points to a file that does not exist THEN a message appears under the link and other content renders

Satisfaction: the components whose code implements each implemented requirement. Acceptance criteria are covered through their parent requirement.

MDP-01: src/markdown/plugin.ts finds .sysmld links, src/markdown/resolve.ts resolves them against the model with the saved layout or an auto-layout, src/markdown/preview.ts host, src/webview/markdown/preview.ts draws read-only

MDP-02: src/markdown/resolve.ts returns the "Diagram not shown" message, plugin.ts renders it as the sysml-diagram-error span under the link, src/webview/markdown/preview.ts shows draw errors inline


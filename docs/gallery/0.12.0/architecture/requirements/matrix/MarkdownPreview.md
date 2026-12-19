| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | MDP | markdownPreviewCapability | linkDecorator (via children); diagramLinkResolver (via children); previewHost (via children); webview (via children) [2 of 2 child requirements] |  |  | no verification |  |
| 1.1 | MDP-01 | linkedDiagramsInTheMarkdownPreview | linkDecorator; diagramLinkResolver; previewHost; webview |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | MDP-01.1 | workingLink | linkDecorator (via MDP-01 linkedDiagramsInTheMarkdownPreview); diagramLinkResolver (via MDP-01 linkedDiagramsInTheMarkdownPreview); previewHost (via MDP-01 linkedDiagramsInTheMarkdownPreview); webview (via MDP-01 linkedDiagramsInTheMarkdownPreview) |  |  | no verification | SpecStatus::implemented |
| 1.1.2 | MDP-01.2 | liveUpdate | linkDecorator (via MDP-01 linkedDiagramsInTheMarkdownPreview); diagramLinkResolver (via MDP-01 linkedDiagramsInTheMarkdownPreview); previewHost (via MDP-01 linkedDiagramsInTheMarkdownPreview); webview (via MDP-01 linkedDiagramsInTheMarkdownPreview) |  |  | no verification | SpecStatus::implemented |
| 1.2 | MDP-02 | previewErrorsAreInline | diagramLinkResolver; linkDecorator; webview |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | MDP-02.1 | missingFile | diagramLinkResolver (via MDP-02 previewErrorsAreInline); linkDecorator (via MDP-02 previewErrorsAreInline); webview (via MDP-02 previewErrorsAreInline) |  |  | no verification | SpecStatus::implemented |


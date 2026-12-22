package FnMarkdownPreview {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    doc /* The functions of MarkdownPreview, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Plugin {
        doc /* Functions of PreviewPlugin: finding diagram links in Markdown and keeping the preview current. */
        #SystemFunction action def MarkLinkedDiagrams {
            doc /* Keep the link to a .sysmld file and add a placeholder after it that carries the resolved diagram, or the reason there is none. */
            @Code { glob = "src/markdown/{plugin,preview}.ts"; }
            out item diagramLink : DiagramLink;
            in item resolvedDiagram : ResolvedDiagram;
        }
        #SystemFunction action def RefreshDiagramPreview {
            doc /* Draw the open preview again after a short pause when a diagram file changes, and when the model changes only if a drawn link would now look different. */
            @Code { glob = "src/markdown/preview.ts"; }
        }
    }

    package Resolve {
        doc /* Functions of PreviewResolve: turning a link into a diagram that can be drawn. */
        #SystemFunction action def ResolveLinkedDiagram {
            doc /* Read the linked file, check that it lies inside the workspace, resolve it against the model like the diagram editor and give the page what it needs to draw it. */
            @Code { glob = "src/markdown/resolve.ts"; }
            in item diagramLink : DiagramLink;
            out item resolvedDiagram : ResolvedDiagram;
        }
        #SystemFunction action def KeepResolvedDiagrams {
            doc /* Reuse a resolved diagram until its file or the model changes. */
            @Code { glob = "src/markdown/resolve.ts"; }
        }
    }

    package Script {
        doc /* Functions of PreviewScript: what runs inside the preview. */
        #SystemFunction action def DrawPreviewDiagrams {
            doc /* Lay out and draw every linked diagram in the preview as a picture, with the same layout and drawing code as the diagram page. */
            @Code { glob = "src/webview/markdown/preview.ts"; }
            in item resolvedDiagram : ResolvedDiagram;
            out item diagramViewModel : DiagramViewModel;
            in item drawnDiagram : DrawnDiagram;
        }
        #SystemFunction action def ListPreviewDiagramAsText {
            doc /* Put a closed text summary under each drawn diagram that lists its elements, lines and what is in them, for readers who cannot see the picture. */
            @Code { glob = "src/webview/markdown/preview.ts"; }
        }
        #SystemFunction action def DrawOnePassAtATime {
            doc /* Run one drawing pass at a time: a change that arrives during a pass starts one more pass after it, never a second pass beside it. */
            @Code { glob = "src/webview/markdown/serial.ts"; }
        }
    }
}

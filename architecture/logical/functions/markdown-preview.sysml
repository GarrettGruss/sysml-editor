package FnMarkdownPreview {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of MarkdownPreview, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Plugin {
        doc /* Functions of PreviewPlugin about plugin. */
        #SystemFunction action def MarkLinkedDiagrams {
            doc /* Keep the link to a .sysmld file and add a placeholder that carries the resolved diagram. */
        }
    }

    package Resolve {
        doc /* Functions of PreviewResolve about resolve. */
        #SystemFunction action def ResolveLinkedDiagram {
            doc /* Read the file and give the page what it needs to draw it. */
        }
    }

    package Script {
        doc /* Functions of PreviewScript about script. */
        #SystemFunction action def DrawPreviewDiagrams {
            doc /* Lay out and draw every linked diagram in the preview. */
        }
    }
}

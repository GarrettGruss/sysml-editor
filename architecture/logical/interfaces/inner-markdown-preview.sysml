package InnerMarkdownPreview {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces below MarkdownPreview: between the plugin and the resolver on the extension side, and between the extension side and the script that runs inside the preview. */

    port def DiagramLinkResolutionPort {
        doc /* The calling end of DiagramLinkResolution: the plugin sends a link to a diagram file and receives the resolved diagram or the reason there is none. */
        out item diagramLink : DiagramLink;
        in item resolvedDiagram : ResolvedDiagram;
    }
    interface def DiagramLinkResolution {
        doc /* The plugin asks the resolver to read a linked diagram file and resolve it against the model; the resolver reuses the plugin's link test and result shape. */
        end caller : DiagramLinkResolutionPort;
        end provider : ~DiagramLinkResolutionPort;
        flow of DiagramLink from caller.diagramLink to provider.diagramLink;
        flow of ResolvedDiagram from provider.resolvedDiagram to caller.resolvedDiagram;
    }

    port def DiagramPlaceholdersPort {
        doc /* The sending end of DiagramPlaceholders: the extension side writes the resolved diagram into the preview page. */
        out item resolvedDiagram : ResolvedDiagram;
    }
    interface def DiagramPlaceholders {
        doc /* The plugin puts each resolved diagram, or the reason it is missing, into the preview page as a placeholder element; the preview script finds the placeholders and draws them. There is no channel back. */
        @Protocol;
        end caller : DiagramPlaceholdersPort;
        end provider : ~DiagramPlaceholdersPort;
        flow of ResolvedDiagram from caller.resolvedDiagram to provider.resolvedDiagram;
    }
}

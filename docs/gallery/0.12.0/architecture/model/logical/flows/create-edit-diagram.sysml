/* User flow: create and edit a diagram (add, route, auto layout, style, save). */
package FlowCreateEditDiagram {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: create a diagram, add elements, route edges, auto layout, style and save.
        Traced through src/diagram/commands.ts (sysml.newDiagram, sysml.addToActiveDiagram, sysml.diagram.autoLayout), src/diagram/diagram-editor.ts (resolveCustomEditor, onMessage, userEdit, saveCustomDocument), src/diagram/session.ts (DiagramState) and src/webview/diagram.
        Layout and style edits live in memory: they dirty the diagram document (one undo step each) but never touch the model, and the file is written only by the user's save (CLAUDE.md: a model edit must not save them). Connecting two elements is a model edit, so it belongs to flow FlowEditModelFromDiagram, not to this one; the edge a connection draws is derived from the model. A new diagram has no file until the first save (it is "pending"). */

    #Capability use case def CreateAndEditDiagram {
        doc /* The modeler creates a diagram of a chosen kind, puts elements on it, arranges and styles it, and saves it as a .sysmld file. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        objective { doc /* A saved diagram file whose layout and style the modeler chose. */ }
    }

    part def CreateAndEditDiagramFlow {
        doc /* Action flow of CreateAndEditDiagram. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Create and edit a diagram: add, route, auto layout, save"; }

        part person : Modeler;
        part vscode : VsCode;
        part diagramHost : DiagramHost {
            doc /* The host side of the diagram custom editor (src/diagram). */
            perform action stepNew : SysMLEditorVsCode::'sysml.newDiagram';
            perform action stepOpen : HostDiagram;
            perform action stepAdd : AuthorDiagram;
            perform action stepStyle : StyleDiagram;
            perform action stepRouteEdit : HostDiagram;
            perform action stepAutoLayoutCommand : SysMLEditorVsCode::'sysml.diagram.autoLayout';
            perform action stepAutoLayoutStored : HostDiagram;
            perform action stepSave : HostDiagram;
        }
        part layout : DiagramLayoutEngine {
            perform action stepLayout : LayOutDiagram;
            perform action stepAutoLayout : LayOutDiagram;
        }
        part renderer : DiagramRenderer { perform action stepDraw : RenderDiagram; }
        part interaction : DiagramInteraction {
            doc /* Drop, drag, resize, route and keyboard gestures (src/webview/diagram). */
            perform action stepGesture : HandleDiagramGesture;
        }
        part store : StructureExtensionHost::DiagramFileStore {
            doc /* Writes the .sysmld text atomically on save (src/diagram/write-uri.ts, write-file.ts). */
            perform action stepStore : StoreDiagramFile;
        }
        part files : WorkspaceFiles;

        part diagramWebview : DiagramEditor { doc /* The diagram webview process; carries the postMessage port. */ }

        interface diagramLink : PostMessageLink connect diagramHost.diagramView to diagramWebview.host;
        interface diagramFiles : FileLink connect diagramHost.files to files.store;
        interface modelerUi : UiLink connect person.ui to vscode.ui;

        first diagramHost.stepNew then diagramHost.stepOpen;
        first diagramHost.stepOpen then layout.stepLayout;
        first layout.stepLayout then renderer.stepDraw;
        first renderer.stepDraw then interaction.stepGesture;
        first interaction.stepGesture then diagramHost.stepAdd;
        first diagramHost.stepAdd then diagramHost.stepStyle;
        first diagramHost.stepStyle then diagramHost.stepRouteEdit;
        first diagramHost.stepRouteEdit then diagramHost.stepAutoLayoutCommand;
        first diagramHost.stepAutoLayoutCommand then layout.stepAutoLayout;
        first layout.stepAutoLayout then diagramHost.stepAutoLayoutStored;
        first diagramHost.stepAutoLayoutStored then diagramHost.stepSave;
        first diagramHost.stepSave then store.stepStore;

        /* Wire names: webview ready, render, rendered, layoutChanged, dropElements, edit (kind style, edgeLayout, autoLayout), command. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgNewDiagram of UserGesture from person to diagramHost.stepNew;
        message msgNewDiagramFile of SysMLEditorFormats::SysmldDiagramFile from diagramHost.stepNew to diagramHost.stepOpen;
        message msgRender of SysMLEditorWebview::DiagramRender from diagramHost.stepOpen to layout.stepLayout;
        message msgScene of DiagramScene from layout.stepLayout to renderer.stepDraw;
        message msgRendered of SysMLEditorWebview::DiagramRendered from renderer.stepDraw to diagramHost.stepOpen;
        message msgGesture of UserGesture from person to interaction.stepGesture;
        message msgDrop of SysMLEditorWebview::DiagramDropElements from interaction.stepGesture to diagramHost.stepAdd;
        message msgEditStyle of SysMLEditorWebview::DiagramEditStyle from interaction.stepGesture to diagramHost.stepStyle;
        message msgEditRoute of SysMLEditorWebview::DiagramEditEdgeLayout from interaction.stepGesture to diagramHost.stepRouteEdit;
        message msgAutoLayoutRequest of UserGesture from person to diagramHost.stepAutoLayoutCommand;
        message msgCommandAutoLayout of SysMLEditorWebview::DiagramCommand from diagramHost.stepAutoLayoutCommand to layout.stepAutoLayout;
        message msgEditAutoLayout of SysMLEditorWebview::DiagramEditAutoLayout from layout.stepAutoLayout to diagramHost.stepAutoLayoutStored;
        message msgSaveRequest of DocumentSave from vscode to diagramHost.stepSave;
        message msgDiagramToStore of SysMLEditorFormats::SysmldDiagramFile from diagramHost.stepSave to store.stepStore;
        message msgWriteDiagramFile of SysMLEditorFormats::SysmldDiagramFile from store.stepStore to files;

        first msgNewDiagram then msgNewDiagramFile;
        first msgNewDiagramFile then msgRender;
        first msgRender then msgScene;
        first msgScene then msgRendered;
        first msgRendered then msgGesture;
        first msgGesture then msgDrop;
        first msgDrop then msgEditStyle;
        first msgEditStyle then msgEditRoute;
        first msgEditRoute then msgAutoLayoutRequest;
        first msgAutoLayoutRequest then msgCommandAutoLayout;
        first msgCommandAutoLayout then msgEditAutoLayout;
        first msgEditAutoLayout then msgSaveRequest;
        first msgSaveRequest then msgDiagramToStore;
        first msgDiagramToStore then msgWriteDiagramFile;
    }
}

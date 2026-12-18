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

        /* Wire names: webview ready, render, rendered, layoutChanged, dropElements, edit (kind style, edgeLayout, autoLayout), command. */
        message msgNewDiagram of UserGesture from person to diagramHost.stepNew;
        message msgRender of SysMLEditorWebview::DiagramRender from diagramHost.stepOpen to layout.stepLayout;
        message msgRendered of SysMLEditorWebview::DiagramRendered from renderer.stepDraw to diagramHost.stepOpen;
        message msgDrop of SysMLEditorWebview::DiagramDropElements from interaction.stepGesture to diagramHost.stepAdd;
        message msgEditStyle of SysMLEditorWebview::DiagramEdit from interaction.stepGesture to diagramHost.stepStyle;
        message msgEditRoute of SysMLEditorWebview::DiagramEdit from interaction.stepGesture to diagramHost.stepRouteEdit;
        message msgCommandAutoLayout of SysMLEditorWebview::DiagramCommand from diagramHost.stepAutoLayoutCommand to layout.stepAutoLayout;
        message msgEditAutoLayout of SysMLEditorWebview::DiagramEdit from layout.stepAutoLayout to diagramHost.stepAutoLayoutStored;
        message msgSaveRequest of VsCodeApiCall from vscode to diagramHost.stepSave;
        message msgWriteDiagramFile of DiagramDocument from store.stepStore to files;
    }
}

/* User flow: DoDAF (add library, tag, plan, generate). */
package FlowDodaf {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: produce a DoDAF 2.02 architecture description from a model.
        Traced through src/dodaf/commands.ts (sysml.dodaf.addLibrary, sysml.dodaf.generate), command-flow.ts (runGenerateCommand: pick the root package, ask for the output folder, run the tool, offer the library when it is missing), generate.ts (the generator, DEFAULT_FOLDER docs/dodaf), plan.ts and checks.ts (the plan and its gaps) and src/agent-tools/dodaf-tools.ts (tool sysml_dodaf_generate).
        Tagging is ordinary text editing: the modeler writes DoDAF metadata such as #System or #Capability on elements (flow FlowEditTextLive); there is no tagging command. The plan reports gaps as warnings of sysml check --dodaf and in the generator report; the generator reads the model of the open workspace, so it runs in the editor (the tool is served by the extension, not by the server). It writes a Markdown document with the 17 views, tables from the model and the diagram files it needs as .sysmld files, then reports how many gaps it found. */

    #Capability use case def DescribeWithDodaf {
        doc /* The modeler adds the DoDAF library, tags elements, checks the plan and generates the architecture description. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        objective { doc /* A generated DoDAF 2.02 document in the workspace and a list of gaps to close. */ }
    }

    part def DescribeWithDodafFlow {
        doc /* Action flow of DescribeWithDodaf. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "DoDAF: add library, tag, plan, generate"; }

        part person : Modeler;
        part files : WorkspaceFiles;
        part vscode : VsCode;
        part generator : DodafGenerator {
            doc /* src/dodaf: the commands, the plan and the generator. */
            perform action stepAddLibrary : SysMLEditorVsCode::'sysml.dodaf.addLibrary';
            perform action stepCopyLibrary : CopyBundledLibrary;
            perform action stepPlan : CheckDoDAFPlan;
            perform action stepGenerateCommand : SysMLEditorVsCode::'sysml.dodaf.generate';
            perform action stepGenerateTool : SysMLEditorMcp::sysml_dodaf_generate;
            perform action stepGenerate : GenerateDoDAF;
        }
        part resolver : ModelIndex {
            doc /* The tags are read from the model (names of the metadata on each element). */
            perform action stepValidateTags : ValidateModel;
        }
        part serializer : DiagramSerializer { perform action stepWriteDiagrams : SerializeDiagram; }

        interface modelerUi : UiLink connect person.ui to vscode.ui;
        interface generatorApi : VsCodeApiLink connect generator.vscodeApi to vscode.api;
        interface generatorFiles : FileLink connect generator.files to files.store;

        first generator.stepAddLibrary then generator.stepCopyLibrary;
        first generator.stepCopyLibrary then resolver.stepValidateTags;
        first resolver.stepValidateTags then generator.stepPlan;
        first generator.stepPlan then generator.stepGenerateCommand;
        first generator.stepGenerateCommand then generator.stepGenerateTool;
        first generator.stepGenerateTool then generator.stepGenerate;
        first generator.stepGenerate then serializer.stepWriteDiagrams;

        /* Wire names: command sysml.dodaf.addLibrary, DoDAF.sysml copied to the workspace root, command sysml.dodaf.generate, tool call sysml_dodaf_generate, files under docs/dodaf. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgAddLibrary of UserGesture from person to generator.stepAddLibrary;
        message msgBundledLibrary of SysMLEditorFormats::SysmlSourceFile from generator.stepAddLibrary to generator.stepCopyLibrary;
        message msgLibraryFile of SysMLEditorFormats::SysmlSourceFile from generator.stepCopyLibrary to files;
        message msgTagElements of UserGesture from person to resolver.stepValidateTags;
        message msgTaggedModel of ModelSnapshot from resolver.stepValidateTags to generator.stepPlan;
        message msgPlanGaps of Diagnostic from generator.stepPlan to person;
        message msgGenerate of UserGesture from person to generator.stepGenerateCommand;
        message msgToolCall of ToolCall from generator.stepGenerateCommand to generator.stepGenerateTool;
        message msgGenerateRequest of ToolCall from generator.stepGenerateTool to generator.stepGenerate;
        message msgModel of ModelSnapshot from resolver.stepValidateTags to generator.stepGenerate;
        message msgDocument of DoDAFDocument from generator.stepGenerate to files;
        message msgDiagramModels of DiagramViewModel from generator.stepGenerate to serializer.stepWriteDiagrams;
        message msgDiagramFiles of SysMLEditorFormats::SysmldDiagramFile from serializer.stepWriteDiagrams to files;
        message msgReport of ToolResult from generator.stepGenerate to person;

        first msgAddLibrary then msgBundledLibrary;
        first msgBundledLibrary then msgLibraryFile;
        first msgLibraryFile then msgTagElements;
        first msgTagElements then msgTaggedModel;
        first msgTaggedModel then msgPlanGaps;
        first msgPlanGaps then msgGenerate;
        first msgGenerate then msgToolCall;
        first msgToolCall then msgGenerateRequest;
        first msgGenerateRequest then msgModel;
        first msgModel then msgDocument;
        first msgDocument then msgDiagramModels;
        first msgDiagramModels then msgDiagramFiles;
        first msgDiagramFiles then msgReport;
    }
}

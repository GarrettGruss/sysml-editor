/* Logical functions of the SysML Editor. Each is performed by a component in components.sysml. */
package SysMLEditorFunctions {
    private import SysMLEditorData::*;
    private import DoDAF::*;

    doc /* What the system does, independent of which source file does it. */

    #SystemFunction action def Parse {
        doc /* Turn SysML v2 or KerML text into a lossless syntax tree; accepts the full official grammar. */
        in text : SysmlText;
        out tree : SyntaxTree;
    }
    #SystemFunction action def IndexModel {
        doc /* Resolve names and build the element graph with stable element IDs. */
        in tree : SyntaxTree;
        out model : ModelSnapshot;
    }
    #SystemFunction action def ValidateModel {
        doc /* Report syntax errors, unresolved names and SysML v2 rule violations. */
        in model : ModelSnapshot;
        out problems : Diagnostic;
    }
    #SystemFunction action def PlanEdit {
        doc /* Compute the text edits for a model change; the server plans, it does not write files. */
        in intent : EditIntent;
        in model : ModelSnapshot;
        out plan : EditPlan;
    }
    #SystemFunction action def ApplyEdit {
        doc /* Apply a plan to the documents and save it at once, so text and graphical editors agree. */
        in plan : EditPlan;
        out saved : SysmlText;
    }
    #SystemFunction action def SerializeDiagram {
        doc /* Read and write a diagram file, keeping layout and style in memory until the user saves. */
        in document : DiagramDocument;
        out saved : DiagramDocument;
    }
    #SystemFunction action def LayOutDiagram {
        doc /* Compute node positions and edge routes for a diagram in the webview. */
        in document : DiagramDocument;
        out scene : DiagramScene;
    }
    #SystemFunction action def RenderDiagram {
        doc /* Draw a laid-out diagram and turn gestures into edit intents. */
        in scene : DiagramScene;
        out intent : EditIntent;
    }
    #SystemFunction action def EditRequirements {
        doc /* Show requirements as a document and table and turn edits into intents. */
        in model : ModelSnapshot;
        out intent : EditIntent;
    }
    #SystemFunction action def BrowseModel {
        doc /* Show the element tree and turn tree actions into intents. */
        in model : ModelSnapshot;
        out intent : EditIntent;
    }
    #SystemFunction action def ServeTools {
        doc /* Answer agent tool calls over MCP and the command line against the model. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def GenerateDoDAF {
        doc /* Produce the DoDAF 2.02 views from annotated model elements. */
        in model : ModelSnapshot;
        out document : DoDAFDocument;
    }
    #SystemFunction action def LoadProject {
        doc /* Read sysml.toml and sysml.lock, resolve dependencies and select the project files. */
        in manifest : ProjectManifest;
        out text : SysmlText;
    }
    #SystemFunction action def ExtractPhysical {
        doc /* Generate the physical SysML model from source code, reusing element IDs across moves. */
        in code : SysmlText;
        out physical : PhysicalModel;
    }
    #SystemFunction action def CheckDrift {
        doc /* Report logical functions without allocation, untraced code and allocations to removed code. */
        in physical : PhysicalModel;
        in allocations : AllocationFile;
        out problems : Diagnostic;
    }
    #SystemFunction action def RouteLspRequest {
        doc /* Hold the model of a workspace and answer editor requests over the language server protocol. */
        in request : LspMessage;
        out response : LspMessage;
    }
    #SystemFunction action def RunCommand {
        doc /* Run one command-line verb, headless or against a running editor. */
        in args : ToolCall;
        out output : ToolResult;
    }
    #SystemFunction action def BridgeMcp {
        doc /* Relay MCP stdio traffic of an agent to the model server of the open workspace. */
        in call : ToolCall;
        out result : ToolResult;
    }

    #SystemFunction action def RouteIntentToServer {
        doc /* Forward an intent from a webview, the tree or an agent tool to the language server and hand back the plan or tool result it answers with. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PublishProblems {
        doc /* Show the problems of the model and of diagram files in the editor's Problems view. */
        in problems : Diagnostic;
        out shown : Diagnostic;
    }
    #SystemFunction action def HostDiagram {
        doc /* Open a diagram file, exchange messages with its webview, resolve its elements against the model and keep layout and style unsaved until the user saves. */
        in document : DiagramDocument;
        in message : WebviewMessage;
        out intent : EditIntent;
    }
    #SystemFunction action def PreviewMarkdownDiagram {
        doc /* Show the diagrams a Markdown file links to inside the Markdown preview, without writing anything. */
        in markdown : MarkdownDocument;
        in model : ModelSnapshot;
        out scene : DiagramScene;
    }
    #SystemFunction action def DriveEditorUi {
        doc /* Serve the sysml_ui_* tools: run an allowlisted editor command, answer open prompts, replay diagram and requirements gestures, highlight an element and wait for the user to act. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def ReportEditorContext {
        doc /* Report what the user is looking at: the diagram selection, the tree, requirements and text selections, and which surface was used last. */
        in call : ToolCall;
        out result : ToolResult;
    }

    /* The edit pipeline as one behaviour: every model edit is planned, applied and saved at once. */
    action def EditModel {
        in intent : EditIntent;
        in model : ModelSnapshot;
        out saved : SysmlText;
        action plan : PlanEdit;
        action apply : ApplyEdit;
        first plan then apply;
        flow from intent to plan.intent;
        flow from model to plan.model;
        flow from plan.plan to apply.plan;
        flow from apply.saved to saved;
    }

    /* The read pipeline from text to problems. */
    action def CheckModel {
        in text : SysmlText;
        out problems : Diagnostic;
        action parse : Parse;
        action index : IndexModel;
        action validate : ValidateModel;
        first parse then index;
        first index then validate;
        flow from text to parse.text;
        flow from parse.tree to index.tree;
        flow from index.model to validate.model;
        flow from validate.problems to problems;
    }
}

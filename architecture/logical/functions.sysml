/* Logical functions of the SysML Editor. Each is performed by exactly one component in structure/system.sysml. Owner: B4 (add, refine; never rename or delete an existing function). */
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

    /* ---- Core ---- */
    #SystemFunction action def FormatSource {
        doc /* Rewrite source text in the canonical layout, keeping comments. */
        in text : SysmlText;
        out formatted : SysmlText;
    }
    #SystemFunction action def QueryModel {
        doc /* Find elements by name pattern, qualified name or kind and return their tree and details. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def ReconcileIds {
        doc /* Give every element a stable ID in the sidecar and keep it across edits, renames and moves. */
        in model : ModelSnapshot;
        out ids : ModelSnapshot;
    }
    #SystemFunction action def HoldWorkspace {
        doc /* Load the project files, keep the parsed workspace and re-parse incrementally; cache the snapshot. */
        in manifest : ProjectManifest;
        out model : ModelSnapshot;
    }
    #SystemFunction action def ProvideEditorAssist {
        doc /* Answer completion, hover, definition, references, symbol and token queries for the editor. */
        in request : LspMessage;
        out response : LspMessage;
    }
    #SystemFunction action def AnalyzeImpact {
        doc /* List what a delete or rename would affect, and the elements related to one element. */
        in intent : EditIntent;
        out impact : ToolResult;
    }
    #SystemFunction action def FindReplace {
        doc /* Preview and apply a find and replace over element names and documentation as one edit. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def ExportPackage {
        doc /* Move a package into its own file, rewriting imports. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PlanBehaviorEdit {
        doc /* Plan edits to states, transitions, actions and use case members. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def MigrateDiagram {
        doc /* Upgrade an older diagram file to the current .sysmld version. */
        in document : DiagramDocument;
        out migrated : DiagramDocument;
    }
    #SystemFunction action def ResolveDependencies {
        doc /* Resolve the dependencies of sysml.toml from paths, library folders and bundled libraries, and write sysml.lock. */
        in manifest : ProjectManifest;
        out lock : ProjectManifest;
    }
    #SystemFunction action def InitProject {
        doc /* Create a sysml.toml project manifest, optionally inferring the scope from a folder. */
        in args : ToolCall;
        out manifest : ProjectManifest;
    }
    #SystemFunction action def ExportArchive {
        doc /* Write a project as a KerML project archive (.kpar), optionally with diagrams. */
        in manifest : ProjectManifest;
        out archive : SysmlText;
    }
    #SystemFunction action def ImportArchive {
        doc /* Unpack a .kpar archive into a new folder. */
        in archive : SysmlText;
        out text : SysmlText;
    }

    /* ---- Language server ---- */
    #SystemFunction action def ShareWorkspaceModel {
        doc /* Hold one workspace model for every connection of a server process. */
        in request : LspMessage;
        out model : ModelSnapshot;
    }
    #SystemFunction action def ServePlans {
        doc /* Answer sysml/plan requests with the edit plan for an intent. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def PublishServerEndpoint {
        doc /* Listen on stdio, a socket or a pipe and publish the live endpoint that the command line discovers. */
    }

    /* ---- Command line ---- */
    #SystemFunction action def WriteEnvelope {
        doc /* Print a command result as text or as the JSON envelope and set the exit code. */
        in result : ToolResult;
        out output : ToolResult;
    }
    #SystemFunction action def SelectBackend {
        doc /* Choose a live language server or a headless run on the files on disk. */
        in args : ToolCall;
        out backend : ToolCall;
    }

    /* ---- Physical model ---- */
    #SystemFunction action def AllocateLogical {
        doc /* Write or remove an allocation from a logical element to a physical element or folder glob. */
        in request : ToolCall;
        out allocations : AllocationFile;
    }
    #SystemFunction action def RunPhysicalVerb {
        doc /* Read the [physical] settings and run extract, check or allocate for the command line and the agent tools. */
        in request : ToolCall;
        out report : ToolResult;
    }

    /* ---- Extension host ---- */
    #SystemFunction action def ActivateExtension {
        doc /* Register commands, views, custom editors, the Markdown plugin and the MCP provider when VS Code activates the extension. */
    }
    #SystemFunction action def SelectCore {
        doc /* Choose the Rust or the TypeScript core by the sysml.core setting and find the server binary. */
    }
    #SystemFunction action def SuperviseServer {
        doc /* Start the language server, restart it after a crash and stop it on deactivate. */
    }
    #SystemFunction action def ScanWorkspace {
        doc /* Scan the workspace files in a parse worker and keep documents in step with disk and editors. */
        in text : SysmlText;
        out model : ModelSnapshot;
    }
    #SystemFunction action def AuthorDiagram {
        doc /* Create a diagram, add and remove nodes, connect elements and apply aspects, from commands or tools. */
        in intent : EditIntent;
        out document : DiagramDocument;
    }
    #SystemFunction action def StyleDiagram {
        doc /* Hide, fade, pin, expose and style diagram nodes, frame and banner; view state only. */
        in intent : EditIntent;
        out document : DiagramDocument;
    }
    #SystemFunction action def CreateFromTemplate {
        doc /* Create a new file or element from a template, or add a library folder, from the model tree. */
        in intent : EditIntent;
        out plan : EditPlan;
    }
    #SystemFunction action def EditProperties {
        doc /* Show and edit the selected element in the Properties view. */
        in model : ModelSnapshot;
        out intent : EditIntent;
    }
    #SystemFunction action def SearchModel {
        doc /* Find elements under a package from the search view and step through the results. */
        in model : ModelSnapshot;
        out intent : EditIntent;
    }
    #SystemFunction action def GuideUser {
        doc /* Highlight an element for the tutor and wait until the user acts. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def HighlightElement {
        doc /* Draw the tutor highlight and callout in a webview. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def AddDoDAFLibrary {
        doc /* Add the DoDAF library project to the workspace. */
    }
    #SystemFunction action def CheckDoDAFPlan {
        doc /* Report DoDAF plan gaps: missing tags, views and traceability. */
        in model : ModelSnapshot;
        out problems : Diagnostic;
    }

    /* ---- Diagram webview ---- */
    #SystemFunction action def HandleDiagramGesture {
        doc /* Turn selection, drag, resize, connect, route, drop, menu and keyboard gestures into diagram edits and edit intents. */
        in scene : DiagramScene;
        out intent : EditIntent;
    }
    #SystemFunction action def ExportDiagramImage {
        doc /* Save or copy a diagram as an SVG or PNG image. */
        in scene : DiagramScene;
        out image : DiagramScene;
    }

    /* ---- Requirements editor ---- */
    #SystemFunction action def BuildRequirementsDocument {
        doc /* Build the requirements document, with its numbering and annotations, from the model. */
        in model : ModelSnapshot;
        out document : MarkdownDocument;
    }
    #SystemFunction action def BuildVerificationMatrix {
        doc /* Build the verification matrix and the configurations table from the model. */
        in model : ModelSnapshot;
        out result : ToolResult;
    }
    #SystemFunction action def ExportRequirementsMarkdown {
        doc /* Write the requirements document as Markdown. */
        in document : MarkdownDocument;
        out saved : MarkdownDocument;
    }

    /* ---- Markdown preview ---- */
    #SystemFunction action def RenderMarkdownDiagram {
        doc /* Draw the diagram linked from a Markdown file in the preview webview. */
        in scene : DiagramScene;
        out shown : DiagramScene;
    }

    /* ---- MCP ---- */
    #SystemFunction action def ServeMcpSession {
        doc /* Run the MCP server loop on stdio: list the tools and forward each call to the tool handlers. */
        in call : ToolCall;
        out result : ToolResult;
    }
    #SystemFunction action def RegisterAgentChannels {
        doc /* Register the MCP server and the skills with the agent clients named by sysml.agent.channels. */
    }
    #SystemFunction action def InstallAgentSkills {
        doc /* Copy the bundled skill texts into an agent skills folder. */
    }

    /* ---- Build, test and release ---- */
    #SystemFunction action def BundleExtension {
        doc /* Generate the parser, skills and manifest and bundle the extension, webviews, MCP bridge and binaries. */
    }
    #SystemFunction action def RunTestSuites {
        doc /* Run the unit, cargo, integration and acceptance tests. */
    }
    #SystemFunction action def GateParser {
        doc /* Compare the parser with the vendored grammar and the official example models. */
    }
    #SystemFunction action def RunCiChecks {
        doc /* Run the pull request checks, including the architecture model check and the drift check. */
    }
    #SystemFunction action def PublishRelease {
        doc /* Build the platform binaries and the VSIX on a version tag and publish the GitHub release. */
    }
    #SystemFunction action def BuildGallery {
        doc /* Build the acceptance gallery and deploy it to GitHub Pages. */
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

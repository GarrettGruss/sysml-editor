package ReqAgentIntegration {
    private import Arch::*;
    requirement <'AGI'> AgentIntegrationCapability {
        doc /* The MCP server, tools, and guides through which agents read, edit, test, and are taught the model, diagrams, and UI. */
        @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'AGI-01'> ExtensionHostedMCPServer {
            doc /* The MCP server SHALL be served by `sysml mcp` through the workspace language server, exposing the published tool contract to any MCP-compliant agent on the same machine. Model tools SHALL work while VS Code is closed through a headless server; tools that need the editor UI SHALL require VS Code open on the workspace. The extension SHALL also host an MCP server of its own with the same tools, unless `sysml.agent.channels` is `lmTools`. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Extension-hosted MCP server"; }
            @Status { value = "implemented"; }
            requirement <'AGI-01.1'> ExternalAgentConnects {
                doc /* WHEN VS Code is open on the workspace and an MCP client connects using the documented configuration THEN the server lists its tools and every read and write tool works against that workspace, including unsaved buffers */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Extension-hosted MCP server: External agent connects"; }
            }
            requirement <'AGI-01.2'> DiscoveryInVSCode {
                doc /* WHEN `sysml.agent.channels` is `mcp` THEN the extension's MCP server is registered with VS Code, so in-editor agents can use it without manual configuration; with `both` (the default) it is not registered, so they see each tool once, as a Language Model Tool */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Extension-hosted MCP server: Discovery in VS Code"; }
            }
            requirement <'AGI-01.3'> VSCodeNotRunning {
                doc /* WHEN an MCP client connects while VS Code is not open THEN model read and write tools work against disk files and UI tools fail with a message stating that VS Code must be open on the workspace */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Extension-hosted MCP server: VS Code not running"; }
            }
            requirement <'AGI-01.4'> ContractUnchanged {
                doc /* WHEN the tool list is compared with `schemas/mcp-tools.schema.json` THEN names, inputs and outputs are identical */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Extension-hosted MCP server: Contract unchanged"; }
            }
        }
        requirement <'AGI-02'> VSCodeLanguageModelToolsChannel {
            doc /* Unless `sysml.agent.channels` is `mcp`, the extension SHALL register the same agent tool set as VS Code Language Model Tools, so in-editor agents can call them without an MCP client. Each tool SHALL have the same name, input schema, result content, and behavior on both channels. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "VS Code Language Model Tools channel"; }
            @Status { value = "implemented"; }
            requirement <'AGI-02.1'> InEditorAgentReadsAnElement {
                doc /* WHEN an in-editor agent calls the get-element tool through Language Model Tools THEN it receives the same JSON as the MCP tool returns */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "VS Code Language Model Tools channel: In-editor agent reads an element"; }
            }
            requirement <'AGI-02.2'> UnsavedBuffersVisible {
                doc /* WHEN a `.sysml` file has unsaved edits in VS Code and an agent reads it through either channel THEN the result reflects the unsaved editor content */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "VS Code Language Model Tools channel: Unsaved buffers visible"; }
            }
            requirement <'AGI-02.3'> ChannelEquivalence {
                doc /* WHEN the same tool call is made over MCP and over Language Model Tools against the same workspace state THEN both produce identical results and identical file changes */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "VS Code Language Model Tools channel: Channel equivalence"; }
            }
        }
        requirement <'AGI-03'> ReadModelStructure {
            doc /* Agent tools SHALL include tools to list SysML files, browse the element hierarchy, and get an element's details (kind, qualified name, type, multiplicity, documentation, owned members, relationships, source location) as structured JSON. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read model structure"; }
            @Status { value = "implemented"; }
            requirement <'AGI-03.1'> InspectElement {
                doc /* WHEN an agent requests details for `VehicleModel::Vehicle` THEN it receives JSON including its kind, owned members with kinds and types, and the file and line range of its declaration */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read model structure: Inspect element"; }
            }
            requirement <'AGI-03.2'> DepthLimit {
                doc /* WHEN an agent browses the element hierarchy without giving a depth THEN only a default number of levels is returned, each truncated element says how many members it has, and the agent can request a subtree by qualified name */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read model structure: Depth limit"; }
            }
        }
        requirement <'AGI-04'> ValidateModel {
            doc /* Agent tools SHALL include a validate tool that reports syntax errors and unresolved names for one file or the whole workspace, each with file, line, and message. It SHALL reflect unsaved editor content, and files changed on disk by an agent SHALL be included without the agent doing anything else. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Validate model"; }
            @Status { value = "implemented"; }
            requirement <'AGI-04.1'> AgentChecksItsOwnEdit {
                doc /* WHEN an agent writes a `.sysml` file directly with an unclosed brace and then calls validate on it THEN the result lists the syntax error with its line */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Validate model: Agent checks its own edit"; }
            }
            requirement <'AGI-04.2'> UnresolvedName {
                doc /* WHEN a file declares `part engine : Engin;` and no element `Engin` is visible THEN validate reports an unresolved name at that position */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Validate model: Unresolved name"; }
            }
            requirement <'AGI-04.3'> CleanModel {
                doc /* WHEN validate is called on a workspace with no problems THEN it returns an empty list */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Validate model: Clean model"; }
            }
        }
        requirement <'AGI-05'> PublishedToolContract {
            doc /* Every agent tool SHALL declare an `outputSchema` (JSON Schema, object type, per MCP 2025-06-18) next to its input schema, and a successful call SHALL return `structuredContent` matching it, together with the same result as text for clients that ignore structured content. The input and output schema of every tool SHALL be published as [`schemas/mcp-tools.schema.json`](../../../schemas/mcp-tools.schema.json), generated from the tool definitions by `npm run generate:manifest`. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Published tool contract"; }
            @Status { value = "implemented"; }
            requirement <'AGI-05.1'> TextResult {
                doc /* WHEN a tool's result is text (markdown or CSV) THEN it is returned as `{ "text": ... }` */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Published tool contract: Text result"; }
            }
            requirement <'AGI-05.2'> ErrorResult {
                doc /* WHEN a tool call fails THEN the error result carries no structured content */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Published tool contract: Error result"; }
            }
            requirement <'AGI-05.3'> ResultsValidatedInTests {
                doc /* WHEN the tool tests run THEN another test validates each tool result against its output schema */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Published tool contract: Results validated in tests"; }
            }
            requirement <'AGI-05.4'> StructuredResult {
                doc /* WHEN an agent calls validate over MCP THEN the result carries `structuredContent` with a `problems` list that validates against the validate tool's output schema in `schemas/mcp-tools.schema.json`, and the text content holds the same JSON */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Published tool contract: Structured result"; }
            }
            requirement <'AGI-05.5'> ContractFileStale {
                doc /* WHEN a tool definition or output schema changes and `schemas/mcp-tools.schema.json` is not regenerated THEN the unit tests fail until `npm run generate:manifest` is run */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Published tool contract: Contract file stale"; }
            }
        }
        requirement <'AGI-06'> ListDiagrams {
            doc /* Agent tools SHALL include a tool that lists the diagram files in the workspace with each diagram's kind and root element. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "List diagrams"; }
            @Status { value = "implemented"; }
            requirement <'AGI-06.1'> List {
                doc /* WHEN an agent lists diagrams in a workspace containing `vehicle.sysmld` THEN the result includes its path, kind, and root element */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "List diagrams: List"; }
            }
        }
        requirement <'AGI-07'> ReadDiagramAsStructureAndImage {
            doc /* A read-diagram tool SHALL return a structured JSON description of a diagram (kind, root, nodes and edges with resolved element names, kinds, types, containment, positions, and unresolved references) and, when requested, a PNG image of the diagram, drawn by the same renderer as the diagram editor. Reading SHALL NOT require the user to have opened the diagram first. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read diagram as structure and image"; }
            @Status { value = "implemented"; }
            requirement <'AGI-07.1'> ReadWithImage {
                doc /* WHEN an agent calls read-diagram on `vehicle.sysmld` with image requested THEN the result contains the JSON description and an `image/png` content item showing the diagram as the editor draws it */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read diagram as structure and image: Read with image"; }
            }
            requirement <'AGI-07.2'> DiagramNotOpen {
                doc /* WHEN an agent requests an image of a diagram that is not open in any editor THEN the image is still returned, and the user's active editor and focus are unchanged */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read diagram as structure and image: Diagram not open"; }
            }
            requirement <'AGI-07.3'> ReadWithoutImage {
                doc /* WHEN an agent calls read-diagram without requesting an image THEN only the JSON description is returned */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read diagram as structure and image: Read without image"; }
            }
            requirement <'AGI-07.4'> ImageThroughLanguageModelTools {
                doc /* WHEN an in-editor agent requests the image through Language Model Tools THEN the PNG is returned as an image data part */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read diagram as structure and image: Image through Language Model Tools"; }
            }
        }
        requirement <'AGI-08'> GenerateDiagrams {
            doc /* Agent tools SHALL include a tool to create a diagram file from a root element and diagram kind, optionally restricted to a list of elements, returning the new diagram's path and description. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Generate diagrams"; }
            @Status { value = "implemented"; }
            requirement <'AGI-08.1'> GenerateGeneralView {
                doc /* WHEN an agent requests a General View of `VehicleModel::Vehicle` THEN a new `.sysmld` file is written listing `Vehicle` and its direct members, and they are laid out automatically when the diagram is first rendered */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Generate diagrams: Generate general view"; }
            }
        }
        requirement <'AGI-09'> EditDiagramContents {
            doc /* Agent tools SHALL include tools to add existing elements to a diagram, remove elements from a diagram, and re-run automatic layout. These tools SHALL change only the diagram file. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Edit diagram contents"; }
            @Status { value = "implemented"; }
            requirement <'AGI-09.1'> RemoveFromDiagram {
                doc /* WHEN an agent calls remove-from-diagram on `engine` THEN only the diagram file changes */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Edit diagram contents: Remove from diagram"; }
            }
        }
        requirement <'AGI-10'> AgentDiagramEditsApplyDirectlyAndAreUndoable {
            doc /* Agent diagram edits SHALL be applied immediately, without an approval prompt beyond any confirmation the agent harness itself imposes, and each tool call SHALL be one undo step for the user. Creating a diagram SHALL write the new file to disk. Changes to a diagram that is open in an editor SHALL be left unsaved, like a person's layout changes, until the user saves the diagram; changes to a diagram that is not open SHALL be written to disk. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Agent diagram edits apply directly and are undoable"; }
            @Status { value = "implemented"; }
            requirement <'AGI-10.1'> UserUndoesAgentChange {
                doc /* WHEN an agent adds an element to an open diagram and the user then invokes Undo THEN the node is removed from the diagram */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Agent diagram edits apply directly and are undoable: User undoes agent change"; }
            }
            requirement <'AGI-10.2'> OpenDiagramStaysUnsaved {
                doc /* WHEN an agent re-runs layout on a diagram that is open in an editor THEN the editor shows the new layout and marks the diagram as having unsaved changes, and the file on disk is unchanged */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Agent diagram edits apply directly and are undoable: Open diagram stays unsaved"; }
            }
            requirement <'AGI-10.3'> DiagramNotOpen {
                doc /* WHEN an agent adds an element to a diagram that is not open in any editor THEN the `.sysmld` file on disk contains the change */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Agent diagram edits apply directly and are undoable: Diagram not open"; }
            }
        }
        requirement <'AGI-11'> LiveViewsReflectAgentEdits {
            doc /* Changes made through either channel SHALL be reflected in the tree, open diagrams, and requirements editors without reopening them. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Live views reflect agent edits"; }
            @Status { value = "implemented"; }
            requirement <'AGI-11.1'> DiagramOpenDuringAgentEdit {
                doc /* WHEN a diagram is open and an agent adds an element to it via either channel THEN the open editor shows the new node without reopening */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Live views reflect agent edits: Diagram open during agent edit"; }
            }
        }
        requirement <'AGI-12'> ReadWhatTheUserIsLookingAt {
            doc /* An agent tool `sysml_get_editor_context` SHALL return the active diagram (workspace-relative path, kind, root element and `focused`) or none, the diagram element under the pointer, the selected elements, and the other open diagrams. The active diagram SHALL be the one in the active tab or, when that is not a diagram, the last active diagram panel if still visible. The tool SHALL be read-only and available over both agent channels. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read what the user is looking at"; }
            @Status { value = "implemented"; }
            requirement <'AGI-12.1'> ElementIdentification {
                doc /* WHEN the result names a hovered or selected element THEN it identifies it as `sysml_read_diagram` does: qualified name, or locator for an unnamed statement, plus its diagram node or edge id */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read what the user is looking at: Element identification"; }
            }
            requirement <'AGI-12.2'> PointerOverANode {
                doc /* WHEN the user has `vehicle-general.sysmld` open in the active tab with the pointer over the `engine` node, and an agent calls `sysml_get_editor_context` THEN the result names `vehicle-general.sysmld`, its kind, and `VehicleModel::Vehicle::engine` as the hovered element */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read what the user is looking at: Pointer over a node"; }
            }
            requirement <'AGI-12.3'> PointerOverALine {
                doc /* WHEN the pointer is over a transition line THEN the hovered element is that transition, identified by its locator, with its source and target */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read what the user is looking at: Pointer over a line"; }
            }
            requirement <'AGI-12.4'> PointerOutsideTheDiagram {
                doc /* WHEN the pointer is not over any element, or has left the diagram, or the diagram panel is hidden THEN the hovered element is none; the diagram is still reported while it is visible */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read what the user is looking at: Pointer outside the diagram"; }
            }
            requirement <'AGI-12.5'> TheUserIsInTheChat {
                doc /* WHEN the active tab is not a diagram, but a diagram panel that was active last is still visible THEN the result reports that diagram with `focused: false`, with its selection, and its hovered element unless the pointer has left it */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read what the user is looking at: The user is in the chat"; }
            }
            requirement <'AGI-12.6'> NoDiagramActive {
                doc /* WHEN no diagram panel is visible (no editor is open, or only text editors are visible) THEN the result says no diagram is active (`activeDiagram` is null), and lists the diagrams open in other tabs by path */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read what the user is looking at: No diagram active"; }
            }
        }
        requirement <'AGI-13'> BehaviorParityWithTheGUI {
            doc /* Model-changing agent tools, on either channel, SHALL follow the same model-synchronization rules as GUI edits: minimal format-preserving text edits, valid generated SysML v2 text, refusal on files with parse errors, and diagram reference maintenance on rename. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Behavior parity with the GUI"; }
            @Status { value = "implemented"; }
            requirement <'AGI-13.1'> AgentAddsAPart {
                doc /* WHEN an agent calls the add-element tool to add `part engine : Engine` to `VehicleModel::Vehicle` THEN the `.sysml` file receives the same text edit the diagram palette would produce */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Behavior parity with the GUI: Agent adds a part"; }
            }
        }
        requirement <'AGI-14'> EditTheModel {
            doc /* Agent tools SHALL include tools to create elements (optionally placing them on a diagram), delete elements from the model, rename elements, set element properties, and create connections and satisfy relationships. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Edit the model"; }
            @Status { value = "implemented"; }
            requirement <'AGI-14.1'> CreateAndPlace {
                doc /* WHEN an agent creates `part battery : Battery` in `VehicleModel::Vehicle` with placement on `vehicle.sysmld` THEN the declaration is added to the `.sysml` file and a `battery` node appears on the diagram */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Edit the model: Create and place"; }
            }
            requirement <'AGI-14.2'> DeleteVersusRemove {
                doc /* WHEN an agent calls delete-element on `engine` THEN the declaration is removed from the `.sysml` file, unlike remove-from-diagram, which changes only the diagram */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Edit the model: Delete versus remove"; }
            }
        }
        requirement <'AGI-15'> ReadRequirementsDocument {
            doc /* Agent tools SHALL include a tool that returns the document view of a package as Markdown (headings with generated numbers, table of contents, paragraphs, requirement items, appendices), with each heading and requirement annotated by its qualified name. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read requirements document"; }
            @Status { value = "implemented"; }
            requirement <'AGI-15.1'> AgentReadsSpecification {
                doc /* WHEN an agent requests the document for `VehicleSpec` THEN it receives Markdown matching the document view's structure and numbering, with qualified names it can pass to edit tools */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read requirements document: Agent reads specification"; }
            }
        }
        requirement <'AGI-16'> EditRequirements {
            doc /* Agent tools SHALL include tools to create a requirement and to add satisfy, verify, and derivation relationships, producing the same text as the requirements editor. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Edit requirements"; }
            @Status { value = "implemented"; }
            requirement <'AGI-16.1'> AgentAddsDerivation {
                doc /* WHEN an agent adds a derivation from `massLimit` to `chassisMass` THEN the model receives the same `#derivation connection` text the requirements editor would produce */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Edit requirements: Agent adds derivation"; }
            }
        }
        requirement <'AGI-17'> AgentToolsCoverBehaviourDiagrams {
            doc /* The diagram tools (list, read as JSON and PNG, generate, add, remove, re-run layout) SHALL work for Action Flow, State Transition, and Sequence views. The JSON description SHALL include successions, transitions with their trigger, guard, and effect, and messages with their order. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Agent tools cover behaviour diagrams"; }
            @Status { value = "implemented"; }
            requirement <'AGI-17.1'> GenerateAStateDiagram {
                doc /* WHEN an agent requests a State Transition View of a state definition THEN a `.sysmld` file is written listing its states and transitions, and reading it returns them in the JSON description and in the image */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Agent tools cover behaviour diagrams: Generate a state diagram"; }
            }
        }
        requirement <'AGI-18'> AgentToolsEditBehaviour {
            doc /* Agent tools SHALL be able to create and delete actions, states, successions, transitions, and messages, producing the same text as the behaviour diagrams. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Agent tools edit behaviour"; }
            @Status { value = "implemented"; }
            requirement <'AGI-18.1'> AgentAddsATransition {
                doc /* WHEN an agent creates a transition from `off` to `on` with trigger `TurnOn` THEN the model receives the same transition text the State Transition View would produce */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Agent tools edit behaviour: Agent adds a transition"; }
            }
        }
        requirement <'AGI-19'> FeatureDirectionInReadTools {
            doc /* Agent read tools SHALL report the direction (`in`, `out`, `inout`) of features. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Feature direction in read tools"; }
            @Status { value = "implemented"; }
            requirement <'AGI-19.1'> ReadADirectedFeature {
                doc /* WHEN an agent reads part def `Frigate` with `out defenseStatus : ShipReport;` THEN the feature is reported with direction `out` */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Feature direction in read tools: Read a directed feature"; }
            }
        }
        requirement <'AGI-20'> ReadVerificationMatrixTool {
            doc /* The agent tool `sysml_read_verification_matrix` SHALL return the matrix for a scope with the same rows, columns, and status as the editor. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read verification matrix tool"; }
            @Status { value = "implemented"; }
            requirement <'AGI-20.1'> ReadAMatrix {
                doc /* WHEN an agent calls `sysml_read_verification_matrix` on a requirements package THEN it gets one row per requirement with satisfied by, method, verified by, and status */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Read verification matrix tool: Read a matrix"; }
            }
        }
        requirement <'AGI-21'> ImageFormatAndAspectTools {
            doc /* `sysml_read_diagram` SHALL accept `format` of `png` (default) or `svg` with `includeImage`. A write tool SHALL show or hide a node's parts and ports and apply or clear an aspect. In an untrusted workspace the write tool SHALL refuse; each result SHALL say it is a layout edit. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Image format and aspect tools"; }
            @Status { value = "implemented"; }
            requirement <'AGI-21.1'> SVGImage {
                doc /* WHEN an agent reads a diagram with `includeImage` and `format: "svg"` THEN the result carries SVG text */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Image format and aspect tools: SVG image"; }
            }
            requirement <'AGI-21.2'> UntrustedWorkspace {
                doc /* WHEN the workspace is untrusted and an agent applies an aspect THEN the call is refused */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Image format and aspect tools: Untrusted workspace"; }
            }
        }
        requirement <'AGI-22'> UIControlGate {
            doc /* The UI-control tools SHALL be available only when the setting `sysml.agent.uiControl` is on (user-level only, default off) and the workspace is trusted. Otherwise each call SHALL be refused with a reason naming the missing condition. Every UI action SHALL be written to the "SysML Agent UI" output channel with tool, target and arguments, whether or not it succeeded. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "UI-control gate"; }
            @Status { value = "implemented"; }
            requirement <'AGI-22.1'> SettingOff {
                doc /* WHEN `sysml.agent.uiControl` is off and an agent calls `sysml_ui_command` THEN the call is refused and the reason names the setting */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "UI-control gate: Setting off"; }
            }
            requirement <'AGI-22.2'> WorkspaceSettingIgnored {
                doc /* WHEN a workspace's `.vscode/settings.json` sets `sysml.agent.uiControl` on and the user setting is off THEN the tools are refused */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "UI-control gate: Workspace setting ignored"; }
            }
            requirement <'AGI-22.3'> UntrustedWorkspace {
                doc /* WHEN the setting is on and the workspace is untrusted THEN every UI-control tool refuses, and the observation tool still answers `enabled: false` */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "UI-control gate: Untrusted workspace"; }
            }
            requirement <'AGI-22.4'> ActionLogged {
                doc /* WHEN an enabled call runs THEN one line for it appears in the output channel */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "UI-control gate: Action logged"; }
            }
        }
        requirement <'AGI-23'> AllowlistedEditorCommands {
            doc /* `sysml_ui_command` SHALL run only commands on a fixed allowlist: `sysml.*` (delete commands included) and core undo, redo, save, save all, back, forward, close editor and close all editors. Other ids SHALL be refused; file-path arguments SHALL resolve inside the workspace. Prompts, including delete confirmations, SHALL be answered with `sysml_ui_answer` and logged. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Allowlisted editor commands"; }
            @Status { value = "implemented"; }
            requirement <'AGI-23.1'> AllowedCommand {
                doc /* WHEN an agent runs `sysml.newDiagram` with a package argument THEN the command runs and the result lists any prompt now open */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Allowlisted editor commands: Allowed command"; }
            }
            requirement <'AGI-23.2'> DeleteConfirmation {
                doc /* WHEN an agent runs a delete command THEN a confirmation is open until answered, and the answer is logged */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Allowlisted editor commands: Delete confirmation"; }
            }
            requirement <'AGI-23.3'> UnlistedCommand {
                doc /* WHEN an agent runs `workbench.action.terminal.new` THEN the call is refused and nothing runs */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Allowlisted editor commands: Unlisted command"; }
            }
            requirement <'AGI-23.4'> PathOutsideTheWorkspace {
                doc /* WHEN a command argument is a path outside the workspace THEN the call is refused */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Allowlisted editor commands: Path outside the workspace"; }
            }
        }
        requirement <'AGI-24'> DiagramWebviewActions {
            doc /* `sysml_ui_diagram` SHALL perform on an open diagram the gestures the integration tests use (select, multi-select, drag, resize, rubber-band, keys, context menu and its items, palette, drop, inline edit, toggles) and SHALL return the observed state after the gesture settles. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Diagram webview actions"; }
            @Status { value = "implemented"; }
            requirement <'AGI-24.1'> ContextMenuListedAndClicked {
                doc /* WHEN an agent opens the context menu of a node THEN the result lists the item labels, and a following call can click one by label */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Diagram webview actions: Context menu listed and clicked"; }
            }
            requirement <'AGI-24.2'> MultiSelectAndAlign {
                doc /* WHEN an agent selects three nodes with shift and clicks Align Left THEN the result shows the three left edges equal */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Diagram webview actions: Multi-select and align"; }
            }
            requirement <'AGI-24.3'> CopyAndPasteAcrossDiagrams {
                doc /* WHEN an agent presses Ctrl+C in diagram A and Ctrl+V in diagram B THEN B gains the nodes and the observation shows the clipboard held elements */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Diagram webview actions: Copy and paste across diagrams"; }
            }
        }
        requirement <'AGI-25'> RequirementsEditorActions {
            doc /* `sysml_ui_requirements` SHALL, for a package or file scope, switch between Document and Matrix, add a requirement inline, edit its text, drag a requirement in the table of contents to reorder or nest it, expand or collapse, and export the matrix. It SHALL return the metrics the integration tests read: outline, items, matrix rows, pending edits, and notice. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Requirements editor actions"; }
            @Status { value = "implemented"; }
            requirement <'AGI-25.1'> SwitchView {
                doc /* WHEN an agent switches a scope from Document to Matrix THEN the result view is `matrix` and its rows are listed */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Requirements editor actions: Switch view"; }
            }
            requirement <'AGI-25.2'> Reorder {
                doc /* WHEN an agent drags a section before another in the table of contents THEN the outline order changes and the model file text matches */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Requirements editor actions: Reorder"; }
            }
        }
        requirement <'AGI-26'> TreeActions {
            doc /* `sysml_ui_tree` SHALL list the visible tree nodes with labels and context values, select one node, collapse the tree, and invoke a view title command or a node context command offered for that node. It SHALL refuse a command not offered for the node. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Tree actions"; }
            @Status { value = "implemented"; }
            requirement <'AGI-26.1'> ContextCommand {
                doc /* WHEN an agent invokes Rename on a selected element node THEN an input box opens and is reported in the result */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Tree actions: Context command"; }
            }
            requirement <'AGI-26.2'> CommandNotOffered {
                doc /* WHEN an agent invokes a diagram-only command on a package node THEN the call is refused */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Tree actions: Command not offered"; }
            }
        }
        requirement <'AGI-27'> AnsweringPrompts {
            doc /* `sysml_ui_answer` SHALL answer the open quick pick, multi-pick, input box, confirmation, choice dialog, or save dialog: pick by label, enter text (validation messages SHALL be returned), confirm, or cancel. A save or open dialog answer SHALL resolve inside the workspace. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Answering prompts"; }
            @Status { value = "implemented"; }
            requirement <'AGI-27.1'> InputValidation {
                doc /* WHEN an input box is open and the agent enters an invalid name THEN the result carries the validation message and the box stays open */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Answering prompts: Input validation"; }
            }
            requirement <'AGI-27.2'> PickByLabel {
                doc /* WHEN a quick pick is open and the agent answers with an item label THEN the pick resolves and the command completes */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Answering prompts: Pick by label"; }
            }
        }
        requirement <'AGI-28'> UIStateObservation {
            doc /* `sysml_ui_state` SHALL report: enabled flag, active editor and its dirty flag, selection per open editor, visible menus and items, the undo and redo labels, user-visible messages (information, warning, error) since the last read, open quick picks and input boxes, navigation history, and whether the clipboard holds text, an image, or elements. A message SHALL be kept until read. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "UI state observation"; }
            @Status { value = "implemented"; }
            requirement <'AGI-28.1'> MessageObserved {
                doc /* WHEN a command shows a warning to the user THEN the next state read lists it once */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "UI state observation: Message observed"; }
            }
            requirement <'AGI-28.2'> UndoLabel {
                doc /* WHEN a model edit has been made THEN the state shows the undo label for it */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "UI state observation: Undo label"; }
            }
        }
        requirement <'AGI-29'> WebviewScreenshots {
            doc /* `sysml_ui_screenshot` SHALL return a PNG of what a webview currently displays (a diagram or the requirements editor, in the active theme, including selection, menus, legend and compartments), not the export renderer's output. Rendering SHALL stay in the webview. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Webview screenshots"; }
            @Status { value = "implemented"; }
            requirement <'AGI-29.1'> LegendVisible {
                doc /* WHEN the legend is toggled on and an agent takes a screenshot THEN the image shows the legend */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Webview screenshots: Legend visible"; }
            }
        }
        requirement <'AGI-30'> TutorGate {
            doc /* The tutor tools (`sysml_ui_highlight`, `sysml_ui_wait_for_user`) and the read-only tools `sysml_ui_state` and `sysml_ui_screenshot` SHALL be available when `sysml.agent.tutor` is on (application scope, default off) or `sysml.agent.uiControl` is on, and the workspace is trusted. With only the tutor setting on, every other UI tool SHALL be refused naming `sysml.agent.uiControl`. Every tutor call SHALL be written to the "SysML Agent UI" output channel before it runs. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Tutor gate"; }
            @Status { value = "implemented"; }
            requirement <'AGI-30.1'> TutorOnControlOff {
                doc /* WHEN only `sysml.agent.tutor` is on and an agent calls `sysml_ui_highlight`, then `sysml_ui_command` THEN the highlight runs and the command is refused naming `sysml.agent.uiControl` */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Tutor gate: Tutor on, control off"; }
            }
            requirement <'AGI-30.2'> WorkspaceSettingIgnored {
                doc /* WHEN a workspace's `.vscode/settings.json` sets `sysml.agent.tutor` on and the user setting is off THEN the tutor tools are refused */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Tutor gate: Workspace setting ignored"; }
            }
            requirement <'AGI-30.3'> UntrustedWorkspace {
                doc /* WHEN the tutor setting is on and the workspace is untrusted THEN the tutor tools refuse */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Tutor gate: Untrusted workspace"; }
            }
            requirement <'AGI-30.4'> CallLogged {
                doc /* WHEN a tutor call runs THEN one line for it appears in the output channel */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Tutor gate: Call logged"; }
            }
        }
        requirement <'AGI-31'> HighlightATarget {
            doc /* `sysml_ui_highlight` SHALL show a spotlight and a callout on a target in the diagram or requirements webview. Targets SHALL be addressed as `sysml_ui_diagram` and `sysml_ui_requirements` address them. An unknown target SHALL return an error listing valid ones. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Highlight a target"; }
            @Status { value = "implemented"; }
            requirement <'AGI-31.1'> WebviewTarget {
                doc /* WHEN an agent highlights palette item "Part" with text "Drag this onto the canvas" THEN the palette item is spotlit with the callout, and the result names the target as found */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Highlight a target: Webview target"; }
            }
            requirement <'AGI-31.2'> UnknownTarget {
                doc /* WHEN the target does not exist THEN the call fails and lists valid targets */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Highlight a target: Unknown target"; }
            }
        }
        requirement <'AGI-32'> VSCodeChromeTargets {
            doc /* For VS Code chrome (tree view title buttons, editor title actions, the Command Palette) no overlay is possible. `sysml_ui_highlight` SHALL reveal and focus the view, return a textual location, and state that no overlay was drawn. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "VS Code chrome targets"; }
            @Status { value = "implemented"; }
            requirement <'AGI-32.1'> ChromeTarget {
                doc /* WHEN an agent highlights the tree title button New File (`chrome: "treeNewFile"`) THEN the tree is revealed and focused, and the result gives its location and states that no overlay was drawn */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "VS Code chrome targets: Chrome target"; }
            }
        }
        requirement <'AGI-33'> CalloutTextIsUntrusted {
            doc /* Callout text is agent-controlled. It SHALL be rendered as plain text, never as HTML, limited to 280 characters (longer text truncated), with no links or images. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Callout text is untrusted"; }
            @Status { value = "implemented"; }
            requirement <'AGI-33.1'> MarkupInCallout {
                doc /* WHEN the text is `<img src=x onerror=...>` THEN the callout shows the characters literally and nothing executes */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Callout text is untrusted: Markup in callout"; }
            }
        }
        requirement <'AGI-34'> WaitForTheUser {
            doc /* `sysml_ui_wait_for_user` SHALL wait up to `timeoutSeconds` (default 60, maximum 300) for the next user action and return its kind and, where there is one, its id: a gesture in a webview, an executed `sysml.*` command, or a change of the selection or the active editor. It SHALL NOT return text the user typed. It SHALL return `timedOut: true` when nothing happened. It SHALL NOT run commands, gestures or answer prompts, and actions made by agent tools SHALL not be reported as user actions. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Wait for the user"; }
            @Status { value = "implemented"; }
            requirement <'AGI-34.1'> UserActs {
                doc /* WHEN the agent waits and the user places a palette element THEN the call returns the kind of that action */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Wait for the user: User acts"; }
            }
            requirement <'AGI-34.2'> Timeout {
                doc /* WHEN nothing happens within the timeout THEN the call returns `timedOut: true` */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Wait for the user: Timeout"; }
            }
            requirement <'AGI-34.3'> AgentActionNotReported {
                doc /* WHEN an agent tool changes the selection during a wait THEN that change is not returned as a user action */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Wait for the user: Agent action not reported"; }
            }
        }
        requirement <'AGI-35'> RelationshipKindsQuery {
            doc /* `sysml_relationship_kinds` SHALL return the valid relationship kinds for a source and target and the reason each other kind is refused. It SHALL NOT change the model. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Relationship kinds query"; }
            @Status { value = "implemented"; }
            requirement <'AGI-35.1'> QueryAPair {
                doc /* WHEN an agent asks for the kinds between a requirement and a part THEN the result lists satisfy as valid and gives reasons for the others */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Relationship kinds query: Query a pair"; }
            }
        }
        requirement <'AGI-36'> FindAndReplaceTool {
            doc /* `sysml_find_replace` SHALL return a preview by default and apply the replace as one edit when `apply` is true. It SHALL refuse a replace that creates a name clash. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Find and replace tool"; }
            @Status { value = "implemented"; }
            requirement <'AGI-36.1'> PreviewThenApply {
                doc /* WHEN an agent calls it without `apply`, then with `apply: true` THEN the first call changes nothing and lists the edits, and the second applies them saved at once */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Find and replace tool: Preview then apply"; }
            }
        }
        requirement <'AGI-37'> RedefineTool {
            doc /* `sysml_redefine_feature` SHALL insert a redefinition in a usage and SHALL NOT modify the definition. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Redefine tool"; }
            @Status { value = "implemented"; }
            requirement <'AGI-37.1'> RedefineThroughTheTool {
                doc /* WHEN an agent redefines an inherited feature of a usage THEN the usage gains the redefinition and the definition text is unchanged */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Redefine tool: Redefine through the tool"; }
            }
        }
        requirement <'AGI-38'> ElementReadReportsRelationshipsAndInheritedFeatures {
            doc /* `sysml_get_element` SHALL report the relationships of an element and, for a usage, its inherited features with their declaring definition. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Element read reports relationships and inherited features"; }
            @Status { value = "implemented"; }
            requirement <'AGI-38.1'> ReadAUsage {
                doc /* WHEN an agent reads a usage that inherits `mass` THEN `mass` is listed as inherited with its declaring definition */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Element read reports relationships and inherited features: Read a usage"; }
            }
        }
        requirement <'AGI-39'> ToolsForParityFeatures {
            doc /* Agent tools SHALL cover duplicate, delete impact, expressions, visibility, diagram view state, timeslices, variations, requirement parts, package export, related elements and shown-in, each reporting a refusal reason. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Tools for parity features"; }
            @Status { value = "implemented"; }
            requirement <'AGI-39.1'> DuplicateByTool {
                doc /* WHEN an agent calls `sysml_duplicate_element` on a part THEN a copy is saved and its id returned */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Tools for parity features: Duplicate by tool"; }
            }
        }
        requirement <'AGI-40'> ValidationReportsRules {
            doc /* `sysml_validate` SHALL report specification rule diagnostics with the element and the rule, and one error for an incomplete redefinition. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Validation reports rules"; }
            @Status { value = "implemented"; }
            requirement <'AGI-40.1'> RuleDiagnostic {
                doc /* WHEN a model breaks a checked rule THEN the result names the element and rule id */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Validation reports rules: Rule diagnostic"; }
            }
        }
        requirement <'AGI-41'> UseCaseTools {
            doc /* Agent tools SHALL create `use case def`, `use case`, `actor`, `subject` and `include use case`, and `sysml_relationship_kinds` SHALL report `include` where the target is a use case. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Use case tools"; }
            @Status { value = "implemented"; }
            requirement <'AGI-41.1'> IncludeItem {
                doc /* WHEN an agent creates an include from a use case to another use case THEN `include use case` is saved at once */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Use case tools: Include"; }
            }
        }
        requirement <'AGI-42'> EditorContextReportsEverySelection {
            doc /* `sysml_get_editor_context` SHALL also report the Model tree selection, the requirements editor selection, the element at the text cursor or selection, and the surface used last, as additive fields. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Editor context reports every selection"; }
            @Status { value = "implemented"; }
            requirement <'AGI-42.1'> TreeSelection {
                doc /* WHEN the user selects a part in the tree and calls the tool THEN the tree field lists its qualified name and the last surface is tree */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Editor context reports every selection: Tree selection"; }
            }
            requirement <'AGI-42.2'> TextSelection {
                doc /* WHEN the user selects text covering two elements in a `.sysml` editor THEN both elements are reported */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Editor context reports every selection: Text selection"; }
            }
        }
        requirement <'AGI-43'> CrossingsInValidation {
            doc /* `sysml_validate` and `sysml_read_diagram` SHALL report the line crossings of an open diagram as pairs of lines, and the Problems panel SHALL show one `edge-crossings` warning per diagram, governed by `sysml.diagram.lint.crossings` (`off`, `info`, `warning`; default `warning`) and a minimum count. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Crossings in validation"; }
            @Status { value = "implemented"; }
            requirement <'AGI-43.1'> CrossingWarning {
                doc /* WHEN an open diagram has three crossings THEN one warning lists them and `sysml_validate` returns the same pairs */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Crossings in validation: Crossing warning"; }
            }
            requirement <'AGI-43.2'> ClosedDiagram {
                doc /* WHEN the diagram is not open THEN the last count is kept and the message says it was measured when last open */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Crossings in validation: Closed diagram"; }
            }
        }
        requirement <'AGI-44'> DriverGesturesSendTheRealSequence {
            doc /* The `dblclick` gesture of `sysml_ui_diagram` SHALL send pointerdown, pointerup and click twice, so it follows the path a user takes. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Driver gestures send the real sequence"; }
            @Status { value = "implemented"; }
            requirement <'AGI-44.1'> AgentDoubleClick {
                doc /* WHEN an agent sends a `dblclick` on a node description THEN the description editor opens through the same path as a real double-click */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Driver gestures send the real sequence: Agent double-click"; }
            }
        }
        requirement <'AGI-45'> CLIFirstForModelWork {
            doc /* Skills and `sysml_guide` topics SHALL teach agents to write new content as SysML text, to read, check and refactor the model through `sysml` CLI subcommands, and to use MCP tools for UI and live-session work (`sysml_ui_*`, screenshots, editor context, live-webview tools). `sysml mcp` SHALL keep serving the full tool contract. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "CLI first for model work"; }
            @Status { value = "implemented"; }
            requirement <'AGI-45.1'> GuideTopic {
                doc /* WHEN an agent reads the `sysml-modeling` topic THEN it shows `sysml check`, `query`, `create`, `validate` and the edit verbs with `--format json`, and states that MCP serves clients without a shell */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "CLI first for model work: Guide topic"; }
            }
            requirement <'AGI-45.2'> AgentWithoutAShell {
                doc /* WHEN an MCP-only client lists tools THEN all model and UI tools of the contract are present */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "CLI first for model work: Agent without a shell"; }
            }
        }
        requirement <'AGI-46'> DiscoveryNeverGuesses {
            doc /* `sysml mcp` SHALL NOT silently choose between several live servers for a workspace; it SHALL report the clash and fail unless `--pid`, `--prefer-dev` or `SYSML_SERVER_PID` selects one. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Discovery never guesses"; }
            @Status { value = "implemented"; }
            requirement <'AGI-46.1'> Issue453 {
                doc /* WHEN an installed 0.6.0 window and a v0.8.0 development host are both open on the folder and the bridge starts without a selector THEN it lists both servers and fails instead of connecting to the 0.6.0 window */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Discovery never guesses: Issue 453"; }
            }
            requirement <'AGI-46.2'> DevHostChosen {
                doc /* WHEN `sysml mcp --prefer-dev` starts in the same situation THEN it connects to the development host */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Discovery never guesses: Dev host chosen"; }
            }
        }
        requirement <'AGI-47'> TextFirstServerInstructions {
            doc /* The MCP server instructions SHALL say to write new content as SysML text and run `sysml check`, and SHALL NOT say to edit only through the tools. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Text-first server instructions"; }
            @Status { value = "implemented"; }
            requirement <'AGI-47.1'> InstructionsRead {
                doc /* WHEN an agent connects THEN the instructions name `sysml check` and list rename, delete, move and redefine as tool tasks */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "Text-first server instructions: Instructions read"; }
            }
        }
        requirement <'AGI-48'> ADeletedDiagramFileIsNotReportedAsExisting {
            doc /* When the file of a diagram is missing on disk, the tools SHALL treat it as not existing, even while an editor still holds its document: `sysml_read_diagram` and `sysml_layout_diagram` SHALL answer that there is no such file, and `sysml_build_diagrams` SHALL write a listed file again and report it as created. If the open document has unsaved changes, the answer SHALL say so and the changes SHALL NOT be discarded. A new diagram that was never saved has no file yet and SHALL still be listed, read and laid out; its path is not free for `sysml_create_diagram`. */
            @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "A deleted diagram file is not reported as existing"; }
            @Status { value = "implemented"; }
            requirement <'AGI-48.1'> DeletedWhileOpen {
                doc /* WHEN a diagram file listed in `diagrams.toml` is deleted while its editor is open without unsaved changes, and `sysml_build_diagrams` runs THEN the file is written again and counted as created */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "A deleted diagram file is not reported as existing: Deleted while open"; }
            }
            requirement <'AGI-48.2'> DeletedWhileOpenWithChanges {
                doc /* WHEN the same happens to an editor that holds unsaved changes THEN the file is not written over them and the answer says that the open editor holds unsaved changes */
                @SpecRef { spec = "openspec/specs/agent-integration/spec.md"; title = "A deleted diagram file is not reported as existing: Deleted while open with changes"; }
            }
        }
        requirement <'AGI-49'> MetadataAndAttributeValuesInElementDetails {
            doc /* `sysml_get_element` SHALL return, for each annotation of the element, its name and its values, and for each attribute that the element gives a value, the name and the value. Text values SHALL be returned without quotation marks and escapes. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/agent-integration/spec.md"; title = "Metadata and attribute values in element details"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'AGI-49.1'> WhyIsThisRequired {
                doc /* WHEN an agent reads a requirement that has a status and a rationale with quotation marks THEN the answer holds the word of the status and the text of the rationale as it was written */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/agent-integration/spec.md"; title = "Metadata and attribute values in element details: Why is this required"; }
            }
            requirement <'AGI-49.2'> AnnotationWithoutValues {
                doc /* WHEN an element carries a tag without values THEN the answer names the tag, as before */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/agent-integration/spec.md"; title = "Metadata and attribute values in element details: Annotation without values"; }
            }
        }
    }
    satisfy AgentIntegrationCapability::ExtensionHostedMCPServer by McpServerStructure::SysmlMcpCommand;
    satisfy AgentIntegrationCapability::ExtensionHostedMCPServer by LanguageServerStructure::SocketHub;
    satisfy AgentIntegrationCapability::ExtensionHostedMCPServer by McpServerStructure::NodeBridge;
    satisfy AgentIntegrationCapability::VSCodeLanguageModelToolsChannel by McpServerStructure::AgentChannelHost;
    satisfy AgentIntegrationCapability::VSCodeLanguageModelToolsChannel by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::ReadModelStructure by RustCoreEditStructure::ToolDispatch;
    satisfy AgentIntegrationCapability::ValidateModel by RustCoreEditStructure::ToolDispatch;
    satisfy AgentIntegrationCapability::ValidateModel by LanguageServerStructure::SocketHub;
    satisfy AgentIntegrationCapability::PublishedToolContract by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::PublishedToolContract by RustCoreEditStructure::ToolDispatch;
    satisfy AgentIntegrationCapability::ListDiagrams by RustCoreEditStructure::DiagramTools;
    satisfy AgentIntegrationCapability::ReadDiagramAsStructureAndImage by RustCoreEditStructure::DiagramTools;
    satisfy AgentIntegrationCapability::ReadDiagramAsStructureAndImage by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy AgentIntegrationCapability::GenerateDiagrams by RustCoreEditStructure::DiagramTools;
    satisfy AgentIntegrationCapability::EditDiagramContents by RustCoreEditStructure::DiagramTools;
    satisfy AgentIntegrationCapability::EditDiagramContents by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy AgentIntegrationCapability::AgentDiagramEditsApplyDirectlyAndAreUndoable by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy AgentIntegrationCapability::AgentDiagramEditsApplyDirectlyAndAreUndoable by RustCoreEditStructure::DiagramTools;
    satisfy AgentIntegrationCapability::LiveViewsReflectAgentEdits by ExtensionHostStructure::ModelMirror;
    satisfy AgentIntegrationCapability::LiveViewsReflectAgentEdits by ExtensionHostStructure::ModelTreeView;
    satisfy AgentIntegrationCapability::LiveViewsReflectAgentEdits by ExtensionHostStructure::RequirementsHost;
    satisfy AgentIntegrationCapability::LiveViewsReflectAgentEdits by ExtensionHostDiagramStructure::DiagramState;
    satisfy AgentIntegrationCapability::ReadWhatTheUserIsLookingAt by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::ReadWhatTheUserIsLookingAt by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy AgentIntegrationCapability::BehaviorParityWithTheGUI by RustCoreEditStructure::ToolDispatch;
    satisfy AgentIntegrationCapability::BehaviorParityWithTheGUI by McpServerStructure::ToolCallRouter;
    satisfy AgentIntegrationCapability::EditTheModel by RustCoreEditStructure::ModelEditTools;
    satisfy AgentIntegrationCapability::EditTheModel by RustCoreEditStructure::RenameMove;
    satisfy AgentIntegrationCapability::EditTheModel by RustCoreEditStructure::RelationEdits;
    satisfy AgentIntegrationCapability::ReadRequirementsDocument by RustCoreEditStructure::RequirementsTools;
    satisfy AgentIntegrationCapability::EditRequirements by RustCoreEditStructure::RequirementsTools;
    satisfy AgentIntegrationCapability::EditRequirements by RustCoreEditStructure::RequirementEdits;
    satisfy AgentIntegrationCapability::EditRequirements by RustCoreEditStructure::RelationEdits;
    satisfy AgentIntegrationCapability::AgentToolsCoverBehaviourDiagrams by RustCoreEditStructure::DiagramTools;
    satisfy AgentIntegrationCapability::AgentToolsCoverBehaviourDiagrams by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy AgentIntegrationCapability::AgentToolsEditBehaviour by RustCoreEditStructure::ModelEditTools;
    satisfy AgentIntegrationCapability::AgentToolsEditBehaviour by RustCoreEditStructure::BehaviourEdits;
    satisfy AgentIntegrationCapability::FeatureDirectionInReadTools by RustCoreEditStructure::ToolDispatch;
    satisfy AgentIntegrationCapability::ReadVerificationMatrixTool by RustCoreEditStructure::RequirementsTools;
    satisfy AgentIntegrationCapability::ImageFormatAndAspectTools by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy AgentIntegrationCapability::ImageFormatAndAspectTools by RustCoreEditStructure::DiagramTools;
    satisfy AgentIntegrationCapability::UIControlGate by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::UIControlGate by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::AllowlistedEditorCommands by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::AllowlistedEditorCommands by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::DiagramWebviewActions by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::DiagramWebviewActions by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::RequirementsEditorActions by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::RequirementsEditorActions by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::TreeActions by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::TreeActions by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::AnsweringPrompts by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::AnsweringPrompts by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::UIStateObservation by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::UIStateObservation by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::WebviewScreenshots by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::WebviewScreenshots by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::TutorGate by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::TutorGate by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::HighlightATarget by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::HighlightATarget by DiagramWebviewStructure::WebviewSupport;
    satisfy AgentIntegrationCapability::VSCodeChromeTargets by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::VSCodeChromeTargets by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::CalloutTextIsUntrusted by DiagramWebviewStructure::WebviewSupport;
    satisfy AgentIntegrationCapability::WaitForTheUser by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::WaitForTheUser by McpServerStructure::EditorUiDriver;
    satisfy AgentIntegrationCapability::RelationshipKindsQuery by RustCoreEditStructure::RelationEdits;
    satisfy AgentIntegrationCapability::RelationshipKindsQuery by RustCoreEditStructure::ToolDispatch;
    satisfy AgentIntegrationCapability::FindAndReplaceTool by RustCoreEditStructure::ModelEditTools;
    satisfy AgentIntegrationCapability::FindAndReplaceTool by RustCoreEditStructure::RenameMove;
    satisfy AgentIntegrationCapability::RedefineTool by RustCoreEditStructure::ModelEditTools;
    satisfy AgentIntegrationCapability::RedefineTool by RustCoreEditStructure::RelationEdits;
    satisfy AgentIntegrationCapability::ElementReadReportsRelationshipsAndInheritedFeatures by RustCoreEditStructure::ToolDispatch;
    satisfy AgentIntegrationCapability::ToolsForParityFeatures by RustCoreEditStructure::ModelEditTools;
    satisfy AgentIntegrationCapability::ToolsForParityFeatures by RustCoreEditStructure::DiagramTools;
    satisfy AgentIntegrationCapability::ToolsForParityFeatures by RustCoreEditStructure::RenameMove;
    satisfy AgentIntegrationCapability::ToolsForParityFeatures by RustCoreEditStructure::ToolDispatch;
    satisfy AgentIntegrationCapability::ValidationReportsRules by RustCoreStructure::Validator;
    satisfy AgentIntegrationCapability::ValidationReportsRules by RustCoreEditStructure::ToolDispatch;
    satisfy AgentIntegrationCapability::UseCaseTools by RustCoreEditStructure::BehaviourEdits;
    satisfy AgentIntegrationCapability::UseCaseTools by RustCoreEditStructure::RelationEdits;
    satisfy AgentIntegrationCapability::EditorContextReportsEverySelection by McpServerStructure::AgentTools;
    satisfy AgentIntegrationCapability::CrossingsInValidation by ExtensionHostDiagramStructure::DiagramLint;
    satisfy AgentIntegrationCapability::CrossingsInValidation by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy AgentIntegrationCapability::DriverGesturesSendTheRealSequence by DiagramWebviewStructure::Renderer;
    satisfy AgentIntegrationCapability::DriverGesturesSendTheRealSequence by DiagramWebviewStructure::WebviewSupport;
    satisfy AgentIntegrationCapability::CLIFirstForModelWork by CliStructure::SkillsInstall;
    satisfy AgentIntegrationCapability::CLIFirstForModelWork by RustCoreEditStructure::ToolDispatch;
    satisfy AgentIntegrationCapability::CLIFirstForModelWork by McpServerStructure::AgentGuides;
    satisfy AgentIntegrationCapability::DiscoveryNeverGuesses by McpServerStructure::SysmlMcpCommand;
    satisfy AgentIntegrationCapability::DiscoveryNeverGuesses by CliStructure::HeadlessAccess;
    // sysml mcp does not send the server instructions today (mcp.rs, initialize answer); only the server in the extension does (src/mcp/server.ts). A fix is planned for v0.14.0; the status stays implemented until it lands.
    satisfy AgentIntegrationCapability::TextFirstServerInstructions by McpServerStructure::HttpServer;
    satisfy AgentIntegrationCapability::TextFirstServerInstructions by McpServerStructure::SysmlMcpCommand;
    satisfy AgentIntegrationCapability::TextFirstServerInstructions by McpServerStructure::AgentGuides;
    satisfy AgentIntegrationCapability::ADeletedDiagramFileIsNotReportedAsExisting by ExtensionHostDiagramStructure::DiagramAgentService;
    satisfy AgentIntegrationCapability::ADeletedDiagramFileIsNotReportedAsExisting by McpServerStructure::ToolCallRouter;
    satisfy AgentIntegrationCapability::MetadataAndAttributeValuesInElementDetails by RustCoreEditStructure::RequirementsTools;
    satisfy AgentIntegrationCapability::MetadataAndAttributeValuesInElementDetails by RustCoreEditStructure::ToolDispatch;
    // derived from 26 of 49 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy AgentIntegrationCapability by RustCoreStructure::RustCore;
    // derived from 22 of 49 requirements (leaves of McpServer satisfy them); not a judgement of its own
    satisfy AgentIntegrationCapability by McpServerStructure::McpServer;
    // derived from 9 of 49 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy AgentIntegrationCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 3 of 49 requirements (leaves of DiagramWebview satisfy them); not a judgement of its own
    satisfy AgentIntegrationCapability by DiagramWebviewStructure::DiagramWebview;
}

_Exported from package `ReqAgentIntegration` on 2026-12-24T15:21:29Z. A snapshot: regenerate it to refresh._

# ReqAgentIntegration <!-- qn: ReqAgentIntegration -->

1 **AGI AgentIntegrationCapability** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability -->

The MCP server, tools, and guides through which agents read, edit, test, and are taught the model, diagrams, and UI.

- Satisfied by: RustCore, McpServer, ExtensionHost, DiagramWebview

1.1 **AGI-01 ExtensionHostedMCPServer** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ExtensionHostedMCPServer -->

The MCP server SHALL be served by `sysml mcp` through the workspace language server, exposing the published tool contract to any MCP-compliant agent on the same machine. Model tools SHALL work while VS Code is closed through a headless server; tools that need the editor UI SHALL require VS Code open on the workspace. The extension SHALL also host an MCP server of its own with the same tools, unless `sysml.agent.channels` is `lmTools`.

- Satisfied by: SysmlMcpCommand, SocketHub, NodeBridge

1.1.1 **AGI-01.1 ExternalAgentConnects** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ExtensionHostedMCPServer::ExternalAgentConnects -->

WHEN VS Code is open on the workspace and an MCP client connects using the documented configuration THEN the server lists its tools and every read and write tool works against that workspace, including unsaved buffers

1.1.2 **AGI-01.2 DiscoveryInVSCode** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ExtensionHostedMCPServer::DiscoveryInVSCode -->

WHEN `sysml.agent.channels` is `mcp` THEN the extension's MCP server is registered with VS Code, so in-editor agents can use it without manual configuration; with `both` (the default) it is not registered, so they see each tool once, as a Language Model Tool

1.1.3 **AGI-01.3 VSCodeNotRunning** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ExtensionHostedMCPServer::VSCodeNotRunning -->

WHEN an MCP client connects while VS Code is not open THEN model read and write tools work against disk files and UI tools fail with a message stating that VS Code must be open on the workspace

1.1.4 **AGI-01.4 ContractUnchanged** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ExtensionHostedMCPServer::ContractUnchanged -->

WHEN the tool list is compared with `schemas/mcp-tools.schema.json` THEN names, inputs and outputs are identical

1.2 **AGI-02 VSCodeLanguageModelToolsChannel** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::VSCodeLanguageModelToolsChannel -->

Unless `sysml.agent.channels` is `mcp`, the extension SHALL register the same agent tool set as VS Code Language Model Tools, so in-editor agents can call them without an MCP client. Each tool SHALL have the same name, input schema, result content, and behavior on both channels.

- Satisfied by: AgentChannelHost, AgentTools

1.2.1 **AGI-02.1 InEditorAgentReadsAnElement** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::VSCodeLanguageModelToolsChannel::InEditorAgentReadsAnElement -->

WHEN an in-editor agent calls the get-element tool through Language Model Tools THEN it receives the same JSON as the MCP tool returns

1.2.2 **AGI-02.2 UnsavedBuffersVisible** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::VSCodeLanguageModelToolsChannel::UnsavedBuffersVisible -->

WHEN a `.sysml` file has unsaved edits in VS Code and an agent reads it through either channel THEN the result reflects the unsaved editor content

1.2.3 **AGI-02.3 ChannelEquivalence** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::VSCodeLanguageModelToolsChannel::ChannelEquivalence -->

WHEN the same tool call is made over MCP and over Language Model Tools against the same workspace state THEN both produce identical results and identical file changes

1.3 **AGI-03 ReadModelStructure** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadModelStructure -->

Agent tools SHALL include tools to list SysML files, browse the element hierarchy, and get an element's details (kind, qualified name, type, multiplicity, documentation, owned members, relationships, source location) as structured JSON.

- Satisfied by: ToolDispatch

1.3.1 **AGI-03.1 InspectElement** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadModelStructure::InspectElement -->

WHEN an agent requests details for `VehicleModel::Vehicle` THEN it receives JSON including its kind, owned members with kinds and types, and the file and line range of its declaration

1.3.2 **AGI-03.2 DepthLimit** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadModelStructure::DepthLimit -->

WHEN an agent browses the element hierarchy without giving a depth THEN only a default number of levels is returned, each truncated element says how many members it has, and the agent can request a subtree by qualified name

1.4 **AGI-04 ValidateModel** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ValidateModel -->

Agent tools SHALL include a validate tool that reports syntax errors and unresolved names for one file or the whole workspace, each with file, line, and message. It SHALL reflect unsaved editor content, and files changed on disk by an agent SHALL be included without the agent doing anything else.

- Satisfied by: ToolDispatch, SocketHub

1.4.1 **AGI-04.1 AgentChecksItsOwnEdit** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ValidateModel::AgentChecksItsOwnEdit -->

WHEN an agent writes a `.sysml` file directly with an unclosed brace and then calls validate on it THEN the result lists the syntax error with its line

1.4.2 **AGI-04.2 UnresolvedName** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ValidateModel::UnresolvedName -->

WHEN a file declares `part engine : Engin;` and no element `Engin` is visible THEN validate reports an unresolved name at that position

1.4.3 **AGI-04.3 CleanModel** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ValidateModel::CleanModel -->

WHEN validate is called on a workspace with no problems THEN it returns an empty list

1.5 **AGI-05 PublishedToolContract** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::PublishedToolContract -->

Every agent tool SHALL declare an `outputSchema` (JSON Schema, object type, per MCP 2025-06-18) next to its input schema, and a successful call SHALL return `structuredContent` matching it, together with the same result as text for clients that ignore structured content. The input and output schema of every tool SHALL be published as [`schemas/mcp-tools.schema.json`](../../../schemas/mcp-tools.schema.json), generated from the tool definitions by `npm run generate:manifest`.

- Satisfied by: AgentTools, ToolDispatch

1.5.1 **AGI-05.1 TextResult** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::PublishedToolContract::TextResult -->

WHEN a tool's result is text (markdown or CSV) THEN it is returned as `{ "text": ... }`

1.5.2 **AGI-05.2 ErrorResult** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::PublishedToolContract::ErrorResult -->

WHEN a tool call fails THEN the error result carries no structured content

1.5.3 **AGI-05.3 ResultsValidatedInTests** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::PublishedToolContract::ResultsValidatedInTests -->

WHEN the tool tests run THEN another test validates each tool result against its output schema

1.5.4 **AGI-05.4 StructuredResult** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::PublishedToolContract::StructuredResult -->

WHEN an agent calls validate over MCP THEN the result carries `structuredContent` with a `problems` list that validates against the validate tool's output schema in `schemas/mcp-tools.schema.json`, and the text content holds the same JSON

1.5.5 **AGI-05.5 ContractFileStale** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::PublishedToolContract::ContractFileStale -->

WHEN a tool definition or output schema changes and `schemas/mcp-tools.schema.json` is not regenerated THEN the unit tests fail until `npm run generate:manifest` is run

1.6 **AGI-06 ListDiagrams** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ListDiagrams -->

Agent tools SHALL include a tool that lists the diagram files in the workspace with each diagram's kind and root element.

- Satisfied by: DiagramTools

1.6.1 **AGI-06.1 List** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ListDiagrams::List -->

WHEN an agent lists diagrams in a workspace containing `vehicle.sysmld` THEN the result includes its path, kind, and root element

1.7 **AGI-07 ReadDiagramAsStructureAndImage** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadDiagramAsStructureAndImage -->

A read-diagram tool SHALL return a structured JSON description of a diagram (kind, root, nodes and edges with resolved element names, kinds, types, containment, positions, and unresolved references) and, when requested, a PNG image of the diagram, drawn by the same renderer as the diagram editor. Reading SHALL NOT require the user to have opened the diagram first.

- Satisfied by: DiagramTools, DiagramAgentService

1.7.1 **AGI-07.1 ReadWithImage** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadDiagramAsStructureAndImage::ReadWithImage -->

WHEN an agent calls read-diagram on `vehicle.sysmld` with image requested THEN the result contains the JSON description and an `image/png` content item showing the diagram as the editor draws it

1.7.2 **AGI-07.2 DiagramNotOpen** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadDiagramAsStructureAndImage::DiagramNotOpen -->

WHEN an agent requests an image of a diagram that is not open in any editor THEN the image is still returned, and the user's active editor and focus are unchanged

1.7.3 **AGI-07.3 ReadWithoutImage** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadDiagramAsStructureAndImage::ReadWithoutImage -->

WHEN an agent calls read-diagram without requesting an image THEN only the JSON description is returned

1.7.4 **AGI-07.4 ImageThroughLanguageModelTools** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadDiagramAsStructureAndImage::ImageThroughLanguageModelTools -->

WHEN an in-editor agent requests the image through Language Model Tools THEN the PNG is returned as an image data part

1.8 **AGI-08 GenerateDiagrams** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::GenerateDiagrams -->

Agent tools SHALL include a tool to create a diagram file from a root element and diagram kind, optionally restricted to a list of elements, returning the new diagram's path and description.

- Satisfied by: DiagramTools

1.8.1 **AGI-08.1 GenerateGeneralView** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::GenerateDiagrams::GenerateGeneralView -->

WHEN an agent requests a General View of `VehicleModel::Vehicle` THEN a new `.sysmld` file is written listing `Vehicle` and its direct members, and they are laid out automatically when the diagram is first rendered

1.9 **AGI-09 EditDiagramContents** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::EditDiagramContents -->

Agent tools SHALL include tools to add existing elements to a diagram, remove elements from a diagram, and re-run automatic layout. These tools SHALL change only the diagram file.

- Satisfied by: DiagramTools, DiagramAgentService

1.9.1 **AGI-09.1 RemoveFromDiagram** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::EditDiagramContents::RemoveFromDiagram -->

WHEN an agent calls remove-from-diagram on `engine` THEN only the diagram file changes

1.10 **AGI-10 AgentDiagramEditsApplyDirectlyAndAreUndoable** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AgentDiagramEditsApplyDirectlyAndAreUndoable -->

Agent diagram edits SHALL be applied immediately, without an approval prompt beyond any confirmation the agent harness itself imposes, and each tool call SHALL be one undo step for the user. Creating a diagram SHALL write the new file to disk. Changes to a diagram that is open in an editor SHALL be left unsaved, like a person's layout changes, until the user saves the diagram; changes to a diagram that is not open SHALL be written to disk.

- Satisfied by: DiagramAgentService, DiagramTools

1.10.1 **AGI-10.1 UserUndoesAgentChange** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AgentDiagramEditsApplyDirectlyAndAreUndoable::UserUndoesAgentChange -->

WHEN an agent adds an element to an open diagram and the user then invokes Undo THEN the node is removed from the diagram

1.10.2 **AGI-10.2 OpenDiagramStaysUnsaved** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AgentDiagramEditsApplyDirectlyAndAreUndoable::OpenDiagramStaysUnsaved -->

WHEN an agent re-runs layout on a diagram that is open in an editor THEN the editor shows the new layout and marks the diagram as having unsaved changes, and the file on disk is unchanged

1.10.3 **AGI-10.3 DiagramNotOpen** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AgentDiagramEditsApplyDirectlyAndAreUndoable::DiagramNotOpen -->

WHEN an agent adds an element to a diagram that is not open in any editor THEN the `.sysmld` file on disk contains the change

1.11 **AGI-11 LiveViewsReflectAgentEdits** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::LiveViewsReflectAgentEdits -->

Changes made through either channel SHALL be reflected in the tree, open diagrams, and requirements editors without reopening them.

- Satisfied by: ModelMirror, ModelTreeView, RequirementsHost, DiagramState

1.11.1 **AGI-11.1 DiagramOpenDuringAgentEdit** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::LiveViewsReflectAgentEdits::DiagramOpenDuringAgentEdit -->

WHEN a diagram is open and an agent adds an element to it via either channel THEN the open editor shows the new node without reopening

1.12 **AGI-12 ReadWhatTheUserIsLookingAt** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadWhatTheUserIsLookingAt -->

An agent tool `sysml_get_editor_context` SHALL return the active diagram (workspace-relative path, kind, root element and `focused`) or none, the diagram element under the pointer, the selected elements, and the other open diagrams. The active diagram SHALL be the one in the active tab or, when that is not a diagram, the last active diagram panel if still visible. The tool SHALL be read-only and available over both agent channels.

- Satisfied by: AgentTools, DiagramAgentService

1.12.1 **AGI-12.1 ElementIdentification** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadWhatTheUserIsLookingAt::ElementIdentification -->

WHEN the result names a hovered or selected element THEN it identifies it as `sysml_read_diagram` does: qualified name, or locator for an unnamed statement, plus its diagram node or edge id

1.12.2 **AGI-12.2 PointerOverANode** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadWhatTheUserIsLookingAt::PointerOverANode -->

WHEN the user has `vehicle-general.sysmld` open in the active tab with the pointer over the `engine` node, and an agent calls `sysml_get_editor_context` THEN the result names `vehicle-general.sysmld`, its kind, and `VehicleModel::Vehicle::engine` as the hovered element

1.12.3 **AGI-12.3 PointerOverALine** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadWhatTheUserIsLookingAt::PointerOverALine -->

WHEN the pointer is over a transition line THEN the hovered element is that transition, identified by its locator, with its source and target

1.12.4 **AGI-12.4 PointerOutsideTheDiagram** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadWhatTheUserIsLookingAt::PointerOutsideTheDiagram -->

WHEN the pointer is not over any element, or has left the diagram, or the diagram panel is hidden THEN the hovered element is none; the diagram is still reported while it is visible

1.12.5 **AGI-12.5 TheUserIsInTheChat** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadWhatTheUserIsLookingAt::TheUserIsInTheChat -->

WHEN the active tab is not a diagram, but a diagram panel that was active last is still visible THEN the result reports that diagram with `focused: false`, with its selection, and its hovered element unless the pointer has left it

1.12.6 **AGI-12.6 NoDiagramActive** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadWhatTheUserIsLookingAt::NoDiagramActive -->

WHEN no diagram panel is visible (no editor is open, or only text editors are visible) THEN the result says no diagram is active (`activeDiagram` is null), and lists the diagrams open in other tabs by path

1.13 **AGI-13 BehaviorParityWithTheGUI** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::BehaviorParityWithTheGUI -->

Model-changing agent tools, on either channel, SHALL follow the same model-synchronization rules as GUI edits: minimal format-preserving text edits, valid generated SysML v2 text, refusal on files with parse errors, and diagram reference maintenance on rename.

- Satisfied by: ToolDispatch, ToolCallRouter

1.13.1 **AGI-13.1 AgentAddsAPart** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::BehaviorParityWithTheGUI::AgentAddsAPart -->

WHEN an agent calls the add-element tool to add `part engine : Engine` to `VehicleModel::Vehicle` THEN the `.sysml` file receives the same text edit the diagram palette would produce

1.14 **AGI-14 EditTheModel** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::EditTheModel -->

Agent tools SHALL include tools to create elements (optionally placing them on a diagram), delete elements from the model, rename elements, set element properties, and create connections and satisfy relationships.

- Satisfied by: ModelEditTools, RenameMove, RelationEdits

1.14.1 **AGI-14.1 CreateAndPlace** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::EditTheModel::CreateAndPlace -->

WHEN an agent creates `part battery : Battery` in `VehicleModel::Vehicle` with placement on `vehicle.sysmld` THEN the declaration is added to the `.sysml` file and a `battery` node appears on the diagram

1.14.2 **AGI-14.2 DeleteVersusRemove** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::EditTheModel::DeleteVersusRemove -->

WHEN an agent calls delete-element on `engine` THEN the declaration is removed from the `.sysml` file, unlike remove-from-diagram, which changes only the diagram

1.15 **AGI-15 ReadRequirementsDocument** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadRequirementsDocument -->

Agent tools SHALL include a tool that returns the document view of a package as Markdown (headings with generated numbers, table of contents, paragraphs, requirement items, appendices), with each heading and requirement annotated by its qualified name.

- Satisfied by: RequirementsTools

1.15.1 **AGI-15.1 AgentReadsSpecification** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadRequirementsDocument::AgentReadsSpecification -->

WHEN an agent requests the document for `VehicleSpec` THEN it receives Markdown matching the document view's structure and numbering, with qualified names it can pass to edit tools

1.16 **AGI-16 EditRequirements** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::EditRequirements -->

Agent tools SHALL include tools to create a requirement and to add satisfy, verify, and derivation relationships, producing the same text as the requirements editor.

- Satisfied by: RequirementsTools, RequirementEdits, RelationEdits

1.16.1 **AGI-16.1 AgentAddsDerivation** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::EditRequirements::AgentAddsDerivation -->

WHEN an agent adds a derivation from `massLimit` to `chassisMass` THEN the model receives the same `#derivation connection` text the requirements editor would produce

1.17 **AGI-17 AgentToolsCoverBehaviourDiagrams** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AgentToolsCoverBehaviourDiagrams -->

The diagram tools (list, read as JSON and PNG, generate, add, remove, re-run layout) SHALL work for Action Flow, State Transition, and Sequence views. The JSON description SHALL include successions, transitions with their trigger, guard, and effect, and messages with their order.

- Satisfied by: DiagramTools, DiagramAgentService

1.17.1 **AGI-17.1 GenerateAStateDiagram** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AgentToolsCoverBehaviourDiagrams::GenerateAStateDiagram -->

WHEN an agent requests a State Transition View of a state definition THEN a `.sysmld` file is written listing its states and transitions, and reading it returns them in the JSON description and in the image

1.18 **AGI-18 AgentToolsEditBehaviour** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AgentToolsEditBehaviour -->

Agent tools SHALL be able to create and delete actions, states, successions, transitions, and messages, producing the same text as the behaviour diagrams.

- Satisfied by: ModelEditTools, BehaviourEdits

1.18.1 **AGI-18.1 AgentAddsATransition** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AgentToolsEditBehaviour::AgentAddsATransition -->

WHEN an agent creates a transition from `off` to `on` with trigger `TurnOn` THEN the model receives the same transition text the State Transition View would produce

1.19 **AGI-19 FeatureDirectionInReadTools** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::FeatureDirectionInReadTools -->

Agent read tools SHALL report the direction (`in`, `out`, `inout`) of features.

- Satisfied by: ToolDispatch

1.19.1 **AGI-19.1 ReadADirectedFeature** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::FeatureDirectionInReadTools::ReadADirectedFeature -->

WHEN an agent reads part def `Frigate` with `out defenseStatus : ShipReport;` THEN the feature is reported with direction `out`

1.20 **AGI-20 ReadVerificationMatrixTool** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadVerificationMatrixTool -->

The agent tool `sysml_read_verification_matrix` SHALL return the matrix for a scope with the same rows, columns, and status as the editor.

- Satisfied by: RequirementsTools

1.20.1 **AGI-20.1 ReadAMatrix** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ReadVerificationMatrixTool::ReadAMatrix -->

WHEN an agent calls `sysml_read_verification_matrix` on a requirements package THEN it gets one row per requirement with satisfied by, method, verified by, and status

1.21 **AGI-21 ImageFormatAndAspectTools** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ImageFormatAndAspectTools -->

`sysml_read_diagram` SHALL accept `format` of `png` (default) or `svg` with `includeImage`. A write tool SHALL show or hide a node's parts and ports and apply or clear an aspect. In an untrusted workspace the write tool SHALL refuse; each result SHALL say it is a layout edit.

- Satisfied by: DiagramAgentService, DiagramTools

1.21.1 **AGI-21.1 SVGImage** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ImageFormatAndAspectTools::SVGImage -->

WHEN an agent reads a diagram with `includeImage` and `format: "svg"` THEN the result carries SVG text

1.21.2 **AGI-21.2 UntrustedWorkspace** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ImageFormatAndAspectTools::UntrustedWorkspace -->

WHEN the workspace is untrusted and an agent applies an aspect THEN the call is refused

1.22 **AGI-22 UIControlGate** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::UIControlGate -->

The UI-control tools SHALL be available only when the setting `sysml.agent.uiControl` is on (user-level only, default off) and the workspace is trusted. Otherwise each call SHALL be refused with a reason naming the missing condition. Every UI action SHALL be written to the "SysML Agent UI" output channel with tool, target and arguments, whether or not it succeeded.

- Satisfied by: AgentTools, EditorUiDriver

1.22.1 **AGI-22.1 SettingOff** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::UIControlGate::SettingOff -->

WHEN `sysml.agent.uiControl` is off and an agent calls `sysml_ui_command` THEN the call is refused and the reason names the setting

1.22.2 **AGI-22.2 WorkspaceSettingIgnored** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::UIControlGate::WorkspaceSettingIgnored -->

WHEN a workspace's `.vscode/settings.json` sets `sysml.agent.uiControl` on and the user setting is off THEN the tools are refused

1.22.3 **AGI-22.3 UntrustedWorkspace** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::UIControlGate::UntrustedWorkspace -->

WHEN the setting is on and the workspace is untrusted THEN every UI-control tool refuses, and the observation tool still answers `enabled: false`

1.22.4 **AGI-22.4 ActionLogged** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::UIControlGate::ActionLogged -->

WHEN an enabled call runs THEN one line for it appears in the output channel

1.23 **AGI-23 AllowlistedEditorCommands** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AllowlistedEditorCommands -->

`sysml_ui_command` SHALL run only commands on a fixed allowlist: `sysml.*` (delete commands included) and core undo, redo, save, save all, back, forward, close editor and close all editors. Other ids SHALL be refused; file-path arguments SHALL resolve inside the workspace. Prompts, including delete confirmations, SHALL be answered with `sysml_ui_answer` and logged.

- Satisfied by: AgentTools, EditorUiDriver

1.23.1 **AGI-23.1 AllowedCommand** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AllowlistedEditorCommands::AllowedCommand -->

WHEN an agent runs `sysml.newDiagram` with a package argument THEN the command runs and the result lists any prompt now open

1.23.2 **AGI-23.2 DeleteConfirmation** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AllowlistedEditorCommands::DeleteConfirmation -->

WHEN an agent runs a delete command THEN a confirmation is open until answered, and the answer is logged

1.23.3 **AGI-23.3 UnlistedCommand** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AllowlistedEditorCommands::UnlistedCommand -->

WHEN an agent runs `workbench.action.terminal.new` THEN the call is refused and nothing runs

1.23.4 **AGI-23.4 PathOutsideTheWorkspace** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AllowlistedEditorCommands::PathOutsideTheWorkspace -->

WHEN a command argument is a path outside the workspace THEN the call is refused

1.24 **AGI-24 DiagramWebviewActions** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::DiagramWebviewActions -->

`sysml_ui_diagram` SHALL perform on an open diagram the gestures the integration tests use (select, multi-select, drag, resize, rubber-band, keys, context menu and its items, palette, drop, inline edit, toggles) and SHALL return the observed state after the gesture settles.

- Satisfied by: AgentTools, EditorUiDriver

1.24.1 **AGI-24.1 ContextMenuListedAndClicked** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::DiagramWebviewActions::ContextMenuListedAndClicked -->

WHEN an agent opens the context menu of a node THEN the result lists the item labels, and a following call can click one by label

1.24.2 **AGI-24.2 MultiSelectAndAlign** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::DiagramWebviewActions::MultiSelectAndAlign -->

WHEN an agent selects three nodes with shift and clicks Align Left THEN the result shows the three left edges equal

1.24.3 **AGI-24.3 CopyAndPasteAcrossDiagrams** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::DiagramWebviewActions::CopyAndPasteAcrossDiagrams -->

WHEN an agent presses Ctrl+C in diagram A and Ctrl+V in diagram B THEN B gains the nodes and the observation shows the clipboard held elements

1.25 **AGI-25 RequirementsEditorActions** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::RequirementsEditorActions -->

`sysml_ui_requirements` SHALL, for a package or file scope, switch between Document and Matrix, add a requirement inline, edit its text, drag a requirement in the table of contents to reorder or nest it, expand or collapse, and export the matrix. It SHALL return the metrics the integration tests read: outline, items, matrix rows, pending edits, and notice.

- Satisfied by: AgentTools, EditorUiDriver

1.25.1 **AGI-25.1 SwitchView** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::RequirementsEditorActions::SwitchView -->

WHEN an agent switches a scope from Document to Matrix THEN the result view is `matrix` and its rows are listed

1.25.2 **AGI-25.2 Reorder** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::RequirementsEditorActions::Reorder -->

WHEN an agent drags a section before another in the table of contents THEN the outline order changes and the model file text matches

1.26 **AGI-26 TreeActions** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::TreeActions -->

`sysml_ui_tree` SHALL list the visible tree nodes with labels and context values, select one node, collapse the tree, and invoke a view title command or a node context command offered for that node. It SHALL refuse a command not offered for the node.

- Satisfied by: AgentTools, EditorUiDriver

1.26.1 **AGI-26.1 ContextCommand** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::TreeActions::ContextCommand -->

WHEN an agent invokes Rename on a selected element node THEN an input box opens and is reported in the result

1.26.2 **AGI-26.2 CommandNotOffered** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::TreeActions::CommandNotOffered -->

WHEN an agent invokes a diagram-only command on a package node THEN the call is refused

1.27 **AGI-27 AnsweringPrompts** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AnsweringPrompts -->

`sysml_ui_answer` SHALL answer the open quick pick, multi-pick, input box, confirmation, choice dialog, or save dialog: pick by label, enter text (validation messages SHALL be returned), confirm, or cancel. A save or open dialog answer SHALL resolve inside the workspace.

- Satisfied by: AgentTools, EditorUiDriver

1.27.1 **AGI-27.1 InputValidation** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AnsweringPrompts::InputValidation -->

WHEN an input box is open and the agent enters an invalid name THEN the result carries the validation message and the box stays open

1.27.2 **AGI-27.2 PickByLabel** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::AnsweringPrompts::PickByLabel -->

WHEN a quick pick is open and the agent answers with an item label THEN the pick resolves and the command completes

1.28 **AGI-28 UIStateObservation** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::UIStateObservation -->

`sysml_ui_state` SHALL report: enabled flag, active editor and its dirty flag, selection per open editor, visible menus and items, the undo and redo labels, user-visible messages (information, warning, error) since the last read, open quick picks and input boxes, navigation history, and whether the clipboard holds text, an image, or elements. A message SHALL be kept until read.

- Satisfied by: AgentTools, EditorUiDriver

1.28.1 **AGI-28.1 MessageObserved** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::UIStateObservation::MessageObserved -->

WHEN a command shows a warning to the user THEN the next state read lists it once

1.28.2 **AGI-28.2 UndoLabel** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::UIStateObservation::UndoLabel -->

WHEN a model edit has been made THEN the state shows the undo label for it

1.29 **AGI-29 WebviewScreenshots** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::WebviewScreenshots -->

`sysml_ui_screenshot` SHALL return a PNG of what a webview currently displays (a diagram or the requirements editor, in the active theme, including selection, menus, legend and compartments), not the export renderer's output. Rendering SHALL stay in the webview.

- Satisfied by: AgentTools, EditorUiDriver

1.29.1 **AGI-29.1 LegendVisible** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::WebviewScreenshots::LegendVisible -->

WHEN the legend is toggled on and an agent takes a screenshot THEN the image shows the legend

1.30 **AGI-30 TutorGate** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::TutorGate -->

The tutor tools (`sysml_ui_highlight`, `sysml_ui_wait_for_user`) and the read-only tools `sysml_ui_state` and `sysml_ui_screenshot` SHALL be available when `sysml.agent.tutor` is on (application scope, default off) or `sysml.agent.uiControl` is on, and the workspace is trusted. With only the tutor setting on, every other UI tool SHALL be refused naming `sysml.agent.uiControl`. Every tutor call SHALL be written to the "SysML Agent UI" output channel before it runs.

- Satisfied by: AgentTools, EditorUiDriver

1.30.1 **AGI-30.1 TutorOnControlOff** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::TutorGate::TutorOnControlOff -->

WHEN only `sysml.agent.tutor` is on and an agent calls `sysml_ui_highlight`, then `sysml_ui_command` THEN the highlight runs and the command is refused naming `sysml.agent.uiControl`

1.30.2 **AGI-30.2 WorkspaceSettingIgnored** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::TutorGate::WorkspaceSettingIgnored -->

WHEN a workspace's `.vscode/settings.json` sets `sysml.agent.tutor` on and the user setting is off THEN the tutor tools are refused

1.30.3 **AGI-30.3 UntrustedWorkspace** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::TutorGate::UntrustedWorkspace -->

WHEN the tutor setting is on and the workspace is untrusted THEN the tutor tools refuse

1.30.4 **AGI-30.4 CallLogged** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::TutorGate::CallLogged -->

WHEN a tutor call runs THEN one line for it appears in the output channel

1.31 **AGI-31 HighlightATarget** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::HighlightATarget -->

`sysml_ui_highlight` SHALL show a spotlight and a callout on a target in the diagram or requirements webview. Targets SHALL be addressed as `sysml_ui_diagram` and `sysml_ui_requirements` address them. An unknown target SHALL return an error listing valid ones.

- Satisfied by: AgentTools, WebviewSupport

1.31.1 **AGI-31.1 WebviewTarget** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::HighlightATarget::WebviewTarget -->

WHEN an agent highlights palette item "Part" with text "Drag this onto the canvas" THEN the palette item is spotlit with the callout, and the result names the target as found

1.31.2 **AGI-31.2 UnknownTarget** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::HighlightATarget::UnknownTarget -->

WHEN the target does not exist THEN the call fails and lists valid targets

1.32 **AGI-32 VSCodeChromeTargets** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::VSCodeChromeTargets -->

For VS Code chrome (tree view title buttons, editor title actions, the Command Palette) no overlay is possible. `sysml_ui_highlight` SHALL reveal and focus the view, return a textual location, and state that no overlay was drawn.

- Satisfied by: AgentTools, EditorUiDriver

1.32.1 **AGI-32.1 ChromeTarget** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::VSCodeChromeTargets::ChromeTarget -->

WHEN an agent highlights the tree title button New File (`chrome: "treeNewFile"`) THEN the tree is revealed and focused, and the result gives its location and states that no overlay was drawn

1.33 **AGI-33 CalloutTextIsUntrusted** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::CalloutTextIsUntrusted -->

Callout text is agent-controlled. It SHALL be rendered as plain text, never as HTML, limited to 280 characters (longer text truncated), with no links or images.

- Satisfied by: WebviewSupport

1.33.1 **AGI-33.1 MarkupInCallout** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::CalloutTextIsUntrusted::MarkupInCallout -->

WHEN the text is `<img src=x onerror=...>` THEN the callout shows the characters literally and nothing executes

1.34 **AGI-34 WaitForTheUser** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::WaitForTheUser -->

`sysml_ui_wait_for_user` SHALL wait up to `timeoutSeconds` (default 60, maximum 300) for the next user action and return its kind and, where there is one, its id: a gesture in a webview, an executed `sysml.*` command, or a change of the selection or the active editor. It SHALL NOT return text the user typed. It SHALL return `timedOut: true` when nothing happened. It SHALL NOT run commands, gestures or answer prompts, and actions made by agent tools SHALL not be reported as user actions.

- Satisfied by: AgentTools, EditorUiDriver

1.34.1 **AGI-34.1 UserActs** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::WaitForTheUser::UserActs -->

WHEN the agent waits and the user places a palette element THEN the call returns the kind of that action

1.34.2 **AGI-34.2 Timeout** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::WaitForTheUser::Timeout -->

WHEN nothing happens within the timeout THEN the call returns `timedOut: true`

1.34.3 **AGI-34.3 AgentActionNotReported** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::WaitForTheUser::AgentActionNotReported -->

WHEN an agent tool changes the selection during a wait THEN that change is not returned as a user action

1.35 **AGI-35 RelationshipKindsQuery** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::RelationshipKindsQuery -->

`sysml_relationship_kinds` SHALL return the valid relationship kinds for a source and target and the reason each other kind is refused. It SHALL NOT change the model.

- Satisfied by: RelationEdits, ToolDispatch

1.35.1 **AGI-35.1 QueryAPair** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::RelationshipKindsQuery::QueryAPair -->

WHEN an agent asks for the kinds between a requirement and a part THEN the result lists satisfy as valid and gives reasons for the others

1.36 **AGI-36 FindAndReplaceTool** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::FindAndReplaceTool -->

`sysml_find_replace` SHALL return a preview by default and apply the replace as one edit when `apply` is true. It SHALL refuse a replace that creates a name clash.

- Satisfied by: ModelEditTools, RenameMove

1.36.1 **AGI-36.1 PreviewThenApply** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::FindAndReplaceTool::PreviewThenApply -->

WHEN an agent calls it without `apply`, then with `apply: true` THEN the first call changes nothing and lists the edits, and the second applies them saved at once

1.37 **AGI-37 RedefineTool** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::RedefineTool -->

`sysml_redefine_feature` SHALL insert a redefinition in a usage and SHALL NOT modify the definition.

- Satisfied by: ModelEditTools, RelationEdits

1.37.1 **AGI-37.1 RedefineThroughTheTool** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::RedefineTool::RedefineThroughTheTool -->

WHEN an agent redefines an inherited feature of a usage THEN the usage gains the redefinition and the definition text is unchanged

1.38 **AGI-38 ElementReadReportsRelationshipsAndInheritedFeatures** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ElementReadReportsRelationshipsAndInheritedFeatures -->

`sysml_get_element` SHALL report the relationships of an element and, for a usage, its inherited features with their declaring definition.

- Satisfied by: ToolDispatch

1.38.1 **AGI-38.1 ReadAUsage** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ElementReadReportsRelationshipsAndInheritedFeatures::ReadAUsage -->

WHEN an agent reads a usage that inherits `mass` THEN `mass` is listed as inherited with its declaring definition

1.39 **AGI-39 ToolsForParityFeatures** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ToolsForParityFeatures -->

Agent tools SHALL cover duplicate, delete impact, expressions, visibility, diagram view state, timeslices, variations, requirement parts, package export, related elements and shown-in, each reporting a refusal reason.

- Satisfied by: ModelEditTools, DiagramTools, RenameMove, ToolDispatch

1.39.1 **AGI-39.1 DuplicateByTool** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ToolsForParityFeatures::DuplicateByTool -->

WHEN an agent calls `sysml_duplicate_element` on a part THEN a copy is saved and its id returned

1.40 **AGI-40 ValidationReportsRules** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ValidationReportsRules -->

`sysml_validate` SHALL report specification rule diagnostics with the element and the rule, and one error for an incomplete redefinition.

- Satisfied by: Validator, ToolDispatch

1.40.1 **AGI-40.1 RuleDiagnostic** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ValidationReportsRules::RuleDiagnostic -->

WHEN a model breaks a checked rule THEN the result names the element and rule id

1.41 **AGI-41 UseCaseTools** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::UseCaseTools -->

Agent tools SHALL create `use case def`, `use case`, `actor`, `subject` and `include use case`, and `sysml_relationship_kinds` SHALL report `include` where the target is a use case.

- Satisfied by: BehaviourEdits, RelationEdits

1.41.1 **AGI-41.1 IncludeItem** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::UseCaseTools::IncludeItem -->

WHEN an agent creates an include from a use case to another use case THEN `include use case` is saved at once

1.42 **AGI-42 EditorContextReportsEverySelection** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::EditorContextReportsEverySelection -->

`sysml_get_editor_context` SHALL also report the Model tree selection, the requirements editor selection, the element at the text cursor or selection, and the surface used last, as additive fields.

- Satisfied by: AgentTools

1.42.1 **AGI-42.1 TreeSelection** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::EditorContextReportsEverySelection::TreeSelection -->

WHEN the user selects a part in the tree and calls the tool THEN the tree field lists its qualified name and the last surface is tree

1.42.2 **AGI-42.2 TextSelection** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::EditorContextReportsEverySelection::TextSelection -->

WHEN the user selects text covering two elements in a `.sysml` editor THEN both elements are reported

1.43 **AGI-43 CrossingsInValidation** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::CrossingsInValidation -->

`sysml_validate` and `sysml_read_diagram` SHALL report the line crossings of an open diagram as pairs of lines, and the Problems panel SHALL show one `edge-crossings` warning per diagram, governed by `sysml.diagram.lint.crossings` (`off`, `info`, `warning`; default `warning`) and a minimum count.

- Satisfied by: DiagramLint, DiagramAgentService

1.43.1 **AGI-43.1 CrossingWarning** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::CrossingsInValidation::CrossingWarning -->

WHEN an open diagram has three crossings THEN one warning lists them and `sysml_validate` returns the same pairs

1.43.2 **AGI-43.2 ClosedDiagram** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::CrossingsInValidation::ClosedDiagram -->

WHEN the diagram is not open THEN the last count is kept and the message says it was measured when last open

1.44 **AGI-44 DriverGesturesSendTheRealSequence** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::DriverGesturesSendTheRealSequence -->

The `dblclick` gesture of `sysml_ui_diagram` SHALL send pointerdown, pointerup and click twice, so it follows the path a user takes.

- Satisfied by: Renderer, WebviewSupport

1.44.1 **AGI-44.1 AgentDoubleClick** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::DriverGesturesSendTheRealSequence::AgentDoubleClick -->

WHEN an agent sends a `dblclick` on a node description THEN the description editor opens through the same path as a real double-click

1.45 **AGI-45 CLIFirstForModelWork** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::CLIFirstForModelWork -->

Skills and `sysml_guide` topics SHALL teach agents to write new content as SysML text, to read, check and refactor the model through `sysml` CLI subcommands, and to use MCP tools for UI and live-session work (`sysml_ui_*`, screenshots, editor context, live-webview tools). `sysml mcp` SHALL keep serving the full tool contract.

- Satisfied by: SkillsInstall, ToolDispatch, AgentGuides

1.45.1 **AGI-45.1 GuideTopic** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::CLIFirstForModelWork::GuideTopic -->

WHEN an agent reads the `sysml-modeling` topic THEN it shows `sysml check`, `query`, `create`, `validate` and the edit verbs with `--format json`, and states that MCP serves clients without a shell

1.45.2 **AGI-45.2 AgentWithoutAShell** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::CLIFirstForModelWork::AgentWithoutAShell -->

WHEN an MCP-only client lists tools THEN all model and UI tools of the contract are present

1.46 **AGI-46 DiscoveryNeverGuesses** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::DiscoveryNeverGuesses -->

`sysml mcp` SHALL NOT silently choose between several live servers for a workspace; it SHALL report the clash and fail unless `--pid`, `--prefer-dev` or `SYSML_SERVER_PID` selects one.

- Satisfied by: SysmlMcpCommand, HeadlessAccess

1.46.1 **AGI-46.1 Issue453** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::DiscoveryNeverGuesses::Issue453 -->

WHEN an installed 0.6.0 window and a v0.8.0 development host are both open on the folder and the bridge starts without a selector THEN it lists both servers and fails instead of connecting to the 0.6.0 window

1.46.2 **AGI-46.2 DevHostChosen** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::DiscoveryNeverGuesses::DevHostChosen -->

WHEN `sysml mcp --prefer-dev` starts in the same situation THEN it connects to the development host

1.47 **AGI-47 TextFirstServerInstructions** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::TextFirstServerInstructions -->

The MCP server instructions SHALL say to write new content as SysML text and run `sysml check`, and SHALL NOT say to edit only through the tools.

- Satisfied by: HttpServer, SysmlMcpCommand, AgentGuides

1.47.1 **AGI-47.1 InstructionsRead** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::TextFirstServerInstructions::InstructionsRead -->

WHEN an agent connects THEN the instructions name `sysml check` and list rename, delete, move and redefine as tool tasks

1.48 **AGI-48 ADeletedDiagramFileIsNotReportedAsExisting** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ADeletedDiagramFileIsNotReportedAsExisting -->

When the file of a diagram is missing on disk, the tools SHALL treat it as not existing, even while an editor still holds its document: `sysml_read_diagram` and `sysml_layout_diagram` SHALL answer that there is no such file, and `sysml_build_diagrams` SHALL write a listed file again and report it as created. If the open document has unsaved changes, the answer SHALL say so and the changes SHALL NOT be discarded. A new diagram that was never saved has no file yet and SHALL still be listed, read and laid out; its path is not free for `sysml_create_diagram`.

- Satisfied by: DiagramAgentService, ToolCallRouter

1.48.1 **AGI-48.1 DeletedWhileOpen** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ADeletedDiagramFileIsNotReportedAsExisting::DeletedWhileOpen -->

WHEN a diagram file listed in `diagrams.toml` is deleted while its editor is open without unsaved changes, and `sysml_build_diagrams` runs THEN the file is written again and counted as created

1.48.2 **AGI-48.2 DeletedWhileOpenWithChanges** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::ADeletedDiagramFileIsNotReportedAsExisting::DeletedWhileOpenWithChanges -->

WHEN the same happens to an editor that holds unsaved changes THEN the file is not written over them and the answer says that the open editor holds unsaved changes

1.49 **AGI-49 MetadataAndAttributeValuesInElementDetails** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::MetadataAndAttributeValuesInElementDetails -->

`sysml_get_element` SHALL return, for each annotation of the element, its name and its values, and for each attribute that the element gives a value, the name and the value. Text values SHALL be returned without quotation marks and escapes.

- Satisfied by: RequirementsTools, ToolDispatch

1.49.1 **AGI-49.1 WhyIsThisRequired** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::MetadataAndAttributeValuesInElementDetails::WhyIsThisRequired -->

WHEN an agent reads a requirement that has a status and a rationale with quotation marks THEN the answer holds the word of the status and the text of the rationale as it was written

1.49.2 **AGI-49.2 AnnotationWithoutValues** (requirement) <!-- qn: ReqAgentIntegration::AgentIntegrationCapability::MetadataAndAttributeValuesInElementDetails::AnnotationWithoutValues -->

WHEN an element carries a tag without values THEN the answer names the tag, as before

# AgentIntegration <!-- qn: SysMLEditorRequirements::AgentIntegration -->

1 **AGT agentIntegrationCapability** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability -->

The MCP server, tools, and guides through which agents read, edit, test, and are taught the model, diagrams, and UI.

1.1 **AGT-01 extensionHostedMCPServer** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::extensionHostedMCPServer -->

The MCP server SHALL be served by `sysml mcp` through the workspace language server, exposing the published tool contract unchanged to any MCP-compliant agent on the same machine. Model tools SHALL work while VS Code is closed through a headless server; tools that need the editor UI SHALL require VS Code open on the workspace.

- Satisfied by: serverCommands, workspaceHub, mcpHttpServer, reverseRequestHandler

1.1.1 **AGT-01.1 externalAgentConnects** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::extensionHostedMCPServer::externalAgentConnects -->

WHEN VS Code is open on the workspace and an MCP client connects using the documented configuration THEN the server lists its tools and every read and write tool works against that workspace, including unsaved buffers

1.1.2 **AGT-01.2 discoveryInVSCode** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::extensionHostedMCPServer::discoveryInVSCode -->

WHEN the extension is installed in VS Code THEN the MCP server is registered with VS Code so in-editor agents can use it without manual configuration

1.1.3 **AGT-01.3 vsCodeNotRunning** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::extensionHostedMCPServer::vsCodeNotRunning -->

WHEN an MCP client connects while VS Code is not open THEN model read and write tools work against disk files and UI tools fail with a message stating that VS Code must be open on the workspace

1.1.4 **AGT-01.4 contractUnchanged** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::extensionHostedMCPServer::contractUnchanged -->

WHEN the tool list is compared with `schemas/mcp-tools.schema.json` THEN names, inputs and outputs are identical to the TypeScript implementation

1.2 **AGT-02 vsCodeLanguageModelToolsChannel** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::vsCodeLanguageModelToolsChannel -->

The extension SHALL register the same agent tool set as VS Code Language Model Tools, so in-editor agents can call them without an MCP client. Each tool SHALL have the same name, input schema, result content, and behavior on both channels.

- Satisfied by: agentIntegrationAdapter, channelPlanner, toolRouter

1.2.1 **AGT-02.1 inEditorAgentReadsAnElement** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::vsCodeLanguageModelToolsChannel::inEditorAgentReadsAnElement -->

WHEN an in-editor agent calls the get-element tool through Language Model Tools THEN it receives the same JSON as the MCP tool returns

1.2.2 **AGT-02.2 unsavedBuffersVisible** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::vsCodeLanguageModelToolsChannel::unsavedBuffersVisible -->

WHEN a `.sysml` file has unsaved edits in VS Code and an agent reads it through either channel THEN the result reflects the unsaved editor content

1.2.3 **AGT-02.3 channelEquivalence** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::vsCodeLanguageModelToolsChannel::channelEquivalence -->

WHEN the same tool call is made over MCP and over Language Model Tools against the same workspace state THEN both produce identical results and identical file changes

1.3 **AGT-03 readModelStructure** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readModelStructure -->

Agent tools SHALL include tools to list SysML files, browse the element hierarchy, and get an element's details (kind, qualified name, type, multiplicity, documentation, owned members, relationships, source location) as structured JSON.

- Satisfied by: readToolHandlers

1.3.1 **AGT-03.1 inspectElement** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readModelStructure::inspectElement -->

WHEN an agent requests details for `VehicleModel::Vehicle` THEN it receives JSON including its kind, owned members with kinds and types, and the file and line range of its declaration

1.3.2 **AGT-03.2 depthLimit** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readModelStructure::depthLimit -->

WHEN an agent browses the element hierarchy without giving a depth THEN only a default number of levels is returned, each truncated element says how many members it has, and the agent can request a subtree by qualified name

1.4 **AGT-04 validateModel** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::validateModel -->

Agent tools SHALL include a validate tool that reports syntax errors and unresolved names for one file or the whole workspace, each with file, line, and message. It SHALL reflect unsaved editor content, and files changed on disk by an agent SHALL be included without the agent doing anything else.

- Satisfied by: readToolHandlers, workspaceHub, lspRouter

1.4.1 **AGT-04.1 agentChecksItsOwnEdit** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::validateModel::agentChecksItsOwnEdit -->

WHEN an agent writes a `.sysml` file directly with an unclosed brace and then calls validate on it THEN the result lists the syntax error with its line

1.4.2 **AGT-04.2 unresolvedName** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::validateModel::unresolvedName -->

WHEN a file declares `part engine : Engin;` and no element `Engin` is visible THEN validate reports an unresolved name at that position

1.4.3 **AGT-04.3 cleanModel** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::validateModel::cleanModel -->

WHEN validate is called on a workspace with no problems THEN it returns an empty list

1.5 **AGT-05 publishedToolContract** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::publishedToolContract -->

Every agent tool SHALL declare an `outputSchema` (JSON Schema, object type, per MCP 2025-06-18) next to its input schema, and a successful call SHALL return `structuredContent` matching it, together with the same result as text for clients that ignore structured content. The input and output schema of every tool SHALL be published as [`schemas/mcp-tools.schema.json`](../../../../../schemas/mcp-tools.schema.json), generated from the tool definitions by `npm run generate:manifest`.

- Satisfied by: sourceGenerators, tsToolHandlers, mcpHttpServer, serverCommands

1.5.1 **AGT-05.1 textResult** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::publishedToolContract::textResult -->

WHEN a tool's result is text (markdown or CSV) THEN it is returned as `{ "text": ... }`

1.5.2 **AGT-05.2 errorResult** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::publishedToolContract::errorResult -->

WHEN a tool call fails THEN the error result carries no structured content

1.5.3 **AGT-05.3 resultsValidatedInTests** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::publishedToolContract::resultsValidatedInTests -->

WHEN the tool tests run THEN another test validates each tool result against its output schema

1.5.4 **AGT-05.4 structuredResult** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::publishedToolContract::structuredResult -->

WHEN an agent calls validate over MCP THEN the result carries `structuredContent` with a `problems` list that validates against the validate tool's output schema in `schemas/mcp-tools.schema.json`, and the text content holds the same JSON

1.5.5 **AGT-05.5 contractFileStale** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::publishedToolContract::contractFileStale -->

WHEN a tool definition or output schema changes and `schemas/mcp-tools.schema.json` is not regenerated THEN the unit tests fail until `npm run generate:manifest` is run

1.6 **AGT-06 listDiagrams** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::listDiagrams -->

Agent tools SHALL include a tool that lists the diagram files in the workspace with each diagram's kind and root element.

- Satisfied by: diagramToolHandlers, diagramAgentService

1.6.1 **AGT-06.1 list** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::listDiagrams::list -->

WHEN an agent lists diagrams in a workspace containing `vehicle.sysmld` THEN the result includes its path, kind, and root element

1.7 **AGT-07 readDiagramAsStructureAndImage** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readDiagramAsStructureAndImage -->

A read-diagram tool SHALL return a structured JSON description of a diagram (kind, root, nodes and edges with resolved element names, kinds, types, containment, positions, and unresolved references) and, when requested, a PNG image of the diagram, drawn by the same renderer as the diagram editor. Reading SHALL NOT require the user to have opened the diagram first.

- Satisfied by: diagramToolHandlers, diagramAgentService, imageExporter

1.7.1 **AGT-07.1 readWithImage** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readDiagramAsStructureAndImage::readWithImage -->

WHEN an agent calls read-diagram on `vehicle.sysmld` with image requested THEN the result contains the JSON description and an `image/png` content item showing the diagram as the editor draws it

1.7.2 **AGT-07.2 diagramNotOpen** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readDiagramAsStructureAndImage::diagramNotOpen -->

WHEN an agent requests an image of a diagram that is not open in any editor THEN the image is still returned, and the user's active editor and focus are unchanged

1.7.3 **AGT-07.3 readWithoutImage** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readDiagramAsStructureAndImage::readWithoutImage -->

WHEN an agent calls read-diagram without requesting an image THEN only the JSON description is returned

1.7.4 **AGT-07.4 imageThroughLanguageModelTools** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readDiagramAsStructureAndImage::imageThroughLanguageModelTools -->

WHEN an in-editor agent requests the image through Language Model Tools THEN the PNG is returned as an image data part

1.8 **AGT-08 generateDiagrams** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::generateDiagrams -->

Agent tools SHALL include a tool to create a diagram file from a root element and diagram kind, optionally restricted to a list of elements, returning the new diagram's path and description.

- Satisfied by: diagramToolHandlers, tsToolHandlers, diagramAgentService

1.8.1 **AGT-08.1 generateGeneralView** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::generateDiagrams::generateGeneralView -->

WHEN an agent requests a General View of `VehicleModel::Vehicle` THEN a new `.sysmld` file is written listing `Vehicle` and its direct members, and they are laid out automatically when the diagram is first rendered

1.9 **AGT-09 editDiagramContents** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::editDiagramContents -->

Agent tools SHALL include tools to add existing elements to a diagram, remove elements from a diagram, and re-run automatic layout. These tools SHALL change only the diagram file.

- Satisfied by: diagramToolHandlers, tsToolHandlers, diagramAgentService

1.9.1 **AGT-09.1 removeFromDiagram** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::editDiagramContents::removeFromDiagram -->

WHEN an agent calls remove-from-diagram on `engine` THEN only the diagram file changes

1.10 **AGT-10 agentDiagramEditsApplyDirectlyAndAreUndoable** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentDiagramEditsApplyDirectlyAndAreUndoable -->

Agent diagram edits SHALL be applied immediately, without an approval prompt beyond any confirmation the agent harness itself imposes, and each tool call SHALL be one undo step for the user. Creating a diagram SHALL write the new file to disk. Changes to a diagram that is open in an editor SHALL be left unsaved, like a person's layout changes, until the user saves the diagram; changes to a diagram that is not open SHALL be written to disk.

- Satisfied by: diagramAgentService, diagramCustomEditor

1.10.1 **AGT-10.1 userUndoesAgentChange** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentDiagramEditsApplyDirectlyAndAreUndoable::userUndoesAgentChange -->

WHEN an agent adds an element to an open diagram and the user then invokes Undo THEN the node is removed from the diagram

1.10.2 **AGT-10.2 openDiagramStaysUnsaved** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentDiagramEditsApplyDirectlyAndAreUndoable::openDiagramStaysUnsaved -->

WHEN an agent re-runs layout on a diagram that is open in an editor THEN the editor shows the new layout and marks the diagram as having unsaved changes, and the file on disk is unchanged

1.10.3 **AGT-10.3 diagramNotOpen** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentDiagramEditsApplyDirectlyAndAreUndoable::diagramNotOpen -->

WHEN an agent adds an element to a diagram that is not open in any editor THEN the `.sysmld` file on disk contains the change

1.11 **AGT-11 liveViewsReflectAgentEdits** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::liveViewsReflectAgentEdits -->

Changes made through either channel SHALL be reflected in the tree, open diagrams, and requirements editors without reopening them.

- Satisfied by: serverModelClient, treeProvider, requirementsEditorPanel, diagramCustomEditor

1.11.1 **AGT-11.1 diagramOpenDuringAgentEdit** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::liveViewsReflectAgentEdits::diagramOpenDuringAgentEdit -->

WHEN a diagram is open and an agent adds an element to it via either channel THEN the open editor shows the new node without reopening

1.12 **AGT-12 readWhatTheUserIsLookingAt** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readWhatTheUserIsLookingAt -->

An agent tool `sysml_get_editor_context` SHALL return the active diagram (workspace-relative path, kind, root element and `focused`) or none, the diagram element under the pointer, the selected elements, and the other open diagrams. The active diagram SHALL be the one in the active tab or, when that is not a diagram, the last active diagram panel if still visible. The tool SHALL be read-only and available over both agent channels.

- Satisfied by: tsToolHandlers, uiCommandRunner

1.12.1 **AGT-12.1 elementIdentification** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readWhatTheUserIsLookingAt::elementIdentification -->

WHEN the result names a hovered or selected element THEN it identifies it as `sysml_read_diagram` does: qualified name, or locator for an unnamed statement, plus its diagram node or edge id

1.12.2 **AGT-12.2 pointerOverANode** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readWhatTheUserIsLookingAt::pointerOverANode -->

WHEN the user has `vehicle-general.sysmld` open in the active tab with the pointer over the `engine` node, and an agent calls `sysml_get_editor_context` THEN the result names `vehicle-general.sysmld`, its kind, and `VehicleModel::Vehicle::engine` as the hovered element

1.12.3 **AGT-12.3 pointerOverALine** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readWhatTheUserIsLookingAt::pointerOverALine -->

WHEN the pointer is over a transition line THEN the hovered element is that transition, identified by its locator, with its source and target

1.12.4 **AGT-12.4 pointerOutsideTheDiagram** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readWhatTheUserIsLookingAt::pointerOutsideTheDiagram -->

WHEN the pointer is not over any element, or has left the diagram, or the diagram panel is hidden THEN the hovered element is none; the diagram is still reported while it is visible

1.12.5 **AGT-12.5 theUserIsInTheChat** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readWhatTheUserIsLookingAt::theUserIsInTheChat -->

WHEN the active tab is not a diagram, but a diagram panel that was active last is still visible THEN the result reports that diagram with `focused: false`, with its selection, and its hovered element unless the pointer has left it

1.12.6 **AGT-12.6 noDiagramActive** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readWhatTheUserIsLookingAt::noDiagramActive -->

WHEN no diagram panel is visible (no editor is open, or only text editors are visible) THEN the result says no diagram is active (`activeDiagram` is null), and lists the diagrams open in other tabs by path

1.13 **AGT-13 behaviorParityWithTheGUI** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::behaviorParityWithTheGUI -->

Model-changing agent tools, on either channel, SHALL follow the same model-synchronization rules as GUI edits: minimal format-preserving text edits, valid generated SysML v2 text, refusal on files with parse errors, and diagram reference maintenance on rename.

- Satisfied by: editToolHandlers, toolDispatcher, planEngine, diagramSyncEditor

1.13.1 **AGT-13.1 agentAddsAPart** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::behaviorParityWithTheGUI::agentAddsAPart -->

WHEN an agent calls the add-element tool to add `part engine : Engine` to `VehicleModel::Vehicle` THEN the `.sysml` file receives the same text edit the diagram palette would produce

1.14 **AGT-14 editTheModel** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::editTheModel -->

Agent tools SHALL include tools to create elements (optionally placing them on a diagram), delete elements from the model, rename elements, set element properties, and create connections and satisfy relationships.

- Satisfied by: editToolHandlers, toolDispatcher

1.14.1 **AGT-14.1 createAndPlace** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::editTheModel::createAndPlace -->

WHEN an agent creates `part battery : Battery` in `VehicleModel::Vehicle` with placement on `vehicle.sysmld` THEN the declaration is added to the `.sysml` file and a `battery` node appears on the diagram

1.14.2 **AGT-14.2 deleteVersusRemove** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::editTheModel::deleteVersusRemove -->

WHEN an agent calls delete-element on `engine` THEN the declaration is removed from the `.sysml` file, unlike remove-from-diagram, which changes only the diagram

1.15 **AGT-15 readRequirementsDocument** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readRequirementsDocument -->

Agent tools SHALL include a tool that returns the document view of a package as Markdown (headings with generated numbers, table of contents, paragraphs, requirement items, appendices), with each heading and requirement annotated by its qualified name.

- Satisfied by: requirementsToolHandlers

1.15.1 **AGT-15.1 agentReadsSpecification** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readRequirementsDocument::agentReadsSpecification -->

WHEN an agent requests the document for `VehicleSpec` THEN it receives Markdown matching the document view's structure and numbering, with qualified names it can pass to edit tools

1.16 **AGT-16 editRequirements** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::editRequirements -->

Agent tools SHALL include tools to create a requirement and to add satisfy, verify, and derivation relationships, producing the same text as the requirements editor.

- Satisfied by: requirementsToolHandlers, editToolHandlers, requirementEditor

1.16.1 **AGT-16.1 agentAddsDerivation** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::editRequirements::agentAddsDerivation -->

WHEN an agent adds a derivation from `massLimit` to `chassisMass` THEN the model receives the same `#derivation connection` text the requirements editor would produce

1.17 **AGT-17 agentToolsCoverBehaviourDiagrams** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentToolsCoverBehaviourDiagrams -->

The diagram tools (list, read as JSON and PNG, generate, add, remove, re-run layout) SHALL work for Action Flow, State Transition, and Sequence views. The JSON description SHALL include successions, transitions with their trigger, guard, and effect, and messages with their order.

- Satisfied by: diagramToolHandlers, diagramAgentService

1.17.1 **AGT-17.1 generateAStateDiagram** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentToolsCoverBehaviourDiagrams::generateAStateDiagram -->

WHEN an agent requests a State Transition View of a state definition THEN a `.sysmld` file is written listing its states and transitions, and reading it returns them in the JSON description and in the image

1.18 **AGT-18 agentToolsEditBehaviour** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentToolsEditBehaviour -->

Agent tools SHALL be able to create and delete actions, states, successions, transitions, and messages, producing the same text as the behaviour diagrams.

- Satisfied by: editToolHandlers, behaviorEditor

1.18.1 **AGT-18.1 agentAddsATransition** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentToolsEditBehaviour::agentAddsATransition -->

WHEN an agent creates a transition from `off` to `on` with trigger `TurnOn` THEN the model receives the same transition text the State Transition View would produce

1.19 **AGT-19 featureDirectionInReadTools** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::featureDirectionInReadTools -->

Agent read tools SHALL report the direction (`in`, `out`, `inout`) of features. The diagram agent tools SHALL stay unchanged.

- Satisfied by: readToolHandlers

1.19.1 **AGT-19.1 readADirectedFeature** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::featureDirectionInReadTools::readADirectedFeature -->

WHEN an agent reads part def `Frigate` with `out defenseStatus : ShipReport;` THEN the feature is reported with direction `out`

1.20 **AGT-20 readVerificationMatrixTool** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readVerificationMatrixTool -->

The agent tool `sysml_read_verification_matrix` SHALL return the matrix for a scope with the same rows, columns, and status as the editor.

- Satisfied by: requirementsToolHandlers

1.20.1 **AGT-20.1 readAMatrix** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::readVerificationMatrixTool::readAMatrix -->

WHEN an agent calls `sysml_read_verification_matrix` on a requirements package THEN it gets one row per requirement with satisfied by, method, verified by, and status

1.21 **AGT-21 imageFormatAndAspectTools** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::imageFormatAndAspectTools -->

`sysml_read_diagram` SHALL accept `format` of `png` (default) or `svg` with `includeImage`. A write tool SHALL show or hide a node's parts and ports and apply or clear an aspect. In an untrusted workspace the write tool SHALL refuse; each result SHALL say it is a layout edit.

- Satisfied by: diagramToolHandlers, diagramAgentService, tsToolHandlers

1.21.1 **AGT-21.1 svgImage** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::imageFormatAndAspectTools::svgImage -->

WHEN an agent reads a diagram with `includeImage` and `format: "svg"` THEN the result carries SVG text

1.21.2 **AGT-21.2 untrustedWorkspace** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::imageFormatAndAspectTools::untrustedWorkspace -->

WHEN the workspace is untrusted and an agent applies an aspect THEN the call is refused

1.22 **AGT-22 uiControlGate** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::uiControlGate -->

The UI-control tools SHALL be available only when the setting `sysml.agent.uiControl` is on (user-level only, default off) and the workspace is trusted. Otherwise each call SHALL be refused with a reason naming the missing condition. Every UI action SHALL be written to the "SysML Agent UI" output channel with tool, target and arguments, whether or not it succeeded.

- Satisfied by: uiCommandRunner, tsToolHandlers

1.22.1 **AGT-22.1 settingOff** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::uiControlGate::settingOff -->

WHEN `sysml.agent.uiControl` is off and an agent calls `sysml_ui_command` THEN the call is refused and the reason names the setting

1.22.2 **AGT-22.2 workspaceSettingIgnored** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::uiControlGate::workspaceSettingIgnored -->

WHEN a workspace's `.vscode/settings.json` sets `sysml.agent.uiControl` on and the user setting is off THEN the tools are refused

1.22.3 **AGT-22.3 untrustedWorkspace** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::uiControlGate::untrustedWorkspace -->

WHEN the setting is on and the workspace is untrusted THEN every UI-control tool refuses, and the observation tool still answers `enabled: false`

1.22.4 **AGT-22.4 actionLogged** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::uiControlGate::actionLogged -->

WHEN an enabled call runs THEN one line for it appears in the output channel

1.23 **AGT-23 allowlistedEditorCommands** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::allowlistedEditorCommands -->

`sysml_ui_command` SHALL run only commands on a fixed allowlist: `sysml.*` (delete commands included) and core undo, redo, save, save all, back and forward. Other ids SHALL be refused; file-path arguments SHALL resolve inside the workspace. Prompts, including delete confirmations, SHALL be answered with `sysml_ui_answer` and logged.

- Satisfied by: tsToolHandlers, uiCommandRunner

1.23.1 **AGT-23.1 allowedCommand** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::allowlistedEditorCommands::allowedCommand -->

WHEN an agent runs `sysml.createDiagram` with a package argument THEN the command runs and the result lists any prompt now open

1.23.2 **AGT-23.2 deleteConfirmation** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::allowlistedEditorCommands::deleteConfirmation -->

WHEN an agent runs a delete command THEN a confirmation is open until answered, and the answer is logged

1.23.3 **AGT-23.3 unlistedCommand** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::allowlistedEditorCommands::unlistedCommand -->

WHEN an agent runs `workbench.action.terminal.new` THEN the call is refused and nothing runs

1.23.4 **AGT-23.4 pathOutsideTheWorkspace** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::allowlistedEditorCommands::pathOutsideTheWorkspace -->

WHEN a command argument is a path outside the workspace THEN the call is refused

1.24 **AGT-24 diagramWebviewActions** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::diagramWebviewActions -->

`sysml_ui_diagram` SHALL perform on an open diagram the gestures the integration tests use (select, multi-select, drag, resize, rubber-band, keys, context menu and its items, palette, drop, inline edit, toggles) and SHALL return the observed state after the gesture settles.

- Satisfied by: tsToolHandlers, gestureReplayer

1.24.1 **AGT-24.1 contextMenuListedAndClicked** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::diagramWebviewActions::contextMenuListedAndClicked -->

WHEN an agent opens the context menu of a node THEN the result lists the item labels, and a following call can click one by label

1.24.2 **AGT-24.2 multiSelectAndAlign** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::diagramWebviewActions::multiSelectAndAlign -->

WHEN an agent selects three nodes with shift and clicks Align Left THEN the result shows the three left edges equal

1.24.3 **AGT-24.3 copyAndPasteAcrossDiagrams** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::diagramWebviewActions::copyAndPasteAcrossDiagrams -->

WHEN an agent presses Ctrl+C in diagram A and Ctrl+V in diagram B THEN B gains the nodes and the observation shows the clipboard held elements

1.25 **AGT-25 requirementsEditorActions** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::requirementsEditorActions -->

`sysml_ui_requirements` SHALL, for a package or file scope, switch between Document and Matrix, add a requirement inline, edit its text, drag a requirement in the table of contents to reorder or nest it, expand or collapse, and export the matrix. It SHALL return the metrics the integration tests read: outline, items, matrix rows, pending edits, and notice.

- Satisfied by: tsToolHandlers, gestureReplayer, requirementsEditorPanel, requirementsDocumentView

1.25.1 **AGT-25.1 switchView** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::requirementsEditorActions::switchView -->

WHEN an agent switches a scope from Document to Matrix THEN the result view is `matrix` and its rows are listed

1.25.2 **AGT-25.2 reorder** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::requirementsEditorActions::reorder -->

WHEN an agent drags a section before another in the table of contents THEN the outline order changes and the model file text matches

1.26 **AGT-26 treeActions** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::treeActions -->

`sysml_ui_tree` SHALL list the visible tree nodes with labels and context values, select nodes, and invoke a view title command or a node context command offered for that node. It SHALL refuse a command not offered for the node.

- Satisfied by: tsToolHandlers, uiCommandRunner, treeProvider

1.26.1 **AGT-26.1 contextCommand** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::treeActions::contextCommand -->

WHEN an agent invokes Rename on a selected element node THEN an input box opens and is reported in the result

1.26.2 **AGT-26.2 commandNotOffered** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::treeActions::commandNotOffered -->

WHEN an agent invokes a diagram-only command on a package node THEN the call is refused

1.27 **AGT-27 answeringPrompts** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::answeringPrompts -->

`sysml_ui_answer` SHALL answer the open quick pick, multi-pick, input box, confirmation, choice dialog, or save dialog: pick by label, enter text (validation messages SHALL be returned), confirm, or cancel. A save or open dialog answer SHALL resolve inside the workspace.

- Satisfied by: tsToolHandlers, uiCommandRunner

1.27.1 **AGT-27.1 inputValidation** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::answeringPrompts::inputValidation -->

WHEN an input box is open and the agent enters an invalid name THEN the result carries the validation message and the box stays open

1.27.2 **AGT-27.2 pickByLabel** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::answeringPrompts::pickByLabel -->

WHEN a quick pick is open and the agent answers with an item label THEN the pick resolves and the command completes

1.28 **AGT-28 uiStateObservation** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::uiStateObservation -->

`sysml_ui_state` SHALL report: enabled flag, active editor and its dirty flag, selection per open editor, visible menus and items, the undo and redo labels, user-visible messages (information, warning, error) since the last read, open quick picks and input boxes, navigation history, and whether the clipboard holds text, an image, or elements. A message SHALL be kept until read.

- Satisfied by: tsToolHandlers, uiCommandRunner

1.28.1 **AGT-28.1 messageObserved** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::uiStateObservation::messageObserved -->

WHEN a command shows a warning to the user THEN the next state read lists it once

1.28.2 **AGT-28.2 undoLabel** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::uiStateObservation::undoLabel -->

WHEN a model edit has been made THEN the state shows the undo label for it

1.29 **AGT-29 webviewScreenshots** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::webviewScreenshots -->

`sysml_ui_screenshot` SHALL return a PNG of what a webview currently displays (a diagram or the requirements editor, in the active theme, including selection, menus, legend and compartments), not the export renderer's output. Rendering SHALL stay in the webview.

- Satisfied by: uiCommandRunner, diagramCustomEditor, requirementsEditorPanel

1.29.1 **AGT-29.1 legendVisible** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::webviewScreenshots::legendVisible -->

WHEN the legend is toggled on and an agent takes a screenshot THEN the image shows the legend

1.30 **AGT-30 agentTestabilityCoverage** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentTestabilityCoverage -->

The change SHALL keep a coverage table mapping each diagramming acceptance scenario and each manual test-plan item to the tools that make it agent-testable. At least 90% of the items SHALL be agent-testable, and the remaining items SHALL be named with the reason. After the tools ship, an agent SHALL rerun the 10 diagramming scenarios of the v0.3.0 results and at least 9 SHALL be agent-verified.

1.30.1 **AGT-30.1 coverageMet** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentTestabilityCoverage::coverageMet -->

WHEN the table is counted THEN agent-testable items are at least 90% of all items and each exception is named

1.30.2 **AGT-30.2 rerun** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::agentTestabilityCoverage::rerun -->

WHEN an agent reruns the 10 scenarios THEN at least 9 are recorded as agent-verified

1.31 **AGT-31 tutorGate** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::tutorGate -->

The tutor tools (`sysml_ui_highlight`, `sysml_ui_wait_for_user`) and the read-only tools `sysml_ui_state` and `sysml_ui_screenshot` SHALL be available when `sysml.agent.tutor` is on (application scope, default off) or `sysml.agent.uiControl` is on, and the workspace is trusted. With only the tutor setting on, every other UI tool SHALL be refused naming `sysml.agent.uiControl`. Every tutor call SHALL be written to the "SysML Agent UI" output channel before it runs.

- Satisfied by: uiCommandRunner, tsToolHandlers

1.31.1 **AGT-31.1 tutorOnControlOff** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::tutorGate::tutorOnControlOff -->

WHEN only `sysml.agent.tutor` is on and an agent calls `sysml_ui_highlight`, then `sysml_ui_command` THEN the highlight runs and the command is refused naming `sysml.agent.uiControl`

1.31.2 **AGT-31.2 workspaceSettingIgnored** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::tutorGate::workspaceSettingIgnored -->

WHEN a workspace's `.vscode/settings.json` sets `sysml.agent.tutor` on and the user setting is off THEN the tutor tools are refused

1.31.3 **AGT-31.3 untrustedWorkspace** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::tutorGate::untrustedWorkspace -->

WHEN the tutor setting is on and the workspace is untrusted THEN the tutor tools refuse

1.31.4 **AGT-31.4 callLogged** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::tutorGate::callLogged -->

WHEN a tutor call runs THEN one line for it appears in the output channel

1.32 **AGT-32 highlightATarget** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::highlightATarget -->

`sysml_ui_highlight` SHALL show a spotlight and a callout on a target in the diagram or requirements webview. Targets SHALL be addressed as `sysml_ui_diagram` and `sysml_ui_requirements` address them. An unknown target SHALL return an error listing valid ones.

- Satisfied by: webviewHighlighter, uiCommandRunner, tsToolHandlers

1.32.1 **AGT-32.1 webviewTarget** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::highlightATarget::webviewTarget -->

WHEN an agent highlights palette item "Part" with text "Drag this onto the canvas" THEN the palette item is spotlit with the callout, and the result names the target as found

1.32.2 **AGT-32.2 vsCodeChromeTarget** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::highlightATarget::vsCodeChromeTarget -->

WHEN an agent highlights the tree title button `sysml.tree.newFile` THEN the tree view is revealed and focused, and the result gives its location and states that no overlay was drawn

1.32.3 **AGT-32.3 unknownTarget** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::highlightATarget::unknownTarget -->

WHEN the target does not exist THEN the call fails and lists valid targets

1.33 **AGT-33 vsCodeChromeTargets** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::vsCodeChromeTargets -->

For VS Code chrome (tree view title buttons, editor title actions, the Command Palette) no overlay is possible. `sysml_ui_highlight` SHALL reveal and focus the view, return a textual location, and state that no overlay was drawn.

- Satisfied by: uiCommandRunner, tsToolHandlers

1.33.1 **AGT-33.1 chromeTarget** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::vsCodeChromeTargets::chromeTarget -->

WHEN an agent highlights the tree title button `sysml.tree.newFile` THEN the tree is revealed and focused and the result gives its location

1.34 **AGT-34 calloutTextIsUntrusted** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::calloutTextIsUntrusted -->

Callout text is agent-controlled. It SHALL be rendered as plain text, never as HTML, limited to 280 characters (longer text truncated), with no links or images.

- Satisfied by: webviewHighlighter, tsToolHandlers

1.34.1 **AGT-34.1 markupInCallout** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::calloutTextIsUntrusted::markupInCallout -->

WHEN the text is `<img src=x onerror=...>` THEN the callout shows the characters literally and nothing executes

1.35 **AGT-35 waitForTheUser** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::waitForTheUser -->

`sysml_ui_wait_for_user` SHALL wait up to `timeoutMs` (default 60000, maximum 300000) for the next user action and return what happened: gestures in a webview, executed `sysml.*` commands, and state changes (selection, dirty flag, open editors). It SHALL return `timedOut: true` when nothing happened. It SHALL NOT run commands, gestures or answer prompts, and actions made by agent tools SHALL not be reported as user actions.

- Satisfied by: uiCommandRunner, userActionRecorder, tsToolHandlers

1.35.1 **AGT-35.1 userActs** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::waitForTheUser::userActs -->

WHEN the agent waits and the user places a palette element THEN the call returns the gesture and the resulting selection

1.35.2 **AGT-35.2 timeout** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::waitForTheUser::timeout -->

WHEN nothing happens within the timeout THEN the call returns `timedOut: true`

1.35.3 **AGT-35.3 agentActionNotReported** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::waitForTheUser::agentActionNotReported -->

WHEN an agent tool changes the selection during a wait THEN that change is not returned as a user action

1.36 **AGT-36 relationshipKindsQuery** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::relationshipKindsQuery -->

`sysml_relationship_kinds` SHALL return the valid relationship kinds for a source and target and the reason each other kind is refused. It SHALL NOT change the model.

- Satisfied by: readToolHandlers, connectionEditor

1.36.1 **AGT-36.1 queryAPair** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::relationshipKindsQuery::queryAPair -->

WHEN an agent asks for the kinds between a requirement and a part THEN the result lists satisfy as valid and gives reasons for the others

1.37 **AGT-37 findAndReplaceTool** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::findAndReplaceTool -->

`sysml_find_replace` SHALL return a preview by default and apply the replace as one edit when `apply` is true. It SHALL refuse a replace that creates a name clash.

- Satisfied by: editToolHandlers, findReplaceEngine

1.37.1 **AGT-37.1 previewThenApply** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::findAndReplaceTool::previewThenApply -->

WHEN an agent calls it without `apply`, then with `apply: true` THEN the first call changes nothing and lists the edits, and the second applies them saved at once

1.38 **AGT-38 redefineTool** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::redefineTool -->

`sysml_redefine_feature` SHALL insert a redefinition in a usage and SHALL NOT modify the definition.

- Satisfied by: editToolHandlers, refactorEditor

1.38.1 **AGT-38.1 redefineThroughTheTool** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::redefineTool::redefineThroughTheTool -->

WHEN an agent redefines an inherited feature of a usage THEN the usage gains the redefinition and the definition text is unchanged

1.39 **AGT-39 elementReadReportsRelationshipsAndInheritedFeatures** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::elementReadReportsRelationshipsAndInheritedFeatures -->

`sysml_get_element` SHALL report the relationships of an element and, for a usage, its inherited features with their declaring definition. `sysml_create_relationship` is unchanged.

- Satisfied by: readToolHandlers

1.39.1 **AGT-39.1 readAUsage** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::elementReadReportsRelationshipsAndInheritedFeatures::readAUsage -->

WHEN an agent reads a usage that inherits `mass` THEN `mass` is listed as inherited with its declaring definition

1.40 **AGT-40 toolsForParityFeatures** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::toolsForParityFeatures -->

Agent tools SHALL cover duplicate, delete impact, expressions, visibility, diagram view state, timeslices, variations, requirement parts, package export, related elements and shown-in, each reporting a refusal reason.

- Satisfied by: toolHandlers

1.40.1 **AGT-40.1 duplicateByTool** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::toolsForParityFeatures::duplicateByTool -->

WHEN an agent calls `sysml_duplicate_element` on a part THEN a copy is saved and its id returned

1.41 **AGT-41 validationReportsRules** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::validationReportsRules -->

`sysml_validate` SHALL report specification rule diagnostics with the element and the rule, and one error for an incomplete redefinition.

- Satisfied by: readToolHandlers, ruleValidator

1.41.1 **AGT-41.1 ruleDiagnostic** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::validationReportsRules::ruleDiagnostic -->

WHEN a model breaks a checked rule THEN the result names the element and rule id

1.42 **AGT-42 useCaseTools** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::useCaseTools -->

Agent tools SHALL create `use case def`, `use case`, `actor`, `subject` and `include use case`, and `sysml_relationship_kinds` SHALL report `include` where the target is a use case.

- Satisfied by: editToolHandlers, behaviorEditor, connectionEditor

1.42.1 **AGT-42.1 includeCase** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::useCaseTools::includeCase -->

WHEN an agent creates an include from a use case to another use case THEN `include use case` is saved at once

1.43 **AGT-43 editorContextReportsEverySelection** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::editorContextReportsEverySelection -->

`sysml_get_editor_context` SHALL also report the Model tree selection, the requirements editor selection, the element at the text cursor or selection, and the surface used last, as additive fields.

- Satisfied by: tsToolHandlers, uiCommandRunner

1.43.1 **AGT-43.1 treeSelection** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::editorContextReportsEverySelection::treeSelection -->

WHEN the user selects a part in the tree and calls the tool THEN the tree field lists its qualified name and the last surface is tree

1.43.2 **AGT-43.2 textSelection** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::editorContextReportsEverySelection::textSelection -->

WHEN the user selects text covering two elements in a `.sysml` editor THEN both elements are reported

1.44 **AGT-44 crossingsInValidation** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::crossingsInValidation -->

`sysml_validate` and `sysml_read_diagram` SHALL report the line crossings of an open diagram as pairs of lines, and the Problems panel SHALL show one `edge-crossings` warning per diagram, governed by `sysml.diagram.lint.crossings` (`off`, `info`, `warning`; default `warning`) and a minimum count.

- Satisfied by: diagramLintPublisher, diagramCustomEditor, edgeRouter, diagramAgentService

1.44.1 **AGT-44.1 crossingWarning** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::crossingsInValidation::crossingWarning -->

WHEN an open diagram has three crossings THEN one warning lists them and `sysml_validate` returns the same pairs

1.44.2 **AGT-44.2 closedDiagram** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::crossingsInValidation::closedDiagram -->

WHEN the diagram is not open THEN the last count is kept and the message says it was measured when last open

1.45 **AGT-45 driverGesturesSendTheRealSequence** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::driverGesturesSendTheRealSequence -->

The `dblclick` gesture of `sysml_ui_diagram` SHALL send pointerdown, pointerup and click twice, so it follows the path a user takes.

- Satisfied by: gestureReplayer

1.45.1 **AGT-45.1 agentDoubleClick** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::driverGesturesSendTheRealSequence::agentDoubleClick -->

WHEN an agent sends a `dblclick` on a node description THEN the description editor opens through the same path as a real double-click

1.46 **AGT-46 cliFirstForModelWork** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::cliFirstForModelWork -->

Skills and `sysml_guide` topics SHALL teach agents to read and edit the model through `sysml` CLI subcommands, and to use MCP tools for UI and live-session work (`sysml_ui_*`, screenshots, editor context, live-webview tools). `sysml mcp` SHALL keep serving the full tool contract.

- Satisfied by: skills, toolDispatcher, serverCommands

1.46.1 **AGT-46.1 guideTopic** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::cliFirstForModelWork::guideTopic -->

WHEN an agent reads the `sysml-modeling` topic THEN it shows `sysml query`, `create`, `validate` and the edit verbs with `--format json`, and states that MCP serves the same operations

1.46.2 **AGT-46.2 agentWithoutAShell** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::cliFirstForModelWork::agentWithoutAShell -->

WHEN an MCP-only client lists tools THEN all model and UI tools are present and unchanged

1.47 **AGT-47 discoveryNeverGuesses** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::discoveryNeverGuesses -->

`sysml mcp` SHALL NOT silently choose between several live servers for a workspace; it SHALL report the clash and fail unless `--pid`, `--prefer-dev` or `SYSML_SERVER_PID` selects one.

- Satisfied by: serverDiscovery, serverCommands

1.47.1 **AGT-47.1 issue453** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::discoveryNeverGuesses::issue453 -->

WHEN an installed 0.6.0 window and a v0.8.0 development host are both open on the folder and the bridge starts without a selector THEN it lists both servers and fails instead of connecting to the 0.6.0 window

1.47.2 **AGT-47.2 devHostChosen** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::discoveryNeverGuesses::devHostChosen -->

WHEN `sysml mcp --prefer-dev` starts in the same situation THEN it connects to the development host

1.48 **AGT-48 textFirstServerInstructions** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::textFirstServerInstructions -->

The MCP server instructions SHALL say to write new content as SysML text and run `sysml check`, and SHALL NOT say to edit only through the tools.

- Satisfied by: skills, mcpHttpServer

1.48.1 **AGT-48.1 instructionsRead** (requirement) <!-- qn: SysMLEditorRequirements::AgentIntegration::agentIntegrationCapability::textFirstServerInstructions::instructionsRead -->

WHEN an agent connects THEN the instructions name `sysml check` and list rename, delete, move and redefine as tool tasks

Satisfaction: the components whose code implements each implemented requirement. Acceptance criteria are covered through their parent requirement.

AGT-01: crates/sysml-cli/src/mcp.rs (serve, headless_call) serves the contract over stdio headless or through the live server; crates/sysml-ls/src/hub.rs (sysml/tool, sysml/uiTool reverse request) serves socket clients and forwards editor-only tools to the editor, src/client/reverse-requests.ts answers them, and src/mcp/server.ts is the server the extension hosts

AGT-02: src/agent-integration.ts registers every tool as a VS Code language model tool and hosts the MCP server on the same handlers; src/agent-channels.ts decides which channels are active; src/client/tool-routing.ts sends both channels to the same sysml/tool request

AGT-03: crates/sysml-core/src/tools/read.rs (sysml_list_files, sysml_get_element_tree, sysml_get_element)

AGT-04: crates/sysml-core/src/tools/read.rs (sysml_validate); crates/sysml-ls/src/hub.rs gives socket clients the model with the open buffers and crates/sysml-ls/src/lib.rs watches workspace files so a file an agent changed on disk is included

AGT-05: src/agent-tools/output-schemas.ts and manifest.ts declare the output schemas and scripts/generate-manifest.ts writes schemas/mcp-tools.schema.json; src/mcp/server.ts and crates/sysml-cli/src/mcp.rs (tool_list, structuredContent) publish them and return structured content with the text; crates/sysml-core/src/tools/schema.rs validates input against them

AGT-06: crates/sysml-core/src/tools/diagram_tools.rs (sysml_list_diagrams) lists closed diagrams; src/diagram/agent-service.ts (list) lists the open ones

AGT-07: crates/sysml-core/src/tools/diagram_model.rs describes a diagram as JSON without opening it; src/diagram/describe.ts (describeDiagram) and agent-service.ts (renderImage) return the JSON and the PNG drawn by the webview renderer through src/webview/diagram/export-map.ts

AGT-08: crates/sysml-core/src/tools/diagram_tools.rs (create_diagram) and src/agent-tools/diagram-tools.ts with src/diagram/agent-service.ts (create) write the new file and return its path and description

AGT-09: crates/sysml-core/src/tools/diagram_tools.rs (add_to_diagram, remove_from_diagram, layout) and src/agent-tools/diagram-tools.ts with agent-service.ts (edit) change only the diagram file

AGT-10: src/diagram/agent-service.ts (edit) applies at once: an open diagram through DiagramEditorProvider.edit as one undoable, unsaved edit (src/diagram/diagram-editor.ts), a closed one by writing the file; tsToolHandlers not linked: the edit and undo step are in agent-service.ts and diagram-editor.ts

AGT-11: src/client/server-index.ts refreshes the mirror on model/changed, src/tree/tree-provider.ts rescans the tree, src/requirements/editor.ts re-renders on read.onDidChange, src/diagram/diagram-editor.ts follows model edits

AGT-12: src/agent-tools/diagram-tools.ts (sysml_get_editor_context) with src/agent-tools/editor-surfaces.ts (SurfaceTracker) and src/agent-ui-driver.ts (editor-context report)

AGT-13: crates/sysml-core/src/tools/edit_tools.rs and write.rs plan every model change as format-preserving edits through crates/sysml-core/src/edit/mod.rs (refusal on parse errors) and edit/diagrams.rs (diagram references follow a rename)

AGT-14: crates/sysml-core/src/tools/edit_tools.rs (sysml_create_element, sysml_set_element_properties, sysml_create_relationship) and write.rs (sysml_rename_element, sysml_delete_element)

AGT-15: crates/sysml-core/src/tools/requirements_model.rs (document_markdown) behind sysml_read_requirements_document

AGT-16: crates/sysml-core/src/tools/requirements_tools.rs (create_requirement) and edit_tools.rs (sysml_create_relationship for satisfy, verify, derivation) call crates/sysml-core/src/edit/requirements.rs, the planner the requirements editor uses

AGT-17: crates/sysml-core/src/tools/diagram_model.rs and src/diagram/describe.ts (DescribedBehavior) describe successions, transitions and messages for the three behaviour views

AGT-18: crates/sysml-core/src/tools/behavior_tools.rs (sysml_state_action), edit_tools.rs (sysml_set_transition) and crates/sysml-core/src/edit/behavior.rs plan the same text as the behaviour diagrams

AGT-19: crates/sysml-core/src/tools/read.rs reports the direction of features in sysml_get_element and sysml_get_element_tree

AGT-20: crates/sysml-core/src/tools/requirements_model.rs (matrix_text) behind sysml_read_verification_matrix, with the same rules as src/requirements/matrix.ts

AGT-21: src/diagram/agent-service.ts (renderImage with format png or svg) and crates/sysml-core/src/tools/diagram_tools.rs (sysml_show_hide_diagram_members, sysml_apply_diagram_aspect, layout-edit result text, untrusted refusal) with src/agent-tools/diagram-tools.ts

AGT-22: src/agent-ui-driver.ts (gate, UI_CONTROL_SETTING, the SysML Agent UI output channel) and src/agent-tools/ui-tools.ts (gateReason refusals naming the missing condition)

AGT-23: src/agent-tools/ui-tools.ts (isAllowedCommand allowlist, sysml_ui_command) and src/agent-ui-driver.ts (runCommand, path resolution, prompts answered with sysml_ui_answer)

AGT-24: src/agent-tools/ui-tools.ts (sysml_ui_diagram) sends the gestures through src/ui-gestures.ts to the diagram webview, whose renderer.ts handles them and returns the observed state; svgNotation not linked: gesture replay is the driver (ui-gestures.ts, gestureReplayer), not the notation

AGT-25: src/agent-tools/ui-tools.ts (sysml_ui_requirements) and src/ui-gestures.ts drive the requirements webview; src/requirements/editor.ts (RequirementsTestApi) and src/webview/requirements/main.ts (gesture, metrics) return the outline, items, matrix rows and pending edits

AGT-26: src/agent-tools/ui-tools.ts (sysml_ui_tree) and src/agent-ui-driver.ts (treeList, treeNode, tree commands offered for a node)

AGT-27: src/agent-tools/ui-tools.ts (sysml_ui_answer) and src/agent-ui-driver.ts (answer, PromptBroker in agent-tools/ui-support.ts, save-path check)

AGT-28: src/agent-tools/ui-tools.ts (sysml_ui_state) and src/agent-ui-driver.ts (state, message log)

AGT-29: src/agent-ui-driver.ts (screenshot) asks the open diagram editor (src/diagram/diagram-editor.ts testApi.pngWindow) and the requirements editor (src/requirements/editor.ts testApi.png) for the PNG of the live webview

AGT-31: src/agent-ui-driver.ts (TUTOR_SETTING, gate, audit channel) and src/agent-tools/ui-tools.ts (gateReason with the tutor purpose)

AGT-32: src/webview/shared/highlight.ts draws the spotlight and callout, src/agent-ui-driver.ts (highlight) resolves the target and src/agent-tools/ui-tools.ts (sysml_ui_highlight) lists valid targets


[Truncated at 60000 characters. Request a nested package (its qualified name is in the <!-- qn: --> marker of its heading) to read the rest.]


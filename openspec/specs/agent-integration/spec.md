# agent-integration Specification

## Purpose
The MCP server, tools, and guides through which agents read, edit, test, and are taught the model, diagrams, and UI.

## Requirements

### Requirement: Extension-hosted MCP server
The MCP server SHALL be served by `sysml mcp` through the workspace language server, exposing the published tool contract to any MCP-compliant agent on the same machine. Model tools SHALL work while VS Code is closed through a headless server; tools that need the editor UI SHALL require VS Code open on the workspace. The extension SHALL also host an MCP server of its own with the same tools, unless `sysml.agent.channels` is `lmTools`.

#### Scenario: External agent connects
- **WHEN** VS Code is open on the workspace and an MCP client connects using the documented configuration
- **THEN** the server lists its tools and every read and write tool works against that workspace, including unsaved buffers

#### Scenario: Discovery in VS Code
- **WHEN** `sysml.agent.channels` is `mcp`
- **THEN** the extension's MCP server is registered with VS Code, so in-editor agents can use it without manual configuration; with `both` (the default) it is not registered, so they see each tool once, as a Language Model Tool

#### Scenario: VS Code not running
- **WHEN** an MCP client connects while VS Code is not open
- **THEN** model read and write tools work against disk files and UI tools fail with a message stating that VS Code must be open on the workspace

#### Scenario: Contract unchanged
- **WHEN** the tool list is compared with `schemas/mcp-tools.schema.json`
- **THEN** names, inputs and outputs are identical

### Requirement: VS Code Language Model Tools channel
Unless `sysml.agent.channels` is `mcp`, the extension SHALL register the same agent tool set as VS Code Language Model Tools, so in-editor agents can call them without an MCP client. Each tool SHALL have the same name, input schema, result content, and behavior on both channels.

#### Scenario: In-editor agent reads an element
- **WHEN** an in-editor agent calls the get-element tool through Language Model Tools
- **THEN** it receives the same JSON as the MCP tool returns

#### Scenario: Unsaved buffers visible
- **WHEN** a `.sysml` file has unsaved edits in VS Code and an agent reads it through either channel
- **THEN** the result reflects the unsaved editor content

#### Scenario: Channel equivalence
- **WHEN** the same tool call is made over MCP and over Language Model Tools against the same workspace state
- **THEN** both produce identical results and identical file changes

### Requirement: Read model structure
Agent tools SHALL include tools to list SysML files, browse the element hierarchy, and get an element's details (kind, qualified name, type, multiplicity, documentation, owned members, relationships, source location) as structured JSON.

#### Scenario: Inspect element
- **WHEN** an agent requests details for `VehicleModel::Vehicle`
- **THEN** it receives JSON including its kind, owned members with kinds and types, and the file and line range of its declaration

#### Scenario: Depth limit
- **WHEN** an agent browses the element hierarchy without giving a depth
- **THEN** only a default number of levels is returned, each truncated element says how many members it has, and the agent can request a subtree by qualified name

### Requirement: Validate model
Agent tools SHALL include a validate tool that reports syntax errors and unresolved names for one file or the whole workspace, each with file, line, and message. It SHALL reflect unsaved editor content, and files changed on disk by an agent SHALL be included without the agent doing anything else.

#### Scenario: Agent checks its own edit
- **WHEN** an agent writes a `.sysml` file directly with an unclosed brace and then calls validate on it
- **THEN** the result lists the syntax error with its line

#### Scenario: Unresolved name
- **WHEN** a file declares `part engine : Engin;` and no element `Engin` is visible
- **THEN** validate reports an unresolved name at that position

#### Scenario: Clean model
- **WHEN** validate is called on a workspace with no problems
- **THEN** it returns an empty list

### Requirement: Published tool contract
Every agent tool SHALL declare an `outputSchema` (JSON Schema, object type, per MCP 2025-06-18) next to its input schema, and a successful call SHALL return `structuredContent` matching it, together with the same result as text for clients that ignore structured content. The input and output schema of every tool SHALL be published as [`schemas/mcp-tools.schema.json`](../../../schemas/mcp-tools.schema.json), generated from the tool definitions by `npm run generate:manifest`.

#### Scenario: Text result
- **WHEN** a tool's result is text (markdown or CSV)
- **THEN** it is returned as `{ "text": ... }`

#### Scenario: Error result
- **WHEN** a tool call fails
- **THEN** the error result carries no structured content

#### Scenario: Results validated in tests
- **WHEN** the tool tests run
- **THEN** another test validates each tool result against its output schema

#### Scenario: Structured result
- **WHEN** an agent calls validate over MCP
- **THEN** the result carries `structuredContent` with a `problems` list that validates against the validate tool's output schema in `schemas/mcp-tools.schema.json`, and the text content holds the same JSON

#### Scenario: Contract file stale
- **WHEN** a tool definition or output schema changes and `schemas/mcp-tools.schema.json` is not regenerated
- **THEN** the unit tests fail until `npm run generate:manifest` is run

### Requirement: List diagrams
Agent tools SHALL include a tool that lists the diagram files in the workspace with each diagram's kind and root element.

#### Scenario: List
- **WHEN** an agent lists diagrams in a workspace containing `vehicle.sysmld`
- **THEN** the result includes its path, kind, and root element

### Requirement: Read diagram as structure and image
A read-diagram tool SHALL return a structured JSON description of a diagram (kind, root, nodes and edges with resolved element names, kinds, types, containment, positions, and unresolved references) and, when requested, a PNG image of the diagram, drawn by the same renderer as the diagram editor. Reading SHALL NOT require the user to have opened the diagram first.

#### Scenario: Read with image
- **WHEN** an agent calls read-diagram on `vehicle.sysmld` with image requested
- **THEN** the result contains the JSON description and an `image/png` content item showing the diagram as the editor draws it

#### Scenario: Diagram not open
- **WHEN** an agent requests an image of a diagram that is not open in any editor
- **THEN** the image is still returned, and the user's active editor and focus are unchanged

#### Scenario: Read without image
- **WHEN** an agent calls read-diagram without requesting an image
- **THEN** only the JSON description is returned

#### Scenario: Image through Language Model Tools
- **WHEN** an in-editor agent requests the image through Language Model Tools
- **THEN** the PNG is returned as an image data part

### Requirement: Generate diagrams
Agent tools SHALL include a tool to create a diagram file from a root element and diagram kind, optionally restricted to a list of elements, returning the new diagram's path and description.

#### Scenario: Generate general view
- **WHEN** an agent requests a General View of `VehicleModel::Vehicle`
- **THEN** a new `.sysmld` file is written listing `Vehicle` and its direct members, and they are laid out automatically when the diagram is first rendered

### Requirement: Edit diagram contents
Agent tools SHALL include tools to add existing elements to a diagram, remove elements from a diagram, and re-run automatic layout. These tools SHALL change only the diagram file.

#### Scenario: Remove from diagram
- **WHEN** an agent calls remove-from-diagram on `engine`
- **THEN** only the diagram file changes

### Requirement: Agent diagram edits apply directly and are undoable
Agent diagram edits SHALL be applied immediately, without an approval prompt beyond any confirmation the agent harness itself imposes, and each tool call SHALL be one undo step for the user. Creating a diagram SHALL write the new file to disk. Changes to a diagram that is open in an editor SHALL be left unsaved, like a person's layout changes, until the user saves the diagram; changes to a diagram that is not open SHALL be written to disk.

#### Scenario: User undoes agent change
- **WHEN** an agent adds an element to an open diagram and the user then invokes Undo
- **THEN** the node is removed from the diagram

#### Scenario: Open diagram stays unsaved
- **WHEN** an agent re-runs layout on a diagram that is open in an editor
- **THEN** the editor shows the new layout and marks the diagram as having unsaved changes, and the file on disk is unchanged

#### Scenario: Diagram not open
- **WHEN** an agent adds an element to a diagram that is not open in any editor
- **THEN** the `.sysmld` file on disk contains the change

### Requirement: Live views reflect agent edits
Changes made through either channel SHALL be reflected in the tree, open diagrams, and requirements editors without reopening them.

#### Scenario: Diagram open during agent edit
- **WHEN** a diagram is open and an agent adds an element to it via either channel
- **THEN** the open editor shows the new node without reopening

### Requirement: Read what the user is looking at
An agent tool `sysml_get_editor_context` SHALL return the active diagram (workspace-relative path, kind, root element and `focused`) or none, the diagram element under the pointer, the selected elements, and the other open diagrams. The active diagram SHALL be the one in the active tab or, when that is not a diagram, the last active diagram panel if still visible. The tool SHALL be read-only and available over both agent channels.

#### Scenario: Element identification
- **WHEN** the result names a hovered or selected element
- **THEN** it identifies it as `sysml_read_diagram` does: qualified name, or locator for an unnamed statement, plus its diagram node or edge id

#### Scenario: Pointer over a node
- **WHEN** the user has `vehicle-general.sysmld` open in the active tab with the pointer over the `engine` node, and an agent calls `sysml_get_editor_context`
- **THEN** the result names `vehicle-general.sysmld`, its kind, and `VehicleModel::Vehicle::engine` as the hovered element

#### Scenario: Pointer over a line
- **WHEN** the pointer is over a transition line
- **THEN** the hovered element is that transition, identified by its locator, with its source and target

#### Scenario: Pointer outside the diagram
- **WHEN** the pointer is not over any element, or has left the diagram, or the diagram panel is hidden
- **THEN** the hovered element is none; the diagram is still reported while it is visible

#### Scenario: The user is in the chat
- **WHEN** the active tab is not a diagram, but a diagram panel that was active last is still visible
- **THEN** the result reports that diagram with `focused: false`, with its selection, and its hovered element unless the pointer has left it

#### Scenario: No diagram active
- **WHEN** no diagram panel is visible (no editor is open, or only text editors are visible)
- **THEN** the result says no diagram is active (`activeDiagram` is null), and lists the diagrams open in other tabs by path

### Requirement: Behavior parity with the GUI
Model-changing agent tools, on either channel, SHALL follow the same model-synchronization rules as GUI edits: minimal format-preserving text edits, valid generated SysML v2 text, refusal on files with parse errors, and diagram reference maintenance on rename.

#### Scenario: Agent adds a part
- **WHEN** an agent calls the add-element tool to add `part engine : Engine` to `VehicleModel::Vehicle`
- **THEN** the `.sysml` file receives the same text edit the diagram palette would produce

### Requirement: Edit the model
Agent tools SHALL include tools to create elements (optionally placing them on a diagram), delete elements from the model, rename elements, set element properties, and create connections and satisfy relationships.

#### Scenario: Create and place
- **WHEN** an agent creates `part battery : Battery` in `VehicleModel::Vehicle` with placement on `vehicle.sysmld`
- **THEN** the declaration is added to the `.sysml` file and a `battery` node appears on the diagram

#### Scenario: Delete versus remove
- **WHEN** an agent calls delete-element on `engine`
- **THEN** the declaration is removed from the `.sysml` file, unlike remove-from-diagram, which changes only the diagram

### Requirement: Read requirements document
Agent tools SHALL include a tool that returns the document view of a package as Markdown (headings with generated numbers, table of contents, paragraphs, requirement items, appendices), with each heading and requirement annotated by its qualified name.

#### Scenario: Agent reads specification
- **WHEN** an agent requests the document for `VehicleSpec`
- **THEN** it receives Markdown matching the document view's structure and numbering, with qualified names it can pass to edit tools

### Requirement: Edit requirements
Agent tools SHALL include tools to create a requirement and to add satisfy, verify, and derivation relationships, producing the same text as the requirements editor.

#### Scenario: Agent adds derivation
- **WHEN** an agent adds a derivation from `massLimit` to `chassisMass`
- **THEN** the model receives the same `#derivation connection` text the requirements editor would produce

### Requirement: Agent tools cover behaviour diagrams
The diagram tools (list, read as JSON and PNG, generate, add, remove, re-run layout) SHALL work for Action Flow, State Transition, and Sequence views. The JSON description SHALL include successions, transitions with their trigger, guard, and effect, and messages with their order.

#### Scenario: Generate a state diagram
- **WHEN** an agent requests a State Transition View of a state definition
- **THEN** a `.sysmld` file is written listing its states and transitions, and reading it returns them in the JSON description and in the image

### Requirement: Agent tools edit behaviour
Agent tools SHALL be able to create and delete actions, states, successions, transitions, and messages, producing the same text as the behaviour diagrams.

#### Scenario: Agent adds a transition
- **WHEN** an agent creates a transition from `off` to `on` with trigger `TurnOn`
- **THEN** the model receives the same transition text the State Transition View would produce

### Requirement: Feature direction in read tools
Agent read tools SHALL report the direction (`in`, `out`, `inout`) of features.

#### Scenario: Read a directed feature
- **WHEN** an agent reads part def `Frigate` with `out defenseStatus : ShipReport;`
- **THEN** the feature is reported with direction `out`

### Requirement: Read verification matrix tool
The agent tool `sysml_read_verification_matrix` SHALL return the matrix for a scope with the same rows, columns, and status as the editor.

#### Scenario: Read a matrix
- **WHEN** an agent calls `sysml_read_verification_matrix` on a requirements package
- **THEN** it gets one row per requirement with satisfied by, method, verified by, and status

### Requirement: Image format and aspect tools
`sysml_read_diagram` SHALL accept `format` of `png` (default) or `svg` with `includeImage`. A write tool SHALL show or hide a node's parts and ports and apply or clear an aspect. In an untrusted workspace the write tool SHALL refuse; each result SHALL say it is a layout edit.

#### Scenario: SVG image
- **WHEN** an agent reads a diagram with `includeImage` and `format: "svg"`
- **THEN** the result carries SVG text

#### Scenario: Untrusted workspace
- **WHEN** the workspace is untrusted and an agent applies an aspect
- **THEN** the call is refused

### Requirement: UI-control gate
The UI-control tools SHALL be available only when the setting `sysml.agent.uiControl` is on (user-level only, default off) and the workspace is trusted. Otherwise each call SHALL be refused with a reason naming the missing condition. Every UI action SHALL be written to the "SysML Agent UI" output channel with tool, target and arguments, whether or not it succeeded.

#### Scenario: Setting off
- **WHEN** `sysml.agent.uiControl` is off and an agent calls `sysml_ui_command`
- **THEN** the call is refused and the reason names the setting

#### Scenario: Workspace setting ignored
- **WHEN** a workspace's `.vscode/settings.json` sets `sysml.agent.uiControl` on and the user setting is off
- **THEN** the tools are refused

#### Scenario: Untrusted workspace
- **WHEN** the setting is on and the workspace is untrusted
- **THEN** every UI-control tool refuses, and the observation tool still answers `enabled: false`

#### Scenario: Action logged
- **WHEN** an enabled call runs
- **THEN** one line for it appears in the output channel

### Requirement: Allowlisted editor commands
`sysml_ui_command` SHALL run only commands on a fixed allowlist: `sysml.*` (delete commands included) and core undo, redo, save, save all, back, forward, close editor and close all editors. Other ids SHALL be refused; file-path arguments SHALL resolve inside the workspace. Prompts, including delete confirmations, SHALL be answered with `sysml_ui_answer` and logged.

#### Scenario: Allowed command
- **WHEN** an agent runs `sysml.newDiagram` with a package argument
- **THEN** the command runs and the result lists any prompt now open

#### Scenario: Delete confirmation
- **WHEN** an agent runs a delete command
- **THEN** a confirmation is open until answered, and the answer is logged

#### Scenario: Unlisted command
- **WHEN** an agent runs `workbench.action.terminal.new`
- **THEN** the call is refused and nothing runs

#### Scenario: Path outside the workspace
- **WHEN** a command argument is a path outside the workspace
- **THEN** the call is refused

### Requirement: Diagram webview actions
`sysml_ui_diagram` SHALL perform on an open diagram the gestures the integration tests use (select, multi-select, drag, resize, rubber-band, keys, context menu and its items, palette, drop, inline edit, toggles) and SHALL return the observed state after the gesture settles.

#### Scenario: Context menu listed and clicked
- **WHEN** an agent opens the context menu of a node
- **THEN** the result lists the item labels, and a following call can click one by label

#### Scenario: Multi-select and align
- **WHEN** an agent selects three nodes with shift and clicks Align Left
- **THEN** the result shows the three left edges equal

#### Scenario: Copy and paste across diagrams
- **WHEN** an agent presses Ctrl+C in diagram A and Ctrl+V in diagram B
- **THEN** B gains the nodes and the observation shows the clipboard held elements

### Requirement: Requirements editor actions
`sysml_ui_requirements` SHALL, for a package or file scope, switch between Document and Matrix, add a requirement inline, edit its text, drag a requirement in the table of contents to reorder or nest it, expand or collapse, and export the matrix. It SHALL return the metrics the integration tests read: outline, items, matrix rows, pending edits, and notice.

#### Scenario: Switch view
- **WHEN** an agent switches a scope from Document to Matrix
- **THEN** the result view is `matrix` and its rows are listed

#### Scenario: Reorder
- **WHEN** an agent drags a section before another in the table of contents
- **THEN** the outline order changes and the model file text matches

### Requirement: Tree actions
`sysml_ui_tree` SHALL list the visible tree nodes with labels and context values, select one node, collapse the tree, and invoke a view title command or a node context command offered for that node. It SHALL refuse a command not offered for the node.

#### Scenario: Context command
- **WHEN** an agent invokes Rename on a selected element node
- **THEN** an input box opens and is reported in the result

#### Scenario: Command not offered
- **WHEN** an agent invokes a diagram-only command on a package node
- **THEN** the call is refused

### Requirement: Answering prompts
`sysml_ui_answer` SHALL answer the open quick pick, multi-pick, input box, confirmation, choice dialog, or save dialog: pick by label, enter text (validation messages SHALL be returned), confirm, or cancel. A save or open dialog answer SHALL resolve inside the workspace.

#### Scenario: Input validation
- **WHEN** an input box is open and the agent enters an invalid name
- **THEN** the result carries the validation message and the box stays open

#### Scenario: Pick by label
- **WHEN** a quick pick is open and the agent answers with an item label
- **THEN** the pick resolves and the command completes

### Requirement: UI state observation
`sysml_ui_state` SHALL report: enabled flag, active editor and its dirty flag, selection per open editor, visible menus and items, the undo and redo labels, user-visible messages (information, warning, error) since the last read, open quick picks and input boxes, navigation history, and whether the clipboard holds text, an image, or elements. A message SHALL be kept until read.

#### Scenario: Message observed
- **WHEN** a command shows a warning to the user
- **THEN** the next state read lists it once

#### Scenario: Undo label
- **WHEN** a model edit has been made
- **THEN** the state shows the undo label for it

### Requirement: Webview screenshots
`sysml_ui_screenshot` SHALL return a PNG of what a webview currently displays (a diagram or the requirements editor, in the active theme, including selection, menus, legend and compartments), not the export renderer's output. Rendering SHALL stay in the webview.

#### Scenario: Legend visible
- **WHEN** the legend is toggled on and an agent takes a screenshot
- **THEN** the image shows the legend

### Requirement: Tutor gate
The tutor tools (`sysml_ui_highlight`, `sysml_ui_wait_for_user`) and the read-only tools `sysml_ui_state` and `sysml_ui_screenshot` SHALL be available when `sysml.agent.tutor` is on (application scope, default off) or `sysml.agent.uiControl` is on, and the workspace is trusted. With only the tutor setting on, every other UI tool SHALL be refused naming `sysml.agent.uiControl`. Every tutor call SHALL be written to the "SysML Agent UI" output channel before it runs.

#### Scenario: Tutor on, control off
- **WHEN** only `sysml.agent.tutor` is on and an agent calls `sysml_ui_highlight`, then `sysml_ui_command`
- **THEN** the highlight runs and the command is refused naming `sysml.agent.uiControl`

#### Scenario: Workspace setting ignored
- **WHEN** a workspace's `.vscode/settings.json` sets `sysml.agent.tutor` on and the user setting is off
- **THEN** the tutor tools are refused

#### Scenario: Untrusted workspace
- **WHEN** the tutor setting is on and the workspace is untrusted
- **THEN** the tutor tools refuse

#### Scenario: Call logged
- **WHEN** a tutor call runs
- **THEN** one line for it appears in the output channel

### Requirement: Highlight a target
`sysml_ui_highlight` SHALL show a spotlight and a callout on a target in the diagram or requirements webview. Targets SHALL be addressed as `sysml_ui_diagram` and `sysml_ui_requirements` address them. An unknown target SHALL return an error listing valid ones.

#### Scenario: Webview target
- **WHEN** an agent highlights palette item "Part" with text "Drag this onto the canvas"
- **THEN** the palette item is spotlit with the callout, and the result names the target as found

#### Scenario: Unknown target
- **WHEN** the target does not exist
- **THEN** the call fails and lists valid targets

### Requirement: VS Code chrome targets
For VS Code chrome (tree view title buttons, editor title actions, the Command Palette) no overlay is possible. `sysml_ui_highlight` SHALL reveal and focus the view, return a textual location, and state that no overlay was drawn.

#### Scenario: Chrome target
- **WHEN** an agent highlights the tree title button New File (`chrome: "treeNewFile"`)
- **THEN** the tree is revealed and focused, and the result gives its location and states that no overlay was drawn

### Requirement: Callout text is untrusted
Callout text is agent-controlled. It SHALL be rendered as plain text, never as HTML, limited to 280 characters (longer text truncated), with no links or images.

#### Scenario: Markup in callout
- **WHEN** the text is `<img src=x onerror=...>`
- **THEN** the callout shows the characters literally and nothing executes

### Requirement: Wait for the user
`sysml_ui_wait_for_user` SHALL wait up to `timeoutSeconds` (default 60, maximum 300) for the next user action and return its kind and, where there is one, its id: a gesture in a webview, an executed `sysml.*` command, or a change of the selection or the active editor. It SHALL NOT return text the user typed. It SHALL return `timedOut: true` when nothing happened. It SHALL NOT run commands, gestures or answer prompts, and actions made by agent tools SHALL not be reported as user actions.

#### Scenario: User acts
- **WHEN** the agent waits and the user places a palette element
- **THEN** the call returns the kind of that action

#### Scenario: Timeout
- **WHEN** nothing happens within the timeout
- **THEN** the call returns `timedOut: true`

#### Scenario: Agent action not reported
- **WHEN** an agent tool changes the selection during a wait
- **THEN** that change is not returned as a user action

### Requirement: Relationship kinds query
`sysml_relationship_kinds` SHALL return the valid relationship kinds for a source and target and the reason each other kind is refused. It SHALL NOT change the model.

#### Scenario: Query a pair
- **WHEN** an agent asks for the kinds between a requirement and a part
- **THEN** the result lists satisfy as valid and gives reasons for the others

### Requirement: Find and replace tool
`sysml_find_replace` SHALL return a preview by default and apply the replace as one edit when `apply` is true. It SHALL refuse a replace that creates a name clash.

#### Scenario: Preview then apply
- **WHEN** an agent calls it without `apply`, then with `apply: true`
- **THEN** the first call changes nothing and lists the edits, and the second applies them saved at once

### Requirement: Redefine tool
`sysml_redefine_feature` SHALL insert a redefinition in a usage and SHALL NOT modify the definition.

#### Scenario: Redefine through the tool
- **WHEN** an agent redefines an inherited feature of a usage
- **THEN** the usage gains the redefinition and the definition text is unchanged

### Requirement: Element read reports relationships and inherited features
`sysml_get_element` SHALL report the relationships of an element and, for a usage, its inherited features with their declaring definition.

#### Scenario: Read a usage
- **WHEN** an agent reads a usage that inherits `mass`
- **THEN** `mass` is listed as inherited with its declaring definition

### Requirement: Tools for parity features
Agent tools SHALL cover duplicate, delete impact, expressions, visibility, diagram view state, timeslices, variations, requirement parts, package export, related elements and shown-in, each reporting a refusal reason.

#### Scenario: Duplicate by tool
- **WHEN** an agent calls `sysml_duplicate_element` on a part
- **THEN** a copy is saved and its id returned

### Requirement: Validation reports rules
`sysml_validate` SHALL report specification rule diagnostics with the element and the rule, and one error for an incomplete redefinition.

#### Scenario: Rule diagnostic
- **WHEN** a model breaks a checked rule
- **THEN** the result names the element and rule id

### Requirement: Use case tools
Agent tools SHALL create `use case def`, `use case`, `actor`, `subject` and `include use case`, and `sysml_relationship_kinds` SHALL report `include` where the target is a use case.

#### Scenario: Include
- **WHEN** an agent creates an include from a use case to another use case
- **THEN** `include use case` is saved at once

### Requirement: Editor context reports every selection
`sysml_get_editor_context` SHALL also report the Model tree selection, the requirements editor selection, the element at the text cursor or selection, and the surface used last, as additive fields.

#### Scenario: Tree selection
- **WHEN** the user selects a part in the tree and calls the tool
- **THEN** the tree field lists its qualified name and the last surface is tree

#### Scenario: Text selection
- **WHEN** the user selects text covering two elements in a `.sysml` editor
- **THEN** both elements are reported

### Requirement: Crossings in validation
`sysml_validate` and `sysml_read_diagram` SHALL report the line crossings of an open diagram as pairs of lines, and the Problems panel SHALL show one `edge-crossings` warning per diagram, governed by `sysml.diagram.lint.crossings` (`off`, `info`, `warning`; default `warning`) and a minimum count.

#### Scenario: Crossing warning
- **WHEN** an open diagram has three crossings
- **THEN** one warning lists them and `sysml_validate` returns the same pairs

#### Scenario: Closed diagram
- **WHEN** the diagram is not open
- **THEN** the last count is kept and the message says it was measured when last open

### Requirement: Driver gestures send the real sequence
The `dblclick` gesture of `sysml_ui_diagram` SHALL send pointerdown, pointerup and click twice, so it follows the path a user takes.

#### Scenario: Agent double-click
- **WHEN** an agent sends a `dblclick` on a node description
- **THEN** the description editor opens through the same path as a real double-click

### Requirement: CLI first for model work
Skills and `sysml_guide` topics SHALL teach agents to write new content as SysML text, to read, check and refactor the model through `sysml` CLI subcommands, and to use MCP tools for UI and live-session work (`sysml_ui_*`, screenshots, editor context, live-webview tools). `sysml mcp` SHALL keep serving the full tool contract.

#### Scenario: Guide topic
- **WHEN** an agent reads the `sysml-modeling` topic
- **THEN** it shows `sysml check`, `query`, `create`, `validate` and the edit verbs with `--format json`, and states that MCP serves clients without a shell

#### Scenario: Agent without a shell
- **WHEN** an MCP-only client lists tools
- **THEN** all model and UI tools of the contract are present

### Requirement: Discovery never guesses
`sysml mcp` SHALL NOT silently choose between several live servers for a workspace; it SHALL report the clash and fail unless `--pid`, `--prefer-dev` or `SYSML_SERVER_PID` selects one.

#### Scenario: Issue 453
- **WHEN** an installed 0.6.0 window and a v0.8.0 development host are both open on the folder and the bridge starts without a selector
- **THEN** it lists both servers and fails instead of connecting to the 0.6.0 window

#### Scenario: Dev host chosen
- **WHEN** `sysml mcp --prefer-dev` starts in the same situation
- **THEN** it connects to the development host

### Requirement: Text-first server instructions
The MCP server instructions SHALL say to write new content as SysML text and run `sysml check`, and SHALL NOT say to edit only through the tools.

#### Scenario: Instructions read
- **WHEN** an agent connects
- **THEN** the instructions name `sysml check` and list rename, delete, move and redefine as tool tasks

### Requirement: A deleted diagram file is not reported as existing
When the file of a diagram is missing on disk, the tools SHALL treat it as not existing, even while an editor still holds its document: `sysml_read_diagram` and `sysml_layout_diagram` SHALL answer that there is no such file, and `sysml_build_diagrams` SHALL write a listed file again and report it as created. If the open document has unsaved changes, the answer SHALL say so and the changes SHALL NOT be discarded. A new diagram that was never saved has no file yet and SHALL still be listed, read and laid out; its path is not free for `sysml_create_diagram`.

#### Scenario: Deleted while open
- **WHEN** a diagram file listed in `diagrams.toml` is deleted while its editor is open without unsaved changes, and `sysml_build_diagrams` runs
- **THEN** the file is written again and counted as created

#### Scenario: Deleted while open with changes
- **WHEN** the same happens to an editor that holds unsaved changes
- **THEN** the file is not written over them and the answer says that the open editor holds unsaved changes

## MODIFIED Requirements

### Requirement: Extension-hosted MCP server
The MCP server SHALL be served by `sysml mcp` through the workspace language server, exposing the published tool contract unchanged to any MCP-compliant agent on the same machine. Model tools SHALL work while VS Code is closed through a headless server; tools that need the editor UI SHALL require VS Code open on the workspace.

#### Scenario: External agent connects
- **WHEN** VS Code is open on the workspace and an MCP client connects using the documented configuration
- **THEN** the server lists its tools and every read and write tool works against that workspace, including unsaved buffers

#### Scenario: Discovery in VS Code
- **WHEN** the extension is installed in VS Code
- **THEN** the MCP server is registered with VS Code so in-editor agents can use it without manual configuration

#### Scenario: VS Code not running
- **WHEN** an MCP client connects while VS Code is not open
- **THEN** model read and write tools work against disk files and UI tools fail with a message stating that VS Code must be open on the workspace

#### Scenario: Contract unchanged
- **WHEN** the tool list is compared with `schemas/mcp-tools.schema.json`
- **THEN** names, inputs and outputs are identical to the TypeScript implementation

## ADDED Requirements

### Requirement: CLI first for model work
Skills and `sysml_guide` topics SHALL teach agents to read and edit the model through `sysml` CLI subcommands, and to use MCP tools for UI and live-session work (`sysml_ui_*`, screenshots, editor context, live-webview tools). `sysml mcp` SHALL keep serving the full tool contract.

#### Scenario: Guide topic
- **WHEN** an agent reads the `sysml-modeling` topic
- **THEN** it shows `sysml query`, `create`, `validate` and the edit verbs with `--format json`, and states that MCP serves the same operations

#### Scenario: Agent without a shell
- **WHEN** an MCP-only client lists tools
- **THEN** all model and UI tools are present and unchanged

### Requirement: Discovery never guesses
`sysml mcp` SHALL NOT silently choose between several live servers for a workspace; it SHALL report the clash and fail unless `--pid`, `--prefer-dev` or `SYSML_SERVER_PID` selects one.

#### Scenario: Issue 453
- **WHEN** an installed 0.6.0 window and a v0.8.0 development host are both open on the folder and the bridge starts without a selector
- **THEN** it lists both servers and fails instead of connecting to the 0.6.0 window

#### Scenario: Dev host chosen
- **WHEN** `sysml mcp --prefer-dev` starts in the same situation
- **THEN** it connects to the development host

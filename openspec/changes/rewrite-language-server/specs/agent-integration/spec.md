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

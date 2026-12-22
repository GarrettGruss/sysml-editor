## ADDED Requirements

### Requirement: Text-first server instructions
The MCP server instructions SHALL say to write new content as SysML text and run `sysml check`, and SHALL NOT say to edit only through the tools.

#### Scenario: Instructions read
- **WHEN** an agent connects
- **THEN** the instructions name `sysml check` and list rename, delete, move and redefine as tool tasks

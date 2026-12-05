## ADDED Requirements

### Requirement: Core selection and parity
The `sysml.core` setting SHALL choose the `typescript`, `rust` or `compare` core, and in `compare` the extension SHALL use the TypeScript result and log every difference in diagnostics, tree, planned edits and tool output.

#### Scenario: Compare
- **WHEN** `sysml.core` is `compare` and the cores disagree on a diagnostic
- **THEN** the TypeScript result is shown and the difference is logged

#### Scenario: Rollback
- **WHEN** the user sets `sysml.core` to `typescript` after the default moved to `rust`
- **THEN** the extension uses the TypeScript core without reinstalling

### Requirement: Edits flow through the server
A GUI edit SHALL be planned by the server as text edits, applied by the client as one undoable step and saved at once, after which tree and diagram refresh from the re-parsed text.

#### Scenario: Diagram edit
- **WHEN** the user adds a part in a diagram
- **THEN** one text edit is applied, one undo reverts it and the tree shows the new part

# text-first-authoring Specification

## Purpose
How agents write new model content as SysML text and verify it with `sysml check` and `sysml apply`, with the tools kept for refactors.

## Requirements

### Requirement: Text first for new content
The agent instructions and skills SHALL tell agents to write new content as SysML text and then run `sysml check`, and to use the tools for refactors.

#### Scenario: New package
- **WHEN** an agent adds a package with ten definitions
- **THEN** it writes one file and runs one `sysml check` call

### Requirement: Transactional apply
`sysml apply --ops` SHALL run all operations in one transaction and write nothing if any operation fails.

#### Scenario: Failure rolls back
- **WHEN** the third of five operations fails
- **THEN** no file changes and the output names operation 3 and its error

### Requirement: Rename in text
`sysml check` SHALL NOT move an element ID on its own after a rename done in text, and SHALL hint to use `sysml rename` when a probable rename is found.

#### Scenario: Probable rename
- **WHEN** an element disappears and one with identical content appears in the same file
- **THEN** check reports a probable rename with the hint

### Requirement: Reload on disk change
The editor SHALL reload a workspace file changed on disk, and SHALL keep the buffer and show a notice if the open document has unsaved edits. The notice SHALL name the file ("X was changed on disk and has unsaved edits here."), offer Compare, Keep Mine and Use the File on Disk, appear once per change without blocking (files changed together share one notice, which offers Review One by One and Keep Mine; while a notice of a file is open, a further change of it is told at most every 30 seconds), offer the choice again after Compare, and not appear when both hold the same content, for a file the editor saves automatically, or for a change the editor or its server made. Keep Mine SHALL change neither the text nor the file: tools refuse to edit the file until the user saves it over the one on disk. It SHALL be listed among the notices of `sysml_ui_state`.

#### Scenario: Agent writes a file
- **WHEN** a file changes on disk and is not open with unsaved edits
- **THEN** the tree and open diagrams update without a prompt

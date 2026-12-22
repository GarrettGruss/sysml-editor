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
The editor SHALL reload a workspace file changed on disk. When the open document has unsaved edits, it SHALL keep them and show a notice that names the file and offers Compare, Keep Mine and Use the File on Disk. Keep Mine SHALL change neither the text nor the file; tools SHALL refuse to edit that file until the user saves it.

#### Scenario: Agent writes a file
- **WHEN** a file changes on disk and is not open with unsaved edits
- **THEN** the tree and open diagrams update without a prompt

### Requirement: Disk change notices do not disturb
A disk change notice SHALL not block and SHALL appear once per change; files changed together SHALL share one notice. None SHALL appear when both hold the same content, for a file that is saved automatically, or for a change that the editor or its server made. `sysml_ui_state` SHALL list the notices.

#### Scenario: Many files change at once
- **WHEN** switching a branch changes 30 files with unsaved edits
- **THEN** one notice appears for all of them, which offers to review them one by one

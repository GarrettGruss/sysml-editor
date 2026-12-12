## ADDED Requirements

### Requirement: Check command
The `sysml` CLI SHALL provide `check [files...] [--dodaf] [--format json|text]` that parses, resolves and runs the semantic rules, prints one problem list with file:line:col, code, message and fix hint, and exits 0 with no errors, 1 with errors, 2 on a usage error, 3 on an I/O error.

#### Scenario: Inherited feature changed
- **WHEN** a usage changes a feature it inherits from its definition
- **THEN** check reports an error at that position with a hint to change the definition and exits 1

#### Scenario: DoDAF gaps
- **WHEN** `--dodaf` runs on a model with plan gaps and no errors
- **THEN** the gaps are listed as warnings and the exit status is 0

### Requirement: Apply command
The `sysml` CLI SHALL provide `apply --ops <file.json|->` running tool operations in one transaction, through the live workspace server when there is one (`--pid`, `--prefer-dev`).

#### Scenario: Stdin
- **WHEN** `--ops -` is given a JSON list on stdin
- **THEN** the operations run as one transaction and the check list is printed

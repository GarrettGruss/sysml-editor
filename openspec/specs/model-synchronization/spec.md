# model-synchronization Specification

## Purpose
Parsing the workspace and keeping the model index and edits in sync with the SysML text.

## Requirements

### Requirement: SysML text is the source of truth
All semantic model state SHALL be read from and written to `.sysml` textual files. GUI views (tree, diagrams, requirements editor) SHALL be projections of the parsed model plus diagram view state, and SHALL NOT keep a separate copy of semantic data that can diverge from the text.

#### Scenario: Reload consistency
- **WHEN** VS Code is restarted
- **THEN** all views show exactly what the `.sysml` files declare, and nothing else

### Requirement: Full language coverage
The extension SHALL parse the complete SysML v2 textual notation of the targeted release, including expressions and behavioral constructs it does not display. A file that is valid SysML v2 SHALL NOT be reported as having syntax errors. User-written KerML files are not loaded.

#### Scenario: Official examples parse
- **WHEN** the example, training, and validation models of the targeted SysML v2 release are loaded
- **THEN** they are loaded without syntax errors

#### Scenario: Constructs that are not displayed
- **WHEN** a file contains state machines, calculations, and constraint expressions alongside parts
- **THEN** the parts appear in the tree and the file is not marked as having errors

### Requirement: Standard library resolution
References to the SysML v2 standard library SHALL resolve, including library packages written in KerML. The library SHALL be read-only.

#### Scenario: KerML-defined type
- **WHEN** a model declares `attribute name : ScalarValues::String;`
- **THEN** the type resolves to the library element and is shown as the attribute's type

### Requirement: Text edits propagate to views
Changes to `.sysml` documents (including unsaved editor buffers and external file changes) SHALL be re-parsed and propagated to every open view of the model within one second for files up to 5,000 lines.

#### Scenario: Live property change
- **WHEN** the user changes `part engine;` to `part engine : Engine;` in the text editor
- **THEN** the tree shows the new type on `engine` without the user saving

### Requirement: Display with syntax errors
When a `.sysml` file has syntax errors, views SHALL show the last successfully parsed model for that file with an error indicator that links to the error location.

#### Scenario: Broken file
- **WHEN** the user types an incomplete declaration into a file that parsed a moment ago
- **THEN** the tree keeps showing that file's previous contents, marked with an error indicator

### Requirement: GUI edits produce minimal text edits
Every model-changing GUI operation (add, delete, rename, retype, connect, edit documentation, add relationship), whether started by a person or an agent, SHALL be applied as a VS Code workspace edit that changes only the text spans needed, preserving the formatting, comments, and ordering of unrelated text.

#### Scenario: Insert preserves formatting
- **WHEN** a part is added to a part def whose body contains comments and custom indentation
- **THEN** the new declaration is inserted with the body's indentation and all existing text is byte-identical outside the inserted span

#### Scenario: Delete removes whole declaration
- **WHEN** an element with a body and preceding `doc` comment is deleted
- **THEN** its full declaration, body, and attached documentation are removed and no dangling syntax remains

### Requirement: Generated text is valid SysML v2
Text produced by GUI operations SHALL parse without errors under the SysML v2 textual grammar of the targeted release.

#### Scenario: Round trip
- **WHEN** an element is added via the diagram and the file is re-parsed
- **THEN** the parse produces no new errors and the new element appears at the expected qualified name

### Requirement: Undo and redo across views
A GUI model edit SHALL be undoable as a single step, and undoing it SHALL restore both the `.sysml` text and the diagram view state it created (e.g. the placed node).

#### Scenario: Undo add
- **WHEN** the user adds a part from the palette and then invokes Undo
- **THEN** the declaration is removed from the text and the node is removed from the diagram

### Requirement: Edits blocked on syntax errors
GUI and agent model edits that target a file with syntax errors SHALL be refused with a message directing the user to fix the errors. A file SHALL be treated as having errors only when it is not valid SysML v2.

#### Scenario: Edit blocked
- **WHEN** a file has a syntax error and the user tries to add an element to it from a diagram
- **THEN** the operation is refused with a message linking to the error location, and no text is changed

#### Scenario: Valid file with undisplayed constructs
- **WHEN** a valid file contains state machines and calculations and the user adds a part to it from a diagram
- **THEN** the edit is applied

### Requirement: Rename refactoring
Renaming an element through the GUI SHALL update its declaration, all textual references to it resolvable within the workspace, and all diagram file references.

#### Scenario: Rename definition
- **WHEN** the user renames `part def Engine` to `Motor` via the diagram
- **THEN** `part engine : Engine;` elsewhere becomes `part engine : Motor;`, and diagrams referencing `Engine` are updated

### Requirement: Editors and text stay in sync
The graphical editors and the SysML text SHALL always describe the same model. Every model-changing edit from a graphical editor, the tree, or an agent SHALL be written to the `.sysml` text and saved to disk immediately, so that no view shows a model element that is absent from the saved text or omits one that is present. Diagram layout and style SHALL NOT be saved by a model edit.

#### Scenario: Diagram edit is on disk at once
- **WHEN** the user adds a part from the palette
- **THEN** the `.sysml` file on disk contains the new part without the user saving, and the `.sysmld` file on disk lists the new node

#### Scenario: Pending layout is not saved by a model edit
- **WHEN** the user moves a node, does not save the diagram, and then adds a part from the palette
- **THEN** the `.sysmld` file on disk lists the new node but still has the moved node's previous position, and the diagram is still marked as having unsaved changes

#### Scenario: Undo in the text editor
- **WHEN** the user adds a part from a diagram and then undoes the change in the text editor
- **THEN** the node disappears from the diagram and no unresolved placeholder is left for it

#### Scenario: Closing without saving
- **WHEN** the user edits the model from a diagram and closes VS Code without saving anything
- **THEN** on reopening, the text and the diagram both show the edited element, and unsaved layout changes are gone

### Requirement: References in generated text
When an edit refers to another element, such as a type or a connection end, the generated text SHALL resolve to that element. The short name SHALL be used when the element is already visible from the edited location; otherwise an import of the element SHALL be added to the enclosing package and the short name used. If that import would make another name in scope ambiguous, the fully qualified name SHALL be written instead and no import added.

#### Scenario: Already visible
- **WHEN** the user types `engine` as `Engine` and `Engine` is in the same package
- **THEN** the declaration becomes `part engine : Engine;` and no import is added

#### Scenario: Import added
- **WHEN** `Engine` is defined in package `Powertrain`, which the edited package does not import
- **THEN** `private import Powertrain::Engine;` is added to the edited package and the declaration becomes `part engine : Engine;`

#### Scenario: Import would clash
- **WHEN** the edited package already has a different element named `Engine` in scope
- **THEN** the declaration becomes `part engine : Powertrain::Engine;` and no import is added

### Requirement: Names are quoted when needed
Names in generated text that are not valid basic names, including reserved words and names with spaces, SHALL be written as quoted names.

#### Scenario: Name needs quoting
- **WHEN** the user names a new part `fuel pump`
- **THEN** the declaration is `part 'fuel pump';`

### Requirement: Scale budgets
The editor SHALL stay usable on a generated model of about 10 MB and 150,000 elements, a diagram of 1,000 elements, and a workspace of 2,000 diagrams, with documented budgets checked by tests.

#### Scenario: Large model
- **WHEN** the scale test parses and indexes the generated model
- **THEN** the times are within the documented budget

#### Scenario: Many diagrams
- **WHEN** 2,000 diagram files are listed
- **THEN** listing completes without parsing each file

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

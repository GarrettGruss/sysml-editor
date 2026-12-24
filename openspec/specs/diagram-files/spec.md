# diagram-files Specification

## Purpose
The .sysmld diagram file format and how diagram files are stored, loaded, and saved.

## Requirements

### Requirement: Separate diagram file
Diagram state SHALL be stored in dedicated diagram files with the `.sysmld` extension, separate from `.sysml` files. A diagram file SHALL contain only presentation state: diagram kind, the set of shown elements and relationships, positions, sizes, edge routing, collapsed/expanded state, and style overrides. It SHALL NOT contain SysML semantic content (names, types, multiplicities, documentation, relationships) except as references.

#### Scenario: Moving a node
- **WHEN** the user moves a node on a diagram and saves
- **THEN** only the `.sysmld` file changes; no `.sysml` file changes

#### Scenario: Deleting the diagram
- **WHEN** the user deletes a `.sysmld` file
- **THEN** no SysML model content is lost

### Requirement: Human-readable, diff-friendly format
Diagram files SHALL be UTF-8 JSON with a declared format `version`, deterministic key ordering, and stable element ordering, so that unchanged diagrams produce no diff on save.

#### Scenario: Save without changes
- **WHEN** a diagram is opened and saved without modification
- **THEN** the file bytes are unchanged

### Requirement: Linking to model elements
Each diagram file SHALL declare its linked context (`root` and `sources`), and each node and edge SHALL reference its SysML element by qualified name, or by a structural locator (owner, kind, ends and, among identical statements, a position) when the element has no name.

#### Scenario: Reference by qualified name
- **WHEN** a diagram shows `part engine` owned by `Vehicle`
- **THEN** the node stores the reference `VehicleModel::Vehicle::engine`

#### Scenario: Survives rename
- **WHEN** `engine` is renamed with a rename command or tool
- **THEN** the stored reference is updated and the node still resolves

#### Scenario: Unnamed connection
- **WHEN** a diagram shows a `connect` statement
- **THEN** the edge stores a locator with the owner, the kind and the ends of the connection and still resolves after unrelated statements are added

### Requirement: Format version
The editor, the Markdown preview and the web viewer SHALL read format version 1 only, and the editor SHALL write version 1. A version 2 file (stable IDs, written by `sysml diagram migrate --allow-version-2`) SHALL be refused with a message that names `sysml diagram migrate --to 1`.

#### Scenario: Version 2 file
- **WHEN** the user opens a version 2 diagram
- **THEN** it is not drawn, and the message says how to turn it back into version 1

#### Scenario: Migration without the flag
- **WHEN** `sysml diagram migrate vehicle.sysmld` runs without `--allow-version-2`
- **THEN** nothing is written and the exit status is 2

### Requirement: Unresolved references
When a diagram reference cannot be resolved to a model element (e.g. the element was deleted or renamed by an external text edit), the diagram SHALL keep the stored view state, render the item as an "unresolved" placeholder, and offer to remove it or re-link it to an existing element. Unresolved items SHALL NOT be silently dropped from the file.

#### Scenario: External deletion
- **WHEN** a part referenced by a diagram is deleted by hand in the text editor
- **THEN** the diagram shows that node as unresolved, with actions "Remove from diagram" and "Re-link…"

#### Scenario: Rename typed in the text editor
- **WHEN** the user hand-edits `part engine : Engine` to `part motor : Engine` and no other element under that owner changes
- **THEN** the diagram treats it as a rename, keeps the node at its position, and updates its stored reference

### Requirement: Agent-authorable diagram files
The diagram file format SHALL be published as a JSON Schema. Node position and size fields SHALL be optional; when a diagram is opened or read and any node lacks a position, those nodes SHALL be placed by automatic layout without moving positioned nodes.

#### Scenario: Diagram without coordinates
- **WHEN** a `.sysmld` file listing nodes with references but no positions is opened
- **THEN** the editor displays the nodes laid out automatically, and saving writes their computed positions

### Requirement: Diagram creation
The user SHALL be able to create a new diagram from a selected model element (via tree or command palette), choosing a diagram kind; the new diagram is pre-populated with the element and its direct owned members.

#### Scenario: New diagram from tree
- **WHEN** the user picks "New Diagram…" on part def `Vehicle` and chooses "General View"
- **THEN** a new unsaved diagram opens showing `Vehicle` and its direct members

### Requirement: Reference maintenance on rename and move
When an element is renamed or moved through the extension (tree, diagram, or rename command), all diagram files referencing it SHALL be updated to the new qualified name.

#### Scenario: Rename from tree
- **WHEN** the user renames `Engine` to `Motor` via the tree
- **THEN** every `.sysmld` file referencing `...::Engine` (or its owned members) is updated, and the diagrams still show the element at the same position

### Requirement: New diagram stays unsaved
"New Diagram…" SHALL open the diagram unsaved, with the intended path shown in the tab, and SHALL NOT write the `.sysmld` file. With no edits beyond the generated layout, closing SHALL give no prompt and leave no file. Model edits from the diagram SHALL still be written to the `.sysml` text at once and mark the diagram dirty. Saving SHALL write the file at the intended path, or ask for a path if one exists there.

#### Scenario: Close without edits
- **WHEN** the user creates a diagram and closes it without edits
- **THEN** there is no prompt and no `.sysmld` file

#### Scenario: Model edit in unsaved diagram
- **WHEN** the user adds a state from the palette of an unsaved diagram
- **THEN** the state is written to the `.sysml` file at once and the diagram stays unsaved (and is dirty)

#### Scenario: Edited then closed
- **WHEN** the user moves or styles something in the unsaved diagram and closes it
- **THEN** the usual save prompt appears

#### Scenario: Save
- **WHEN** the user presses Ctrl+S
- **THEN** the file is written at the intended path

### Requirement: Agent diagrams are written at once
The agent tool `sysml_create_diagram` SHALL write the `.sysmld` file at once.

#### Scenario: Agent creates a diagram
- **WHEN** an agent calls `sysml_create_diagram`
- **THEN** the file exists on disk when the call returns

### Requirement: Style data for legend, compartments and aspects
The diagram file SHALL store the legend toggle, per-node hidden compartments, and named aspects as optional style keys. Files without them SHALL load unchanged; unknown keys SHALL be kept on save. These keys change only on diagram save.

#### Scenario: Round trip
- **WHEN** the user hides a compartment, saves, and reopens
- **THEN** the compartment is still hidden

#### Scenario: Old file
- **WHEN** a diagram saved before this change is opened
- **THEN** it loads with all compartments shown and no legend

### Requirement: Save and copy diagram as image
Commands SHALL save the open diagram as PNG or SVG to a path the user picks, and copy it to the clipboard as PNG. The image shows the whole diagram in the chosen theme (light, or the editor theme), including the legend, and is independent of zoom. A write failure SHALL show an error.

#### Scenario: Save SVG
- **WHEN** the user runs Save Diagram as Image and picks `ship.svg`
- **THEN** `ship.svg` is a valid SVG of the whole diagram

#### Scenario: Copy
- **WHEN** the user runs Copy Diagram as Image
- **THEN** the clipboard holds a PNG of the diagram

### Requirement: Stored view state
A diagram file SHALL store hide, fade, pin, expose, frame, banner and node style, written only when the user saves.

#### Scenario: Round trip
- **WHEN** a diagram with a pinned node is saved and reopened
- **THEN** the node is pinned

### Requirement: Stored line-end snap point
A diagram file SHALL store, for a line end the user moved, the side and index of its snap point as layout, written only when the user saves the diagram. A file without it SHALL route automatically.

#### Scenario: Round trip
- **WHEN** the user moves a line end to another snap point, saves, and reopens
- **THEN** the line end is on the same snap point

#### Scenario: Model edit does not save
- **WHEN** a model edit follows an unsaved snap point change
- **THEN** the diagram file is not written

### Requirement: Hops and view options are not stored
Line hops SHALL NOT be written to the diagram file or the model.

#### Scenario: Save with hops
- **WHEN** a diagram with crossings is saved
- **THEN** the file holds no hop data

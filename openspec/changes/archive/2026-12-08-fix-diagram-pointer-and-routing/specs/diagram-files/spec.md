## ADDED Requirements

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

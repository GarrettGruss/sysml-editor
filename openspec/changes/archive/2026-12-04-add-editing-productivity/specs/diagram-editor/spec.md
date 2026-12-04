## ADDED Requirements

### Requirement: Create relationship from a selection
Selecting two diagram elements SHALL offer "Create Relationship..." listing only the valid kinds. The webview SHALL send the request to the host by message. The relationship SHALL be written to the text and saved at once; diagram layout SHALL stay in memory until the diagram is saved. Undo SHALL restore the text.

#### Scenario: Two selected elements
- **WHEN** the user selects two elements and chooses Create Relationship
- **THEN** only valid kinds are offered, the chosen one is written to the text, and the diagram file is not saved by this edit

#### Scenario: Invalid pair
- **WHEN** the pair has no valid kind or the chosen kind is refused
- **THEN** a message says why and the text is unchanged

#### Scenario: Undo
- **WHEN** the user undoes the creation
- **THEN** the text before the creation is restored

### Requirement: Properties panel for any element
The properties panel SHALL be a view in the SysML sidebar and SHALL show, for any selected element (from the diagram, the tree or the text cursor), name, kind, documentation, type, multiplicity and relationships. Edits SHALL go through the edit planner and be saved at once. On a usage, inherited features SHALL be shown read-only. The panel SHALL update when the text changes. It SHALL talk to the host only by message.

#### Scenario: Show an element
- **WHEN** the user selects a part usage
- **THEN** its name, kind, documentation, type, multiplicity and relationships are shown

#### Scenario: Edit a field
- **WHEN** the user changes the multiplicity
- **THEN** the text changes and is saved at once

#### Scenario: Inherited feature on a usage
- **WHEN** the selected usage inherits `mass`
- **THEN** `mass` is listed read-only with its definition, and its inputs are disabled

#### Scenario: Text changes
- **WHEN** the element is renamed in the text editor
- **THEN** the panel shows the new name without a reselect

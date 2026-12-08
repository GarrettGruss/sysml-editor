## MODIFIED Requirements

### Requirement: Linking to model elements
Each diagram file SHALL declare its linked context, and each node and edge SHALL reference its SysML element by stable ID with a qualified-name hint. Version 1 files that use qualified names or structural locators SHALL still open and SHALL be converted when the user saves the diagram.

#### Scenario: Reference by qualified name
- **WHEN** a diagram shows `part engine` owned by `Vehicle`
- **THEN** the node stores the element's stable ID and the hint `VehicleModel::Vehicle::engine`

#### Scenario: Survives rename
- **WHEN** `engine` is renamed in the text
- **THEN** the node still resolves and the hint is updated on the next save

#### Scenario: Migrating version 1
- **WHEN** a version 1 diagram is opened and then saved
- **THEN** a `.sysmld.v1.bak` copy is written and the file holds version 2 with IDs

#### Scenario: Unnamed connection
- **WHEN** a diagram shows a `connect` statement
- **THEN** the edge stores the connection's stable ID and still resolves after unrelated statements are added

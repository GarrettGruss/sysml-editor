## ADDED Requirements

### Requirement: Tools for parity features
Agent tools SHALL cover duplicate, delete impact, expressions, visibility, diagram view state, timeslices, variations, requirement parts, package export, related elements and shown-in, each reporting a refusal reason.

#### Scenario: Duplicate by tool
- **WHEN** an agent calls `sysml_duplicate_element` on a part
- **THEN** a copy is saved and its id returned

### Requirement: Validation reports rules
`sysml_validate` SHALL report specification rule diagnostics with the element and the rule, and one error for an incomplete redefinition.

#### Scenario: Rule diagnostic
- **WHEN** a model breaks a checked rule
- **THEN** the result names the element and rule id

### Requirement: Use case tools
Agent tools SHALL create `use case def`, `use case`, `actor`, `subject` and `include use case`, and `sysml_relationship_kinds` SHALL report `include` where the target is a use case.

#### Scenario: Include
- **WHEN** an agent creates an include from a use case to another use case
- **THEN** `include use case` is saved at once

### Requirement: Editor context reports every selection
`sysml_get_editor_context` SHALL also report the Model tree selection, the requirements editor selection, the element at the text cursor or selection, and the surface used last, as additive fields.

#### Scenario: Tree selection
- **WHEN** the user selects a part in the tree and calls the tool
- **THEN** the tree field lists its qualified name and the last surface is tree

#### Scenario: Text selection
- **WHEN** the user selects text covering two elements in a `.sysml` editor
- **THEN** both elements are reported

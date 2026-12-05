## ADDED Requirements

### Requirement: Tools for parity features
The server SHALL provide tools for duplicate, delete impact, expressions, visibility, diagram view state, timeslices, variations, requirement parts, package export, related elements and shown-in, each reporting a refusal reason.

#### Scenario: Duplicate by tool
- **WHEN** an agent calls `sysml_duplicate_element` on a part
- **THEN** a copy is saved and its id returned

### Requirement: Validation reports rules
`sysml_validate` SHALL report specification rule diagnostics with the element and the rule, and one error for an incomplete redefinition.

#### Scenario: Rule diagnostic
- **WHEN** a model breaks a checked rule
- **THEN** the result names the element and rule id

### Requirement: Use case tools
The server SHALL create `use case def`, `use case`, `actor`, `subject` and `include use case` through its tools, and `sysml_relationship_kinds` SHALL report `include` where the target is a use case.

#### Scenario: Include
- **WHEN** an agent creates an include from a use case to another use case
- **THEN** `include use case` is saved at once

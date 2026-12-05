## ADDED Requirements

### Requirement: Requirement constraints, stakeholders and concerns
The requirements editor SHALL create and remove `require constraint`, `assume constraint`, `stakeholder` (picking an existing part usage) and `frame concern` members, shown in compartments.

#### Scenario: Add stakeholder
- **WHEN** the user picks part usage `owner` for a requirement
- **THEN** a `stakeholder` member referencing it is saved

#### Scenario: Invalid reference
- **WHEN** the picked element is not a part usage
- **THEN** it is refused with a message

### Requirement: Table row actions
The requirements table SHALL offer "Remove from table" (the element stays; state is in memory until saved), "Add sub-requirement" and a hierarchy toggle.

#### Scenario: Remove from table
- **WHEN** the user removes a row from the table
- **THEN** the requirement remains in the model and can be added back

### Requirement: Configurations table
A configurations table SHALL list configurable attributes and variations, one row per feature path, with layout kept in memory until saved.

#### Scenario: Rows per path
- **WHEN** a usage has two variations
- **THEN** each feature path has its own row

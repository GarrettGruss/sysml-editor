## ADDED Requirements

### Requirement: Scale budgets
The editor SHALL stay usable on a generated model of about 10 MB and 150,000 elements, a diagram of 1,000 elements, and a workspace of 2,000 diagrams, with documented budgets checked by tests.

#### Scenario: Large model
- **WHEN** the scale test parses and indexes the generated model
- **THEN** the times are within the documented budget

#### Scenario: Many diagrams
- **WHEN** 2,000 diagram files are listed
- **THEN** listing completes without parsing each file

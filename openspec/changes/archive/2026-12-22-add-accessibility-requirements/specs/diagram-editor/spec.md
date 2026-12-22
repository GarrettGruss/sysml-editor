## MODIFIED Requirements

### Requirement: Theme and accessibility
The editor SHALL use VS Code theme colors, support light, dark, and high-contrast themes, and support keyboard operation for selection and removal. Accessibility requirements beyond these, including the WCAG 2.2 AA target, are in the `accessibility` capability.

#### Scenario: Keyboard delete
- **WHEN** a node is selected and the user presses Delete
- **THEN** "Remove from Diagram" is performed

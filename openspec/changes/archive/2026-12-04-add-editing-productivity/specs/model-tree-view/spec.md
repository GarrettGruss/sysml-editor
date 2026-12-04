## ADDED Requirements

### Requirement: Create Relationship in the tree
The tree's context menu on an element SHALL offer "Create Relationship..." with the same valid kinds, a picker for the other end, and the same result as the diagram action.

#### Scenario: From the tree
- **WHEN** the user chooses Create Relationship on a requirement and picks a part
- **THEN** the satisfy relationship is written to the text and saved at once

### Requirement: Redefine action on inherited features
An inherited feature shown under a usage SHALL offer "Redefine" when it can be redefined, and no action when it cannot. After the action the tree SHALL show the redefinition under the usage.

#### Scenario: Redefine from the tree
- **WHEN** the user chooses Redefine on inherited `mass` under a usage
- **THEN** the usage shows its own `mass` redefinition and the definition is unchanged

#### Scenario: Not redefinable
- **WHEN** an inherited feature cannot be redefined
- **THEN** the context menu has no Redefine entry

### Requirement: Find and Replace in Model
The tree view and Command Palette SHALL offer "Find and Replace in Model..." that shows a preview before applying.

#### Scenario: Open from the tree
- **WHEN** the user runs the command
- **THEN** it asks for find and replace text and shows the preview list

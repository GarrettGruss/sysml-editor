## ADDED Requirements

### Requirement: Duplicate an element
The editor SHALL duplicate an element into a chosen owner with a unique name, copying owned members and keeping its own outgoing references (type, redefinitions, targets) but not connections to outside elements, and SHALL refuse a duplicate that breaks a rule. Duplicating SHALL NOT copy connections to elements outside the copy.

#### Scenario: Name clash
- **WHEN** duplicating into an owner where the copy name exists
- **THEN** a unique name is chosen

#### Scenario: References kept
- **WHEN** a part typed `Engine` is duplicated
- **THEN** the copy is typed `Engine` and a connection to an outside element is not copied

#### Scenario: Forbidden owner
- **WHEN** the chosen owner cannot hold the element
- **THEN** the duplicate is refused and nothing changes

### Requirement: Label shorthand
A label SHALL accept shorthand for name, short name, type, multiplicity, subsetting and redefinition, and report the invalid part without applying anything.

#### Scenario: Valid shorthand
- **WHEN** the user enters `mass :> m : Real [0..*]`
- **THEN** subsetting, type and multiplicity are written at once

### Requirement: Visibility and model browser
Properties SHALL edit visibility as public, private or protected, and a model browser SHALL pick referenced elements.

#### Scenario: Set private
- **WHEN** the user sets visibility to private
- **THEN** the `private` keyword is written at once

### Requirement: Nested redefinition
Redefinition SHALL accept a nested path such as `engine.power` from a usage or diagram node, without changing the definition.

#### Scenario: Nested path
- **WHEN** the user redefines `engine.power` in a usage
- **THEN** `:>> engine.power` is inserted in the usage only

### Requirement: Edit expressions
The editor SHALL create and edit expressions, apply them with Ctrl+Enter or Update, and refuse invalid text with a message.

#### Scenario: Invalid expression
- **WHEN** the text does not parse
- **THEN** it is reported and not saved

### Requirement: Export a package
The editor SHALL move or copy a package to its own file with references valid, and create a file from a template.

#### Scenario: Export
- **WHEN** a package is exported to a new file
- **THEN** references to it still resolve

### Requirement: Variability and requirement parts
The editor SHALL create `variation` and `variant` members, `require constraint` and `assume constraint`, `stakeholder` and `frame concern` members, each saved at once.

#### Scenario: Variant
- **WHEN** the user adds a variant to a variation
- **THEN** a `variant` member is saved

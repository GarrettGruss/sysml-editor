## ADDED Requirements

### Requirement: Relationship kinds query
`sysml_relationship_kinds` SHALL return the valid relationship kinds for a source and target and the reason each other kind is refused. It SHALL NOT change the model.

#### Scenario: Query a pair
- **WHEN** an agent asks for the kinds between a requirement and a part
- **THEN** the result lists satisfy as valid and gives reasons for the others

### Requirement: Find and replace tool
`sysml_find_replace` SHALL return a preview by default and apply the replace as one edit when `apply` is true. It SHALL refuse a replace that creates a name clash.

#### Scenario: Preview then apply
- **WHEN** an agent calls it without `apply`, then with `apply: true`
- **THEN** the first call changes nothing and lists the edits, and the second applies them saved at once

### Requirement: Redefine tool
`sysml_redefine_feature` SHALL insert a redefinition in a usage and SHALL NOT modify the definition.

#### Scenario: Redefine through the tool
- **WHEN** an agent redefines an inherited feature of a usage
- **THEN** the usage gains the redefinition and the definition text is unchanged

### Requirement: Element read reports relationships and inherited features
`sysml_get_element` SHALL report the relationships of an element and, for a usage, its inherited features with their declaring definition. `sysml_create_relationship` is unchanged.

#### Scenario: Read a usage
- **WHEN** an agent reads a usage that inherits `mass`
- **THEN** `mass` is listed as inherited with its declaring definition

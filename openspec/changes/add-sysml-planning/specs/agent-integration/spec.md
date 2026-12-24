# Spec Delta

## ADDED Requirements

### Requirement: Metadata and attribute values in element details
`sysml_get_element` SHALL return, for each annotation of the element, its name and its values, and for each attribute that the element gives a value, the name and the value. Text values SHALL be returned without quotation marks and escapes.

#### Scenario: Why is this required
- **WHEN** an agent reads a requirement that has a status and a rationale with quotation marks
- **THEN** the answer holds the word of the status and the text of the rationale as it was written

#### Scenario: Annotation without values
- **WHEN** an element carries a tag without values
- **THEN** the answer names the tag, as before

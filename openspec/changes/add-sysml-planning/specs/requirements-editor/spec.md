# Spec Delta

## MODIFIED Requirements

### Requirement: Matrix status and coverage
Status SHALL be one of "open", "not satisfied", "partly satisfied", "no verification", or "covered". A requirement whose `StatusInfo` says `open`, on itself or on the nearest owner with a status, SHALL be "open" and SHALL count neither as covered nor as a gap. A child SHALL count its parent's `satisfy` and `verify`, and a requirement definition (with the requirements it owns) SHALL count as satisfied only when every usage of it is satisfied. A coverage summary and filters for the gaps SHALL be shown.

#### Scenario: Inherited satisfy
- **WHEN** a parent requirement is satisfied and its child has no own `satisfy`
- **THEN** the child is not shown as "not satisfied"

#### Scenario: Filter gaps
- **WHEN** the user filters for "no verification"
- **THEN** only those rows are shown

#### Scenario: Open requirement
- **WHEN** a capability has 12 satisfied requirements and one with the status `open` that nothing satisfies
- **THEN** the open one is shown as "open", the capability is not "partly satisfied" because of it, and the summary counts it separately

## ADDED Requirements

### Requirement: Status and reason in the document
The document view and its Markdown export SHALL show, for each requirement that has them, the status of its `StatusInfo`, the text of its `Rationale` and `Issue`, and the values of the attributes that its type declares. A requirement that has none of them SHALL look as before.

#### Scenario: Planned requirement
- **WHEN** a requirement has the status `open` and a rationale
- **THEN** its heading says "open" and the reason stands below its text, in the editor and in the exported file

#### Scenario: Reason of a decision
- **WHEN** the document shows a decision with a rationale
- **THEN** the choice and the reason can both be read, and the requirements that follow from it are named

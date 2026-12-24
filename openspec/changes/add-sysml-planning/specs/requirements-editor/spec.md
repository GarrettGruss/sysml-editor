# Spec Delta

## MODIFIED Requirements

### Requirement: Matrix status and coverage
Status SHALL be one of "open", "not satisfied", "partly satisfied", "no verification", "no method", or "covered". "No method" SHALL be a satisfied and verified requirement that has a verification case inside it which names no `VerificationMethod`, on itself or on its definition, or of whose verification cases none names one; it SHALL count as a gap. A requirement whose `StatusInfo` says `open`, on itself or on the nearest owner with a status, SHALL be "open" and SHALL count neither as covered nor as a gap; so SHALL a requirement definition without a status, its own or an owner's, of which every usage is open, with what it owns (one with some usages open does not count the open ones, and one without usages is unchanged). The document, the export and the tools SHALL give the same status. A child SHALL count its parent's `satisfy` and `verify`, a requirement usage SHALL count the `verify` of its definition unless it redefines or subsets another requirement or adds a constraint, a concern, a nested requirement, an attribute value or text of its own (then it is a different claim), and a requirement definition (with the requirements it owns) SHALL count as satisfied only when every usage of it is satisfied. A coverage summary and filters for the gaps SHALL be shown.

#### Scenario: Inherited satisfy
- **WHEN** a parent requirement is satisfied and its child has no own `satisfy`
- **THEN** the child is not shown as "not satisfied"

#### Scenario: Verification of the definition
- **WHEN** a verification case verifies requirement definition `D`, usage `u1 : D` has no content of its own and usage `u2 : D` has its own `doc`
- **THEN** `u1` is shown as verified by the case, and `u2` as "no verification"

#### Scenario: Filter gaps
- **WHEN** the user filters for "no verification"
- **THEN** only those rows are shown

#### Scenario: Case without a method
- **WHEN** a satisfied requirement has one verification case and it names no method
- **THEN** the requirement is shown as "no method" and not as "covered"

#### Scenario: Open requirement
- **WHEN** a capability has 12 satisfied requirements and one with the status `open` that nothing satisfies
- **THEN** the open one is shown as "open", the capability is not "partly satisfied" because of it, and the summary counts it separately

#### Scenario: One scenario without a method
- **WHEN** a satisfied requirement has two verification cases inside it and one of them names no method
- **THEN** the requirement is shown as "no method", also when a case in another package names one

## ADDED Requirements

### Requirement: Scenarios in the document
The document view and its Markdown export SHALL show each verification case that stands inside a requirement below that requirement, with its number, name, text, method and the test that it names. In the editor its text SHALL be editable. A verification case that stands elsewhere SHALL be named under "Verified by", as before, and one that is shown as a scenario SHALL NOT be named there again.

#### Scenario: Read a scenario
- **WHEN** a requirement owns a verification case with the text "WHEN an unknown option is given THEN the exit code is 2"
- **THEN** the page and the exported file show this text below the requirement, with the method and the name of the test

#### Scenario: Case in another package
- **WHEN** a verification case in another package verifies the requirement
- **THEN** only its name stands under "Verified by"

### Requirement: Status and reason in the document
The document view and its Markdown export SHALL show, for each requirement that has them, the status of its `StatusInfo`, the text of its `Rationale` and `Issue`, and the values of the attributes that its type declares. A requirement that has none of them SHALL look as before.

#### Scenario: Planned requirement
- **WHEN** a requirement has the status `open` and a rationale
- **THEN** its heading says "open" and the reason stands below its text, in the editor and in the exported file

#### Scenario: Reason of a decision
- **WHEN** the document shows a decision with a rationale
- **THEN** the choice and the reason can both be read, and the requirements that follow from it are named

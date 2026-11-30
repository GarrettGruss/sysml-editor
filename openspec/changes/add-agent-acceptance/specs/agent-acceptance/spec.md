## ADDED Requirements

### Requirement: Acceptance case issue
The repository SHALL provide an issue template labelled `acceptance` capturing the starting input, the must-contain list, N, builder model and effort, grader model and pass threshold.

#### Scenario: Malformed case
- **WHEN** the lead reads an issue with no must-contain list
- **THEN** it comments the missing field and starts no run

### Requirement: Isolated serialised runs
The `sysml-acceptance` skill SHALL run N builder subagents one at a time, each in its own workspace folder with its own VS Code window, and SHALL withhold the must-contain list from builders.

#### Scenario: Two runs
- **WHEN** N is 2
- **THEN** the second run starts only after the first VS Code window is closed, in a different folder

### Requirement: Three-layer grading
A grader agent distinct from the builder SHALL score each run by deterministic checks, must-contain coverage queried through MCP tools, and a rubric judge. A hard deterministic failure SHALL fail the run. The judge SHALL decide only runs within 0.05 of the threshold.

#### Scenario: Unresolved reference
- **WHEN** a run's model has an unresolved reference
- **THEN** the run is failed regardless of coverage

### Requirement: Aggregation
The system SHALL compute pass rate, median, minimum and maximum run scores as a pure function and compare them with the case threshold.

#### Scenario: Threshold
- **WHEN** 2 of 3 runs pass and the median is at least the threshold
- **THEN** the case is met

### Requirement: Publication
The lead SHALL post a score-table comment, commit artifacts to `acceptance/<issue>-<date>`, record the extension commit and skill versions, file linked bug issues for deficiencies, and close the issue only if the threshold is met.

#### Scenario: Below threshold
- **WHEN** the threshold is not met
- **THEN** the issue stays open and the comment lists the failures

### Requirement: Runs require VS Code
Acceptance runs SHALL require VS Code with the extension; there is no standalone mode and no automated CI trigger.

#### Scenario: No editor
- **WHEN** no VS Code window is available for the workspace
- **THEN** the lead stops and tells the user

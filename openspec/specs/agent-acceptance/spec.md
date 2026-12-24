# agent-acceptance Specification

## Purpose
How agent acceptance cases are defined, run by builder subagents and graded, so that agent behaviour on a whole task can be measured and compared.

## Requirements

### Requirement: Acceptance case issue
The repository SHALL provide an issue template labelled `acceptance` capturing the starting input, the must-contain list, N, builder model and effort, and grader model.

#### Scenario: Malformed case
- **WHEN** the lead reads an issue with no must-contain list
- **THEN** it comments the missing field and starts no run

### Requirement: Isolated serialised runs
The `sysml-acceptance` skill SHALL run N builder subagents one at a time, each in its own workspace folder with its own VS Code window, and SHALL withhold the must-contain list from builders.

#### Scenario: Two runs
- **WHEN** N is 2
- **THEN** the second run starts only after the first VS Code window is closed, in a different folder

### Requirement: Three-layer scoring
A grader agent distinct from the builder SHALL score each run by deterministic checks, must-contain coverage queried through MCP tools, and a rubric judge. Scores SHALL be reported as information only; no automatic threshold, weight or tiebreak SHALL decide the result.

#### Scenario: Unresolved reference
- **WHEN** a run's model has an unresolved reference
- **THEN** the report shows the failed check and the run is still presented for human review

### Requirement: Summary statistics
The system SHALL compute per-run summaries and the median, minimum and maximum across runs as a pure function.

#### Scenario: Three runs
- **WHEN** three run scores are given
- **THEN** the median, minimum and maximum are returned

### Requirement: Publication and human review
The lead SHALL post a score-table comment, commit artifacts to `acceptance/<issue>-<date>`, and record the extension commit and skill versions. Deficiencies SHALL be filed as bug issues without waiting for a verdict. The maintainer SHALL be asked to review the final run before the deploy branch is merged into `main`, and only the maintainer's verdict SHALL close the acceptance issue.

#### Scenario: Awaiting review
- **WHEN** the comment is posted
- **THEN** the issue stays open until the maintainer records a verdict

### Requirement: Runs require VS Code
Acceptance runs SHALL require VS Code with the extension; there is no standalone mode and no automated CI trigger.

#### Scenario: No editor
- **WHEN** no VS Code window is available for the workspace
- **THEN** the lead stops and tells the user

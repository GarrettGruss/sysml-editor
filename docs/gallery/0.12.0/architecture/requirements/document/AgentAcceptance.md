# AgentAcceptance <!-- qn: SysMLEditorRequirements::AgentAcceptance -->

1 **ACC agentAcceptanceCapability** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability -->

Repeatable, graded acceptance runs in which builder agents design a model from a starting input in an issue and a separate grader scores it, reviewed by the maintainer. (The delta spec has no Purpose; this text is written from the proposal of add-agent-acceptance.)

1.1 **ACC-01 acceptanceCaseIssue** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::acceptanceCaseIssue -->

The repository SHALL provide an issue template labelled `acceptance` capturing the starting input, the must-contain list, N, builder model and effort, and grader model.

1.1.1 **ACC-01.1 malformedCase** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::acceptanceCaseIssue::malformedCase -->

WHEN the lead reads an issue with no must-contain list THEN it comments the missing field and starts no run

1.2 **ACC-02 isolatedSerialisedRuns** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::isolatedSerialisedRuns -->

The `sysml-acceptance` skill SHALL run N builder subagents one at a time, each in its own workspace folder with its own VS Code window, and SHALL withhold the must-contain list from builders.

1.2.1 **ACC-02.1 twoRuns** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::isolatedSerialisedRuns::twoRuns -->

WHEN N is 2 THEN the second run starts only after the first VS Code window is closed, in a different folder

1.3 **ACC-03 threeLayerScoring** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::threeLayerScoring -->

A grader agent distinct from the builder SHALL score each run by deterministic checks, must-contain coverage queried through MCP tools, and a rubric judge. Scores SHALL be reported as information only; no automatic threshold, weight or tiebreak SHALL decide the result.

1.3.1 **ACC-03.1 unresolvedReference** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::threeLayerScoring::unresolvedReference -->

WHEN a run's model has an unresolved reference THEN the report shows the failed check and the run is still presented for human review

1.4 **ACC-04 summaryStatistics** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::summaryStatistics -->

The system SHALL compute per-run summaries and the median, minimum and maximum across runs as a pure function.

1.4.1 **ACC-04.1 threeRuns** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::summaryStatistics::threeRuns -->

WHEN three run scores are given THEN the median, minimum and maximum are returned

1.5 **ACC-05 publicationAndHumanReview** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::publicationAndHumanReview -->

The lead SHALL post a score-table comment, commit artifacts to `acceptance/<issue>-<date>`, record the extension commit and skill versions, and ask the maintainer to review the models. Only after the maintainer records a verdict SHALL the issue be closed or bug issues filed.

1.5.1 **ACC-05.1 awaitingReview** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::publicationAndHumanReview::awaitingReview -->

WHEN the comment is posted THEN the issue stays open until the maintainer records a verdict

1.6 **ACC-06 runsRequireVSCode** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::runsRequireVSCode -->

Acceptance runs SHALL require VS Code with the extension; there is no standalone mode and no automated CI trigger.

1.6.1 **ACC-06.1 noEditor** (requirement) <!-- qn: SysMLEditorRequirements::AgentAcceptance::agentAcceptanceCapability::runsRequireVSCode::noEditor -->

WHEN no VS Code window is available for the workspace THEN the lead stops and tells the user

Satisfaction: the components whose code implements each implemented requirement. Acceptance criteria are covered through their parent requirement.


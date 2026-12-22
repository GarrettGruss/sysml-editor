_Exported from package `ReqAgentAcceptance` on 2026-12-22T23:40:06Z. A snapshot: regenerate it to refresh._

# ReqAgentAcceptance <!-- qn: ReqAgentAcceptance -->

1 **AAC AgentAcceptanceCapability** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability -->

How agent acceptance cases are defined, run by builder subagents and graded, so that agent behaviour on a whole task can be measured and compared.

1.1 **AAC-01 AcceptanceCaseIssue** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::AcceptanceCaseIssue -->

The repository SHALL provide an issue template labelled `acceptance` capturing the starting input, the must-contain list, N, builder model and effort, and grader model.

1.1.1 **AAC-01.1 MalformedCase** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::AcceptanceCaseIssue::MalformedCase -->

WHEN the lead reads an issue with no must-contain list THEN it comments the missing field and starts no run

1.2 **AAC-02 IsolatedSerialisedRuns** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::IsolatedSerialisedRuns -->

The `sysml-acceptance` skill SHALL run N builder subagents one at a time, each in its own workspace folder with its own VS Code window, and SHALL withhold the must-contain list from builders.

1.2.1 **AAC-02.1 TwoRuns** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::IsolatedSerialisedRuns::TwoRuns -->

WHEN N is 2 THEN the second run starts only after the first VS Code window is closed, in a different folder

1.3 **AAC-03 ThreeLayerScoring** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::ThreeLayerScoring -->

A grader agent distinct from the builder SHALL score each run by deterministic checks, must-contain coverage queried through MCP tools, and a rubric judge. Scores SHALL be reported as information only; no automatic threshold, weight or tiebreak SHALL decide the result.

1.3.1 **AAC-03.1 UnresolvedReference** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::ThreeLayerScoring::UnresolvedReference -->

WHEN a run's model has an unresolved reference THEN the report shows the failed check and the run is still presented for human review

1.4 **AAC-04 SummaryStatistics** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::SummaryStatistics -->

The system SHALL compute per-run summaries and the median, minimum and maximum across runs as a pure function.

1.4.1 **AAC-04.1 ThreeRuns** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::SummaryStatistics::ThreeRuns -->

WHEN three run scores are given THEN the median, minimum and maximum are returned

1.5 **AAC-05 PublicationAndHumanReview** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::PublicationAndHumanReview -->

The lead SHALL post a score-table comment, commit artifacts to `acceptance/<issue>-<date>`, and record the extension commit and skill versions. Deficiencies SHALL be filed as bug issues without waiting for a verdict. The maintainer SHALL be asked to review the final run before the deploy branch is merged into `main`, and only the maintainer's verdict SHALL close the acceptance issue.

1.5.1 **AAC-05.1 AwaitingReview** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::PublicationAndHumanReview::AwaitingReview -->

WHEN the comment is posted THEN the issue stays open until the maintainer records a verdict

1.6 **AAC-06 RunsRequireVSCode** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::RunsRequireVSCode -->

Acceptance runs SHALL require VS Code with the extension; there is no standalone mode and no automated CI trigger.

1.6.1 **AAC-06.1 NoEditor** (requirement) <!-- qn: ReqAgentAcceptance::AgentAcceptanceCapability::RunsRequireVSCode::NoEditor -->

WHEN no VS Code window is available for the workspace THEN the lead stops and tells the user

Not satisfied by a part of the system, on purpose:

- **AAC-01** (out of scope): Acceptance tooling: an issue template of the repository, not shipped code.
- **AAC-02** (out of scope): Acceptance tooling: the sysml-acceptance skill runs the cases; it is a process outside the shipped product.
- **AAC-03** (out of scope): Acceptance tooling: the grader agent and its scoring; process outside the shipped product.
- **AAC-04** (out of scope): Acceptance tooling: summary statistics live in test/acceptance, which is test code.
- **AAC-05** (out of scope): Process requirement: publication and human review of an acceptance run.
- **AAC-06** (out of scope): Process requirement: acceptance runs need VS Code; no code implements this.

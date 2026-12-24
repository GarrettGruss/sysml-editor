_Exported from package `ReqAgentAcceptance` on 2026-12-23T21:32:33Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | AAC | AgentAcceptanceCapability |  |  |  | not satisfied |
| 1.1 | AAC-01 | AcceptanceCaseIssue | out of scope |  |  | not satisfied |
| 1.1.1 | AAC-01.1 | MalformedCase | out of scope |  |  | not satisfied |
| 1.2 | AAC-02 | IsolatedSerialisedRuns | out of scope |  |  | not satisfied |
| 1.2.1 | AAC-02.1 | TwoRuns | out of scope |  |  | not satisfied |
| 1.3 | AAC-03 | ThreeLayerScoring | out of scope |  |  | not satisfied |
| 1.3.1 | AAC-03.1 | UnresolvedReference | out of scope |  |  | not satisfied |
| 1.4 | AAC-04 | SummaryStatistics | out of scope |  |  | not satisfied |
| 1.4.1 | AAC-04.1 | ThreeRuns | out of scope |  |  | not satisfied |
| 1.5 | AAC-05 | PublicationAndHumanReview | out of scope |  |  | not satisfied |
| 1.5.1 | AAC-05.1 | AwaitingReview | out of scope |  |  | not satisfied |
| 1.6 | AAC-06 | RunsRequireVSCode | out of scope |  |  | not satisfied |
| 1.6.1 | AAC-06.1 | NoEditor | out of scope |  |  | not satisfied |

Not satisfied by a part of the system, on purpose:

- **AAC-01** (out of scope): Acceptance tooling: an issue template of the repository, not shipped code.
- **AAC-02** (out of scope): Acceptance tooling: the sysml-acceptance skill runs the cases; it is a process outside the shipped product.
- **AAC-03** (out of scope): Acceptance tooling: the grader agent and its scoring; process outside the shipped product.
- **AAC-04** (out of scope): Acceptance tooling: summary statistics live in test/acceptance, which is test code.
- **AAC-05** (out of scope): Process requirement: publication and human review of an acceptance run.
- **AAC-06** (out of scope): Process requirement: acceptance runs need VS Code; no code implements this.

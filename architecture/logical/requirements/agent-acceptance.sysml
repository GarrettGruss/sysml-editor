package ReqAgentAcceptance {
    private import Arch::*;
    requirement <'AAC'> AgentAcceptanceCapability {
        doc /* How agent acceptance cases are defined, run by builder subagents and graded, so that agent behaviour on a whole task can be measured and compared. */
        @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Purpose"; }
        @Status { value = "out of scope"; reason = "Acceptance tooling: an issue template of the repository, not shipped code."; }
        requirement <'AAC-01'> AcceptanceCaseIssue {
            doc /* The repository SHALL provide an issue template labelled `acceptance` capturing the starting input, the must-contain list, N, builder model and effort, and grader model. */
            @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Acceptance case issue"; }
            @Status { value = "out of scope"; reason = "Acceptance tooling: an issue template of the repository, not shipped code."; }
            requirement <'AAC-01.1'> MalformedCase {
                doc /* WHEN the lead reads an issue with no must-contain list THEN it comments the missing field and starts no run */
                @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Acceptance case issue: Malformed case"; }
            }
        }
        requirement <'AAC-02'> IsolatedSerialisedRuns {
            doc /* The `sysml-acceptance` skill SHALL run N builder subagents one at a time, each in its own workspace folder with its own VS Code window, and SHALL withhold the must-contain list from builders. */
            @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Isolated serialised runs"; }
            @Status { value = "out of scope"; reason = "Acceptance tooling: the sysml-acceptance skill runs the cases; it is a process outside the shipped product."; }
            requirement <'AAC-02.1'> TwoRuns {
                doc /* WHEN N is 2 THEN the second run starts only after the first VS Code window is closed, in a different folder */
                @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Isolated serialised runs: Two runs"; }
            }
        }
        requirement <'AAC-03'> ThreeLayerScoring {
            doc /* A grader agent distinct from the builder SHALL score each run by deterministic checks, must-contain coverage queried through MCP tools, and a rubric judge. Scores SHALL be reported as information only; no automatic threshold, weight or tiebreak SHALL decide the result. */
            @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Three-layer scoring"; }
            @Status { value = "out of scope"; reason = "Acceptance tooling: the grader agent and its scoring; process outside the shipped product."; }
            requirement <'AAC-03.1'> UnresolvedReference {
                doc /* WHEN a run's model has an unresolved reference THEN the report shows the failed check and the run is still presented for human review */
                @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Three-layer scoring: Unresolved reference"; }
            }
        }
        requirement <'AAC-04'> SummaryStatistics {
            doc /* The system SHALL compute per-run summaries and the median, minimum and maximum across runs as a pure function. */
            @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Summary statistics"; }
            @Status { value = "out of scope"; reason = "Acceptance tooling: summary statistics live in test/acceptance, which is test code."; }
            requirement <'AAC-04.1'> ThreeRuns {
                doc /* WHEN three run scores are given THEN the median, minimum and maximum are returned */
                @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Summary statistics: Three runs"; }
            }
        }
        requirement <'AAC-05'> PublicationAndHumanReview {
            doc /* The lead SHALL post a score-table comment, commit artifacts to `acceptance/<issue>-<date>`, and record the extension commit and skill versions. Deficiencies SHALL be filed as bug issues without waiting for a verdict. The maintainer SHALL be asked to review the final run before the deploy branch is merged into `main`, and only the maintainer's verdict SHALL close the acceptance issue. */
            @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Publication and human review"; }
            @Status { value = "out of scope"; reason = "Process requirement: publication and human review of an acceptance run."; }
            requirement <'AAC-05.1'> AwaitingReview {
                doc /* WHEN the comment is posted THEN the issue stays open until the maintainer records a verdict */
                @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Publication and human review: Awaiting review"; }
            }
        }
        requirement <'AAC-06'> RunsRequireVSCode {
            doc /* Acceptance runs SHALL require VS Code with the extension; there is no standalone mode and no automated CI trigger. */
            @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Runs require VS Code"; }
            @Status { value = "out of scope"; reason = "Process requirement: acceptance runs need VS Code; no code implements this."; }
            requirement <'AAC-06.1'> NoEditor {
                doc /* WHEN no VS Code window is available for the workspace THEN the lead stops and tells the user */
                @SpecRef { spec = "openspec/specs/agent-acceptance/spec.md"; title = "Runs require VS Code: No editor"; }
            }
        }
    }
}

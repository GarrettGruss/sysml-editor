---
name: sysml-planning
description: Plan, build, finish and drop a change to requirements kept in SysML: a new, changed or removed requirement with scenarios, a decision record, a schema or mockup. Use to plan, add, change, remove or finish a requirement in a SysML model.
---

# Planning a change in the model

First read the conventions: a README or conventions file beside the model, `docs/adr/`, `CLAUDE.md`, `CONTRIBUTING.md`. They win over this skill.

Git keeps versions, differences and undo: write no earlier text or plan into the model. Status (`StatusInfo`): none is in force; `open` is not true yet (new, or its text is); `done` is built, with evidence; `tbc` is a design that waits for approval.

Header of the examples:
```sysml
package Reqs {
    private import Planning::*;
    private import ModelingMetadata::*;
    private import VerificationCases::*;
    private import Physical::*;
```
`Physical` (for `CodeRef`) exists after `sysml physical init` (`sysml init` runs it when code is found) and `sysml physical extract`. `Planning` is not bundled: add `planning.sysml` once, unless the project has it:
```sysml
package Planning {
    private import ScalarValues::*;
    enum def ArtifactRole { enum contract; enum design; }
    item def Artifact { attribute path : String; attribute role : ArtifactRole; attribute format : String; }
}
```

## 1. Choose
One pull request (usual) or several? Approval before the code? A decision record, when something was rejected? These are not yours to settle: in doubt, ask.

## 2. Read
Read the SysML file of the capability, and `grep -rn "StatusKind::open" --include=*.sysml .` for work in progress. Search the decision records for earlier intent. Ask when an ambiguity changes the scope; never write a second requirement for the same behaviour.

## 3. Write
Edit the SysML at its final place, inside the requirement that groups it if there is one; take the next free number by hand. One behaviour per requirement, SHALL, at most 500 characters. Two scenarios, WHEN/THEN, testable: the normal case, and a failure or a limit. `Rationale` is one sentence, naming the decision. `Issue` names the issue; without a tracker, the pull request or plan file.

New requirement, scenarios inside it, no method yet:
```sysml
    requirement <'R-1'> Speed {
        doc /* The tool SHALL answer within 1 s. */
        @StatusInfo { status = StatusKind::open; }
        @Issue { text = "#12"; }
        @Rationale { text = "Scripts time out after 2 s."; }
        verification <'R-1.1'> Normal {
            doc /* WHEN the model has 100 elements THEN the answer comes within 1 s */
            objective { verify Speed; }
        }
        verification <'R-1.2'> Huge {
            doc /* WHEN the model has 1 million elements THEN the tool reports it is too big */
            objective { verify Speed; }
        }
    }
```
Changed requirement: new text in `doc`, `open`, `@Issue`. If only a scenario changes or is added, put `open` and `@Issue` on that scenario alone.
```sysml
    requirement <'R-3'> Exit {
        doc /* The exit code SHALL be 2 for a wrong option and 3 for a missing file. */
        @StatusInfo { status = StatusKind::open; }
        @Issue { text = "#13"; }
    }
```
Removed requirement: delete the `satisfy` lines that name it (`grep -rn Old .`), run `sysml delete --qualified-name Reqs::Old` (not `--force`: it leaves dangling lines), and keep the number from reuse:
```sysml
    comment retired /* R-2 Old: dropped, #14 */
```
Decision record `docs/adr/<issue>-<name>.md`, `proposed` until confirmed:
```markdown
# Title (#12)
Status: proposed
## Context
Need.
## Decisions
### D1: Choice, reason. *Rejected:* alternative, why.
## Consequences
```
A file that SysML should not hold (JSON Schema, mockup) is an `Artifact` in the SysML file that needs it; the file stands in a folder beside it with the same name, the path starts at that folder. `contract` is exact data; `design` loses against the requirement and is `tbc` until approved.
```sysml
    item answerSchema : Artifact {
        attribute :>> path = "req/answer.schema.json";
        attribute :>> role = ArtifactRole::contract;
        attribute :>> format = "json-schema";
    }
    dependency from Speed to answerSchema;
}
```

## 4. Check and show
Run `sysml fmt`, `sysml check --strict` (0 errors, 0 warnings), then the planning check if the conventions name one. Commit and open a pull request, as a draft when approval comes first; list the open requirements in it. On a conflict in `.sysml/ids.json` keep either side and run `sysml check`. Stop and wait for the approval. Write no code.

## 5. Build
Write code and tests, in this pull request or one per step. If the proposal proves wrong, change the SysML and the record first and ask again; never narrow a requirement in silence.

## 6. Finish
Built in full: `done`, no `@Issue`; a `satisfy` by a part of the project (`sysml query --name Speed` gives the qualified names; `sysml relate satisfy --from Reqs::cli --to Reqs::Speed` writes it into the file of the part); for each scenario a method, and for `test` an existing test:
```sysml
            @VerificationMethod { kind = VerificationMethodKind::test; }
            @CodeRef { path = "tests/speed.rs"; symbol = "answers_in_1s"; 'language' = "rust"; }
```
Other methods (`inspect`, `analyze`, `demo`) need no `CodeRef`. One that lacks only its test stays `open`. Tick the step; close the issue when none of its requirements is open; leftover work is a new issue.

## 7. Drop
Before the merge, close the pull request. After it, `git revert -m 1` the merge, or restore the earlier text from `git log -p`. Mark the record `dropped`, with the reason.

---
name: sysml-planning
description: Plan, build, finish or drop a change to requirements kept in SysML (scenarios, decision records, mockups). Use to propose, add, change, remove or finish a SysML requirement.
---

# Planning a change in the model

First read the project's conventions: README or conventions file beside the model, `docs/adr/`, `CLAUDE.md`, `CONTRIBUTING.md`. They win.

The proposal is the edited SysML in a pull request; without a remote, a branch, with the text of the pull request in your answer. Git keeps versions and undo: never keep an old text or a plan in the model.

Status (`StatusInfo`): none is in force; `open` not true yet; `done` built, with evidence; `tbc` a design that waits for approval.

## 1. Choose
- Approval before the code? Yes, unless the user said no.
- One pull request (usual) or several? With several, the first holds only the proposal, its merge accepts it, and the issue lists the steps, each with its test.
- A decision record? Only for a real choice, with a rejected alternative.

In doubt, ask.

## 2. Read
Read the related requirements in all files, open work (`grep -rn "StatusKind::open" --include=*.sysml .`) and the decision records. Never write a second requirement for the same behaviour. Ask when an ambiguity changes the scope.

## 3. Write
Edit the SysML at its final place. Take the next number that no file uses, not even as retired. One behaviour per requirement, with SHALL, at most 500 characters.

Scenarios: WHEN/THEN, testable, numbered `<requirement>.<n>`. At least one, usually two: the normal case, and a failure or limit. More than four: split the requirement.

`Rationale`: one sentence, naming the decision if any. `Issue`: the issue; without a tracker, the branch.

**New:**
```sysml
package Reqs {
    private import ModelingMetadata::*;
    private import VerificationCases::*;

    requirement <'R-1'> Speed {
        doc /* The tool SHALL answer within 1 s. */
        @StatusInfo { status = StatusKind::open; }
        @Issue { text = "#12"; }
        @Rationale { text = "Scripts time out after 2 s."; }
        verification <'R-1.1'> Normal {
            doc /* WHEN the model has 100 elements THEN the answer comes within 1 s */
            objective {
                verify Speed;
            }
        }
    }
}
```
**Changed:** put the new text in `doc`, add `open` and `@Issue`; name, number, links and valid scenarios stay as they are. If it has no scenarios, add them now. If only a scenario is new or changes, mark that one alone.

**Removed:** delete the lines that name it (`satisfy`), run `sysml delete --qualified-name Reqs::Old` (never `--force`), and retire the number:
```sysml
    comment retired /* R-2 Old: dropped, #14 */
```
**Decision record** `docs/adr/<issue or branch>-<name>.md`, `proposed` until the user confirms it:
```markdown
# Title (#12)
Status: proposed
## Context
## Decisions
### D1: Choice
Reason. *Rejected:* alternative, why.
## Consequences
```
**Artifact:** a file that SysML should not hold, for `reqs.sysml` in the folder `reqs/` beside it. `contract` is exact data, `open` until code follows it; `design` is a mockup, `tbc` until approved; the requirement wins over it.
```sysml
    private import Planning::*;
    item answerSchema : Artifact {
        attribute :>> path = "reqs/answer.schema.json";
        attribute :>> role = ArtifactRole::contract;
        attribute :>> format = "json-schema";
        @StatusInfo { status = StatusKind::open; }
        @Issue { text = "#12"; }
    }
    dependency from Speed to answerSchema;
```
If no file has `package Planning`, create `planning.sysml` beside the requirements:
```sysml
package Planning {
    private import ScalarValues::*;
    enum def ArtifactRole { enum contract; enum design; }
    item def Artifact { attribute path : String; attribute role : ArtifactRole; attribute format : String; }
}
```

## 4. Check and show
1. Run `sysml fmt`, `sysml check --strict` (no warnings) and the project's planning check, if any.
2. Commit, with the generated `.sysml/ids.json` (do not read it). On a conflict in it, keep either side and run `sysml check`.
3. Open a draft pull request: questions for the owner first, then the open requirements. The conventions or the owner say who merges.
4. **Stop. Write no code or tests before the approval** (step 1). Approved: a `design` becomes `done`, the record `accepted <date>`.

## 5. Build
Write code and tests, in the same pull request or by step. If the proposal proves wrong or the work grows, first change SysML and record, and ask again; a new behaviour from an answer is a new requirement. Never narrow a requirement in silence.

## 6. Finish
In the pull request that makes a requirement true:
- Status `done`, `@Issue` removed; also on its scenarios and contracts.
- A part satisfies it (write one if missing): `sysml relate satisfy --from Demo::tool --to Reqs::Speed` (qualified names: `sysml query --name Speed`).
- Each scenario names its method: `test`, or `inspect`, `analyze`, `demo`. A `test` names an existing test:
```sysml
            @VerificationMethod { kind = VerificationMethodKind::test; }
            @CodeRef { path = "tests/speed.rs"; symbol = "answers_in_1s"; 'language' = "rust"; }
```
`CodeRef` needs `private import Physical::*;`. If no file has that package, run `sysml physical init` first (any language) and commit `physical/`.

Partly built or untested: it stays `open`. Close the issue when none of its requirements is open; leftover work is a new issue.

## 7. Drop
Not merged: close the pull request. Merged: `git revert -m 1 <merge>` (after a squash `git revert <commit>`), or restore the earlier text from `git log -p`. Keep the record, `dropped`, with the reason; without one, the commit message says it. Retire new numbers.

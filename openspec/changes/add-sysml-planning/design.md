# Design

## Context

Why and what: see `proposal.md`. Decision numbers continue the shared sequence with D260. Two inputs: the gap analysis of 2026-12-23 (a real change carried through the model), and a trial for this design, below.

### The trial
Scratch copy of `architecture/` with `sysml` 0.14.0 on the command line; VS Code was not used. The 12 requirements of `cli` got one new requirement, one changed requirement (with a scenario changed, one added, one removed), one finished and one dropped.

| Step | Result |
|---|---|
| Take `cli` out of the generator | The file shrinks from 17.7 to 13.3 KB. Checks pass, except two diagrams that drew the generated links from the capability to a subsystem |
| Readable titles in quotes instead of `ExitCodes` | 33 renames in one `sysml apply` were not finished after 3 minutes; renamed as text, 31 IDs were lost. Given up (D272) |
| Write plan, requirement and decision as text | `sysml check --strict` passes in 3 s |
| Look at it | Matrix: `proposedText` is a column by itself; open is not shown. Document: current text only, so it stays true, but a planned requirement looks built. `sysml_get_element`: `"metadata":["StatusInfo","Rationale"]`, no values |
| A decision as `item`, then as `requirement` | As item the document prints only its name. As requirement with `#derivation` it prints text and links on both sides |
| Mistakes | A wrong name in `dependency` or `#derivation` is reported. Not reported: `proposdText`, `StatusKind::opn`, `proposedText` twice or empty, a wrong name in `Rationale.explanation` |
| Planned `action def`, or a task written as `action` | Both fail `sysml physical check` (`physical-unallocated-function`) |
| Finish the changed requirement with `sysml apply` | 7 operations, one transaction, 19 s. The agent has to repeat every new text. The `dependency` of the deleted task stays; `check --strict` names its line |
| Finish the new one: `satisfy`, verification case with `@CodeRef` to the test | Matrix says `test`, `PlanningListTest`, `covered`; the document says "Verified by" |
| Drop one | `sysml delete` refuses while links exist; with `--force`, `check --strict` lists the two links left |
| Two branches | Same requirement: conflict in the text. Two requirements: the text merges, `ids.json` conflicts (#1039) |
| A read-only script of 60 lines over `sysml model documents` | Lists open work with marked words, and compares two states. 6 s on the whole model, 0.6 s on the requirement and planning files |
| Side effect | `sysml check` and `sysml model documents` write `.sysml/ids.json`. On a temporary copy of the `.sysml` files, a full check takes 2.5 s and writes nothing in the repository |

## Goals / Non-Goals

**Goals:** the model answers what is required now, what is planned, why, and what is not built; no second copy of a requirement; a plan can be reviewed before the work and dropped without trace in the texts in force.

**Non-goals of the conventions and of the later crate `sysml-planning`:**
- No assignment, priority, dates, estimates or discussion. They stay in GitHub issues.
- No workflow engine: no steps that must run in order, no templates with states, no lock.
- No git and no network: it does not commit, branch, merge or call GitHub. It reads git revisions only to compare.
- No storage of its own: everything is SysML text in the project. No file beside the model that says what is planned.
- No writing of requirements, reasons or plans. The agent or the person writes them.
- No judgement whether a text, a reason or a test is good.
- No general model diff (#72) and no own user interface beside the editor.
- No import from OpenSpec as a product function.

## Decisions

### D260: `StatusInfo` on the element says how the work stands
The words of the standard `StatusKind` are enough; no own enumeration.

| Word | Requirement | Decision | Task | Function (`action def`) |
|---|---|---|---|---|
| none | in force | not allowed | not allowed | exists; the physical check proves it |
| `open` | not true yet | - | not done | planned, no code yet |
| `tbc` | - | chosen by an agent, not confirmed | - | - |
| `done` | built, evidence named (D261) | holds | done | - |
| `closed` | - (it is deleted) | no longer holds, or the plan was dropped | - (it is deleted) | - |

`tbd` and `tbr` are not used; unknown values stay `(TBD)` and `(TBR)` in the text. An open question is an `@Issue` on the element it concerns and has to be answered before the work on it starts. A scenario has the status of its requirement unless it has its own.

**Default:** the 490 requirements that exist get no status. "No status" means in force, and says nothing about a test. So nothing is claimed that nobody checked, and moving a capability needs no judgement.

**Who sets it:** the planner writes `open` and `tbc`. The pull request with the code sets `done`. The maintainer's approval confirms a decision; the agent then writes `done` in the same pull request.

*Rejected:* own words such as `planned` and `implemented` (the present `@Status`; no other tool knows them, and the standard says the same); `done` on all 490 (claims evidence that is not there); `tbc` on all 490 (true, but 490 marks in every document).

### D261: `done` needs evidence that a check can find
A requirement with the status `done` has a `satisfy` by a part of its own (not one inherited from the capability), and a `verification` that names an existing file and test. The physical check already proves that the part has code; CI runs the tests. Removing the evidence later is an error too. The gap in this rule is a requirement without any status, so the check compares with the base branch: a requirement that is new or whose text changed must be `open` or `done`.

The existing requirements get their test link when their text is next changed, not in one go.

The test is a standard verification case with the `CodeRef` that `sysml-physical` already has, because the matrix then says `covered` without new code (names invented; the file imports `VerificationCases::*` and `Physical::*`):

```sysml
satisfy CliCapability::PlanningList by CliStructure::PlanningCommands;
verification PlanningListTest {
    doc /* A small project with one open and one built requirement. */
    @VerificationMethod { kind = VerificationMethodKind::test; }
    @CodeRef { path = "crates/sysml-cli/tests/planning.rs"; symbol = "planning_list_prints_open_work"; 'language' = "rust"; }
    objective { verify CliCapability::PlanningList; }
}
```
*Limit:* it proves that a test exists and passes, not that it tests the requirement. That stays with the reviewer.
*Rejected:* an own `@Test { path; name }` in the scenario: one line instead of six, but no view knows it.

### D262: A change of a requirement in force is an attribute beside its text
`doc` stays what is true now. `proposedText` holds the text to come (the maintainer's proposal). The attribute alone says that a change is planned; the requirement keeps its status.

| Way | While the work runs | At the end | |
|---|---|---|---|
| **`attribute :>> proposedText = "..."`** | True. The matrix shows the new text today, as a column | Text moves to `doc`; number, ID, links and diagrams stay | **chosen** |
| Named comment, `comment proposedText /* ... */` | True. Reads like `doc`, no escapes. No view shows it, and any name is valid, so no check can find a typing error | same | rejected |
| Second requirement beside it, `open`, with a link | True, but document and matrix show two equal requirements and call the new one "not satisfied"; unchanged scenarios are copied | number, `satisfy`, decisions and diagrams move to the new one | rejected |
| New text in place, status `open` | Not true: everyone who reads the model reads the plan. The old text is only in git | status only | rejected |
| Text only in the plan file, or plan branch open until the end | True, but the requirement does not show that it will change; it is OpenSpec's delta, or work pull requests on a branch that ages | copy (sync) or a late merge | rejected |

Cases:
- **Scenario changed:** the same attribute on the scenario. **Added:** a nested requirement with the status `open`. **Removed:** `attribute :>> proposedRemoval = true;`.
- **Requirement removed:** `proposedRemoval`. **Replaced:** the new ones `open`, the old one `proposedRemoval`; a `dependency` from the old one to the decision says who asked.
- **Who asked for it:** a changed requirement follows from its decision by `#derivation`, and that link stays true afterwards.
- **On a new requirement** a `proposedText` is an error: there is no text to keep, so edit the `doc`.
- **At the end,** in one edit: text to `doc`, attribute gone, status `done`, task deleted. By hand it is a text edit and a check of 3 s; a command is a candidate (D271).
- **Two plans for one requirement:** the second pull request conflicts in the file, with both texts one above the other. Its author writes one text for both, or waits. If a merge keeps both lines, the check reports it; 0.14.0 does not.
- **A small change of the `doc` after the plan is merged** raises no conflict, and the older proposal would undo it later. OpenSpec has the same trap. The check against the base branch finds it.
- **Reading it:** `"` becomes `\"` (99 of the 1,361 texts have one); backticks and `*/` need nothing, but `*/` must be reworded when the text moves to `doc`. Both forms are one long line, and the diff of a plan shows the new text without marking what is new. So the list (D268) marks the words, and it is what the maintainer reads:

```
changes  CLI-01 CLICommands  [WriteListCommand]
         ... `diagrams`, `physical`, **`planning`,** `model`, `server`, ...
planned  CLI-13 PlanningList  [WriteListCommand]
```

*Status `open` on the changed requirement as well* was considered and rejected: the word would mean "not true yet" on one requirement and "true, but changing" on the next, and `done` with its evidence would be lost for the time of the work. `ManagedRequirement` stays general: two optional attributes, no numbers, no words of this project. It combines with other types (`requirement r : MyType, ManagedRequirement` and `requirement def My :> ManagedRequirement` both pass, also with `NasaRequirement`).

### D263: Two ways to work, chosen by size
1. **One pull request:** text, code and test together, status `done`. The branch is the change, and the diff shows old and new text. No proposal, no plan. Of the 33 commits that changed `openspec/specs`, 26 had no change folder (gap analysis), so this is the usual case.
2. **Plan:** for work that needs approval first, or several pull requests.
   - A branch with only the plan: requirements `open` at their final place, proposed texts, decisions, tasks, notes. The maintainer reads the pull request description (the list above), the decisions and the mockups.
   - **Merging the plan is accepting it.** Before, it is a proposal; so the model needs no word for "proposed". An agent merges it only after the maintainer's approval. This is an exception to the rule that agents merge into deploy branches.
   - Each work pull request finishes at least one task, and sets `done` or moves a text as soon as that requirement is true.
   - The one that makes the last requirement true deletes the plan file (D264).
   - **Dropped before the merge:** close the pull request. **Dropped after:** one pull request that only deletes: open requirements, proposed attributes, plan file. No text in force is touched. A decision with the status `closed` says why.

A plan may cross versions: `main` then holds open requirements, marked as such.

*Rejected:* a project of its own for each proposal with a path dependency (tried in the gap analysis: moving it in is by hand, and it is a delta again).

### D264: The unit of a change is a plan file, and it does not stay
`architecture/planning/plans/<name>.sysml`, one package: `doc` with need, issue, what is left out and the notes; the tasks; their links. It has no element type of its own, because the package is the unit and its tasks say what it touches. When the work is done nothing in it is needed: the requirements, reasons, decisions and tests are in the model, the rest is in git and in the issue.

- **Why is this required?** The document: "Derived from: D264 AnswersAreComputed", and the `Rationale` of both once D267 is built.
- **What changed in v0.15.0?** The script compares the model at two tags (tried with two commits, 6 s for each) and names new, changed, built and removed requirements with their decisions. It is complete without anybody keeping it, also for changes that had no plan.

**A leftover task does not keep a plan open.** In OpenSpec finished changes piled up: when v0.13.0 was released, 8 changes were not archived. Four had no open task, only the archiving was never done; two were held by a single task, one by four, and one had 40 boxes that nobody had ticked although most of that work was released in v0.9.0. Twelve were archived in one go on 2026-12-22. So:

1. **Requirements finish one by one.** Each becomes `done` in the pull request that makes it true, whatever the rest of the plan does. There is no sync and no archive.
2. **A finished task is deleted,** not ticked, in the pull request that finishes it. The file holds only what is left.
3. **A plan is over when none of its tasks leads to an open requirement or a proposed change.** The pull request that gets there deletes the file; tasks that are left become issues. If the file stays, the check fails, so it cannot be forgotten.
4. **A requirement that lacks only its test stays `open`,** alone and visible, because `done` needs evidence (D261). It does not hold back the others.
5. **At each release** the deploy pull request lists the plans that are left, with their open requirements. For each one the maintainer decides: go on, or take what is open out of the model into an issue. The release does not wait for it.

*Rejected:* a check that fails when a plan is older than some days (it punishes long work and would be switched off).

*Rejected:* a `Change` element that stays, with a version. It covers only planned work, is wrong after the first forgotten line, and grows: OpenSpec has 31 archived folders with about 590 tasks after six weeks.

### D265: A decision is a requirement of the type `Decision`
```sysml
requirement <'D264'> AnswersAreComputed : Decision {
    doc /* What is planned, and what changed between two versions, is computed from the model. Nobody writes a list. */
    @StatusInfo { status = StatusKind::done; }
    @Rationale { text = "A list by hand is wrong after the first forgotten line. Rejected: a change log in the model."; }
}
#derivation connection {
    end #original ::> AnswersAreComputed;
    end #derive ::> CliCapability::PlanningList;
}
```
All in `architecture/planning/decisions.sysml`, from D260 on; the earlier ones stay in the archive, where about 1,300 lines of code point to them by number. A decision is a rule that requirements follow from, so the standard derivation fits, and document, editor and link check work today. *Rejected:* `item` with a `dependency` (shown nowhere today). *Cost:* the matrix of the package `Decisions` calls them "not satisfied"; nobody needs that matrix.

A reason that concerns one requirement and had no alternative is only a `Rationale` on it, with the issue number. A decision is written when something was rejected.

**Long analysis, mockups and schemas** are files with an element of their own (D273).

### D266: A task is an `item`, linked by a `dependency`
```sysml
package PlanPlanningList {
    private import Planning::*;
    private import ModelingMetadata::*;
    private import ReqCli::*;
    doc /* Need: nobody can ask the tool what is planned and not built (#1042). Not in it: assignment and priority. Analysis: PlanningListNote */
    item WriteListCommand : Task {
        doc /* `sysml planning list` in the crate sysml-planning, with JSON schema and help examples. Verify: cargo test -p sysml-cli planning_list */
        @StatusInfo { status = StatusKind::open; }
    }
    dependency from WriteListCommand to CliCapability::PlanningList, CliCapability::CLICommands;
}
```
One task is one pull request; steps inside it are not modelled. A `dependency` is used because its names are checked; a name in an attribute value is not (compare #160). *Rejected:* `action` (the physical check takes it for a function), `satisfy` by the task (it would count as built).

The requirement that belongs to it, in `logical/requirements/cli.sysml`:
```sysml
requirement <'CLI-13'> PlanningList : ManagedRequirement {
    doc /* `sysml planning list` SHALL print every element whose work is open, with the tasks that deliver it. */
    @StatusInfo { status = StatusKind::open; }
    @Rationale { text = "What is not built yet must be a question to the tool, not to a person (#1042)."; }
    requirement <'CLI-13.1'> OpenRequirement : ManagedRequirement {
        doc /* WHEN a requirement is open and a task links to it THEN the list has the number and name of both */
    }
}
```

### D267: Planned elements are shown and marked, never hidden, never counted
| | Open requirement | Change proposed | Planned function |
|---|---|---|---|
| `sysml check` | as any element | as any element | as any element |
| `sysml physical check` | - | - | no error without code; a warning once it has code |
| Document, export | "open" in the heading, reason below | current text, then the proposed one | - |
| Matrix | status "open", not in the coverage | counted by its current text; column `proposedText` | - |
| Element details for agents | status, reason | both texts | status |
| Generated diagram list | left out until built | drawn as now | left out until built |
| Gallery, web viewer | as document and matrix | as document and matrix | - |

The core only learns to read standard metadata and declared attribute values. The page of the requirements editor knows the name `proposedText` of the library, to put the two texts side by side.

**Until that is built** the pilot lives with this: documents show an open requirement as if it were true, so no gallery entry is made from a model with open requirements; and a planned function is named in the text of its task, not written as `action def`. Diagrams get no mark for open elements in this change.

*Rejected:* hiding open elements by default. Who hides them also hides the plan from the person who has to approve it.

### D268: One script first: `architecture/tools/plan.py`
`list` (open work), `check [--since REF]`, `since REF`; text or Markdown. The rules are in the spec `planning`. It reads names and links from `sysml model documents` and the values from the text, because 0.14.0 does not return them. CI runs `check --since <base>`. It is a script and not a command because the pilot has to show first which rules help.

### D269: Planning runs on a released `sysml`, on a copy
`architecture/planning/SYSML_VERSION` names the release. CI and agents install it with `scripts/install.sh` into a folder of its own; raising it is a pull request. The script copies the `.sysml` files, `sysml.toml` and `sysml.lock` to a temporary folder and works there. So a broken build does not stop planning, and an older `sysml` never rewrites `.sysml/ids.json`, which matters as soon as #1039 changes that file. IDs are given by the `sysml` of the branch in the last step before the commit, as today, because CI checks them with it. If that one fails on a plan which the released one accepts, it is a bug to report, and the plan can be merged.

### D270: One skill
Kept from OpenSpec: planning writes no code; read the requirements that exist before writing a new one; ask when an ambiguity changes the scope; SHALL, and WHEN/THEN scenarios that can be tested; one behaviour for each requirement, at most 500 characters; say what was rejected; each task says how it is verified and brings its own tests; stop and ask when the work grows, never narrow a requirement in silence; `done` only when all of it is built. Dropped: artifact order, templates and instructions from a program, stores, delta, sync, archive, exploring as a mode of its own.

`.claude/skills/sysml-planning/SKILL.md`, at most 900 words (TBR; the six OpenSpec skills have 14,200):
1. **Choose:** one pull request, or a plan (D263)? In doubt, ask.
2. **Read:** the capability file, `plan.py list`, the decisions that its requirements follow from.
3. **Write as text:** one complete example of each: new, changed, removed, decision, task, artifact. Next free number by hand.
4. **Check and show:** `plan.py check --since`, then `plan.py list` as the pull request description. Stop. No code.
5. **Build:** one task for each pull request; what to do when the plan turns out wrong (change the plan first, in its own pull request if a text or decision changes).
6. **Finish:** text, status, `satisfy`, verification case; delete the task. No open requirement left: delete the plan file, leftover tasks become issues.
7. **Drop:** delete, decision `closed`.

### D271: What becomes product, and which commands
Next to `sysml-physical`, a crate `sysml-planning` on `sysml-core`; the CLI and the language server call it, and as for `physical` there are agent tools and a way in from the extension. The core does not depend on it.

| General, belongs in the product | Convention of this repository |
|---|---|
| Library `Planning` with `Artifact`; meaning of the status words; links from task to requirement and from decision to requirement | Folder `planning/plans`; numbers `CLI-13`, `D264` |
| Open work, comparison of two revisions, checks on links, proposals and evidence | SHALL, WHEN/THEN, 500 characters |
| Status, reason, proposed text in the views; planned functions | Plan needs the maintainer's approval; two ways by size; CI step |
| Skill, without the names of this repository | Tests named with `CodeRef`; the check that the file and the test exist |

Expected first commands, from the trial; the pilot decides:
1. `sysml planning list [--since REF]`: used in every review.
2. `sysml planning check [--since REF]`: 0.14.0 passes the five mistakes of the trial table.
3. `sysml planning finish REQUIREMENT`: seven operations with repeated texts.

Not expected: `new` (copying the example is as fast), `drop` (three deletions), `show` (the document does it), numbering (#71). A `[planning]` table in `sysml.toml` comes only if two projects need different rules.

### D272: Moving a capability
The type `ManagedRequirement` is added to requirements and scenarios. `@SpecRef` and `@Status` go; the 16 "out of scope" and the one "implemented with deviation" keep their reason as an `@Issue`. The generated links from a capability to subsystems go, because they make every new requirement look satisfied. Names stay as they are, since renaming costs IDs or hours, and the title is readable in the name. A dropped or removed number is not used again: `comment retired /* CLI-14 PlanningNew: dropped, #1042 */` in the capability. The file `openspec/specs/<capability>/spec.md` is deleted, not turned into a pointer: `openspec validate` rejects a spec without requirements.

### D273: Files that are not SysML are elements of the type `Artifact`
A plan often needs files that SysML should not hold: the JSON Schema of an answer, an HTML mockup of a page, a table of measurements. Each such file has one element that says where it is, what it is for and how it stands; requirements, decisions, tasks and item definitions point to that element.

The file and its element stand as close as possible to the SysML that points to them (maintainer, 2026-12-23): the element in the same SysML file, the file in a folder beside it with the same name.

```text
architecture/logical/requirements/
    cli.sysml                          the requirements and their artifact elements
    cli/planning-list.schema.json      contract
    cli/list-page.html                 design
architecture/planning/plans/
    list-command.sysml                 the plan
    list-command/measurements.csv      note that only the plan needs
```

```sysml
// in architecture/logical/requirements/cli.sysml
item cliListAnswerSchema : Artifact {
    doc /* The answer of `sysml planning list --format json`. */
    attribute :>> path = "cli/planning-list.schema.json";    // from the folder of this SysML file
    attribute :>> role = ArtifactRole::contract;
    attribute :>> format = "json-schema";
}
item cliListPageMockup : Artifact {
    doc /* The list of open work in the editor, on a dark and a light theme. */
    attribute :>> path = "cli/list-page.html";
    attribute :>> role = ArtifactRole::design;
    @StatusInfo { status = StatusKind::tbc; }
}
dependency from CliCapability::PlanningList to cliListAnswerSchema, cliListPageMockup;
```

| Role | Examples | What it counts for |
|---|---|---|
| `contract` | JSON Schema, OpenAPI, protobuf, example messages | It is the exact form of the data. The model says what the data is and who exchanges it, and does not repeat the fields |
| `design` | HTML mockup, screenshot, sketch | It shows what is meant. Where it and a requirement differ, the requirement holds |
| `note` | analysis, comparison, measurements (Markdown, CSV) | Background only |

- **Place:** the same rule for all three roles, planned or in force, so nothing moves when a plan ends. `path` starts at the folder of the SysML file, so both can move together.
- **Several SysML files point to it:** it stands with the requirement that asks for it; without one, with the decision or the item definition. The others link to the element.
- **Code that reads a contract** reads it from there; there is no second copy. The Rust and TypeScript code already reads `schemas/` by a relative path, so this is another path and nothing else.
- **Exception:** a tool or a published address needs the file somewhere else. Then it stays there, `path` points to it, and the `doc` of the element says why.
- **Status** as in D260: `open` = a contract that no code follows yet, `tbc` = a design that waits for approval, `done` = in use or approved, `closed` = replaced, with the name of what replaced it.
- **A contract in force that will change** follows D262: the file stays as it is, and `proposedPath` names the complete new file beside it (`cli/planning-list.proposed.schema.json`). At the end the new file takes its place, in the pull request that changes the code. The diff of the two files is what the maintainer reviews.
- **How long a file stays:** as long as a requirement, a decision or an item definition points to it. A file that only the plan or its tasks point to stands in the folder of the plan, and that folder is deleted with the plan.
- **An approved design that changes** in a pull request goes back to `tbc`. The check against the base branch finds it, so no hash is stored.
- **Form:** text formats that git can compare; an HTML file holds its styles and pictures itself and loads nothing from the network; no real data of persons; at most 500 KB for each file (TBR).
- **The check** reports: a path that does not exist or leaves the repository, two elements for one file, a file under `architecture/` in the folder of a SysML file that no element names, a contract that is not valid JSON or JSON Schema when `format` says so.

Tried with 0.14.0 on the real `architecture/`: with two artifacts in `cli.sysml` and their files in `requirements/cli/`, `check --strict`, `physical check` and `h_verify.py` report nothing; a rename of an artifact follows into the links, and a wrong name in a link is reported. A wrong path is not: that is what the planning check is for. The document does not print the links yet; that comes with D267.

*Rejected:* a metadata annotation with the path on every requirement (the path of one mockup in many places, no status, no link that is checked); the content inside the model with `rep language "json"` (no editor, schema tool or browser can use it, and a program would need it as a file again); a copy of a contract beside the model (two truths); one folder for all artifacts, or one for each role (far from the text that explains them, and a file has to move when its plan ends); generating item definitions from a schema or the reverse (a separate idea, not needed for planning).

**Files that exist:** `cli.schema.json` moves to `architecture/logical/requirements/cli/` when `cli` moves into the model, with the code, tests and texts that name it; the other three in `schemas/` move with their capabilities (OQ7). A mockup in `docs/mockups/` moves when a requirement or decision in the model first points to it.

## Risks / Trade-offs

- **A planned requirement is read as true** until D267 is built. → Few open requirements in the pilot, none in a gallery entry; D267 comes before the other capabilities.
- **`ids.json` conflicts** between branches in one capability, in every plan. → #1039 before the other capabilities; until then `sysml check` repairs the file.
- **More work for a small change:** a corrected sentence asks for a test link. → Wanted, but watched in the pilot (OQ3).
- **The check trusts names.** A wrong part or an unrelated test passes. → Reviewer, as today.
- **Two systems during the pilot.** An OpenSpec change cannot touch `cli`. → `CLAUDE.md` says which capability lives where; the generator prints it.
- **Way back:** until the other capabilities move, `openspec/specs/cli` can be written again from the model by a script. Reasons, decisions and tests would be lost.
- **Not tried:** everything in VS Code, a plan with several people, macOS and Windows.

## Migration Plan

Order in `tasks.md`: conventions, script, `cli` with the skill (groups 1 to 3); pilot (4); views and physical check beside it (5 to 7); result and plan for the commands (8); the other capabilities (9) and the end of OpenSpec (10), planned in the model and no longer in this change. The end of the pilot is a decision of the maintainer: go on, change, or back.

## Open Questions

For the maintainer; the tasks use the default until they decide otherwise.

- **OQ1: May tests be named in the model?** On 2026-12-18 tests were ruled out of it. Without them `done` rests on the reviewer. *Default:* yes, only for requirements that are finished or changed from the pilot on.
- **OQ2: Does a plan need the maintainer's approval, although agents may merge into deploy branches?** *Default:* yes, for plans only.
- **OQ3: Does a pure wording correction need the test link too?** *Default:* yes in the pilot; if it was in the way more than twice, the check gets an exception.
- **OQ4: Should a changed requirement also carry `open`,** as in the first sketch of `proposedText`? *Default:* no (D262).
- **OQ5: When is the pilot over?** *Default:* with the release of the version after it began, and after at least two plans, three small changes and one drop. v0.15.0 has little work on `cli` so far; if the cases do not come, one more small capability joins.
- **OQ6: May an agent write decisions as `tbc` and build on them?** *Default:* yes in a change of one pull request, where they are listed in its description; in a plan the approval confirms them before the work.
- **OQ7: Do the four schemas in `schemas/` move beside the SysML that points to them?** *Default:* yes, each with its capability, `cli.schema.json` first. The build of the program then reads files under `architecture/`. The other way: they stay as named exceptions, and only new schemas follow the rule.

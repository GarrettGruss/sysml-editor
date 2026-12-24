# Planning in the model (#1042)
Status: accepted 2026-12-23

## Context

Until now this project plans its changes with OpenSpec, a tool that keeps requirements and change proposals as Markdown files under `openspec/`. So every requirement exists twice: in `openspec/specs` and, word for word, in the SysML model of `architecture/`. CI compares the two, so each change of a requirement is written in one and generated into the other. On 2026-12-23 the maintainer decided that the model becomes the only place, with an extension of our own (`sysml-planning`); OpenSpec is not changed or forked. The model needs agreed ways to say that a requirement is planned, why it exists and which issue delivers it. The need and the scope are in issue #1042. Decision numbers continue the shared sequence with D260.

Two inputs: the gap analysis of 2026-12-23 (a real change carried through the model), and the trial below.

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
| Changed requirement in place: new text in `doc`, status `open`, one scenario deleted, committed (second trial, on the real model) | `check --strict` passes, the requirement keeps its ID, `git diff --word-diff` marks the new words, `git revert` gives back the exact model |
| All 27 scenarios of `cli` as verification cases inside their requirement (third trial, on the real model) | `check --strict`, `physical check` and `diagrams check` report nothing; a rename of the requirement follows into `verify`. But the document prints only the names of the cases, not WHEN/THEN, and the matrix says "covered" for all 12 requirements although no case names a method or a test |
| Side effect | `sysml check` and `sysml model documents` write `.sysml/ids.json`. On a temporary copy of the `.sysml` files, a full check takes 2.5 s and writes nothing in the repository |

The first trial wrote a changed text into an attribute `proposedText`. The design does not use it (D262); its rows stay as a record.

### Goals and limits
**Goals:** the model answers what is required now, what is planned, why, and what is not built; no second copy of a requirement; a proposal can be reviewed before the work, as a diff, and dropped with git.

**Non-goals of the conventions and of the later crate `sysml-planning`:**
- No assignment, priority, dates, estimates or discussion. They stay in GitHub issues.
- No workflow engine: no steps that must run in order, no templates with states, no lock.
- No git and no network: it does not commit, branch, merge or call GitHub. It reads the base revision only for two checks (D261, D273). Earlier texts, differences and undoing are left to git.
- No storage of its own: what is planned is the `open` elements of the model. Steps are in the issue.
- No writing of requirements, reasons or ADRs. The agent or the person writes them.
- No judgement whether a text, a reason or a test is good.
- No general model diff (#72) and no own user interface beside the editor.
- No import from OpenSpec as a product function.

## Decisions

### D260: `StatusInfo` on the element says how the work stands
The words of the standard `StatusKind` are enough; no own enumeration.

| Word | Requirement | Artifact (D273) | Function (`action def`) |
|---|---|---|---|
| none | in force | in use | exists; the physical check proves it |
| `open` | not true yet: it is new, or its text is | a contract that no code follows yet | planned, no code yet |
| `tbc` | - | a design that waits for approval | - |
| `done` | built, evidence named (D261) | in use, or approved | - |
| `closed` | - (it is deleted) | - (it is deleted) | - |

`tbd` and `tbr` are not used; unknown values stay `(TBD)` and `(TBR)` in the text. An open question is an `@Issue` on the element it concerns and has to be answered before the work on it starts. A scenario has the status of its requirement unless it has its own. A requirement in force whose text changes goes from `done` or no status to `open`; its `satisfy` and test links stay.

**Default:** the 490 requirements that exist get no status. "No status" means in force, and says nothing about a test. So nothing is claimed that nobody checked, and moving a capability needs no judgement.

**Who sets it:** the proposal writes `open` and `tbc`. The pull request with the code sets `done`. When the maintainer has approved a design, the agent writes `done` in the same pull request.

*Rejected:* own words such as `planned` and `implemented` (the present `@Status`; no other tool knows them, and the standard says the same); `done` on all 490 (claims evidence that is not there); `tbc` on all 490 (true, but 490 marks in every document).

### D261: `done` needs evidence that a check can find
A requirement with the status `done` has a `satisfy` by a part of its own (not one inherited from the capability), and at least one scenario; every scenario of it says how it is verified, and one with the method `test` names an existing file and test (D274). The physical check already proves that the part has code; CI runs the tests. Removing the evidence later is an error too. The gap in this rule is a requirement without any status, so the check compares with the base branch: a requirement that is new or whose text changed must be `open` or `done`.

The scenarios that exist get their test when their requirement is next changed, not in one go.

*Limit:* it proves that a test exists and passes, not that it tests the scenario. That stays with the reviewer.

### D262: A proposal edits the SysML itself, and git holds the rest
Decided by the maintainer on 2026-12-23: git is used for versions and differences wherever possible.

| Change | What the proposal does |
|---|---|
| New requirement or scenario | It is written at its final place, status `open` |
| Changed text | `doc` gets the new text, status `open` on the requirement, or only on the scenario that changes |
| Removed | It is deleted, with its links. From then on it is not required; code that has to go is a step in the issue |
| Replaced | The new ones are written, the old one is deleted; the `Rationale` of the new ones names the decision |

Name, number, ID, links and diagrams stay, because the element stays. When the code is there, `open` becomes `done`, and nothing has to be moved.

What git does, so that neither the model nor a tool has to:
- **Old and new text:** the diff of the pull request. Each text is one line, and GitHub and `git diff --word-diff` mark the words.
- **The text before an open change:** the pull request of the proposal, which the issue names, or `git log -p` on the file.
- **What changed in a version:** `git diff --word-diff v0.14.0 v0.15.0 -- architecture/logical/requirements`.
- **Undo:** close the pull request, or `git revert`.
- **Two proposals for one requirement:** a conflict in the file. The second author writes one text for both.

*The price:* with several pull requests, the text that is still true is only in git until the code is there; the mark `open` says so. The archived changes added requirements in 71 spec files and modified some in 6, so this is rare, and with one pull request it does not happen.

*Rejected:*
- **`proposedText` beside `doc`** (the first draft of this decision). It is always true and shows both texts in one place. But it is a second store of versions: a type for every requirement, an attribute for the text, one for removal and one for files, four checks, a view of its own, and a text that has to be moved at the end, which is a sync.
- A second requirement beside the old one: two equal requirements in document and matrix, and all links move at the end.
- The text only in a plan document: OpenSpec's delta.

### D263: The proposal is the pull request
It holds the changed SysML, its artifacts, and an ADR if something had to be decided (D265). The maintainer reads all of it line by line in one diff.

1. **One pull request**, the usual case (of the 33 commits that changed `openspec/specs`, 26 had no change folder).
   - Nothing to approve first: text, code and test together, status `done`.
   - Approval first: the pull request starts as a draft with only the proposal. After the approval the code follows in the same pull request, and `open` becomes `done`. Everything is true when it is merged.
   - Dropped: close it.
2. **Several pull requests.**
   - The first one holds only the proposal, with every requirement `open` and the steps in the issue (D266).
   - **Merging it is accepting it.** An agent merges it only after the maintainer's approval. This is an exception to the rule that agents merge into deploy branches.
   - Each work pull request does one step, and sets `done` as soon as a requirement is true.
   - Dropped after the merge: `git revert` of the proposal. If part of it is built, or the revert conflicts, the open requirements get their earlier text back from git by hand. The ADR stays, with the status `dropped` and the reason.

Work may cross versions: `main` then holds open requirements, marked as such.

*Rejected:* a project of its own for each proposal with a path dependency (tried in the gap analysis: moving it in is by hand, and it is a delta again); one long branch for several pull requests (it ages, and nobody else sees the proposal).

### D264: Nothing has to be closed, moved or archived
In OpenSpec finished changes piled up. When v0.13.0 was released, 8 changes were not archived: four had no open task, only the archiving was never done; two were held by a single task, one by four, and one had 40 boxes that nobody had ticked although most of that work was released in v0.9.0. Twelve were archived in one go on 2026-12-22. So no document has a state that work must bring to an end:

1. **Requirements finish one by one.** Each becomes `done` in the pull request that makes it true, whatever the rest of the change does.
2. **The issue closes with its last open requirement.** Steps that are left, such as cleaning up, become a new issue. One box without a tick holds nothing up.
3. **An ADR has no steps and no boxes.** It is final when it is merged.
4. **A requirement that lacks only its test stays `open`,** alone and visible, because `done` needs evidence (D261).
5. **At each release** the deploy pull request lists the open requirements by issue. For each issue the maintainer decides: go on, or take what is open out of the model (a changed text goes back to the earlier one). The release does not wait for it.

What is planned: the `open` elements, computed from the model. What changed in a version: `git diff` between the tags. Both are complete without anybody keeping a list.

*Rejected:* a plan file in SysML with tasks, deleted at the end (it repeats the issue); a `Change` element that stays, with a version (wrong after the first forgotten line, and it grows).

### D265: One ADR for each change that decided something
`docs/adr/<issue>-<name>.md`, for example `docs/adr/1042-sysml-planning.md` (maintainer, 2026-12-23: the design of a change is an architecture decision record, in a folder of its own). It takes the place of `design.md`. The plan, which is the need, the scope and the steps, is the issue (D266).

```markdown
# Planning in the model (#1042)
Status: accepted 2026-12-23

## Context
The need in two or three sentences, so that a search finds it; the facts and limits behind the decisions. The rest is in the issue.

## Decisions
### D262: A proposal edits the SysML itself, and git holds the rest
The choice, the reason. *Rejected:* each alternative with its reason.

## Consequences
What gets harder, risks, what follows later.
```

- **When:** there was a real choice and an alternative was rejected. An approval alone needs none: the pull request is what is approved. A small change has none; its reason is the `Rationale` on the requirement and the issue.
- **Status:** `proposed` while the maintainer has not confirmed it, `accepted <date>`, `dropped`, or `replaced by <file or number>`. An agent may merge a `proposed` one only with a change of one pull request; the deploy pull request lists those that are still `proposed`.
- **A record, not a manual:** after the merge only the status line changes, and errors are corrected while the work of the same issue runs. A later change writes its own ADR and names the decision that it replaces. What is required now is in the model.
- **Numbers:** decisions keep the shared sequence `D<n>`, because about 1,300 places in the code cite it. The file takes the number of the issue, so two branches cannot choose the same name. The check finds a `D` number used twice.
- **From requirement to reason:** the `Rationale` of a requirement says why in one sentence and names the decision: `@Rationale { text = "Answers are computed, nobody keeps a list (D264)."; }`. The check reports a number that no ADR and no archived design has. The other way is `grep D264`.
- **Notes** such as measurements stand beside the ADR in a folder with the same name.
- **The 32 archived designs** stay in `openspec/changes/archive`. An agent that looks for the intent of a change searches both folders.

*Rejected:* ADRs in GitHub issues (comments only on the whole text, later edits not in git, no search without a copy); a decision as a SysML requirement with `#derivation` (the same sentence in two places, and the matrix calls decisions "not satisfied"); one file for each decision (a change has up to 15 that only make sense together); beside the SysML as in D273 (an ADR often concerns several capabilities, and is read as a series).

### D266: The plan is the issue, and an open requirement names it
The issue takes the place of `proposal.md` and `tasks.md`: why, what changes for the user, what is not part of it, the discussion, the link to the pull request of the proposal, and for work in several pull requests the steps:

```markdown
- [x] 1. `planning list` command. Verify: cargo test planning_list. Delivers CLI-13 (#1050)
- [ ] 2. "open" in the matrix. Verify: view test. Delivers REQ-07
- [ ] 3. Remove the old script
```
```sysml
requirement <'CLI-13'> PlanningList {
    doc /* `sysml planning list` SHALL print every open requirement with its issue. */
    @StatusInfo { status = StatusKind::open; }
    @Issue { text = "#1042"; }
    @Rationale { text = "What is not built yet must be a question to the tool, not to a person (D264)."; }
}
```
One step is one pull request and says how it is verified. Work in one pull request has no checklist: its open requirements are the list. `Issue` is the standard annotation; the pull request that sets `done` removes it. Tried with 0.14.0: `check --strict` passes.

The issue is not in git, and its text can only be commented as a whole. That is enough for need and steps, which matter while the work runs; what has to last is the requirement, the ADR and the code. *Rejected:* tasks as SysML items with `dependency` (a type, three checks and a file to delete, for something that nobody reads later); `tasks.md` in the repository (it is what piled up).

### D267: Planned elements are shown and marked, never hidden, never counted
| | Open requirement (new, or with a new text) | Planned function |
|---|---|---|
| `sysml check` | as any element | as any element |
| `sysml physical check` | - | no error without code; a warning once it has code |
| Document, export | "open" in the heading, reason below | - |
| Matrix | status "open", not in the coverage; a scenario without a method does not cover (D274) | - |
| Element details for agents | status, reason | status |
| Generated diagram list | left out until built | left out until built |
| Gallery, web viewer | as document and matrix | - |

The core only learns to read standard metadata and declared attribute values. It does not know the planning library, and it does not read git: the earlier text of an open requirement is not shown in the editor.

**Until that is built** the pilot lives with this: documents show an open requirement as if it were true, so no gallery entry is made from a model with open requirements; and a planned function is named in the step of the issue, not written as `action def`. Diagrams get no mark for open elements in this change.

*Rejected:* hiding open elements by default. Who hides them also hides the proposal from the person who has to approve it.

### D268: One script first: `architecture/tools/plan.py`
`list` (what is open, by issue, and the ADRs that are not confirmed) and `check [--since REF]`; text or Markdown. The rules are in the spec `planning`. It reads names and links from `sysml model documents` and the values from the text, because 0.14.0 does not return them. It compares no versions; that is git. It does not call GitHub: that an issue is closed while a requirement is open is seen in the list at the release. CI runs `check --since <base>`. It is a script and not a command because the pilot has to show first which rules help.

### D269: Planning runs on a released `sysml`, on a copy
`architecture/planning/SYSML_VERSION` names the release. CI and agents install it with `scripts/install.sh` into a folder of its own; raising it is a pull request. The script copies the `.sysml` files, `sysml.toml` and `sysml.lock` to a temporary folder and works there. So a broken build does not stop planning, and an older `sysml` never rewrites `.sysml/ids.json`, which matters as soon as #1039 changes that file. IDs are given by the `sysml` of the branch in the last step before the commit, as today, because CI checks them with it. If that one fails on a proposal which the released one accepts, it is a bug to report, and the proposal can be merged.

### D270: One skill
Kept from OpenSpec: planning writes no code; read the requirements that exist before writing a new one; ask when an ambiguity changes the scope; SHALL, and WHEN/THEN scenarios that can be tested, usually one for the normal case and one for a failure or a limit; one behaviour for each requirement, at most 500 characters; say what was rejected; each task says how it is verified and brings its own tests; stop and ask when the work grows, never narrow a requirement in silence; `done` only when all of it is built. Dropped: artifact order, templates and instructions from a program, stores, delta, sync, archive, exploring as a mode of its own.

`src/skills/sysml-planning/SKILL.md`, beside the other skills of the product and built into `sysml`; this repository uses the copy in `.claude/skills/` that `sysml planning init` writes (D275). The text is general from the start: what only this repository does, such as `docs/adr`, the `D` numbers, `plan.py` and who approves, is in `architecture/logical/CONVENTIONS.md` and `docs/adr/README.md`, and the skill tells the agent to read the conventions of the project first. At most 900 words (TBR; the six OpenSpec skills have 14,200). The steps, here with the names of this repository:
1. **Choose:** approval first? one pull request or several (D263)? an ADR (D265)? In doubt, ask.
2. **Read:** the capability file, `plan.py list`, the decisions that its requirements name; `grep` in `docs/adr` and the archive for the intent of earlier changes.
3. **Write:** edit the SysML, one complete example of each: new, changed, removed, artifact; the ADR from the example of D265. Next free number by hand. No earlier text in the model.
4. **Check and show:** `plan.py check --since`, then the pull request, with the open requirements in its description; the diff shows the texts and the ADR. For several pull requests, the checklist in the issue. Stop. No code.
5. **Build:** in the same pull request, or one step for each; what to do when the proposal turns out wrong (change SysML and ADR first, and ask again if a text or decision changes).
6. **Finish:** status, `satisfy`, method and test of each scenario; remove the `@Issue`, tick the step. No open requirement left: close the issue, leftover steps become a new one.
7. **Drop:** close the pull request, or revert; an ADR that was merged gets the status `dropped`.

### D271: What becomes product, and which commands
Next to `sysml-physical`, a crate `sysml-planning` on `sysml-core`; the CLI and the language server call it, and as for `physical` there are agent tools and a way in from the extension. The core does not depend on it.

| General, belongs in the product | Convention of this repository |
|---|---|
| Library `Planning` with `Artifact`; meaning of the status words; an open element names its issue | ADRs in `docs/adr`, their form and numbers; numbers `CLI-13`, `D264` |
| Open work, checks on links and evidence | SHALL, WHEN/THEN, 500 characters |
| Status and reason in the views; planned functions | Work in several pull requests needs the maintainer's approval; the two ways; CI step |
| Skill, without the names of this repository | Tests named with `CodeRef`; the check that the file and the test exist |

`sysml planning init` comes first (D275). Expected after it, from the trial; the pilot decides:
1. `sysml planning list`: used in every review.
2. `sysml planning check [--since REF]`: 0.14.0 passes several mistakes of the trial table, such as an unknown status word.

Not expected: `finish` (no text has to be moved any more), a comparison of versions (git), `new` (copying the example is as fast), `drop` (git), `show` (the document does it), numbering (#71). A `[planning]` table in `sysml.toml` comes only if two projects need different rules. How a project gets the skill is decided in D275.

### D272: Moving a capability
Requirements need no type. Scenarios become verification cases (D274), by a script: name, number and text stay, their IDs do not; no `satisfy` points to a scenario. `@SpecRef` and `@Status` go; the 16 "out of scope" and the one "implemented with deviation" keep their reason as an `@Issue`. The generated links from a capability to subsystems go, because they make every new requirement look satisfied. The evidence of each link (file, symbol, note), which stood in the map file, stays as a comment above its `satisfy`. Names stay as they are, since renaming costs IDs or hours, and the title is readable in the name. A dropped or removed number is not used again: `comment retired /* CLI-14 PlanningNew: dropped, #1042 */` in the capability. The file `openspec/specs/<capability>/spec.md` is deleted, not turned into a pointer: `openspec validate` rejects a spec without requirements.

### D273: Files that are not SysML are elements of the type `Artifact`
A change often needs files that SysML should not hold: the JSON Schema of an answer, an HTML mockup of a page. Each such file has one element that says where it is, what it is for and how it stands; requirements and item definitions point to that element.

The file and its element stand as close as possible to the SysML that points to them (maintainer, 2026-12-23): the element in the same SysML file, the file in a folder beside it with the same name.

```text
architecture/logical/requirements/
    cli.sysml                          the requirements and their artifact elements
    cli/planning-list.schema.json      contract
    cli/list-page.html                 design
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

- **Place:** the same rule for both roles, planned or in force, so nothing moves when the work ends. `path` starts at the folder of the SysML file, so both can move together.
- **Several SysML files point to it:** it stands with the requirement that asks for it; without one, with the item definition. The others link to the element.
- **Code that reads a contract** reads it from there; there is no second copy. The Rust and TypeScript code already reads `schemas/` by a relative path, so this is another path and nothing else.
- **Exception:** a tool or a published address needs the file somewhere else. Then it stays there, `path` points to it, and the `doc` of the element says why.
- **Status** as in D260. An artifact that is replaced is deleted; git has it.
- **A contract that code already reads** changes in the pull request that changes the code, because a build in between would fail. Its diff shows the change. To have it approved first, that pull request starts as a draft with the SysML and the new contract (D263).
- **How long a file stays:** as long as a requirement or an item definition points to it. Notes and measurements are no artifacts; they stand beside the ADR (D265).
- **An approved design that changes** in a pull request goes back to `tbc`. The check against the base branch finds it, so no hash is stored. The check passes when some commit between the merge base and HEAD has the `Artifact` as `tbc` with the file as it is now (so the approval is written in the same pull request, and CI fetches its commits); otherwise it reports the design and says what to do.
- **Form:** text formats that git can compare; an HTML file holds its styles and pictures itself and loads nothing from the network; no real data of persons; at most 500 KB for each file (TBR).
- **The check** reports: a path that does not exist or leaves the repository, two elements for one file, a file under `architecture/` in the folder of a SysML file that no element names, a contract that is not valid JSON or JSON Schema when `format` says so.

Tried with 0.14.0 on the real `architecture/`: with two artifacts in `cli.sysml` and their files in `requirements/cli/`, `check --strict`, `physical check` and `h_verify.py` report nothing; a rename of an artifact follows into the links, and a wrong name in a link is reported. A wrong path is not: that is what the planning check is for. The document does not print the links yet; that comes with D267.

*Rejected:* a metadata annotation with the path on every requirement (the path of one mockup in many places, no status, no link that is checked); the content inside the model with `rep language "json"` (no editor, schema tool or browser can use it, and a program would need it as a file again); a copy of a contract beside the model (two truths); one folder for all artifacts, or one for each role (far from the text that explains them, and a file has to move when the work ends); generating item definitions from a schema or the reverse (a separate idea, not needed for planning).

**Files that exist:** `cli.schema.json` moves to `architecture/logical/requirements/cli/` when `cli` moves into the model, with the code, tests and texts that name it; the other three in `schemas/` move with their capabilities (OQ7). A mockup in `docs/mockups/` moves when a requirement in the model first points to it.

### D274: A scenario is a verification case inside its requirement
Today the 845 scenarios are nested requirements, so an example of how to check a rule counts as another rule. SysML has an element for it, the verification case: its objective names the requirement that it verifies (maintainer, 2026-12-23).

```sysml
requirement <'CLI-04'> ExitCodes {
    doc /* The exit code SHALL tell a script what went wrong. */
    verification <'CLI-04.1'> UnknownOption {
        doc /* WHEN an unknown option is given THEN the exit code is 2 */
        @VerificationMethod { kind = VerificationMethodKind::test; }
        @CodeRef { path = "crates/sysml-cli/tests/exit.rs"; symbol = "unknown_option_exits_2"; 'language' = "rust"; }
        objective { verify ExitCodes; }
    }
}
```
The file imports `VerificationCases::*` and `Physical::*`; the names of the test are invented.

- **One element, two uses:** the scenario says what is expected, and its method and test are the evidence of D261. A planned scenario has no method yet.
- **Other methods** of the standard are `inspect`, `analyze` and `demo`. They need no `CodeRef`; the text says what is looked at, as for the test with a screen reader.
- **How many:** at least one. Usually two, the normal case and a failure or a limit. More than four is a sign that the requirement should be split. The number is advice in the skill and no check: 279 of the 495 requirements with scenarios have one, and a rule would bring filler.
- **WHEN/THEN stays text.** Steps as SysML actions are much work and give nothing that a test does not.

**Two changes in the product come first,** because 0.14.0 would hide the scenarios and praise them:
1. The document and its export print the text of a verification case that stands inside its requirement, below the requirement, with method and test. The editor can change it there.
2. The matrix has a status "no method" for a requirement whose verification cases do not say how they verify, on themselves or on their definition. It counts as a gap. One case inside the requirement without a method is enough for it, because each scenario has to hold; of the cases that stand elsewhere one with a method is enough for "covered". It is not "no verification", because a model of somebody else may have a real case without the annotation.

*Rejected:* nested requirements as today (no evidence, and a second element for the test beside each); a verification case beside the requirement or in a package of its own, as in the examples of the standard (far from the rule it explains; still allowed for a case that verifies several requirements); an own `@Test { path; name }` in the scenario (no view knows it).

### D275: Extensions register an `init` with the core, and `sysml init` runs them
Decided by the maintainer on 2026-12-24: each extension has an init command of its own and registers it with the core, so that `sysml init` sets up everything a project needs. An extension is a crate beside the core that is built into `sysml`, today `sysml-physical` and `sysml-planning`.

| Command | What it does |
|---|---|
| `sysml init` | `sysml.toml` and the starter model as today, then the init of every registered extension that fits the project |
| `sysml init --without NAME`, `--with NAME` | Leaves one out, or takes one that does not fit by itself; both can be repeated |
| `sysml planning init`, `sysml physical init` | The same init alone, for a project that exists. It can be run again at any time |

**The interface is in the core, the knowledge in the extension.** The core defines what an init is and knows no extension:

```rust
pub trait ProjectInit {
    fn name(&self) -> &'static str;                      // "planning"; also the name of the command
    fn summary(&self) -> &'static str;                   // one line for help and answer
    fn fits(&self, project: &ProjectContext) -> bool;    // run by `sysml init` without being asked?
    fn plan(&self, project: &ProjectContext) -> Result<Vec<InitStep>, InitError>;
}
pub enum InitStep { WriteFile { path, text }, AddTable { name, text }, AddDependency { name, range }, Note(text) }
```

- **An extension plans, the core writes.** `plan` returns the steps and writes nothing. So the rules are the same for all: nothing is overwritten, a step that is already done is skipped, `--dry-run` works, the answer lists every file, and with an error in one plan nothing is written at all.
- **Registration is one line for each extension** in the program that is built (`sysml-cli`), in a fixed order. The commands `sysml <name> init` and the help come from the same list; `sysml-cli` adds them to the command line before it is parsed, so a new extension needs no command of its own.
- **The first two:**
  - `planning` fits every project. It writes the skill `sysml-planning` to `.claude/skills/` at the root of the git repository that holds the project, or in the project folder when there is none. The skill is committed, so that everybody who works on the project, and every agent, follows the same rules.
  - `physical` fits a project whose repository has source code in a language that it can read. It writes the table `[physical]` with the languages and source folders that it found. Asked for without source code (`--with physical`, `sysml physical init`), it writes the table with `languages = []` and comments that say how to complete it. In both cases it writes the library `physical/Physical.sysml` too, because `CodeRef` (D274) is needed before the first `extract` and for tests in other languages.
- **A file that differs** from what the init would write stays as it is, and the answer says so. `--force` on the command of the extension replaces it. A table of `sysml.toml` is replaced only when an init wrote it and nobody edited it since: its first line holds a fingerprint of its text. A table that a person wrote or edited stays, also with `--force`; to have it written again, remove it.
- **A project that exists:** `sysml init` still refuses to run where a `sysml.toml` is. Its message names the init commands of the extensions.
- **The editor:** "SysML: Initialise Project" runs `sysml init` and therefore does the same.

*When:* the interface and `sysml physical init` come first, because an interface with one user is not proven. `sysml planning init` follows with the skill, in the same version. So the crate `sysml-planning` starts with `init` alone; the pilot decides about its other commands (D271).

*Rejected:* `sysml init` that knows the planning skill itself (every new extension would change the core); only on request, with a flag for each extension (who does not know the flag does not get it); an init that writes its files itself (each would need its own rules for overwriting, dry run and errors); programs of others that `sysml` finds and calls (nobody needs it yet, and a project folder must not decide what is executed).

## Consequences

- **A planned requirement is read as true** until D267 is built. → Few open requirements in the pilot, none in a gallery entry; D267 comes before the other capabilities.
- **While work in several pull requests runs, the text that is still true is only in git,** and who does not notice `open` takes the proposal for the present. → One pull request wherever it fits; D267; each release lists what is open (D264).
- **`ids.json` conflicts** between branches in one capability, in every proposal. → #1039 before the other capabilities; until then `sysml check` repairs the file.
- **More work for a small change:** a corrected sentence asks for a test link. → Wanted, but watched in the pilot (OQ3).
- **The check trusts names.** A wrong part or an unrelated test passes. → Reviewer, as today.
- **Two systems during the pilot.** An OpenSpec change cannot touch `cli`. → `CLAUDE.md` says which capability lives where; the generator prints it.
- **Way back:** until the other capabilities move, `openspec/specs/cli` can be written again from the model by a script. Reasons, decisions and tests would be lost.
- **Not tried:** everything in VS Code, work by several people, macOS and Windows.

### Questions that were open, and the answers
All were answered by the maintainer on 2026-12-23.

- **OQ1: May tests be named in the model?** On 2026-12-18 tests were ruled out of it. Without them `done` rests on the reviewer. *Decided:* yes, only for requirements that are finished or changed from the pilot on.
- **OQ2: Does work in several pull requests need the maintainer's approval, although agents may merge into deploy branches?** *Decided:* yes. For one pull request only when the maintainer or the agent asks for it.
- **OQ3: Does a pure wording correction need the test link too?** *Decided:* yes in the pilot; if it was in the way more than twice, the check gets an exception.
- **OQ4** is decided: a changed requirement has the status `open`, and its earlier text is in git (D262, maintainer, 2026-12-23).
- **OQ5: When is the pilot over?** *Decided:* with the release of the version after it began, and after at least two changes with an ADR in several pull requests, three small changes and one drop. v0.15.0 has little work on `cli` so far; if the cases do not come, one more small capability joins.
- **OQ6: May an agent decide and build on it before the maintainer confirms?** *Decided:* yes in a change of one pull request, where the ADR says `proposed` and the deploy pull request lists it; with several, the approval comes first.
- **OQ7: Do the four schemas in `schemas/` move beside the SysML that points to them?** *Decided:* yes, each with its capability, `cli.schema.json` first. The build of the program then reads files under `architecture/`. The other way: they stay as named exceptions, and only new schemas follow the rule.

### Order of the work
Conventions and script first; scenarios in document and matrix; `cli` with the skill; the pilot; the other views and the physical check; the result of the pilot and a proposal for the commands; then the other capabilities and the end of OpenSpec, planned in the model. The end of the pilot is a decision of the maintainer: go on, change, or back.

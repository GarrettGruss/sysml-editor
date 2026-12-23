# Spec Delta

## Purpose

How a project plans and records changes of its requirements in its SysML model: what is planned, what is built, why, and which work delivers it.

## ADDED Requirements

### Requirement: Planning library
The words for planned work SHALL be defined in a library package `Planning`: the requirement type `ManagedRequirement` with the optional attributes `proposedText` and `proposedRemoval`, the requirement type `Decision`, and the item types `Task` and `Artifact`. Status, reason and open point SHALL be the standard `StatusInfo`, `Rationale` and `Issue`.

#### Scenario: Own requirement type
- **WHEN** a requirement is typed by a type of the project and by `ManagedRequirement`
- **THEN** `sysml check --strict` reports nothing and the requirement can have a `proposedText`

### Requirement: Status of the work on an element
The status `open` SHALL say that the text of a requirement is not true yet, or that a task is not done. The status `done` on a requirement SHALL say that it is built and that its evidence is named. A requirement without a status SHALL be in force. A nested requirement without its own status SHALL have that of its owner.

#### Scenario: Planned requirement
- **WHEN** a new requirement is planned
- **THEN** it stands at its final place in the model with the status `open`, and its scenarios need no status

#### Scenario: New scenario of a requirement in force
- **WHEN** a scenario is planned for a requirement in force
- **THEN** only the scenario has the status `open`

#### Scenario: Requirement from before
- **WHEN** a requirement was in force before this change
- **THEN** it needs no status

### Requirement: Planned change of a requirement in force
A planned change SHALL leave the `doc` of a requirement in force as it is and SHALL give the text to come in `proposedText`, or `proposedRemoval = true` when the requirement goes. The pull request that makes the change true SHALL move the text to `doc`, remove the attribute and set the status `done`, or delete the requirement.

#### Scenario: While the work runs
- **WHEN** a plan changes a requirement and the first of two tasks is finished
- **THEN** `doc` still holds the text that is true, and the requirement keeps its number, its links and its status

#### Scenario: End of the work
- **WHEN** the pull request that makes the changed text true is merged
- **THEN** `doc` holds the new text, no `proposedText` is left and the status is `done`

#### Scenario: Replaced by another requirement
- **WHEN** a requirement in force is to be replaced by two new ones
- **THEN** the new ones have the status `open` and follow from a decision, and the old one has `proposedRemoval = true` and a `dependency` to the same decision

### Requirement: Change in one pull request
A change that fits one pull request and needs no approval before the work SHALL be made in place: text, code and test in the same pull request, with the status `done`, without `proposedText` and without a plan.

#### Scenario: Small change
- **WHEN** a pull request changes the behaviour behind one requirement
- **THEN** its diff holds the old and the new text of the requirement, the code and the test

### Requirement: Plan
Work that needs approval first or more than one pull request SHALL have a plan: one file with one package that holds the need, the issue, what is left out and the tasks. A pull request that contains only the plan SHALL be approved by the maintainer; its merge accepts the plan.

#### Scenario: Accepted plan
- **WHEN** the maintainer has approved the pull request of a plan and it is merged
- **THEN** the planned requirements, proposed texts, decisions and tasks are in the deploy branch, and every text in force is unchanged

#### Scenario: Plan not wanted
- **WHEN** the maintainer declines a plan
- **THEN** its pull request is closed and the model never had it

#### Scenario: Plan dropped after acceptance
- **WHEN** an accepted plan is dropped
- **THEN** one pull request deletes its open requirements, its proposed texts and its file, no text in force changes, and the reason stands in a decision with the status `closed`

### Requirement: End of a plan
A pull request that finishes a task SHALL delete the task from the plan. A plan SHALL end when none of its tasks is linked to an open requirement or a proposed change: that pull request SHALL delete the file, and tasks that are left SHALL become issues. The planning check SHALL report a plan that has ended and still has a file. The deploy pull request of a version SHALL list the plans that are left with their open requirements.

#### Scenario: One task is left
- **WHEN** every requirement of a plan is `done` and a task to clean up code is left
- **THEN** the plan file is deleted and the task becomes an issue

#### Scenario: One requirement lacks its test
- **WHEN** four of five requirements of a plan are built and tested and the fifth is built without its test
- **THEN** the four have the status `done`, and only the fifth is `open`

#### Scenario: Forgotten plan file
- **WHEN** a pull request makes the last requirement of a plan true and leaves the file
- **THEN** the planning check fails

#### Scenario: Release with a plan that is not finished
- **WHEN** a version is released while a plan has open requirements
- **THEN** the deploy pull request names them, and the maintainer decides whether the plan goes on or its open requirements leave the model for an issue

### Requirement: Tasks deliver requirements
Each task SHALL fit one pull request, say how it is verified, and be linked by a `dependency` to each requirement that it delivers. Every open requirement and every proposed change SHALL be linked from at least one task, directly or through its owner.

#### Scenario: What is not built yet
- **WHEN** someone asks for the open work
- **THEN** each open requirement and each proposed change is listed with its tasks

#### Scenario: Nobody delivers it
- **WHEN** an open requirement has no task
- **THEN** the planning check reports an error that names it

#### Scenario: Incomplete task
- **WHEN** a task has no status or links to no requirement
- **THEN** the planning check reports an error that names it

### Requirement: Decision records
A decision SHALL be a requirement of the type `Decision` with a number that is never used again, the choice in `doc`, the reason and what was rejected in `Rationale`, and a `#derivation` to each requirement that follows from it. Its status SHALL be `tbc` while the maintainer has not confirmed it, `done` when it holds and `closed` when it no longer holds.

#### Scenario: Why is this required
- **WHEN** a requirement follows from a decision
- **THEN** the document of the requirement names the decision, and the document of the decisions names the requirement

#### Scenario: Decision replaced
- **WHEN** a later decision replaces an earlier one
- **THEN** the earlier one stays with the status `closed` and the later one names it

#### Scenario: Incomplete decision
- **WHEN** a decision has no status or no `Rationale`
- **THEN** the planning check reports an error that names it

### Requirement: Evidence for done
The planning check SHALL report an error for a requirement with the status `done` that no element satisfies, or that no verification case verifies, or whose verification case names a file or a test that does not exist. With a base revision it SHALL also report a requirement that is new or whose `doc` changed since then and whose status is neither `open` nor `done`.

#### Scenario: Done without a test
- **WHEN** a requirement has the status `done`, a satisfying part and no verification case
- **THEN** the check reports an error that names the requirement and what is missing

#### Scenario: Test does not exist
- **WHEN** the verification case names a test that is not in the named file
- **THEN** the check reports an error that names the file and the test

#### Scenario: Status left out
- **WHEN** a pull request adds a requirement without a status
- **THEN** the check against the base branch reports an error

### Requirement: Errors in proposed changes
The planning check SHALL report as errors: a `proposedText` that is empty, equal to the current text, given twice, or on an open requirement; a proposal that no task delivers any more; an attribute or status word that the libraries do not define; and, with a base revision, a requirement whose `doc` changed while its older `proposedText` stayed the same.

#### Scenario: Forgotten proposal
- **WHEN** the last task that delivers a change is deleted and the `proposedText` is still there
- **THEN** the check reports that the text has to move to `doc`

#### Scenario: Proposal out of date
- **WHEN** a small change edits the `doc` of a requirement that also has a proposed text, and leaves the proposed text alone
- **THEN** the check reports that the proposal would undo the edit

#### Scenario: Misspelled attribute
- **WHEN** a requirement has `attribute :>> proposdText = "..."`
- **THEN** the check reports an error at that line

### Requirement: Open work and changes since a version
The planning script SHALL list the open work with its tasks, and SHALL list what changed between a git revision and the present model: requirements that are new, changed, built or removed, with the words that changed and the decisions they follow from. Both SHALL be computed from the model and be available as Markdown.

#### Scenario: What changed in a version
- **WHEN** the script compares the model with the tag of the previous version
- **THEN** each requirement whose text or status differs is listed once, and nobody had to write a change log

#### Scenario: Review of a plan
- **WHEN** the pull request of a plan is opened
- **THEN** its description holds the list of its open work, with the changed words of each proposed text marked

### Requirement: Released tool for planning
Planning SHALL run on a released version of `sysml` that is named in the repository, not on the one being built. The planning script SHALL work on a temporary copy of the model and SHALL NOT write to `architecture/`.

#### Scenario: Bug in the version being built
- **WHEN** the `sysml` built from the branch cannot read the model
- **THEN** the open work can still be listed and checked

#### Scenario: Nothing written
- **WHEN** the planning script has run
- **THEN** `git status` shows no change

### Requirement: One skill for changes in the model
The repository SHALL have one skill that tells an agent how to change a requirement in the model: choose the way, read what exists, write the plan, build it, finish it and drop it. For a capability that is kept in the model, `CLAUDE.md` and `CONTRIBUTING.md` SHALL name this skill and not the OpenSpec skills.

#### Scenario: Agent plans a change
- **WHEN** an agent is asked to plan a change of a `cli` requirement
- **THEN** it follows the skill, writes no code, and the planning check passes on the result

### Requirement: Artifacts that are not SysML
A file that is not SysML and that a requirement, decision, task or item definition relies on SHALL have one element of the type `Artifact` with its path, its role (`contract`, `design` or `note`) and, while it is planned or waits for approval, its status. The elements that rely on it SHALL be linked to it by a `dependency`.

#### Scenario: JSON schema of an answer
- **WHEN** a planned command answers with JSON
- **THEN** its schema is a file with an `Artifact` of the role `contract`, and the requirement of the command and the item definition of the answer are linked to it

#### Scenario: Mockup for approval
- **WHEN** a plan shows a page as an HTML mockup
- **THEN** its `Artifact` has the role `design` and the status `tbc` until the maintainer approves it, and `done` afterwards

#### Scenario: Mockup and requirement differ
- **WHEN** an approved mockup shows something else than the text of a requirement
- **THEN** the requirement holds

#### Scenario: Schema in force changes
- **WHEN** a plan changes a schema that code reads
- **THEN** the file in force stays as it is, `proposedPath` names the complete new file beside it, and the pull request that changes the code puts the new file in its place

#### Scenario: End of a plan
- **WHEN** a plan file is deleted
- **THEN** the artifacts that only the plan or its tasks relied on are deleted with it, and the others stay

### Requirement: Artifacts stand beside the SysML that uses them
The `Artifact` element SHALL stand in the SysML file of an element that relies on it, and its file in a folder beside that SysML file with the same name. Only a file that a tool or a published address needs elsewhere SHALL stand elsewhere, with the reason in the text of its element. A contract SHALL exist once, and code SHALL read that file.

#### Scenario: Place of a file
- **WHEN** a requirement in `requirements/cli.sysml` relies on a mockup
- **THEN** the `Artifact` stands in `requirements/cli.sysml`, the mockup in `requirements/cli/`, and its path is given from the folder of the SysML file

#### Scenario: Schema that code reads
- **WHEN** the program needs the JSON schema of an answer
- **THEN** its code reads the file beside the SysML file, and the repository holds no second copy

#### Scenario: Note of a plan
- **WHEN** only a plan and its tasks rely on a file
- **THEN** the file stands in the folder beside the plan file and is deleted with it

### Requirement: Errors in artifacts
The planning check SHALL report as errors: an `Artifact` whose file does not exist or lies outside the repository, two artifacts for one file, a file in the folder of a SysML file that no `Artifact` names, and a contract that is not valid in the format that it names (JSON and JSON Schema). With a base revision it SHALL also report a design with the status `done` whose file changed since then.

#### Scenario: Renamed file
- **WHEN** a mockup is renamed and its `Artifact` still has the old path
- **THEN** the check reports both the missing file and the file without an `Artifact`

#### Scenario: Approved design changed
- **WHEN** a pull request changes the file of a design whose status is `done`
- **THEN** the check against the base branch reports that it needs approval again

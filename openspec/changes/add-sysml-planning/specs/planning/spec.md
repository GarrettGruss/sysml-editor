# Spec Delta

## Purpose

How a project plans and records changes of its requirements in its SysML model: what is planned, what is built, why, and which issue delivers it.

## ADDED Requirements

### Requirement: Planning library
The library package `Planning` SHALL define the item type `Artifact`. Status, reason and issue SHALL be the standard `StatusInfo`, `Rationale` and `Issue`. A requirement SHALL need no type of this library.

#### Scenario: Own requirement type
- **WHEN** a requirement has a type of the project and the status `open`
- **THEN** `sysml check --strict` reports nothing and the planning script lists it as open

### Requirement: Status of the work on an element
The status `open` SHALL say that a requirement, new or with a new text, is not true yet. The status `done` on a requirement SHALL say that it is built and that its evidence is named. A requirement without a status SHALL be in force. A nested requirement without its own status SHALL have that of its owner.

#### Scenario: Planned requirement
- **WHEN** a new requirement is planned
- **THEN** it stands at its final place in the model with the status `open`, and its scenarios need neither a status nor a method

#### Scenario: New scenario of a requirement in force
- **WHEN** a scenario is planned for a requirement in force
- **THEN** only the scenario has the status `open`

#### Scenario: Requirement from before
- **WHEN** a requirement was in force before this change
- **THEN** it needs no status

### Requirement: A proposal edits the model itself
A proposal SHALL be a pull request that changes the SysML in place: a new requirement at its final place, a new text in `doc`, a removed requirement deleted. What is not true yet SHALL have the status `open`. The model SHALL NOT hold an earlier or a later text beside the present one; earlier texts, differences and undoing SHALL come from git.

#### Scenario: Changed text
- **WHEN** a proposal changes a requirement in force
- **THEN** its `doc` holds the new text, its status is `open`, its number, links and ID stay, and the diff of the pull request shows the old and the new text

#### Scenario: It becomes true
- **WHEN** the code of the changed requirement is merged
- **THEN** only its status changes, to `done`, and no text is moved

#### Scenario: Removed requirement
- **WHEN** a proposal removes a requirement
- **THEN** it is deleted with its links, and the ADR or the pull request says why

#### Scenario: What changed in a version
- **WHEN** someone asks what changed between two versions
- **THEN** `git diff` between their tags on the requirement files answers it, and nobody had to write a change log

### Requirement: Change in one pull request
A change that fits one pull request SHALL have text, code and test in the same pull request, and its requirements are `done` when it is merged. When it needs approval first, the pull request SHALL start with only the SysML and its artifacts, and code SHALL follow after the approval.

#### Scenario: Small change
- **WHEN** a pull request changes the behaviour behind one requirement
- **THEN** its diff holds the old and the new text of the requirement, the code and the test

#### Scenario: Approval first
- **WHEN** the maintainer has approved a pull request that holds only a proposal
- **THEN** the code is added to it, and after the merge the deploy branch never had an open requirement of this change

### Requirement: Change in several pull requests
Work that needs more than one pull request SHALL start with one that contains only the proposal: the changed SysML, its artifacts and the ADR if there is one. The maintainer SHALL approve it, and its merge accepts it. The issue SHALL hold the plan: the need, what is not part of it, and the steps as a checklist, each with the way it is verified. The repository SHALL NOT hold a list of steps.

#### Scenario: Accepted proposal
- **WHEN** the maintainer has approved the proposal and it is merged
- **THEN** the changed SysML and its ADR, if there is one, are in the deploy branch, and everything that is not true yet has the status `open`

#### Scenario: Not wanted
- **WHEN** the maintainer declines a proposal
- **THEN** its pull request is closed and the model never had it

#### Scenario: Dropped after acceptance
- **WHEN** accepted work is dropped
- **THEN** one pull request gives every open requirement of the issue its earlier text back from git or deletes it if it was new, and the ADR gets the status `dropped` with the reason

### Requirement: Open requirements name their issue
A requirement with the status `open` in a deploy branch SHALL name its GitHub issue in an `Issue` annotation, itself or through its owner. The pull request that sets it `done` SHALL remove the annotation. The issue SHALL be closed when no open requirement names it; steps that are left SHALL become a new issue.

#### Scenario: Nobody delivers it
- **WHEN** an open requirement names no issue
- **THEN** the planning check reports an error that names the requirement

#### Scenario: One step is left
- **WHEN** every requirement of an issue is `done` and a step to clean up code is left
- **THEN** the issue is closed and the step becomes a new issue

#### Scenario: One requirement lacks its test
- **WHEN** four of five requirements of an issue are built and tested and the fifth is built without its test
- **THEN** the four have the status `done`, and only the fifth is `open`

#### Scenario: Release with open work
- **WHEN** a version is released while requirements are open
- **THEN** the deploy pull request lists them by issue, and the maintainer decides whether the work goes on or they leave the model

### Requirement: Architecture decision records
A change in which an alternative was rejected SHALL have an ADR: one Markdown file in `docs/adr`, named by its issue, with status, context, decisions with their number, reason and what was rejected, and consequences. After the merge only its status SHALL change, except for corrections while the work of the same issue runs. A requirement that follows from a decision SHALL name its number in its `Rationale`.

#### Scenario: Original intent of a change
- **WHEN** an agent looks for the reason of a behaviour
- **THEN** the `Rationale` of the requirement names the decision, and a text search in `docs/adr` and in the archive of OpenSpec finds it with what was rejected

#### Scenario: Decision replaced
- **WHEN** a later decision replaces an earlier one
- **THEN** the earlier ADR says in its status or beside the decision what replaced it, and its text stays

#### Scenario: Small change
- **WHEN** a change has no alternative worth recording
- **THEN** it has no ADR, and its reason stands in the requirement or the issue

#### Scenario: Decided by an agent
- **WHEN** an agent merges a change of one pull request whose ADR the maintainer has not confirmed
- **THEN** the ADR has the status `proposed` and the deploy pull request lists it

### Requirement: Errors in decision records
The planning check SHALL report as errors: an ADR without a status or without the number of an issue in its name, a decision number that is used twice, and a decision number in a `Rationale` that neither an ADR nor an archived design has.

#### Scenario: Two branches take the same number
- **WHEN** two merged ADRs both have a decision D274
- **THEN** the check reports both files

#### Scenario: Wrong number
- **WHEN** a requirement names a decision that does not exist
- **THEN** the check reports an error that names the requirement

### Requirement: Scenarios are verification cases
Each scenario of a requirement SHALL be a verification case inside the requirement, with a number, the text WHEN ... THEN ... in `doc` and an objective that verifies the requirement. When it is built it SHALL name its method in `VerificationMethod`, and with the method `test` also the file and the test in `CodeRef`.

#### Scenario: Planned scenario
- **WHEN** a requirement is planned
- **THEN** its scenarios can be read below it, and none names a method or a test

#### Scenario: Not an automatic test
- **WHEN** a scenario is checked by a person with a screen reader
- **THEN** its method is `demo` or `inspect`, its text says what is done, and it needs no `CodeRef`

### Requirement: Evidence for done
The planning check SHALL report an error for a requirement with the status `done` that no element satisfies, that has no scenario, or that has a scenario without a method, or with the method `test` and a file or a test that does not exist. With a base revision it SHALL also report a requirement that is new or whose `doc` changed since then and whose status is neither `open` nor `done`.

#### Scenario: Done without a test
- **WHEN** a requirement has the status `done`, a satisfying part and two scenarios of which one names no method
- **THEN** the check reports an error that names the requirement and the scenario

#### Scenario: Test does not exist
- **WHEN** a scenario names a test that is not in the named file
- **THEN** the check reports an error that names the file and the test

#### Scenario: Status left out
- **WHEN** a pull request adds a requirement without a status
- **THEN** the check against the base branch reports an error

### Requirement: Errors in the words of planning
The planning check SHALL report as an error a status word, a role or an attribute that the libraries do not define.

#### Scenario: Misspelled word
- **WHEN** a requirement has `@StatusInfo { status = StatusKind::opn; }`
- **THEN** the check reports an error at that line

### Requirement: Open work
The planning script SHALL list the open requirements by issue, and the ADRs that are not confirmed. The list SHALL be computed from the repository without a network and be available as Markdown.

#### Scenario: What is not built yet
- **WHEN** someone asks for the open work
- **THEN** each open requirement is listed once, under its issue

### Requirement: Released tool for planning
Planning SHALL run on a released version of `sysml` that is named in the repository, not on the one being built. The planning script SHALL work on a temporary copy of the model and SHALL NOT write to `architecture/`.

#### Scenario: Bug in the version being built
- **WHEN** the `sysml` built from the branch cannot read the model
- **THEN** the open work can still be listed and checked

#### Scenario: Nothing written
- **WHEN** the planning script has run
- **THEN** `git status` shows no change

### Requirement: One skill for changes in the model
The repository SHALL have one skill that tells an agent how to change a requirement in the model: choose the way, read what exists, write the proposal, build it, finish it and drop it. For a capability that is kept in the model, `CLAUDE.md` and `CONTRIBUTING.md` SHALL name this skill and not the OpenSpec skills.

#### Scenario: Agent plans a change
- **WHEN** an agent is asked to plan a change of a `cli` requirement
- **THEN** it follows the skill, writes no code, and the planning check passes on the result

### Requirement: Artifacts that are not SysML
A file that is not SysML and that a requirement or item definition relies on SHALL have one element of the type `Artifact` with its path, its role (`contract` or `design`) and, while it is planned or waits for approval, its status. The elements that rely on it SHALL be linked to it by a `dependency`.

#### Scenario: JSON schema of an answer
- **WHEN** a planned command answers with JSON
- **THEN** its schema is a file with an `Artifact` of the role `contract`, and the requirement of the command and the item definition of the answer are linked to it

#### Scenario: Mockup for approval
- **WHEN** a proposal shows a page as an HTML mockup
- **THEN** its `Artifact` has the role `design` and the status `tbc` until the maintainer approves it, and `done` afterwards

#### Scenario: Mockup and requirement differ
- **WHEN** an approved mockup shows something else than the text of a requirement
- **THEN** the requirement holds

#### Scenario: Schema in force changes
- **WHEN** a change needs a new version of a schema that code reads
- **THEN** the file itself is changed in the pull request that changes the code, and no second version stands beside it

#### Scenario: Nothing points to it any more
- **WHEN** the last requirement that relies on a file is deleted
- **THEN** the file and its `Artifact` are deleted with it

### Requirement: Artifacts stand beside the SysML that uses them
The `Artifact` element SHALL stand in the SysML file of an element that relies on it, and its file in a folder beside that SysML file with the same name. Only a file that a tool or a published address needs elsewhere SHALL stand elsewhere, with the reason in the text of its element. A contract SHALL exist once, and code SHALL read that file.

#### Scenario: Place of a file
- **WHEN** a requirement in `requirements/cli.sysml` relies on a mockup
- **THEN** the `Artifact` stands in `requirements/cli.sysml`, the mockup in `requirements/cli/`, and its path is given from the folder of the SysML file

#### Scenario: Schema that code reads
- **WHEN** the program needs the JSON schema of an answer
- **THEN** its code reads the file beside the SysML file, and the repository holds no second copy

### Requirement: Errors in artifacts
The planning check SHALL report as errors: an `Artifact` whose file does not exist or lies outside the repository, two artifacts for one file, a file in the folder of a SysML file that no `Artifact` names, and a contract that is not valid in the format that it names (JSON and JSON Schema). With a base revision it SHALL also report a design with the status `done` whose file changed since then without a new approval.

#### Scenario: Renamed file
- **WHEN** a mockup is renamed and its `Artifact` still has the old path
- **THEN** the check reports both the missing file and the file without an `Artifact`

#### Scenario: Approved design changed
- **WHEN** a pull request changes the file of a design whose status is `done`, and no commit between the merge base and the head has its `Artifact` as `tbc` with the file as it is now
- **THEN** the check against the base branch reports that it needs approval again

#### Scenario: Approved again
- **WHEN** a pull request changes the file of a design whose status is `done`, and a commit between the merge base and the head has its `Artifact` as `tbc` with the file as it is now
- **THEN** the check against the base branch reports nothing for it

### Requirement: Planning init installs the skill
`sysml planning init` SHALL write the skill `sysml-planning` to `.claude/skills/` at the root of the git repository that holds the project, or in the project folder when there is none, and `sysml init` SHALL run it for every project. A skill file that differs is kept and reported unless `--force` is given.

#### Scenario: Empty repository
- **WHEN** `sysml init` runs in an empty git repository
- **THEN** `.claude/skills/sysml-planning/SKILL.md` exists at its root

#### Scenario: Skill edited by hand
- **WHEN** the skill file differs and `sysml planning init` runs without `--force`
- **THEN** the file is unchanged and the answer says it differs

#### Scenario: Project in a folder of a repository
- **WHEN** `sysml init` runs in a folder below the root of a git repository
- **THEN** the skill is written at the root of that repository and nothing is written below the project folder

#### Scenario: Personal copy of the skill
- **WHEN** `~/.claude/skills/sysml-planning/SKILL.md` differs from the skill of this version
- **THEN** the skill of the project is written, the personal copy is not changed, and the answer says that the personal copy is used instead

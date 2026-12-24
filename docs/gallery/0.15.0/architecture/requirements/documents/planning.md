_Exported from package `ReqPlanning` on 2026-12-24T15:30:03Z. A snapshot: regenerate it to refresh._

# ReqPlanning <!-- qn: ReqPlanning -->

1 **PLN PlanningCapability** (requirement) <!-- qn: ReqPlanning::PlanningCapability -->

How a project plans and records changes of its requirements in its SysML model: what is planned, what is built, why, and which issue delivers it.

- Satisfied by: BuildRelease, McpServer

1.1 **PLN-01 PlanningLibrary** (requirement) <!-- qn: ReqPlanning::PlanningCapability::PlanningLibrary -->

The library package `Planning` SHALL define the item type `Artifact`. Status, reason and issue SHALL be the standard `StatusInfo`, `Rationale` and `Issue`. A requirement SHALL need no type of this library.

- Satisfied by: PlanningScript

1.1.1 **PLN-01.1 OwnRequirementType** (requirement) <!-- qn: ReqPlanning::PlanningCapability::PlanningLibrary::OwnRequirementType -->

WHEN a requirement has a type of the project and the status `open` THEN `sysml check --strict` reports nothing and the planning script lists it as open

1.2 **PLN-02 StatusOfTheWorkOnAnElement** (requirement) <!-- qn: ReqPlanning::PlanningCapability::StatusOfTheWorkOnAnElement -->

The status `open` SHALL say that a requirement, new or with a new text, is not true yet. The status `done` on a requirement SHALL say that it is built and that its evidence is named. A requirement without a status SHALL be in force. A nested requirement without its own status SHALL have that of its owner.

- Satisfied by: PlanningScript

1.2.1 **PLN-02.1 PlannedRequirement** (requirement) <!-- qn: ReqPlanning::PlanningCapability::StatusOfTheWorkOnAnElement::PlannedRequirement -->

WHEN a new requirement is planned THEN it stands at its final place in the model with the status `open`, and its scenarios need neither a status nor a method

1.2.2 **PLN-02.2 NewScenarioOfARequirementInForce** (requirement) <!-- qn: ReqPlanning::PlanningCapability::StatusOfTheWorkOnAnElement::NewScenarioOfARequirementInForce -->

WHEN a scenario is planned for a requirement in force THEN only the scenario has the status `open`

1.2.3 **PLN-02.3 RequirementFromBefore** (requirement) <!-- qn: ReqPlanning::PlanningCapability::StatusOfTheWorkOnAnElement::RequirementFromBefore -->

WHEN a requirement was in force before this change THEN it needs no status

1.3 **PLN-03 AProposalEditsTheModelItself** (requirement) <!-- qn: ReqPlanning::PlanningCapability::AProposalEditsTheModelItself -->

A proposal SHALL be a pull request that changes the SysML in place: a new requirement at its final place, a new text in `doc`, a removed requirement deleted. What is not true yet SHALL have the status `open`. The model SHALL NOT hold an earlier or a later text beside the present one; earlier texts, differences and undoing SHALL come from git.

- Satisfied by: AgentGuides, PlanningScript

1.3.1 **PLN-03.1 ChangedText** (requirement) <!-- qn: ReqPlanning::PlanningCapability::AProposalEditsTheModelItself::ChangedText -->

WHEN a proposal changes a requirement in force THEN its `doc` holds the new text, its status is `open`, its number, links and ID stay, and the diff of the pull request shows the old and the new text

1.3.2 **PLN-03.2 ItBecomesTrue** (requirement) <!-- qn: ReqPlanning::PlanningCapability::AProposalEditsTheModelItself::ItBecomesTrue -->

WHEN the code of the changed requirement is merged THEN only its status changes, to `done`, and no text is moved

1.3.3 **PLN-03.3 RemovedRequirement** (requirement) <!-- qn: ReqPlanning::PlanningCapability::AProposalEditsTheModelItself::RemovedRequirement -->

WHEN a proposal removes a requirement THEN it is deleted with its links, and the ADR or the pull request says why

1.3.4 **PLN-03.4 WhatChangedInAVersion** (requirement) <!-- qn: ReqPlanning::PlanningCapability::AProposalEditsTheModelItself::WhatChangedInAVersion -->

WHEN someone asks what changed between two versions THEN `git diff` between their tags on the requirement files answers it, and nobody had to write a change log

1.4 **PLN-04 ChangeInOnePullRequest** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ChangeInOnePullRequest -->

A change that fits one pull request SHALL have text, code and test in the same pull request, and its requirements are `done` when it is merged. When it needs approval first, the pull request SHALL start with only the SysML and its artifacts, and code SHALL follow after the approval.

- Satisfied by: AgentGuides

1.4.1 **PLN-04.1 SmallChange** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ChangeInOnePullRequest::SmallChange -->

WHEN a pull request changes the behaviour behind one requirement THEN its diff holds the old and the new text of the requirement, the code and the test

1.4.2 **PLN-04.2 ApprovalFirst** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ChangeInOnePullRequest::ApprovalFirst -->

WHEN the maintainer has approved a pull request that holds only a proposal THEN the code is added to it, and after the merge the deploy branch never had an open requirement of this change

1.5 **PLN-05 ChangeInSeveralPullRequests** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ChangeInSeveralPullRequests -->

Work that needs more than one pull request SHALL start with one that contains only the proposal: the changed SysML, its artifacts and the ADR if there is one. The maintainer SHALL approve it, and its merge accepts it. The issue SHALL hold the plan: the need, what is not part of it, and the steps as a checklist, each with the way it is verified. The repository SHALL NOT hold a list of steps.

- Satisfied by: AgentGuides

1.5.1 **PLN-05.1 AcceptedProposal** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ChangeInSeveralPullRequests::AcceptedProposal -->

WHEN the maintainer has approved the proposal and it is merged THEN the changed SysML and its ADR, if there is one, are in the deploy branch, and everything that is not true yet has the status `open`

1.5.2 **PLN-05.2 NotWanted** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ChangeInSeveralPullRequests::NotWanted -->

WHEN the maintainer declines a proposal THEN its pull request is closed and the model never had it

1.5.3 **PLN-05.3 DroppedAfterAcceptance** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ChangeInSeveralPullRequests::DroppedAfterAcceptance -->

WHEN accepted work is dropped THEN one pull request gives every open requirement of the issue its earlier text back from git or deletes it if it was new, and the ADR gets the status `dropped` with the reason

1.6 **PLN-06 OpenRequirementsNameTheirIssue** (requirement) <!-- qn: ReqPlanning::PlanningCapability::OpenRequirementsNameTheirIssue -->

A requirement with the status `open` in a deploy branch SHALL name its GitHub issue in an `Issue` annotation, itself or through its owner. The pull request that sets it `done` SHALL remove the annotation. The issue SHALL be closed when no open requirement names it; steps that are left SHALL become a new issue.

- Satisfied by: PlanningScript

1.6.1 **PLN-06.1 NobodyDeliversIt** (requirement) <!-- qn: ReqPlanning::PlanningCapability::OpenRequirementsNameTheirIssue::NobodyDeliversIt -->

WHEN an open requirement names no issue THEN the planning check reports an error that names the requirement

1.6.2 **PLN-06.2 OneStepIsLeft** (requirement) <!-- qn: ReqPlanning::PlanningCapability::OpenRequirementsNameTheirIssue::OneStepIsLeft -->

WHEN every requirement of an issue is `done` and a step to clean up code is left THEN the issue is closed and the step becomes a new issue

1.6.3 **PLN-06.3 OneRequirementLacksItsTest** (requirement) <!-- qn: ReqPlanning::PlanningCapability::OpenRequirementsNameTheirIssue::OneRequirementLacksItsTest -->

WHEN four of five requirements of an issue are built and tested and the fifth is built without its test THEN the four have the status `done`, and only the fifth is `open`

1.6.4 **PLN-06.4 ReleaseWithOpenWork** (requirement) <!-- qn: ReqPlanning::PlanningCapability::OpenRequirementsNameTheirIssue::ReleaseWithOpenWork -->

WHEN a version is released while requirements are open THEN the deploy pull request lists them by issue, and the maintainer decides whether the work goes on or they leave the model

1.7 **PLN-07 ArchitectureDecisionRecords** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArchitectureDecisionRecords -->

A change in which an alternative was rejected SHALL have an ADR: one Markdown file in `docs/adr`, named by its issue, with status, context, decisions with their number, reason and what was rejected, and consequences. After the merge only its status SHALL change, except for corrections while the work of the same issue runs. A requirement that follows from a decision SHALL name its number in its `Rationale`.

- Satisfied by: AgentGuides, PlanningScript

1.7.1 **PLN-07.1 OriginalIntentOfAChange** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArchitectureDecisionRecords::OriginalIntentOfAChange -->

WHEN an agent looks for the reason of a behaviour THEN the `Rationale` of the requirement names the decision, and a text search in `docs/adr` and in the archive of OpenSpec finds it with what was rejected

1.7.2 **PLN-07.2 DecisionReplaced** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArchitectureDecisionRecords::DecisionReplaced -->

WHEN a later decision replaces an earlier one THEN the earlier ADR says in its status or beside the decision what replaced it, and its text stays

1.7.3 **PLN-07.3 SmallChange** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArchitectureDecisionRecords::SmallChange -->

WHEN a change has no alternative worth recording THEN it has no ADR, and its reason stands in the requirement or the issue

1.7.4 **PLN-07.4 DecidedByAnAgent** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArchitectureDecisionRecords::DecidedByAnAgent -->

WHEN an agent merges a change of one pull request whose ADR the maintainer has not confirmed THEN the ADR has the status `proposed` and the deploy pull request lists it

1.8 **PLN-08 ErrorsInDecisionRecords** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ErrorsInDecisionRecords -->

The planning check SHALL report as errors: an ADR without a status or without the number of an issue in its name, a decision number that is used twice, and a decision number in a `Rationale` that neither an ADR nor an archived design has.

- Satisfied by: PlanningScript

1.8.1 **PLN-08.1 TwoBranchesTakeTheSameNumber** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ErrorsInDecisionRecords::TwoBranchesTakeTheSameNumber -->

WHEN two merged ADRs both have a decision D274 THEN the check reports both files

1.8.2 **PLN-08.2 WrongNumber** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ErrorsInDecisionRecords::WrongNumber -->

WHEN a requirement names a decision that does not exist THEN the check reports an error that names the requirement

1.9 **PLN-09 ScenariosAreVerificationCases** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ScenariosAreVerificationCases -->

Each scenario of a requirement SHALL be a verification case inside the requirement, with a number, the text WHEN ... THEN ... in `doc` and an objective that verifies the requirement. When it is built it SHALL name its method in `VerificationMethod`, and with the method `test` also the file and the test in `CodeRef`.

- Satisfied by: RequirementsModel, RequirementsTools

1.9.1 **PLN-09.1 PlannedScenario** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ScenariosAreVerificationCases::PlannedScenario -->

WHEN a requirement is planned THEN its scenarios can be read below it, and none names a method or a test

1.9.2 **PLN-09.2 NotAnAutomaticTest** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ScenariosAreVerificationCases::NotAnAutomaticTest -->

WHEN a scenario is checked by a person with a screen reader THEN its method is `demo` or `inspect`, its text says what is done, and it needs no `CodeRef`

1.10 **PLN-10 EvidenceForDone** (requirement) <!-- qn: ReqPlanning::PlanningCapability::EvidenceForDone -->

The planning check SHALL report an error for a requirement with the status `done` that no element satisfies, that has no scenario, or that has a scenario without a method, or with the method `test` and a file or a test that does not exist. With a base revision it SHALL also report a requirement that is new or whose `doc` changed since then and whose status is neither `open` nor `done`.

- Satisfied by: PlanningScript

1.10.1 **PLN-10.1 DoneWithoutATest** (requirement) <!-- qn: ReqPlanning::PlanningCapability::EvidenceForDone::DoneWithoutATest -->

WHEN a requirement has the status `done`, a satisfying part and two scenarios of which one names no method THEN the check reports an error that names the requirement and the scenario

1.10.2 **PLN-10.2 TestDoesNotExist** (requirement) <!-- qn: ReqPlanning::PlanningCapability::EvidenceForDone::TestDoesNotExist -->

WHEN a scenario names a test that is not in the named file THEN the check reports an error that names the file and the test

1.10.3 **PLN-10.3 StatusLeftOut** (requirement) <!-- qn: ReqPlanning::PlanningCapability::EvidenceForDone::StatusLeftOut -->

WHEN a pull request adds a requirement without a status THEN the check against the base branch reports an error

1.11 **PLN-11 ErrorsInTheWordsOfPlanning** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ErrorsInTheWordsOfPlanning -->

The planning check SHALL report as an error a status word, a role or an attribute that the libraries do not define.

- Satisfied by: PlanningScript

1.11.1 **PLN-11.1 MisspelledWord** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ErrorsInTheWordsOfPlanning::MisspelledWord -->

WHEN a requirement has `@StatusInfo { status = StatusKind::opn; }` THEN the check reports an error at that line

1.12 **PLN-12 OpenWork** (requirement) <!-- qn: ReqPlanning::PlanningCapability::OpenWork -->

The planning script SHALL list the open requirements by issue, and the ADRs that are not confirmed. The list SHALL be computed from the repository without a network and be available as Markdown.

- Satisfied by: PlanningScript

1.12.1 **PLN-12.1 WhatIsNotBuiltYet** (requirement) <!-- qn: ReqPlanning::PlanningCapability::OpenWork::WhatIsNotBuiltYet -->

WHEN someone asks for the open work THEN each open requirement is listed once, under its issue

1.13 **PLN-13 ReleasedToolForPlanning** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ReleasedToolForPlanning -->

Planning SHALL run on a released version of `sysml` that is named in the repository, not on the one being built. The planning script SHALL work on a temporary copy of the model and SHALL NOT write to `architecture/`.

- Satisfied by: PlanningScript, Workflows

1.13.1 **PLN-13.1 BugInTheVersionBeingBuilt** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ReleasedToolForPlanning::BugInTheVersionBeingBuilt -->

WHEN the `sysml` built from the branch cannot read the model THEN the open work can still be listed and checked

1.13.2 **PLN-13.2 NothingWritten** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ReleasedToolForPlanning::NothingWritten -->

WHEN the planning script has run THEN `git status` shows no change

1.14 **PLN-14 OneSkillForChangesInTheModel** (requirement) <!-- qn: ReqPlanning::PlanningCapability::OneSkillForChangesInTheModel -->

The repository SHALL have one skill that tells an agent how to change a requirement in the model: choose the way, read what exists, write the proposal, build it, finish it and drop it. For a capability that is kept in the model, `CLAUDE.md` and `CONTRIBUTING.md` SHALL name this skill and not the OpenSpec skills.

1.14.1 **PLN-14.1 AgentPlansAChange** (requirement) <!-- qn: ReqPlanning::PlanningCapability::OneSkillForChangesInTheModel::AgentPlansAChange -->

WHEN an agent is asked to plan a change of a `cli` requirement THEN it follows the skill, writes no code, and the planning check passes on the result

1.15 **PLN-15 ArtifactsThatAreNotSysML** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArtifactsThatAreNotSysML -->

A file that is not SysML and that a requirement or item definition relies on SHALL have one element of the type `Artifact` with its path, its role (`contract` or `design`) and, while it is planned or waits for approval, its status. The elements that rely on it SHALL be linked to it by a `dependency`.

- Satisfied by: PlanningScript, RequirementsModel

1.15.1 **PLN-15.1 JSONSchemaOfAnAnswer** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArtifactsThatAreNotSysML::JSONSchemaOfAnAnswer -->

WHEN a planned command answers with JSON THEN its schema is a file with an `Artifact` of the role `contract`, and the requirement of the command and the item definition of the answer are linked to it

1.15.2 **PLN-15.2 MockupForApproval** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArtifactsThatAreNotSysML::MockupForApproval -->

WHEN a proposal shows a page as an HTML mockup THEN its `Artifact` has the role `design` and the status `tbc` until the maintainer approves it, and `done` afterwards

1.15.3 **PLN-15.3 MockupAndRequirementDiffer** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArtifactsThatAreNotSysML::MockupAndRequirementDiffer -->

WHEN an approved mockup shows something else than the text of a requirement THEN the requirement holds

1.15.4 **PLN-15.4 SchemaInForceChanges** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArtifactsThatAreNotSysML::SchemaInForceChanges -->

WHEN a change needs a new version of a schema that code reads THEN the file itself is changed in the pull request that changes the code, and no second version stands beside it

1.15.5 **PLN-15.5 NothingPointsToItAnyMore** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArtifactsThatAreNotSysML::NothingPointsToItAnyMore -->

WHEN the last requirement that relies on a file is deleted THEN the file and its `Artifact` are deleted with it

1.16 **PLN-16 ArtifactsStandBesideTheSysMLThatUsesThem** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArtifactsStandBesideTheSysMLThatUsesThem -->

The `Artifact` element SHALL stand in the SysML file of an element that relies on it, and its file in a folder beside that SysML file with the same name. Only a file that a tool or a published address needs elsewhere SHALL stand elsewhere, with the reason in the text of its element. A contract SHALL exist once, and code SHALL read that file.

- Satisfied by: PlanningScript

1.16.1 **PLN-16.1 PlaceOfAFile** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArtifactsStandBesideTheSysMLThatUsesThem::PlaceOfAFile -->

WHEN a requirement in `requirements/cli.sysml` relies on a mockup THEN the `Artifact` stands in `requirements/cli.sysml`, the mockup in `requirements/cli/`, and its path is given from the folder of the SysML file

1.16.2 **PLN-16.2 SchemaThatCodeReads** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ArtifactsStandBesideTheSysMLThatUsesThem::SchemaThatCodeReads -->

WHEN the program needs the JSON schema of an answer THEN its code reads the file beside the SysML file, and the repository holds no second copy

1.17 **PLN-17 ErrorsInArtifacts** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ErrorsInArtifacts -->

The planning check SHALL report as errors: an `Artifact` whose file does not exist or lies outside the repository, two artifacts for one file, a file in the folder of a SysML file that no `Artifact` names, and a contract that is not valid in the format that it names (JSON and JSON Schema). With a base revision it SHALL also report a design with the status `done` whose file changed since then without a new approval.

- Satisfied by: PlanningScript

1.17.1 **PLN-17.1 RenamedFile** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ErrorsInArtifacts::RenamedFile -->

WHEN a mockup is renamed and its `Artifact` still has the old path THEN the check reports both the missing file and the file without an `Artifact`

1.17.2 **PLN-17.2 ApprovedDesignChanged** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ErrorsInArtifacts::ApprovedDesignChanged -->

WHEN a pull request changes the file of a design whose status is `done`, and no commit between the merge base and the head has its `Artifact` as `tbc` with the file as it is now THEN the check against the base branch reports that it needs approval again

1.17.3 **PLN-17.3 ApprovedAgain** (requirement) <!-- qn: ReqPlanning::PlanningCapability::ErrorsInArtifacts::ApprovedAgain -->

WHEN a pull request changes the file of a design whose status is `done`, and a commit between the merge base and the head has its `Artifact` as `tbc` with the file as it is now THEN the check against the base branch reports nothing for it

1.18 **PLN-18 PlanningInitInstallsTheSkill** (requirement) <!-- qn: ReqPlanning::PlanningCapability::PlanningInitInstallsTheSkill -->

`sysml planning init` SHALL write the skill `sysml-planning` to `.claude/skills/` at the root of the git repository that holds the project, or in the project folder when there is none, and `sysml init` SHALL run it for every project. A skill file that differs is kept and reported unless `--force` is given.

- Satisfied by: SkillsInstall, ManifestCommands

1.18.1 **PLN-18.1 EmptyRepository** (requirement) <!-- qn: ReqPlanning::PlanningCapability::PlanningInitInstallsTheSkill::EmptyRepository -->

WHEN `sysml init` runs in an empty git repository THEN `.claude/skills/sysml-planning/SKILL.md` exists at its root

1.18.2 **PLN-18.2 SkillEditedByHand** (requirement) <!-- qn: ReqPlanning::PlanningCapability::PlanningInitInstallsTheSkill::SkillEditedByHand -->

WHEN the skill file differs and `sysml planning init` runs without `--force` THEN the file is unchanged and the answer says it differs

1.18.3 **PLN-18.3 ProjectInAFolderOfARepository** (requirement) <!-- qn: ReqPlanning::PlanningCapability::PlanningInitInstallsTheSkill::ProjectInAFolderOfARepository -->

WHEN `sysml init` runs in a folder below the root of a git repository THEN the skill is written at the root of that repository and nothing is written below the project folder

1.18.4 **PLN-18.4 PersonalCopyOfTheSkill** (requirement) <!-- qn: ReqPlanning::PlanningCapability::PlanningInitInstallsTheSkill::PersonalCopyOfTheSkill -->

WHEN `~/.claude/skills/sysml-planning/SKILL.md` differs from the skill of this version THEN the skill of the project is written, the personal copy is not changed, and the answer says that the personal copy is used instead

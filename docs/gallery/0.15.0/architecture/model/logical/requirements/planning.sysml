package ReqPlanning {
    private import Arch::*;
    requirement <'PLN'> PlanningCapability {
        doc /* How a project plans and records changes of its requirements in its SysML model: what is planned, what is built, why, and which issue delivers it. */
        @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; change = "add-sysml-planning"; }
        requirement <'PLN-01'> PlanningLibrary {
            doc /* The library package `Planning` SHALL define the item type `Artifact`. Status, reason and issue SHALL be the standard `StatusInfo`, `Rationale` and `Issue`. A requirement SHALL need no type of this library. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Planning library"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-01.1'> OwnRequirementType {
                doc /* WHEN a requirement has a type of the project and the status `open` THEN `sysml check --strict` reports nothing and the planning script lists it as open */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Planning library: Own requirement type"; }
            }
        }
        requirement <'PLN-02'> StatusOfTheWorkOnAnElement {
            doc /* The status `open` SHALL say that a requirement, new or with a new text, is not true yet. The status `done` on a requirement SHALL say that it is built and that its evidence is named. A requirement without a status SHALL be in force. A nested requirement without its own status SHALL have that of its owner. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Status of the work on an element"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-02.1'> PlannedRequirement {
                doc /* WHEN a new requirement is planned THEN it stands at its final place in the model with the status `open`, and its scenarios need neither a status nor a method */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Status of the work on an element: Planned requirement"; }
            }
            requirement <'PLN-02.2'> NewScenarioOfARequirementInForce {
                doc /* WHEN a scenario is planned for a requirement in force THEN only the scenario has the status `open` */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Status of the work on an element: New scenario of a requirement in force"; }
            }
            requirement <'PLN-02.3'> RequirementFromBefore {
                doc /* WHEN a requirement was in force before this change THEN it needs no status */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Status of the work on an element: Requirement from before"; }
            }
        }
        requirement <'PLN-03'> AProposalEditsTheModelItself {
            doc /* A proposal SHALL be a pull request that changes the SysML in place: a new requirement at its final place, a new text in `doc`, a removed requirement deleted. What is not true yet SHALL have the status `open`. The model SHALL NOT hold an earlier or a later text beside the present one; earlier texts, differences and undoing SHALL come from git. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "A proposal edits the model itself"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-03.1'> ChangedText {
                doc /* WHEN a proposal changes a requirement in force THEN its `doc` holds the new text, its status is `open`, its number, links and ID stay, and the diff of the pull request shows the old and the new text */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "A proposal edits the model itself: Changed text"; }
            }
            requirement <'PLN-03.2'> ItBecomesTrue {
                doc /* WHEN the code of the changed requirement is merged THEN only its status changes, to `done`, and no text is moved */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "A proposal edits the model itself: It becomes true"; }
            }
            requirement <'PLN-03.3'> RemovedRequirement {
                doc /* WHEN a proposal removes a requirement THEN it is deleted with its links, and the ADR or the pull request says why */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "A proposal edits the model itself: Removed requirement"; }
            }
            requirement <'PLN-03.4'> WhatChangedInAVersion {
                doc /* WHEN someone asks what changed between two versions THEN `git diff` between their tags on the requirement files answers it, and nobody had to write a change log */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "A proposal edits the model itself: What changed in a version"; }
            }
        }
        requirement <'PLN-04'> ChangeInOnePullRequest {
            doc /* A change that fits one pull request SHALL have text, code and test in the same pull request, and its requirements are `done` when it is merged. When it needs approval first, the pull request SHALL start with only the SysML and its artifacts, and code SHALL follow after the approval. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Change in one pull request"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-04.1'> SmallChange {
                doc /* WHEN a pull request changes the behaviour behind one requirement THEN its diff holds the old and the new text of the requirement, the code and the test */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Change in one pull request: Small change"; }
            }
            requirement <'PLN-04.2'> ApprovalFirst {
                doc /* WHEN the maintainer has approved a pull request that holds only a proposal THEN the code is added to it, and after the merge the deploy branch never had an open requirement of this change */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Change in one pull request: Approval first"; }
            }
        }
        requirement <'PLN-05'> ChangeInSeveralPullRequests {
            doc /* Work that needs more than one pull request SHALL start with one that contains only the proposal: the changed SysML, its artifacts and the ADR if there is one. The maintainer SHALL approve it, and its merge accepts it. The issue SHALL hold the plan: the need, what is not part of it, and the steps as a checklist, each with the way it is verified. The repository SHALL NOT hold a list of steps. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Change in several pull requests"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-05.1'> AcceptedProposal {
                doc /* WHEN the maintainer has approved the proposal and it is merged THEN the changed SysML and its ADR, if there is one, are in the deploy branch, and everything that is not true yet has the status `open` */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Change in several pull requests: Accepted proposal"; }
            }
            requirement <'PLN-05.2'> NotWanted {
                doc /* WHEN the maintainer declines a proposal THEN its pull request is closed and the model never had it */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Change in several pull requests: Not wanted"; }
            }
            requirement <'PLN-05.3'> DroppedAfterAcceptance {
                doc /* WHEN accepted work is dropped THEN one pull request gives every open requirement of the issue its earlier text back from git or deletes it if it was new, and the ADR gets the status `dropped` with the reason */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Change in several pull requests: Dropped after acceptance"; }
            }
        }
        requirement <'PLN-06'> OpenRequirementsNameTheirIssue {
            doc /* A requirement with the status `open` in a deploy branch SHALL name its GitHub issue in an `Issue` annotation, itself or through its owner. The pull request that sets it `done` SHALL remove the annotation. The issue SHALL be closed when no open requirement names it; steps that are left SHALL become a new issue. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Open requirements name their issue"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-06.1'> NobodyDeliversIt {
                doc /* WHEN an open requirement names no issue THEN the planning check reports an error that names the requirement */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Open requirements name their issue: Nobody delivers it"; }
            }
            requirement <'PLN-06.2'> OneStepIsLeft {
                doc /* WHEN every requirement of an issue is `done` and a step to clean up code is left THEN the issue is closed and the step becomes a new issue */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Open requirements name their issue: One step is left"; }
            }
            requirement <'PLN-06.3'> OneRequirementLacksItsTest {
                doc /* WHEN four of five requirements of an issue are built and tested and the fifth is built without its test THEN the four have the status `done`, and only the fifth is `open` */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Open requirements name their issue: One requirement lacks its test"; }
            }
            requirement <'PLN-06.4'> ReleaseWithOpenWork {
                doc /* WHEN a version is released while requirements are open THEN the deploy pull request lists them by issue, and the maintainer decides whether the work goes on or they leave the model */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Open requirements name their issue: Release with open work"; }
            }
        }
        requirement <'PLN-07'> ArchitectureDecisionRecords {
            doc /* A change in which an alternative was rejected SHALL have an ADR: one Markdown file in `docs/adr`, named by its issue, with status, context, decisions with their number, reason and what was rejected, and consequences. After the merge only its status SHALL change, except for corrections while the work of the same issue runs. A requirement that follows from a decision SHALL name its number in its `Rationale`. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Architecture decision records"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-07.1'> OriginalIntentOfAChange {
                doc /* WHEN an agent looks for the reason of a behaviour THEN the `Rationale` of the requirement names the decision, and a text search in `docs/adr` and in the archive of OpenSpec finds it with what was rejected */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Architecture decision records: Original intent of a change"; }
            }
            requirement <'PLN-07.2'> DecisionReplaced {
                doc /* WHEN a later decision replaces an earlier one THEN the earlier ADR says in its status or beside the decision what replaced it, and its text stays */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Architecture decision records: Decision replaced"; }
            }
            requirement <'PLN-07.3'> SmallChange {
                doc /* WHEN a change has no alternative worth recording THEN it has no ADR, and its reason stands in the requirement or the issue */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Architecture decision records: Small change"; }
            }
            requirement <'PLN-07.4'> DecidedByAnAgent {
                doc /* WHEN an agent merges a change of one pull request whose ADR the maintainer has not confirmed THEN the ADR has the status `proposed` and the deploy pull request lists it */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Architecture decision records: Decided by an agent"; }
            }
        }
        requirement <'PLN-08'> ErrorsInDecisionRecords {
            doc /* The planning check SHALL report as errors: an ADR without a status or without the number of an issue in its name, a decision number that is used twice, and a decision number in a `Rationale` that neither an ADR nor an archived design has. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Errors in decision records"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-08.1'> TwoBranchesTakeTheSameNumber {
                doc /* WHEN two merged ADRs both have a decision D274 THEN the check reports both files */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Errors in decision records: Two branches take the same number"; }
            }
            requirement <'PLN-08.2'> WrongNumber {
                doc /* WHEN a requirement names a decision that does not exist THEN the check reports an error that names the requirement */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Errors in decision records: Wrong number"; }
            }
        }
        requirement <'PLN-09'> ScenariosAreVerificationCases {
            doc /* Each scenario of a requirement SHALL be a verification case inside the requirement, with a number, the text WHEN ... THEN ... in `doc` and an objective that verifies the requirement. When it is built it SHALL name its method in `VerificationMethod`, and with the method `test` also the file and the test in `CodeRef`. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Scenarios are verification cases"; }
            @Status { value = "implemented with deviation"; reason = "only the scenarios of cli are verification cases with a method and a test (39); the scenarios of the other capabilities are generated as plain nested requirements without a method"; change = "add-sysml-planning"; }
            requirement <'PLN-09.1'> PlannedScenario {
                doc /* WHEN a requirement is planned THEN its scenarios can be read below it, and none names a method or a test */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Scenarios are verification cases: Planned scenario"; }
            }
            requirement <'PLN-09.2'> NotAnAutomaticTest {
                doc /* WHEN a scenario is checked by a person with a screen reader THEN its method is `demo` or `inspect`, its text says what is done, and it needs no `CodeRef` */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Scenarios are verification cases: Not an automatic test"; }
            }
        }
        requirement <'PLN-10'> EvidenceForDone {
            doc /* The planning check SHALL report an error for a requirement with the status `done` that no element satisfies, that has no scenario, or that has a scenario without a method, or with the method `test` and a file or a test that does not exist. With a base revision it SHALL also report a requirement that is new or whose `doc` changed since then and whose status is neither `open` nor `done`. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Evidence for done"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-10.1'> DoneWithoutATest {
                doc /* WHEN a requirement has the status `done`, a satisfying part and two scenarios of which one names no method THEN the check reports an error that names the requirement and the scenario */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Evidence for done: Done without a test"; }
            }
            requirement <'PLN-10.2'> TestDoesNotExist {
                doc /* WHEN a scenario names a test that is not in the named file THEN the check reports an error that names the file and the test */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Evidence for done: Test does not exist"; }
            }
            requirement <'PLN-10.3'> StatusLeftOut {
                doc /* WHEN a pull request adds a requirement without a status THEN the check against the base branch reports an error */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Evidence for done: Status left out"; }
            }
        }
        requirement <'PLN-11'> ErrorsInTheWordsOfPlanning {
            doc /* The planning check SHALL report as an error a status word, a role or an attribute that the libraries do not define. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Errors in the words of planning"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-11.1'> MisspelledWord {
                doc /* WHEN a requirement has `@StatusInfo { status = StatusKind::opn; }` THEN the check reports an error at that line */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Errors in the words of planning: Misspelled word"; }
            }
        }
        requirement <'PLN-12'> OpenWork {
            doc /* The planning script SHALL list the open requirements by issue, and the ADRs that are not confirmed. The list SHALL be computed from the repository without a network and be available as Markdown. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Open work"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-12.1'> WhatIsNotBuiltYet {
                doc /* WHEN someone asks for the open work THEN each open requirement is listed once, under its issue */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Open work: What is not built yet"; }
            }
        }
        requirement <'PLN-13'> ReleasedToolForPlanning {
            doc /* Planning SHALL run on a released version of `sysml` that is named in the repository, not on the one being built. The planning script SHALL work on a temporary copy of the model and SHALL NOT write to `architecture/`. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Released tool for planning"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-13.1'> BugInTheVersionBeingBuilt {
                doc /* WHEN the `sysml` built from the branch cannot read the model THEN the open work can still be listed and checked */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Released tool for planning: Bug in the version being built"; }
            }
            requirement <'PLN-13.2'> NothingWritten {
                doc /* WHEN the planning script has run THEN `git status` shows no change */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Released tool for planning: Nothing written"; }
            }
        }
        requirement <'PLN-14'> OneSkillForChangesInTheModel {
            doc /* The repository SHALL have one skill that tells an agent how to change a requirement in the model: choose the way, read what exists, write the proposal, build it, finish it and drop it. For a capability that is kept in the model, `CLAUDE.md` and `CONTRIBUTING.md` SHALL name this skill and not the OpenSpec skills. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "One skill for changes in the model"; }
            @Status { value = "proposed"; change = "add-sysml-planning"; }
            requirement <'PLN-14.1'> AgentPlansAChange {
                doc /* WHEN an agent is asked to plan a change of a `cli` requirement THEN it follows the skill, writes no code, and the planning check passes on the result */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "One skill for changes in the model: Agent plans a change"; }
            }
        }
        requirement <'PLN-15'> ArtifactsThatAreNotSysML {
            doc /* A file that is not SysML and that a requirement or item definition relies on SHALL have one element of the type `Artifact` with its path, its role (`contract` or `design`) and, while it is planned or waits for approval, its status. The elements that rely on it SHALL be linked to it by a `dependency`. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Artifacts that are not SysML"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-15.1'> JSONSchemaOfAnAnswer {
                doc /* WHEN a planned command answers with JSON THEN its schema is a file with an `Artifact` of the role `contract`, and the requirement of the command and the item definition of the answer are linked to it */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Artifacts that are not SysML: JSON schema of an answer"; }
            }
            requirement <'PLN-15.2'> MockupForApproval {
                doc /* WHEN a proposal shows a page as an HTML mockup THEN its `Artifact` has the role `design` and the status `tbc` until the maintainer approves it, and `done` afterwards */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Artifacts that are not SysML: Mockup for approval"; }
            }
            requirement <'PLN-15.3'> MockupAndRequirementDiffer {
                doc /* WHEN an approved mockup shows something else than the text of a requirement THEN the requirement holds */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Artifacts that are not SysML: Mockup and requirement differ"; }
            }
            requirement <'PLN-15.4'> SchemaInForceChanges {
                doc /* WHEN a change needs a new version of a schema that code reads THEN the file itself is changed in the pull request that changes the code, and no second version stands beside it */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Artifacts that are not SysML: Schema in force changes"; }
            }
            requirement <'PLN-15.5'> NothingPointsToItAnyMore {
                doc /* WHEN the last requirement that relies on a file is deleted THEN the file and its `Artifact` are deleted with it */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Artifacts that are not SysML: Nothing points to it any more"; }
            }
        }
        requirement <'PLN-16'> ArtifactsStandBesideTheSysMLThatUsesThem {
            doc /* The `Artifact` element SHALL stand in the SysML file of an element that relies on it, and its file in a folder beside that SysML file with the same name. Only a file that a tool or a published address needs elsewhere SHALL stand elsewhere, with the reason in the text of its element. A contract SHALL exist once, and code SHALL read that file. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Artifacts stand beside the SysML that uses them"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-16.1'> PlaceOfAFile {
                doc /* WHEN a requirement in `requirements/cli.sysml` relies on a mockup THEN the `Artifact` stands in `requirements/cli.sysml`, the mockup in `requirements/cli/`, and its path is given from the folder of the SysML file */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Artifacts stand beside the SysML that uses them: Place of a file"; }
            }
            requirement <'PLN-16.2'> SchemaThatCodeReads {
                doc /* WHEN the program needs the JSON schema of an answer THEN its code reads the file beside the SysML file, and the repository holds no second copy */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Artifacts stand beside the SysML that uses them: Schema that code reads"; }
            }
        }
        requirement <'PLN-17'> ErrorsInArtifacts {
            doc /* The planning check SHALL report as errors: an `Artifact` whose file does not exist or lies outside the repository, two artifacts for one file, a file in the folder of a SysML file that no `Artifact` names, and a contract that is not valid in the format that it names (JSON and JSON Schema). With a base revision it SHALL also report a design with the status `done` whose file changed since then without a new approval. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Errors in artifacts"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-17.1'> RenamedFile {
                doc /* WHEN a mockup is renamed and its `Artifact` still has the old path THEN the check reports both the missing file and the file without an `Artifact` */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Errors in artifacts: Renamed file"; }
            }
            requirement <'PLN-17.2'> ApprovedDesignChanged {
                doc /* WHEN a pull request changes the file of a design whose status is `done`, and no commit between the merge base and the head has its `Artifact` as `tbc` with the file as it is now THEN the check against the base branch reports that it needs approval again */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Errors in artifacts: Approved design changed"; }
            }
            requirement <'PLN-17.3'> ApprovedAgain {
                doc /* WHEN a pull request changes the file of a design whose status is `done`, and a commit between the merge base and the head has its `Artifact` as `tbc` with the file as it is now THEN the check against the base branch reports nothing for it */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Errors in artifacts: Approved again"; }
            }
        }
        requirement <'PLN-18'> PlanningInitInstallsTheSkill {
            doc /* `sysml planning init` SHALL write the skill `sysml-planning` to `.claude/skills/` at the root of the git repository that holds the project, or in the project folder when there is none, and `sysml init` SHALL run it for every project. A skill file that differs is kept and reported unless `--force` is given. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Planning init installs the skill"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PLN-18.1'> EmptyRepository {
                doc /* WHEN `sysml init` runs in an empty git repository THEN `.claude/skills/sysml-planning/SKILL.md` exists at its root */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Planning init installs the skill: Empty repository"; }
            }
            requirement <'PLN-18.2'> SkillEditedByHand {
                doc /* WHEN the skill file differs and `sysml planning init` runs without `--force` THEN the file is unchanged and the answer says it differs */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Planning init installs the skill: Skill edited by hand"; }
            }
            requirement <'PLN-18.3'> ProjectInAFolderOfARepository {
                doc /* WHEN `sysml init` runs in a folder below the root of a git repository THEN the skill is written at the root of that repository and nothing is written below the project folder */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Planning init installs the skill: Project in a folder of a repository"; }
            }
            requirement <'PLN-18.4'> PersonalCopyOfTheSkill {
                doc /* WHEN `~/.claude/skills/sysml-planning/SKILL.md` differs from the skill of this version THEN the skill of the project is written, the personal copy is not changed, and the answer says that the personal copy is used instead */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/planning/spec.md"; title = "Planning init installs the skill: Personal copy of the skill"; }
            }
        }
    }
    satisfy PlanningCapability::PlanningLibrary by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::StatusOfTheWorkOnAnElement by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::AProposalEditsTheModelItself by McpServerStructure::AgentGuides;
    satisfy PlanningCapability::AProposalEditsTheModelItself by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::ChangeInOnePullRequest by McpServerStructure::AgentGuides;
    satisfy PlanningCapability::ChangeInSeveralPullRequests by McpServerStructure::AgentGuides;
    satisfy PlanningCapability::OpenRequirementsNameTheirIssue by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::ArchitectureDecisionRecords by McpServerStructure::AgentGuides;
    satisfy PlanningCapability::ArchitectureDecisionRecords by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::ErrorsInDecisionRecords by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::ScenariosAreVerificationCases by ExtensionHostStructure::RequirementsModel;
    satisfy PlanningCapability::ScenariosAreVerificationCases by RustCoreEditStructure::RequirementsTools;
    satisfy PlanningCapability::EvidenceForDone by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::ErrorsInTheWordsOfPlanning by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::OpenWork by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::ReleasedToolForPlanning by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::ReleasedToolForPlanning by BuildReleaseStructure::Workflows;
    satisfy PlanningCapability::ArtifactsThatAreNotSysML by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::ArtifactsThatAreNotSysML by ExtensionHostStructure::RequirementsModel;
    satisfy PlanningCapability::ArtifactsStandBesideTheSysMLThatUsesThem by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::ErrorsInArtifacts by BuildReleaseStructure::PlanningScript;
    satisfy PlanningCapability::PlanningInitInstallsTheSkill by CliStructure::SkillsInstall;
    satisfy PlanningCapability::PlanningInitInstallsTheSkill by CliStructure::ManifestCommands;
    // derived from 13 of 17 requirements (leaves of BuildRelease satisfy them); not a judgement of its own
    satisfy PlanningCapability by BuildReleaseStructure::BuildRelease;
    // derived from 4 of 17 requirements (leaves of McpServer satisfy them); not a judgement of its own
    satisfy PlanningCapability by McpServerStructure::McpServer;
}

_Exported from package `ReqPlanning` on 2026-12-24T15:30:18Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PLN | PlanningCapability | BuildRelease; McpServer |  |  | no verification |
| 1.1 | PLN-01 | PlanningLibrary | PlanningScript |  |  | no verification |
| 1.1.1 | PLN-01.1 | OwnRequirementType | PlanningScript (via PLN-01 PlanningLibrary) |  |  | no verification |
| 1.2 | PLN-02 | StatusOfTheWorkOnAnElement | PlanningScript |  |  | no verification |
| 1.2.1 | PLN-02.1 | PlannedRequirement | PlanningScript (via PLN-02 StatusOfTheWorkOnAnElement) |  |  | no verification |
| 1.2.2 | PLN-02.2 | NewScenarioOfARequirementInForce | PlanningScript (via PLN-02 StatusOfTheWorkOnAnElement) |  |  | no verification |
| 1.2.3 | PLN-02.3 | RequirementFromBefore | PlanningScript (via PLN-02 StatusOfTheWorkOnAnElement) |  |  | no verification |
| 1.3 | PLN-03 | AProposalEditsTheModelItself | AgentGuides; PlanningScript |  |  | no verification |
| 1.3.1 | PLN-03.1 | ChangedText | AgentGuides (via PLN-03 AProposalEditsTheModelItself); PlanningScript (via PLN-03 AProposalEditsTheModelItself) |  |  | no verification |
| 1.3.2 | PLN-03.2 | ItBecomesTrue | AgentGuides (via PLN-03 AProposalEditsTheModelItself); PlanningScript (via PLN-03 AProposalEditsTheModelItself) |  |  | no verification |
| 1.3.3 | PLN-03.3 | RemovedRequirement | AgentGuides (via PLN-03 AProposalEditsTheModelItself); PlanningScript (via PLN-03 AProposalEditsTheModelItself) |  |  | no verification |
| 1.3.4 | PLN-03.4 | WhatChangedInAVersion | AgentGuides (via PLN-03 AProposalEditsTheModelItself); PlanningScript (via PLN-03 AProposalEditsTheModelItself) |  |  | no verification |
| 1.4 | PLN-04 | ChangeInOnePullRequest | AgentGuides |  |  | no verification |
| 1.4.1 | PLN-04.1 | SmallChange | AgentGuides (via PLN-04 ChangeInOnePullRequest) |  |  | no verification |
| 1.4.2 | PLN-04.2 | ApprovalFirst | AgentGuides (via PLN-04 ChangeInOnePullRequest) |  |  | no verification |
| 1.5 | PLN-05 | ChangeInSeveralPullRequests | AgentGuides |  |  | no verification |
| 1.5.1 | PLN-05.1 | AcceptedProposal | AgentGuides (via PLN-05 ChangeInSeveralPullRequests) |  |  | no verification |
| 1.5.2 | PLN-05.2 | NotWanted | AgentGuides (via PLN-05 ChangeInSeveralPullRequests) |  |  | no verification |
| 1.5.3 | PLN-05.3 | DroppedAfterAcceptance | AgentGuides (via PLN-05 ChangeInSeveralPullRequests) |  |  | no verification |
| 1.6 | PLN-06 | OpenRequirementsNameTheirIssue | PlanningScript |  |  | no verification |
| 1.6.1 | PLN-06.1 | NobodyDeliversIt | PlanningScript (via PLN-06 OpenRequirementsNameTheirIssue) |  |  | no verification |
| 1.6.2 | PLN-06.2 | OneStepIsLeft | PlanningScript (via PLN-06 OpenRequirementsNameTheirIssue) |  |  | no verification |
| 1.6.3 | PLN-06.3 | OneRequirementLacksItsTest | PlanningScript (via PLN-06 OpenRequirementsNameTheirIssue) |  |  | no verification |
| 1.6.4 | PLN-06.4 | ReleaseWithOpenWork | PlanningScript (via PLN-06 OpenRequirementsNameTheirIssue) |  |  | no verification |
| 1.7 | PLN-07 | ArchitectureDecisionRecords | AgentGuides; PlanningScript |  |  | no verification |
| 1.7.1 | PLN-07.1 | OriginalIntentOfAChange | AgentGuides (via PLN-07 ArchitectureDecisionRecords); PlanningScript (via PLN-07 ArchitectureDecisionRecords) |  |  | no verification |
| 1.7.2 | PLN-07.2 | DecisionReplaced | AgentGuides (via PLN-07 ArchitectureDecisionRecords); PlanningScript (via PLN-07 ArchitectureDecisionRecords) |  |  | no verification |
| 1.7.3 | PLN-07.3 | SmallChange | AgentGuides (via PLN-07 ArchitectureDecisionRecords); PlanningScript (via PLN-07 ArchitectureDecisionRecords) |  |  | no verification |
| 1.7.4 | PLN-07.4 | DecidedByAnAgent | AgentGuides (via PLN-07 ArchitectureDecisionRecords); PlanningScript (via PLN-07 ArchitectureDecisionRecords) |  |  | no verification |
| 1.8 | PLN-08 | ErrorsInDecisionRecords | PlanningScript |  |  | no verification |
| 1.8.1 | PLN-08.1 | TwoBranchesTakeTheSameNumber | PlanningScript (via PLN-08 ErrorsInDecisionRecords) |  |  | no verification |
| 1.8.2 | PLN-08.2 | WrongNumber | PlanningScript (via PLN-08 ErrorsInDecisionRecords) |  |  | no verification |
| 1.9 | PLN-09 | ScenariosAreVerificationCases | RequirementsModel; RequirementsTools |  |  | no verification |
| 1.9.1 | PLN-09.1 | PlannedScenario | RequirementsModel (via PLN-09 ScenariosAreVerificationCases); RequirementsTools (via PLN-09 ScenariosAreVerificationCases) |  |  | no verification |
| 1.9.2 | PLN-09.2 | NotAnAutomaticTest | RequirementsModel (via PLN-09 ScenariosAreVerificationCases); RequirementsTools (via PLN-09 ScenariosAreVerificationCases) |  |  | no verification |
| 1.10 | PLN-10 | EvidenceForDone | PlanningScript |  |  | no verification |
| 1.10.1 | PLN-10.1 | DoneWithoutATest | PlanningScript (via PLN-10 EvidenceForDone) |  |  | no verification |
| 1.10.2 | PLN-10.2 | TestDoesNotExist | PlanningScript (via PLN-10 EvidenceForDone) |  |  | no verification |
| 1.10.3 | PLN-10.3 | StatusLeftOut | PlanningScript (via PLN-10 EvidenceForDone) |  |  | no verification |
| 1.11 | PLN-11 | ErrorsInTheWordsOfPlanning | PlanningScript |  |  | no verification |
| 1.11.1 | PLN-11.1 | MisspelledWord | PlanningScript (via PLN-11 ErrorsInTheWordsOfPlanning) |  |  | no verification |
| 1.12 | PLN-12 | OpenWork | PlanningScript |  |  | no verification |
| 1.12.1 | PLN-12.1 | WhatIsNotBuiltYet | PlanningScript (via PLN-12 OpenWork) |  |  | no verification |
| 1.13 | PLN-13 | ReleasedToolForPlanning | PlanningScript; Workflows |  |  | no verification |
| 1.13.1 | PLN-13.1 | BugInTheVersionBeingBuilt | PlanningScript (via PLN-13 ReleasedToolForPlanning); Workflows (via PLN-13 ReleasedToolForPlanning) |  |  | no verification |
| 1.13.2 | PLN-13.2 | NothingWritten | PlanningScript (via PLN-13 ReleasedToolForPlanning); Workflows (via PLN-13 ReleasedToolForPlanning) |  |  | no verification |
| 1.14 | PLN-14 | OneSkillForChangesInTheModel | BuildRelease (via PLN PlanningCapability); McpServer (via PLN PlanningCapability) |  |  | no verification |
| 1.14.1 | PLN-14.1 | AgentPlansAChange | BuildRelease (via PLN PlanningCapability); McpServer (via PLN PlanningCapability) |  |  | no verification |
| 1.15 | PLN-15 | ArtifactsThatAreNotSysML | PlanningScript; RequirementsModel |  |  | no verification |
| 1.15.1 | PLN-15.1 | JSONSchemaOfAnAnswer | PlanningScript (via PLN-15 ArtifactsThatAreNotSysML); RequirementsModel (via PLN-15 ArtifactsThatAreNotSysML) |  |  | no verification |
| 1.15.2 | PLN-15.2 | MockupForApproval | PlanningScript (via PLN-15 ArtifactsThatAreNotSysML); RequirementsModel (via PLN-15 ArtifactsThatAreNotSysML) |  |  | no verification |
| 1.15.3 | PLN-15.3 | MockupAndRequirementDiffer | PlanningScript (via PLN-15 ArtifactsThatAreNotSysML); RequirementsModel (via PLN-15 ArtifactsThatAreNotSysML) |  |  | no verification |
| 1.15.4 | PLN-15.4 | SchemaInForceChanges | PlanningScript (via PLN-15 ArtifactsThatAreNotSysML); RequirementsModel (via PLN-15 ArtifactsThatAreNotSysML) |  |  | no verification |
| 1.15.5 | PLN-15.5 | NothingPointsToItAnyMore | PlanningScript (via PLN-15 ArtifactsThatAreNotSysML); RequirementsModel (via PLN-15 ArtifactsThatAreNotSysML) |  |  | no verification |
| 1.16 | PLN-16 | ArtifactsStandBesideTheSysMLThatUsesThem | PlanningScript |  |  | no verification |
| 1.16.1 | PLN-16.1 | PlaceOfAFile | PlanningScript (via PLN-16 ArtifactsStandBesideTheSysMLThatUsesThem) |  |  | no verification |
| 1.16.2 | PLN-16.2 | SchemaThatCodeReads | PlanningScript (via PLN-16 ArtifactsStandBesideTheSysMLThatUsesThem) |  |  | no verification |
| 1.17 | PLN-17 | ErrorsInArtifacts | PlanningScript |  |  | no verification |
| 1.17.1 | PLN-17.1 | RenamedFile | PlanningScript (via PLN-17 ErrorsInArtifacts) |  |  | no verification |
| 1.17.2 | PLN-17.2 | ApprovedDesignChanged | PlanningScript (via PLN-17 ErrorsInArtifacts) |  |  | no verification |
| 1.17.3 | PLN-17.3 | ApprovedAgain | PlanningScript (via PLN-17 ErrorsInArtifacts) |  |  | no verification |
| 1.18 | PLN-18 | PlanningInitInstallsTheSkill | SkillsInstall; ManifestCommands |  |  | no verification |
| 1.18.1 | PLN-18.1 | EmptyRepository | SkillsInstall (via PLN-18 PlanningInitInstallsTheSkill); ManifestCommands (via PLN-18 PlanningInitInstallsTheSkill) |  |  | no verification |
| 1.18.2 | PLN-18.2 | SkillEditedByHand | SkillsInstall (via PLN-18 PlanningInitInstallsTheSkill); ManifestCommands (via PLN-18 PlanningInitInstallsTheSkill) |  |  | no verification |
| 1.18.3 | PLN-18.3 | ProjectInAFolderOfARepository | SkillsInstall (via PLN-18 PlanningInitInstallsTheSkill); ManifestCommands (via PLN-18 PlanningInitInstallsTheSkill) |  |  | no verification |
| 1.18.4 | PLN-18.4 | PersonalCopyOfTheSkill | SkillsInstall (via PLN-18 PlanningInitInstallsTheSkill); ManifestCommands (via PLN-18 PlanningInitInstallsTheSkill) |  |  | no verification |

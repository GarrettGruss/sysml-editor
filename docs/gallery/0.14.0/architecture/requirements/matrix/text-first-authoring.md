_Exported from package `ReqTextFirstAuthoring` on 2026-12-23T21:39:37Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | TFA | TextFirstAuthoringCapability | RustCore; Cli; ExtensionHost; McpServer |  |  | no verification |
| 1.1 | TFA-01 | TextFirstForNewContent | SkillsInstall; ToolDispatch; AgentGuides |  |  | no verification |
| 1.1.1 | TFA-01.1 | NewPackage | SkillsInstall (via TFA-01 TextFirstForNewContent); ToolDispatch (via TFA-01 TextFirstForNewContent); AgentGuides (via TFA-01 TextFirstForNewContent) |  |  | no verification |
| 1.2 | TFA-02 | TransactionalApply | BatchApply; ModelVerbs |  |  | no verification |
| 1.2.1 | TFA-02.1 | FailureRollsBack | BatchApply (via TFA-02 TransactionalApply); ModelVerbs (via TFA-02 TransactionalApply) |  |  | no verification |
| 1.3 | TFA-03 | RenameInText | CheckReport; ElementIds |  |  | no verification |
| 1.3.1 | TFA-03.1 | ProbableRename | CheckReport (via TFA-03 RenameInText); ElementIds (via TFA-03 RenameInText) |  |  | no verification |
| 1.4 | TFA-04 | ReloadOnDiskChange | EditRequests; Activation |  |  | no verification |
| 1.4.1 | TFA-04.1 | AgentWritesAFile | EditRequests (via TFA-04 ReloadOnDiskChange); Activation (via TFA-04 ReloadOnDiskChange) |  |  | no verification |
| 1.5 | TFA-05 | DiskChangeNoticesDoNotDisturb | EditRequests; AgentTools |  |  | no verification |
| 1.5.1 | TFA-05.1 | ManyFilesChangeAtOnce | EditRequests (via TFA-05 DiskChangeNoticesDoNotDisturb); AgentTools (via TFA-05 DiskChangeNoticesDoNotDisturb) |  |  | no verification |

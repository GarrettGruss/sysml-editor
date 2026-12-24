_Exported from package `ReqDodafDocument` on 2026-12-24T15:25:16Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | DDC | DodafDocumentCapability | ExtensionHost; RustCore; Cli; McpServer |  |  | no verification |
| 1.1 | DDC-01 | GenerateADocument | DodafGenerate; DodafTools |  |  | no verification |
| 1.1.1 | DDC-01.1 | FullDocument | DodafGenerate (via DDC-01 GenerateADocument); DodafTools (via DDC-01 GenerateADocument) |  |  | no verification |
| 1.2 | DDC-02 | DiagramsAreCreatedOnDemand | DodafTools; DodafGenerate |  |  | no verification |
| 1.2.1 | DDC-02.1 | ExistingLayoutKept | DodafTools (via DDC-02 DiagramsAreCreatedOnDemand); DodafGenerate (via DDC-02 DiagramsAreCreatedOnDemand) |  |  | no verification |
| 1.3 | DDC-03 | RefreshOfExistingDiagrams | DodafGenerate; DodafTools |  |  | no verification |
| 1.3.1 | DDC-03.1 | ModelChanged | DodafGenerate (via DDC-03 RefreshOfExistingDiagrams); DodafTools (via DDC-03 RefreshOfExistingDiagrams) |  |  | no verification |
| 1.4 | DDC-04 | NeverWritesTheModel | DodafGenerate; DodafTools |  |  | no verification |
| 1.4.1 | DDC-04.1 | EmptyView | DodafGenerate (via DDC-04 NeverWritesTheModel); DodafTools (via DDC-04 NeverWritesTheModel) |  |  | no verification |
| 1.5 | DDC-05 | AgentSkill | SkillsInstall; AgentGuides |  |  | no verification |
| 1.5.1 | DDC-05.1 | SkillInstalled | SkillsInstall (via DDC-05 AgentSkill); AgentGuides (via DDC-05 AgentSkill) |  |  | no verification |

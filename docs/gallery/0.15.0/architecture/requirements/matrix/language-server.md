_Exported from package `ReqLanguageServer` on 2026-12-24T15:27:18Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | LSP | LanguageServerCapability | RustCore; LanguageServer; BuildRelease; Cli; ExtensionHost |  |  | no verification |
| 1.1 | LSP-01 | LanguageServerProcess | ServerLink; ServerCommands |  |  | no verification |
| 1.1.1 | LSP-01.1 | Start | ServerLink (via LSP-01 LanguageServerProcess); ServerCommands (via LSP-01 LanguageServerProcess) |  |  | no verification |
| 1.1.2 | LSP-01.2 | CrashRecovery | ServerLink (via LSP-01 LanguageServerProcess); ServerCommands (via LSP-01 LanguageServerProcess) |  |  | no verification |
| 1.1.3 | LSP-01.3 | RepeatedCrash | ServerLink (via LSP-01 LanguageServerProcess); ServerCommands (via LSP-01 LanguageServerProcess) |  |  | no verification |
| 1.2 | LSP-02 | LanguageFeaturesOverLSP | ServerLoop; Assist; Navigation; FormatService |  |  | no verification |
| 1.2.1 | LSP-02.1 | UnsavedText | ServerLoop (via LSP-02 LanguageFeaturesOverLSP); Assist (via LSP-02 LanguageFeaturesOverLSP); Navigation (via LSP-02 LanguageFeaturesOverLSP); FormatService (via LSP-02 LanguageFeaturesOverLSP) |  |  | no verification |
| 1.2.2 | LSP-02.2 | GoToDefinition | ServerLoop (via LSP-02 LanguageFeaturesOverLSP); Assist (via LSP-02 LanguageFeaturesOverLSP); Navigation (via LSP-02 LanguageFeaturesOverLSP); FormatService (via LSP-02 LanguageFeaturesOverLSP) |  |  | no verification |
| 1.2.3 | LSP-02.3 | Rename | ServerLoop (via LSP-02 LanguageFeaturesOverLSP); Assist (via LSP-02 LanguageFeaturesOverLSP); Navigation (via LSP-02 LanguageFeaturesOverLSP); FormatService (via LSP-02 LanguageFeaturesOverLSP) |  |  | no verification |
| 1.3 | LSP-03 | CustomModelRequests | ServerLoop; PlanService; ModelApi |  |  | no verification |
| 1.3.1 | LSP-03.1 | Tree | ServerLoop (via LSP-03 CustomModelRequests); PlanService (via LSP-03 CustomModelRequests); ModelApi (via LSP-03 CustomModelRequests) |  |  | no verification |
| 1.3.2 | LSP-03.2 | ChangeNotification | ServerLoop (via LSP-03 CustomModelRequests); PlanService (via LSP-03 CustomModelRequests); ModelApi (via LSP-03 CustomModelRequests) |  |  | no verification |
| 1.4 | LSP-04 | EditPlannerReturnsTextEdits | PlanService; PlanCore |  |  | no verification |
| 1.4.1 | LSP-04.1 | ValidIntent | PlanService (via LSP-04 EditPlannerReturnsTextEdits); PlanCore (via LSP-04 EditPlannerReturnsTextEdits) |  |  | no verification |
| 1.4.2 | LSP-04.2 | StaleDocument | PlanService (via LSP-04 EditPlannerReturnsTextEdits); PlanCore (via LSP-04 EditPlannerReturnsTextEdits) |  |  | no verification |
| 1.4.3 | LSP-04.3 | InvalidResult | PlanService (via LSP-04 EditPlannerReturnsTextEdits); PlanCore (via LSP-04 EditPlannerReturnsTextEdits) |  |  | no verification |
| 1.5 | LSP-05 | StableElementIDs | ElementIds; ProjectState |  |  | no verification |
| 1.5.1 | LSP-05.1 | RenameKeepsID | ElementIds (via LSP-05 StableElementIDs); ProjectState (via LSP-05 StableElementIDs) |  |  | no verification |
| 1.5.2 | LSP-05.2 | OutsideEdit | ElementIds (via LSP-05 StableElementIDs); ProjectState (via LSP-05 StableElementIDs) |  |  | no verification |
| 1.5.3 | LSP-05.3 | MissingSidecar | ElementIds (via LSP-05 StableElementIDs); ProjectState (via LSP-05 StableElementIDs) |  |  | no verification |
| 1.5.4 | LSP-05.4 | BranchesThatEditOnePackage | ElementIds (via LSP-05 StableElementIDs); ProjectState (via LSP-05 StableElementIDs) |  |  | no verification |
| 1.5.5 | LSP-05.5 | LocalHashFile | ElementIds (via LSP-05 StableElementIDs); ProjectState (via LSP-05 StableElementIDs) |  |  | no verification |
| 1.6 | LSP-06 | ParserConformance | Parser; ParserGate |  |  | no verification |
| 1.6.1 | LSP-06.1 | Gate | Parser (via LSP-06 ParserConformance); ParserGate (via LSP-06 ParserConformance) |  |  | no verification |
| 1.7 | LSP-07 | PerformanceBudget | WorkspaceIndex; LibrarySnapshot |  |  | no verification |
| 1.7.1 | LSP-07.1 | WarmStart | WorkspaceIndex (via LSP-07 PerformanceBudget); LibrarySnapshot (via LSP-07 PerformanceBudget) |  |  | no verification |
| 1.7.2 | LSP-07.2 | LibrarySnapshot | WorkspaceIndex (via LSP-07 PerformanceBudget); LibrarySnapshot (via LSP-07 PerformanceBudget) |  |  | no verification |
| 1.8 | LSP-08 | Distribution | Bundling; ServerLink |  |  | no verification |
| 1.8.1 | LSP-08.1 | WSL | Bundling (via LSP-08 Distribution); ServerLink (via LSP-08 Distribution) |  |  | no verification |
| 1.8.2 | LSP-08.2 | VersionMismatch | Bundling (via LSP-08 Distribution); ServerLink (via LSP-08 Distribution) |  |  | no verification |
| 1.9 | LSP-09 | DiscoveryRecord | HeadlessAccess; ServerCommands |  |  | no verification |
| 1.9.1 | LSP-09.1 | RecordFields | HeadlessAccess (via LSP-09 DiscoveryRecord); ServerCommands (via LSP-09 DiscoveryRecord) |  |  | no verification |
| 1.9.2 | LSP-09.2 | DeadProcess | HeadlessAccess (via LSP-09 DiscoveryRecord); ServerCommands (via LSP-09 DiscoveryRecord) |  |  | no verification |
| 1.9.3 | LSP-09.3 | TwoServers | HeadlessAccess (via LSP-09 DiscoveryRecord); ServerCommands (via LSP-09 DiscoveryRecord) |  |  | no verification |

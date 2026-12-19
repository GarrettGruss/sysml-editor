| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | LS | languageServerCapability | serverSupervisor (via children); lspRouter (via children); editorAssist (via children); modelNavigator (via children); modelQueryApi (via children); planService (via children); toolDispatcher (via children); planClient (via children); planEngine (via children); idSidecarStore (via children); idReconciler (via children); liveIdTable (via children); inspectCommands (via children); rustParserGate (via children); syntaxTreeParser (via children); incrementalEngine (via children); librarySnapshot (via children); targetPackager (via children); releaseBuild (via children); serverDiscovery (via children); socketListener (via children) [9 of 9 child requirements] |  |  | no verification |  |
| 1.1 | LS-01 | languageServerProcess | serverSupervisor; lspRouter |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | LS-01.1 | startCase | serverSupervisor (via LS-01 languageServerProcess); lspRouter (via LS-01 languageServerProcess) |  |  | no verification | SpecStatus::implemented |
| 1.1.2 | LS-01.2 | crashRecovery | serverSupervisor (via LS-01 languageServerProcess); lspRouter (via LS-01 languageServerProcess) |  |  | no verification | SpecStatus::implemented |
| 1.1.3 | LS-01.3 | repeatedCrash | serverSupervisor (via LS-01 languageServerProcess); lspRouter (via LS-01 languageServerProcess) |  |  | no verification | SpecStatus::implemented |
| 1.2 | LS-02 | languageFeaturesOverLSP | lspRouter; editorAssist; modelNavigator |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | LS-02.1 | unsavedText | lspRouter (via LS-02 languageFeaturesOverLSP); editorAssist (via LS-02 languageFeaturesOverLSP); modelNavigator (via LS-02 languageFeaturesOverLSP) |  |  | no verification | SpecStatus::implemented |
| 1.2.2 | LS-02.2 | goToDefinition | lspRouter (via LS-02 languageFeaturesOverLSP); editorAssist (via LS-02 languageFeaturesOverLSP); modelNavigator (via LS-02 languageFeaturesOverLSP) |  |  | no verification | SpecStatus::implemented |
| 1.2.3 | LS-02.3 | rename | lspRouter (via LS-02 languageFeaturesOverLSP); editorAssist (via LS-02 languageFeaturesOverLSP); modelNavigator (via LS-02 languageFeaturesOverLSP) |  |  | no verification | SpecStatus::implemented |
| 1.3 | LS-03 | customModelRequests | lspRouter; modelQueryApi; planService; toolDispatcher |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | LS-03.1 | tree | lspRouter (via LS-03 customModelRequests); modelQueryApi (via LS-03 customModelRequests); planService (via LS-03 customModelRequests); toolDispatcher (via LS-03 customModelRequests) |  |  | no verification | SpecStatus::implemented |
| 1.3.2 | LS-03.2 | changeNotification | lspRouter (via LS-03 customModelRequests); modelQueryApi (via LS-03 customModelRequests); planService (via LS-03 customModelRequests); toolDispatcher (via LS-03 customModelRequests) |  |  | no verification | SpecStatus::implemented |
| 1.4 | LS-04 | editPlannerReturnsTextEdits | planService; planClient; planEngine |  |  | no verification | SpecStatus::implemented |
| 1.4.1 | LS-04.1 | validIntent | planService (via LS-04 editPlannerReturnsTextEdits); planClient (via LS-04 editPlannerReturnsTextEdits); planEngine (via LS-04 editPlannerReturnsTextEdits) |  |  | no verification | SpecStatus::implemented |
| 1.4.2 | LS-04.2 | staleDocument | planService (via LS-04 editPlannerReturnsTextEdits); planClient (via LS-04 editPlannerReturnsTextEdits); planEngine (via LS-04 editPlannerReturnsTextEdits) |  |  | no verification | SpecStatus::implemented |
| 1.4.3 | LS-04.3 | invalidResult | planService (via LS-04 editPlannerReturnsTextEdits); planClient (via LS-04 editPlannerReturnsTextEdits); planEngine (via LS-04 editPlannerReturnsTextEdits) |  |  | no verification | SpecStatus::implemented |
| 1.5 | LS-05 | stableElementIDs | idSidecarStore; idReconciler; liveIdTable; inspectCommands |  |  | no verification | SpecStatus::implemented |
| 1.5.1 | LS-05.1 | renameKeepsID | idSidecarStore (via LS-05 stableElementIDs); idReconciler (via LS-05 stableElementIDs); liveIdTable (via LS-05 stableElementIDs); inspectCommands (via LS-05 stableElementIDs) |  |  | no verification | SpecStatus::implemented |
| 1.5.2 | LS-05.2 | outsideEdit | idSidecarStore (via LS-05 stableElementIDs); idReconciler (via LS-05 stableElementIDs); liveIdTable (via LS-05 stableElementIDs); inspectCommands (via LS-05 stableElementIDs) |  |  | no verification | SpecStatus::implemented |
| 1.5.3 | LS-05.3 | missingSidecar | idSidecarStore (via LS-05 stableElementIDs); idReconciler (via LS-05 stableElementIDs); liveIdTable (via LS-05 stableElementIDs); inspectCommands (via LS-05 stableElementIDs) |  |  | no verification | SpecStatus::implemented |
| 1.6 | LS-06 | parserConformance | rustParserGate; syntaxTreeParser |  |  | no verification | SpecStatus::implemented |
| 1.6.1 | LS-06.1 | gate | rustParserGate (via LS-06 parserConformance); syntaxTreeParser (via LS-06 parserConformance) |  |  | no verification | SpecStatus::implemented |
| 1.7 | LS-07 | performanceBudget | incrementalEngine; librarySnapshot; lspRouter |  |  | no verification | SpecStatus::implemented |
| 1.7.1 | LS-07.1 | warmStart | incrementalEngine (via LS-07 performanceBudget); librarySnapshot (via LS-07 performanceBudget); lspRouter (via LS-07 performanceBudget) |  |  | no verification | SpecStatus::implemented |
| 1.7.2 | LS-07.2 | librarySnapshot | incrementalEngine (via LS-07 performanceBudget); librarySnapshot (via LS-07 performanceBudget); lspRouter (via LS-07 performanceBudget) |  |  | no verification | SpecStatus::implemented |
| 1.8 | LS-08 | distribution | targetPackager; releaseBuild; serverSupervisor |  |  | no verification | SpecStatus::implemented |
| 1.8.1 | LS-08.1 | wsl | targetPackager (via LS-08 distribution); releaseBuild (via LS-08 distribution); serverSupervisor (via LS-08 distribution) |  |  | no verification | SpecStatus::implemented |
| 1.8.2 | LS-08.2 | versionMismatch | targetPackager (via LS-08 distribution); releaseBuild (via LS-08 distribution); serverSupervisor (via LS-08 distribution) |  |  | no verification | SpecStatus::implemented |
| 1.9 | LS-09 | discoveryRecord | serverDiscovery; socketListener |  |  | no verification | SpecStatus::implemented |
| 1.9.1 | LS-09.1 | recordFields | serverDiscovery (via LS-09 discoveryRecord); socketListener (via LS-09 discoveryRecord) |  |  | no verification | SpecStatus::implemented |
| 1.9.2 | LS-09.2 | deadProcess | serverDiscovery (via LS-09 discoveryRecord); socketListener (via LS-09 discoveryRecord) |  |  | no verification | SpecStatus::implemented |
| 1.9.3 | LS-09.3 | twoServers | serverDiscovery (via LS-09 discoveryRecord); socketListener (via LS-09 discoveryRecord) |  |  | no verification | SpecStatus::implemented |


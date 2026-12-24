_Exported from package `ReqPhysicalModel` on 2026-12-24T15:29:48Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PHM | PhysicalModelCapability | SysmlPhysical; Cli |  |  | no verification |
| 1.1 | PHM-01 | GeneratedPhysicalModel | SourceExtraction; PhysicalRun |  |  | no verification |
| 1.1.1 | PHM-01.1 | ExtractAModule | SourceExtraction (via PHM-01 GeneratedPhysicalModel); PhysicalRun (via PHM-01 GeneratedPhysicalModel) |  |  | no verification |
| 1.1.2 | PHM-01.2 | RegenerationIsStable | SourceExtraction (via PHM-01 GeneratedPhysicalModel); PhysicalRun (via PHM-01 GeneratedPhysicalModel) |  |  | no verification |
| 1.2 | PHM-02 | StableIDsAcrossMovesAndRenames | PhysicalIds |  |  | no verification |
| 1.2.1 | PHM-02.1 | RenamedFunction | PhysicalIds (via PHM-02 StableIDsAcrossMovesAndRenames) |  |  | no verification |
| 1.2.2 | PHM-02.2 | RenameOrMoveWithAStaleHash | PhysicalIds (via PHM-02 StableIDsAcrossMovesAndRenames) |  |  | no verification |
| 1.3 | PHM-03 | StructuralDriftCheck | PhysicalRun; PhysicalCommands |  |  | no verification |
| 1.3.1 | PHM-03.1 | BodyOnlyChange | PhysicalRun (via PHM-03 StructuralDriftCheck); PhysicalCommands (via PHM-03 StructuralDriftCheck) |  |  | no verification |
| 1.3.2 | PHM-03.2 | RenamedFunction | PhysicalRun (via PHM-03 StructuralDriftCheck); PhysicalCommands (via PHM-03 StructuralDriftCheck) |  |  | no verification |
| 1.4 | PHM-04 | AllocationLink | AllocationRecords |  |  | no verification |
| 1.4.1 | PHM-04.1 | AllocationSurvivesAMove | AllocationRecords (via PHM-04 AllocationLink) |  |  | no verification |
| 1.5 | PHM-05 | DriftChecks | DriftCheck; Dispatch; PhysicalConfig |  |  | no verification |
| 1.5.1 | PHM-05.1 | UnallocatedFunction | DriftCheck (via PHM-05 DriftChecks); Dispatch (via PHM-05 DriftChecks); PhysicalConfig (via PHM-05 DriftChecks) |  |  | no verification |
| 1.5.2 | PHM-05.2 | RemovedSymbol | DriftCheck (via PHM-05 DriftChecks); Dispatch (via PHM-05 DriftChecks); PhysicalConfig (via PHM-05 DriftChecks) |  |  | no verification |
| 1.5.3 | PHM-05.3 | InfrastructureElement | DriftCheck (via PHM-05 DriftChecks); Dispatch (via PHM-05 DriftChecks); PhysicalConfig (via PHM-05 DriftChecks) |  |  | no verification |
| 1.5.4 | PHM-05.4 | HierarchicalArchitectureCheck | DriftCheck (via PHM-05 DriftChecks); Dispatch (via PHM-05 DriftChecks); PhysicalConfig (via PHM-05 DriftChecks) |  |  | no verification |
| 1.6 | PHM-06 | RustImplementationOnly | PhysicalRun; PhysicalCommands |  |  | no verification |
| 1.6.1 | PHM-06.1 | AgentTool | PhysicalRun (via PHM-06 RustImplementationOnly); PhysicalCommands (via PHM-06 RustImplementationOnly) |  |  | no verification |
| 1.7 | PHM-07 | PlannedFunctions | DriftCheck |  |  | no verification |
| 1.7.1 | PHM-07.1 | FunctionBeforeItsCode | DriftCheck (via PHM-07 PlannedFunctions) |  |  | no verification |
| 1.7.2 | PHM-07.2 | ForgottenStatus | DriftCheck (via PHM-07 PlannedFunctions) |  |  | no verification |
| 1.7.3 | PHM-07.3 | NoStatus | DriftCheck (via PHM-07 PlannedFunctions) |  |  | no verification |
| 1.8 | PHM-08 | PhysicalInit | PhysicalRun; ManifestCommands |  |  | no verification |
| 1.8.1 | PHM-08.1 | ProjectInASubfolder | PhysicalRun (via PHM-08 PhysicalInit); ManifestCommands (via PHM-08 PhysicalInit) |  |  | no verification |
| 1.8.2 | PHM-08.3 | FoldersLeftOut | PhysicalRun (via PHM-08 PhysicalInit); ManifestCommands (via PHM-08 PhysicalInit) |  |  | no verification |
| 1.8.3 | PHM-08.4 | LibraryBeforeTheFirstExtract | PhysicalRun (via PHM-08 PhysicalInit); ManifestCommands (via PHM-08 PhysicalInit) |  |  | no verification |
| 1.8.4 | PHM-08.2 | NoCode | PhysicalRun (via PHM-08 PhysicalInit); ManifestCommands (via PHM-08 PhysicalInit) |  |  | no verification |
| 1.9 | PHM-09 | PhysicalTableToComplete | PhysicalRun; PhysicalConfig |  |  | no verification |
| 1.9.1 | PHM-09.1 | EmptyFolder | PhysicalRun (via PHM-09 PhysicalTableToComplete); PhysicalConfig (via PHM-09 PhysicalTableToComplete) |  |  | no verification |
| 1.9.2 | PHM-09.2 | CodeComesLater | PhysicalRun (via PHM-09 PhysicalTableToComplete); PhysicalConfig (via PHM-09 PhysicalTableToComplete) |  |  | no verification |

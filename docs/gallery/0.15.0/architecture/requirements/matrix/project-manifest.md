_Exported from package `ReqProjectManifest` on 2026-12-24T15:30:48Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PMF | ProjectManifestCapability | Cli; RustCore |  |  | no verification |
| 1.1 | PMF-01 | ProjectManifestAndDiscovery | Scope; Manifest |  |  | no verification |
| 1.1.1 | PMF-01.1 | OpenedSubfolder | Scope (via PMF-01 ProjectManifestAndDiscovery); Manifest (via PMF-01 ProjectManifestAndDiscovery) |  |  | no verification |
| 1.1.2 | PMF-01.2 | NestedProject | Scope (via PMF-01 ProjectManifestAndDiscovery); Manifest (via PMF-01 ProjectManifestAndDiscovery) |  |  | no verification |
| 1.1.3 | PMF-01.3 | NoManifest | Scope (via PMF-01 ProjectManifestAndDiscovery); Manifest (via PMF-01 ProjectManifestAndDiscovery) |  |  | no verification |
| 1.2 | PMF-02 | ScopeSettings | Scope; Manifest |  |  | no verification |
| 1.2.1 | PMF-02.1 | UnionOfExcludes | Scope (via PMF-02 ScopeSettings); Manifest (via PMF-02 ScopeSettings) |  |  | no verification |
| 1.3 | PMF-03 | Dependencies | Scope; Manifest |  |  | no verification |
| 1.3.1 | PMF-03.1 | BundledLibrary | Scope (via PMF-03 Dependencies); Manifest (via PMF-03 Dependencies) |  |  | no verification |
| 1.3.2 | PMF-03.2 | PathDependency | Scope (via PMF-03 Dependencies); Manifest (via PMF-03 Dependencies) |  |  | no verification |
| 1.4 | PMF-04 | DependencyDiagnostics | Manifest; ManifestCommands |  |  | no verification |
| 1.4.1 | PMF-04.1 | Unresolved | Manifest (via PMF-04 DependencyDiagnostics); ManifestCommands (via PMF-04 DependencyDiagnostics) |  |  | no verification |
| 1.4.2 | PMF-04.2 | Conflict | Manifest (via PMF-04 DependencyDiagnostics); ManifestCommands (via PMF-04 DependencyDiagnostics) |  |  | no verification |
| 1.5 | PMF-05 | ProjectInitialisation | ManifestCommands |  |  | no verification |
| 1.5.1 | PMF-05.1 | NewProject | ManifestCommands (via PMF-05 ProjectInitialisation) |  |  | no verification |
| 1.5.2 | PMF-05.2 | ExistingManifest | ManifestCommands (via PMF-05 ProjectInitialisation) |  |  | no verification |
| 1.5.3 | PMF-05.3 | FromFolder | ManifestCommands (via PMF-05 ProjectInitialisation) |  |  | no verification |
| 1.6 | PMF-06 | EditingDependenciesFromTheCLI | ManifestCommands |  |  | no verification |
| 1.6.1 | PMF-06.1 | AddKeepsComments | ManifestCommands (via PMF-06 EditingDependenciesFromTheCLI) |  |  | no verification |
| 1.6.2 | PMF-06.2 | Remove | ManifestCommands (via PMF-06 EditingDependenciesFromTheCLI) |  |  | no verification |
| 1.7 | PMF-07 | LockFileAndSync | Manifest; ManifestCommands |  |  | no verification |
| 1.7.1 | PMF-07.1 | SyncWritesNoCache | Manifest (via PMF-07 LockFileAndSync); ManifestCommands (via PMF-07 LockFileAndSync) |  |  | no verification |
| 1.8 | PMF-08 | LockedAndFrozenRuns | ManifestCommands; Manifest |  |  | no verification |
| 1.8.1 | PMF-08.1 | StaleLockInCI | ManifestCommands (via PMF-08 LockedAndFrozenRuns); Manifest (via PMF-08 LockedAndFrozenRuns) |  |  | no verification |
| 1.8.2 | PMF-08.2 | ChangedContent | ManifestCommands (via PMF-08 LockedAndFrozenRuns); Manifest (via PMF-08 LockedAndFrozenRuns) |  |  | no verification |
| 1.9 | PMF-09 | DependencyTreeAndProjectCheck | ManifestCommands |  |  | no verification |
| 1.9.1 | PMF-09.1 | Tree | ManifestCommands (via PMF-09 DependencyTreeAndProjectCheck) |  |  | no verification |
| 1.10 | PMF-10 | ProjectSelectionInTheCLI | Dispatch; ManifestCommands |  |  | no verification |
| 1.10.1 | PMF-10.1 | FromASubfolder | Dispatch (via PMF-10 ProjectSelectionInTheCLI); ManifestCommands (via PMF-10 ProjectSelectionInTheCLI) |  |  | no verification |
| 1.10.2 | PMF-10.2 | Override | Dispatch (via PMF-10 ProjectSelectionInTheCLI); ManifestCommands (via PMF-10 ProjectSelectionInTheCLI) |  |  | no verification |
| 1.11 | PMF-15 | FilesNamedOnTheCommandLine | Dispatch; CheckAndFormat |  |  | no verification |
| 1.11.1 | PMF-15.1 | ProjectInASubfolder | Dispatch (via PMF-15 FilesNamedOnTheCommandLine); CheckAndFormat (via PMF-15 FilesNamedOnTheCommandLine) |  |  | no verification |
| 1.12 | PMF-11 | EditorProjectSupport | ServerLink; Activation |  |  | no verification |
| 1.12.1 | PMF-11.1 | ScopeReload | ServerLink (via PMF-11 EditorProjectSupport); Activation (via PMF-11 EditorProjectSupport) |  |  | no verification |
| 1.13 | PMF-12 | StableIdsAndDiagramsInAProject | ElementIds; ProjectState |  |  | no verification |
| 1.13.1 | PMF-12.1 | SidecarLocation | ElementIds (via PMF-12 StableIdsAndDiagramsInAProject); ProjectState (via PMF-12 StableIdsAndDiagramsInAProject) |  |  | no verification |
| 1.14 | PMF-13 | KerMLProjectInterchangeExport | Kpar; ManifestCommands |  |  | no verification |
| 1.14.1 | PMF-13.1 | Export | Kpar (via PMF-13 KerMLProjectInterchangeExport); ManifestCommands (via PMF-13 KerMLProjectInterchangeExport) |  |  | no verification |
| 1.14.2 | PMF-13.2 | DiagramsOptIn | Kpar (via PMF-13 KerMLProjectInterchangeExport); ManifestCommands (via PMF-13 KerMLProjectInterchangeExport) |  |  | no verification |
| 1.15 | PMF-14 | KerMLProjectInterchangeImport | Kpar; ManifestCommands |  |  | no verification |
| 1.15.1 | PMF-14.1 | ImportItem | Kpar (via PMF-14 KerMLProjectInterchangeImport); ManifestCommands (via PMF-14 KerMLProjectInterchangeImport) |  |  | no verification |
| 1.15.2 | PMF-14.2 | UnsupportedModelFormat | Kpar (via PMF-14 KerMLProjectInterchangeImport); ManifestCommands (via PMF-14 KerMLProjectInterchangeImport) |  |  | no verification |
| 1.16 | PMF-16 | ExtensionsSetUpAProjectAtInit | ManifestCommands |  |  | no verification |
| 1.16.1 | PMF-16.1 | RepositoryWithCode | ManifestCommands (via PMF-16 ExtensionsSetUpAProjectAtInit) |  |  | no verification |
| 1.16.2 | PMF-16.2 | UnknownExtension | ManifestCommands (via PMF-16 ExtensionsSetUpAProjectAtInit) |  |  | no verification |
| 1.17 | PMF-17 | AnInitWritesNothingUntilEveryPlanIsMade | Manifest |  |  | no verification |
| 1.17.1 | PMF-17.1 | ErrorInOnePlan | Manifest (via PMF-17 AnInitWritesNothingUntilEveryPlanIsMade) |  |  | no verification |
| 1.17.2 | PMF-17.2 | WriteFailsHalfway | Manifest (via PMF-17 AnInitWritesNothingUntilEveryPlanIsMade) |  |  | no verification |
| 1.18 | PMF-18 | AnExtensionIsSetUpInAProjectThatExists | ManifestCommands; Manifest |  |  | no verification |
| 1.18.1 | PMF-18.1 | RunAgain | ManifestCommands (via PMF-18 AnExtensionIsSetUpInAProjectThatExists); Manifest (via PMF-18 AnExtensionIsSetUpInAProjectThatExists) |  |  | no verification |
| 1.18.2 | PMF-18.2 | ManifestExists | ManifestCommands (via PMF-18 AnExtensionIsSetUpInAProjectThatExists); Manifest (via PMF-18 AnExtensionIsSetUpInAProjectThatExists) |  |  | no verification |
| 1.19 | PMF-19 | ForcedInitKeepsWhatAPersonWrote | Manifest |  |  | no verification |
| 1.19.1 | PMF-19.1 | EditedTable | Manifest (via PMF-19 ForcedInitKeepsWhatAPersonWrote) |  |  | no verification |
| 1.19.2 | PMF-19.2 | TableNobodyEdited | Manifest (via PMF-19 ForcedInitKeepsWhatAPersonWrote) |  |  | no verification |
| 1.20 | PMF-20 | CommandsOfTheExtensionsComeFromTheRegistry | Dispatch; ManifestCommands |  |  | no verification |
| 1.20.1 | PMF-20.1 | SecondExtension | Dispatch (via PMF-20 CommandsOfTheExtensionsComeFromTheRegistry); ManifestCommands (via PMF-20 CommandsOfTheExtensionsComeFromTheRegistry) |  |  | no verification |

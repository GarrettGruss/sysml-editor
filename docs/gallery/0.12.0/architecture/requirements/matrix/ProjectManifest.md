| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | PROJ | projectManifestCapability | manifestParser (via children); projectScope (via children); dependencyResolver (via children); lspRouter (via children); workspaceModel (via children); lockFileManager (via children); projectCommands (via children); argumentParser (via children); projectSupport (via children); idSidecarStore (via children); projectArchive (via children) [13 of 13 child requirements] |  |  | no verification |  |
| 1.1 | PROJ-01 | projectManifestAndDiscovery | manifestParser; projectScope; dependencyResolver; lspRouter |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | PROJ-01.1 | openedSubfolder | manifestParser (via PROJ-01 projectManifestAndDiscovery); projectScope (via PROJ-01 projectManifestAndDiscovery); dependencyResolver (via PROJ-01 projectManifestAndDiscovery); lspRouter (via PROJ-01 projectManifestAndDiscovery) |  |  | no verification | SpecStatus::implemented |
| 1.1.2 | PROJ-01.2 | nestedProject | manifestParser (via PROJ-01 projectManifestAndDiscovery); projectScope (via PROJ-01 projectManifestAndDiscovery); dependencyResolver (via PROJ-01 projectManifestAndDiscovery); lspRouter (via PROJ-01 projectManifestAndDiscovery) |  |  | no verification | SpecStatus::implemented |
| 1.1.3 | PROJ-01.3 | noManifest | manifestParser (via PROJ-01 projectManifestAndDiscovery); projectScope (via PROJ-01 projectManifestAndDiscovery); dependencyResolver (via PROJ-01 projectManifestAndDiscovery); lspRouter (via PROJ-01 projectManifestAndDiscovery) |  |  | no verification | SpecStatus::implemented |
| 1.2 | PROJ-02 | scopeSettings | projectScope; workspaceModel |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | PROJ-02.1 | unionOfExcludes | projectScope (via PROJ-02 scopeSettings); workspaceModel (via PROJ-02 scopeSettings) |  |  | no verification | SpecStatus::implemented |
| 1.3 | PROJ-03 | dependencies | manifestParser; dependencyResolver |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | PROJ-03.1 | bundledLibrary | manifestParser (via PROJ-03 dependencies); dependencyResolver (via PROJ-03 dependencies) |  |  | no verification | SpecStatus::implemented |
| 1.3.2 | PROJ-03.2 | pathDependency | manifestParser (via PROJ-03 dependencies); dependencyResolver (via PROJ-03 dependencies) |  |  | no verification | SpecStatus::implemented |
| 1.4 | PROJ-04 | dependencyDiagnostics | manifestParser; dependencyResolver; lockFileManager; lspRouter |  |  | no verification | SpecStatus::implemented |
| 1.4.1 | PROJ-04.1 | unresolved | manifestParser (via PROJ-04 dependencyDiagnostics); dependencyResolver (via PROJ-04 dependencyDiagnostics); lockFileManager (via PROJ-04 dependencyDiagnostics); lspRouter (via PROJ-04 dependencyDiagnostics) |  |  | no verification | SpecStatus::implemented |
| 1.4.2 | PROJ-04.2 | conflict | manifestParser (via PROJ-04 dependencyDiagnostics); dependencyResolver (via PROJ-04 dependencyDiagnostics); lockFileManager (via PROJ-04 dependencyDiagnostics); lspRouter (via PROJ-04 dependencyDiagnostics) |  |  | no verification | SpecStatus::implemented |
| 1.5 | PROJ-05 | projectInitialisation | projectCommands |  |  | no verification | SpecStatus::implemented |
| 1.5.1 | PROJ-05.1 | newProject | projectCommands (via PROJ-05 projectInitialisation) |  |  | no verification | SpecStatus::implemented |
| 1.5.2 | PROJ-05.2 | existingManifest | projectCommands (via PROJ-05 projectInitialisation) |  |  | no verification | SpecStatus::implemented |
| 1.5.3 | PROJ-05.3 | fromFolder | projectCommands (via PROJ-05 projectInitialisation) |  |  | no verification | SpecStatus::implemented |
| 1.6 | PROJ-06 | editingDependenciesFromTheCLI | projectCommands; lockFileManager |  |  | no verification | SpecStatus::implemented |
| 1.6.1 | PROJ-06.1 | addKeepsComments | projectCommands (via PROJ-06 editingDependenciesFromTheCLI); lockFileManager (via PROJ-06 editingDependenciesFromTheCLI) |  |  | no verification | SpecStatus::implemented |
| 1.6.2 | PROJ-06.2 | remove | projectCommands (via PROJ-06 editingDependenciesFromTheCLI); lockFileManager (via PROJ-06 editingDependenciesFromTheCLI) |  |  | no verification | SpecStatus::implemented |
| 1.7 | PROJ-07 | lockFileAndSync | lockFileManager; projectCommands |  |  | no verification | SpecStatus::implemented |
| 1.7.1 | PROJ-07.1 | staleLockInCI | lockFileManager (via PROJ-07 lockFileAndSync); projectCommands (via PROJ-07 lockFileAndSync) |  |  | no verification | SpecStatus::implemented |
| 1.7.2 | PROJ-07.2 | syncWritesNoCache | lockFileManager (via PROJ-07 lockFileAndSync); projectCommands (via PROJ-07 lockFileAndSync) |  |  | no verification | SpecStatus::implemented |
| 1.7.3 | PROJ-07.3 | changedContent | lockFileManager (via PROJ-07 lockFileAndSync); projectCommands (via PROJ-07 lockFileAndSync) |  |  | no verification | SpecStatus::implemented |
| 1.8 | PROJ-08 | dependencyTreeAndProjectCheck | projectCommands; dependencyResolver |  |  | no verification | SpecStatus::implemented |
| 1.8.1 | PROJ-08.1 | tree | projectCommands (via PROJ-08 dependencyTreeAndProjectCheck); dependencyResolver (via PROJ-08 dependencyTreeAndProjectCheck) |  |  | no verification | SpecStatus::implemented |
| 1.9 | PROJ-09 | projectSelectionInTheCLI | argumentParser; projectCommands; projectScope |  |  | no verification | SpecStatus::implemented |
| 1.9.1 | PROJ-09.1 | fromASubfolder | argumentParser (via PROJ-09 projectSelectionInTheCLI); projectCommands (via PROJ-09 projectSelectionInTheCLI); projectScope (via PROJ-09 projectSelectionInTheCLI) |  |  | no verification | SpecStatus::implemented |
| 1.9.2 | PROJ-09.2 | override | argumentParser (via PROJ-09 projectSelectionInTheCLI); projectCommands (via PROJ-09 projectSelectionInTheCLI); projectScope (via PROJ-09 projectSelectionInTheCLI) |  |  | no verification | SpecStatus::implemented |
| 1.10 | PROJ-10 | editorProjectSupport | projectSupport; lspRouter |  |  | no verification | SpecStatus::implemented |
| 1.10.1 | PROJ-10.1 | scopeReload | projectSupport (via PROJ-10 editorProjectSupport); lspRouter (via PROJ-10 editorProjectSupport) |  |  | no verification | SpecStatus::implemented |
| 1.11 | PROJ-11 | stableIdsAndDiagramsInAProject | idSidecarStore; projectScope |  |  | no verification | SpecStatus::implemented |
| 1.11.1 | PROJ-11.1 | sidecarLocation | idSidecarStore (via PROJ-11 stableIdsAndDiagramsInAProject); projectScope (via PROJ-11 stableIdsAndDiagramsInAProject) |  |  | no verification | SpecStatus::implemented |
| 1.12 | PROJ-12 | kerMLProjectInterchangeExport | projectArchive; projectCommands |  |  | no verification | SpecStatus::implemented |
| 1.12.1 | PROJ-12.1 | export | projectArchive (via PROJ-12 kerMLProjectInterchangeExport); projectCommands (via PROJ-12 kerMLProjectInterchangeExport) |  |  | no verification | SpecStatus::implemented |
| 1.12.2 | PROJ-12.2 | diagramsOptIn | projectArchive (via PROJ-12 kerMLProjectInterchangeExport); projectCommands (via PROJ-12 kerMLProjectInterchangeExport) |  |  | no verification | SpecStatus::implemented |
| 1.13 | PROJ-13 | kerMLProjectInterchangeImport | projectArchive; projectCommands |  |  | no verification | SpecStatus::implemented |
| 1.13.1 | PROJ-13.1 | importCase | projectArchive (via PROJ-13 kerMLProjectInterchangeImport); projectCommands (via PROJ-13 kerMLProjectInterchangeImport) |  |  | no verification | SpecStatus::implemented |
| 1.13.2 | PROJ-13.2 | unsupportedModelFormat | projectArchive (via PROJ-13 kerMLProjectInterchangeImport); projectCommands (via PROJ-13 kerMLProjectInterchangeImport) |  |  | no verification | SpecStatus::implemented |


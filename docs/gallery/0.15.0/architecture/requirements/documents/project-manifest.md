_Exported from package `ReqProjectManifest` on 2026-12-24T15:30:33Z. A snapshot: regenerate it to refresh._

# ReqProjectManifest <!-- qn: ReqProjectManifest -->

1 **PMF ProjectManifestCapability** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability -->

The `sysml.toml` project manifest: project root discovery, scope, dependencies and library resolution for the editor, language server and CLI.

- Satisfied by: Cli, RustCore

1.1 **PMF-01 ProjectManifestAndDiscovery** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectManifestAndDiscovery -->

A folder containing a `sysml.toml` with a `[project]` table that has `name` and `version` SHALL be a project root. The editor, language server and CLI SHALL load only the `.sysml` and `.kerml` files selected by `[scope]` and the files of the transitive dependencies, whichever folder or file inside the project is opened. Files of a nested project SHALL belong to that project only. With no `sysml.toml` at or above the opened folder, behaviour SHALL be unchanged from before the manifest existed.

- Satisfied by: Scope, Manifest

1.1.1 **PMF-01.1 OpenedSubfolder** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectManifestAndDiscovery::OpenedSubfolder -->

WHEN a subfolder of a project is opened THEN the project's files and dependencies are loaded, not only the subfolder's

1.1.2 **PMF-01.2 NestedProject** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectManifestAndDiscovery::NestedProject -->

WHEN a project contains a subfolder with its own `sysml.toml` THEN the outer project does not load that subfolder's files unless it declares it as a dependency

1.1.3 **PMF-01.3 NoManifest** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectManifestAndDiscovery::NoManifest -->

WHEN no `sysml.toml` exists at or above the opened folder THEN scope is the opened folder, `sysml.exclude` and the standard library

1.2 **PMF-02 ScopeSettings** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ScopeSettings -->

`[scope].include` and `[scope].exclude` SHALL be globs relative to the project root. The default `[scope].include` SHALL be `**/*.sysml` and `**/*.kerml`, so adding a manifest does not drop `.kerml` files. `sysml.exclude` SHALL apply in addition to `[scope].exclude`. Hidden folders SHALL stay skipped.

- Satisfied by: Scope, Manifest

1.2.1 **PMF-02.1 UnionOfExcludes** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ScopeSettings::UnionOfExcludes -->

WHEN `[scope].exclude` and `sysml.exclude` list different globs THEN files matching either are not indexed

1.3 **PMF-03 Dependencies** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::Dependencies -->

`[dependencies]` SHALL accept `name = "range"` and `name = { path, version }`. A dependency SHALL be resolved from its path, then the configured library folders, then the bundled projects. The standard library SHALL be implicit. One version per name SHALL be used in a project graph. Elements of dependencies SHALL be read-only.

- Satisfied by: Scope, Manifest

1.3.1 **PMF-03.1 BundledLibrary** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::Dependencies::BundledLibrary -->

WHEN `[dependencies]` lists a bundled library by name with a satisfied range THEN its elements resolve in the project and cannot be edited

1.3.2 **PMF-03.2 PathDependency** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::Dependencies::PathDependency -->

WHEN a dependency has a `path` to a folder with a matching `sysml.toml` THEN that project's files are loaded and its name and version are checked

1.4 **PMF-04 DependencyDiagnostics** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::DependencyDiagnostics -->

The system SHALL report `manifest-parse`, `dependency-unresolved`, `dependency-version`, `dependency-conflict`, `dependency-cycle`, `dependency-name-mismatch` and `lock-stale` on `sysml.toml` with the range of the offending key, and `sysml project check` SHALL exit non-zero on errors.

- Satisfied by: Manifest, ManifestCommands

1.4.1 **PMF-04.1 Unresolved** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::DependencyDiagnostics::Unresolved -->

WHEN a dependency name has no source THEN `dependency-unresolved` is reported on that key

1.4.2 **PMF-04.2 Conflict** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::DependencyDiagnostics::Conflict -->

WHEN two dependencies require ranges of a third project with no common version THEN `dependency-conflict` names both requesters

1.5 **PMF-05 ProjectInitialisation** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectInitialisation -->

`sysml init [DIR]` SHALL create `sysml.toml` (name from the folder, version `0.1.0`), and a starter `model.sysml` if the folder has no `.sysml` file, and SHALL refuse to overwrite an existing manifest. `--from-folder` SHALL infer `[scope].include` globs from the existing `.sysml` and `.kerml` files. `--lib` SHALL mark the project as a library.

- Satisfied by: ManifestCommands

1.5.1 **PMF-05.1 NewProject** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectInitialisation::NewProject -->

WHEN `sysml init --name demo` runs in an empty folder THEN `sysml.toml` has name `demo` and version `0.1.0`, and `model.sysml` exists

1.5.2 **PMF-05.2 ExistingManifest** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectInitialisation::ExistingManifest -->

WHEN `sysml init` runs where `sysml.toml` exists THEN it fails and the file is unchanged

1.5.3 **PMF-05.3 FromFolder** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectInitialisation::FromFolder -->

WHEN `sysml init --from-folder` runs in a folder with `.sysml` files under `src/` THEN `[scope].include` covers `src/**/*.sysml`

1.6 **PMF-06 EditingDependenciesFromTheCLI** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::EditingDependenciesFromTheCLI -->

`sysml add <dep> [--path P] [--version RANGE]` and `sysml remove <dep>` SHALL edit `[dependencies]` in place, preserving comments and formatting of the rest of the file, then re-resolve and update `sysml.lock`.

- Satisfied by: ManifestCommands

1.6.1 **PMF-06.1 AddKeepsComments** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::EditingDependenciesFromTheCLI::AddKeepsComments -->

WHEN `sysml add dodaf` runs on a manifest with comments THEN the comments and key order are unchanged and `dodaf` is listed with a version range

1.6.2 **PMF-06.2 Remove** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::EditingDependenciesFromTheCLI::Remove -->

WHEN `sysml remove dodaf` runs THEN the entry and its lock entry are gone

1.7 **PMF-07 LockFileAndSync** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::LockFileAndSync -->

`sysml lock` SHALL write `sysml.lock` with each resolved package's name, version and source, and its content hash, or for a bundled package the extension version. `sysml sync` SHALL resolve and verify the dependencies and write `sysml.lock`, and SHALL NOT fill a cache. The package hash SHALL be SHA-256, and the bundled standard library version SHALL be pinned in the lock.

- Satisfied by: Manifest, ManifestCommands

1.7.1 **PMF-07.1 SyncWritesNoCache** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::LockFileAndSync::SyncWritesNoCache -->

WHEN `sysml sync` runs in a project with a path dependency THEN `sysml.lock` is written and no cache folder is created

1.8 **PMF-08 LockedAndFrozenRuns** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::LockedAndFrozenRuns -->

With `--locked`, `sysml lock` and `sysml sync` SHALL fail with `lock-stale` if the lock would change. With `--frozen`, they SHALL also refuse to resolve anything not in the lock.

- Satisfied by: ManifestCommands, Manifest

1.8.1 **PMF-08.1 StaleLockInCI** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::LockedAndFrozenRuns::StaleLockInCI -->

WHEN `sysml lock --locked` runs after `sysml.toml` changed a dependency range without the lock being updated THEN it fails with `lock-stale`

1.8.2 **PMF-08.2 ChangedContent** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::LockedAndFrozenRuns::ChangedContent -->

WHEN a path dependency's files change and `sysml sync --locked` runs THEN it fails on the hash mismatch

1.9 **PMF-09 DependencyTreeAndProjectCheck** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::DependencyTreeAndProjectCheck -->

`sysml tree` SHALL print the resolved dependency tree, and `sysml project check` SHALL validate the manifest and resolution.

- Satisfied by: ManifestCommands

1.9.1 **PMF-09.1 Tree** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::DependencyTreeAndProjectCheck::Tree -->

WHEN `sysml tree` runs in a project with a dependency that has its own dependency THEN both appear nested with name and version

1.10 **PMF-10 ProjectSelectionInTheCLI** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectSelectionInTheCLI -->

Commands SHALL find the nearest `sysml.toml` upward from the current directory. `--project DIR` SHALL start the search at DIR; `--workspace DIR` SHALL be kept as an alias of `--project`. `--no-project` SHALL ignore manifests.

- Satisfied by: Dispatch, ManifestCommands

1.10.1 **PMF-10.1 FromASubfolder** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectSelectionInTheCLI::FromASubfolder -->

WHEN a command runs in a subfolder of a project THEN it uses the project root's manifest and scope

1.10.2 **PMF-10.2 Override** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ProjectSelectionInTheCLI::Override -->

WHEN `--project ../other` is given THEN the manifest found upward from `../other` is used

1.11 **PMF-15 FilesNamedOnTheCommandLine** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::FilesNamedOnTheCommandLine -->

When no project applies to the current directory, a file named for `check`, `validate`, `fmt` or `diagram check` SHALL be handled in its own project, the one with the nearest `sysml.toml` above the file. Files of several projects SHALL be grouped, with one summary each. A file that cannot be handled SHALL be refused with a message that names its project and `--project`.

- Satisfied by: Dispatch, CheckAndFormat

1.11.1 **PMF-15.1 ProjectInASubfolder** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::FilesNamedOnTheCommandLine::ProjectInASubfolder -->

WHEN `sysml fmt arch/logical/a.sysml` runs in the root of a repository whose project is `arch/` THEN the file is formatted with the settings of `arch/sysml.toml`

1.12 **PMF-11 EditorProjectSupport** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::EditorProjectSupport -->

The editor SHALL offer "SysML: Initialise Project…", running the same logic as `sysml init`. Changes to `sysml.toml` or `sysml.lock` SHALL reload the language server's project scope without reloading the window.

- Satisfied by: ServerLink, Activation

1.12.1 **PMF-11.1 ScopeReload** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::EditorProjectSupport::ScopeReload -->

WHEN a glob is added to `[scope].exclude` in `sysml.toml` and saved THEN the excluded files leave the model tree and index

1.13 **PMF-12 StableIdsAndDiagramsInAProject** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::StableIdsAndDiagramsInAProject -->

`.sysml/ids.json` SHALL be at the project root, cover the project's own files, and use project-relative paths. Dependency elements SHALL NOT be stored in it. The local hash file `.sysml/ids.local.json` and the discovery records SHALL be kept out of git by `.sysml/.gitignore`, which lists itself too; nothing SHALL be written into `.git`. A `.sysml/.gitignore` that already covers the local hash file SHALL stay as it is, and one that does not SHALL get the missing lines once. A fresh clone followed by `sysml check` SHALL leave `git status` empty, unless its committed `.sysml/.gitignore` lacks those lines.

- Satisfied by: ElementIds, ProjectState

1.13.1 **PMF-12.1 SidecarLocation** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::StableIdsAndDiagramsInAProject::SidecarLocation -->

WHEN a project is opened from a subfolder THEN ids are read from and written to the project root's `.sysml/ids.json`

1.14 **PMF-13 KerMLProjectInterchangeExport** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::KerMLProjectInterchangeExport -->

`sysml export --kpar` SHALL write a ZIP archive with the project's `.sysml` and `.kerml` files, a `.project.json` mapped from `sysml.toml` (name, version, description, license, website, maintainer, topic, usage with resource and versionConstraint) and a `.meta.json` with `index`, `created` and SHA-256 `checksum` values. `.sysmld` diagrams and `.sysml/ids.json` SHALL be left out unless `--with-diagrams` is given.

- Satisfied by: Kpar, ManifestCommands

1.14.1 **PMF-13.1 Export** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::KerMLProjectInterchangeExport::Export -->

WHEN `sysml export --kpar` runs in a project with one dependency THEN `.project.json` has one `usage` entry for the dependency besides those of the standard library, and `.meta.json` indexes each root namespace to its file

1.14.2 **PMF-13.2 DiagramsOptIn** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::KerMLProjectInterchangeExport::DiagramsOptIn -->

WHEN `sysml export --kpar --with-diagrams` runs in a project with a `.sysmld` file THEN the archive contains the diagram and `.sysml/ids.json`, and without the flag it does not

1.15 **PMF-14 KerMLProjectInterchangeImport** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::KerMLProjectInterchangeImport -->

`sysml import FILE.kpar` SHALL create a folder with the archive's `.sysml` and `.kerml` files and a `sysml.toml` converted from `.project.json`, and SHALL report what could not be mapped. Only `.sysml` and `.kerml` model files SHALL be imported; `.json` and `.xmi` SHALL be reported unsupported.

- Satisfied by: Kpar, ManifestCommands

1.15.1 **PMF-14.1 ImportItem** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::KerMLProjectInterchangeImport::ImportItem -->

WHEN a `.kpar` with a `usage` entry is imported THEN `sysml.toml` has the matching dependency, unresolved ones are diagnosed, and unsupported model file formats are reported

1.15.2 **PMF-14.2 UnsupportedModelFormat** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::KerMLProjectInterchangeImport::UnsupportedModelFormat -->

WHEN a `.kpar` holding a `.xmi` model file is imported THEN the file is reported unsupported and skipped

1.16 **PMF-16 ExtensionsSetUpAProjectAtInit** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ExtensionsSetUpAProjectAtInit -->

After `sysml init` writes `sysml.toml` and the starter model, it SHALL run the init of every registered extension that fits the project and list in its answer what each one added. `--without NAME` leaves one out, `--with NAME` takes one that does not fit by itself, and `--dry-run` writes nothing. With no extension that fits, the files are the same as without extensions.

- Satisfied by: ManifestCommands

1.16.1 **PMF-16.1 RepositoryWithCode** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ExtensionsSetUpAProjectAtInit::RepositoryWithCode -->

WHEN `sysml init` runs in a git repository that holds Rust source THEN `sysml.toml` has a `[physical]` table and the answer lists it under `physical`

1.16.2 **PMF-16.2 UnknownExtension** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ExtensionsSetUpAProjectAtInit::UnknownExtension -->

WHEN `sysml init --with nope` runs THEN the exit code is 2, the message names the extensions that exist, and nothing is written

1.17 **PMF-17 AnInitWritesNothingUntilEveryPlanIsMade** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::AnInitWritesNothingUntilEveryPlanIsMade -->

`sysml init` SHALL plan and check every extension before it writes any file. An error in one plan, or a path that leaves the git repository of the project (the project folder when there is none), symbolic links included, SHALL exit 2 with nothing written, not even `sysml.toml`. A write that fails halfway SHALL exit 3 and name the files written before it; `sysml.toml` is written last, so that the command can be run again.

- Satisfied by: Manifest

1.17.1 **PMF-17.1 ErrorInOnePlan** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::AnInitWritesNothingUntilEveryPlanIsMade::ErrorInOnePlan -->

WHEN an extension needs a folder where a file is THEN the exit code is 2, the message says nothing was written, and `sysml.toml` does not exist

1.17.2 **PMF-17.2 WriteFailsHalfway** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::AnInitWritesNothingUntilEveryPlanIsMade::WriteFailsHalfway -->

WHEN a file of an extension cannot be written after `model.sysml` was written THEN the exit code is 3, the message lists `model.sysml` as written, and `sysml.toml` does not exist

1.18 **PMF-18 AnExtensionIsSetUpInAProjectThatExists** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::AnExtensionIsSetUpInAProjectThatExists -->

`sysml NAME init` SHALL run the init of one extension in a project that has a `sysml.toml`. A step that is already done is skipped, a file that differs from what the init writes is kept and reported unless `--force` is given, and the comments and order of `sysml.toml` stay. `sysml init` where a `sysml.toml` exists SHALL exit 2 and name these commands.

- Satisfied by: ManifestCommands, Manifest

1.18.1 **PMF-18.1 RunAgain** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::AnExtensionIsSetUpInAProjectThatExists::RunAgain -->

WHEN `sysml physical init` runs twice in a project with Rust source THEN the second answer reports the table as already done and the file is unchanged

1.18.2 **PMF-18.2 ManifestExists** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::AnExtensionIsSetUpInAProjectThatExists::ManifestExists -->

WHEN `sysml init` runs where `sysml.toml` exists THEN the exit code is 2 and the message names `sysml physical init`

1.19 **PMF-19 ForcedInitKeepsWhatAPersonWrote** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ForcedInitKeepsWhatAPersonWrote -->

`sysml NAME init --force` SHALL replace a file that differs from what the init writes, and a table of `sysml.toml` only when an earlier init wrote it and nobody edited it since. A table that a person wrote or edited SHALL stay, and the answer says so. The rest of `sysml.toml` SHALL stay byte for byte, its line ends (LF or CRLF) included.

- Satisfied by: Manifest

1.19.1 **PMF-19.1 EditedTable** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ForcedInitKeepsWhatAPersonWrote::EditedTable -->

WHEN a person adds `depth = "all"` to the table that `sysml physical init` wrote, and `sysml physical init --force` runs THEN the exit code is 0, `sysml.toml` is unchanged, and the answer reports the table as `kept`

1.19.2 **PMF-19.2 TableNobodyEdited** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::ForcedInitKeepsWhatAPersonWrote::TableNobodyEdited -->

WHEN the source folders changed since `sysml physical init` wrote the table, and `sysml physical init --force` runs THEN the table names the folders of now and the rest of `sysml.toml` is unchanged

1.20 **PMF-20 CommandsOfTheExtensionsComeFromTheRegistry** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::CommandsOfTheExtensionsComeFromTheRegistry -->

The command `sysml NAME init` of each extension, its help and examples, the names that `--with` and `--without` take and the message of `sysml init` where a `sysml.toml` exists SHALL come from the one list of registered extensions, so that a new extension adds one line to it and no command of its own.

- Satisfied by: Dispatch, ManifestCommands

1.20.1 **PMF-20.1 SecondExtension** (requirement) <!-- qn: ReqProjectManifest::ProjectManifestCapability::CommandsOfTheExtensionsComeFromTheRegistry::SecondExtension -->

WHEN an extension `second` is added to the list and nothing else changes THEN `sysml second init` runs its init and `sysml second init -h` shows its help

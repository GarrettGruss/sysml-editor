package ReqProjectManifest {
    private import Arch::*;
    requirement <'PMF'> ProjectManifestCapability {
        doc /* The `sysml.toml` project manifest: project root discovery, scope, dependencies and library resolution for the editor, language server and CLI. */
        @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'PMF-01'> ProjectManifestAndDiscovery {
            doc /* A folder containing a `sysml.toml` with a `[project]` table that has `name` and `version` SHALL be a project root. The editor, language server and CLI SHALL load only the `.sysml` and `.kerml` files selected by `[scope]` and the files of the transitive dependencies, whichever folder or file inside the project is opened. Files of a nested project SHALL belong to that project only. With no `sysml.toml` at or above the opened folder, behaviour SHALL be unchanged from before the manifest existed. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project manifest and discovery"; }
            @Status { value = "implemented"; }
            requirement <'PMF-01.1'> OpenedSubfolder {
                doc /* WHEN a subfolder of a project is opened THEN the project's files and dependencies are loaded, not only the subfolder's */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project manifest and discovery: Opened subfolder"; }
            }
            requirement <'PMF-01.2'> NestedProject {
                doc /* WHEN a project contains a subfolder with its own `sysml.toml` THEN the outer project does not load that subfolder's files unless it declares it as a dependency */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project manifest and discovery: Nested project"; }
            }
            requirement <'PMF-01.3'> NoManifest {
                doc /* WHEN no `sysml.toml` exists at or above the opened folder THEN scope is the opened folder, `sysml.exclude` and the standard library */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project manifest and discovery: No manifest"; }
            }
        }
        requirement <'PMF-02'> ScopeSettings {
            // A comment cannot hold a star followed by a slash, so where the source text has them here a backslash stands between them.
            doc /* `[scope].include` and `[scope].exclude` SHALL be globs relative to the project root. The default `[scope].include` SHALL be `**\/*.sysml` and `**\/*.kerml`, so adding a manifest does not drop `.kerml` files. `sysml.exclude` SHALL apply in addition to `[scope].exclude`. Hidden folders SHALL stay skipped. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Scope settings"; }
            @Status { value = "implemented"; }
            requirement <'PMF-02.1'> UnionOfExcludes {
                doc /* WHEN `[scope].exclude` and `sysml.exclude` list different globs THEN files matching either are not indexed */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Scope settings: Union of excludes"; }
            }
        }
        requirement <'PMF-03'> Dependencies {
            doc /* `[dependencies]` SHALL accept `name = "range"` and `name = { path, version }`. A dependency SHALL be resolved from its path, then the configured library folders, then the bundled projects. The standard library SHALL be implicit. One version per name SHALL be used in a project graph. Elements of dependencies SHALL be read-only. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Dependencies"; }
            @Status { value = "implemented"; }
            requirement <'PMF-03.1'> BundledLibrary {
                doc /* WHEN `[dependencies]` lists a bundled library by name with a satisfied range THEN its elements resolve in the project and cannot be edited */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Dependencies: Bundled library"; }
            }
            requirement <'PMF-03.2'> PathDependency {
                doc /* WHEN a dependency has a `path` to a folder with a matching `sysml.toml` THEN that project's files are loaded and its name and version are checked */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Dependencies: Path dependency"; }
            }
        }
        requirement <'PMF-04'> DependencyDiagnostics {
            doc /* The system SHALL report `manifest-parse`, `dependency-unresolved`, `dependency-version`, `dependency-conflict`, `dependency-cycle`, `dependency-name-mismatch` and `lock-stale` on `sysml.toml` with the range of the offending key, and `sysml project check` SHALL exit non-zero on errors. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Dependency diagnostics"; }
            @Status { value = "implemented"; }
            requirement <'PMF-04.1'> Unresolved {
                doc /* WHEN a dependency name has no source THEN `dependency-unresolved` is reported on that key */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Dependency diagnostics: Unresolved"; }
            }
            requirement <'PMF-04.2'> Conflict {
                doc /* WHEN two dependencies require ranges of a third project with no common version THEN `dependency-conflict` names both requesters */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Dependency diagnostics: Conflict"; }
            }
        }
        requirement <'PMF-05'> ProjectInitialisation {
            doc /* `sysml init [DIR]` SHALL create `sysml.toml` (name from the folder, version `0.1.0`), and a starter `model.sysml` if the folder has no `.sysml` file, and SHALL refuse to overwrite an existing manifest. `--from-folder` SHALL infer `[scope].include` globs from the existing `.sysml` and `.kerml` files. `--lib` SHALL mark the project as a library. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project initialisation"; }
            @Status { value = "implemented"; }
            requirement <'PMF-05.1'> NewProject {
                doc /* WHEN `sysml init --name demo` runs in an empty folder THEN `sysml.toml` has name `demo` and version `0.1.0`, and `model.sysml` exists */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project initialisation: New project"; }
            }
            requirement <'PMF-05.2'> ExistingManifest {
                doc /* WHEN `sysml init` runs where `sysml.toml` exists THEN it fails and the file is unchanged */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project initialisation: Existing manifest"; }
            }
            requirement <'PMF-05.3'> FromFolder {
                // A comment cannot hold a star followed by a slash, so where the source text has them here a backslash stands between them.
                doc /* WHEN `sysml init --from-folder` runs in a folder with `.sysml` files under `src/` THEN `[scope].include` covers `src/**\/*.sysml` */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project initialisation: From folder"; }
            }
        }
        requirement <'PMF-06'> EditingDependenciesFromTheCLI {
            doc /* `sysml add <dep> [--path P] [--version RANGE]` and `sysml remove <dep>` SHALL edit `[dependencies]` in place, preserving comments and formatting of the rest of the file, then re-resolve and update `sysml.lock`. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Editing dependencies from the CLI"; }
            @Status { value = "implemented"; }
            requirement <'PMF-06.1'> AddKeepsComments {
                doc /* WHEN `sysml add dodaf` runs on a manifest with comments THEN the comments and key order are unchanged and `dodaf` is listed with a version range */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Editing dependencies from the CLI: Add keeps comments"; }
            }
            requirement <'PMF-06.2'> Remove {
                doc /* WHEN `sysml remove dodaf` runs THEN the entry and its lock entry are gone */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Editing dependencies from the CLI: Remove"; }
            }
        }
        requirement <'PMF-07'> LockFileAndSync {
            doc /* `sysml lock` SHALL write `sysml.lock` with each resolved package's name, version and source, and its content hash, or for a bundled package the extension version. `sysml sync` SHALL resolve and verify the dependencies and write `sysml.lock`, and SHALL NOT fill a cache. The package hash SHALL be SHA-256, and the bundled standard library version SHALL be pinned in the lock. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Lock file and sync"; }
            @Status { value = "implemented"; }
            requirement <'PMF-07.1'> SyncWritesNoCache {
                doc /* WHEN `sysml sync` runs in a project with a path dependency THEN `sysml.lock` is written and no cache folder is created */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Lock file and sync: Sync writes no cache"; }
            }
        }
        requirement <'PMF-08'> LockedAndFrozenRuns {
            doc /* With `--locked`, `sysml lock` and `sysml sync` SHALL fail with `lock-stale` if the lock would change. With `--frozen`, they SHALL also refuse to resolve anything not in the lock. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Locked and frozen runs"; }
            @Status { value = "implemented"; }
            requirement <'PMF-08.1'> StaleLockInCI {
                doc /* WHEN `sysml lock --locked` runs after `sysml.toml` changed a dependency range without the lock being updated THEN it fails with `lock-stale` */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Locked and frozen runs: Stale lock in CI"; }
            }
            requirement <'PMF-08.2'> ChangedContent {
                doc /* WHEN a path dependency's files change and `sysml sync --locked` runs THEN it fails on the hash mismatch */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Locked and frozen runs: Changed content"; }
            }
        }
        requirement <'PMF-09'> DependencyTreeAndProjectCheck {
            doc /* `sysml tree` SHALL print the resolved dependency tree, and `sysml project check` SHALL validate the manifest and resolution. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Dependency tree and project check"; }
            @Status { value = "implemented"; }
            requirement <'PMF-09.1'> Tree {
                doc /* WHEN `sysml tree` runs in a project with a dependency that has its own dependency THEN both appear nested with name and version */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Dependency tree and project check: Tree"; }
            }
        }
        requirement <'PMF-10'> ProjectSelectionInTheCLI {
            doc /* Commands SHALL find the nearest `sysml.toml` upward from the current directory. `--project DIR` SHALL start the search at DIR; `--workspace DIR` SHALL be kept as an alias of `--project`. `--no-project` SHALL ignore manifests. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project selection in the CLI"; }
            @Status { value = "implemented"; }
            requirement <'PMF-10.1'> FromASubfolder {
                doc /* WHEN a command runs in a subfolder of a project THEN it uses the project root's manifest and scope */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project selection in the CLI: From a subfolder"; }
            }
            requirement <'PMF-10.2'> Override {
                doc /* WHEN `--project ../other` is given THEN the manifest found upward from `../other` is used */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Project selection in the CLI: Override"; }
            }
        }
        requirement <'PMF-15'> FilesNamedOnTheCommandLine {
            doc /* When no project applies to the current directory, a file named for `check`, `validate`, `fmt` or `diagram check` SHALL be handled in its own project, the one with the nearest `sysml.toml` above the file. Files of several projects SHALL be grouped, with one summary each. A file that cannot be handled SHALL be refused with a message that names its project and `--project`. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Files named on the command line"; }
            @Status { value = "implemented"; }
            requirement <'PMF-15.1'> ProjectInASubfolder {
                doc /* WHEN `sysml fmt arch/logical/a.sysml` runs in the root of a repository whose project is `arch/` THEN the file is formatted with the settings of `arch/sysml.toml` */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Files named on the command line: Project in a subfolder"; }
            }
        }
        requirement <'PMF-11'> EditorProjectSupport {
            doc /* The editor SHALL offer "SysML: Initialise Project…", running the same logic as `sysml init`. Changes to `sysml.toml` or `sysml.lock` SHALL reload the language server's project scope without reloading the window. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Editor project support"; }
            @Status { value = "implemented"; }
            requirement <'PMF-11.1'> ScopeReload {
                doc /* WHEN a glob is added to `[scope].exclude` in `sysml.toml` and saved THEN the excluded files leave the model tree and index */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Editor project support: Scope reload"; }
            }
        }
        requirement <'PMF-12'> StableIdsAndDiagramsInAProject {
            doc /* `.sysml/ids.json` SHALL be at the project root, cover the project's own files, and use project-relative paths. Dependency elements SHALL NOT be stored in it. The local hash file `.sysml/ids.local.json` and the discovery records SHALL be kept out of git by `.sysml/.gitignore`, which lists itself too; nothing SHALL be written into `.git`. A `.sysml/.gitignore` that already covers the local hash file SHALL stay as it is, and one that does not SHALL get the missing lines once. A fresh clone followed by `sysml check` SHALL leave `git status` empty, unless its committed `.sysml/.gitignore` lacks those lines. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Stable ids and diagrams in a project"; }
            @Status { value = "implemented"; }
            requirement <'PMF-12.1'> SidecarLocation {
                doc /* WHEN a project is opened from a subfolder THEN ids are read from and written to the project root's `.sysml/ids.json` */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "Stable ids and diagrams in a project: Sidecar location"; }
            }
        }
        requirement <'PMF-13'> KerMLProjectInterchangeExport {
            doc /* `sysml export --kpar` SHALL write a ZIP archive with the project's `.sysml` and `.kerml` files, a `.project.json` mapped from `sysml.toml` (name, version, description, license, website, maintainer, topic, usage with resource and versionConstraint) and a `.meta.json` with `index`, `created` and SHA-256 `checksum` values. `.sysmld` diagrams and `.sysml/ids.json` SHALL be left out unless `--with-diagrams` is given. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "KerML project interchange export"; }
            @Status { value = "implemented"; }
            requirement <'PMF-13.1'> Export {
                doc /* WHEN `sysml export --kpar` runs in a project with one dependency THEN `.project.json` has one `usage` entry for the dependency besides those of the standard library, and `.meta.json` indexes each root namespace to its file */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "KerML project interchange export: Export"; }
            }
            requirement <'PMF-13.2'> DiagramsOptIn {
                doc /* WHEN `sysml export --kpar --with-diagrams` runs in a project with a `.sysmld` file THEN the archive contains the diagram and `.sysml/ids.json`, and without the flag it does not */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "KerML project interchange export: Diagrams opt in"; }
            }
        }
        requirement <'PMF-14'> KerMLProjectInterchangeImport {
            doc /* `sysml import FILE.kpar` SHALL create a folder with the archive's `.sysml` and `.kerml` files and a `sysml.toml` converted from `.project.json`, and SHALL report what could not be mapped. Only `.sysml` and `.kerml` model files SHALL be imported; `.json` and `.xmi` SHALL be reported unsupported. */
            @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "KerML project interchange import"; }
            @Status { value = "implemented"; }
            requirement <'PMF-14.1'> ImportItem {
                doc /* WHEN a `.kpar` with a `usage` entry is imported THEN `sysml.toml` has the matching dependency, unresolved ones are diagnosed, and unsupported model file formats are reported */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "KerML project interchange import: Import"; }
            }
            requirement <'PMF-14.2'> UnsupportedModelFormat {
                doc /* WHEN a `.kpar` holding a `.xmi` model file is imported THEN the file is reported unsupported and skipped */
                @SpecRef { spec = "openspec/specs/project-manifest/spec.md"; title = "KerML project interchange import: Unsupported model format"; }
            }
        }
        requirement <'PMF-16'> ExtensionsSetUpAProjectAtInit {
            doc /* After `sysml init` writes `sysml.toml` and the starter model, it SHALL run the init of every registered extension that fits the project and list in its answer what each one added. `--without NAME` leaves one out, `--with NAME` takes one that does not fit by itself, and `--dry-run` writes nothing. With no extension that fits, the files are the same as without extensions. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "Extensions set up a project at init"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PMF-16.1'> RepositoryWithCode {
                doc /* WHEN `sysml init` runs in a git repository that holds Rust source THEN `sysml.toml` has a `[physical]` table and the answer lists it under `physical` */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "Extensions set up a project at init: Repository with code"; }
            }
            requirement <'PMF-16.2'> UnknownExtension {
                doc /* WHEN `sysml init --with nope` runs THEN the exit code is 2, the message names the extensions that exist, and nothing is written */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "Extensions set up a project at init: Unknown extension"; }
            }
        }
        requirement <'PMF-17'> AnInitWritesNothingUntilEveryPlanIsMade {
            doc /* `sysml init` SHALL plan and check every extension before it writes any file. An error in one plan, or a path that leaves the git repository of the project (the project folder when there is none), symbolic links included, SHALL exit 2 with nothing written, not even `sysml.toml`. A write that fails halfway SHALL exit 3 and name the files written before it; `sysml.toml` is written last, so that the command can be run again. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "An init writes nothing until every plan is made"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PMF-17.1'> ErrorInOnePlan {
                doc /* WHEN an extension needs a folder where a file is THEN the exit code is 2, the message says nothing was written, and `sysml.toml` does not exist */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "An init writes nothing until every plan is made: Error in one plan"; }
            }
            requirement <'PMF-17.2'> WriteFailsHalfway {
                doc /* WHEN a file of an extension cannot be written after `model.sysml` was written THEN the exit code is 3, the message lists `model.sysml` as written, and `sysml.toml` does not exist */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "An init writes nothing until every plan is made: Write fails halfway"; }
            }
        }
        requirement <'PMF-18'> AnExtensionIsSetUpInAProjectThatExists {
            doc /* `sysml NAME init` SHALL run the init of one extension in a project that has a `sysml.toml`. A step that is already done is skipped, a file that differs from what the init writes is kept and reported unless `--force` is given, and the comments and order of `sysml.toml` stay. `sysml init` where a `sysml.toml` exists SHALL exit 2 and name these commands. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "An extension is set up in a project that exists"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PMF-18.1'> RunAgain {
                doc /* WHEN `sysml physical init` runs twice in a project with Rust source THEN the second answer reports the table as already done and the file is unchanged */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "An extension is set up in a project that exists: Run again"; }
            }
            requirement <'PMF-18.2'> ManifestExists {
                doc /* WHEN `sysml init` runs where `sysml.toml` exists THEN the exit code is 2 and the message names `sysml physical init` */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "An extension is set up in a project that exists: Manifest exists"; }
            }
        }
        requirement <'PMF-19'> ForcedInitKeepsWhatAPersonWrote {
            doc /* `sysml NAME init --force` SHALL replace a file that differs from what the init writes, and a table of `sysml.toml` only when an earlier init wrote it and nobody edited it since. A table that a person wrote or edited SHALL stay, and the answer says so. The rest of `sysml.toml` SHALL stay byte for byte, its line ends (LF or CRLF) included. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "Forced init keeps what a person wrote"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PMF-19.1'> EditedTable {
                doc /* WHEN a person adds `depth = "all"` to the table that `sysml physical init` wrote, and `sysml physical init --force` runs THEN the exit code is 0, `sysml.toml` is unchanged, and the answer reports the table as `kept` */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "Forced init keeps what a person wrote: Edited table"; }
            }
            requirement <'PMF-19.2'> TableNobodyEdited {
                doc /* WHEN the source folders changed since `sysml physical init` wrote the table, and `sysml physical init --force` runs THEN the table names the folders of now and the rest of `sysml.toml` is unchanged */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "Forced init keeps what a person wrote: Table nobody edited"; }
            }
        }
        requirement <'PMF-20'> CommandsOfTheExtensionsComeFromTheRegistry {
            doc /* The command `sysml NAME init` of each extension, its help and examples, the names that `--with` and `--without` take and the message of `sysml init` where a `sysml.toml` exists SHALL come from the one list of registered extensions, so that a new extension adds one line to it and no command of its own. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "Commands of the extensions come from the registry"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PMF-20.1'> SecondExtension {
                doc /* WHEN an extension `second` is added to the list and nothing else changes THEN `sysml second init` runs its init and `sysml second init -h` shows its help */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/project-manifest/spec.md"; title = "Commands of the extensions come from the registry: Second extension"; }
            }
        }
    }
    satisfy ProjectManifestCapability::ProjectManifestAndDiscovery by RustCoreStructure::Scope;
    satisfy ProjectManifestCapability::ProjectManifestAndDiscovery by RustCoreStructure::Manifest;
    satisfy ProjectManifestCapability::ScopeSettings by RustCoreStructure::Scope;
    satisfy ProjectManifestCapability::ScopeSettings by RustCoreStructure::Manifest;
    satisfy ProjectManifestCapability::Dependencies by RustCoreStructure::Scope;
    satisfy ProjectManifestCapability::Dependencies by RustCoreStructure::Manifest;
    satisfy ProjectManifestCapability::DependencyDiagnostics by RustCoreStructure::Manifest;
    satisfy ProjectManifestCapability::DependencyDiagnostics by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::ProjectInitialisation by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::EditingDependenciesFromTheCLI by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::LockFileAndSync by RustCoreStructure::Manifest;
    satisfy ProjectManifestCapability::LockFileAndSync by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::LockedAndFrozenRuns by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::LockedAndFrozenRuns by RustCoreStructure::Manifest;
    satisfy ProjectManifestCapability::DependencyTreeAndProjectCheck by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::ProjectSelectionInTheCLI by CliStructure::Dispatch;
    satisfy ProjectManifestCapability::ProjectSelectionInTheCLI by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::FilesNamedOnTheCommandLine by CliStructure::Dispatch;
    satisfy ProjectManifestCapability::FilesNamedOnTheCommandLine by CliStructure::CheckAndFormat;
    satisfy ProjectManifestCapability::EditorProjectSupport by ExtensionHostStructure::ServerLink;
    satisfy ProjectManifestCapability::EditorProjectSupport by ExtensionHostStructure::Activation;
    satisfy ProjectManifestCapability::StableIdsAndDiagramsInAProject by RustCoreStructure::ElementIds;
    satisfy ProjectManifestCapability::StableIdsAndDiagramsInAProject by LanguageServerStructure::ProjectState;
    satisfy ProjectManifestCapability::KerMLProjectInterchangeExport by RustCoreStructure::Kpar;
    satisfy ProjectManifestCapability::KerMLProjectInterchangeExport by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::KerMLProjectInterchangeImport by RustCoreStructure::Kpar;
    satisfy ProjectManifestCapability::KerMLProjectInterchangeImport by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::ExtensionsSetUpAProjectAtInit by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::AnInitWritesNothingUntilEveryPlanIsMade by RustCoreStructure::Manifest;
    satisfy ProjectManifestCapability::AnExtensionIsSetUpInAProjectThatExists by CliStructure::ManifestCommands;
    satisfy ProjectManifestCapability::AnExtensionIsSetUpInAProjectThatExists by RustCoreStructure::Manifest;
    satisfy ProjectManifestCapability::ForcedInitKeepsWhatAPersonWrote by RustCoreStructure::Manifest;
    satisfy ProjectManifestCapability::CommandsOfTheExtensionsComeFromTheRegistry by CliStructure::Dispatch;
    satisfy ProjectManifestCapability::CommandsOfTheExtensionsComeFromTheRegistry by CliStructure::ManifestCommands;
    // derived from 13 of 20 requirements (leaves of Cli satisfy them); not a judgement of its own
    satisfy ProjectManifestCapability by CliStructure::Cli;
    // derived from 12 of 20 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy ProjectManifestCapability by RustCoreStructure::RustCore;
}

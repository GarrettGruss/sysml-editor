# ProjectManifest <!-- qn: SysMLEditorRequirements::ProjectManifest -->

1 **PROJ projectManifestCapability** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability -->

The sysml.toml project manifest: project discovery and scope, dependencies and the lock file, the CLI commands that maintain them, editor support and KerML project interchange. (The delta spec has no Purpose; this text is written from the proposal of add-project-manifest.)

1.1 **PROJ-01 projectManifestAndDiscovery** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectManifestAndDiscovery -->

A folder containing a `sysml.toml` with a `[project]` table that has `name` and `version` SHALL be a project root. The editor, language server and CLI SHALL load only the `.sysml` and `.kerml` files selected by `[scope]` and the files of the transitive dependencies, whichever folder or file inside the project is opened. Files of a nested project SHALL belong to that project only. With no `sysml.toml` at or above the opened folder, behaviour SHALL be unchanged from before the manifest existed.

- Satisfied by: manifestParser, projectScope, dependencyResolver, lspRouter

1.1.1 **PROJ-01.1 openedSubfolder** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectManifestAndDiscovery::openedSubfolder -->

WHEN a subfolder of a project is opened THEN the project's files and dependencies are loaded, not only the subfolder's

1.1.2 **PROJ-01.2 nestedProject** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectManifestAndDiscovery::nestedProject -->

WHEN a project contains a subfolder with its own `sysml.toml` THEN the outer project does not load that subfolder's files unless it declares it as a dependency

1.1.3 **PROJ-01.3 noManifest** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectManifestAndDiscovery::noManifest -->

WHEN no `sysml.toml` exists at or above the opened folder THEN scope is the opened folder, `sysml.exclude` and the standard library

1.2 **PROJ-02 scopeSettings** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::scopeSettings -->

`[scope].include` and `[scope].exclude` SHALL be globs relative to the project root. The default `[scope].include` SHALL be `**/*.sysml` and `**/*.kerml`, so adding a manifest does not drop `.kerml` files. `sysml.exclude` SHALL apply in addition to `[scope].exclude`. Hidden folders SHALL stay skipped.

- Satisfied by: projectScope, workspaceModel

1.2.1 **PROJ-02.1 unionOfExcludes** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::scopeSettings::unionOfExcludes -->

WHEN `[scope].exclude` and `sysml.exclude` list different globs THEN files matching either are not indexed

1.3 **PROJ-03 dependencies** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::dependencies -->

`[dependencies]` SHALL accept `name = "range"` and `name = { path, version }`. A dependency SHALL be resolved from its path, then the configured library folders, then the bundled projects. The standard library SHALL be implicit. One version per name SHALL be used in a project graph. Elements of dependencies SHALL be read-only.

- Satisfied by: manifestParser, dependencyResolver

1.3.1 **PROJ-03.1 bundledLibrary** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::dependencies::bundledLibrary -->

WHEN `[dependencies]` lists a bundled library by name with a satisfied range THEN its elements resolve in the project and cannot be edited

1.3.2 **PROJ-03.2 pathDependency** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::dependencies::pathDependency -->

WHEN a dependency has a `path` to a folder with a matching `sysml.toml` THEN that project's files are loaded and its name and version are checked

1.4 **PROJ-04 dependencyDiagnostics** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::dependencyDiagnostics -->

The system SHALL report `manifest-parse`, `dependency-unresolved`, `dependency-version`, `dependency-conflict`, `dependency-cycle`, `dependency-name-mismatch` and `lock-stale` on `sysml.toml` with the range of the offending key, and `sysml project check` SHALL exit non-zero on errors.

- Satisfied by: manifestParser, dependencyResolver, lockFileManager, lspRouter

1.4.1 **PROJ-04.1 unresolved** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::dependencyDiagnostics::unresolved -->

WHEN a dependency name has no source THEN `dependency-unresolved` is reported on that key

1.4.2 **PROJ-04.2 conflict** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::dependencyDiagnostics::conflict -->

WHEN two dependencies require ranges of a third project with no common version THEN `dependency-conflict` names both requesters

1.5 **PROJ-05 projectInitialisation** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectInitialisation -->

`sysml init [DIR]` SHALL create `sysml.toml` (name from the folder, version `0.1.0`), a starter `model.sysml` if the folder has no `.sysml` file, and a `.gitignore` entry for the local cache if needed, and SHALL refuse to overwrite an existing manifest. `--from-folder` SHALL infer `[scope].include` globs from the existing `.sysml` files. `--lib` SHALL mark the project as a library.

- Satisfied by: projectCommands

1.5.1 **PROJ-05.1 newProject** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectInitialisation::newProject -->

WHEN `sysml init --name demo` runs in an empty folder THEN `sysml.toml` has name `demo` and version `0.1.0`, and `model.sysml` exists

1.5.2 **PROJ-05.2 existingManifest** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectInitialisation::existingManifest -->

WHEN `sysml init` runs where `sysml.toml` exists THEN it fails and the file is unchanged

1.5.3 **PROJ-05.3 fromFolder** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectInitialisation::fromFolder -->

WHEN `sysml init --from-folder` runs in a folder with `.sysml` files under `src/` THEN `[scope].include` covers `src/**/*.sysml`

1.6 **PROJ-06 editingDependenciesFromTheCLI** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::editingDependenciesFromTheCLI -->

`sysml add <dep> [--path P] [--version RANGE]` and `sysml remove <dep>` SHALL edit `[dependencies]` in place, preserving comments and formatting of the rest of the file, then re-resolve and update `sysml.lock`.

- Satisfied by: projectCommands, lockFileManager

1.6.1 **PROJ-06.1 addKeepsComments** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::editingDependenciesFromTheCLI::addKeepsComments -->

WHEN `sysml add dodaf` runs on a manifest with comments THEN the comments and key order are unchanged and `dodaf` is listed with a version range

1.6.2 **PROJ-06.2 remove** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::editingDependenciesFromTheCLI::remove -->

WHEN `sysml remove dodaf` runs THEN the entry and its lock entry are gone

1.7 **PROJ-07 lockFileAndSync** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::lockFileAndSync -->

`sysml lock` SHALL write `sysml.lock` with each resolved package's name, version, source and content hash. `sysml sync` SHALL resolve and verify the dependencies and write `sysml.lock`, and SHALL NOT fill a cache. The package hash SHALL be SHA-256, and the bundled standard library version SHALL be pinned in the lock. With `--locked`, a command SHALL fail with `lock-stale` if the lock would change; with `--frozen`, it SHALL also refuse to resolve anything not in the lock.

- Satisfied by: lockFileManager, projectCommands

1.7.1 **PROJ-07.1 staleLockInCI** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::lockFileAndSync::staleLockInCI -->

WHEN `sysml check --locked` runs after `sysml.toml` changed a dependency range without `sysml lock` THEN it fails with `lock-stale`

1.7.2 **PROJ-07.2 syncWritesNoCache** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::lockFileAndSync::syncWritesNoCache -->

WHEN `sysml sync` runs in a project with a path dependency THEN `sysml.lock` is written and no cache folder is created

1.7.3 **PROJ-07.3 changedContent** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::lockFileAndSync::changedContent -->

WHEN a path dependency's files change and `sysml sync --locked` runs THEN it fails on the hash mismatch

1.8 **PROJ-08 dependencyTreeAndProjectCheck** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::dependencyTreeAndProjectCheck -->

`sysml tree` SHALL print the resolved dependency tree, and `sysml project check` SHALL validate the manifest and resolution.

- Satisfied by: projectCommands, dependencyResolver

1.8.1 **PROJ-08.1 tree** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::dependencyTreeAndProjectCheck::tree -->

WHEN `sysml tree` runs in a project with a dependency that has its own dependency THEN both appear nested with name and version

1.9 **PROJ-09 projectSelectionInTheCLI** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectSelectionInTheCLI -->

Commands SHALL find the nearest `sysml.toml` upward from the current directory. `--project DIR` SHALL start the search at DIR; `--workspace DIR` SHALL be kept as an alias of `--project`. `--no-project` SHALL ignore manifests.

- Satisfied by: argumentParser, projectCommands, projectScope

1.9.1 **PROJ-09.1 fromASubfolder** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectSelectionInTheCLI::fromASubfolder -->

WHEN a command runs in a subfolder of a project THEN it uses the project root's manifest and scope

1.9.2 **PROJ-09.2 override** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::projectSelectionInTheCLI::override -->

WHEN `--project ../other` is given THEN the manifest found upward from `../other` is used

1.10 **PROJ-10 editorProjectSupport** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::editorProjectSupport -->

The editor SHALL offer "Initialise SysML Project", running the same logic as `sysml init`. Changes to `sysml.toml` or `sysml.lock` SHALL reload the language server's project scope without reloading the window.

- Satisfied by: projectSupport, lspRouter

1.10.1 **PROJ-10.1 scopeReload** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::editorProjectSupport::scopeReload -->

WHEN a glob is added to `[scope].exclude` in `sysml.toml` and saved THEN the excluded files leave the model tree and index

1.11 **PROJ-11 stableIdsAndDiagramsInAProject** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::stableIdsAndDiagramsInAProject -->

`.sysml/ids.json` SHALL be at the project root, cover the project's own files, and use project-relative paths. Dependency elements SHALL NOT be stored in it.

- Satisfied by: idSidecarStore, projectScope

1.11.1 **PROJ-11.1 sidecarLocation** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::stableIdsAndDiagramsInAProject::sidecarLocation -->

WHEN a project is opened from a subfolder THEN ids are read from and written to the project root's `.sysml/ids.json`

1.12 **PROJ-12 kerMLProjectInterchangeExport** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::kerMLProjectInterchangeExport -->

`sysml export --kpar` SHALL write a ZIP archive with the project's `.sysml` files, a `.project.json` mapped from `sysml.toml` (name, version, description, license, website, maintainer, topic, usage with resource and versionConstraint) and a `.meta.json` with `index`, `created` and SHA-256 `checksum` values. `.sysmld` diagrams and `.sysml/ids.json` SHALL be left out unless `--with-diagrams` is given.

- Satisfied by: projectArchive, projectCommands

1.12.1 **PROJ-12.1 export** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::kerMLProjectInterchangeExport::export -->

WHEN `sysml export --kpar` runs in a project with one dependency THEN `.project.json` has one `usage` entry and `.meta.json` indexes each root namespace to its file

1.12.2 **PROJ-12.2 diagramsOptIn** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::kerMLProjectInterchangeExport::diagramsOptIn -->

WHEN `sysml export --kpar --with-diagrams` runs in a project with a `.sysmld` file THEN the archive contains the diagram and `.sysml/ids.json`, and without the flag it does not

1.13 **PROJ-13 kerMLProjectInterchangeImport** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::kerMLProjectInterchangeImport -->

`sysml import FILE.kpar` SHALL create a folder with the archive's `.sysml` files and a `sysml.toml` converted from `.project.json`, and SHALL report what could not be mapped. Only `.sysml` and `.kerml` model files SHALL be imported; `.json` and `.xmi` SHALL be reported unsupported.

- Satisfied by: projectArchive, projectCommands

1.13.1 **PROJ-13.1 importCase** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::kerMLProjectInterchangeImport::importCase -->

WHEN a `.kpar` with a `usage` entry is imported THEN `sysml.toml` has the matching dependency, unresolved ones are diagnosed, and unsupported model file formats are reported

1.13.2 **PROJ-13.2 unsupportedModelFormat** (requirement) <!-- qn: SysMLEditorRequirements::ProjectManifest::projectManifestCapability::kerMLProjectInterchangeImport::unsupportedModelFormat -->

WHEN a `.kpar` holding a `.xmi` model file is imported THEN the file is reported unsupported and skipped

Satisfaction: the components whose code implements each requirement (one comment per requirement names the code).

crates/sysml-core/src/manifest.rs parse_manifest reads [project]; project.rs find_project_root and load_project select the project; resolver.rs adds the transitive dependencies; crates/sysml-ls/src/lib.rs loads only those files

crates/sysml-core/src/project.rs in_scope, glob_match and collect_project_files apply [scope] and the default globs; src/workspace/exclude.ts applies sysml.exclude

crates/sysml-core/src/manifest.rs parses the dependency forms; resolver.rs and dependencies.rs resolve path, library folders and bundled projects with one version per name

crates/sysml-core/src/manifest.rs (manifest-parse), resolver.rs (dependency-*), lock.rs check_lock (lock-stale); crates/sysml-ls/src/lib.rs publishes them on sysml.toml; project_cmd.rs check sets the exit code

crates/sysml-cli/src/project_cmd.rs init (name from folder, starter model, .gitignore, --from-folder, refuses an existing manifest)

crates/sysml-cli/src/project_cmd.rs add and remove edit [dependencies] in place with toml_edit and re-resolve; crates/sysml-core/src/lock.rs writes sysml.lock

crates/sysml-core/src/lock.rs sha256, package_hash, lock_from_resolution and write_lock; crates/sysml-cli/src/project_cmd.rs lock and sync

crates/sysml-cli/src/project_cmd.rs tree and check; crates/sysml-core/src/resolver.rs provides the resolution they print and validate

crates/sysml-cli/src/args.rs defines --project, --workspace and --no-project; crates/sysml-cli/src/project_cmd.rs project_root and crates/sysml-core/src/project.rs find_project_root search upward

src/client/project-commands.ts Initialise Project and src/client/project-options.ts; crates/sysml-ls/src/lib.rs reloads the project scope when sysml.toml or sysml.lock changes

crates/sysml-core/src/ids/sidecar.rs stores project-relative paths for the project own files; crates/sysml-core/src/project.rs scope excludes dependency files

crates/sysml-core/src/kpar.rs project_json, meta_json and export_kpar (ZIP, .project.json, .meta.json with SHA-256); crates/sysml-cli/src/project_cmd.rs export

crates/sysml-core/src/kpar.rs import_kpar (converts .project.json to sysml.toml, reports what could not be mapped); crates/sysml-cli/src/project_cmd.rs import


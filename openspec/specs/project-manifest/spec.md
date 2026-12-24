# project-manifest Specification

## Purpose
The `sysml.toml` project manifest: project root discovery, scope, dependencies and library resolution for the editor, language server and CLI.

## Requirements

### Requirement: Project manifest and discovery
A folder containing a `sysml.toml` with a `[project]` table that has `name` and `version` SHALL be a project root. The editor, language server and CLI SHALL load only the `.sysml` and `.kerml` files selected by `[scope]` and the files of the transitive dependencies, whichever folder or file inside the project is opened. Files of a nested project SHALL belong to that project only. With no `sysml.toml` at or above the opened folder, behaviour SHALL be unchanged from before the manifest existed.

#### Scenario: Opened subfolder
- **WHEN** a subfolder of a project is opened
- **THEN** the project's files and dependencies are loaded, not only the subfolder's

#### Scenario: Nested project
- **WHEN** a project contains a subfolder with its own `sysml.toml`
- **THEN** the outer project does not load that subfolder's files unless it declares it as a dependency

#### Scenario: No manifest
- **WHEN** no `sysml.toml` exists at or above the opened folder
- **THEN** scope is the opened folder, `sysml.exclude` and the standard library

### Requirement: Scope settings
`[scope].include` and `[scope].exclude` SHALL be globs relative to the project root. The default `[scope].include` SHALL be `**/*.sysml` and `**/*.kerml`, so adding a manifest does not drop `.kerml` files. `sysml.exclude` SHALL apply in addition to `[scope].exclude`. Hidden folders SHALL stay skipped.

#### Scenario: Union of excludes
- **WHEN** `[scope].exclude` and `sysml.exclude` list different globs
- **THEN** files matching either are not indexed

### Requirement: Dependencies
`[dependencies]` SHALL accept `name = "range"` and `name = { path, version }`. A dependency SHALL be resolved from its path, then the configured library folders, then the bundled projects. The standard library SHALL be implicit. One version per name SHALL be used in a project graph. Elements of dependencies SHALL be read-only.

#### Scenario: Bundled library
- **WHEN** `[dependencies]` lists a bundled library by name with a satisfied range
- **THEN** its elements resolve in the project and cannot be edited

#### Scenario: Path dependency
- **WHEN** a dependency has a `path` to a folder with a matching `sysml.toml`
- **THEN** that project's files are loaded and its name and version are checked

### Requirement: Dependency diagnostics
The system SHALL report `manifest-parse`, `dependency-unresolved`, `dependency-version`, `dependency-conflict`, `dependency-cycle`, `dependency-name-mismatch` and `lock-stale` on `sysml.toml` with the range of the offending key, and `sysml project check` SHALL exit non-zero on errors.

#### Scenario: Unresolved
- **WHEN** a dependency name has no source
- **THEN** `dependency-unresolved` is reported on that key

#### Scenario: Conflict
- **WHEN** two dependencies require ranges of a third project with no common version
- **THEN** `dependency-conflict` names both requesters

### Requirement: Project initialisation
`sysml init [DIR]` SHALL create `sysml.toml` (name from the folder, version `0.1.0`), and a starter `model.sysml` if the folder has no `.sysml` file, and SHALL refuse to overwrite an existing manifest. `--from-folder` SHALL infer `[scope].include` globs from the existing `.sysml` and `.kerml` files. `--lib` SHALL mark the project as a library.

#### Scenario: New project
- **WHEN** `sysml init --name demo` runs in an empty folder
- **THEN** `sysml.toml` has name `demo` and version `0.1.0`, and `model.sysml` exists

#### Scenario: Existing manifest
- **WHEN** `sysml init` runs where `sysml.toml` exists
- **THEN** it fails and the file is unchanged

#### Scenario: From folder
- **WHEN** `sysml init --from-folder` runs in a folder with `.sysml` files under `src/`
- **THEN** `[scope].include` covers `src/**/*.sysml`

### Requirement: Editing dependencies from the CLI
`sysml add <dep> [--path P] [--version RANGE]` and `sysml remove <dep>` SHALL edit `[dependencies]` in place, preserving comments and formatting of the rest of the file, then re-resolve and update `sysml.lock`.

#### Scenario: Add keeps comments
- **WHEN** `sysml add dodaf` runs on a manifest with comments
- **THEN** the comments and key order are unchanged and `dodaf` is listed with a version range

#### Scenario: Remove
- **WHEN** `sysml remove dodaf` runs
- **THEN** the entry and its lock entry are gone

### Requirement: Lock file and sync
`sysml lock` SHALL write `sysml.lock` with each resolved package's name, version and source, and its content hash, or for a bundled package the extension version. `sysml sync` SHALL resolve and verify the dependencies and write `sysml.lock`, and SHALL NOT fill a cache. The package hash SHALL be SHA-256, and the bundled standard library version SHALL be pinned in the lock.

#### Scenario: Sync writes no cache
- **WHEN** `sysml sync` runs in a project with a path dependency
- **THEN** `sysml.lock` is written and no cache folder is created

### Requirement: Locked and frozen runs
With `--locked`, `sysml lock` and `sysml sync` SHALL fail with `lock-stale` if the lock would change. With `--frozen`, they SHALL also refuse to resolve anything not in the lock.

#### Scenario: Stale lock in CI
- **WHEN** `sysml lock --locked` runs after `sysml.toml` changed a dependency range without the lock being updated
- **THEN** it fails with `lock-stale`

#### Scenario: Changed content
- **WHEN** a path dependency's files change and `sysml sync --locked` runs
- **THEN** it fails on the hash mismatch

### Requirement: Dependency tree and project check
`sysml tree` SHALL print the resolved dependency tree, and `sysml project check` SHALL validate the manifest and resolution.

#### Scenario: Tree
- **WHEN** `sysml tree` runs in a project with a dependency that has its own dependency
- **THEN** both appear nested with name and version

### Requirement: Project selection in the CLI
Commands SHALL find the nearest `sysml.toml` upward from the current directory. `--project DIR` SHALL start the search at DIR; `--workspace DIR` SHALL be kept as an alias of `--project`. `--no-project` SHALL ignore manifests.

#### Scenario: From a subfolder
- **WHEN** a command runs in a subfolder of a project
- **THEN** it uses the project root's manifest and scope

#### Scenario: Override
- **WHEN** `--project ../other` is given
- **THEN** the manifest found upward from `../other` is used

### Requirement: Files named on the command line
When no project applies to the current directory, a file named for `check`, `validate`, `fmt` or `diagram check` SHALL be handled in its own project, the one with the nearest `sysml.toml` above the file. Files of several projects SHALL be grouped, with one summary each. A file that cannot be handled SHALL be refused with a message that names its project and `--project`.

#### Scenario: Project in a subfolder
- **WHEN** `sysml fmt arch/logical/a.sysml` runs in the root of a repository whose project is `arch/`
- **THEN** the file is formatted with the settings of `arch/sysml.toml`

### Requirement: Editor project support
The editor SHALL offer "SysML: Initialise Project…", running the same logic as `sysml init`. Changes to `sysml.toml` or `sysml.lock` SHALL reload the language server's project scope without reloading the window.

#### Scenario: Scope reload
- **WHEN** a glob is added to `[scope].exclude` in `sysml.toml` and saved
- **THEN** the excluded files leave the model tree and index

### Requirement: Stable ids and diagrams in a project
`.sysml/ids.json` SHALL be at the project root, cover the project's own files, and use project-relative paths. Dependency elements SHALL NOT be stored in it. The local hash file `.sysml/ids.local.json` and the discovery records SHALL be kept out of git by `.sysml/.gitignore`, which lists itself too; nothing SHALL be written into `.git`. A `.sysml/.gitignore` that already covers the local hash file SHALL stay as it is, and one that does not SHALL get the missing lines once. A fresh clone followed by `sysml check` SHALL leave `git status` empty, unless its committed `.sysml/.gitignore` lacks those lines.

#### Scenario: Sidecar location
- **WHEN** a project is opened from a subfolder
- **THEN** ids are read from and written to the project root's `.sysml/ids.json`

### Requirement: KerML project interchange export
`sysml export --kpar` SHALL write a ZIP archive with the project's `.sysml` and `.kerml` files, a `.project.json` mapped from `sysml.toml` (name, version, description, license, website, maintainer, topic, usage with resource and versionConstraint) and a `.meta.json` with `index`, `created` and SHA-256 `checksum` values. `.sysmld` diagrams and `.sysml/ids.json` SHALL be left out unless `--with-diagrams` is given.

#### Scenario: Export
- **WHEN** `sysml export --kpar` runs in a project with one dependency
- **THEN** `.project.json` has one `usage` entry for the dependency besides those of the standard library, and `.meta.json` indexes each root namespace to its file

#### Scenario: Diagrams opt in
- **WHEN** `sysml export --kpar --with-diagrams` runs in a project with a `.sysmld` file
- **THEN** the archive contains the diagram and `.sysml/ids.json`, and without the flag it does not

### Requirement: KerML project interchange import
`sysml import FILE.kpar` SHALL create a folder with the archive's `.sysml` and `.kerml` files and a `sysml.toml` converted from `.project.json`, and SHALL report what could not be mapped. Only `.sysml` and `.kerml` model files SHALL be imported; `.json` and `.xmi` SHALL be reported unsupported.

#### Scenario: Import
- **WHEN** a `.kpar` with a `usage` entry is imported
- **THEN** `sysml.toml` has the matching dependency, unresolved ones are diagnosed, and unsupported model file formats are reported

#### Scenario: Unsupported model format
- **WHEN** a `.kpar` holding a `.xmi` model file is imported
- **THEN** the file is reported unsupported and skipped

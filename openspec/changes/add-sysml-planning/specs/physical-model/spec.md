# Spec Delta

## ADDED Requirements

### Requirement: Planned functions
A logical function whose `StatusInfo` says `open` SHALL NOT be reported as unallocated. When such a function is allocated to code, `sysml physical check` and `sysml validate` SHALL report a warning that the function is built and its status is out of date.

#### Scenario: Function before its code
- **WHEN** an `action def` has the status `open` and no allocation
- **THEN** `sysml physical check` reports nothing for it

#### Scenario: Forgotten status
- **WHEN** an `action def` has the status `open` and an allocation to an existing entry point
- **THEN** `sysml physical check` reports a warning that names the function

#### Scenario: No status
- **WHEN** an `action def` without a status has no allocation
- **THEN** the error is the same as before

### Requirement: Physical init
`sysml physical init` SHALL write `[physical]` with the languages (Rust, TypeScript, Python) and the source folders found in the git repository of the project, and the library `physical/Physical.sysml`, so that `sysml physical extract` works without editing the table.

#### Scenario: Project in a subfolder
- **WHEN** `sysml physical init` runs in `architecture/` of a repository with Rust code in `crates/`
- **THEN** the table has `source = ".."` and `sysml physical extract` exits 0

#### Scenario: Folders left out
- **WHEN** the repository has Rust code in `crates/` and also files that `.gitignore` ignores, tests, `node_modules`, `target`, hidden folders and virtual environments
- **THEN** the table names only the folders with source code, and none of those that are left out

#### Scenario: Library before the first extract
- **WHEN** `sysml physical init` has run and `sysml physical extract` has not
- **THEN** `physical/Physical.sysml` exists, so that `CodeRef` can be used, also for languages that `extract` does not read

#### Scenario: No code
- **WHEN** the repository has no Rust, TypeScript or Python source
- **THEN** the exit code is 0, the answer says that no source code was found, and `physical/Physical.sysml` exists

### Requirement: Physical table to complete
Where no source code is found, `sysml physical init` and `sysml init --with physical` SHALL write a valid `[physical]` table with `languages = []` and comments that say so, what the settings mean and how to fill them in later. The home folder, and a folder without git that has more than 50,000 entries (TBR), SHALL NOT be searched. With such a table `sysml check` SHALL give a hint, and `sysml physical extract` SHALL exit 2 and name `languages`.

#### Scenario: Empty folder
- **WHEN** `sysml init --with physical` runs in an empty folder
- **THEN** the exit code is 0, `sysml.toml` has the table, and `sysml check --strict` exits 0 with the hint `physical-no-language`

#### Scenario: Code comes later
- **WHEN** Rust source is added, nobody edited the table, and `sysml physical init --force` runs
- **THEN** the table names `rust` and its folder, and `sysml physical extract` exits 0


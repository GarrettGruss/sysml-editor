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
`sysml physical init` SHALL write `[physical]` with the languages (Rust, TypeScript, Python) and the source folders found in the git repository of the project, leaving out what `.gitignore` ignores, tests, `node_modules`, `target` and virtual environments. When the project folder is below the repository root, `source` SHALL point to the root. `sysml physical extract` SHALL then work without editing the table.

#### Scenario: Project in a subfolder
- **WHEN** `sysml physical init` runs in `architecture/` of a repository with Rust code in `crates/`
- **THEN** the table has `source = ".."` and `sysml physical extract` exits 0

#### Scenario: No code
- **WHEN** the repository has no Rust, TypeScript or Python source
- **THEN** the exit code is 2 and `sysml.toml` is unchanged


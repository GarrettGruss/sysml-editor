# Spec Delta

## ADDED Requirements

### Requirement: Extensions set up a project at init
After `sysml init` writes `sysml.toml` and the starter model, it SHALL run the init of every registered extension that fits the project and list in its answer what each one added. `--without NAME` leaves one out, `--with NAME` takes one that does not fit, and `--dry-run` writes nothing. With no extension that fits, the files are the same as without extensions.

#### Scenario: Repository with code
- **WHEN** `sysml init` runs in a git repository that holds Rust source
- **THEN** `sysml.toml` has a `[physical]` table and the answer lists it under `physical`

#### Scenario: Unknown extension
- **WHEN** `sysml init --with nope` runs
- **THEN** the exit code is 2, the message names the extensions that exist, and nothing is written

### Requirement: An init writes nothing until every plan is made
`sysml init` SHALL plan and check every extension before it writes any file. An error in one plan, or a path that leaves the git repository of the project (the project folder when there is none), symbolic links included, SHALL exit 2 with nothing written, not even `sysml.toml`. A write that fails halfway SHALL exit 3 and name the files written before it.

#### Scenario: Error in one plan
- **WHEN** `sysml init --with physical` runs in a folder without source code
- **THEN** the exit code is 2, the message says nothing was written, and `sysml.toml` does not exist

#### Scenario: Write fails halfway
- **WHEN** a folder that an extension needs cannot be made after `sysml.toml` was written
- **THEN** the exit code is 3 and the message lists `sysml.toml` as written

### Requirement: An extension is set up in a project that exists
`sysml NAME init` SHALL run the init of one extension in a project that has a `sysml.toml`. A step that is already done is skipped, a file that differs from what the init writes is kept and reported unless `--force` is given, and the comments and order of `sysml.toml` stay. `sysml init` where a `sysml.toml` exists SHALL exit 2 and name these commands.

#### Scenario: Run again
- **WHEN** `sysml physical init` runs twice in a project with Rust source
- **THEN** the second answer reports the table as already done and the file is unchanged

#### Scenario: Manifest exists
- **WHEN** `sysml init` runs where `sysml.toml` exists
- **THEN** the exit code is 2 and the message names `sysml physical init`

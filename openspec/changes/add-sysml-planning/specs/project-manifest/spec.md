# Spec Delta

## ADDED Requirements

### Requirement: Extensions set up a project at init
After `sysml init` writes `sysml.toml` and the starter model, it SHALL run the init of every registered extension that fits the project and list in its answer what each one added. `--without NAME` leaves one out, `--with NAME` takes one that does not fit by itself, and `--dry-run` writes nothing. With no extension that fits, the files are the same as without extensions.

#### Scenario: Repository with code
- **WHEN** `sysml init` runs in a git repository that holds Rust source
- **THEN** `sysml.toml` has a `[physical]` table and the answer lists it under `physical`

#### Scenario: Unknown extension
- **WHEN** `sysml init --with nope` runs
- **THEN** the exit code is 2, the message names the extensions that exist, and nothing is written

### Requirement: An init writes nothing until every plan is made
`sysml init` SHALL plan and check every extension before it writes any file. An error in one plan, or a path that leaves the git repository of the project (the project folder when there is none), symbolic links included, SHALL exit 2 with nothing written, not even `sysml.toml`. A write that fails halfway SHALL exit 3 and name the files written before it; `sysml.toml` is written last, so that the command can be run again.

#### Scenario: Error in one plan
- **WHEN** an extension needs a folder where a file is
- **THEN** the exit code is 2, the message says nothing was written, and `sysml.toml` does not exist

#### Scenario: Write fails halfway
- **WHEN** a file of an extension cannot be written after `model.sysml` was written
- **THEN** the exit code is 3, the message lists `model.sysml` as written, and `sysml.toml` does not exist

### Requirement: An extension is set up in a project that exists
`sysml NAME init` SHALL run the init of one extension in a project that has a `sysml.toml`. A step that is already done is skipped, a file that differs from what the init writes is kept and reported unless `--force` is given, and the comments and order of `sysml.toml` stay. `sysml init` where a `sysml.toml` exists SHALL exit 2 and name these commands.

#### Scenario: Run again
- **WHEN** `sysml physical init` runs twice in a project with Rust source
- **THEN** the second answer reports the table as already done and the file is unchanged

#### Scenario: Manifest exists
- **WHEN** `sysml init` runs where `sysml.toml` exists
- **THEN** the exit code is 2 and the message names `sysml physical init`

### Requirement: Forced init keeps what a person wrote
`sysml NAME init --force` SHALL replace a file that differs from what the init writes, and a table of `sysml.toml` only when an earlier init wrote it and nobody edited it since. A table that a person wrote or edited SHALL stay, and the answer says so. The rest of `sysml.toml` SHALL stay byte for byte, its line ends (LF or CRLF) included.

#### Scenario: Edited table
- **WHEN** a person adds `depth = "all"` to the table that `sysml physical init` wrote, and `sysml physical init --force` runs
- **THEN** the exit code is 0, `sysml.toml` is unchanged, and the answer reports the table as `kept`

#### Scenario: Table nobody edited
- **WHEN** the source folders changed since `sysml physical init` wrote the table, and `sysml physical init --force` runs
- **THEN** the table names the folders of now and the rest of `sysml.toml` is unchanged

### Requirement: Commands of the extensions come from the registry
The command `sysml NAME init` of each extension, its help and examples, the names that `--with` and `--without` take and the message of `sysml init` where a `sysml.toml` exists SHALL come from the one list of registered extensions, so that a new extension adds one line to it and no command of its own.

#### Scenario: Second extension
- **WHEN** an extension `second` is added to the list and nothing else changes
- **THEN** `sysml second init` runs its init and `sysml second init -h` shows its help

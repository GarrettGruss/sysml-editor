# cli Specification

## Purpose
The `sysml` command line: parse, validate, edit, query and tool commands that work with or without a running server.

## Requirements

### Requirement: CLI commands
The `sysml` CLI SHALL provide `parse`, `validate`, `check`, `apply`, `create`, `fmt` (alias `format`), `index`, `query`, `rename`, `delete`, `set`, `relate`, `tool`, `diagram check`, `diagram migrate`, `diagrams`, `physical`, `model`, `server`, `mcp`, `skills` and the project commands `init`, `add`, `remove`, `lock`, `sync`, `tree`, `export`, `import` and `project check`, built on the same core as the language server, and SHALL run without VS Code.

#### Scenario: Validate in CI
- **WHEN** `sysml validate --format json` runs on a workspace with an error
- **THEN** it prints the diagnostics and exits with status 1

#### Scenario: Create
- **WHEN** `sysml create part Engine --in Vehicle --file model.sysml` runs
- **THEN** the declaration is added by a minimal text edit and the file still parses

### Requirement: Machine-readable output
With `--format json` each command SHALL print exactly one JSON object on stdout that validates against `schemas/cli.schema.json`, and SHALL print logs only to stderr.

#### Scenario: Envelope
- **WHEN** any command runs with `--format json`
- **THEN** stdout holds an object with `schemaVersion`, `command`, `ok`, `data` and `diagnostics`

#### Scenario: CI schema check
- **WHEN** the CLI test suite runs
- **THEN** each command's output is validated against its schema definition and a failure fails the build

### Requirement: Diagnostic object
Every diagnostic SHALL carry file, range, severity, code and message, with 0-based line and character positions.

#### Scenario: Syntax error
- **WHEN** a file has a syntax error
- **THEN** the diagnostic has severity `error`, the code `syntax-error` and the range of the offending token

### Requirement: Exit codes
The CLI SHALL exit 0 on success, 1 when diagnostics reach the `--fail-on` severity, 2 on a usage error, 3 on an IO or internal error and 4 when a required server is unavailable.

#### Scenario: Usage error
- **WHEN** an unknown flag is passed
- **THEN** the exit status is 2 and usage is printed to stderr

#### Scenario: Warnings only
- **WHEN** only warnings exist and `--fail-on error` is in effect
- **THEN** the exit status is 0

### Requirement: MCP and skills commands
`sysml mcp` SHALL run the MCP server on stdio, `sysml mcp install` SHALL register it with the agent configuration and `sysml mcp status` SHALL list the live servers. `sysml skills` SHALL install the bundled skills into `~/.claude/skills`, into `./.claude/skills` with `-p` (`--local`) or into the folder of `-d`, and SHALL overwrite a skill that differs only with `-f`.

#### Scenario: Skills install
- **WHEN** `sysml skills -p` runs
- **THEN** the skills are installed into `./.claude/skills`

### Requirement: CLI as the agent interface for model work
Every model tool in `schemas/mcp-tools.schema.json` SHALL be reachable from the CLI, through a named verb or `sysml tool NAME`, going to the running workspace server when one exists and otherwise running headless on disk. Tools that need the live session SHALL NOT be offered by the CLI.

#### Scenario: Same result as MCP
- **WHEN** the same rename runs through `sysml rename --format json` and through the MCP tool on the same fixture
- **THEN** the resulting `data` and the resulting file text are identical

#### Scenario: Unsaved buffer
- **WHEN** a server is running with an unsaved edit and `sysml query --format json` runs
- **THEN** the result includes the unsaved element, and `data.unsaved` lists the files read from the editor

#### Scenario: Nothing unsaved
- **WHEN** a server is running with no unsaved edit and `sysml query` or `sysml validate` runs
- **THEN** the output and the exit code are those of the same command with no server

#### Scenario: Server does not answer
- **WHEN** `sysml query` or `sysml validate` gets no answer from the live server within 10 seconds
- **THEN** it exits 4 and says so

#### Scenario: No server
- **WHEN** no server is running and `sysml create` runs
- **THEN** it edits the file on disk with the same validation as the tool

#### Scenario: Refusal
- **WHEN** a verb targets a file with a syntax error
- **THEN** it changes nothing, reports the reason and exits 1

#### Scenario: Generic verb
- **WHEN** `sysml tool sysml_set_transition --args JSON --format json` runs
- **THEN** `data` equals the MCP tool output, and a name of a `sysml_ui_*` tool exits 2 listing the valid names

#### Scenario: Contract test
- **WHEN** the contract test suite runs
- **THEN** each model operation is run through the CLI and MCP and a difference fails the build

### Requirement: CLI output equals MCP output
With `--format json`, `data` of `rename`, `delete`, `set`, `relate` and `tool` SHALL equal the matching MCP tool's output. `query`, `create` and `validate` SHALL return the CLI-defined result objects in `schemas/cli.schema.json`, reporting the same elements, edits and diagnostics as the tools they compose. The CLI SHALL apply the same validation and refusal rules as the tool.

#### Scenario: Equal data
- **WHEN** `sysml rename --format json` and the MCP rename tool run on the same model
- **THEN** `data` equals the tool output

#### Scenario: Same facts
- **WHEN** `sysml query --qualified-name Vehicle::engine --format json` and the MCP get-element tool run on the same model
- **THEN** the element, kind and range they report are identical

### Requirement: Explicit server selection
Commands that reach a server SHALL accept `--pid PID`, `--prefer-dev` and the environment variable `SYSML_SERVER_PID`, and SHALL fail with exit 4 and a listing when several live servers match and none was chosen.

#### Scenario: Ambiguous
- **WHEN** two live servers match the workspace and `sysml query` runs with no selector
- **THEN** it prints each server's pid, extension and server version, start time and dev-host flag, and exits 4

#### Scenario: Chosen by pid
- **WHEN** the same command runs with `--pid` naming one of them
- **THEN** it uses that server

#### Scenario: Prefer dev
- **WHEN** one match is an Extension Development Host and `--prefer-dev` is given
- **THEN** the development host is used

### Requirement: Server status listing
`sysml mcp status` and `sysml server status` SHALL list every live server with pid, extension, server version, start time and dev-host flag.

#### Scenario: Status
- **WHEN** `sysml server status --format json` runs with two servers live
- **THEN** `data.servers` holds both records

### Requirement: Help with examples
Every command and subcommand's `-h`/`--help` output SHALL end with an `Examples` section of two or three runnable examples, in the style of the Azure CLI. Each example has a one-line description followed by the command. Examples SHALL use only the documented flags and SHALL include at least one `--format json` example where the command produces data. The examples SHALL also be published in `schemas/cli.schema.json`, so agents can read them without running the CLI.

#### Scenario: Help shows examples
- **WHEN** a user runs `sysml query -h`
- **THEN** the output ends with an `Examples` section holding two or three described, runnable `sysml query` commands, at least one with `--format json`

#### Scenario: Examples stay valid
- **WHEN** the CLI test suite runs
- **THEN** every example in every help text is parsed against the command's flags and fails the build if it uses an unknown command or flag

### Requirement: Check command
The `sysml` CLI SHALL provide `check [files...] [--dodaf] [--strict] [--format json|text]` that parses, resolves and runs the semantic rules, prints one problem list with file:line:col, code, message and fix hint, and exits 0 with no errors, 1 with errors (with `--strict` also with warnings), 2 on a usage error, 3 on an I/O error.

#### Scenario: Inherited feature changed
- **WHEN** a usage changes a feature it inherits from its definition
- **THEN** check reports an error at that position with a hint to change the definition and exits 1

#### Scenario: DoDAF gaps
- **WHEN** `--dodaf` runs on a model with plan gaps and no errors
- **THEN** the gaps are listed as warnings and the exit status is 0

### Requirement: Apply command
The `sysml` CLI SHALL provide `apply --ops <file.json|->` running tool operations in one transaction, through the live workspace server when there is one (`--pid`, `--prefer-dev`).

#### Scenario: Stdin
- **WHEN** `--ops -` is given a JSON list on stdin
- **THEN** the operations run as one transaction and the check list is printed

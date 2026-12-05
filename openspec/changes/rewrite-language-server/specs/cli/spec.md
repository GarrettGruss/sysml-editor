## ADDED Requirements

### Requirement: CLI commands
The `sysml` CLI SHALL provide `parse`, `validate`, `create`, `format`, `index`, `query`, `diagram migrate`, `server`, `mcp` and `skills`, built on the same core as the language server, and SHALL run without VS Code.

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
- **THEN** the diagnostic has severity `error`, a `syntax` code and the range of the offending token

### Requirement: Exit codes
The CLI SHALL exit 0 on success, 1 when diagnostics reach the `--fail-on` severity, 2 on a usage error, 3 on an IO or internal error and 4 when a required server is unavailable.

#### Scenario: Usage error
- **WHEN** an unknown flag is passed
- **THEN** the exit status is 2 and usage is printed to stderr

#### Scenario: Warnings only
- **WHEN** only warnings exist and `--fail-on error` is in effect
- **THEN** the exit status is 0

### Requirement: Existing commands kept
`sysml mcp` and `sysml skills` SHALL keep their current options and behavior.

#### Scenario: Skills install
- **WHEN** `sysml skills -p` runs
- **THEN** the skills are installed into `./.claude/skills` as before

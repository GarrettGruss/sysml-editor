_Exported from package `ReqCli` on 2026-12-22T23:40:15Z. A snapshot: regenerate it to refresh._

# ReqCli <!-- qn: ReqCli -->

1 **CLI CliCapability** (requirement) <!-- qn: ReqCli::CliCapability -->

The `sysml` command line: parse, validate, edit, query and tool commands that work with or without a running server.

- Satisfied by: Cli, RustCore

1.1 **CLI-01 CLICommands** (requirement) <!-- qn: ReqCli::CliCapability::CLICommands -->

The `sysml` CLI SHALL provide `parse`, `validate`, `check`, `apply`, `create`, `fmt` (alias `format`), `index`, `query`, `rename`, `delete`, `set`, `relate`, `tool`, `diagram check`, `diagram migrate`, `diagrams`, `physical`, `model`, `server`, `mcp`, `skills` and the project commands `init`, `add`, `remove`, `lock`, `sync`, `tree`, `export`, `import` and `project check`, built on the same core as the language server, and SHALL run without VS Code.

- Satisfied by: Cli, DocumentsSnapshot

1.1.1 **CLI-01.1 ValidateInCI** (requirement) <!-- qn: ReqCli::CliCapability::CLICommands::ValidateInCI -->

WHEN `sysml validate --format json` runs on a workspace with an error THEN it prints the diagnostics and exits with status 1

1.1.2 **CLI-01.2 Create** (requirement) <!-- qn: ReqCli::CliCapability::CLICommands::Create -->

WHEN `sysml create part Engine --in Vehicle --file model.sysml` runs THEN the declaration is added by a minimal text edit and the file still parses

1.2 **CLI-02 MachineReadableOutput** (requirement) <!-- qn: ReqCli::CliCapability::MachineReadableOutput -->

With `--format json` each command SHALL print exactly one JSON object on stdout that validates against `schemas/cli.schema.json`, and SHALL print logs only to stderr.

- Satisfied by: Dispatch

1.2.1 **CLI-02.1 Envelope** (requirement) <!-- qn: ReqCli::CliCapability::MachineReadableOutput::Envelope -->

WHEN any command runs with `--format json` THEN stdout holds an object with `schemaVersion`, `command`, `ok`, `data` and `diagnostics`

1.2.2 **CLI-02.2 CISchemaCheck** (requirement) <!-- qn: ReqCli::CliCapability::MachineReadableOutput::CISchemaCheck -->

WHEN the CLI test suite runs THEN each command's output is validated against its schema definition and a failure fails the build

1.3 **CLI-03 DiagnosticObject** (requirement) <!-- qn: ReqCli::CliCapability::DiagnosticObject -->

Every diagnostic SHALL carry file, range, severity, code and message, with 0-based line and character positions.

- Satisfied by: Dispatch, Facade

1.3.1 **CLI-03.1 SyntaxError** (requirement) <!-- qn: ReqCli::CliCapability::DiagnosticObject::SyntaxError -->

WHEN a file has a syntax error THEN the diagnostic has severity `error`, the code `syntax-error` and the range of the offending token

1.4 **CLI-04 ExitCodes** (requirement) <!-- qn: ReqCli::CliCapability::ExitCodes -->

The CLI SHALL exit 0 on success, 1 when diagnostics reach the `--fail-on` severity, 2 on a usage error, 3 on an IO or internal error and 4 when a required server is unavailable.

- Satisfied by: Dispatch

1.4.1 **CLI-04.1 UsageError** (requirement) <!-- qn: ReqCli::CliCapability::ExitCodes::UsageError -->

WHEN an unknown flag is passed THEN the exit status is 2 and usage is printed to stderr

1.4.2 **CLI-04.2 WarningsOnly** (requirement) <!-- qn: ReqCli::CliCapability::ExitCodes::WarningsOnly -->

WHEN only warnings exist and `--fail-on error` is in effect THEN the exit status is 0

1.5 **CLI-05 MCPAndSkillsCommands** (requirement) <!-- qn: ReqCli::CliCapability::MCPAndSkillsCommands -->

`sysml mcp` SHALL run the MCP server on stdio, `sysml mcp install` SHALL register it with the agent configuration and `sysml mcp status` SHALL list the live servers. `sysml skills` SHALL install the bundled skills into `~/.claude/skills`, into `./.claude/skills` with `-p` (`--local`) or into the folder of `-d`, and SHALL overwrite a skill that differs only with `-f`.

- Satisfied by: SysmlMcpCommand, SkillsInstall

1.5.1 **CLI-05.1 SkillsInstall** (requirement) <!-- qn: ReqCli::CliCapability::MCPAndSkillsCommands::SkillsInstall -->

WHEN `sysml skills -p` runs THEN the skills are installed into `./.claude/skills`

1.6 **CLI-06 CLIAsTheAgentInterfaceForModelWork** (requirement) <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork -->

Every model tool in `schemas/mcp-tools.schema.json` SHALL be reachable from the CLI, through a named verb or `sysml tool NAME`, going to the running workspace server when one exists and otherwise running headless on disk. Tools that need the live session SHALL NOT be offered by the CLI.

- Satisfied by: ModelVerbs, HeadlessAccess

1.6.1 **CLI-06.1 SameResultAsMCP** (requirement) <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::SameResultAsMCP -->

WHEN the same rename runs through `sysml rename --format json` and through the MCP tool on the same fixture THEN the resulting `data` and the resulting file text are identical

1.6.2 **CLI-06.2 UnsavedBuffer** (requirement) <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::UnsavedBuffer -->

WHEN a server is running with an unsaved edit and `sysml query --format json` runs THEN the result includes the unsaved element, and `data.unsaved` lists the files read from the editor

1.6.3 **CLI-06.3 NothingUnsaved** (requirement) <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::NothingUnsaved -->

WHEN a server is running with no unsaved edit and `sysml query` or `sysml validate` runs THEN the output and the exit code are those of the same command with no server

1.6.4 **CLI-06.4 ServerDoesNotAnswer** (requirement) <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::ServerDoesNotAnswer -->

WHEN `sysml query` or `sysml validate` gets no answer from the live server within 10 seconds THEN it exits 4 and says so

1.6.5 **CLI-06.5 NoServer** (requirement) <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::NoServer -->

WHEN no server is running and `sysml create` runs THEN it edits the file on disk with the same validation as the tool

1.6.6 **CLI-06.6 Refusal** (requirement) <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::Refusal -->

WHEN a verb targets a file with a syntax error THEN it changes nothing, reports the reason and exits 1

1.6.7 **CLI-06.7 GenericVerb** (requirement) <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::GenericVerb -->

WHEN `sysml tool sysml_set_transition --args JSON --format json` runs THEN `data` equals the MCP tool output, and a name of a `sysml_ui_*` tool exits 2 listing the valid names

1.6.8 **CLI-06.8 ContractTest** (requirement) <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::ContractTest -->

WHEN the contract test suite runs THEN each model operation is run through the CLI and MCP and a difference fails the build

1.7 **CLI-07 CLIOutputEqualsMCPOutput** (requirement) <!-- qn: ReqCli::CliCapability::CLIOutputEqualsMCPOutput -->

With `--format json`, `data` of `rename`, `delete`, `set`, `relate` and `tool` SHALL equal the matching MCP tool's output. `query`, `create` and `validate` SHALL return the CLI-defined result objects in `schemas/cli.schema.json`, reporting the same elements, edits and diagnostics as the tools they compose. The CLI SHALL apply the same validation and refusal rules as the tool.

- Satisfied by: ModelVerbs, ToolDispatch

1.7.1 **CLI-07.1 EqualData** (requirement) <!-- qn: ReqCli::CliCapability::CLIOutputEqualsMCPOutput::EqualData -->

WHEN `sysml rename --format json` and the MCP rename tool run on the same model THEN `data` equals the tool output

1.7.2 **CLI-07.2 SameFacts** (requirement) <!-- qn: ReqCli::CliCapability::CLIOutputEqualsMCPOutput::SameFacts -->

WHEN `sysml query --qualified-name Vehicle::engine --format json` and the MCP get-element tool run on the same model THEN the element, kind and range they report are identical

1.8 **CLI-08 ExplicitServerSelection** (requirement) <!-- qn: ReqCli::CliCapability::ExplicitServerSelection -->

Commands that reach a server SHALL accept `--pid PID`, `--prefer-dev` and the environment variable `SYSML_SERVER_PID`, and SHALL fail with exit 4 and a listing when several live servers match and none was chosen.

- Satisfied by: HeadlessAccess, Dispatch

1.8.1 **CLI-08.1 Ambiguous** (requirement) <!-- qn: ReqCli::CliCapability::ExplicitServerSelection::Ambiguous -->

WHEN two live servers match the workspace and `sysml query` runs with no selector THEN it prints each server's pid, extension and server version, start time and dev-host flag, and exits 4

1.8.2 **CLI-08.2 ChosenByPid** (requirement) <!-- qn: ReqCli::CliCapability::ExplicitServerSelection::ChosenByPid -->

WHEN the same command runs with `--pid` naming one of them THEN it uses that server

1.8.3 **CLI-08.3 PreferDev** (requirement) <!-- qn: ReqCli::CliCapability::ExplicitServerSelection::PreferDev -->

WHEN one match is an Extension Development Host and `--prefer-dev` is given THEN the development host is used

1.9 **CLI-09 ServerStatusListing** (requirement) <!-- qn: ReqCli::CliCapability::ServerStatusListing -->

`sysml mcp status` and `sysml server status` SHALL list every live server with pid, extension, server version, start time and dev-host flag.

- Satisfied by: ServerCommands, SysmlMcpCommand

1.9.1 **CLI-09.1 Status** (requirement) <!-- qn: ReqCli::CliCapability::ServerStatusListing::Status -->

WHEN `sysml server status --format json` runs with two servers live THEN `data.servers` holds both records

1.10 **CLI-10 HelpWithExamples** (requirement) <!-- qn: ReqCli::CliCapability::HelpWithExamples -->

Every command and subcommand's `-h`/`--help` output SHALL end with an `Examples` section of two or three runnable examples, in the style of the Azure CLI. Each example has a one-line description followed by the command. Examples SHALL use only the documented flags and SHALL include at least one `--format json` example where the command produces data. The examples SHALL also be published in `schemas/cli.schema.json`, so agents can read them without running the CLI.

- Satisfied by: Dispatch

1.10.1 **CLI-10.1 HelpShowsExamples** (requirement) <!-- qn: ReqCli::CliCapability::HelpWithExamples::HelpShowsExamples -->

WHEN a user runs `sysml query -h` THEN the output ends with an `Examples` section holding two or three described, runnable `sysml query` commands, at least one with `--format json`

1.10.2 **CLI-10.2 ExamplesStayValid** (requirement) <!-- qn: ReqCli::CliCapability::HelpWithExamples::ExamplesStayValid -->

WHEN the CLI test suite runs THEN every example in every help text is parsed against the command's flags and fails the build if it uses an unknown command or flag

1.11 **CLI-11 CheckCommand** (requirement) <!-- qn: ReqCli::CliCapability::CheckCommand -->

The `sysml` CLI SHALL provide `check [files...] [--dodaf] [--strict] [--format json|text]` that parses, resolves and runs the semantic rules, prints one problem list with file:line:col, code, message and fix hint, and exits 0 with no errors, 1 with errors (with `--strict` also with warnings), 2 on a usage error, 3 on an I/O error.

- Satisfied by: CheckAndFormat, CheckReport

1.11.1 **CLI-11.1 InheritedFeatureChanged** (requirement) <!-- qn: ReqCli::CliCapability::CheckCommand::InheritedFeatureChanged -->

WHEN a usage changes a feature it inherits from its definition THEN check reports an error at that position with a hint to change the definition and exits 1

1.11.2 **CLI-11.2 DoDAFGaps** (requirement) <!-- qn: ReqCli::CliCapability::CheckCommand::DoDAFGaps -->

WHEN `--dodaf` runs on a model with plan gaps and no errors THEN the gaps are listed as warnings and the exit status is 0

1.12 **CLI-12 ApplyCommand** (requirement) <!-- qn: ReqCli::CliCapability::ApplyCommand -->

The `sysml` CLI SHALL provide `apply --ops <file.json|->` running tool operations in one transaction, through the live workspace server when there is one (`--pid`, `--prefer-dev`).

- Satisfied by: ModelVerbs, BatchApply

1.12.1 **CLI-12.1 Stdin** (requirement) <!-- qn: ReqCli::CliCapability::ApplyCommand::Stdin -->

WHEN `--ops -` is given a JSON list on stdin THEN the operations run as one transaction and the check list is printed

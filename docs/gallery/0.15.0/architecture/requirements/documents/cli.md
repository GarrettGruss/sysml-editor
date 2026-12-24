_Exported from package `ReqCli` on 2026-12-24T15:22:29Z. A snapshot: regenerate it to refresh._

# ReqCli <!-- qn: ReqCli -->

1 **CLI CliCapability** (requirement) <!-- qn: ReqCli::CliCapability -->

The `sysml` command line: parse, validate, edit, query and tool commands that work with or without a running server.

1.1 **CLI-01 CLICommands** (requirement) <!-- qn: ReqCli::CliCapability::CLICommands -->

The `sysml` CLI SHALL provide `parse`, `validate`, `check`, `apply`, `create`, `fmt` (alias `format`), `index`, `query`, `rename`, `delete`, `set`, `relate`, `tool`, `diagram check`, `diagram migrate`, `diagrams`, `physical`, `model`, `server`, `mcp`, `skills` and the project commands `init`, `add`, `remove`, `lock`, `sync`, `tree`, `export`, `import` and `project check`, built on the same core as the language server, and SHALL run without VS Code.

- Satisfied by: Cli, DocumentsSnapshot

Scenarios:

- **CLI-01.1 ValidateInCI** <!-- qn: ReqCli::CliCapability::CLICommands::ValidateInCI -->
  WHEN `sysml validate --format json` runs on a workspace with an error THEN it prints the diagnostics and exits with status 1
  Method: none
- **CLI-01.2 Create** <!-- qn: ReqCli::CliCapability::CLICommands::Create -->
  WHEN `sysml create part Engine --in Vehicle --file model.sysml` runs THEN the declaration is added by a minimal text edit and the file still parses
  Method: none

1.2 **CLI-02 MachineReadableOutput** (requirement) <!-- qn: ReqCli::CliCapability::MachineReadableOutput -->

With `--format json` each command SHALL print exactly one JSON object on stdout that validates against the CLI schema, and SHALL print logs only to stderr.

- Satisfied by: Dispatch

Artifacts:

- **cliSchema** (contract) cli/cli.schema.json <!-- qn: ReqCli::cliSchema -->

Scenarios:

- **CLI-02.1 Envelope** <!-- qn: ReqCli::CliCapability::MachineReadableOutput::Envelope -->
  WHEN any command runs with `--format json` THEN stdout holds an object with `schemaVersion`, `command`, `ok`, `data` and `diagnostics`
  Method: test; test: crates/sysml-cli/tests/cli.rs every_command_answer_validates_against_the_schema
- **CLI-02.2 CISchemaCheck** <!-- qn: ReqCli::CliCapability::MachineReadableOutput::CISchemaCheck -->
  WHEN the CLI test suite runs THEN each command's output is validated against its schema definition and a failure fails the build
  Method: test; test: crates/sysml-cli/tests/cli.rs every_command_answer_validates_against_the_schema

1.3 **CLI-03 DiagnosticObject** (requirement) <!-- qn: ReqCli::CliCapability::DiagnosticObject -->

Every diagnostic SHALL carry file, range, severity, code and message, with 0-based line and character positions.

- Satisfied by: Dispatch, Facade

Scenarios:

- **CLI-03.1 SyntaxError** <!-- qn: ReqCli::CliCapability::DiagnosticObject::SyntaxError -->
  WHEN a file has a syntax error THEN the diagnostic has severity `error`, the code `syntax-error` and the range of the offending token
  Method: none

1.4 **CLI-04 ExitCodes** (requirement) <!-- qn: ReqCli::CliCapability::ExitCodes -->

The CLI SHALL exit 0 on success, 1 when diagnostics reach the `--fail-on` severity, 2 on a usage error, 3 on an IO or internal error and 4 when a required server is unavailable.

- Satisfied by: Dispatch

Scenarios:

- **CLI-04.1 UsageError** <!-- qn: ReqCli::CliCapability::ExitCodes::UsageError -->
  WHEN an unknown flag is passed THEN the exit status is 2 and usage is printed to stderr
  Method: none
- **CLI-04.2 WarningsOnly** <!-- qn: ReqCli::CliCapability::ExitCodes::WarningsOnly -->
  WHEN only warnings exist and `--fail-on error` is in effect THEN the exit status is 0
  Method: none

1.5 **CLI-05 MCPAndSkillsCommands** (requirement) <!-- qn: ReqCli::CliCapability::MCPAndSkillsCommands -->

`sysml mcp` SHALL run the MCP server on stdio, `sysml mcp install` SHALL register it with the agent configuration and `sysml mcp status` SHALL list the live servers. `sysml skills` SHALL install the bundled skills into `~/.claude/skills`, into `./.claude/skills` with `-p` (`--local`) or into the folder of `-d`, and SHALL overwrite a skill that differs only with `-f`.

- Satisfied by: SysmlMcpCommand, SkillsInstall

Scenarios:

- **CLI-05.1 SkillsInstall** <!-- qn: ReqCli::CliCapability::MCPAndSkillsCommands::SkillsInstall -->
  WHEN `sysml skills -p` runs THEN the skills are installed into `./.claude/skills`
  Method: none

1.6 **CLI-06 CLIAsTheAgentInterfaceForModelWork** (requirement) <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork -->

Every model tool in `schemas/mcp-tools.schema.json` SHALL be reachable from the CLI, through a named verb or `sysml tool NAME`, going to the running workspace server when one exists and otherwise running headless on disk. Tools that need the live session SHALL NOT be offered by the CLI.

- Satisfied by: ModelVerbs, HeadlessAccess

Scenarios:

- **CLI-06.1 SameResultAsMCP** <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::SameResultAsMCP -->
  WHEN the same rename runs through `sysml rename --format json` and through the MCP tool on the same fixture THEN the resulting `data` and the resulting file text are identical
  Method: none
- **CLI-06.2 UnsavedBuffer** <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::UnsavedBuffer -->
  WHEN a server is running with an unsaved edit and `sysml query --format json` runs THEN the result includes the unsaved element, and `data.unsaved` lists the files read from the editor
  Method: none
- **CLI-06.3 NothingUnsaved** <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::NothingUnsaved -->
  WHEN a server is running with no unsaved edit and `sysml query` or `sysml validate` runs THEN the output and the exit code are those of the same command with no server
  Method: none
- **CLI-06.4 ServerDoesNotAnswer** <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::ServerDoesNotAnswer -->
  WHEN `sysml query` or `sysml validate` gets no answer from the live server within 10 seconds THEN it exits 4 and says so
  Method: none
- **CLI-06.5 NoServer** <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::NoServer -->
  WHEN no server is running and `sysml create` runs THEN it edits the file on disk with the same validation as the tool
  Method: none
- **CLI-06.6 Refusal** <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::Refusal -->
  WHEN a verb targets a file with a syntax error THEN it changes nothing, reports the reason and exits 1
  Method: none
- **CLI-06.7 GenericVerb** <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::GenericVerb -->
  WHEN `sysml tool sysml_set_transition --args JSON --format json` runs THEN `data` equals the MCP tool output, and a name of a `sysml_ui_*` tool exits 2 listing the valid names
  Method: none
- **CLI-06.8 ContractTest** <!-- qn: ReqCli::CliCapability::CLIAsTheAgentInterfaceForModelWork::ContractTest -->
  WHEN the contract test suite runs THEN each model operation is run through the CLI and MCP and a difference fails the build
  Method: none

1.7 **CLI-07 CLIOutputEqualsMCPOutput** (requirement) <!-- qn: ReqCli::CliCapability::CLIOutputEqualsMCPOutput -->

With `--format json`, `data` of `rename`, `delete`, `set`, `relate` and `tool` SHALL equal the matching MCP tool's output. `query`, `create` and `validate` SHALL return the CLI-defined result objects in the CLI schema, reporting the same elements, edits and diagnostics as the tools they compose. The CLI SHALL apply the same validation and refusal rules as the tool.

- Satisfied by: ModelVerbs, ToolDispatch

Artifacts:

- **cliSchema** (contract) cli/cli.schema.json <!-- qn: ReqCli::cliSchema -->

Scenarios:

- **CLI-07.1 EqualData** <!-- qn: ReqCli::CliCapability::CLIOutputEqualsMCPOutput::EqualData -->
  WHEN `sysml rename --format json` and the MCP rename tool run on the same model THEN `data` equals the tool output
  Method: test; test: crates/sysml-cli/tests/parity.rs verbs_write_what_the_mcp_tool_writes
- **CLI-07.2 SameFacts** <!-- qn: ReqCli::CliCapability::CLIOutputEqualsMCPOutput::SameFacts -->
  WHEN `sysml query --qualified-name Vehicle::engine --format json` and the MCP get-element tool run on the same model THEN `qualifiedName`, `file`, `startLine` and `endLine` (counted from 1) are equal, and `keyword` of `query` equals `kind` of the tool (`part`, or `part def` for a definition)
  Method: test; test: crates/sysml-cli/tests/parity.rs query_and_get_element_agree_on_every_kind_of_element
- **CLI-07.3 CreateAndValidate** <!-- qn: ReqCli::CliCapability::CLIOutputEqualsMCPOutput::CreateAndValidate -->
  WHEN `sysml create` and `sysml validate` run beside the MCP create and validate tools on the same model THEN they report the same created element, the same files edited, and the same diagnostics (message, severity, file, line)
  Method: test; test: crates/sysml-cli/tests/parity.rs create_and_validate_report_what_the_tools_report

1.8 **CLI-08 ExplicitServerSelection** (requirement) <!-- qn: ReqCli::CliCapability::ExplicitServerSelection -->

Commands that reach a server SHALL accept `--pid PID`, `--prefer-dev` and the environment variable `SYSML_SERVER_PID`, and SHALL fail with exit 4 and a listing when several live servers match and none was chosen.

- Satisfied by: HeadlessAccess, Dispatch

Scenarios:

- **CLI-08.1 Ambiguous** <!-- qn: ReqCli::CliCapability::ExplicitServerSelection::Ambiguous -->
  WHEN two live servers match the workspace and `sysml query` runs with no selector THEN it prints each server's pid, extension and server version, start time and dev-host flag, and exits 4
  Method: none
- **CLI-08.2 ChosenByPid** <!-- qn: ReqCli::CliCapability::ExplicitServerSelection::ChosenByPid -->
  WHEN the same command runs with `--pid` naming one of them THEN it uses that server
  Method: none
- **CLI-08.3 PreferDev** <!-- qn: ReqCli::CliCapability::ExplicitServerSelection::PreferDev -->
  WHEN one match is an Extension Development Host and `--prefer-dev` is given THEN the development host is used
  Method: none

1.9 **CLI-09 ServerStatusListing** (requirement) <!-- qn: ReqCli::CliCapability::ServerStatusListing -->

`sysml mcp status` and `sysml server status` SHALL list every live server with pid, extension, server version, start time and dev-host flag.

- Satisfied by: ServerCommands, SysmlMcpCommand

Scenarios:

- **CLI-09.1 Status** <!-- qn: ReqCli::CliCapability::ServerStatusListing::Status -->
  WHEN `sysml server status --format json` runs with two servers live THEN `data.servers` holds both records
  Method: none

1.10 **CLI-10 HelpWithExamples** (requirement) <!-- qn: ReqCli::CliCapability::HelpWithExamples -->

Every command and subcommand's `-h`/`--help` output SHALL end with an `Examples` section of two or three runnable examples, in the style of the Azure CLI. Each example has a one-line description followed by the command. Examples SHALL use only the documented flags and SHALL include at least one `--format json` example where the command produces data. The examples SHALL also be published in the CLI schema, so agents can read them without running the CLI.

- Satisfied by: Dispatch

Artifacts:

- **cliSchema** (contract) cli/cli.schema.json <!-- qn: ReqCli::cliSchema -->

Scenarios:

- **CLI-10.1 HelpShowsExamples** <!-- qn: ReqCli::CliCapability::HelpWithExamples::HelpShowsExamples -->
  WHEN a user runs `sysml query -h` THEN the output ends with an `Examples` section holding two or three described, runnable `sysml query` commands, at least one with `--format json`
  Method: test; test: crates/sysml-cli/tests/cli.rs help_ends_with_examples
- **CLI-10.2 ExamplesStayValid** <!-- qn: ReqCli::CliCapability::HelpWithExamples::ExamplesStayValid -->
  WHEN the CLI test suite runs THEN every example in every help text is parsed against the command's flags and fails the build if it uses an unknown command or flag
  Method: test; test: crates/sysml-cli/src/help.rs every_command_has_parsable_examples_with_json_where_data_is_returned

1.11 **CLI-11 CheckCommand** (requirement) <!-- qn: ReqCli::CliCapability::CheckCommand -->

The `sysml` CLI SHALL provide `check [files...] [--dodaf] [--strict] [--format json|text]` that parses, resolves and runs the semantic rules, prints one problem list with file:line:col, code, message and fix hint, and exits 0 with no errors, 1 with errors (with `--strict` also with warnings), 2 on a usage error, 3 on an I/O error.

- Satisfied by: CheckAndFormat, CheckReport

Scenarios:

- **CLI-11.1 InheritedFeatureChanged** <!-- qn: ReqCli::CliCapability::CheckCommand::InheritedFeatureChanged -->
  WHEN a usage changes a feature it inherits from its definition THEN check reports an error at that position with a hint to change the definition and exits 1
  Method: none
- **CLI-11.2 DoDAFGaps** <!-- qn: ReqCli::CliCapability::CheckCommand::DoDAFGaps -->
  WHEN `--dodaf` runs on a model with plan gaps and no errors THEN the gaps are listed as warnings and the exit status is 0
  Method: none

1.12 **CLI-12 ApplyCommand** (requirement) <!-- qn: ReqCli::CliCapability::ApplyCommand -->

The `sysml` CLI SHALL provide `apply --ops <file.json|->` running tool operations in one transaction, through the live workspace server when there is one (`--pid`, `--prefer-dev`).

- Satisfied by: ModelVerbs, BatchApply

Scenarios:

- **CLI-12.1 Stdin** <!-- qn: ReqCli::CliCapability::ApplyCommand::Stdin -->
  WHEN `--ops -` is given a JSON list on stdin THEN the operations run as one transaction and the check list is printed
  Method: none

1.13 **CLI-13 ServerAnswersLate** (requirement) <!-- qn: ReqCli::CliCapability::ServerAnswersLate -->

A command or `sysml mcp` that looks for a server SHALL wait up to 5 s (TBR) for one whose process runs but whose socket takes no connection, and then stop with a message that says what to do, without writing files: a command with exit 4, `sysml mcp` with an error for the call. It SHALL NOT wait for a record of a dead process or of another program with the same process number, and SHALL NOT delete a record that may still be written.

- Rationale: A server that answers late is not the same as no server: working on the files then bypasses an open editor (#874).
- Satisfied by: HeadlessAccess

Scenarios:

- **CLI-13.1 LateServer** <!-- qn: ReqCli::CliCapability::ServerAnswersLate::LateServer -->
  WHEN the socket of a running server takes no connection at first and takes one within the wait THEN the command uses that server
  Method: test; test: crates/sysml-cli/src/discovery.rs a_server_that_answers_late_is_used
- **CLI-13.2 NeverAnswers** <!-- qn: ReqCli::CliCapability::ServerAnswersLate::NeverAnswers -->
  WHEN the socket of a running server takes no connection within the wait THEN `sysml create` exits 4 and `sysml mcp` answers an error, each saying that the server does not answer and to try again, and no model file is written
  Method: test; test: crates/sysml-cli/tests/mcp_server.rs a_server_that_does_not_answer_is_not_the_same_as_no_server
- **CLI-13.3 DeadRecord** <!-- qn: ReqCli::CliCapability::ServerAnswersLate::DeadRecord -->
  WHEN a record names a process that is gone THEN it is removed and the command goes on without waiting
  Method: test; test: crates/sysml-cli/src/discovery.rs a_record_of_a_dead_process_is_removed_without_waiting
- **CLI-13.4 HalfWritten** <!-- qn: ReqCli::CliCapability::ServerAnswersLate::HalfWritten -->
  WHEN a record file holds no complete record THEN it is kept and waited for, and used once it is complete
  Method: test; test: crates/sysml-cli/src/discovery.rs a_record_that_is_half_written_is_kept_and_waited_for

1.14 **CLI-14 SameServerForMcp** (requirement) <!-- qn: ReqCli::CliCapability::SameServerForMcp -->

`sysml mcp` SHALL use the server that the commands use: the one whose record is in its folder or in the nearest folder above. Neither SHALL write files while such a server runs that it cannot reach.

- Rationale: The record of a project comes after the one of its workspace; `sysml mcp` in the project then wrote behind the open editor (#1071).
- Satisfied by: HeadlessAccess

Scenarios:

- **CLI-14.1 RecordAbove** <!-- qn: ReqCli::CliCapability::SameServerForMcp::RecordAbove -->
  WHEN `sysml mcp` runs in a project without a record and a server runs for the folder above THEN the edit goes to that server
  Method: test; test: crates/sysml-cli/tests/mcp_server.rs mcp_in_a_folder_without_a_record_uses_the_server_above
- **CLI-14.2 NoSocket** <!-- qn: ReqCli::CliCapability::SameServerForMcp::NoSocket -->
  WHEN the record of a running server names no socket THEN `sysml create` exits 4, `sysml mcp` answers an error, and no model file is written
  Method: test; test: crates/sysml-cli/tests/mcp_server.rs a_server_without_a_socket_is_not_worked_around

1.15 **CLI-15 OtherSideNoted** (requirement) <!-- qn: ReqCli::CliCapability::OtherSideNoted -->

WHEN only the record of a server on the other side of WSL or in a container lies in the project or a folder above it, a command that writes and `sysml mcp` SHALL work on the files and SHALL say that an edit may land behind an open editor: in `note` of the JSON envelope, and in a content item of its own in the first tool answer.

- Rationale: A refusal would lock out a user in a container with an old record of another machine; a note only on stderr is not seen through MCP (#1079).
- Satisfied by: HeadlessAccess

Scenarios:

- **CLI-15.1 CommandAnswer** <!-- qn: ReqCli::CliCapability::OtherSideNoted::CommandAnswer -->
  WHEN `sysml create --format json` runs beside such a record THEN the exit code is 0, the file is written and `note` of the envelope names the record
  Method: test; test: crates/sysml-cli/tests/mcp_server.rs the_answer_says_that_a_server_on_the_other_side_was_not_asked
- **CLI-15.2 ToolAnswer** <!-- qn: ReqCli::CliCapability::OtherSideNoted::ToolAnswer -->
  WHEN `sysml_create_element` is called through `sysml mcp` beside such a record THEN the answer has the note as a second content item, its text is unchanged, and the next answer has no note
  Method: test; test: crates/sysml-cli/tests/mcp_server.rs the_answer_says_that_a_server_on_the_other_side_was_not_asked

1.16 **CLI-16 RecordsDoNotCollide** (requirement) <!-- qn: ReqCli::CliCapability::RecordsDoNotCollide -->

A server SHALL write its record without overwriting that of another live server: when `server.json` is taken it keeps its own file `server.<pid>.json`. Servers that start at the same moment SHALL all be found.

- Rationale: Two servers that start together could overwrite each other's record, and one editor was then worked behind (#1079).
- Satisfied by: HeadlessAccess

Scenarios:

- **CLI-16.1 LiveRecordKept** <!-- qn: ReqCli::CliCapability::RecordsDoNotCollide::LiveRecordKept -->
  WHEN `server.json` holds the record of a live process THEN a new server writes `server.<pid>.json`, `server.json` is unchanged and both servers are found
  Method: test; test: crates/sysml-cli/src/discovery.rs a_second_server_never_overwrites_the_record_of_a_live_one
- **CLI-16.2 DeadRecordReplaced** <!-- qn: ReqCli::CliCapability::RecordsDoNotCollide::DeadRecordReplaced -->
  WHEN `server.json` holds the record of a dead process THEN a new server takes `server.json` and leaves no file of its own beside it
  Method: test; test: crates/sysml-cli/src/discovery.rs a_second_server_never_overwrites_the_record_of_a_live_one
- **CLI-16.3 StartTogether** <!-- qn: ReqCli::CliCapability::RecordsDoNotCollide::StartTogether -->
  WHEN four servers start together beside the record of a dead one THEN `sysml server status` lists all four, and no record is left after they end together
  Method: test; test: crates/sysml-cli/tests/mcp_server.rs servers_that_start_together_are_all_found_and_leave_nothing

Model elements: item cliSchema, dependency (unnamed), dependency (unnamed), dependency (unnamed)

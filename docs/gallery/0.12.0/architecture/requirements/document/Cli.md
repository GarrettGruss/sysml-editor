# Cli <!-- qn: SysMLEditorRequirements::Cli -->

1 **CLI cliCapability** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability -->

The sysml command line: the commands that read, check and edit a model on the same core as the language server, run without VS Code, print one machine-readable result and are the primary interface for agents doing model work. (The delta specs have no Purpose; this text is written from the proposals of rewrite-language-server and add-text-first-authoring.)

1.1 **CLI-01 cliCommands** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliCommands -->

The `sysml` CLI SHALL provide `parse`, `validate`, `create`, `format`, `index`, `query`, `rename`, `delete`, `set`, `relate`, `tool`, `diagram migrate`, `server`, `mcp` and `skills`, built on the same core as the language server, and SHALL run without VS Code.

- Satisfied by: commandDispatcher, verbComposer, inspectCommands, serverCommands

1.1.1 **CLI-01.1 validateInCI** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliCommands::validateInCI -->

WHEN `sysml validate --format json` runs on a workspace with an error THEN it prints the diagnostics and exits with status 1

1.1.2 **CLI-01.2 create** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliCommands::create -->

WHEN `sysml create part Engine --in Vehicle --file model.sysml` runs THEN the declaration is added by a minimal text edit and the file still parses

1.2 **CLI-02 machineReadableOutput** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::machineReadableOutput -->

With `--format json` each command SHALL print exactly one JSON object on stdout that validates against `schemas/cli.schema.json`, and SHALL print logs only to stderr.

- Satisfied by: envelope

1.2.1 **CLI-02.1 envelope** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::machineReadableOutput::envelope -->

WHEN any command runs with `--format json` THEN stdout holds an object with `schemaVersion`, `command`, `ok`, `data` and `diagnostics`

1.2.2 **CLI-02.2 ciSchemaCheck** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::machineReadableOutput::ciSchemaCheck -->

WHEN the CLI test suite runs THEN each command's output is validated against its schema definition and a failure fails the build

1.3 **CLI-03 diagnosticObject** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::diagnosticObject -->

Every diagnostic SHALL carry file, range, severity, code and message, with 0-based line and character positions.

- Satisfied by: commandDispatcher, modelChecker, envelope

1.3.1 **CLI-03.1 syntaxError** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::diagnosticObject::syntaxError -->

WHEN a file has a syntax error THEN the diagnostic has severity `error`, a `syntax` code and the range of the offending token

1.4 **CLI-04 exitCodes** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::exitCodes -->

The CLI SHALL exit 0 on success, 1 when diagnostics reach the `--fail-on` severity, 2 on a usage error, 3 on an IO or internal error and 4 when a required server is unavailable.

- Satisfied by: argumentParser

1.4.1 **CLI-04.1 usageError** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::exitCodes::usageError -->

WHEN an unknown flag is passed THEN the exit status is 2 and usage is printed to stderr

1.4.2 **CLI-04.2 warningsOnly** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::exitCodes::warningsOnly -->

WHEN only warnings exist and `--fail-on error` is in effect THEN the exit status is 0

1.5 **CLI-05 existingCommandsKept** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::existingCommandsKept -->

`sysml mcp` and `sysml skills` SHALL keep their current options and behavior.

- Satisfied by: serverCommands

1.5.1 **CLI-05.1 skillsInstall** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::existingCommandsKept::skillsInstall -->

WHEN `sysml skills -p` runs THEN the skills are installed into `./.claude/skills` as before

1.6 **CLI-06 cliAsTheAgentInterfaceForModelWork** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliAsTheAgentInterfaceForModelWork -->

Every model tool in `schemas/mcp-tools.schema.json` SHALL be reachable from the CLI, through a named verb or `sysml tool NAME`, going to the running workspace server when one exists and otherwise running headless on disk. Tools that need the live session SHALL NOT be offered by the CLI.

- Satisfied by: verbComposer, toolDispatcher, headlessModel, serverDiscovery

1.6.1 **CLI-06.1 sameResultAsMCP** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliAsTheAgentInterfaceForModelWork::sameResultAsMCP -->

WHEN the same rename runs through `sysml rename --format json` and through the MCP tool on the same fixture THEN the resulting `data` and the resulting file text are identical

1.6.2 **CLI-06.2 unsavedBuffer** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliAsTheAgentInterfaceForModelWork::unsavedBuffer -->

WHEN a server is running with an unsaved edit and `sysml query --format json` runs THEN the result includes the unsaved element

1.6.3 **CLI-06.3 noServer** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliAsTheAgentInterfaceForModelWork::noServer -->

WHEN no server is running and `sysml create` runs THEN it edits the file on disk with the same validation as the tool

1.6.4 **CLI-06.4 refusal** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliAsTheAgentInterfaceForModelWork::refusal -->

WHEN a verb targets a file with a syntax error THEN it changes nothing, reports the reason and exits 1

1.6.5 **CLI-06.5 genericVerb** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliAsTheAgentInterfaceForModelWork::genericVerb -->

WHEN `sysml tool sysml_set_transition --args JSON --format json` runs THEN `data` equals the MCP tool output, and a name of a `sysml_ui_*` tool exits 2 listing the valid names

1.6.6 **CLI-06.6 contractTest** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliAsTheAgentInterfaceForModelWork::contractTest -->

WHEN the contract test suite runs THEN each model operation is run through the CLI and MCP and a difference fails the build

1.7 **CLI-07 cliOutputEqualsMCPOutput** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliOutputEqualsMCPOutput -->

With `--format json`, `data` of `rename`, `delete`, `set`, `relate` and `tool` SHALL equal the matching MCP tool's output. `query`, `create` and `validate` SHALL return the CLI-defined result objects in `schemas/cli.schema.json`, reporting the same elements, edits and diagnostics as the tools they compose. The CLI SHALL apply the same validation and refusal rules as the tool.

- Satisfied by: verbComposer, commandDispatcher, toolDispatcher

1.7.1 **CLI-07.1 equalData** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliOutputEqualsMCPOutput::equalData -->

WHEN `sysml rename --format json` and the MCP rename tool run on the same model THEN `data` equals the tool output

1.7.2 **CLI-07.2 sameFacts** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::cliOutputEqualsMCPOutput::sameFacts -->

WHEN `sysml query --qualified-name Vehicle::engine --format json` and the MCP get-element tool run on the same model THEN the element, kind and range they report are identical

1.8 **CLI-08 explicitServerSelection** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::explicitServerSelection -->

Commands that reach a server SHALL accept `--pid PID`, `--prefer-dev` and the environment variable `SYSML_SERVER_PID`, and SHALL fail with exit 4 and a listing when several live servers match and none was chosen.

- Satisfied by: serverDiscovery, argumentParser

1.8.1 **CLI-08.1 ambiguous** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::explicitServerSelection::ambiguous -->

WHEN two live servers match the workspace and `sysml query` runs with no selector THEN it prints each server's pid, extension and server version, start time and dev-host flag, and exits 4

1.8.2 **CLI-08.2 chosenByPid** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::explicitServerSelection::chosenByPid -->

WHEN the same command runs with `--pid` naming one of them THEN it uses that server

1.8.3 **CLI-08.3 preferDev** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::explicitServerSelection::preferDev -->

WHEN one match is an Extension Development Host and `--prefer-dev` is given THEN the development host is used

1.9 **CLI-09 serverStatusListing** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::serverStatusListing -->

`sysml mcp status` and `sysml server status` SHALL list every live server with pid, extension, server version, start time and dev-host flag.

- Satisfied by: serverCommands, serverDiscovery

1.9.1 **CLI-09.1 statusCase** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::serverStatusListing::statusCase -->

WHEN `sysml server status --format json` runs with two servers live THEN `data.servers` holds both records

1.10 **CLI-10 helpWithExamples** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::helpWithExamples -->

Every command and subcommand's `-h`/`--help` output SHALL end with an `Examples` section of two or three runnable examples, in the style of the Azure CLI. Each example has a one-line description followed by the command. Examples SHALL use only the documented flags and SHALL include at least one `--format json` example where the command produces data. The examples SHALL also be published in `schemas/cli.schema.json`, so agents can read them without running the CLI.

- Satisfied by: helpRenderer

1.10.1 **CLI-10.1 helpShowsExamples** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::helpWithExamples::helpShowsExamples -->

WHEN a user runs `sysml query -h` THEN the output ends with an `Examples` section holding two or three described, runnable `sysml query` commands, at least one with `--format json`

1.10.2 **CLI-10.2 examplesStayValid** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::helpWithExamples::examplesStayValid -->

WHEN the CLI test suite runs THEN every example in every help text is parsed against the command's flags and fails the build if it uses an unknown command or flag

1.11 **CLI-11 checkCommand** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::checkCommand -->

The `sysml` CLI SHALL provide `check [files...] [--dodaf] [--format json|text]` that parses, resolves and runs the semantic rules, prints one problem list with file:line:col, code, message and fix hint, and exits 0 with no errors, 1 with errors, 2 on a usage error, 3 on an I/O error.

- Satisfied by: inspectCommands, modelChecker

1.11.1 **CLI-11.1 inheritedFeatureChanged** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::checkCommand::inheritedFeatureChanged -->

WHEN a usage changes a feature it inherits from its definition THEN check reports an error at that position with a hint to change the definition and exits 1

1.11.2 **CLI-11.2 doDAFGaps** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::checkCommand::doDAFGaps -->

WHEN `--dodaf` runs on a model with plan gaps and no errors THEN the gaps are listed as warnings and the exit status is 0

1.12 **CLI-12 applyCommand** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::applyCommand -->

The `sysml` CLI SHALL provide `apply --ops <file.json|->` running tool operations in one transaction, through the live workspace server when there is one (`--pid`, `--prefer-dev`).

- Satisfied by: editCommands, operationBatch

1.12.1 **CLI-12.1 stdin** (requirement) <!-- qn: SysMLEditorRequirements::Cli::cliCapability::applyCommand::stdin -->

WHEN `--ops -` is given a JSON list on stdin THEN the operations run as one transaction and the check list is printed

Satisfaction: the components whose code implements each requirement (one comment per requirement names the code).

crates/sysml-cli/src/commands.rs (parse, validate, format, diagram, diagram migrate), verbs.rs (create, rename, delete, set, relate, tool), check_cmd.rs, index_cmd.rs and query_cmd.rs, and server_cmd.rs, skills_cmd.rs and mcp.rs (server, skills, mcp); main implementers listed, headless.rs runs them without VS Code

crates/sysml-cli/src/envelope.rs writes the one JSON object (schemaVersion, command, ok, data, diagnostics) and keeps logs on stderr

crates/sysml-cli/src/commands.rs diagnostic JSON (file, range, severity, code, message) and crates/sysml-core/src/check.rs Problem::to_json, carried in the envelope diagnostics list

crates/sysml-cli/src/main.rs and args.rs map the outcome to exit codes 0 to 4 and usage errors to 2

crates/sysml-cli/src/mcp.rs, server_cmd.rs and skills_cmd.rs keep the mcp and skills commands and options

crates/sysml-cli/src/verbs.rs verbs and `tool NAME` call crates/sysml-core/src/tools/service.rs; headless.rs runs on disk and discovery.rs finds the workspace server

crates/sysml-cli/src/verbs.rs returns the tool output as data (commands.rs for query, create and validate); the same handlers in crates/sysml-core/src/tools/service.rs apply the same validation and refusals as MCP

crates/sysml-cli/src/args.rs defines --pid, --prefer-dev and SYSML_SERVER_PID; discovery.rs picks the server and lists the live ones when several match (exit 4)

crates/sysml-cli/src/server_cmd.rs status lists the live servers read by discovery.rs

crates/sysml-cli/src/help.rs appends the Examples section to every help text and publishes the examples (HelpExamples)

crates/sysml-cli/src/check_cmd.rs runs crates/sysml-core/src/check.rs (parse, resolve, rules, problem list) and sets the exit code

crates/sysml-cli/src/apply_cmd.rs reads --ops; crates/sysml-core/src/apply.rs run_ops runs the operations as one transaction


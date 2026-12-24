package ReqCli {
    private import Planning::*;
    private import ModelingMetadata::*;
    private import VerificationCases::*;
    private import Physical::*;
    requirement <'CLI'> CliCapability {
        doc /* The `sysml` command line: parse, validate, edit, query and tool commands that work with or without a running server. */
        requirement <'CLI-01'> CLICommands {
            doc /* The `sysml` CLI SHALL provide `parse`, `validate`, `check`, `apply`, `create`, `fmt` (alias `format`), `index`, `query`, `rename`, `delete`, `set`, `relate`, `tool`, `diagram check`, `diagram migrate`, `diagrams`, `physical`, `model`, `server`, `mcp`, `skills` and the project commands `init`, `add`, `remove`, `lock`, `sync`, `tree`, `export`, `import` and `project check`, built on the same core as the language server, and SHALL run without VS Code. */
            verification <'CLI-01.1'> ValidateInCI {
                doc /* WHEN `sysml validate --format json` runs on a workspace with an error THEN it prints the diagnostics and exits with status 1 */
                objective {
                    verify CLICommands;
                }
            }
            verification <'CLI-01.2'> Create {
                doc /* WHEN `sysml create part Engine --in Vehicle --file model.sysml` runs THEN the declaration is added by a minimal text edit and the file still parses */
                objective {
                    verify CLICommands;
                }
            }
        }
        requirement <'CLI-02'> MachineReadableOutput {
            doc /* With `--format json` each command SHALL print exactly one JSON object on stdout that validates against the CLI schema, and SHALL print logs only to stderr. */
            @StatusInfo { status = StatusKind::done; }
            verification <'CLI-02.1'> Envelope {
                doc /* WHEN any command runs with `--format json` THEN stdout holds an object with `schemaVersion`, `command`, `ok`, `data` and `diagnostics` */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/cli.rs"; symbol = "every_command_answer_validates_against_the_schema"; 'language' = "rust"; }
                objective {
                    verify MachineReadableOutput;
                }
            }
            verification <'CLI-02.2'> CISchemaCheck {
                doc /* WHEN the CLI test suite runs THEN each command's output is validated against its schema definition and a failure fails the build */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/cli.rs"; symbol = "every_command_answer_validates_against_the_schema"; 'language' = "rust"; }
                objective {
                    verify MachineReadableOutput;
                }
            }
        }
        requirement <'CLI-03'> DiagnosticObject {
            doc /* Every diagnostic SHALL carry file, range, severity, code and message, with 0-based line and character positions. */
            verification <'CLI-03.1'> SyntaxError {
                doc /* WHEN a file has a syntax error THEN the diagnostic has severity `error`, the code `syntax-error` and the range of the offending token */
                objective {
                    verify DiagnosticObject;
                }
            }
        }
        requirement <'CLI-04'> ExitCodes {
            doc /* The CLI SHALL exit 0 on success, 1 when diagnostics reach the `--fail-on` severity, 2 on a usage error, 3 on an IO or internal error and 4 when a required server is unavailable. */
            verification <'CLI-04.1'> UsageError {
                doc /* WHEN an unknown flag is passed THEN the exit status is 2 and usage is printed to stderr */
                objective {
                    verify ExitCodes;
                }
            }
            verification <'CLI-04.2'> WarningsOnly {
                doc /* WHEN only warnings exist and `--fail-on error` is in effect THEN the exit status is 0 */
                objective {
                    verify ExitCodes;
                }
            }
        }
        requirement <'CLI-05'> MCPAndSkillsCommands {
            doc /* `sysml mcp` SHALL run the MCP server on stdio, `sysml mcp install` SHALL register it with the agent configuration and `sysml mcp status` SHALL list the live servers. `sysml skills` SHALL install the bundled skills into `~/.claude/skills`, into `./.claude/skills` with `-p` (`--local`) or into the folder of `-d`, and SHALL overwrite a skill that differs only with `-f`. */
            verification <'CLI-05.1'> SkillsInstall {
                doc /* WHEN `sysml skills -p` runs THEN the skills are installed into `./.claude/skills` */
                objective {
                    verify MCPAndSkillsCommands;
                }
            }
        }
        requirement <'CLI-06'> CLIAsTheAgentInterfaceForModelWork {
            doc /* Every model tool in `schemas/mcp-tools.schema.json` SHALL be reachable from the CLI, through a named verb or `sysml tool NAME`, going to the running workspace server when one exists and otherwise running headless on disk. Tools that need the live session SHALL NOT be offered by the CLI. */
            verification <'CLI-06.1'> SameResultAsMCP {
                doc /* WHEN the same rename runs through `sysml rename --format json` and through the MCP tool on the same fixture THEN the resulting `data` and the resulting file text are identical */
                objective {
                    verify CLIAsTheAgentInterfaceForModelWork;
                }
            }
            verification <'CLI-06.2'> UnsavedBuffer {
                doc /* WHEN a server is running with an unsaved edit and `sysml query --format json` runs THEN the result includes the unsaved element, and `data.unsaved` lists the files read from the editor */
                objective {
                    verify CLIAsTheAgentInterfaceForModelWork;
                }
            }
            verification <'CLI-06.3'> NothingUnsaved {
                doc /* WHEN a server is running with no unsaved edit and `sysml query` or `sysml validate` runs THEN the output and the exit code are those of the same command with no server */
                objective {
                    verify CLIAsTheAgentInterfaceForModelWork;
                }
            }
            verification <'CLI-06.4'> ServerDoesNotAnswer {
                doc /* WHEN `sysml query` or `sysml validate` gets no answer from the live server within 10 seconds THEN it exits 4 and says so */
                objective {
                    verify CLIAsTheAgentInterfaceForModelWork;
                }
            }
            verification <'CLI-06.5'> NoServer {
                doc /* WHEN no server is running and `sysml create` runs THEN it edits the file on disk with the same validation as the tool */
                objective {
                    verify CLIAsTheAgentInterfaceForModelWork;
                }
            }
            verification <'CLI-06.6'> Refusal {
                doc /* WHEN a verb targets a file with a syntax error THEN it changes nothing, reports the reason and exits 1 */
                objective {
                    verify CLIAsTheAgentInterfaceForModelWork;
                }
            }
            verification <'CLI-06.7'> GenericVerb {
                doc /* WHEN `sysml tool sysml_set_transition --args JSON --format json` runs THEN `data` equals the MCP tool output, and a name of a `sysml_ui_*` tool exits 2 listing the valid names */
                objective {
                    verify CLIAsTheAgentInterfaceForModelWork;
                }
            }
            verification <'CLI-06.8'> ContractTest {
                doc /* WHEN the contract test suite runs THEN each model operation is run through the CLI and MCP and a difference fails the build */
                objective {
                    verify CLIAsTheAgentInterfaceForModelWork;
                }
            }
        }
        requirement <'CLI-07'> CLIOutputEqualsMCPOutput {
            doc /* With `--format json`, `data` of `rename`, `delete`, `set`, `relate` and `tool` SHALL equal the matching MCP tool's output. `query`, `create` and `validate` SHALL return the CLI-defined result objects in the CLI schema, reporting the same elements, edits and diagnostics as the tools they compose. The CLI SHALL apply the same validation and refusal rules as the tool. */
            @StatusInfo { status = StatusKind::done; }
            verification <'CLI-07.1'> EqualData {
                doc /* WHEN `sysml rename --format json` and the MCP rename tool run on the same model THEN `data` equals the tool output */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/parity.rs"; symbol = "verbs_write_what_the_mcp_tool_writes"; 'language' = "rust"; }
                objective {
                    verify CLIOutputEqualsMCPOutput;
                }
            }
            verification <'CLI-07.2'> SameFacts {
                doc /* WHEN `sysml query --qualified-name Vehicle::engine --format json` and the MCP get-element tool run on the same model THEN `qualifiedName`, `file`, `startLine` and `endLine` (counted from 1) are equal, and `keyword` of `query` equals `kind` of the tool (`part`, or `part def` for a definition) */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/parity.rs"; symbol = "query_and_get_element_agree_on_every_kind_of_element"; 'language' = "rust"; }
                objective {
                    verify CLIOutputEqualsMCPOutput;
                }
            }
            verification <'CLI-07.3'> CreateAndValidate {
                doc /* WHEN `sysml create` and `sysml validate` run beside the MCP create and validate tools on the same model THEN they report the same created element, the same files edited, and the same diagnostics (message, severity, file, line) */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/parity.rs"; symbol = "create_and_validate_report_what_the_tools_report"; 'language' = "rust"; }
                objective {
                    verify CLIOutputEqualsMCPOutput;
                }
            }
        }
        requirement <'CLI-08'> ExplicitServerSelection {
            doc /* Commands that reach a server SHALL accept `--pid PID`, `--prefer-dev` and the environment variable `SYSML_SERVER_PID`, and SHALL fail with exit 4 and a listing when several live servers match and none was chosen. */
            verification <'CLI-08.1'> Ambiguous {
                doc /* WHEN two live servers match the workspace and `sysml query` runs with no selector THEN it prints each server's pid, extension and server version, start time and dev-host flag, and exits 4 */
                objective {
                    verify ExplicitServerSelection;
                }
            }
            verification <'CLI-08.2'> ChosenByPid {
                doc /* WHEN the same command runs with `--pid` naming one of them THEN it uses that server */
                objective {
                    verify ExplicitServerSelection;
                }
            }
            verification <'CLI-08.3'> PreferDev {
                doc /* WHEN one match is an Extension Development Host and `--prefer-dev` is given THEN the development host is used */
                objective {
                    verify ExplicitServerSelection;
                }
            }
        }
        requirement <'CLI-09'> ServerStatusListing {
            doc /* `sysml mcp status` and `sysml server status` SHALL list every live server with pid, extension, server version, start time and dev-host flag. */
            verification <'CLI-09.1'> Status {
                doc /* WHEN `sysml server status --format json` runs with two servers live THEN `data.servers` holds both records */
                objective {
                    verify ServerStatusListing;
                }
            }
        }
        requirement <'CLI-10'> HelpWithExamples {
            doc /* Every command and subcommand's `-h`/`--help` output SHALL end with an `Examples` section of two or three runnable examples, in the style of the Azure CLI. Each example has a one-line description followed by the command. Examples SHALL use only the documented flags and SHALL include at least one `--format json` example where the command produces data. The examples SHALL also be published in the CLI schema, so agents can read them without running the CLI. */
            @StatusInfo { status = StatusKind::done; }
            verification <'CLI-10.1'> HelpShowsExamples {
                doc /* WHEN a user runs `sysml query -h` THEN the output ends with an `Examples` section holding two or three described, runnable `sysml query` commands, at least one with `--format json` */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/cli.rs"; symbol = "help_ends_with_examples"; 'language' = "rust"; }
                objective {
                    verify HelpWithExamples;
                }
            }
            verification <'CLI-10.2'> ExamplesStayValid {
                doc /* WHEN the CLI test suite runs THEN every example in every help text is parsed against the command's flags and fails the build if it uses an unknown command or flag */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/src/help.rs"; symbol = "every_command_has_parsable_examples_with_json_where_data_is_returned"; 'language' = "rust"; }
                objective {
                    verify HelpWithExamples;
                }
            }
        }
        requirement <'CLI-11'> CheckCommand {
            doc /* The `sysml` CLI SHALL provide `check [files...] [--dodaf] [--strict] [--format json|text]` that parses, resolves and runs the semantic rules, prints one problem list with file:line:col, code, message and fix hint, and exits 0 with no errors, 1 with errors (with `--strict` also with warnings), 2 on a usage error, 3 on an I/O error. */
            verification <'CLI-11.1'> InheritedFeatureChanged {
                doc /* WHEN a usage changes a feature it inherits from its definition THEN check reports an error at that position with a hint to change the definition and exits 1 */
                objective {
                    verify CheckCommand;
                }
            }
            verification <'CLI-11.2'> DoDAFGaps {
                doc /* WHEN `--dodaf` runs on a model with plan gaps and no errors THEN the gaps are listed as warnings and the exit status is 0 */
                objective {
                    verify CheckCommand;
                }
            }
        }
        requirement <'CLI-12'> ApplyCommand {
            doc /* The `sysml` CLI SHALL provide `apply --ops <file.json|->` running tool operations in one transaction, through the live workspace server when there is one (`--pid`, `--prefer-dev`). */
            verification <'CLI-12.1'> Stdin {
                doc /* WHEN `--ops -` is given a JSON list on stdin THEN the operations run as one transaction and the check list is printed */
                objective {
                    verify ApplyCommand;
                }
            }
        }
        requirement <'CLI-13'> ServerAnswersLate {
            doc /* A command or `sysml mcp` that looks for a server SHALL wait up to 5 s (TBR) for one whose process runs but whose socket takes no connection, and then stop with a message that says what to do, without writing files: a command with exit 4, `sysml mcp` with an error for the call. It SHALL NOT wait for a record of a dead process or of another program with the same process number, and SHALL NOT delete a record that may still be written. */
            @StatusInfo { status = StatusKind::done; }
            @Rationale { text = "A server that answers late is not the same as no server: working on the files then bypasses an open editor (#874)."; }
            verification <'CLI-13.1'> LateServer {
                doc /* WHEN the socket of a running server takes no connection at first and takes one within the wait THEN the command uses that server */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/src/discovery.rs"; symbol = "a_server_that_answers_late_is_used"; 'language' = "rust"; }
                objective {
                    verify ServerAnswersLate;
                }
            }
            verification <'CLI-13.2'> NeverAnswers {
                doc /* WHEN the socket of a running server takes no connection within the wait THEN `sysml create` exits 4 and `sysml mcp` answers an error, each saying that the server does not answer and to try again, and no model file is written */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/mcp_server.rs"; symbol = "a_server_that_does_not_answer_is_not_the_same_as_no_server"; 'language' = "rust"; }
                objective {
                    verify ServerAnswersLate;
                }
            }
            verification <'CLI-13.3'> DeadRecord {
                doc /* WHEN a record names a process that is gone THEN it is removed and the command goes on without waiting */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/src/discovery.rs"; symbol = "a_record_of_a_dead_process_is_removed_without_waiting"; 'language' = "rust"; }
                objective {
                    verify ServerAnswersLate;
                }
            }
            verification <'CLI-13.4'> HalfWritten {
                doc /* WHEN a record file holds no complete record THEN it is kept and waited for, and used once it is complete */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/src/discovery.rs"; symbol = "a_record_that_is_half_written_is_kept_and_waited_for"; 'language' = "rust"; }
                objective {
                    verify ServerAnswersLate;
                }
            }
        }
        requirement <'CLI-14'> SameServerForMcp {
            doc /* `sysml mcp` SHALL use the server that the commands use: the one whose record is in its folder or in the nearest folder above. Neither SHALL write files while such a server runs that it cannot reach. */
            @StatusInfo { status = StatusKind::done; }
            @Rationale { text = "The record of a project comes after the one of its workspace; `sysml mcp` in the project then wrote behind the open editor (#1071)."; }
            verification <'CLI-14.1'> RecordAbove {
                doc /* WHEN `sysml mcp` runs in a project without a record and a server runs for the folder above THEN the edit goes to that server */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/mcp_server.rs"; symbol = "mcp_in_a_folder_without_a_record_uses_the_server_above"; 'language' = "rust"; }
                objective {
                    verify SameServerForMcp;
                }
            }
            verification <'CLI-14.2'> NoSocket {
                doc /* WHEN the record of a running server names no socket THEN `sysml create` exits 4, `sysml mcp` answers an error, and no model file is written */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/mcp_server.rs"; symbol = "a_server_without_a_socket_is_not_worked_around"; 'language' = "rust"; }
                objective {
                    verify SameServerForMcp;
                }
            }
        }
        requirement <'CLI-15'> OtherSideNoted {
            doc /* WHEN only the record of a server on the other side of WSL or in a container lies in the project or a folder above it, a command that writes and `sysml mcp` SHALL work on the files and SHALL say that an edit may land behind an open editor: in `note` of the JSON envelope, and in a content item of its own in the first tool answer. */
            @StatusInfo { status = StatusKind::done; }
            @Rationale { text = "A refusal would lock out a user in a container with an old record of another machine; a note only on stderr is not seen through MCP (#1079)."; }
            verification <'CLI-15.1'> CommandAnswer {
                doc /* WHEN `sysml create --format json` runs beside such a record THEN the exit code is 0, the file is written and `note` of the envelope names the record */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/mcp_server.rs"; symbol = "the_answer_says_that_a_server_on_the_other_side_was_not_asked"; 'language' = "rust"; }
                objective {
                    verify OtherSideNoted;
                }
            }
            verification <'CLI-15.2'> ToolAnswer {
                doc /* WHEN `sysml_create_element` is called through `sysml mcp` beside such a record THEN the answer has the note as a second content item, its text is unchanged, and the next answer has no note */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/mcp_server.rs"; symbol = "the_answer_says_that_a_server_on_the_other_side_was_not_asked"; 'language' = "rust"; }
                objective {
                    verify OtherSideNoted;
                }
            }
        }
        requirement <'CLI-16'> RecordsDoNotCollide {
            doc /* A server SHALL write its record without overwriting that of another live server: when `server.json` is taken it keeps its own file `server.<pid>.json`. Servers that start at the same moment SHALL all be found. */
            @StatusInfo { status = StatusKind::done; }
            @Rationale { text = "Two servers that start together could overwrite each other's record, and one editor was then worked behind (#1079)."; }
            verification <'CLI-16.1'> LiveRecordKept {
                doc /* WHEN `server.json` holds the record of a live process THEN a new server writes `server.<pid>.json`, `server.json` is unchanged and both servers are found */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/src/discovery.rs"; symbol = "a_second_server_never_overwrites_the_record_of_a_live_one"; 'language' = "rust"; }
                objective {
                    verify RecordsDoNotCollide;
                }
            }
            verification <'CLI-16.2'> DeadRecordReplaced {
                doc /* WHEN `server.json` holds the record of a dead process THEN a new server takes `server.json` and leaves no file of its own beside it */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/src/discovery.rs"; symbol = "a_second_server_never_overwrites_the_record_of_a_live_one"; 'language' = "rust"; }
                objective {
                    verify RecordsDoNotCollide;
                }
            }
            verification <'CLI-16.3'> StartTogether {
                doc /* WHEN four servers start together beside the record of a dead one THEN `sysml server status` lists all four, and no record is left after they end together */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/sysml-cli/tests/mcp_server.rs"; symbol = "servers_that_start_together_are_all_found_and_leave_nothing"; 'language' = "rust"; }
                objective {
                    verify RecordsDoNotCollide;
                }
            }
        }
    }
    item cliSchema : Artifact {
        doc /* The exact form of what `sysml` prints with `--format json`: the envelope, the diagnostic, the result of each command and the usage and examples of each command. */
        attribute :>> path = "cli/cli.schema.json";
        attribute :>> role = ArtifactRole::contract;
        attribute :>> format = "json-schema";
        @StatusInfo { status = StatusKind::done; }
    }
    dependency from CliCapability::MachineReadableOutput to cliSchema;
    dependency from CliCapability::CLIOutputEqualsMCPOutput to cliSchema;
    dependency from CliCapability::HelpWithExamples to cliSchema;
    // The requirement lists every command of the program, which are split over eight leaves of the Cli subsystem; the subsystem is the honest unit.
    // evidence when moved: crates/sysml-cli/src/commands.rs `run` (Command enum in args.rs and run() in commands.rs)
    satisfy CliCapability::CLICommands by CliStructure::Cli;
    // evidence when moved: crates/sysml-ls/src/documents.rs `model_documents` (sysml model documents: the snapshot without a running server)
    satisfy CliCapability::CLICommands by LanguageServerStructure::DocumentsSnapshot;
    satisfy CliCapability::MachineReadableOutput by CliStructure::Dispatch;
    // evidence when moved: crates/sysml-cli/src/commands.rs `validate` (diagnostics JSON ("severity", range) in validate)
    satisfy CliCapability::DiagnosticObject by CliStructure::Dispatch;
    // evidence when moved: crates/sysml-core/src/lib.rs `Diagnostic` (the diagnostic object shared by all commands)
    satisfy CliCapability::DiagnosticObject by RustCoreEditStructure::Facade;
    // evidence when moved: crates/sysml-cli/src/commands.rs `validate` (fail_on handling in validate); crates/sysml-cli/src/envelope.rs `EXIT_FINDINGS` (EXIT_OK EXIT_FINDINGS EXIT_IO EXIT_SERVER)
    satisfy CliCapability::ExitCodes by CliStructure::Dispatch;
    // evidence when moved: crates/sysml-cli/src/mcp.rs `install` (install and status of sysml mcp)
    satisfy CliCapability::MCPAndSkillsCommands by McpServerStructure::SysmlMcpCommand;
    // evidence when moved: crates/sysml-cli/src/skills_cmd.rs `SKILLS` (sysml skills (-p, -d, -f))
    satisfy CliCapability::MCPAndSkillsCommands by CliStructure::SkillsInstall;
    // evidence when moved: crates/sysml-cli/src/verbs.rs `server_root` (named verbs and the tool command (live server or headless))
    satisfy CliCapability::CLIAsTheAgentInterfaceForModelWork by CliStructure::ModelVerbs;
    // evidence when moved: crates/sysml-cli/src/headless.rs `load` (load and apply on disk without a server)
    satisfy CliCapability::CLIAsTheAgentInterfaceForModelWork by CliStructure::HeadlessAccess;
    satisfy CliCapability::CLIOutputEqualsMCPOutput by CliStructure::ModelVerbs;
    satisfy CliCapability::CLIOutputEqualsMCPOutput by RustCoreEditStructure::ToolDispatch;
    // evidence when moved: crates/sysml-cli/src/discovery.rs `live_records` (select (pid, prefer_dev, listing) and live_records)
    satisfy CliCapability::ExplicitServerSelection by CliStructure::HeadlessAccess;
    satisfy CliCapability::ServerAnswersLate by CliStructure::HeadlessAccess;
    satisfy CliCapability::SameServerForMcp by CliStructure::HeadlessAccess;
    satisfy CliCapability::OtherSideNoted by CliStructure::HeadlessAccess;
    satisfy CliCapability::RecordsDoNotCollide by CliStructure::HeadlessAccess;
    // evidence when moved: crates/sysml-cli/src/args.rs `ServerSel` (--pid with SYSML_SERVER_PID, --prefer-dev)
    satisfy CliCapability::ExplicitServerSelection by CliStructure::Dispatch;
    // evidence when moved: crates/sysml-cli/src/server_cmd.rs `status` (status)
    satisfy CliCapability::ServerStatusListing by CliStructure::ServerCommands;
    // evidence when moved: crates/sysml-cli/src/mcp.rs `install` (mcp status)
    satisfy CliCapability::ServerStatusListing by McpServerStructure::SysmlMcpCommand;
    satisfy CliCapability::HelpWithExamples by CliStructure::Dispatch;
    // evidence when moved: crates/sysml-cli/src/check_cmd.rs `run` (sysml check)
    satisfy CliCapability::CheckCommand by CliStructure::CheckAndFormat;
    // evidence when moved: crates/sysml-core/src/check.rs `check_project` (the problem list)
    satisfy CliCapability::CheckCommand by RustCoreStructure::CheckReport;
    // evidence when moved: crates/sysml-cli/src/apply_cmd.rs `run` (sysml apply --ops)
    satisfy CliCapability::ApplyCommand by CliStructure::ModelVerbs;
    // evidence when moved: crates/sysml-core/src/apply.rs `run_ops` (the transaction)
    satisfy CliCapability::ApplyCommand by RustCoreEditStructure::BatchApply;
}

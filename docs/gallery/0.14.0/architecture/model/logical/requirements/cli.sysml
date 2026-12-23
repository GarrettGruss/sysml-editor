package ReqCli {
    private import Arch::*;
    requirement <'CLI'> CliCapability {
        doc /* The `sysml` command line: parse, validate, edit, query and tool commands that work with or without a running server. */
        @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'CLI-01'> CLICommands {
            doc /* The `sysml` CLI SHALL provide `parse`, `validate`, `check`, `apply`, `create`, `fmt` (alias `format`), `index`, `query`, `rename`, `delete`, `set`, `relate`, `tool`, `diagram check`, `diagram migrate`, `diagrams`, `physical`, `model`, `server`, `mcp`, `skills` and the project commands `init`, `add`, `remove`, `lock`, `sync`, `tree`, `export`, `import` and `project check`, built on the same core as the language server, and SHALL run without VS Code. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI commands"; }
            @Status { value = "implemented"; }
            requirement <'CLI-01.1'> ValidateInCI {
                doc /* WHEN `sysml validate --format json` runs on a workspace with an error THEN it prints the diagnostics and exits with status 1 */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI commands: Validate in CI"; }
            }
            requirement <'CLI-01.2'> Create {
                doc /* WHEN `sysml create part Engine --in Vehicle --file model.sysml` runs THEN the declaration is added by a minimal text edit and the file still parses */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI commands: Create"; }
            }
        }
        requirement <'CLI-02'> MachineReadableOutput {
            doc /* With `--format json` each command SHALL print exactly one JSON object on stdout that validates against `schemas/cli.schema.json`, and SHALL print logs only to stderr. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Machine-readable output"; }
            @Status { value = "implemented"; }
            requirement <'CLI-02.1'> Envelope {
                doc /* WHEN any command runs with `--format json` THEN stdout holds an object with `schemaVersion`, `command`, `ok`, `data` and `diagnostics` */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Machine-readable output: Envelope"; }
            }
            requirement <'CLI-02.2'> CISchemaCheck {
                doc /* WHEN the CLI test suite runs THEN each command's output is validated against its schema definition and a failure fails the build */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Machine-readable output: CI schema check"; }
            }
        }
        requirement <'CLI-03'> DiagnosticObject {
            doc /* Every diagnostic SHALL carry file, range, severity, code and message, with 0-based line and character positions. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Diagnostic object"; }
            @Status { value = "implemented"; }
            requirement <'CLI-03.1'> SyntaxError {
                doc /* WHEN a file has a syntax error THEN the diagnostic has severity `error`, the code `syntax-error` and the range of the offending token */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Diagnostic object: Syntax error"; }
            }
        }
        requirement <'CLI-04'> ExitCodes {
            doc /* The CLI SHALL exit 0 on success, 1 when diagnostics reach the `--fail-on` severity, 2 on a usage error, 3 on an IO or internal error and 4 when a required server is unavailable. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Exit codes"; }
            @Status { value = "implemented"; }
            requirement <'CLI-04.1'> UsageError {
                doc /* WHEN an unknown flag is passed THEN the exit status is 2 and usage is printed to stderr */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Exit codes: Usage error"; }
            }
            requirement <'CLI-04.2'> WarningsOnly {
                doc /* WHEN only warnings exist and `--fail-on error` is in effect THEN the exit status is 0 */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Exit codes: Warnings only"; }
            }
        }
        requirement <'CLI-05'> MCPAndSkillsCommands {
            doc /* `sysml mcp` SHALL run the MCP server on stdio, `sysml mcp install` SHALL register it with the agent configuration and `sysml mcp status` SHALL list the live servers. `sysml skills` SHALL install the bundled skills into `~/.claude/skills`, into `./.claude/skills` with `-p` (`--local`) or into the folder of `-d`, and SHALL overwrite a skill that differs only with `-f`. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "MCP and skills commands"; }
            @Status { value = "implemented"; }
            requirement <'CLI-05.1'> SkillsInstall {
                doc /* WHEN `sysml skills -p` runs THEN the skills are installed into `./.claude/skills` */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "MCP and skills commands: Skills install"; }
            }
        }
        requirement <'CLI-06'> CLIAsTheAgentInterfaceForModelWork {
            doc /* Every model tool in `schemas/mcp-tools.schema.json` SHALL be reachable from the CLI, through a named verb or `sysml tool NAME`, going to the running workspace server when one exists and otherwise running headless on disk. Tools that need the live session SHALL NOT be offered by the CLI. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI as the agent interface for model work"; }
            @Status { value = "implemented"; }
            requirement <'CLI-06.1'> SameResultAsMCP {
                doc /* WHEN the same rename runs through `sysml rename --format json` and through the MCP tool on the same fixture THEN the resulting `data` and the resulting file text are identical */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI as the agent interface for model work: Same result as MCP"; }
            }
            requirement <'CLI-06.2'> UnsavedBuffer {
                doc /* WHEN a server is running with an unsaved edit and `sysml query --format json` runs THEN the result includes the unsaved element, and `data.unsaved` lists the files read from the editor */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI as the agent interface for model work: Unsaved buffer"; }
            }
            requirement <'CLI-06.3'> NothingUnsaved {
                doc /* WHEN a server is running with no unsaved edit and `sysml query` or `sysml validate` runs THEN the output and the exit code are those of the same command with no server */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI as the agent interface for model work: Nothing unsaved"; }
            }
            requirement <'CLI-06.4'> ServerDoesNotAnswer {
                doc /* WHEN `sysml query` or `sysml validate` gets no answer from the live server within 10 seconds THEN it exits 4 and says so */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI as the agent interface for model work: Server does not answer"; }
            }
            requirement <'CLI-06.5'> NoServer {
                doc /* WHEN no server is running and `sysml create` runs THEN it edits the file on disk with the same validation as the tool */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI as the agent interface for model work: No server"; }
            }
            requirement <'CLI-06.6'> Refusal {
                doc /* WHEN a verb targets a file with a syntax error THEN it changes nothing, reports the reason and exits 1 */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI as the agent interface for model work: Refusal"; }
            }
            requirement <'CLI-06.7'> GenericVerb {
                doc /* WHEN `sysml tool sysml_set_transition --args JSON --format json` runs THEN `data` equals the MCP tool output, and a name of a `sysml_ui_*` tool exits 2 listing the valid names */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI as the agent interface for model work: Generic verb"; }
            }
            requirement <'CLI-06.8'> ContractTest {
                doc /* WHEN the contract test suite runs THEN each model operation is run through the CLI and MCP and a difference fails the build */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI as the agent interface for model work: Contract test"; }
            }
        }
        requirement <'CLI-07'> CLIOutputEqualsMCPOutput {
            doc /* With `--format json`, `data` of `rename`, `delete`, `set`, `relate` and `tool` SHALL equal the matching MCP tool's output. `query`, `create` and `validate` SHALL return the CLI-defined result objects in `schemas/cli.schema.json`, reporting the same elements, edits and diagnostics as the tools they compose. The CLI SHALL apply the same validation and refusal rules as the tool. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI output equals MCP output"; }
            @Status { value = "implemented"; }
            requirement <'CLI-07.1'> EqualData {
                doc /* WHEN `sysml rename --format json` and the MCP rename tool run on the same model THEN `data` equals the tool output */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI output equals MCP output: Equal data"; }
            }
            requirement <'CLI-07.2'> SameFacts {
                doc /* WHEN `sysml query --qualified-name Vehicle::engine --format json` and the MCP get-element tool run on the same model THEN the element, kind and range they report are identical */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "CLI output equals MCP output: Same facts"; }
            }
        }
        requirement <'CLI-08'> ExplicitServerSelection {
            doc /* Commands that reach a server SHALL accept `--pid PID`, `--prefer-dev` and the environment variable `SYSML_SERVER_PID`, and SHALL fail with exit 4 and a listing when several live servers match and none was chosen. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Explicit server selection"; }
            @Status { value = "implemented"; }
            requirement <'CLI-08.1'> Ambiguous {
                doc /* WHEN two live servers match the workspace and `sysml query` runs with no selector THEN it prints each server's pid, extension and server version, start time and dev-host flag, and exits 4 */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Explicit server selection: Ambiguous"; }
            }
            requirement <'CLI-08.2'> ChosenByPid {
                doc /* WHEN the same command runs with `--pid` naming one of them THEN it uses that server */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Explicit server selection: Chosen by pid"; }
            }
            requirement <'CLI-08.3'> PreferDev {
                doc /* WHEN one match is an Extension Development Host and `--prefer-dev` is given THEN the development host is used */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Explicit server selection: Prefer dev"; }
            }
        }
        requirement <'CLI-09'> ServerStatusListing {
            doc /* `sysml mcp status` and `sysml server status` SHALL list every live server with pid, extension, server version, start time and dev-host flag. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Server status listing"; }
            @Status { value = "implemented"; }
            requirement <'CLI-09.1'> Status {
                doc /* WHEN `sysml server status --format json` runs with two servers live THEN `data.servers` holds both records */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Server status listing: Status"; }
            }
        }
        requirement <'CLI-10'> HelpWithExamples {
            doc /* Every command and subcommand's `-h`/`--help` output SHALL end with an `Examples` section of two or three runnable examples, in the style of the Azure CLI. Each example has a one-line description followed by the command. Examples SHALL use only the documented flags and SHALL include at least one `--format json` example where the command produces data. The examples SHALL also be published in `schemas/cli.schema.json`, so agents can read them without running the CLI. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Help with examples"; }
            @Status { value = "implemented"; }
            requirement <'CLI-10.1'> HelpShowsExamples {
                doc /* WHEN a user runs `sysml query -h` THEN the output ends with an `Examples` section holding two or three described, runnable `sysml query` commands, at least one with `--format json` */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Help with examples: Help shows examples"; }
            }
            requirement <'CLI-10.2'> ExamplesStayValid {
                doc /* WHEN the CLI test suite runs THEN every example in every help text is parsed against the command's flags and fails the build if it uses an unknown command or flag */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Help with examples: Examples stay valid"; }
            }
        }
        requirement <'CLI-11'> CheckCommand {
            doc /* The `sysml` CLI SHALL provide `check [files...] [--dodaf] [--strict] [--format json|text]` that parses, resolves and runs the semantic rules, prints one problem list with file:line:col, code, message and fix hint, and exits 0 with no errors, 1 with errors (with `--strict` also with warnings), 2 on a usage error, 3 on an I/O error. */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Check command"; }
            @Status { value = "implemented"; }
            requirement <'CLI-11.1'> InheritedFeatureChanged {
                doc /* WHEN a usage changes a feature it inherits from its definition THEN check reports an error at that position with a hint to change the definition and exits 1 */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Check command: Inherited feature changed"; }
            }
            requirement <'CLI-11.2'> DoDAFGaps {
                doc /* WHEN `--dodaf` runs on a model with plan gaps and no errors THEN the gaps are listed as warnings and the exit status is 0 */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Check command: DoDAF gaps"; }
            }
        }
        requirement <'CLI-12'> ApplyCommand {
            doc /* The `sysml` CLI SHALL provide `apply --ops <file.json|->` running tool operations in one transaction, through the live workspace server when there is one (`--pid`, `--prefer-dev`). */
            @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Apply command"; }
            @Status { value = "implemented"; }
            requirement <'CLI-12.1'> Stdin {
                doc /* WHEN `--ops -` is given a JSON list on stdin THEN the operations run as one transaction and the check list is printed */
                @SpecRef { spec = "openspec/specs/cli/spec.md"; title = "Apply command: Stdin"; }
            }
        }
    }
    // The requirement lists every command of the program, which are split over eight leaves of the Cli subsystem; the subsystem is the honest unit.
    satisfy CliCapability::CLICommands by CliStructure::Cli;
    satisfy CliCapability::CLICommands by LanguageServerStructure::DocumentsSnapshot;
    satisfy CliCapability::MachineReadableOutput by CliStructure::Dispatch;
    satisfy CliCapability::DiagnosticObject by CliStructure::Dispatch;
    satisfy CliCapability::DiagnosticObject by RustCoreEditStructure::Facade;
    satisfy CliCapability::ExitCodes by CliStructure::Dispatch;
    satisfy CliCapability::MCPAndSkillsCommands by McpServerStructure::SysmlMcpCommand;
    satisfy CliCapability::MCPAndSkillsCommands by CliStructure::SkillsInstall;
    satisfy CliCapability::CLIAsTheAgentInterfaceForModelWork by CliStructure::ModelVerbs;
    satisfy CliCapability::CLIAsTheAgentInterfaceForModelWork by CliStructure::HeadlessAccess;
    satisfy CliCapability::CLIOutputEqualsMCPOutput by CliStructure::ModelVerbs;
    satisfy CliCapability::CLIOutputEqualsMCPOutput by RustCoreEditStructure::ToolDispatch;
    satisfy CliCapability::ExplicitServerSelection by CliStructure::HeadlessAccess;
    satisfy CliCapability::ExplicitServerSelection by CliStructure::Dispatch;
    satisfy CliCapability::ServerStatusListing by CliStructure::ServerCommands;
    satisfy CliCapability::ServerStatusListing by McpServerStructure::SysmlMcpCommand;
    satisfy CliCapability::HelpWithExamples by CliStructure::Dispatch;
    satisfy CliCapability::CheckCommand by CliStructure::CheckAndFormat;
    satisfy CliCapability::CheckCommand by RustCoreStructure::CheckReport;
    satisfy CliCapability::ApplyCommand by CliStructure::ModelVerbs;
    satisfy CliCapability::ApplyCommand by RustCoreEditStructure::BatchApply;
    // derived from 12 of 12 requirements (leaves of Cli satisfy them); not a judgement of its own
    satisfy CliCapability by CliStructure::Cli;
    // derived from 4 of 12 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy CliCapability by RustCoreStructure::RustCore;
}

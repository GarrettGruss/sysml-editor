/* Interface inventory: the sysml command line. One action def per command and subcommand, the CLI port and interface defs, and the five command groups that perform the commands. */
package SysMLEditorCli {
    private import ScalarValues::*;
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Every command and subcommand of the sysml command line (target/release/sysml --help, recursively): 36 action defs, the root command included, each with its arguments and flags as in parameters, the text report and the JSON envelope as out parameters, the exit codes in doc and a trace to the function that implements it. The global flags are described once on the root command 'sysml'. Envelope: schemas/cli.schema.json (schemaVersion 1.0, command, ok, exitCode, data, diagnostics, error). Exit codes common to all commands: 0 ok, 1 findings, 2 usage, 3 I/O, 4 server unavailable. */

    port def CliSurfacePort {
        doc /* A sysml command line invocation: the arguments go in as a tool call, the text report or the JSON envelope and the exit code come out. */
        in item args : ToolCall;
        out item output : ToolResult;
    }
    interface def CliSurfaceLink {
        doc /* Process invocation of the sysml binary by a caller (a shell, CI, an agent or the extension) with arguments on the command line and the result on stdout and the exit code. */
        end caller : CliSurfacePort;
        end command : ~CliSurfacePort;
    }

    action def 'sysml' {
        doc /* The root of the sysml command line: it parses the global flags, picks a live language server or a headless run on the files on disk, runs the command and prints its result as text or as the JSON envelope. The global flags are described here once and apply to every command. Exit codes: 0 ok; 1 findings (diagnostics at or above the command's threshold, or a refused edit); 2 usage error; 3 I/O or internal error; 4 language server unavailable (several servers and no choice, or one the CLI cannot reach). Help and version exit 0. The clap built-in command sysml help prints the same text as --help and is not modeled separately. */
        @CliCommand { usage = "sysml [--format text|json] [--project DIR] [--no-project] [--library-path DIR]... [-q] [-h] [-V] <COMMAND>"; }
        in format : String = "text" { doc /* --format text|json: output format. json prints exactly one envelope on stdout (schemaVersion, cliVersion, command, ok, exitCode, data, diagnostics, error); logs go to stderr. */ }
        in project : String [0..1] { doc /* --project DIR (alias --workspace): project folder; default is the nearest folder with a sysml.toml at or above the current directory, else the current directory. */ }
        in noProject : Boolean { doc /* --no-project: ignore sysml.toml and use the folder as given. */ }
        in libraryPath : String [0..*] { doc /* --library-path DIR (repeatable): library folder searched for dependencies by sysml.toml; each subfolder with a sysml.toml is a library. */ }
        in quiet : Boolean { doc /* -q, --quiet: print only the qualified name of the element that create, rename, delete, set or relate edited; nothing for other commands. */ }
        in showHelp : Boolean { doc /* -h, --help: print help with two or three runnable examples (exit 0). */ }
        in showVersion : Boolean { doc /* -V, --version: print the version (exit 0). */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : RunCommand;
        action alsoUsesWriteEnvelope : WriteEnvelope;
    }

    action def 'sysml parse' {
        doc /* Parse the given files, or every .sysml and .kerml file of the workspace, and report file and element counts with the syntax errors. Exit codes: 0 every file parsed clean; 1 syntax errors; 2 usage error; 3 a file cannot be read. */
        @CliCommand { usage = "sysml parse [FILES]... [--tree] [--no-libraries]"; }
        in files : String [0..*] { doc /* [FILES]...: files to parse; default every .sysml and .kerml file under the project folder. */ }
        in includeTree : Boolean { doc /* --tree: include the element tree in the output. */ }
        in noLibraries : Boolean { doc /* --no-libraries: do not load the standard libraries. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: files, elements, elapsedMs and, with --tree, tree (ParseResult). */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : Parse;
    }

    action def 'sysml validate' {
        doc /* Validate files against the standard library and the SysML v2 rules and print the diagnostics; the exit status follows the --fail-on threshold. Exit codes: 0 below the --fail-on threshold; 1 diagnostics at or above it; 2 usage error; 3 I/O error; 4 server unavailable. */
        @CliCommand { usage = "sysml validate [PATHS]... [--fail-on error|warning|never] [--rule CODE]... [--max-diagnostics N] [--pid PID] [--prefer-dev]"; }
        in paths : String [0..*] { doc /* [PATHS]...: files or folders to validate; default the whole workspace. */ }
        in failOn : String = "error" { doc /* --fail-on error|warning|never: lowest severity that makes the exit status 1. */ }
        in rule : String [0..*] { doc /* --rule CODE (repeatable): report only diagnostics with this code. */ }
        in maxDiagnostics : Integer [0..1] { doc /* --max-diagnostics N: report at most N diagnostics; the summary counts stay complete and data.truncated is set. */ }
        in pid : Integer [0..1] { doc /* Use the language server of this process id (--pid PID, also the environment variable SYSML_SERVER_PID); without it the single live server of the workspace is used, and several servers with no choice fail with exit 4. */ }
        in preferDev : Boolean { doc /* --prefer-dev: when several servers match, prefer the Extension Development Host. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: files, summary {errors, warnings}, truncated (ValidateResult); diagnostics list the problems. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ValidateModel;
    }

    action def 'sysml check' {
        doc /* The one problem list after writing SysML text: syntax, unresolved names and rules for the whole workspace (all files are read so references resolve), with a fix hint per problem and probable renames, and it reconciles .sysml/ids.json unless a file has syntax errors. Exit codes: 0 no errors (and no warnings with --strict); 1 errors, or warnings with --strict; 2 usage error; 3 I/O error. */
        @CliCommand { usage = "sysml check [FILES]... [--dodaf] [--strict]"; }
        in files : String [0..*] { doc /* [FILES]...: files to report on; default the whole workspace. All files are still read so references resolve. */ }
        in dodaf : Boolean { doc /* --dodaf: also report DoDAF plan gaps as warnings. */ }
        in strict : Boolean { doc /* --strict: also exit 1 when there are warnings (default only errors fail), for CI. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: files, summary {errors, warnings}, ids (CheckResult); each diagnostic carries a hint. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : CheckModel;
        action alsoUsesReconcileIds : ReconcileIds;
    }

    action def 'sysml format' {
        doc /* Rewrite SysML source in the canonical layout, keeping comments; it only reports unless --write is given. Exit codes: 0 nothing to change, or changes written; 1 with --check when a file would change; 2 usage error; 3 I/O error. */
        @CliCommand { usage = "sysml format [FILES]... [--check] [--write]"; }
        in files : String [0..*] { doc /* [FILES]...: files to format; default every .sysml and .kerml file of the workspace. */ }
        in check : Boolean { doc /* --check: exit 1 when a file would change. */ }
        in write : Boolean { doc /* --write: write changes in place. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: checked, changed (FormatResult). */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : FormatSource;
    }

    action def 'sysml index' {
        doc /* Build or refresh the element index and the stable element IDs of .sysml/ids.json, keeping IDs across edits, renames and moves. Exit codes: 0 ok; 1 with --check when IDs are ambiguous; 2 usage error; 3 I/O error. */
        @CliCommand { usage = "sysml index [--check] [--rebuild-ids]"; }
        in check : Boolean { doc /* --check: do not write; exit 1 when IDs are ambiguous. */ }
        in rebuildIds : Boolean { doc /* --rebuild-ids: mint all IDs again from the current text. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: elements, files, minted, tombstoned, ambiguous (IndexResult). */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ReconcileIds;
    }

    action def 'sysml query' {
        doc /* Find elements by name pattern, kind, stable ID or qualified name and print their ID, kind, qualified name, file and range; at least one selector is required. Exit codes: 0 ok (also when nothing matches); 2 usage error (no selector); 3 I/O error; 4 server unavailable. */
        @CliCommand { usage = "sysml query (--name PATTERN | --kind KIND | --id ID | --qualified-name QN) [--limit N] [--pid PID] [--prefer-dev]"; }
        in name : String [0..1] { doc /* --name PATTERN: name pattern; * and ? match. */ }
        in kind : String [0..1] { doc /* --kind KIND: element kind, for example PartUsage. */ }
        in id : String [0..1] { doc /* --id ID: stable element ID (e_ plus 12 characters). */ }
        in qualifiedName : String [0..1] { doc /* --qualified-name QN: exact qualified name. */ }
        in limit : Integer = 100 { doc /* --limit N: report at most N matches. */ }
        in pid : Integer [0..1] { doc /* Use the language server of this process id (--pid PID, also the environment variable SYSML_SERVER_PID); without it the single live server of the workspace is used, and several servers with no choice fail with exit 4. */ }
        in preferDev : Boolean { doc /* --prefer-dev: when several servers match, prefer the Extension Development Host. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: matches[] of {id, kind, name, qualifiedName, file, range}, truncated (QueryResult). */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : QueryModel;
    }

    action def 'sysml apply' {
        doc /* Run a JSON list of tool operations as one all-or-nothing transaction: with a live server they run on its model as one sysml/applyOps request, otherwise on the files on disk, and the result is checked like sysml check. Exit codes: 0 all operations ran and the check is clean; 1 an operation failed or the result has errors, nothing written (data.failed names the operation); 2 invalid operation list; 3 a failure after files were written (data.written is set); 4 server unavailable. */
        @CliCommand { usage = "sysml apply --ops FILE|- [--pid PID] [--prefer-dev]"; }
        in ops : String { doc /* --ops FILE|-: file holding the JSON list of {tool, args} operations, or - for stdin. */ }
        in pid : Integer [0..1] { doc /* Use the language server of this process id (--pid PID, also the environment variable SYSML_SERVER_PID); without it the single live server of the workspace is used, and several servers with no choice fail with exit 4. */ }
        in preferDev : Boolean { doc /* --prefer-dev: when several servers match, prefer the Extension Development Host. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: files, summary, ids, written, operations[], filesWritten (CheckResult) or failed {index, tool, error}. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : RunOperationBatch;
        action alsoUsesCheckModel : CheckModel;
    }

    action def 'sysml create' {
        doc /* Create an element in an owner by planning the text edit with sysml_create_element and writing it to the file; with --dry-run it prints the planned edit only. Exit codes: 0 created (or planned with --dry-run); 1 refused, with the planner reason as an error diagnostic coded refused; 2 invalid input; 3 write failure; 4 server unavailable. */
        @CliCommand { usage = "sysml create <KIND> <NAME> --in OWNER [--file FILE] [--id ID] [--type TYPE] [--doc TEXT] [--metadata SPEC]... [--value VALUE | --value-raw TEXT] [--ref] [--dry-run] [--pid PID] [--prefer-dev]"; }
        in kind : String { doc /* <KIND>: element kind, for example part, part def, attribute. */ }
        in elementName : String { doc /* <NAME>: name of the new element. */ }
        in owner : String { doc /* --in OWNER: qualified name of the owner. */ }
        in file : String [0..1] { doc /* --file FILE: check that the owner is declared in this file. */ }
        in ownerId : String [0..1] { doc /* --id ID: ID of the owner instead of its qualified name. */ }
        in typeName : String [0..1] { doc /* --type TYPE: type of the new usage. */ }
        in docText : String [0..1] { doc /* --doc TEXT: documentation text written as a doc comment. */ }
        in metadataSpecs : String [0..*] { doc /* --metadata SPEC (repeatable): Name or #Name for a tag, Name:key=value;key=value for an annotation. */ }
        in value : String [0..1] { doc /* --value VALUE: value of an attribute usage: true/false or an exactly written number, else text. */ }
        in valueRaw : String [0..1] { doc /* --value-raw TEXT: value written as source text, for an expression or enum literal; conflicts with --value. */ }
        in asRef : Boolean { doc /* --ref: create a ref usage that cites an element. */ }
        in dryRun : Boolean { doc /* --dry-run: plan the edit and print it without writing. */ }
        in pid : Integer [0..1] { doc /* Use the language server of this process id (--pid PID, also the environment variable SYSML_SERVER_PID); without it the single live server of the workspace is used, and several servers with no choice fail with exit 4. */ }
        in preferDev : Boolean { doc /* --prefer-dev: when several servers match, prefer the Extension Development Host. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: element {id, kind, qualifiedName, file, range}, dryRun, changes[] (CreateResult). With -q the text output is the qualified name only. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ComposeEditVerb;
        action alsoUsesEditModel : EditModel;
    }

    action def 'sysml rename' {
        doc /* Rename an element and every reference to it, planned by sysml_rename_element and written to the files; with --dry-run it prints the planned edit only. Exit codes: 0 renamed (or planned); 1 refused (for example no element with that qualified name); 2 invalid input; 3 write failure; 4 server unavailable. */
        @CliCommand { usage = "sysml rename (--id ID | --qualified-name QN) <NEW_NAME> [--dry-run] [--pid PID] [--prefer-dev]"; }
        in id : String [0..1] { doc /* --id ID: stable element ID. */ }
        in qualifiedName : String [0..1] { doc /* --qualified-name QN: qualified name of the element. */ }
        in newName : String { doc /* <NEW_NAME>: the new name. */ }
        in dryRun : Boolean { doc /* --dry-run: plan the edit and print it without writing. */ }
        in pid : Integer [0..1] { doc /* Use the language server of this process id (--pid PID, also the environment variable SYSML_SERVER_PID); without it the single live server of the workspace is used, and several servers with no choice fail with exit 4. */ }
        in preferDev : Boolean { doc /* --prefer-dev: when several servers match, prefer the Extension Development Host. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: the output object of the matching MCP tool, unchanged (ToolResult of the schema). */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ComposeEditVerb;
        action alsoUsesEditModel : EditModel;
    }

    action def 'sysml delete' {
        doc /* Delete an element, refusing when other elements refer to it unless --force is given; with --dry-run it prints what would change. Exit codes: 0 deleted (or planned); 1 refused (references exist without --force, or no such element); 2 invalid input; 3 write failure; 4 server unavailable. */
        @CliCommand { usage = "sysml delete (--id ID | --qualified-name QN) [--force] [--dry-run] [--pid PID] [--prefer-dev]"; }
        in id : String [0..1] { doc /* --id ID: stable element ID. */ }
        in qualifiedName : String [0..1] { doc /* --qualified-name QN: qualified name of the element. */ }
        in force : Boolean { doc /* --force: delete even when other elements refer to it. */ }
        in dryRun : Boolean { doc /* --dry-run: plan the edit and print it without writing. */ }
        in pid : Integer [0..1] { doc /* Use the language server of this process id (--pid PID, also the environment variable SYSML_SERVER_PID); without it the single live server of the workspace is used, and several servers with no choice fail with exit 4. */ }
        in preferDev : Boolean { doc /* --prefer-dev: when several servers match, prefer the Extension Development Host. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: the output object of sysml_delete_element, unchanged. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ComposeEditVerb;
        action alsoUsesEditModel : EditModel;
        action alsoUsesAnalyzeImpact : AnalyzeImpact;
    }

    action def 'sysml set' {
        doc /* Set properties of an element such as type, shortName, multiplicity or direction, planned by sysml_set_element_properties; features a usage inherits from its definition are refused. Exit codes: 0 set (or planned); 1 refused; 2 invalid input; 3 write failure; 4 server unavailable. */
        @CliCommand { usage = "sysml set (--id ID | --qualified-name QN) <KEY=VALUE>... [--dry-run] [--pid PID] [--prefer-dev]"; }
        in id : String [0..1] { doc /* --id ID: stable element ID. */ }
        in qualifiedName : String [0..1] { doc /* --qualified-name QN: qualified name of the element. */ }
        in properties : String [1..*] { doc /* <KEY=VALUE>...: the properties to set, for example type=Engine shortName=E1 multiplicity=2 direction=in. */ }
        in dryRun : Boolean { doc /* --dry-run: plan the edit and print it without writing. */ }
        in pid : Integer [0..1] { doc /* Use the language server of this process id (--pid PID, also the environment variable SYSML_SERVER_PID); without it the single live server of the workspace is used, and several servers with no choice fail with exit 4. */ }
        in preferDev : Boolean { doc /* --prefer-dev: when several servers match, prefer the Extension Development Host. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: the output object of sysml_set_element_properties, unchanged. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ComposeEditVerb;
        action alsoUsesEditModel : EditModel;
    }

    action def 'sysml relate' {
        doc /* Add a relationship (specialization, connection, satisfy, ...) between two elements, planned by sysml_create_relationship. Exit codes: 0 related (or planned); 1 refused (for example a relationship kind not allowed between the two elements); 2 invalid input; 3 write failure; 4 server unavailable. */
        @CliCommand { usage = "sysml relate <KIND> --from QN --to QN [--dry-run] [--pid PID] [--prefer-dev]"; }
        in kind : String { doc /* <KIND>: relationship kind, for example specialization, connection, satisfy. */ }
        in fromElement : String { doc /* --from QN: qualified name of the source element. */ }
        in toElement : String { doc /* --to QN: qualified name of the target element. */ }
        in dryRun : Boolean { doc /* --dry-run: plan the edit and print it without writing. */ }
        in pid : Integer [0..1] { doc /* Use the language server of this process id (--pid PID, also the environment variable SYSML_SERVER_PID); without it the single live server of the workspace is used, and several servers with no choice fail with exit 4. */ }
        in preferDev : Boolean { doc /* --prefer-dev: when several servers match, prefer the Extension Development Host. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: the output object of sysml_create_relationship, unchanged. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ComposeEditVerb;
        action alsoUsesEditModel : EditModel;
    }

    action def 'sysml diagram' {
        doc /* Group command for diagram files; today its only subcommand is migrate. Without a subcommand it prints help and exits 2. Exit codes: 2 missing subcommand (help printed); 0 with --help. */
        @CliCommand { usage = "sysml diagram <COMMAND>"; }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : RunCommand;
    }

    action def 'sysml diagram migrate' {
        doc /* Migrate .sysmld diagram files to version 2 with stable element IDs, keeping the original as FILE.v1.bak and rebinding references through the model. Exit codes: 0 every file migrated; 1 some references stay unresolved (listed with a hint); 3 a file failed or the sidecar cannot be saved. */
        @CliCommand { usage = "sysml diagram migrate <FILES>..."; }
        in files : String [1..*] { doc /* <FILES>...: the .sysmld files to migrate. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: files[] of {file, status, unresolvedRefs} (DiagramResult). */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : MigrateDiagram;
    }

    action def 'sysml tool' {
        doc /* Run one model tool by name, the same tool an agent calls over MCP, against the live server or headless on disk; write plans are applied to the files. The tools themselves are modeled in SysMLEditorMcp. Exit codes: 0 ok; 1 the tool refused or failed; 2 unknown or MCP-only tool name (the valid names are listed) or invalid arguments; 3 write failure; 4 server unavailable. */
        @CliCommand { usage = "sysml tool <NAME> [--args JSON | --args-file FILE] [--pid PID] [--prefer-dev]"; }
        in toolName : String { doc /* <NAME>: tool name, for example sysml_get_element; MCP-only tools (the sysml_ui_* tools) are refused headless. */ }
        in args : String [0..1] { doc /* --args JSON: tool arguments as a JSON object. */ }
        in argsFile : String [0..1] { doc /* --args-file FILE: read the tool arguments from a file. */ }
        in pid : Integer [0..1] { doc /* Use the language server of this process id (--pid PID, also the environment variable SYSML_SERVER_PID); without it the single live server of the workspace is used, and several servers with no choice fail with exit 4. */ }
        in preferDev : Boolean { doc /* --prefer-dev: when several servers match, prefer the Extension Development Host. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: the output object of the tool, unchanged (ToolResult of the schema). */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ComposeEditVerb;
        action alsoUsesServeTools : ServeTools;
    }

    action def 'sysml init' {
        doc /* Create a sysml.toml project manifest and a starter model; it never overwrites an existing manifest. Exit codes: 0 created; 2 usage error (sysml.toml already exists); 3 I/O error. */
        @CliCommand { usage = "sysml init [DIR] [--name NAME] [--lib] [--from-folder]"; }
        in dir : String [0..1] { doc /* [DIR]: folder to initialise; default the project folder or the current directory. */ }
        in projectName : String [0..1] { doc /* --name NAME: project name; default the folder name. */ }
        in lib : Boolean { doc /* --lib: mark the project as a library meant to be depended on. */ }
        in fromFolder : Boolean { doc /* --from-folder: infer the [scope] include globs from the existing .sysml and .kerml files. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : InitProject;
    }

    action def 'sysml add' {
        doc /* Add a dependency to sysml.toml and update sysml.lock; a bare name resolves a bundled project such as dodaf or a library folder. Exit codes: 0 added; 1 the dependency cannot be resolved (diagnostics); 2 usage error; 3 I/O error. */
        @CliCommand { usage = "sysml add <DEP> [--path DIR] [--version RANGE]"; }
        in dep : String { doc /* <DEP>: dependency name. */ }
        in path : String [0..1] { doc /* --path DIR: path to a project folder, relative to the current directory. */ }
        in versionRange : String [0..1] { doc /* --version RANGE: version range in Cargo syntax, for example ^2.2.0; default ^ the version found. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ResolveDependencies;
    }

    action def 'sysml remove' {
        doc /* Remove a dependency from sysml.toml and update sysml.lock. Exit codes: 0 removed; 2 usage error (not a dependency of this project); 3 I/O error. */
        @CliCommand { usage = "sysml remove <DEP>"; }
        in dep : String { doc /* <DEP>: dependency name. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ResolveDependencies;
    }

    action def 'sysml lock' {
        doc /* Resolve the dependencies of sysml.toml from paths, library folders and bundled libraries, and write sysml.lock. Exit codes: 0 resolved; 1 resolution problems or, with --locked or --frozen, sysml.lock would change; 3 I/O error. */
        @CliCommand { usage = "sysml lock [--locked] [--frozen]"; }
        in locked : Boolean { doc /* --locked: fail instead of changing sysml.lock. */ }
        in frozen : Boolean { doc /* --frozen: like --locked, and resolve nothing that is not in sysml.lock. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : WriteLockFile;
        action alsoUsesResolveDependencies : ResolveDependencies;
    }

    action def 'sysml sync' {
        doc /* Resolve and verify the dependencies and write sysml.lock; it behaves like lock and fills no cache. Exit codes: 0 in sync; 1 resolution problems or sysml.lock out of date with --locked or --frozen; 3 I/O error. */
        @CliCommand { usage = "sysml sync [--locked] [--frozen]"; }
        in locked : Boolean { doc /* --locked: fail instead of changing sysml.lock. */ }
        in frozen : Boolean { doc /* --frozen: like --locked, and resolve nothing that is not in sysml.lock. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : WriteLockFile;
        action alsoUsesResolveDependencies : ResolveDependencies;
    }

    action def 'sysml tree' {
        doc /* Print the resolved dependency tree of the project. Exit codes: 0 printed; 1 the dependencies cannot be resolved; 3 I/O error. */
        @CliCommand { usage = "sysml tree"; }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ResolveDependencies;
    }

    action def 'sysml export' {
        doc /* Export the project as a KerML project archive (.kpar) with .project.json, .meta.json and the model files. Exit codes: 0 written; 1 manifest problems; 2 usage error (no --kpar); 3 I/O error. */
        @CliCommand { usage = "sysml export --kpar [-o FILE] [--with-diagrams] [--no-checksum]"; }
        in kpar : Boolean { doc /* --kpar: write a .kpar archive (required; without it the command exits 2). */ }
        in output : String [0..1] { doc /* -o, --output FILE: archive path; default NAME-VERSION.kpar in the project folder. */ }
        in withDiagrams : Boolean { doc /* --with-diagrams: also include .sysmld diagrams and .sysml/ids.json. */ }
        in noChecksum : Boolean { doc /* --no-checksum: leave the SHA-256 checksums out of .meta.json. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ExportArchive;
    }

    action def 'sysml import' {
        doc /* Import a KerML project archive (.kpar) into a new folder; it refuses a folder that is not empty and writes nothing when the archive has problems. Exit codes: 0 imported; 1 archive problems (diagnostics, nothing written); 2 usage error (folder not empty); 3 I/O error. */
        @CliCommand { usage = "sysml import <FILE> [-d DIR]"; }
        in archive : String { doc /* <FILE>: the .kpar archive. */ }
        in dir : String [0..1] { doc /* -d, --dir DIR (alias --output): new folder to write; default ./NAME from the archive project name; must be empty or missing. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: imported and the written files; diagnostics carry the import notes. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ImportArchive;
    }

    action def 'sysml project' {
        doc /* Group command for the project manifest; today its only subcommand is check. Without a subcommand it prints help and exits 2. Exit codes: 2 missing subcommand (help printed); 0 with --help. */
        @CliCommand { usage = "sysml project <COMMAND>"; }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : RunCommand;
    }

    action def 'sysml project check' {
        doc /* Validate sysml.toml, the dependencies and sysml.lock and report the problems as diagnostics. Exit codes: 0 no errors; 1 errors; 3 I/O error. */
        @CliCommand { usage = "sysml project check"; }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : LoadProject;
    }

    action def 'sysml physical' {
        doc /* Group command for the physical model generated from source code; it runs extract, allocate or check. Without a subcommand it prints help and exits 2. Exit codes: 2 missing subcommand (help printed); 0 with --help. */
        @CliCommand { usage = "sysml physical <COMMAND>"; }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : RunPhysicalVerb;
    }

    action def 'sysml physical extract' {
        doc /* Generate the physical SysML model from source code (python, typescript, rust), keeping element IDs across moves; the [physical] table of sysml.toml supplies the roots and languages. Exit codes: 0 written, or unchanged with --check; 1 with --check when regeneration would change the files; 2 usage error; 3 I/O error. */
        @CliCommand { usage = "sysml physical extract [SRC] [--lang LANG]... [--out FILE] [--package NAME] [--check]"; }
        in src : String [0..1] { doc /* [SRC]: source folder that @CodeRef paths and the roots of [physical] are relative to; default the project folder. */ }
        in lang : String [0..*] { doc /* --lang LANG (repeatable): language to read; default the languages of [physical]. */ }
        in outFile : String = "physical/model.sysml" { doc /* --out FILE: output file, relative to the project folder. */ }
        in packageName : String = "PhysicalModel" { doc /* --package NAME: name of the generated package. */ }
        in check : Boolean { doc /* --check: write nothing; exit 1 when the files would change. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ExtractPhysical;
    }

    action def 'sysml physical allocate' {
        doc /* Allocate a logical element to one or more physical elements, or remove the allocation, in the allocation file keyed by element ID. Exit codes: 0 written; 2 usage error (unknown logical or physical element); 3 I/O error. */
        @CliCommand { usage = "sysml physical allocate <LOGICAL> <PHYSICAL>... [--remove] [--file FILE]"; }
        in logical : String { doc /* <LOGICAL>: logical element, a qualified name or an e_ ID. */ }
        in physical : String [1..*] { doc /* <PHYSICAL>...: physical element as path[::symbol], qualified name, e_ ID, or a folder glob (one or more). */ }
        in remove : Boolean { doc /* --remove: remove the allocations instead of adding them. */ }
        in file : String = "allocations.sysml" { doc /* --file FILE: allocation file, relative to the project folder. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : AllocateLogical;
    }

    action def 'sysml physical check' {
        doc /* Report drift between the logical model, the allocations and the physical model: unallocated functions, untraced code and allocations to removed symbols. Exit codes: 0 no errors (and no warnings with --strict); 1 errors, or warnings with --strict; 3 I/O error. */
        @CliCommand { usage = "sysml physical check [--strict]"; }
        in strict : Boolean { doc /* --strict: also exit 1 when there are warnings (default only errors fail), for CI. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : CheckDrift;
    }

    action def 'sysml server' {
        doc /* Run the language server: with --stdio it serves LSP on stdin and stdout, listens on a local socket once the client named its workspace roots and writes a discovery record per root in .sysml/server.json. Known gap: --socket, --log-level and a bare sysml server parse but are not implemented and exit 3 with sysml server is not implemented yet. Exit codes: 0 the client closed the connection; 3 the mode is not implemented (--socket or no flag). */
        @CliCommand { usage = "sysml server [--stdio | --socket PATH] [--log-level LEVEL] [status]"; }
        in stdio : Boolean { doc /* --stdio: serve on stdin and stdout, as an editor does. */ }
        in socket : String [0..1] { doc /* --socket PATH: serve on a local socket (parsed, not implemented: exit 3). */ }
        in logLevel : String [0..1] { doc /* --log-level LEVEL: log level (parsed, not used). */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : PublishServerEndpoint;
        action alsoUsesShareWorkspaceModel : ShareWorkspaceModel;
    }

    action def 'sysml server status' {
        doc /* List every live language server of the workspace (pid, transport, socket, versions, development-host flag) from the discovery records, and remove the records of dead processes. Exit codes: 0 listed (also when none is live); 3 I/O error. */
        @CliCommand { usage = "sysml server status"; }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: servers[] of ServerRecord. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : DiscoverServer;
    }

    action def 'sysml skills' {
        doc /* Install the agent skills bundled in the binary (one SKILL.md per skill) into an agent skills folder. Exit codes: 0 installed or already up to date; 1 an installed skill differs from the bundled one and --force is missing (nothing written); 3 the target cannot be resolved or written. */
        @CliCommand { usage = "sysml skills [-p | -d DIR] [-f] [-n]"; }
        in local : Boolean { doc /* -p, --local: install into ./.claude/skills instead of ~/.claude/skills. */ }
        in dir : String [0..1] { doc /* -d, --dir DIR: install into this folder. */ }
        in force : Boolean { doc /* -f, --force: overwrite skills that differ from the bundled version. */ }
        in dryRun : Boolean { doc /* -n, --dry-run: show what would be installed without writing. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: installed[], skipped[] (SkillsResult). */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : InstallAgentSkills;
    }

    action def 'sysml mcp' {
        doc /* Run the MCP server on stdio for an agent: each tool call goes to the live workspace server over its local socket (sysml/tool), or runs headless on the files on disk, until stdin closes. SYSML_WORKSPACE_TRUSTED=0 opts out of headless trust. Exit codes: 0 stdin closed; 4 several servers and no choice, or the named pid is not live (checked before serving). */
        @CliCommand { usage = "sysml mcp [install | status] [--pid PID] [--prefer-dev]"; }
        in pid : Integer [0..1] { doc /* Use the language server of this process id (--pid PID, also the environment variable SYSML_SERVER_PID); without it the single live server of the workspace is used, and several servers with no choice fail with exit 4. */ }
        in preferDev : Boolean { doc /* --prefer-dev: when several servers match, prefer the Extension Development Host. */ }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: command specific result under the common envelope. */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ServeMcpOverStdio;
        action alsoUsesDiscoverServer : DiscoverServer;
    }

    action def 'sysml mcp install' {
        doc /* Register the sysml MCP server in the .mcp.json of the workspace, keeping other entries; nothing is written when it is already registered. Exit codes: 0 registered or already registered; 3 .mcp.json is not a JSON object or cannot be written. */
        @CliCommand { usage = "sysml mcp install"; }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: registered, serverRunning, servers[] (McpResult). */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : InstallAgentMcpConfig;
    }

    action def 'sysml mcp status' {
        doc /* Show whether the sysml MCP server is registered in .mcp.json and which language servers are live for the workspace. Exit codes: 0 reported. */
        @CliCommand { usage = "sysml mcp status"; }
        out report : String { doc /* Text report on stdout (--format text). */ }
        out envelope : ToolResult { doc /* JSON envelope on stdout (--format json). data: registered, serverRunning, servers[] (McpResult). */ }
        out exitCode : Integer { doc /* Process exit status. */ }
        action implementedBy : ServeMcpOverStdio;
        action alsoUsesDiscoverServer : DiscoverServer;
    }

    #System part def InspectCommands {
        doc /* Commands that read and check: parse, validate, check, format, index, query, and the root command that holds the global flags. Code: crates/sysml-cli/src/check_cmd.rs, index_cmd.rs, query_cmd.rs. Level 2 component of Cli. */
        perform action root : 'sysml';
        perform action parse : 'sysml parse';
        perform action validate : 'sysml validate';
        perform action check : 'sysml check';
        perform action format : 'sysml format';
        perform action index : 'sysml index';
        perform action query : 'sysml query';
        port fromEditCommands : ~CallPort;
        port fromFrontEnd : ~CallPort;
        port fromPhysicalCommands : ~CallPort;
        port fromProjectCommands : ~CallPort;
        port toBackend : CallPort;
        port toCore : ModelPort;
        port toEnvelope : CallPort;
    }

    #System part def EditCommands {
        doc /* Commands that change the model: apply, create, rename, delete, set, relate, diagram (and migrate), tool. Code: crates/sysml-cli/src/apply_cmd.rs. Level 2 component of Cli. */
        perform action apply : 'sysml apply';
        perform action create : 'sysml create';
        perform action rename : 'sysml rename';
        perform action delete : 'sysml delete';
        perform action set : 'sysml set';
        perform action relate : 'sysml relate';
        perform action diagram : 'sysml diagram';
        perform action diagramMigrate : 'sysml diagram migrate';
        perform action tool : 'sysml tool';
        port toBackend : CallPort;
        port toCore : ModelPort;
        port toEnvelope : CallPort;
        port toFrontEnd : CallPort;
        port toInspectCommands : CallPort;
        port toServerCommands : CallPort;
    }

    #System part def ProjectCommands {
        doc /* Manifest and archive commands: init, add, remove, lock, sync, tree, export, import, project (and check). Code: crates/sysml-cli/src/project_cmd.rs. Level 2 component of Cli. */
        perform action init : 'sysml init';
        perform action add : 'sysml add';
        perform action remove : 'sysml remove';
        perform action lock : 'sysml lock';
        perform action sync : 'sysml sync';
        perform action tree : 'sysml tree';
        perform action exportArchive : 'sysml export';
        perform action importArchive : 'sysml import';
        perform action project : 'sysml project';
        perform action projectCheck : 'sysml project check';
        port fromFrontEnd : ~CallPort;
        port toCore : ModelPort;
        port toEnvelope : CallPort;
        port toInspectCommands : CallPort;
    }

    #System part def PhysicalCommands {
        doc /* The physical verbs: physical (and extract, allocate, check). Code: crates/sysml-cli/src/physical_cmd.rs. Level 2 component of Cli. */
        perform action physical : 'sysml physical';
        perform action physicalExtract : 'sysml physical extract';
        perform action physicalAllocate : 'sysml physical allocate';
        perform action physicalCheck : 'sysml physical check';
        port physical : PhysicalPort;
        port toCore : ModelPort;
        port toEnvelope : CallPort;
        port toFrontEnd : CallPort;
        port toInspectCommands : CallPort;
    }

    #System part def ServerCommands {
        doc /* server (and status), skills, mcp (and install, status). Code: crates/sysml-cli/src/server_cmd.rs, skills_cmd.rs, mcp.rs. Level 2 component of Cli. */
        perform action mcpStdio : ServeMcpOverStdio;
        perform action installMcpConfig : InstallAgentMcpConfig;
        perform action server : 'sysml server';
        perform action serverStatus : 'sysml server status';
        perform action skills : 'sysml skills';
        perform action mcp : 'sysml mcp';
        perform action mcpInstall : 'sysml mcp install';
        perform action mcpStatus : 'sysml mcp status';
        port fromEditCommands : ~CallPort;
        port fromFrontEnd : ~CallPort;
        port mcpStdio : ~McpStdioPort;
        port server : LspPort;
        port toBackend : CallPort;
        port toCore : ModelPort;
        port toEnvelope : CallPort;
    }

}

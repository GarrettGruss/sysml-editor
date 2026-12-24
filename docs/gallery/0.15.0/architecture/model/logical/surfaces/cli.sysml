package SurfaceCli {
    private import Arch::*;
    private import ScalarValues::*;
    doc /* The command line of the sysml program: every command and subcommand as read from its own help, each traced to the function that runs it. */
    item def CliCommand {
        doc /* One command or subcommand of the sysml program, with its arguments, flags, output and exit codes. */
        attribute summary : String;
        attribute arguments : String;
        attribute flags : String;
        attribute output : String;
        attribute exitCodes : String;
        attribute runsWhen : String;
    }
    item def CliReadCommands {
        doc /* The commands that read, check, format and query a model without changing its meaning. */
        @Inventory { surface = "cli"; }
        item 'sysml' : CliCommand {
            doc /* The program itself: the options that every command takes. */
            :>> summary = "SysML v2 command line tool";
            :>> arguments = "a command; help prints the help of a command";
            :>> flags = "--format <FORMAT>: Output format [default: text] [possible values: text, json, md]; --project <DIR>: Project folder; `--workspace` is an alias (default: the nearest folder with a sysml.toml at or above the current directory, else the current directory); --no-project: Ignore sysml.toml: use the folder as given, as before manifests existed; --library-path <DIR>: Library folder searched for dependencies by `sysml.toml` (repeatable); each subfolder with a sysml.toml is a library; -q, --quiet: Terse output: print only the qualified name of the element that create, rename, delete, set or relate edited (nothing for other commands); -h, --help: Print help (see more with '--help'); -V, --version: Print version";
            :>> output = "help text; -V prints the version";
            :>> exitCodes = "0 ok; 1 findings; 2 usage error; 3 I/O or internal error; 4 server unavailable (these codes are the same for every command; the envelope in the CLI schema repeats them)";
        }
        item 'parse' : CliCommand {
            doc /* Parse files and report counts and diagnostics. */
            :>> summary = "Parse files and report counts and diagnostics";
            :>> arguments = "[FILES]...";
            :>> flags = "--tree: Include the element tree; --no-libraries: Do not load the standard libraries";
            :>> output = "text lines; with --format json one envelope with data of type ParseResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 a file has syntax errors; 3 a file cannot be read";
        }
        item 'validate' : CliCommand {
            doc /* Validate files against the standard library. */
            :>> summary = "Validate files against the standard library";
            :>> arguments = "[PATHS]...";
            :>> flags = "--fail-on <FAIL_ON>: Lowest severity that makes the exit status 1 [default: error] [possible values: error, warning, never]; --rule <CODE>: Only report diagnostics with this code (repeatable); --max-diagnostics <N>: Report at most this many diagnostics; --pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope with data of type ValidateResult; when the named files are in several projects the data is of type ProjectsResult (the data of each project, with its folder)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 a problem at or above --fail-on; 3 files cannot be read; 4 the chosen server cannot be reached";
            :>> runsWhen = "with a live server its unsaved text counts; otherwise the files on disk are read; run from a folder that is in no project, each named file goes to its own project (RunFileCommandPerProject)";
        }
        item 'check' : CliCommand {
            doc /* Check files after writing SysML text: syntax, names, rules, optional DoDAF plan. */
            :>> summary = "Check files after writing SysML text: syntax, names, rules, optional DoDAF plan";
            :>> arguments = "[FILES]...: Files to report on (default: the whole workspace); all files are still read so references resolve";
            :>> flags = "--dodaf: Also report DoDAF plan gaps as warnings; --strict: Also exit 1 when there are warnings (default: only errors fail), for CI";
            :>> output = "text lines; with --format json one envelope with data of type CheckResult; when the named files are in several projects the data is of type ProjectsResult (the data of each project, with its folder)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 an error, or with --strict any problem that is not a hint; 2 a named file is not in the project; 3 files cannot be read";
            :>> runsWhen = "run from a folder that is in no project, each named file goes to its own project (RunFileCommandPerProject), one summary for each project; the IDs of a file with syntax errors are left as they are and the report names it";
        }
        item 'fmt' : CliCommand {
            doc /* Format the project's SysML and KerML files (alias: `format`). */
            :>> summary = "Format the project's SysML and KerML files (alias: `format`)";
            :>> arguments = "[PATHS]...: Files or folders; default: the project's own files";
            :>> flags = "--check: Write nothing; exit 1 when a file would change; --stdin: Read one text from standard input and write the result to standard output";
            :>> output = "text lines; with --format json one envelope with data of type FormatResult; with --stdin the formatted text; when the named files are in several projects the data is of type ProjectsResult (the data of each project, with its folder)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 a file cannot be formatted (syntax error), or with --check a file would change; 2 --stdin with a path, or a path that does not exist; 3 files cannot be read or written";
            :>> runsWhen = "run from a folder that is in no project, each named file goes to its own project (RunFileCommandPerProject); a file that is not one of the project's own files is refused and nothing is formatted";
        }
        item 'index' : CliCommand {
            doc /* Build or refresh the element index and stable IDs. */
            :>> summary = "Build or refresh the element index and stable IDs";
            :>> arguments = "none";
            :>> flags = "--check: Do not write; exit 1 when IDs are ambiguous; --rebuild-ids: Mint all IDs again from the current text";
            :>> output = "text lines; with --format json one envelope with data of type IndexResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 with --check, IDs are ambiguous (two elements cannot be told apart); 3 files cannot be read or written";
        }
        item 'query' : CliCommand {
            doc /* Find elements. */
            :>> summary = "Find elements";
            :>> arguments = "none";
            :>> flags = "--name <PATTERN> (one of --name, --kind, --id, --qualified-name is required): Name pattern; `*` and `?` match; --kind <KIND> (one of --name, --kind, --id, --qualified-name is required): Element kind, for example `PartUsage`; --id <ID> (one of --name, --kind, --id, --qualified-name is required); --qualified-name <QN> (one of --name, --kind, --id, --qualified-name is required); --limit <N>: Report at most this many matches [default: 100]; --pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope with data of type QueryResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 3 the project cannot be loaded; 4 the chosen server cannot be reached (a search with no match still exits 0)";
            :>> runsWhen = "with a live server its unsaved text counts; otherwise the files on disk are read";
        }
        item 'model' : CliCommand {
            doc /* Print the element model of the project (the language server's `model/documents`). */
            :>> summary = "Print the element model of the project (the language server's `model/documents`)";
            :>> arguments = "one of: documents";
            :>> flags = "none";
            :>> output = "prints the help of its subcommands";
            :>> exitCodes = "0 ok; 2 usage error (every command)";
        }
        item 'model documents' : CliCommand {
            doc /* Print the whole element model of the workspace documents as the language server's `model/documents` answer. */
            :>> summary = "Print the whole element model of the workspace documents as the language server's `model/documents` answer";
            :>> arguments = "[PATHS]...: Only these documents (default: every workspace document)";
            :>> flags = "--library: Also include the library documents the chosen documents resolve into; --serve: Answer many requests: read one JSON request per line on stdin (`{\"workspace\": DIR, \"library\": BOOL}`) and write one JSON line per answer (`{\"data\": ...}` or `{\"error\": ...}`); the library documents are serialized once";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 a named path is missing from the model; 3 the model cannot be built";
            :>> runsWhen = "without --serve PrintModelDocuments prints one answer; with --serve ServeModelDocuments answers one request for each line of standard input";
        }
        dependency from 'sysml' to FnCli::Commands::ParseCommandLine;
        dependency from 'sysml' to FnCli::Commands::PrintHelpWithExamples;
        dependency from 'parse' to FnCli::Commands::RunParseCommand;
        dependency from 'validate' to FnCli::Commands::RunValidateCommand;
        dependency from 'check' to FnCli::Checking::RunCheckCommand;
        dependency from 'fmt' to FnCli::Checking::RunFormatCommand;
        dependency from 'index' to FnCli::Verbs::BuildIdIndex;
        dependency from 'query' to FnCli::Verbs::QueryElements;
        dependency from 'model' to FnCli::Commands::ParseCommandLine;
        dependency from 'model documents' to FnCli::Commands::PrintModelDocuments;
        dependency from 'model documents' to FnCli::Commands::ServeModelDocuments;
    }
    item def CliEditCommands {
        doc /* The commands that change the model: the edit verbs, operation lists and model tools. */
        @Inventory { surface = "cli"; }
        item 'apply' : CliCommand {
            doc /* Run tool operations from a JSON list as one all-or-nothing transaction. */
            :>> summary = "Run tool operations from a JSON list as one all-or-nothing transaction";
            :>> arguments = "none";
            :>> flags = "--ops <FILE|-> (required): File holding `[{ \"tool\": NAME, \"args\": {...} }, ...]`, or `-` for stdin; --pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope with data of type CheckResult (ApplyFailure when an operation failed)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 an operation failed or was refused (nothing written); 2 the operations are not valid input; 3 writing failed after files may have changed; 4 the server cannot be reached";
            :>> runsWhen = "with a live server the operations go to it as one request; otherwise they run on the files on disk";
        }
        item 'create' : CliCommand {
            doc /* Create an element in an owner. */
            :>> summary = "Create an element in an owner";
            :>> arguments = "<KIND>: Element kind, for example `part`, `part def`, `attribute`; <NAME>";
            :>> flags = "--in <OWNER> (required): Qualified name of the owner; --file <FILE>: Check that the owner is declared in this file; --id <ID>: ID of the owner (instead of its qualified name); --type <TYPE>: Type of the new usage; --doc <TEXT>: Documentation text (`doc /* ... */`); --metadata <SPEC>: Metadata, repeatable: `Name` or `#Name` (a tag), `Name:key=value;key=value` (an annotation; values typed like --value, \"quoted\" forces text); --value <VALUE>: Value of an attribute usage: true/false or an exactly written number, else text; --value-raw <TEXT>: Value written as source text, for an expression such as `10 [kg]` or an enum literal; --ref: Create a ref usage that cites an element (`ref item x : T;`); --dry-run; --pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope with data of type CreateResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the planner refused (nothing changed); 2 not valid input (unknown key, bad name or arguments); 3 files cannot be read or written; 4 the server cannot be reached or several match";
            :>> runsWhen = "the live server plans the edit when one is running (and the editor applies it); otherwise the verb plans it on the files on disk (RouteToLiveServer chooses)";
        }
        item 'rename' : CliCommand {
            doc /* Rename an element and its references. */
            :>> summary = "Rename an element and its references";
            :>> arguments = "<NEW_NAME>";
            :>> flags = "--id <ID> (one of --id, --qualified-name is required): Stable element ID; --qualified-name <QN> (one of --id, --qualified-name is required): Qualified name; --dry-run; --pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope with data of type ToolResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the planner refused (nothing changed); 2 not valid input (unknown key, bad name or arguments); 3 files cannot be read or written; 4 the server cannot be reached or several match";
            :>> runsWhen = "as create";
        }
        item 'delete' : CliCommand {
            doc /* Delete an element. */
            :>> summary = "Delete an element";
            :>> arguments = "none";
            :>> flags = "--id <ID> (one of --id, --qualified-name is required): Stable element ID; --qualified-name <QN> (one of --id, --qualified-name is required): Qualified name; --force: Delete even when other elements refer to it; --dry-run; --pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope with data of type ToolResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the planner refused (nothing changed); 2 not valid input (unknown key, bad name or arguments); 3 files cannot be read or written; 4 the server cannot be reached or several match";
            :>> runsWhen = "as create";
        }
        item 'set' : CliCommand {
            doc /* Set properties of an element. */
            :>> summary = "Set properties of an element";
            :>> arguments = "<KEY=VALUE>: ...";
            :>> flags = "--id <ID> (one of --id, --qualified-name is required): Stable element ID; --qualified-name <QN> (one of --id, --qualified-name is required): Qualified name; --dry-run; --pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope with data of type ToolResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the planner refused (nothing changed); 2 not valid input (unknown key, bad name or arguments); 3 files cannot be read or written; 4 the server cannot be reached or several match";
            :>> runsWhen = "as create";
        }
        item 'relate' : CliCommand {
            doc /* Add a relationship between two elements. */
            :>> summary = "Add a relationship between two elements";
            :>> arguments = "<KIND>";
            :>> flags = "--from <QN> (required); --to <QN> (required); --dry-run; --pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope with data of type ToolResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the planner refused (nothing changed); 2 not valid input (unknown key, bad name or arguments); 3 files cannot be read or written; 4 the server cannot be reached or several match";
            :>> runsWhen = "as create";
        }
        item 'tool' : CliCommand {
            doc /* Run a model tool by name. */
            :>> summary = "Run a model tool by name";
            :>> arguments = "<NAME>";
            :>> flags = "--args <JSON>: Tool arguments as JSON; --args-file <FILE>: Read the tool arguments from a file; --pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope with data of type ToolResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the planner refused (nothing changed); 2 not valid input (unknown key, bad name or arguments); 3 files cannot be read or written; 4 the server cannot be reached or several match";
            :>> runsWhen = "as create; sysml_* tools that need the editor are handed to it";
        }
        dependency from 'apply' to FnCli::Verbs::ApplyOperationsCommand;
        dependency from 'create' to FnCli::Verbs::RunEditVerb;
        dependency from 'rename' to FnCli::Verbs::RunEditVerb;
        dependency from 'delete' to FnCli::Verbs::RunEditVerb;
        dependency from 'set' to FnCli::Verbs::RunEditVerb;
        dependency from 'relate' to FnCli::Verbs::RunEditVerb;
        dependency from 'tool' to FnCli::Verbs::RunToolCommand;
    }
    item def CliProjectCommands {
        doc /* The commands that manage the project manifest, its dependencies and archives. */
        @Inventory { surface = "cli"; }
        item 'init' : CliCommand {
            doc /* Create a sysml.toml project manifest. */
            :>> summary = "Create a sysml.toml project manifest";
            :>> arguments = "[DIR]: Folder to initialise (default: the project folder or the current directory)";
            :>> flags = "--name <NAME>: Project name (default: the folder name); --lib: Mark the project as a library meant to be depended on; --from-folder: Infer [scope].include globs from the existing .sysml and .kerml files; --with <NAME>: Also run the init of this extension, although it does not fit by itself (repeatable); --without <NAME>: Leave out the init of this extension (repeatable); -n, --dry-run: Show what would be written without writing";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 2 sysml.toml exists, the name or an extension is not valid, or the plan of an extension fails (nothing written); 3 a file cannot be written (the message names those written before)";
        }
        item 'add' : CliCommand {
            doc /* Add a dependency to sysml.toml and update sysml.lock. */
            :>> summary = "Add a dependency to sysml.toml and update sysml.lock";
            :>> arguments = "<DEP>: Dependency name";
            :>> flags = "--path <DIR>: Path to a project folder, relative to the current directory; --version <RANGE>: Version range in npm syntax, for example `^2.2.0` (default: `^` the version found)";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the dependency cannot be resolved (sysml.toml not changed); 2 not a valid name or range, or no sysml.toml; 3 sysml.toml or sysml.lock cannot be written";
        }
        item 'remove' : CliCommand {
            doc /* Remove a dependency from sysml.toml and update sysml.lock. */
            :>> summary = "Remove a dependency from sysml.toml and update sysml.lock";
            :>> arguments = "<DEP>: Dependency name";
            :>> flags = "none";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the manifest would not resolve (sysml.toml not changed); 2 the name is not a dependency, or no sysml.toml; 3 files cannot be written";
        }
        item 'lock' : CliCommand {
            doc /* Resolve the dependencies and write sysml.lock. */
            :>> summary = "Resolve the dependencies and write sysml.lock";
            :>> arguments = "none";
            :>> flags = "--locked: Fail instead of changing sysml.lock; --frozen: Like --locked, and resolve nothing that is not in sysml.lock";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the dependencies do not resolve, or with --locked or --frozen sysml.lock is out of date; 2 no sysml.toml; 3 sysml.lock cannot be written";
        }
        item 'sync' : CliCommand {
            doc /* Resolve and verify the dependencies and write sysml.lock (no cache is filled). */
            :>> summary = "Resolve and verify the dependencies and write sysml.lock (no cache is filled)";
            :>> arguments = "none";
            :>> flags = "--locked: Fail instead of changing sysml.lock; --frozen: Like --locked, and resolve nothing that is not in sysml.lock";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the dependencies do not resolve, or with --locked or --frozen sysml.lock is out of date; 2 no sysml.toml; 3 sysml.lock cannot be written";
        }
        item 'tree' : CliCommand {
            doc /* Print the resolved dependency tree. */
            :>> summary = "Print the resolved dependency tree";
            :>> arguments = "none";
            :>> flags = "none";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the dependencies do not resolve; 2 no sysml.toml";
        }
        item 'export' : CliCommand {
            doc /* Export the project as a KerML project archive (.kpar). */
            :>> summary = "Export the project as a KerML project archive (.kpar)";
            :>> arguments = "[WHAT] [PACKAGE]...: `requirements PACKAGE`: write the requirements specification of PACKAGE as Markdown";
            :>> flags = "--matrix: `export requirements`: write the verification matrix table instead of the document; --kpar: Write a .kpar archive (.project.json, .meta.json and the model files); -o, --output <FILE>: Archive path (default: NAME-VERSION.kpar in the project folder); --with-diagrams: Also include .sysmld diagrams and .sysml/ids.json; --no-checksum: Leave the SHA-256 checksums out of .meta.json";
            :>> output = "the archive entries, or with `requirements PACKAGE --format md` the Markdown document of the package; JSON envelope as for every command";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 with requirements, the package cannot be exported; 2 no format given, or requirements without --format md; 3 the archive or document cannot be written";
            :>> runsWhen = "--kpar runs ExportKparCommand; requirements PACKAGE --format md runs ExportRequirementsCommand";
        }
        item 'import' : CliCommand {
            doc /* Import a KerML project archive (.kpar) into a new folder. */
            :>> summary = "Import a KerML project archive (.kpar) into a new folder";
            :>> arguments = "<FILE>: The .kpar archive";
            :>> flags = "-d, --dir <DIR>: New folder to write (default: ./NAME from the archive's project name; must be empty or missing) [alias: --output]";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the archive fails its checks (nothing written); 2 the target folder is a file or is not empty; 3 the archive cannot be read or written";
        }
        item 'project' : CliCommand {
            doc /* Work with the project manifest. */
            :>> summary = "Work with the project manifest";
            :>> arguments = "one of: check";
            :>> flags = "none";
            :>> output = "prints the help of its subcommands";
            :>> exitCodes = "0 ok; 2 usage error (every command)";
        }
        item 'project check' : CliCommand {
            doc /* Validate sysml.toml, the dependencies and sysml.lock. */
            :>> summary = "Validate sysml.toml, the dependencies and sysml.lock";
            :>> arguments = "none";
            :>> flags = "none";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the manifest, dependencies or lock file have an error; 2 no sysml.toml";
        }
        dependency from 'init' to FnCli::Manifests::InitProjectCommand;
        dependency from 'add' to FnCli::Manifests::ChangeDependencyCommand;
        dependency from 'remove' to FnCli::Manifests::ChangeDependencyCommand;
        dependency from 'lock' to FnCli::Manifests::LockDependenciesCommand;
        dependency from 'sync' to FnCli::Manifests::LockDependenciesCommand;
        dependency from 'tree' to FnCli::Manifests::PrintDependencyTree;
        dependency from 'export' to FnCli::Manifests::ExportKparCommand;
        dependency from 'export' to FnCli::Manifests::ExportRequirementsCommand;
        dependency from 'import' to FnCli::Manifests::ImportKparCommand;
        dependency from 'project' to FnCli::Commands::ParseCommandLine;
        dependency from 'project check' to FnCli::Manifests::CheckProjectCommand;
    }
    item def CliDiagramCommands {
        doc /* The commands that check, migrate and build diagram files. */
        @Inventory { surface = "cli"; }
        item 'diagram' : CliCommand {
            doc /* Work with diagram files. */
            :>> summary = "Work with diagram files";
            :>> arguments = "one of: migrate, check";
            :>> flags = "none";
            :>> output = "prints the help of its subcommands";
            :>> exitCodes = "0 ok; 2 usage error (every command)";
        }
        item 'diagram migrate' : CliCommand {
            doc /* Migrate diagram files to version 2 (stable IDs, the editor cannot open them yet; needs --allow-version-2) or back to version 1 (--to 1). The original is kept as FILE.v1.bak (FILE.v2.bak with --to 1). */
            :>> summary = "Migrate diagram files to version 2 (stable IDs, the editor cannot open them yet; needs --allow-version-2) or back to version 1 (--to 1). The original is kept as FILE.v1.bak (FILE.v2.bak with --to 1)";
            :>> arguments = "<FILES>: ...";
            :>> flags = "--allow-version-2: Write version 2 anyway: the editor, Markdown preview and web viewer cannot read it; --to <VERSION>: Write this version: 1 turns version 2 files back into version 1 (from the IDs, falling back to the stored hint)";
            :>> output = "text lines; with --format json one envelope with data of type DiagramResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 a file has references that could not be resolved; 2 version 2 asked for without --allow-version-2; 3 a file cannot be migrated";
        }
        item 'diagram check' : CliCommand {
            doc /* Check .sysmld files (files or folders, recursively; default the workspace). */
            :>> summary = "Check .sysmld files (files or folders, recursively; default the workspace)";
            :>> arguments = "[PATHS]...";
            :>> flags = "--strict: Fail (exit 1) on warnings too";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command); when the named files are in several projects the data is of type ProjectsResult (the data of each project, with its folder)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 an error, or with --strict a warning; 2 a path that does not exist";
            :>> runsWhen = "run from a folder that is in no project, each named file goes to its own project (RunFileCommandPerProject)";
        }
        item 'diagrams' : CliCommand {
            doc /* Create, lay out, check and save many diagrams in one call, from a list (diagrams.toml). */
            :>> summary = "Create, lay out, check and save many diagrams in one call, from a list (diagrams.toml)";
            :>> arguments = "one of: init, check, build";
            :>> flags = "none";
            :>> output = "prints the help of its subcommands";
            :>> exitCodes = "0 ok; 2 usage error (every command)";
        }
        item 'diagrams init' : CliCommand {
            doc /* Write diagrams.toml from the existing .sysmld files (all, or those below FOLDER) or from a JSON list. */
            :>> summary = "Write diagrams.toml from the existing .sysmld files (all, or those below FOLDER) or from a JSON list";
            :>> arguments = "[FOLDER]";
            :>> flags = "--from <FILE>: Take the entries from a JSON file (\"-\": stdin): an array of { path, kind, root, elements, lines, ... }, or an object with it as `diagrams`; an existing diagrams.toml keeps its other entries; --force: Replace an existing diagrams.toml";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 2 diagrams.toml or the --from list is not valid; 3 files cannot be read or written";
        }
        item 'diagrams check' : CliCommand {
            doc /* Check the listed diagrams against the list and the bar, without the editor. */
            :>> summary = "Check the listed diagrams against the list and the bar, without the editor";
            :>> arguments = "[PATTERNS]...: Only the diagrams whose path matches (`*` and `**`)";
            :>> flags = "none";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 a listed diagram fails or the list is refused; 2 diagrams.toml is missing or not valid; 3 files cannot be read";
        }
        item 'diagrams build' : CliCommand {
            doc /* Create or update all listed diagrams in one call: files, layout, check, save. Needs the project open in VS Code for the layout. */
            :>> summary = "Create or update all listed diagrams in one call: files, layout, check, save. Needs the project open in VS Code for the layout";
            :>> arguments = "[PATTERNS]...: Only the diagrams whose path matches (`*` and `**`)";
            :>> flags = "--force: Lay out every diagram again, not only those that miss the bar; --remove-surplus: Remove the nodes and lines that the list does not name; without this they are kept and reported; --all: Print a line for every diagram, not only for those that need attention; --replace-placed: Lay out the nodes the user placed by hand, too; --pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 a diagram fails the check or the server refused; 2 diagrams.toml is missing or not valid; 3 a diagram needs a layout and no editor is open, or files cannot be written; 4 the editor server cannot be reached";
            :>> runsWhen = "BuildDiagramListCommand runs the file steps here; with an editor open on the project the editor does the whole build and lays the diagrams out; a build with no FAIL ends with the line No further check is needed, or says how many diagrams still need the editor to measure them";
        }
        dependency from 'diagram' to FnCli::Commands::ParseCommandLine;
        dependency from 'diagram migrate' to FnCli::Commands::MigrateDiagramFilesCommand;
        dependency from 'diagram check' to FnCli::Diagrams::CheckDiagramFilesCommand;
        dependency from 'diagrams' to FnCli::Diagrams::RunDiagramsCommand;
        dependency from 'diagrams init' to FnCli::Diagrams::InitDiagramListCommand;
        dependency from 'diagrams check' to FnCli::Diagrams::CheckDiagramListCommand;
        dependency from 'diagrams build' to FnCli::Diagrams::BuildDiagramListCommand;
    }
    item def CliServiceCommands {
        doc /* The commands that run servers, install skills and agent registration, check the physical model and set up planning. */
        @Inventory { surface = "cli"; }
        item 'server' : CliCommand {
            doc /* Run the language server, or list the live servers. */
            :>> summary = "Run the language server, or list the live servers";
            :>> arguments = "one of: status";
            :>> flags = "--stdio: Serve on stdin and stdout";
            :>> output = "text lines; with --format json one envelope with data of type ServerResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 the editor closed the connection, or sent exit without a shutdown; 3 the server could not start (after a clean shutdown it exits 0)";
            :>> runsWhen = "with --stdio RunServerCommand serves; with status ListLiveServers (the server status entry) lists the live servers";
        }
        item 'server status' : CliCommand {
            doc /* List every live server of the workspace. */
            :>> summary = "List every live server of the workspace";
            :>> arguments = "none";
            :>> flags = "none";
            :>> output = "text lines; with --format json one envelope with data of type ServerRecord list";
            :>> exitCodes = "0 ok; 2 usage error (every command); always 0 (no live server is not an error)";
        }
        item 'mcp' : CliCommand {
            doc /* Run the MCP server on stdio for an agent. */
            :>> summary = "Run the MCP server on stdio for an agent";
            :>> arguments = "one of: install, status";
            :>> flags = "--pid <PID>: Use the server of this process id [env: SYSML_SERVER_PID=]; --prefer-dev: Prefer the Extension Development Host when several servers match";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 4 several servers match or the chosen one is gone (the bridge ends with 0 when the agent closes standard input)";
            :>> runsWhen = "ServeMcpOnStdio answers an agent with a live server of the workspace when there is one (CallLiveServerOnce), else on the files on disk (RunToolHeadless); at initialize it sends the server instructions, without the lines that need a running editor when none is live";
        }
        item 'mcp install' : CliCommand {
            doc /* Register the MCP server with the agent configuration. */
            :>> summary = "Register the MCP server with the agent configuration";
            :>> arguments = "none";
            :>> flags = "none";
            :>> output = "text lines; with --format json one envelope with data of type McpResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 3 .mcp.json cannot be written (running it twice leaves it as it is)";
        }
        item 'mcp status' : CliCommand {
            doc /* Show whether a server is live for the workspace. */
            :>> summary = "Show whether a server is live for the workspace";
            :>> arguments = "none";
            :>> flags = "none";
            :>> output = "text lines; with --format json one envelope with data of type McpResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); always 0 (no live server, or not registered, is not an error)";
        }
        item 'skills' : CliCommand {
            doc /* Install the agent skills bundled in this binary. */
            :>> summary = "Install the agent skills bundled in this binary";
            :>> arguments = "none";
            :>> flags = "-p, --local: Install into ./.claude/skills instead of ~/.claude/skills; -d, --dir <DIR>: Install into this folder; -f, --force: Overwrite skills that differ from the bundled version; -n, --dry-run: Show what would be installed without writing";
            :>> output = "text lines; with --format json one envelope with data of type SkillsResult";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 a skill is already installed and differs, and --force is not given; 3 the folder cannot be written";
        }
        item 'physical' : CliCommand {
            doc /* Extract and check the physical model generated from source code. */
            :>> summary = "Extract and check the physical model generated from source code";
            :>> arguments = "one of: extract, allocate, check, init";
            :>> flags = "none";
            :>> output = "prints the help of its subcommands";
            :>> exitCodes = "0 ok; 2 usage error (every command)";
        }
        item 'physical init' : CliCommand {
            doc /* Write [physical] with the languages and source folders found, and the library physical/Physical.sysml. */
            :>> summary = "Write [physical] with the languages and source folders found, and the library physical/Physical.sysml";
            :>> arguments = "none";
            :>> flags = "-f, --force: Replace what an earlier init wrote: a file that differs, or a table of sysml.toml that nobody edited since; -n, --dry-run: Show what would be written without writing";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 2 no sysml.toml or it has an error (nothing written); 3 a file cannot be written";
        }
        item 'physical extract' : CliCommand {
            doc /* Generate the physical SysML model from source code (python, typescript, rust). */
            :>> summary = "Generate the physical SysML model from source code (python, typescript, rust)";
            :>> arguments = "[SRC]: Source folder that @CodeRef paths and the `roots` of [physical] are relative to (relative to --project when given; default: the project folder)";
            :>> flags = "--lang <LANG>: Language to read (repeatable); default: `languages` of [physical]; --out <FILE>: Output file, relative to the project folder [default: physical/model.sysml]; --package <NAME>: Name of the generated package [default: PhysicalModel]; --check: Write nothing; exit 1 when the model differs structurally (elements, renames, moves, @CodeRef, call edges); symbol-hash-only differences pass";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 with --check, the model file differs structurally; 2 not valid input; 3 source or model files cannot be read or written";
        }
        item 'physical allocate' : CliCommand {
            doc /* Allocate a logical element to physical ones (or remove the allocation) in the allocation file. */
            :>> summary = "Allocate a logical element to physical ones (or remove the allocation) in the allocation file";
            :>> arguments = "[LOGICAL]: Logical element: qualified name or e_ ID (omit with --batch); [PHYSICAL]...: Physical element: path[::symbol] (a short symbol works when unambiguous), qualified name, e_ ID, or a glob such as src/dodaf/** or src/{a,b}.rs; `!GLOB` excludes paths from the globs";
            :>> flags = "--glob <GLOB>: A glob even without wildcards, for example --glob esbuild.mjs (repeatable); --batch <FILE>: Allocate many at once: a file (or - for stdin) with one `LOGICAL TARGET [TARGET...]` per line; `#` starts a comment; --remove: Remove the allocations instead of adding them; --file <FILE>: Allocation file, relative to the project folder [default: allocations.sysml]";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 2 not valid input (unknown element or target); 3 the allocation file cannot be read or written";
        }
        item 'physical check' : CliCommand {
            doc /* Report drift between the logical model, the allocations and the physical model. */
            :>> summary = "Report drift between the logical model, the allocations and the physical model";
            :>> arguments = "none";
            :>> flags = "--strict: Also exit 1 when there are warnings (default: only errors fail), for CI";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 1 an error, or with --strict a warning; 3 files cannot be read";
        }
        item 'planning' : CliCommand {
            doc /* Set up the extension `planning`. */
            :>> summary = "Set up the extension `planning`";
            :>> arguments = "one of: init";
            :>> flags = "none";
            :>> output = "prints the help of its subcommands";
            :>> exitCodes = "0 ok; 2 usage error (every command)";
        }
        item 'planning init' : CliCommand {
            doc /* Write the skill sysml-planning to .claude/skills/ of the repository. */
            :>> summary = "Write the skill sysml-planning to .claude/skills/ of the repository";
            :>> arguments = "none";
            :>> flags = "-f, --force: Replace what an earlier init wrote: a file that differs, or a table of sysml.toml that nobody edited since; -n, --dry-run: Show what would be written without writing";
            :>> output = "text lines; with --format json one envelope (the schema has no data definition for this command)";
            :>> exitCodes = "0 ok; 2 usage error (every command); 2 no sysml.toml or it has an error, or the folder .claude cannot be used (nothing written); 3 a file cannot be written";
        }
        dependency from 'server' to FnCli::Servers::RunServerCommand;
        dependency from 'server status' to FnCli::Servers::ListLiveServers;
        dependency from 'mcp' to FnMcpServer::Bridging::ServeMcpOnStdio;
        dependency from 'mcp install' to FnMcpServer::Bridging::RegisterMcpWithAgent;
        dependency from 'mcp status' to FnMcpServer::Bridging::ShowMcpStatus;
        dependency from 'skills' to FnCli::Skills::InstallSkillsCommand;
        dependency from 'physical' to FnCli::Physical::RunPhysicalCommand;
        dependency from 'physical init' to FnCli::Manifests::InitExtensionCommand;
        dependency from 'physical extract' to FnCli::Physical::ExtractPhysicalCommand;
        dependency from 'physical allocate' to FnCli::Physical::AllocatePhysicalCommand;
        dependency from 'physical check' to FnCli::Physical::CheckPhysicalCommand;
        dependency from 'planning' to FnCli::Commands::ParseCommandLine;
        dependency from 'planning init' to FnCli::Manifests::InitExtensionCommand;
    }
}

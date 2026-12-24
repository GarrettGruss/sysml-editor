package FnCli {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerCli::*;
    doc /* The functions of Cli, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Commands {
        doc /* Functions of Dispatch about commands. */
        #SystemFunction action def ParseCommandLine {
            doc /* Match the arguments to a command and its options, and refuse a wrong use with a usage message and exit code 2 (a JSON envelope when --format json was given). */
            @Code { glob = "crates/sysml-cli/src/args.rs"; place = "pub struct Cli"; }
            @Code { glob = "crates/sysml-cli/src/main.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def RunFileCommandPerProject {
            doc /* When the current folder is in no project, take the project of each file named for check, validate, fmt or diagram check (the nearest sysml.toml above the file, never a downloaded dependency), run the command once for each project and join the answers with one summary for each; a file that the project does not own is refused with the project it belongs to and the option --project. */
            @Code { glob = "crates/sysml-cli/src/commands.rs"; place = "fn by_project("; }
            @Code { glob = "crates/sysml-cli/src/commands.rs"; place = "fn run_grouped("; }
            @Code { glob = "crates/sysml-cli/src/commands.rs"; symbol = "project_hint"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def PrintHelpWithExamples {
            doc /* Print the help of a command, or of the whole tool, followed by examples that show typical uses (sysml -h, sysml COMMAND -h, and the model tool help of sysml tool). */
            @Code { glob = "crates/sysml-cli/src/help.rs"; }
            in item commandArguments : CommandArguments;
            out item helpText : CliCommandOutcome;
        }
        #SystemFunction action def WrapInEnvelope {
            doc /* Print the outcome of a command as text, as Markdown for requirements documents, or as the JSON envelope with command, exit code, data, diagnostics and error, and set the exit code (0 ok, 1 findings, 2 usage, 3 files, 4 server). */
            @Code { glob = "crates/sysml-cli/src/commands.rs"; place = "envelope::build("; }
            @Code { glob = "crates/sysml-cli/src/envelope.rs"; symbol = "build"; }
            in item cliCommandOutcome : CliCommandOutcome;
            out item envelope : Envelope;
        }
        #SystemFunction action def RunParseCommand {
            doc /* Parse files and report counts and diagnostics, optionally with the syntax tree (sysml parse). */
            @Code { glob = "crates/sysml-cli/src/commands.rs"; place = "fn parse("; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def RunValidateCommand {
            doc /* Validate files against the standard library and the physical drift rules, read from the editor text when a server runs, and fail on the chosen severity (sysml validate). */
            @Code { glob = "crates/sysml-cli/src/commands.rs"; place = "fn validate("; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def MigrateDiagramFilesCommand {
            doc /* Migrate diagram files between version 1 and version 2 and keep the original as a backup (sysml diagram migrate). */
            @Code { glob = "crates/sysml-cli/src/commands.rs"; place = "fn diagram_migrate"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def PrintModelDocuments {
            doc /* Print the element model of the project documents, with the library documents they use when asked, as the language server states it (sysml model documents). */
            @Code { glob = "crates/sysml-cli/src/commands.rs"; place = "fn model_documents"; }
            in item commandArguments : CommandArguments;
            out item modelDocuments : ModelDocuments;
        }
        #SystemFunction action def ServeModelDocuments {
            doc /* Answer one model documents request for each line read on standard input, and keep the library documents between requests (sysml model documents --serve). */
            @Code { glob = "crates/sysml-cli/src/commands.rs"; place = "fn serve_model_documents"; }
            in item commandArguments : CommandArguments;
            out item modelDocuments : ModelDocuments;
        }
    }
    package Access {
        doc /* Functions of HeadlessAccess about access. */
        #SystemFunction action def LoadWorkspaceFromDisk {
            doc /* Read the files of the project and its dependencies into a model without a server, together with the ID file; files with syntax errors are listed and keep their ID entries, and the ID file is saved only when it changed. */
            @Code { glob = "crates/sysml-cli/src/headless.rs"; symbol = "load"; }
            @Code { glob = "crates/sysml-cli/src/headless.rs"; symbol = "save_sidecar"; }
            @Code { glob = "crates/sysml-cli/src/headless.rs"; symbol = "load_with"; }
            out item cliLoadedWorkspace : CliLoadedWorkspace;
        }
        #SystemFunction action def ApplyPlanToFiles {
            doc /* Write a plan to the files, all or none; the caller then reloads the workspace, which saves the reconciled .sysml/ids.json. */
            @Code { glob = "crates/sysml-cli/src/headless.rs"; symbol = "apply"; }
            @Code { glob = "crates/sysml-cli/src/headless.rs"; symbol = "write_all"; }
            in item fileWrite : FileWrite;
        }
        #SystemFunction action def RouteToLiveServer {
            doc /* Read the discovery records of the language servers of a workspace (.sysml/server.json, and .sysml/server.PID.json for a further server), remove those of dead processes and choose the server a command should use (by --pid or --prefer-dev), so that the command sees unsaved text. A server that runs but does not answer yet is waited for a few seconds; when it stays silent the command stops with a message and does not work on the files behind an open editor. Without a record the command runs on the files, and a record from the other side of a container or WSL border is named in the answer. */
            @Code { glob = "crates/sysml-cli/src/discovery.rs"; symbol = "find"; }
            @Code { glob = "crates/sysml-cli/src/discovery.rs"; symbol = "scan"; }
            @Code { glob = "crates/sysml-cli/src/discovery.rs"; symbol = "elsewhere_note"; }
        }
        #SystemFunction action def WriteServerRecord {
            doc /* Write the discovery record of a running language server (process, socket, version, workspace) to .sysml/server.json, or to .sysml/server.PID.json when another live server has that file. The record appears in one piece and never replaces that of a live server, and a stale one is cleared away. The records are removed when the server leaves. */
            @Code { glob = "crates/sysml-cli/src/discovery.rs"; symbol = "write_record"; }
        }
    }
    package Verbs {
        doc /* Functions of ModelVerbs about verbs. */
        #SystemFunction action def RunEditVerb {
            doc /* Run create, rename, delete, set or relate as one agent tool call, send it to the live server or plan it on disk, apply its plan, and print the changes (also as a dry run). */
            @Code { glob = "crates/sysml-cli/src/verbs.rs"; place = "fn execute("; }
            @Code { glob = "crates/sysml-cli/src/verbs.rs"; place = "Command::Create {"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def RunToolCommand {
            doc /* Run any model tool by name with JSON arguments (sysml tool), on the live server or on disk. */
            @Code { glob = "crates/sysml-cli/src/verbs.rs"; place = "fn tool("; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def QueryElements {
            doc /* Find elements by name pattern, kind, ID or qualified name, and report for each its kind as SysML writes it and its lines counted from 1 (sysml query). */
            @Code { glob = "crates/sysml-cli/src/query_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def BuildIdIndex {
            doc /* Build or refresh the ID file, check it, or rebuild the IDs (sysml index); a file with syntax errors keeps its entries. */
            @Code { glob = "crates/sysml-cli/src/index_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def ApplyOperationsCommand {
            doc /* Run a list of operations from a file or standard input as one all-or-nothing transaction, on the live server or on disk, and check the result (sysml apply). */
            @Code { glob = "crates/sysml-cli/src/apply_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def ReadUnsavedEditorText {
            doc /* Ask the live server for the text that the editor holds unsaved, so that query and validate read it, and say which files were read from the editor. */
            @Code { glob = "crates/sysml-cli/src/verbs.rs"; symbol = "unsaved"; }
            @Code { glob = "crates/sysml-cli/src/verbs.rs"; symbol = "note_unsaved"; }
            out item cliLoadedWorkspace : CliLoadedWorkspace;
        }
    }
    package Checking {
        doc /* Functions of CheckAndFormat about checking. */
        #SystemFunction action def RunCheckCommand {
            doc /* Print the one problem list of the project (syntax, names, rules, format drift, optionally DoDAF plan gaps) and exit 1 on errors, or on warnings with --strict (sysml check). It always reads the files on disk, never the unsaved text of a running server, and it brings .sysml/ids.json in step with all files: a file with syntax errors keeps its ID entries as they are, is named in the ID report (leftAsIs) and does not stop the others. */
            @Code { glob = "crates/sysml-cli/src/check_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliProblemList : CliProblemList;
        }
        #SystemFunction action def RunFormatCommand {
            doc /* Format the files of the project in place, only check them, or filter standard input (sysml fmt); a file named on the command line must be one of the project's own files, else nothing is formatted. */
            @Code { glob = "crates/sysml-cli/src/fmt_cmd.rs"; symbol = "run"; }
            @Code { glob = "crates/sysml-cli/src/fmt_cmd.rs"; symbol = "select"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
    }
    package Manifests {
        doc /* Functions of ManifestCommands about manifests. */
        #SystemFunction action def InitProjectCommand {
            doc /* Create sysml.toml and a starter model, or a manifest for an existing folder, and run the init of every registered extension that fits or is asked for (sysml init). Everything is planned before anything is written, and sysml.toml is written last. */
            @Code { glob = "crates/sysml-cli/src/project_cmd.rs"; symbol = "init"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def InitExtensionCommand {
            doc /* Run the init of one registered extension in a project that has a sysml.toml (sysml NAME init: today sysml physical init, which writes the [physical] table, and sysml planning init, which writes the skill sysml-planning). What is done is skipped, and what a person wrote stays. */
            @Code { glob = "crates/sysml-cli/src/extension_init.rs"; symbol = "run_extension"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def ChangeDependencyCommand {
            doc /* Add or remove a dependency in sysml.toml and update sysml.lock (sysml add, sysml remove). */
            @Code { glob = "crates/sysml-cli/src/project_cmd.rs"; symbol = "add"; }
            @Code { glob = "crates/sysml-cli/src/project_cmd.rs"; symbol = "remove"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def LockDependenciesCommand {
            doc /* Resolve the dependencies and write sysml.lock (sysml lock, sysml sync), or only verify it with --locked or --frozen in CI. */
            @Code { glob = "crates/sysml-cli/src/project_cmd.rs"; symbol = "lock"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def PrintDependencyTree {
            doc /* Print the resolved dependency tree (sysml tree). */
            @Code { glob = "crates/sysml-cli/src/project_cmd.rs"; symbol = "tree"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def CheckProjectCommand {
            doc /* Validate the manifest, the dependencies and the lock file (sysml project check). */
            @Code { glob = "crates/sysml-cli/src/project_cmd.rs"; symbol = "check"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def ExportKparCommand {
            doc /* Write the project as a .kpar archive, with checksums and optionally the diagrams and the ID file (sysml export --kpar). */
            @Code { glob = "crates/sysml-cli/src/project_cmd.rs"; symbol = "export"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def ImportKparCommand {
            doc /* Unpack a project archive into a new folder, all or nothing (sysml import). */
            @Code { glob = "crates/sysml-cli/src/project_cmd.rs"; symbol = "import"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def ExportRequirementsCommand {
            doc /* Write the requirements specification of a package, or its verification matrix, as Markdown to a file or to the output (sysml export requirements). */
            @Code { glob = "crates/sysml-cli/src/project_cmd.rs"; symbol = "export_requirements"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
    }
    package Diagrams {
        doc /* Functions of DiagramListCommands about diagrams. */
        #SystemFunction action def CheckDiagramFilesCommand {
            doc /* List stale references, routes, crossings and overlaps of diagram files, files or folders, recursively (sysml diagram check); for a diagram of diagrams.toml crossings are warned about only above its max-crossings, and only drawn nodes count. */
            @Code { glob = "crates/sysml-cli/src/diagram_check_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def RunDiagramsCommand {
            doc /* Choose between init, check and build of the diagram list and give the exit code that says whether the layout still needs the editor (sysml diagrams). */
            @Code { glob = "crates/sysml-cli/src/diagrams_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def InitDiagramListCommand {
            doc /* Write diagrams.toml from the diagram files that exist, or from a JSON list (sysml diagrams init). */
            @Code { glob = "crates/sysml-cli/src/diagrams_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def CheckDiagramListCommand {
            doc /* Check the listed diagrams against the list and the quality bar, without the editor (sysml diagrams check). */
            @Code { glob = "crates/sysml-cli/src/diagrams_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def BuildDiagramListCommand {
            doc /* Create or update all listed diagrams: files, nodes and lines here, layout and save through the editor of the project when one is open (sysml diagrams build); a build with no FAIL ends with the line No further check is needed, or with how many diagrams the editor must still measure. */
            @Code { glob = "crates/sysml-cli/src/diagrams_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
    }
    package Physical {
        doc /* Functions of PhysicalCommands about physical. */
        #SystemFunction action def RunPhysicalCommand {
            doc /* Choose among physical extract, allocate and check and map their findings to the exit codes (0 ok, 1 findings, 2 usage, 3 files). */
            @Code { glob = "crates/sysml-cli/src/physical_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def ExtractPhysicalCommand {
            doc /* Generate the physical model from source code, or with --check only report structural differences (sysml physical extract). */
            @Code { glob = "crates/sysml-cli/src/physical_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def AllocatePhysicalCommand {
            doc /* Allocate a logical element to code, singly or from a batch file, or remove the allocation (sysml physical allocate). */
            @Code { glob = "crates/sysml-cli/src/physical_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def CheckPhysicalCommand {
            doc /* Report drift between the logical model, the allocations and the physical model, and fail on warnings with --strict (sysml physical check). */
            @Code { glob = "crates/sysml-cli/src/physical_cmd.rs"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
    }
    package Servers {
        doc /* Functions of ServerCommands about servers. */
        #SystemFunction action def RunServerCommand {
            doc /* Run the language server in this process on standard input and output, and publish its discovery record once its socket listens (sysml server --stdio). */
            in item serverStartRequest : ServerStartRequest;
        }
        #SystemFunction action def ListLiveServers {
            doc /* List every live language server of the workspace with its process and socket (sysml server status). */
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
    }
    package Skills {
        doc /* Functions of SkillsInstall about skills. */
        #SystemFunction action def InstallSkillsCommand {
            doc /* Copy the agent skills bundled in the binary into the user or project skills folder, keep changed ones unless forced, or only show what would be written (sysml skills). The skill sysml-planning is written by PlanPlanningInit, not by this command. */
            @Code { glob = "crates/sysml-cli/src/skills_cmd.rs"; symbol = "run"; }
            in item commandArguments : CommandArguments;
            out item cliCommandOutcome : CliCommandOutcome;
        }
        #SystemFunction action def PlanPlanningInit {
            doc /* Plan the write of the skill sysml-planning to .claude/skills/ at the root of the git repository of the project, and name a copy of the user that differs (sysml planning init, sysml init). */
            @Code { glob = "crates/sysml-planning/src/*.rs"; }
        }
    }
}

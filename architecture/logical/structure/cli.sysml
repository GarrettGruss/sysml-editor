package CliStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnCli::*;
    doc /* The parts of Cli: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def Cli {
        doc /* The sysml command line: the same model operations as the editor, for scripts, CI and agents, with a JSON envelope and fixed exit codes. */
        part 'frame' : Frame;
        part modelCommands : ModelCommands;
        part projectCommands : ProjectCommands;
        part diagramCommands : DiagramCommands;
        part toolingCommands : ToolingCommands;
        port cliCoreCalls : CliCoreCallsPort;
        port cliServerCalls : CliServerCallsPort;
        port cliPhysicalCalls : CliPhysicalCallsPort;
        port commandLineInvocation : ~CommandLineInvocationPort;
        port bridgeCommandHosting : ~BridgeCommandHostingPort;
        port binaryBuild : ~BinaryBuildPort;
        port agentCommandLine : ~CommandLineInterfacePort;
        port ciCommandLine : ~CommandLineInterfacePort;
        port fileAccessCli : WorkspaceFileAccessPort;
    }

    #Component part def Frame {
        doc /* Argument handling, output and headless access shared by all commands. */
        part dispatch : Dispatch;
        part headlessAccess : HeadlessAccess;
    }

    #Leaf part def Dispatch {
        doc /* Reads arguments, prints help with examples, wraps every result in the text or JSON envelope with fixed exit codes, and runs the commands that need no file edits (parse, validate, diagram migrate, model documents). */
        @Owns { glob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
        @Owns { glob = "crates/sysml-cli/Cargo.toml"; }
        @Owns { glob = "schemas/cli.schema.json"; }
        perform action parseCommandLine : Commands::ParseCommandLine;
        perform action wrapInEnvelope : Commands::WrapInEnvelope;
        perform action runParseCommand : Commands::RunParseCommand;
        perform action runValidateCommand : Commands::RunValidateCommand;
        perform action migrateDiagramFilesCommand : Commands::MigrateDiagramFilesCommand;
        perform action printModelDocuments : Commands::PrintModelDocuments;
    }

    #Leaf part def HeadlessAccess {
        doc /* Loads the workspace from disk, plans with the core, applies a plan to the files atomically, keeps the ID file in step, and finds or reaches the live server of a workspace. */
        @Owns { glob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
        perform action loadWorkspaceFromDisk : Access::LoadWorkspaceFromDisk;
        perform action applyPlanToFiles : Access::ApplyPlanToFiles;
        perform action routeToLiveServer : Access::RouteToLiveServer;
    }

    #Component part def ModelCommands {
        doc /* The commands that read and change the model. */
        part modelVerbs : ModelVerbs;
        part checkAndFormat : CheckAndFormat;
    }

    #Leaf part def ModelVerbs {
        doc /* create, rename, delete, set, relate and tool, each composed from one agent tool, plus query, index and apply. */
        @Owns { glob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
        perform action runEditVerb : Verbs::RunEditVerb;
        perform action runToolCommand : Verbs::RunToolCommand;
        perform action queryElements : Verbs::QueryElements;
        perform action buildIdIndex : Verbs::BuildIdIndex;
        perform action applyOperationsCommand : Verbs::ApplyOperationsCommand;
    }

    #Leaf part def CheckAndFormat {
        doc /* check, the problem list after writing text, and fmt, which formats the project's own files. */
        @Owns { glob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
        perform action runCheckCommand : Checking::RunCheckCommand;
        perform action runFormatCommand : Checking::RunFormatCommand;
    }

    #Component part def ProjectCommands {
        doc /* The commands that manage a project manifest. */
        part manifestCommands : ManifestCommands;
    }

    #Leaf part def ManifestCommands {
        doc /* init, add, remove, lock, sync, tree, project check, export and import of the project. */
        @Owns { glob = "crates/sysml-cli/src/project_cmd.rs"; }
        perform action initProjectCommand : Manifests::InitProjectCommand;
        perform action changeDependencyCommand : Manifests::ChangeDependencyCommand;
        perform action lockDependenciesCommand : Manifests::LockDependenciesCommand;
        perform action printDependencyTree : Manifests::PrintDependencyTree;
        perform action checkProjectCommand : Manifests::CheckProjectCommand;
        perform action exportKparCommand : Manifests::ExportKparCommand;
        perform action importKparCommand : Manifests::ImportKparCommand;
    }

    #Component part def DiagramCommands {
        doc /* The commands on diagram files and the diagram list. */
        part diagramListCommands : DiagramListCommands;
    }

    #Leaf part def DiagramListCommands {
        doc /* diagram check, and diagrams init, check and build. */
        @Owns { glob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
        perform action checkDiagramFilesCommand : Diagrams::CheckDiagramFilesCommand;
        perform action runDiagramsCommand : Diagrams::RunDiagramsCommand;
    }

    #Component part def ToolingCommands {
        doc /* Commands about the tools around the model. */
        part physicalCommands : PhysicalCommands;
        part serverCommands : ServerCommands;
        part skillsInstall : SkillsInstall;
    }

    #Leaf part def PhysicalCommands {
        doc /* physical extract, allocate and check on the command line. */
        @Owns { glob = "crates/sysml-cli/src/physical_cmd.rs"; }
        perform action runPhysicalCommand : Physical::RunPhysicalCommand;
    }

    #Leaf part def ServerCommands {
        doc /* server --stdio and server status. */
        @Owns { glob = "crates/sysml-cli/src/server_cmd.rs"; }
        perform action runServerCommand : Servers::RunServerCommand;
    }

    #Leaf part def SkillsInstall {
        doc /* Installs the agent skills embedded in the binary. */
        @Owns { glob = "crates/sysml-cli/src/skills_cmd.rs"; }
        perform action installSkillsCommand : Skills::InstallSkillsCommand;
    }
}

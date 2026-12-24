package CliStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerCli::*;
    private import FnCli::*;
    doc /* The parts of Cli: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def Cli {
        doc /* The sysml command line: the same model operations as the editor, for scripts, CI and agents, with a JSON envelope and fixed exit codes. */
        part 'frame' : Frame;
        part modelCommands : ModelCommands;
        part manifestCommands : ManifestCommands;
        part diagramListCommands : DiagramListCommands;
        part toolingCommands : ToolingCommands;
        port cliCoreCalls : CliCoreCallsPort;
        port cliServerCalls : CliServerCallsPort;
        port cliPhysicalCalls : CliPhysicalCallsPort;
        port commandLineInvocation : ~CommandLineInvocationPort;
        port bridgeCommandHosting : BridgeCommandHostingPort;
        port binaryBuild : ~BinaryBuildPort;
        port agentCommandLine : ~CommandLineInterfacePort;
        port ciCommandLine : ~CommandLineInterfacePort;
        port modelerCommandLine : ~CommandLineInterfacePort;
        port agentGuideEmbedding : AgentGuideEmbeddingPort;
        port fileAccessCli : WorkspaceFileAccessPort;
        bind modelerCommandLine = 'frame'.modelerCommandLine;
        bind agentGuideEmbedding = toolingCommands.agentGuideEmbedding;
        bind cliCoreCalls = 'frame'.cliCoreCalls;
        bind cliServerCalls = toolingCommands.cliServerCalls;
        bind cliPhysicalCalls = toolingCommands.cliPhysicalCalls;
        bind commandLineInvocation = 'frame'.commandLineInvocation;
        bind bridgeCommandHosting = 'frame'.bridgeCommandHosting;
        bind binaryBuild = 'frame'.binaryBuild;
        bind agentCommandLine = 'frame'.agentCommandLine;
        bind ciCommandLine = 'frame'.ciCommandLine;
        bind fileAccessCli = 'frame'.fileAccessCli;
        bind cliServerCalls = 'frame'.cliServerCalls;
        bind bridgeCommandHosting = 'frame'.bridgeCommandHosting;
        bind cliPhysicalCalls = 'frame'.cliPhysicalCalls;
        bind cliCoreCalls = 'frame'.cliCoreCalls;
        bind bridgeCommandHosting = modelCommands.bridgeCommandHosting;
        bind cliPhysicalCalls = modelCommands.cliPhysicalCalls;
        bind cliCoreCalls = modelCommands.cliCoreCalls;
        bind cliCoreCalls = manifestCommands.cliCoreCalls;
        bind bridgeCommandHosting = diagramListCommands.bridgeCommandHosting;
        bind cliCoreCalls = diagramListCommands.cliCoreCalls;
        bind cliCoreCalls = toolingCommands.cliCoreCalls;
        interface modelCommandRuns : CliCommandRuns connect 'frame'.modelCommandRuns to modelCommands.commandRuns;
        interface projectCommandRuns : CliCommandRuns connect 'frame'.projectCommandRuns to manifestCommands.commandRuns;
        interface diagramCommandRuns : CliCommandRuns connect 'frame'.diagramCommandRuns to diagramListCommands.commandRuns;
        interface toolingCommandRuns : CliCommandRuns connect 'frame'.toolingCommandRuns to toolingCommands.commandRuns;
        interface projectErrorOutcomes : CliErrorOutcomes connect manifestCommands.errorOutcomes to modelCommands.projectErrorOutcomes;
        interface diagramErrorOutcomes : CliErrorOutcomes connect diagramListCommands.errorOutcomes to modelCommands.diagramErrorOutcomes;
        interface toolingErrorOutcomes : CliErrorOutcomes connect toolingCommands.errorOutcomes to modelCommands.toolingErrorOutcomes;
    }

    #Component part def Frame {
        doc /* Argument handling, output and headless access shared by all commands. */
        part dispatch : Dispatch;
        part headlessAccess : HeadlessAccess;
        port cliCoreCalls : CliCoreCallsPort;
        port commandLineInvocation : ~CommandLineInvocationPort;
        port bridgeCommandHosting : BridgeCommandHostingPort;
        port binaryBuild : ~BinaryBuildPort;
        port agentCommandLine : ~CommandLineInterfacePort;
        port ciCommandLine : ~CommandLineInterfacePort;
        port modelerCommandLine : ~CommandLineInterfacePort;
        port fileAccessCli : WorkspaceFileAccessPort;
        port modelCommandRuns : CliCommandRunsPort;
        bind modelerCommandLine = dispatch.modelerCommandLine;
        port projectCommandRuns : CliCommandRunsPort;
        port diagramCommandRuns : CliCommandRunsPort;
        port toolingCommandRuns : CliCommandRunsPort;
        port cliServerCalls : CliServerCallsPort;
        port cliPhysicalCalls : CliPhysicalCallsPort;
        bind cliCoreCalls = headlessAccess.cliCoreCalls;
        bind commandLineInvocation = dispatch.commandLineInvocation;
        bind bridgeCommandHosting = dispatch.bridgeCommandHosting;
        bind binaryBuild = dispatch.binaryBuild;
        bind agentCommandLine = dispatch.agentCommandLine;
        bind ciCommandLine = dispatch.ciCommandLine;
        bind fileAccessCli = headlessAccess.fileAccessCli;
        bind modelCommandRuns = dispatch.modelCommandRuns;
        bind projectCommandRuns = dispatch.projectCommandRuns;
        bind diagramCommandRuns = dispatch.diagramCommandRuns;
        bind toolingCommandRuns = dispatch.toolingCommandRuns;
        bind cliServerCalls = dispatch.cliServerCalls;
        bind cliPhysicalCalls = dispatch.cliPhysicalCalls;
        bind cliCoreCalls = dispatch.cliCoreCalls;
        bind modelCommandRuns = headlessAccess.modelCommandRuns;
        bind toolingCommandRuns = headlessAccess.toolingCommandRuns;
        bind cliServerCalls = headlessAccess.cliServerCalls;
        bind bridgeCommandHosting = headlessAccess.bridgeCommandHosting;
        interface headlessServices : CliHeadlessServices connect dispatch.headlessServices to headlessAccess.headlessServices;
    }

    #Leaf part def Dispatch {
        doc /* Reads arguments, prints help with examples, wraps every result in the text or JSON envelope with fixed exit codes, sends the commands that name files to the project of each file, and runs the commands that need no file edits (parse, validate, diagram migrate, model documents). */
        @Owns { glob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
        @Owns { glob = "crates/sysml-cli/Cargo.toml"; }
        port commandLineInvocation : ~CommandLineInvocationPort;
        port bridgeCommandHosting : BridgeCommandHostingPort;
        port binaryBuild : ~BinaryBuildPort;
        port agentCommandLine : ~CommandLineInterfacePort;
        port ciCommandLine : ~CommandLineInterfacePort;
        port modelerCommandLine : ~CommandLineInterfacePort;
        port modelCommandRuns : CliCommandRunsPort;
        port projectCommandRuns : CliCommandRunsPort;
        port diagramCommandRuns : CliCommandRunsPort;
        port toolingCommandRuns : CliCommandRunsPort;
        port headlessServices : CliHeadlessServicesPort;
        port cliServerCalls : CliServerCallsPort;
        port cliPhysicalCalls : CliPhysicalCallsPort;
        port cliCoreCalls : CliCoreCallsPort;
        perform action parseCommandLine : Commands::ParseCommandLine;
        perform action runFileCommandPerProject : Commands::RunFileCommandPerProject;
        perform action printHelpWithExamples : Commands::PrintHelpWithExamples;
        perform action wrapInEnvelope : Commands::WrapInEnvelope;
        perform action runParseCommand : Commands::RunParseCommand;
        perform action runValidateCommand : Commands::RunValidateCommand;
        perform action migrateDiagramFilesCommand : Commands::MigrateDiagramFilesCommand;
        perform action printModelDocuments : Commands::PrintModelDocuments;
        perform action serveModelDocuments : Commands::ServeModelDocuments;
    }

    #Leaf part def HeadlessAccess {
        doc /* Loads the workspace from disk, plans with the core, applies a plan to the files atomically, keeps the ID file in step, and reads the discovery records of the language servers that are running for a workspace. */
        @Owns { glob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
        port cliCoreCalls : CliCoreCallsPort;
        port fileAccessCli : WorkspaceFileAccessPort;
        port headlessServices : ~CliHeadlessServicesPort;
        port modelCommandRuns : CliCommandRunsPort;
        port toolingCommandRuns : CliCommandRunsPort;
        port cliServerCalls : CliServerCallsPort;
        port bridgeCommandHosting : BridgeCommandHostingPort;
        perform action loadWorkspaceFromDisk : Access::LoadWorkspaceFromDisk;
        perform action applyPlanToFiles : Access::ApplyPlanToFiles;
        perform action routeToLiveServer : Access::RouteToLiveServer;
        perform action writeServerRecord : Access::WriteServerRecord;
    }

    #Component part def ModelCommands {
        doc /* The commands that read and change the model. */
        part modelVerbs : ModelVerbs;
        part checkAndFormat : CheckAndFormat;
        port commandRuns : ~CliCommandRunsPort;
        port projectErrorOutcomes : ~CliErrorOutcomesPort;
        port diagramErrorOutcomes : ~CliErrorOutcomesPort;
        port toolingErrorOutcomes : ~CliErrorOutcomesPort;
        port bridgeCommandHosting : BridgeCommandHostingPort;
        port cliPhysicalCalls : CliPhysicalCallsPort;
        port cliCoreCalls : CliCoreCallsPort;
        bind commandRuns = modelVerbs.commandRuns;
        bind projectErrorOutcomes = checkAndFormat.projectErrorOutcomes;
        bind diagramErrorOutcomes = checkAndFormat.diagramErrorOutcomes;
        bind toolingErrorOutcomes = checkAndFormat.toolingErrorOutcomes;
        bind commandRuns = checkAndFormat.commandRuns;
        bind diagramErrorOutcomes = modelVerbs.diagramErrorOutcomes;
        bind bridgeCommandHosting = modelVerbs.bridgeCommandHosting;
        bind cliPhysicalCalls = modelVerbs.cliPhysicalCalls;
        bind cliCoreCalls = modelVerbs.cliCoreCalls;
        bind cliCoreCalls = checkAndFormat.cliCoreCalls;
        bind cliPhysicalCalls = checkAndFormat.cliPhysicalCalls;
        interface checkReuse : CliCheckReuse connect modelVerbs.checkReuse to checkAndFormat.checkReuse;
    }

    #Leaf part def ModelVerbs {
        doc /* create, rename, delete, set, relate and tool, each composed from one agent tool, plus query, index and apply. They send the call to a running server when there is one, so the edit sees unsaved text, and otherwise plan and write on disk. */
        @Owns { glob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
        port commandRuns : ~CliCommandRunsPort;
        port checkReuse : CliCheckReusePort;
        port diagramErrorOutcomes : ~CliErrorOutcomesPort;
        port bridgeCommandHosting : BridgeCommandHostingPort;
        port cliPhysicalCalls : CliPhysicalCallsPort;
        port cliCoreCalls : CliCoreCallsPort;
        perform action runEditVerb : Verbs::RunEditVerb;
        perform action runToolCommand : Verbs::RunToolCommand;
        perform action queryElements : Verbs::QueryElements;
        perform action buildIdIndex : Verbs::BuildIdIndex;
        perform action applyOperationsCommand : Verbs::ApplyOperationsCommand;
        perform action readUnsavedEditorText : Verbs::ReadUnsavedEditorText;
    }

    #Leaf part def CheckAndFormat {
        doc /* check, the problem list after writing text, and fmt, which formats the project's own files. Its error helpers are shared by the other command groups. */
        @Owns { glob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
        port checkReuse : ~CliCheckReusePort;
        port projectErrorOutcomes : ~CliErrorOutcomesPort;
        port diagramErrorOutcomes : ~CliErrorOutcomesPort;
        port toolingErrorOutcomes : ~CliErrorOutcomesPort;
        port commandRuns : ~CliCommandRunsPort;
        port cliCoreCalls : CliCoreCallsPort;
        port cliPhysicalCalls : CliPhysicalCallsPort;
        perform action runCheckCommand : Checking::RunCheckCommand;
        perform action runFormatCommand : Checking::RunFormatCommand;
    }

    #Leaf part def ManifestCommands {
        doc /* init (of a project and of an extension), add, remove, lock, sync, tree, project check, export (project archive and requirements document) and import of the project. */
        @Owns { glob = "crates/sysml-cli/src/{project_cmd,extension_init}.rs"; }
        port commandRuns : ~CliCommandRunsPort;
        port errorOutcomes : CliErrorOutcomesPort;
        port cliCoreCalls : CliCoreCallsPort;
        perform action initProjectCommand : Manifests::InitProjectCommand;
        perform action initExtensionCommand : Manifests::InitExtensionCommand;
        perform action changeDependencyCommand : Manifests::ChangeDependencyCommand;
        perform action lockDependenciesCommand : Manifests::LockDependenciesCommand;
        perform action printDependencyTree : Manifests::PrintDependencyTree;
        perform action checkProjectCommand : Manifests::CheckProjectCommand;
        perform action exportKparCommand : Manifests::ExportKparCommand;
        perform action importKparCommand : Manifests::ImportKparCommand;
        perform action exportRequirementsCommand : Manifests::ExportRequirementsCommand;
    }

    #Leaf part def DiagramListCommands {
        doc /* diagram check, and diagrams init, check and build. The list and the file steps run here without the editor; the layout step needs the editor of the project. */
        @Owns { glob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
        port commandRuns : ~CliCommandRunsPort;
        port errorOutcomes : CliErrorOutcomesPort;
        port bridgeCommandHosting : BridgeCommandHostingPort;
        port cliCoreCalls : CliCoreCallsPort;
        perform action checkDiagramFilesCommand : Diagrams::CheckDiagramFilesCommand;
        perform action runDiagramsCommand : Diagrams::RunDiagramsCommand;
        perform action initDiagramListCommand : Diagrams::InitDiagramListCommand;
        perform action checkDiagramListCommand : Diagrams::CheckDiagramListCommand;
        perform action buildDiagramListCommand : Diagrams::BuildDiagramListCommand;
    }

    #Component part def ToolingCommands {
        doc /* Commands about the tools around the model. */
        part physicalCommands : PhysicalCommands;
        part serverCommands : ServerCommands;
        part skillsInstall : SkillsInstall;
        port commandRuns : ~CliCommandRunsPort;
        port errorOutcomes : CliErrorOutcomesPort;
        port cliServerCalls : CliServerCallsPort;
        port cliPhysicalCalls : CliPhysicalCallsPort;
        port agentGuideEmbedding : AgentGuideEmbeddingPort;
        port cliCoreCalls : CliCoreCallsPort;
        bind agentGuideEmbedding = skillsInstall.agentGuideEmbedding;
        bind commandRuns = physicalCommands.commandRuns;
        bind errorOutcomes = physicalCommands.errorOutcomes;
        bind cliServerCalls = serverCommands.cliServerCalls;
        bind cliPhysicalCalls = physicalCommands.cliPhysicalCalls;
        bind commandRuns = serverCommands.commandRuns;
        bind commandRuns = skillsInstall.commandRuns;
        bind cliCoreCalls = physicalCommands.cliCoreCalls;
        bind cliCoreCalls = skillsInstall.cliCoreCalls;
    }

    #Leaf part def PhysicalCommands {
        doc /* physical extract, allocate and check on the command line. */
        @Owns { glob = "crates/sysml-cli/src/physical_cmd.rs"; }
        port commandRuns : ~CliCommandRunsPort;
        port errorOutcomes : CliErrorOutcomesPort;
        port cliPhysicalCalls : CliPhysicalCallsPort;
        port cliCoreCalls : CliCoreCallsPort;
        perform action runPhysicalCommand : Physical::RunPhysicalCommand;
        perform action extractPhysicalCommand : Physical::ExtractPhysicalCommand;
        perform action allocatePhysicalCommand : Physical::AllocatePhysicalCommand;
        perform action checkPhysicalCommand : Physical::CheckPhysicalCommand;
    }

    #Leaf part def ServerCommands {
        doc /* server --stdio, which runs the language server in this process, and server status, which lists the running ones. */
        @Owns { glob = "crates/sysml-cli/src/server_cmd.rs"; }
        port cliServerCalls : CliServerCallsPort;
        port commandRuns : ~CliCommandRunsPort;
        perform action runServerCommand : Servers::RunServerCommand;
        perform action listLiveServers : Servers::ListLiveServers;
    }

    #Leaf part def SkillsInstall {
        doc /* Installs the agent skills embedded in the binary into the user or project skills folder (sysml skills), and plans the write of the skill sysml-planning to the repository of the project, which is the init of the extension planning (crate sysml-planning). */
        @Owns { glob = "crates/sysml-cli/src/skills_cmd.rs"; }
        @Owns { glob = "crates/sysml-planning/{Cargo.toml,src/*.rs}"; }
        port agentGuideEmbedding : AgentGuideEmbeddingPort;
        port commandRuns : ~CliCommandRunsPort;
        port cliCoreCalls : CliCoreCallsPort;
        perform action installSkillsCommand : Skills::InstallSkillsCommand;
        perform action planPlanningInit : Skills::PlanPlanningInit;
    }
}

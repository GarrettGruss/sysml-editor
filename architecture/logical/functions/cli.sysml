package FnCli {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of Cli, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Commands {
        doc /* Functions of Dispatch about commands. */
        #SystemFunction action def ParseCommandLine {
            doc /* Match arguments to a command and print help with examples. */
        }
        #SystemFunction action def WrapInEnvelope {
            doc /* Print the result as text or as the JSON envelope and set the exit code. */
        }
        #SystemFunction action def RunParseCommand {
            doc /* Parse files and report counts and diagnostics (sysml parse). */
        }
        #SystemFunction action def RunValidateCommand {
            doc /* Validate files against the standard library (sysml validate). */
        }
        #SystemFunction action def MigrateDiagramFilesCommand {
            doc /* Migrate diagram files between versions (sysml diagram migrate). */
        }
        #SystemFunction action def PrintModelDocuments {
            doc /* Print the element model of the project (sysml model documents). */
        }
    }

    package Access {
        doc /* Functions of HeadlessAccess about access. */
        #SystemFunction action def LoadWorkspaceFromDisk {
            doc /* Read the project's files into a model without a server. */
        }
        #SystemFunction action def ApplyPlanToFiles {
            doc /* Write a plan to the files atomically and update .sysml/ids.json. */
        }
        #SystemFunction action def RouteToLiveServer {
            doc /* Send a call to the running VS Code server when there is one, else run it on disk. */
        }
    }

    package Verbs {
        doc /* Functions of ModelVerbs about verbs. */
        #SystemFunction action def RunEditVerb {
            doc /* Run create, rename, delete, set or relate as one tool call and apply its plan. */
        }
        #SystemFunction action def RunToolCommand {
            doc /* Run any model tool by name with JSON arguments (sysml tool). */
        }
        #SystemFunction action def QueryElements {
            doc /* Find elements by name pattern, kind, ID or qualified name (sysml query). */
        }
        #SystemFunction action def BuildIdIndex {
            doc /* Build or refresh the ID file (sysml index). */
        }
        #SystemFunction action def ApplyOperationsCommand {
            doc /* Run a list of operations as one transaction (sysml apply). */
        }
    }

    package Checking {
        doc /* Functions of CheckAndFormat about checking. */
        #SystemFunction action def RunCheckCommand {
            doc /* Print the problem list of the project and exit 1 on errors, or on warnings with --strict. */
        }
        #SystemFunction action def RunFormatCommand {
            doc /* Format files in place, only check them, or filter standard input (sysml fmt). */
        }
    }

    package Manifests {
        doc /* Functions of ManifestCommands about manifests. */
        #SystemFunction action def InitProjectCommand {
            doc /* Create sysml.toml and a starter model (sysml init). */
        }
        #SystemFunction action def ChangeDependencyCommand {
            doc /* Add or remove a dependency and update sysml.lock (sysml add, remove). */
        }
        #SystemFunction action def LockDependenciesCommand {
            doc /* Resolve dependencies and write sysml.lock (sysml lock, sync) or only verify it in CI. */
        }
        #SystemFunction action def PrintDependencyTree {
            doc /* Print the resolved dependency tree (sysml tree). */
        }
        #SystemFunction action def CheckProjectCommand {
            doc /* Validate the manifest, dependencies and lock file (sysml project check). */
        }
        #SystemFunction action def ExportKparCommand {
            doc /* Write the project archive (sysml export). */
        }
        #SystemFunction action def ImportKparCommand {
            doc /* Unpack a project archive into a new folder (sysml import). */
        }
    }

    package Diagrams {
        doc /* Functions of DiagramListCommands about diagrams. */
        #SystemFunction action def CheckDiagramFilesCommand {
            doc /* List stale references, routes, crossings and overlaps of diagram files (sysml diagram check). */
        }
        #SystemFunction action def RunDiagramsCommand {
            doc /* Create the list, check it or build all listed diagrams (sysml diagrams). */
        }
    }

    package Physical {
        doc /* Functions of PhysicalCommands about physical. */
        #SystemFunction action def RunPhysicalCommand {
            doc /* Run extract, allocate or check of the physical model and map findings to exit codes. */
        }
    }

    package Servers {
        doc /* Functions of ServerCommands about servers. */
        #SystemFunction action def RunServerCommand {
            doc /* Start the language server on stdio or list the live servers. */
        }
    }

    package Skills {
        doc /* Functions of SkillsInstall about skills. */
        #SystemFunction action def InstallSkillsCommand {
            doc /* Copy the bundled skills into the user or project skills folder. */
        }
    }
}

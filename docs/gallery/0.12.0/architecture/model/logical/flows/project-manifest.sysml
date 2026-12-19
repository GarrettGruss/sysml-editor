/* User flow: project manifest (init, add, lock, sync, export kpar, import). */
package FlowProjectManifest {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: group models into a project with dependencies and a lock file, and move it as a .kpar archive.
        Traced through crates/sysml-cli/src/project_cmd.rs (init, add, remove, lock, sync, tree, export, import, project check), crates/sysml-core/src/manifest.rs, lock.rs, dependencies.rs, project.rs and kpar.rs, and src/client/project-commands.ts (the VS Code command sysml.initProject, which runs the bundled binary with the arguments of sysml init).
        In the editor the only manifest command is sysml.initProject (it asks for the project name and whether to infer the scope globs, then runs sysml init and opens sysml.toml); add, lock, sync, export and import are command line verbs only. Every verb prints text or the JSON envelope and sets the exit code through the envelope writer. sysml add writes the dependency into sysml.toml and updates sysml.lock; lock and sync resolve and write sysml.lock (--locked and --frozen fail instead of changing it); export --kpar writes the archive (checksums unless --no-checksum, diagrams with --with-diagrams); import unpacks into a new, empty folder. */

    #Capability use case def ManageProject {
        doc /* The modeler creates a project manifest, adds and locks dependencies, and exports or imports a project archive. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        objective { doc /* A sysml.toml and sysml.lock that fix the project scope and dependencies, and a .kpar archive that carries the project. */ }
    }

    part def ManageProjectFlow {
        doc /* Action flow of ManageProject. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Project manifest: init, add, lock, sync, export, import"; }

        part person : Modeler;
        part files : WorkspaceFiles;
        part host : ExtensionHost {
            doc /* The editor entry: VS Code command sysml.initProject, which spawns the sysml binary. */
            perform action stepInitCommand : SysMLEditorVsCode::'sysml.initProject';
        }
        part frontEnd : CliFrontEnd { perform action stepRun : RunCommand; }
        part project : SysMLEditorCli::ProjectCommands {
            perform action stepInit : SysMLEditorCli::'sysml init';
            perform action stepAdd : SysMLEditorCli::'sysml add';
            perform action stepLock : SysMLEditorCli::'sysml lock';
            perform action stepSync : SysMLEditorCli::'sysml sync';
            perform action stepExport : SysMLEditorCli::'sysml export';
            perform action stepImport : SysMLEditorCli::'sysml import';
        }
        part manifest : ManifestLoader {
            perform action stepInitProject : InitProject;
            perform action stepResolveAdd : ResolveDependencies;
            perform action stepResolveLock : ResolveDependencies;
            perform action stepResolveSync : ResolveDependencies;
        }
        part archive : ProjectArchive {
            perform action stepExportArchive : ExportArchive;
            perform action stepImportArchive : ImportArchive;
        }
        part envelope : CliEnvelope { perform action stepWrite : WriteEnvelope; }

        part cli : Cli { doc /* The sysml command line process; carries the invocation, file and physical ports. */ }

        interface cliFiles : FileLink connect cli.files to files.store;

        first host.stepInitCommand then frontEnd.stepRun;
        first frontEnd.stepRun then project.stepInit;
        first project.stepInit then manifest.stepInitProject;
        first manifest.stepInitProject then project.stepAdd;
        first project.stepAdd then manifest.stepResolveAdd;
        first manifest.stepResolveAdd then project.stepLock;
        first project.stepLock then manifest.stepResolveLock;
        first manifest.stepResolveLock then project.stepSync;
        first project.stepSync then manifest.stepResolveSync;
        first manifest.stepResolveSync then project.stepExport;
        first project.stepExport then archive.stepExportArchive;
        first archive.stepExportArchive then project.stepImport;
        first project.stepImport then archive.stepImportArchive;
        first archive.stepImportArchive then envelope.stepWrite;

        /* Wire names: command sysml.initProject, process spawn of sysml init, files sysml.toml, sysml.lock and NAME-VERSION.kpar, CLI JSON envelope on stdout. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgInitProject of UserGesture from person to host.stepInitCommand;
        message msgSpawnInit of CliInvocation from host.stepInitCommand to frontEnd.stepRun;
        message msgInitDispatch of CliInvocation from frontEnd.stepRun to project.stepInit;
        message msgInitRequest of ProjectInitRequest from project.stepInit to manifest.stepInitProject;
        message msgManifestFile of SysMLEditorFormats::SysmlTomlFile from manifest.stepInitProject to files;
        message msgAddCommand of CliInvocation from person to project.stepAdd;
        message msgAddDependency of SysMLEditorFormats::ManifestDependency from project.stepAdd to manifest.stepResolveAdd;
        message msgAddedManifest of SysMLEditorFormats::SysmlTomlFile from manifest.stepResolveAdd to files;
        message msgLockCommand of CliInvocation from person to project.stepLock;
        message msgLockRequest of SysMLEditorFormats::SysmlTomlFile from project.stepLock to manifest.stepResolveLock;
        message msgLockFile of SysMLEditorFormats::SysmlLockFile from manifest.stepResolveLock to files;
        message msgSyncCommand of CliInvocation from person to project.stepSync;
        message msgSyncRequest of SysMLEditorFormats::SysmlTomlFile from project.stepSync to manifest.stepResolveSync;
        message msgSyncedLockFile of SysMLEditorFormats::SysmlLockFile from manifest.stepResolveSync to files;
        message msgExportCommand of CliInvocation from person to project.stepExport;
        message msgExportRequest of SysMLEditorFormats::SysmlTomlFile from project.stepExport to archive.stepExportArchive;
        message msgArchiveFile of SysMLEditorFormats::KparArchive from archive.stepExportArchive to files;
        message msgImportCommand of CliInvocation from person to project.stepImport;
        message msgImportRequest of SysMLEditorFormats::KparArchive from project.stepImport to archive.stepImportArchive;
        message msgImportedFiles of SysMLEditorFormats::SysmlSourceFile from archive.stepImportArchive to files;
        message msgImportOutcome of CommandOutcome from archive.stepImportArchive to envelope.stepWrite;
        message msgResult of SysMLEditorFormats::CliEnvelope from envelope.stepWrite to person;

        first msgInitProject then msgSpawnInit;
        first msgSpawnInit then msgInitDispatch;
        first msgInitDispatch then msgInitRequest;
        first msgInitRequest then msgManifestFile;
        first msgManifestFile then msgAddCommand;
        first msgAddCommand then msgAddDependency;
        first msgAddDependency then msgAddedManifest;
        first msgAddedManifest then msgLockCommand;
        first msgLockCommand then msgLockRequest;
        first msgLockRequest then msgLockFile;
        first msgLockFile then msgSyncCommand;
        first msgSyncCommand then msgSyncRequest;
        first msgSyncRequest then msgSyncedLockFile;
        first msgSyncedLockFile then msgExportCommand;
        first msgExportCommand then msgExportRequest;
        first msgExportRequest then msgArchiveFile;
        first msgArchiveFile then msgImportCommand;
        first msgImportCommand then msgImportRequest;
        first msgImportRequest then msgImportedFiles;
        first msgImportedFiles then msgImportOutcome;
        first msgImportOutcome then msgResult;
    }
}

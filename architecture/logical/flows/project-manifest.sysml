package FlowProjectManifest {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    private import InterfacesL1::*;
    private import Context::*;
    private import SystemStructure::*;
    private import CliStructure::Cli;
    private import RustCoreStructure::RustCore;
    private import ExtensionHostStructure::ExtensionHost;
    private import LanguageServerStructure::LanguageServer;
    doc /* How a project is set up, locked, shared as an archive, opened next to other projects and renamed across a dependency: the flows of the project manifest sysml.toml. */

    #OperationalActivity use case def SetUpProject {
        doc /* The modeler creates a project with a manifest and a starter model, then adds a library that the model depends on. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : SetUpProjectFlow;
    }
    #UserFlow action def SetUpProjectFlow {
        doc /* The command SysML: Initialise Project runs sysml init, which sets up the extensions as well (physical when it finds code, planning always). Later the modeler types sysml add in a terminal (VS Code has no command for it): the dependency is put into the manifest text in memory, resolved, and only when it resolves are sysml.toml and sysml.lock written; otherwise nothing is changed. */
        attribute dependenciesResolve : Boolean;
        part modeler : Context::Modeler {
            perform action chooseInitialise {
                doc /* The modeler picks SysML: Initialise Project, chooses the folder, types the project name and says whether to include every model file or to infer the scope from the existing files. */
            }
            perform action typeAddCommand {
                doc /* Later the modeler types sysml add and the name of a library in a terminal. */
            }
            perform action readOutcome {
                doc /* The modeler reads what the command printed. */
            }
        }
        part extensionHost : ExtensionHost {
            perform action initialiseProject : FnExtensionHost::Server::InitialiseProjectCommand {
                doc /* The command asks for the folder, the project name and the scope, starts sysml init of the bundled program, opens sysml.toml and tells which extension files and tables were added. */
            }
        }
        part cli : Cli {
            perform action createManifest : FnCli::Manifests::InitProjectCommand {
                doc /* sysml init plans the init of every extension that fits (physical, which adds the [physical] table found from the code and the library file, and planning, which adds the planning skill), unless --without leaves one out; --dry-run only shows what would be written. When all plans hold it writes the starter model, the extension files and, last, sysml.toml; it writes nothing and refuses when a manifest is already there or a plan fails. */
            }
            perform action addDependency : FnCli::Manifests::ChangeDependencyCommand {
                doc /* sysml add checks the name and the version range and puts the dependency into the text of sysml.toml in memory, keeping the comments around the key. */
            }
            perform action writeManifest : FnCli::Manifests::ChangeDependencyCommand {
                doc /* Only when the dependency resolves is the changed manifest written to disk. */
            }
            perform action printResult : FnCli::Commands::WrapInEnvelope {
                doc /* The command prints what it added and that sysml.lock was updated, as text or JSON, with exit code 0. */
            }
            perform action refuseDependency : FnCli::Commands::WrapInEnvelope {
                doc /* The command prints the problems, each placed on its key, says that sysml.toml is not changed, and exits with 1. */
            }
        }
        part rustCore : RustCore {
            perform action readManifest : FnRustCore::Manifests::ParseManifest {
                doc /* The core reads the changed manifest text and places each problem on the key it belongs to. */
            }
            perform action findDependency : FnRustCore::Scoping::ResolveDependencies {
                doc /* The core looks each dependency up by path, library folder or bundled project, one version per name. */
            }
            perform action writeLock : FnRustCore::Manifests::WriteLockFile {
                doc /* The core writes sysml.lock with the version, source and content hash of each package, and leaves the file as it is when nothing changed. */
            }
        }
        first start then modeler.chooseInitialise;
        succession flow pickCommand of ContextInterfaces::UserAction from modeler.chooseInitialise to extensionHost.initialiseProject {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow runInit of CommandArguments from extensionHost.initialiseProject to cli.createManifest {
            @Via { interfaceName = "commandLineInvocation"; }
        }
        first cli.createManifest then modeler.typeAddCommand;
        succession flow typedAdd of CommandArguments from modeler.typeAddCommand to cli.addDependency {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow askManifest of CoreRequest from cli.addDependency to rustCore.readManifest {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first rustCore.readManifest then rustCore.findDependency;
        decide canResolve;
        first rustCore.findDependency then canResolve;
        first canResolve if dependenciesResolve then cli.writeManifest;
        first canResolve if not dependenciesResolve then cli.refuseDependency;
        succession flow lockRequest of CoreRequest from cli.writeManifest to rustCore.writeLock {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        succession flow lockWritten of CoreResult from rustCore.writeLock to cli.printResult {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        flow problemsFound of CoreResult from rustCore.findDependency to cli.refuseDependency {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        succession flow printedResult of Envelope from cli.printResult to modeler.readOutcome {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow printedProblems of Envelope from cli.refuseDependency to modeler.readOutcome {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        first modeler.readOutcome then done;
    }

    #OperationalActivity use case def LockDependencies {
        doc /* The modeler or the build pipeline brings sysml.lock in step with the manifest (sysml lock, sysml sync), or only verifies it (--locked, --frozen). */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        actor ciPipeline : CiPipeline;
        perform action steps : LockDependenciesFlow;
    }
    #UserFlow action def LockDependenciesFlow {
        doc /* The command reads the manifest and the existing lock and resolves the dependencies; dependencies that do not resolve end it with exit code 1 before any lock is written. sysml lock and sysml sync then write the lock file, while --locked and --frozen only compare and stop with exit code 1 when it is out of date (--frozen also refuses at once when the lock lacks a dependency). */
        attribute dependenciesResolve : Boolean;
        attribute onlyVerify : Boolean;
        attribute lockIsCurrent : Boolean;
        part modeler : Context::Modeler {
            perform action typeLockCommand {
                doc /* The modeler, or a pipeline script, types sysml lock or sysml sync, with --locked or --frozen to only verify. */
            }
            perform action readOutcome {
                doc /* The reader of the output sees the result and the exit code. */
            }
        }
        part cli : Cli {
            perform action lockDependencies : FnCli::Manifests::LockDependenciesCommand {
                doc /* The command starts sysml lock, sysml sync, or either of them with --locked or --frozen. */
            }
            perform action printLockResult : FnCli::Commands::WrapInEnvelope {
                doc /* The command says that sysml.lock was written or is up to date, with exit code 0. */
            }
            perform action reportProblems : FnCli::Commands::WrapInEnvelope {
                doc /* The command prints the dependencies that do not resolve, each on its manifest key, and exits with 1; no lock file is written. */
            }
            perform action reportStaleLock : FnCli::Commands::WrapInEnvelope {
                doc /* The command says that sysml.lock is out of date and exits with 1, without writing it. */
            }
        }
        part rustCore : RustCore {
            perform action readManifest : FnRustCore::Manifests::ParseManifest {
                doc /* The core reads and checks the manifest. */
            }
            perform action readLock : FnRustCore::Manifests::ReadLockFile {
                doc /* The core reads the existing lock file, or reports that it is missing or not valid. */
            }
            perform action resolveDependencies : FnRustCore::Scoping::ResolveDependencies {
                doc /* The core resolves every dependency and places each failure on the manifest key that leads to it. */
            }
            perform action writeLock : FnRustCore::Manifests::WriteLockFile {
                doc /* The core writes the lock file for what was resolved. */
            }
            perform action compareLock : FnRustCore::Manifests::CheckLockFresh {
                doc /* The core compares the lock file with the manifest, the content of each package and the standard library of this build. */
            }
        }
        first start then modeler.typeLockCommand;
        succession flow typedLock of CommandArguments from modeler.typeLockCommand to cli.lockDependencies {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow askManifest of CoreRequest from cli.lockDependencies to rustCore.readManifest {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first rustCore.readManifest then rustCore.readLock;
        first rustCore.readLock then rustCore.resolveDependencies;
        decide canResolve;
        first rustCore.resolveDependencies then canResolve;
        first canResolve if not dependenciesResolve then cli.reportProblems;
        flow problemsFound of CoreResult from rustCore.resolveDependencies to cli.reportProblems {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        decide verifyOnly;
        first canResolve if dependenciesResolve then verifyOnly;
        first verifyOnly if not onlyVerify then rustCore.writeLock;
        first verifyOnly if onlyVerify then rustCore.compareLock;
        decide lockCheck;
        first rustCore.compareLock then lockCheck;
        first lockCheck if lockIsCurrent then cli.printLockResult;
        first lockCheck if not lockIsCurrent then cli.reportStaleLock;
        succession flow lockWritten of CoreResult from rustCore.writeLock to cli.printLockResult {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        flow lockVerified of CoreResult from rustCore.compareLock to cli.printLockResult {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        flow lockStale of CoreResult from rustCore.compareLock to cli.reportStaleLock {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        succession flow lockOutput of Envelope from cli.printLockResult to modeler.readOutcome {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow problemOutput of Envelope from cli.reportProblems to modeler.readOutcome {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow staleOutput of Envelope from cli.reportStaleLock to modeler.readOutcome {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        first modeler.readOutcome then done;
    }

    #OperationalActivity use case def ShareProjectAsArchive {
        doc /* The modeler packs a project into one .kpar archive for someone else and that person unpacks it into a new folder. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : ShareProjectAsArchiveFlow;
    }
    #UserFlow action def ShareProjectAsArchiveFlow {
        doc /* sysml export --kpar collects the model files of the project into an archive with checksums; sysml import checks every entry and checksum and writes the project into an empty folder, all or nothing. */
        attribute archiveIsValid : Boolean;
        part modeler : Context::Modeler {
            perform action typeExportCommand {
                doc /* The modeler types sysml export --kpar in the project folder. */
            }
            perform action typeImportCommand {
                doc /* The modeler, or the person who received the file, types sysml import with the archive. */
            }
            perform action readOutcome {
                doc /* The modeler reads what the import printed. */
            }
        }
        part cli : Cli {
            perform action packArchive : FnCli::Manifests::ExportKparCommand {
                doc /* sysml export --kpar reads the manifest and asks the core for the archive. */
            }
            perform action saveArchive : FnCli::Manifests::ExportKparCommand {
                doc /* The command writes the archive file next to the project, named after the project and its version. */
            }
            perform action unpackArchive : FnCli::Manifests::ImportKparCommand {
                doc /* sysml import reads the archive file and asks the core to check it. */
            }
            perform action printImported : FnCli::Commands::WrapInEnvelope {
                doc /* The command writes the project into a new or empty folder through a staging folder, so that a failure leaves nothing behind, and prints what it imported. */
            }
            perform action refuseArchive : FnCli::Commands::WrapInEnvelope {
                doc /* The command prints each problem of the archive, says that nothing was written, and exits with 1. */
            }
        }
        part rustCore : RustCore {
            perform action readManifest : FnRustCore::Manifests::ParseManifest {
                doc /* The core reads and checks the manifest of the project. */
            }
            perform action selectFiles : FnRustCore::Scoping::SelectProjectFiles {
                doc /* The core lists the model files that the scope of the project selects. */
            }
            perform action writeArchive : FnRustCore::Archive::ExportKparArchive {
                doc /* The core packs the files with a project record and the checksum of each file, the same bytes for the same input. */
            }
            perform action readArchive : FnRustCore::Archive::ImportKparArchive {
                doc /* The core checks every entry, path and checksum of the archive and returns the files to write. */
            }
        }
        first start then modeler.typeExportCommand;
        succession flow typedExport of CommandArguments from modeler.typeExportCommand to cli.packArchive {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow askManifest of CoreRequest from cli.packArchive to rustCore.readManifest {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first rustCore.readManifest then rustCore.selectFiles;
        first rustCore.selectFiles then rustCore.writeArchive;
        succession flow archiveBytes of CoreResult from rustCore.writeArchive to cli.saveArchive {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first cli.saveArchive then modeler.typeImportCommand;
        succession flow typedImport of CommandArguments from modeler.typeImportCommand to cli.unpackArchive {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow askArchive of CoreRequest from cli.unpackArchive to rustCore.readArchive {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        decide archiveCheck;
        first rustCore.readArchive then archiveCheck;
        first archiveCheck if archiveIsValid then cli.printImported;
        first archiveCheck if not archiveIsValid then cli.refuseArchive;
        flow projectFiles of CoreResult from rustCore.readArchive to cli.printImported {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        flow archiveRefused of CoreResult from rustCore.readArchive to cli.refuseArchive {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        succession flow importOutput of Envelope from cli.printImported to modeler.readOutcome {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow refusalOutput of Envelope from cli.refuseArchive to modeler.readOutcome {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        first modeler.readOutcome then done;
    }

    #OperationalActivity use case def OpenSeveralProjects {
        doc /* The modeler opens a window on two folders that each have a sysml.toml and sees one model for each project instead of one merged model. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : OpenSeveralProjectsFlow;
    }
    #UserFlow action def OpenSeveralProjectsFlow {
        doc /* The extension asks the server for one model per project, the server finds each project root and its dependencies, and the extension keeps one index for each project and draws one tree. */
        part modeler : Context::Modeler {
            perform action openWindow {
                doc /* The modeler opens a window on two folders that each have a sysml.toml. */
            }
            perform action seeTree {
                doc /* The modeler sees one root in the Model view for each project. */
            }
        }
        part extensionHost : ExtensionHost {
            perform action askForSeparateModels : FnExtensionHost::Server::PassServerOptions {
                doc /* The extension looks for at least two projects (workspace folders with a sysml.toml, or nested ones below a folder without one) and then tells the server at its start to keep one model for each, unless the setting sysml.project.separateModels is off or sysml.project.ignoreManifest is on. */
            }
            perform action readProjects : FnExtensionHost::Server::ReadServerProjects {
                doc /* The extension, which has asked the server for its projects, takes the list and keeps the folders of their dependencies as read-only library content. */
            }
            perform action keepIndexPerProject : FnExtensionHost::Mirror::DivideModelByProject {
                doc /* With several projects the extension keeps one index for each project over one set of library documents. */
            }
            perform action drawTree : FnExtensionHost::Tree::BuildModelTree {
                doc /* The Model view shows one root for each project. */
            }
        }
        part languageServer : LanguageServer {
            perform action startOneModelPerProject : FnLanguageServer::Serving::RunLanguageServer {
                doc /* The server takes the options, turns each folder into the project that holds it and builds one model for each. */
            }
            perform action listProjects : FnLanguageServer::Serving::ListProjects {
                doc /* When the models are there the server answers the question of the extension with the list of projects and the folders of their dependencies. */
            }
        }
        part rustCore : RustCore {
            perform action findProjectRoot : FnRustCore::Scoping::FindProjectRoot {
                doc /* The core finds the nearest folder with a sysml.toml above each workspace folder. */
            }
            perform action resolveDependencies : FnRustCore::Scoping::ResolveDependencies {
                doc /* The core resolves the dependencies of each project, so that its model sees the files of the projects it depends on. */
            }
            perform action indexProject : FnRustCore::Indexing::IndexWorkspace {
                doc /* The core loads and indexes the files of each project. */
            }
        }
        first start then modeler.openWindow;
        succession flow openedFolders of ContextInterfaces::UserAction from modeler.openWindow to extensionHost.askForSeparateModels {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow sendOptions of LspMessage from extensionHost.askForSeparateModels to languageServer.startOneModelPerProject {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow askRoot of CoreRequest from languageServer.startOneModelPerProject to rustCore.findProjectRoot {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first rustCore.findProjectRoot then rustCore.resolveDependencies;
        first rustCore.resolveDependencies then rustCore.indexProject;
        succession flow projectModels of CoreResult from rustCore.indexProject to languageServer.listProjects {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow projectList of LspReply from languageServer.listProjects to extensionHost.readProjects {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first extensionHost.readProjects then extensionHost.keepIndexPerProject;
        first extensionHost.keepIndexPerProject then extensionHost.drawTree;
        succession flow treeShown of ContextInterfaces::ScreenUpdate from extensionHost.drawTree to modeler.seeTree {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeTree then done;
    }
    part def OpenSeveralProjectsSequence {
        doc /* The order of the messages when a window opens on several projects. */
        part extensionHost : ExtensionHost;
        part languageServer : LanguageServer;
        part rustCore : RustCore;
        message sendOptions of LspMessage from extensionHost to languageServer;
        message askRoot of CoreRequest from languageServer to rustCore;
        message projectModels of CoreResult from rustCore to languageServer;
        message projectList of LspReply from languageServer to extensionHost;
    }

    #OperationalActivity use case def RenameAcrossProjects {
        doc /* The modeler renames an element in a project that other open projects depend on, and the references in the dependent projects change with it, saved at once. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : RenameAcrossProjectsFlow;
    }
    #UserFlow action def RenameAcrossProjectsFlow {
        doc /* The rename is planned in the project that declares the element and then followed into each open project that depends on it; if one of them cannot follow, nothing changes and the error names that project, which VS Code shows to the modeler. */
        attribute dependentsCanFollow : Boolean;
        part modeler : Context::Modeler {
            perform action pressF2 {
                doc /* The modeler presses F2 on a name in a text editor and types the new name. */
            }
            perform action seeResult {
                doc /* The modeler sees the new name in all files, or the message that names the project that cannot follow. */
            }
        }
        part extensionHost : ExtensionHost {
            perform action sendRename : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client sends the rename request that VS Code made for the name under the cursor. */
            }
            perform action saveChangedFiles : FnExtensionHost::Requests::SaveRenamedFiles {
                doc /* VS Code applies the one workspace edit to all files of all projects, so that one undo reverses all of it, and the extension saves the files that were clean before, so that the rename is saved like every other model edit. */
            }
            perform action showRefusal : FnExtensionHost::Server::ForwardEditorRequests {
                doc /* The language client hands the error to VS Code, which shows the message to the modeler; no file is changed. */
            }
        }
        part languageServer : LanguageServer {
            perform action renameSymbol : FnLanguageServer::Serving::RenameSymbol {
                doc /* The server receives the rename and asks where the name is declared. */
            }
            perform action chooseDeclaringProject : FnLanguageServer::Projects::RouteFileToProject {
                doc /* The server decides which project declares the element, also when the cursor is on a reference in a dependent project. */
            }
            perform action followIntoDependents : FnLanguageServer::Following::FollowIntoDependents {
                doc /* The server finds the open projects that depend on the declaring one and hands in their texts, open buffers included. */
            }
            perform action answerWithOneEdit : FnLanguageServer::Serving::RenameSymbol {
                doc /* The server answers one workspace edit for the files of all the projects. */
            }
            perform action refuseRename : FnLanguageServer::Serving::RenameSymbol {
                doc /* The server answers an error that names the project that cannot follow and says why. */
            }
        }
        part rustCore : RustCore {
            perform action planRename : FnRustCoreEdit::Refactoring::PlanRename {
                doc /* The core plans the rename in the declaring project; when a name would then resolve to something else it refuses, and the rename ends there with that reason, before any dependent project is looked at. */
            }
            perform action planInDependents : FnRustCoreEdit::Refactoring::PlanFollowDependents {
                doc /* The core plans the same rename in each dependent project, in order of dependency, and refuses the whole change naming the project that cannot follow. */
            }
        }
        first start then modeler.pressF2;
        succession flow typedName of ContextInterfaces::UserAction from modeler.pressF2 to extensionHost.sendRename {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow askRename of LspMessage from extensionHost.sendRename to languageServer.renameSymbol {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first languageServer.renameSymbol then languageServer.chooseDeclaringProject;
        succession flow askPlan of CoreRequest from languageServer.chooseDeclaringProject to rustCore.planRename {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first rustCore.planRename then languageServer.followIntoDependents;
        succession flow askFollow of CoreRequest from languageServer.followIntoDependents to rustCore.planInDependents {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        decide dependentsCheck;
        first rustCore.planInDependents then dependentsCheck;
        first dependentsCheck if dependentsCanFollow then languageServer.answerWithOneEdit;
        first dependentsCheck if not dependentsCanFollow then languageServer.refuseRename;
        flow plannedEverywhere of CoreResult from rustCore.planInDependents to languageServer.answerWithOneEdit {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow dependentCannotFollow of CoreResult from rustCore.planInDependents to languageServer.refuseRename {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        succession flow workspaceEdit of LspReply from languageServer.answerWithOneEdit to extensionHost.saveChangedFiles {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow refusalNamesProject of LspReply from languageServer.refuseRename to extensionHost.showRefusal {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        succession flow renamedEverywhere of ContextInterfaces::ScreenUpdate from extensionHost.saveChangedFiles to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow messageShown of ContextInterfaces::ScreenUpdate from extensionHost.showRefusal to modeler.seeResult {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first modeler.seeResult then done;
    }
    part def RenameAcrossProjectsSequence {
        doc /* The order of the messages when a rename is planned in one project and followed into its dependents. */
        part extensionHost : ExtensionHost;
        part languageServer : LanguageServer;
        part rustCore : RustCore;
        message askRename of LspMessage from extensionHost to languageServer;
        message askPlan of CoreRequest from languageServer to rustCore;
        message askFollow of CoreRequest from languageServer to rustCore;
        message plannedEverywhere of CoreResult from rustCore to languageServer;
        message workspaceEdit of LspReply from languageServer to extensionHost;
    }
}

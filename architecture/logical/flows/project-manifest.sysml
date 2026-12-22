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
        doc /* The command SysML: Initialise Project runs sysml init, and sysml add then writes the dependency into the manifest and the lock file, or refuses without changing the manifest when a dependency cannot be found. */
        attribute dependenciesResolve : Boolean;
        part extensionHost : ExtensionHost {
            perform action initialiseProject : FnExtensionHost::Server::InitialiseProjectCommand;
        }
        part cli : Cli {
            perform action createManifest : FnCli::Manifests::InitProjectCommand;
            perform action addDependency : FnCli::Manifests::ChangeDependencyCommand;
            perform action printResult : FnCli::Commands::WrapInEnvelope;
            perform action refuseDependency : FnCli::Commands::WrapInEnvelope;
        }
        part rustCore : RustCore {
            perform action readManifest : FnRustCore::Manifests::ParseManifest;
            perform action findDependency : FnRustCore::Scoping::ResolveDependencies;
            perform action writeLock : FnRustCore::Manifests::WriteLockFile;
        }
        first start then extensionHost.initialiseProject;
        flow runInit of CommandArguments from extensionHost.initialiseProject to cli.createManifest {
            @Via { interfaceName = "commandLineInvocation"; }
        }
        first cli.createManifest then cli.addDependency;
        flow askManifest of CoreRequest from cli.addDependency to rustCore.readManifest {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first rustCore.readManifest then rustCore.findDependency;
        decide canResolve;
        first rustCore.findDependency then canResolve;
        first canResolve if dependenciesResolve then rustCore.writeLock;
        first canResolve if not dependenciesResolve then cli.refuseDependency;
        flow lockWritten of CoreResult from rustCore.writeLock to cli.printResult {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first cli.printResult then done;
        first cli.refuseDependency then done;
    }

    #OperationalActivity use case def LockDependencies {
        doc /* The modeler or the build pipeline brings sysml.lock in step with the manifest (sysml lock, sysml sync), or only verifies it (--locked, --frozen). */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        actor ciPipeline : CiPipeline;
        perform action steps : LockDependenciesFlow;
    }
    #UserFlow action def LockDependenciesFlow {
        doc /* The command resolves the dependencies and compares them with the lock file; sysml lock and sysml sync write it, while the verifying forms stop with exit code 1 when the lock file is out of date. */
        attribute onlyVerify : Boolean;
        attribute lockIsCurrent : Boolean;
        part cli : Cli {
            perform action lockDependencies : FnCli::Manifests::LockDependenciesCommand;
            perform action printLockResult : FnCli::Commands::WrapInEnvelope;
            perform action reportStaleLock : FnCli::Commands::WrapInEnvelope;
        }
        part rustCore : RustCore {
            perform action readManifest : FnRustCore::Manifests::ParseManifest;
            perform action resolveDependencies : FnRustCore::Scoping::ResolveDependencies;
            perform action readLock : FnRustCore::Manifests::ReadLockFile;
            perform action compareLock : FnRustCore::Manifests::CheckLockFresh;
            perform action writeLock : FnRustCore::Manifests::WriteLockFile;
        }
        first start then cli.lockDependencies;
        flow askManifest of CoreRequest from cli.lockDependencies to rustCore.readManifest {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first rustCore.readManifest then rustCore.resolveDependencies;
        first rustCore.resolveDependencies then rustCore.readLock;
        decide verifyOnly;
        first rustCore.readLock then verifyOnly;
        first verifyOnly if not onlyVerify then rustCore.writeLock;
        first verifyOnly if onlyVerify then rustCore.compareLock;
        decide lockCheck;
        first rustCore.compareLock then lockCheck;
        first lockCheck if lockIsCurrent then cli.printLockResult;
        first lockCheck if not lockIsCurrent then cli.reportStaleLock;
        flow lockWritten of CoreResult from rustCore.writeLock to cli.printLockResult {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        flow lockVerified of CoreResult from rustCore.compareLock to cli.printLockResult {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        flow lockStale of CoreResult from rustCore.compareLock to cli.reportStaleLock {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first cli.printLockResult then done;
        first cli.reportStaleLock then done;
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
        part cli : Cli {
            perform action packArchive : FnCli::Manifests::ExportKparCommand;
            perform action saveArchive : FnCli::Manifests::ExportKparCommand;
            perform action unpackArchive : FnCli::Manifests::ImportKparCommand;
            perform action printImported : FnCli::Commands::WrapInEnvelope;
            perform action refuseArchive : FnCli::Commands::WrapInEnvelope;
        }
        part rustCore : RustCore {
            perform action readManifest : FnRustCore::Manifests::ParseManifest;
            perform action selectFiles : FnRustCore::Scoping::SelectProjectFiles;
            perform action writeArchive : FnRustCore::Archive::ExportKparArchive;
            perform action readArchive : FnRustCore::Archive::ImportKparArchive;
        }
        first start then cli.packArchive;
        flow askManifest of CoreRequest from cli.packArchive to rustCore.readManifest {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first rustCore.readManifest then rustCore.selectFiles;
        first rustCore.selectFiles then rustCore.writeArchive;
        flow archiveBytes of CoreResult from rustCore.writeArchive to cli.saveArchive {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first cli.saveArchive then cli.unpackArchive;
        flow askArchive of CoreRequest from cli.unpackArchive to rustCore.readArchive {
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
        first cli.printImported then done;
        first cli.refuseArchive then done;
    }

    #OperationalActivity use case def OpenSeveralProjects {
        doc /* The modeler opens a window on two folders that each have a sysml.toml and sees one model for each project instead of one merged model. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : OpenSeveralProjectsFlow;
    }
    #UserFlow action def OpenSeveralProjectsFlow {
        doc /* The extension asks the server for one model per project, the server finds each project root and its dependencies, and the extension keeps one index for each project and draws one tree. */
        part extensionHost : ExtensionHost {
            perform action askForSeparateModels : FnExtensionHost::Server::PassServerOptions;
            perform action readProjects : FnExtensionHost::Server::ReadServerProjects;
            perform action keepIndexPerProject : FnExtensionHost::Mirror::DivideModelByProject;
            perform action drawTree : FnExtensionHost::Tree::BuildModelTree;
        }
        part languageServer : LanguageServer {
            perform action startOneModelPerProject : FnLanguageServer::Serving::RunLanguageServer;
            perform action listProjects : FnLanguageServer::Serving::ListProjects;
        }
        part rustCore : RustCore {
            perform action findProjectRoot : FnRustCore::Scoping::FindProjectRoot;
            perform action resolveDependencies : FnRustCore::Scoping::ResolveDependencies;
            perform action indexProject : FnRustCore::Indexing::IndexWorkspace;
        }
        first start then extensionHost.askForSeparateModels;
        flow sendOptions of LspMessage from extensionHost.askForSeparateModels to languageServer.startOneModelPerProject {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow askRoot of CoreRequest from languageServer.startOneModelPerProject to rustCore.findProjectRoot {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first rustCore.findProjectRoot then rustCore.resolveDependencies;
        first rustCore.resolveDependencies then rustCore.indexProject;
        flow projectModels of CoreResult from rustCore.indexProject to languageServer.listProjects {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        flow projectList of LspReply from languageServer.listProjects to extensionHost.readProjects {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first extensionHost.readProjects then extensionHost.keepIndexPerProject;
        first extensionHost.keepIndexPerProject then extensionHost.drawTree;
        first extensionHost.drawTree then done;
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
        doc /* The rename is planned in the project that declares the element and then followed into each open project that depends on it; if one of them cannot follow, nothing changes and the answer names that project. */
        attribute dependentsCanFollow : Boolean;
        part extensionHost : ExtensionHost {
            perform action sendRename : FnExtensionHost::Server::StartLanguageClient;
            perform action saveChangedFiles : FnExtensionHost::Requests::SaveRenamedFiles;
            perform action showRefusal : FnExtensionHost::Applying::ReportEditOutcome;
        }
        part languageServer : LanguageServer {
            perform action renameSymbol : FnLanguageServer::Serving::RenameSymbol;
            perform action chooseDeclaringProject : FnLanguageServer::Projects::RouteFileToProject;
            perform action followIntoDependents : FnLanguageServer::Following::FollowIntoDependents;
            perform action answerWithOneEdit : FnLanguageServer::Serving::RenameSymbol;
            perform action refuseRename : FnLanguageServer::Serving::RenameSymbol;
            perform action publishNewProblems : FnLanguageServer::Serving::PublishDiagnostics;
        }
        part rustCore : RustCore {
            perform action planRename : FnRustCoreEdit::Refactoring::PlanRename;
            perform action planInDependents : FnRustCoreEdit::Refactoring::PlanFollowDependents;
        }
        first start then extensionHost.sendRename;
        flow askRename of LspMessage from extensionHost.sendRename to languageServer.renameSymbol {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first languageServer.renameSymbol then languageServer.chooseDeclaringProject;
        flow askPlan of CoreRequest from languageServer.chooseDeclaringProject to rustCore.planRename {
            @Via { interfaceName = "serverCoreCalls"; }
        }
        first rustCore.planRename then languageServer.followIntoDependents;
        flow askFollow of CoreRequest from languageServer.followIntoDependents to rustCore.planInDependents {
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
        flow workspaceEdit of LspReply from languageServer.answerWithOneEdit to extensionHost.saveChangedFiles {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        flow refusalNamesProject of LspReply from languageServer.refuseRename to extensionHost.showRefusal {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first extensionHost.saveChangedFiles then languageServer.publishNewProblems;
        first languageServer.publishNewProblems then done;
        first extensionHost.showRefusal then done;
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

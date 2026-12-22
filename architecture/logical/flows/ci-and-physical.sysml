package FlowCiAndPhysical {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    private import InterfacesL1::*;
    private import Context::*;
    private import SystemStructure::*;
    private import CliStructure::Cli;
    private import RustCoreStructure::RustCore;
    private import SysmlPhysicalStructure::SysmlPhysical;
    private import BuildReleaseStructure::BuildRelease;
    doc /* The flows of the build pipeline and of the physical model: the check that runs without an editor, the update of the physical model, and the drift check that fails a change. */

    #OperationalActivity use case def CheckModelInCi {
        doc /* The build pipeline checks a model project without an editor and fails the change when the model has problems. */
        subject editor : SysMLEditor;
        actor ciPipeline : CiPipeline;
        perform action steps : CheckModelInCiFlow;
    }
    #UserFlow action def CheckModelInCiFlow {
        doc /* A workflow job runs sysml check --strict; the command reads only the files on disk and brings the ID file in step, the core lists the problems and the format drift, and the exit code tells the job whether to pass or fail. */
        attribute modelIsClean : Boolean;
        part buildRelease : BuildRelease {
            perform action startCheckJob : FnBuildRelease::Pipelines::RunContinuousIntegration;
            perform action failTheJob : FnBuildRelease::Pipelines::RunContinuousIntegration;
        }
        part cli : Cli {
            perform action runCheck : FnCli::Checking::RunCheckCommand;
            perform action readProjectFiles : FnCli::Access::LoadWorkspaceFromDisk;
            perform action printProblems : FnCli::Commands::WrapInEnvelope;
        }
        part rustCore : RustCore {
            perform action listProblems : FnRustCore::Problems::CheckProject;
            perform action listFormatDrift : FnRustCore::Problems::CheckFormatDrift;
        }
        first start then buildRelease.startCheckJob;
        flow runCommand of CommandArguments from buildRelease.startCheckJob to cli.runCheck {
            @Via { interfaceName = "buildCommandLineInvocation"; }
        }
        first cli.runCheck then cli.readProjectFiles;
        flow askProblems of CoreRequest from cli.readProjectFiles to rustCore.listProblems {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first rustCore.listProblems then rustCore.listFormatDrift;
        flow problemList of CoreResult from rustCore.listFormatDrift to cli.printProblems {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        decide exitCode;
        first cli.printProblems then exitCode;
        first exitCode if modelIsClean then done;
        first exitCode if not modelIsClean then buildRelease.failTheJob;
        flow exitCodeOne of Envelope from cli.printProblems to buildRelease.failTheJob {
            @Via { interfaceName = "buildCommandLineInvocation"; }
        }
        first buildRelease.failTheJob then done;
    }

    #OperationalActivity use case def UpdatePhysicalModel {
        doc /* The modeler or an agent regenerates the physical model from the source code and then records which code realises a logical element. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        actor aiAgent : AiAgent;
        perform action steps : UpdatePhysicalModelFlow;
    }
    #UserFlow action def UpdatePhysicalModelFlow {
        doc /* sysml physical extract reads the code into a generated model that keeps the IDs of symbols that only moved; sysml physical allocate then writes the link from a logical element to its code. */
        part cli : Cli {
            perform action extractModel : FnCli::Physical::ExtractPhysicalCommand;
            perform action allocateElement : FnCli::Physical::AllocatePhysicalCommand;
            perform action printOutcome : FnCli::Commands::WrapInEnvelope;
        }
        part sysmlPhysical : SysmlPhysical {
            perform action runExtraction : FnSysmlPhysical::Running::ExtractPhysicalModelToDisk;
            perform action readSettings : FnSysmlPhysical::Settings::ReadPhysicalSettings;
            perform action readSourceCode : FnSysmlPhysical::Extracting::ExtractSourceFacts;
            perform action keepIds : FnSysmlPhysical::Identity::MatchPhysicalIds;
            perform action writeModel : FnSysmlPhysical::Extracting::RenderPhysicalModel;
            perform action recordAllocation : FnSysmlPhysical::Allocation::AllocateLogicalElement;
            perform action writeAllocations : FnSysmlPhysical::Allocation::ReadAllocations;
        }
        part rustCore : RustCore {
            perform action reconcileIds : FnRustCore::Identity::ReconcileElementIds;
        }
        first start then cli.extractModel;
        flow askExtraction of PhysicalRequest from cli.extractModel to sysmlPhysical.runExtraction {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        first sysmlPhysical.runExtraction then sysmlPhysical.readSettings;
        first sysmlPhysical.readSettings then sysmlPhysical.readSourceCode;
        first sysmlPhysical.readSourceCode then sysmlPhysical.keepIds;
        flow askIdMatch of CoreRequest from sysmlPhysical.keepIds to rustCore.reconcileIds {
            @Via { interfaceName = "physicalCoreCalls"; }
        }
        flow idsReconciled of CoreResult from rustCore.reconcileIds to sysmlPhysical.writeModel {
            @Via { interfaceName = "physicalCoreCalls"; }
        }
        flow extractionReport of PhysicalReport from sysmlPhysical.writeModel to cli.allocateElement {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        flow askAllocation of PhysicalRequest from cli.allocateElement to sysmlPhysical.recordAllocation {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        first sysmlPhysical.recordAllocation then sysmlPhysical.writeAllocations;
        flow allocationReport of PhysicalReport from sysmlPhysical.writeAllocations to cli.printOutcome {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        first cli.printOutcome then done;
    }

    #OperationalActivity use case def CheckArchitectureDriftInCi {
        doc /* The build pipeline fails a change when the architecture model no longer matches the code: a changed structure, a function or code without allocation, or a code dependency without an interface. */
        subject editor : SysMLEditor;
        actor ciPipeline : CiPipeline;
        perform action steps : CheckArchitectureDriftInCiFlow;
    }
    #UserFlow action def CheckArchitectureDriftInCiFlow {
        doc /* The job regenerates the physical model in memory and compares it with the committed one, checks the logical model strictly, then lets the physical tool compare logical functions, allocations and code dependencies; any finding fails the job. */
        attribute noDriftFound : Boolean;
        part buildRelease : BuildRelease {
            perform action startArchitectureJob : FnBuildRelease::Pipelines::CheckArchitectureInCi;
            perform action failTheChange : FnBuildRelease::Pipelines::CheckArchitectureInCi;
        }
        part cli : Cli {
            perform action compareStructure : FnCli::Physical::ExtractPhysicalCommand;
            perform action checkLogicalModel : FnCli::Checking::RunCheckCommand;
            perform action checkDrift : FnCli::Physical::CheckPhysicalCommand;
            perform action printFindings : FnCli::Commands::WrapInEnvelope;
        }
        part sysmlPhysical : SysmlPhysical {
            perform action regenerateInMemory : FnSysmlPhysical::Running::ExtractPhysicalModelToDisk;
            perform action readFilesOfProject : FnSysmlPhysical::Running::CheckPhysicalProject;
            perform action findUnallocatedAndUntraced : FnSysmlPhysical::Drift::CheckPhysicalDrift;
            perform action findInterfaceGaps : FnSysmlPhysical::Drift::CheckArchitectureInterfaces;
        }
        part rustCore : RustCore {
            perform action listLogicalProblems : FnRustCore::Problems::CheckProject;
        }
        first start then buildRelease.startArchitectureJob;
        flow runExtractCheck of CommandArguments from buildRelease.startArchitectureJob to cli.compareStructure {
            @Via { interfaceName = "buildCommandLineInvocation"; }
        }
        flow askRegeneration of PhysicalRequest from cli.compareStructure to sysmlPhysical.regenerateInMemory {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        flow structureReport of PhysicalReport from sysmlPhysical.regenerateInMemory to cli.checkLogicalModel {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        flow askLogicalProblems of CoreRequest from cli.checkLogicalModel to rustCore.listLogicalProblems {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        flow logicalProblems of CoreResult from rustCore.listLogicalProblems to cli.checkDrift {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        flow askDriftCheck of PhysicalRequest from cli.checkDrift to sysmlPhysical.readFilesOfProject {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        first sysmlPhysical.readFilesOfProject then sysmlPhysical.findUnallocatedAndUntraced;
        first sysmlPhysical.findUnallocatedAndUntraced then sysmlPhysical.findInterfaceGaps;
        flow driftReport of PhysicalReport from sysmlPhysical.findInterfaceGaps to cli.printFindings {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        decide verdict;
        first cli.printFindings then verdict;
        first verdict if noDriftFound then done;
        first verdict if not noDriftFound then buildRelease.failTheChange;
        flow exitCodeOne of Envelope from cli.printFindings to buildRelease.failTheChange {
            @Via { interfaceName = "buildCommandLineInvocation"; }
        }
        first buildRelease.failTheChange then done;
    }
    part def CheckArchitectureDriftInCiSequence {
        doc /* The order of the calls between the pipeline, the command line, the physical tool and the core when the drift check runs. */
        part buildRelease : BuildRelease;
        part cli : Cli;
        part sysmlPhysical : SysmlPhysical;
        part rustCore : RustCore;
        message runExtractCheck of CommandArguments from buildRelease to cli;
        message askRegeneration of PhysicalRequest from cli to sysmlPhysical;
        message structureReport of PhysicalReport from sysmlPhysical to cli;
        message askLogicalProblems of CoreRequest from cli to rustCore;
        message logicalProblems of CoreResult from rustCore to cli;
        message askDriftCheck of PhysicalRequest from cli to sysmlPhysical;
        message driftReport of PhysicalReport from sysmlPhysical to cli;
        message exitCode of Envelope from cli to buildRelease;
    }
}

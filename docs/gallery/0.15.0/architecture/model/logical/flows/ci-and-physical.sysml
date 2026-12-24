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
    doc /* The flows of the build pipeline and of the physical model: the check that runs without an editor, the update of the physical model, the record of an allocation, and the checks of this repository that fail a change: drift first, then diagrams, requirement texts and planned work. */

    #OperationalActivity use case def CheckModelInCi {
        doc /* Any build pipeline checks a model project without an editor and fails the change when the model has problems. */
        subject editor : SysMLEditor;
        actor ciPipeline : CiPipeline;
        perform action steps : CheckModelInCiFlow;
    }
    #UserFlow action def CheckModelInCiFlow {
        doc /* The pipeline runs sysml check --strict. The command reads only the files on disk, never an editor's text; the core lists the problems and the format drift; the ID file is brought in step, a file with syntax errors keeping its entries as they are; the exit code tells the pipeline whether to pass or fail. */
        attribute modelIsClean : Boolean;
        part ciPipeline : Context::CiPipeline {
            perform action runCheckJob {
                doc /* A job of the pipeline runs sysml check --strict on the project folder. */
            }
            perform action passTheChange {
                doc /* Exit code 0: the job passes. */
            }
            perform action failTheChange {
                doc /* Exit code 1: the job fails and the change cannot be merged. */
            }
        }
        part cli : Cli {
            perform action runCheck : FnCli::Checking::RunCheckCommand {
                doc /* The command starts with the project folder and the options --strict and, if asked, --dodaf. */
            }
            perform action chooseProject : FnCli::Commands::RunFileCommandPerProject {
                doc /* Run from a folder that is in no project, the command takes the project of each file named on the command line and runs once for each; run in a project folder, or with --project, it uses that project. */
            }
            perform action readProjectFiles : FnCli::Access::LoadWorkspaceFromDisk {
                doc /* The command reads the files of the project and of its dependencies from disk, together with the ID file. */
            }
            perform action printProblems : FnCli::Commands::WrapInEnvelope {
                doc /* The command prints the one problem list as text or JSON and sets the exit code: 1 for errors, and with --strict also for warnings. */
            }
        }
        part rustCore : RustCore {
            perform action listProblems : FnRustCore::Problems::CheckProject {
                doc /* The core lists the syntax, name and rule problems, each with a fix hint. */
            }
            perform action listFormatDrift : FnRustCore::Problems::CheckFormatDrift {
                doc /* The core lists the files whose layout differs from what the formatter would write. */
            }
            perform action keepIdFileInStep : FnRustCore::Identity::WriteIdFile {
                doc /* The core writes .sysml/ids.json when it changed, so that new elements get their IDs, with one line for each element and none for a deleted one; the content hashes go to the local, ignored ids.local.json. The entries of a file with syntax errors stay as they are, and the report names that file. */
            }
        }
        first start then ciPipeline.runCheckJob;
        succession flow runCommand of CommandArguments from ciPipeline.runCheckJob to cli.runCheck {
            @Via { interfaceName = "ciCommandLine"; }
        }
        first cli.runCheck then cli.chooseProject;
        first cli.chooseProject then cli.readProjectFiles;
        succession flow askProblems of CoreRequest from cli.readProjectFiles to rustCore.listProblems {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        first rustCore.listProblems then rustCore.listFormatDrift;
        first rustCore.listFormatDrift then rustCore.keepIdFileInStep;
        succession flow problemList of CoreResult from rustCore.keepIdFileInStep to cli.printProblems {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        decide exitCode;
        first cli.printProblems then exitCode;
        first exitCode if modelIsClean then ciPipeline.passTheChange;
        first exitCode if not modelIsClean then ciPipeline.failTheChange;
        flow exitCodeZero of Envelope from cli.printProblems to ciPipeline.passTheChange {
            @Via { interfaceName = "ciCommandLine"; }
        }
        flow exitCodeOne of Envelope from cli.printProblems to ciPipeline.failTheChange {
            @Via { interfaceName = "ciCommandLine"; }
        }
        first ciPipeline.passTheChange then done;
        first ciPipeline.failTheChange then done;
    }

    #OperationalActivity use case def UpdatePhysicalModel {
        doc /* The modeler or an agent regenerates the physical model from the source code. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        actor aiAgent : AiAgent;
        perform action steps : UpdatePhysicalModelFlow;
    }
    #UserFlow action def UpdatePhysicalModelFlow {
        doc /* sysml physical extract reads the code, writes the model text, then gives each element its ID by matching it with the old text, so that a symbol that only moved keeps its ID, and writes the generated model, the library and the ID file together. */
        part modeler : Context::Modeler {
            perform action typeExtract {
                doc /* The modeler (or an agent with a shell) types sysml physical extract. */
            }
            perform action readOutcome {
                doc /* The reader sees which files were written and which IDs were reused, added and removed. */
            }
        }
        part cli : Cli {
            perform action extractModel : FnCli::Physical::ExtractPhysicalCommand {
                doc /* The command starts the extraction for the project folder. */
            }
            perform action printOutcome : FnCli::Commands::WrapInEnvelope {
                doc /* The command prints which files were written and the IDs that were reused, added and removed. */
            }
        }
        part sysmlPhysical : SysmlPhysical {
            perform action runExtraction : FnSysmlPhysical::Running::ExtractPhysicalModelToDisk {
                doc /* The physical tool starts the extraction for the project. */
            }
            perform action readSettings : FnSysmlPhysical::Settings::ReadPhysicalSettings {
                doc /* The tool reads the physical table of the manifest and stops with a message on a wrong value. */
            }
            perform action readSourceCode : FnSysmlPhysical::Extracting::ExtractSourceFacts {
                doc /* The tool reads the modules, entry points and calls between modules of the source files. */
            }
            perform action renderModelText : FnSysmlPhysical::Extracting::RenderPhysicalModel {
                doc /* The tool renders the model as SysML text in a stable order, with the code reference and symbol hash of each element. */
            }
            perform action matchIds : FnSysmlPhysical::Identity::MatchPhysicalIds {
                doc /* The tool matches each element of the new text with the old text, by code reference first and symbol hash second, and decides which IDs are reused. */
            }
            perform action provideLibrary : FnSysmlPhysical::Settings::ProvidePhysicalLibrary {
                doc /* The tool adds the library file that defines the code reference, so that the model can use it. */
            }
            perform action writeFiles : FnSysmlPhysical::Running::ExtractPhysicalModelToDisk {
                doc /* The tool writes the generated model, the library file and the ID file, and only those that changed. */
            }
        }
        part rustCore : RustCore {
            perform action reconcileIds : FnRustCore::Identity::ReconcileElementIds {
                doc /* The core reconciles the IDs of the generated file with the ID file and mints IDs for new elements. */
            }
        }
        first start then modeler.typeExtract;
        succession flow typedExtract of CommandArguments from modeler.typeExtract to cli.extractModel {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow askExtraction of PhysicalRequest from cli.extractModel to sysmlPhysical.runExtraction {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        first sysmlPhysical.runExtraction then sysmlPhysical.readSettings;
        first sysmlPhysical.readSettings then sysmlPhysical.readSourceCode;
        first sysmlPhysical.readSourceCode then sysmlPhysical.renderModelText;
        first sysmlPhysical.renderModelText then sysmlPhysical.matchIds;
        succession flow askIdMatch of CoreRequest from sysmlPhysical.matchIds to rustCore.reconcileIds {
            @Via { interfaceName = "physicalCoreCalls"; }
        }
        succession flow idsReconciled of CoreResult from rustCore.reconcileIds to sysmlPhysical.provideLibrary {
            @Via { interfaceName = "physicalCoreCalls"; }
        }
        first sysmlPhysical.provideLibrary then sysmlPhysical.writeFiles;
        succession flow extractionReport of PhysicalReport from sysmlPhysical.writeFiles to cli.printOutcome {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        succession flow printedOutcome of Envelope from cli.printOutcome to modeler.readOutcome {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        first modeler.readOutcome then done;
    }

    #OperationalActivity use case def RecordAllocationToCode {
        doc /* The modeler or an agent records which code realises a logical element, so that a change of that code can be traced back to it. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        actor aiAgent : AiAgent;
        perform action steps : RecordAllocationToCodeFlow;
    }
    #UserFlow action def RecordAllocationToCodeFlow {
        doc /* sysml physical allocate finds the logical element by name or ID and the code by path and symbol, adds the link to the allocation file and writes the file back in a stable order; repeating it changes nothing. */
        part modeler : Context::Modeler {
            perform action typeAllocate {
                doc /* The modeler types sysml physical allocate with an element and its code, or with a batch file. */
            }
            perform action readOutcome {
                doc /* The modeler reads what was allocated, unallocated or already there. */
            }
        }
        part cli : Cli {
            perform action allocateElement : FnCli::Physical::AllocatePhysicalCommand {
                doc /* The command starts the allocation with one element and one target, or with a batch file. */
            }
            perform action printOutcome : FnCli::Commands::WrapInEnvelope {
                doc /* The command prints what was allocated, unallocated or already there. */
            }
        }
        part sysmlPhysical : SysmlPhysical {
            perform action readAllocationFile : FnSysmlPhysical::Allocation::ReadAllocations {
                doc /* The tool reads the allocations that the file holds now. */
            }
            perform action recordAllocation : FnSysmlPhysical::Allocation::AllocateLogicalElement {
                doc /* The tool finds the element and the code and adds the allocation, or removes it when asked. */
            }
            perform action writeAllocationFile : FnSysmlPhysical::Allocation::WriteAllocations {
                doc /* The tool writes the allocation file back in a stable order, one record for each element. */
            }
        }
        part rustCore : RustCore {
            perform action findElementIds : FnRustCore::Identity::ReconcileElementIds {
                doc /* The core gives each element of the logical and the physical model its ID, so that the allocation survives renames and moves. */
            }
        }
        first start then modeler.typeAllocate;
        succession flow typedAllocate of CommandArguments from modeler.typeAllocate to cli.allocateElement {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow askAllocation of PhysicalRequest from cli.allocateElement to sysmlPhysical.readAllocationFile {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        succession flow askIds of CoreRequest from sysmlPhysical.readAllocationFile to rustCore.findElementIds {
            @Via { interfaceName = "physicalCoreCalls"; }
        }
        succession flow idsFound of CoreResult from rustCore.findElementIds to sysmlPhysical.recordAllocation {
            @Via { interfaceName = "physicalCoreCalls"; }
        }
        first sysmlPhysical.recordAllocation then sysmlPhysical.writeAllocationFile;
        succession flow allocationReport of PhysicalReport from sysmlPhysical.writeAllocationFile to cli.printOutcome {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        succession flow printedOutcome of Envelope from cli.printOutcome to modeler.readOutcome {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        first modeler.readOutcome then done;
    }

    #OperationalActivity use case def CheckArchitectureDriftInCi {
        doc /* The build pipeline of this repository fails a change when the architecture model no longer matches the code: a changed structure, a model with problems, a function or code without allocation, or a code dependency without an interface. */
        subject editor : SysMLEditor;
        actor ciPipeline : CiPipeline;
        perform action steps : CheckArchitectureDriftInCiFlow;
    }
    #UserFlow action def CheckArchitectureDriftInCiFlow {
        doc /* One job runs four checks in a row, and the first that fails ends the job and fails the change: the structural comparison with the committed physical model, the strict check of the logical model, the test that this check changed no file, and the physical drift check. When all pass, the same job goes on with the diagrams, the requirement texts and the planned work (CheckDiagramsAndPlansInCi). */
        attribute structureIsCurrent : Boolean;
        attribute modelIsClean : Boolean;
        attribute checkChangedNoFile : Boolean;
        attribute noDriftFound : Boolean;
        part buildRelease : BuildRelease {
            perform action startArchitectureJob : FnBuildRelease::Pipelines::CheckArchitectureInCi {
                doc /* The job of the continuous integration workflow starts after the build of the command line program. */
            }
            perform action testNoFileChanged : FnBuildRelease::Pipelines::CheckArchitectureInCi {
                doc /* The job asks git whether the check changed a file of the model, which happens when an element was added without running sysml check. */
            }
            perform action failTheChange : FnBuildRelease::Pipelines::CheckArchitectureInCi {
                doc /* The job stops, prints what is wrong or what to run to bring the model in step, and fails the change. */
            }
        }
        part cli : Cli {
            perform action compareStructure : FnCli::Physical::ExtractPhysicalCommand {
                doc /* sysml physical extract --check regenerates the physical model in memory and compares it with the committed one. */
            }
            perform action checkLogicalModel : FnCli::Checking::RunCheckCommand {
                doc /* sysml check --strict reads the model files of the architecture project and has the core list the problems of the logical model. */
            }
            perform action checkDrift : FnCli::Physical::CheckPhysicalCommand {
                doc /* sysml physical check compares the logical model, the allocations and the physical model. */
            }
        }
        part sysmlPhysical : SysmlPhysical {
            perform action regenerateInMemory : FnSysmlPhysical::Running::ExtractPhysicalModelToDisk {
                doc /* The tool extracts the code again and reports only structural differences; it writes nothing. */
            }
            perform action findDrift : FnCompositeCiAndPhysical::CheckDriftDetail {
                doc /* The tool reads the files of the project folder, lists functions without allocation (planned ones, status open, need none; a built one that is still open gets a warning), code that traces to no function and allocations to symbols that are gone, and lists code dependencies that no interface covers and interfaces that no dependency realises. */
            }
        }
        first start then buildRelease.startArchitectureJob;
        succession flow runExtractCheck of CommandArguments from buildRelease.startArchitectureJob to cli.compareStructure {
            @Via { interfaceName = "buildCommandLineInvocation"; }
        }
        succession flow askRegeneration of PhysicalRequest from cli.compareStructure to sysmlPhysical.regenerateInMemory {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        decide structureVerdict;
        first sysmlPhysical.regenerateInMemory then structureVerdict;
        first structureVerdict if not structureIsCurrent then buildRelease.failTheChange;
        first structureVerdict if structureIsCurrent then cli.checkLogicalModel;
        decide modelVerdict;
        first cli.checkLogicalModel then modelVerdict;
        first modelVerdict if not modelIsClean then buildRelease.failTheChange;
        first modelVerdict if modelIsClean then buildRelease.testNoFileChanged;
        decide fileVerdict;
        first buildRelease.testNoFileChanged then fileVerdict;
        first fileVerdict if not checkChangedNoFile then buildRelease.failTheChange;
        first fileVerdict if checkChangedNoFile then cli.checkDrift;
        succession flow askDriftCheck of PhysicalRequest from cli.checkDrift to sysmlPhysical.findDrift {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        decide driftVerdict;
        first sysmlPhysical.findDrift then driftVerdict;
        first driftVerdict if not noDriftFound then buildRelease.failTheChange;
        first driftVerdict if noDriftFound then done;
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
        message modelChecked of Envelope from cli to buildRelease;
        message runDriftCheck of CommandArguments from buildRelease to cli;
        message askDriftCheck of PhysicalRequest from cli to sysmlPhysical;
        message driftReport of PhysicalReport from sysmlPhysical to cli;
        message exitCodeOne of Envelope from cli to buildRelease;
    }

    #OperationalActivity use case def CheckDiagramsAndPlansInCi {
        doc /* After the drift checks the build pipeline of this repository fails a change whose listed diagrams, requirement texts or planned work are not in order. */
        subject editor : SysMLEditor;
        actor ciPipeline : CiPipeline;
        perform action steps : CheckDiagramsAndPlansInCiFlow;
    }
    #UserFlow action def CheckDiagramsAndPlansInCiFlow {
        doc /* The job that found no drift goes on with three checks, and the first that fails ends it and fails the change: the listed diagrams, the word-for-word comparison of the requirement texts with OpenSpec (h_verify), and, in a step of its own with the released sysml, the rules of planned work. */
        attribute diagramsAreFine : Boolean;
        attribute requirementsMatch : Boolean;
        attribute plansAreInOrder : Boolean;
        part buildRelease : BuildRelease {
            perform action goOnAfterDriftCheck : FnBuildRelease::Pipelines::CheckArchitectureInCi {
                doc /* The job found no drift between the model and the code and goes on (CheckArchitectureDriftInCi). */
            }
            perform action compareRequirementTexts : FnBuildRelease::Pipelines::CheckArchitectureInCi {
                doc /* The job runs h_verify, which reads the requirements of the model with sysml and compares their texts word for word with the OpenSpec specifications. */
            }
            perform action runPlanningCheckInCi : FnBuildRelease::Pipelines::RunPlanningCheckInCi {
                doc /* The next step of the job installs the release of sysml named in SYSML_VERSION, tests the planning script and starts it against the base of the change. */
            }
            perform action checkPlannedWork : FnBuildRelease::Planning::CheckPlannedWork {
                doc /* plan.py check reports each error of the rules of planned work with the line to correct. */
            }
            perform action failTheChange : FnBuildRelease::Pipelines::CheckArchitectureInCi {
                doc /* The job stops, prints what is wrong, and fails the change. */
            }
        }
        part cli : Cli {
            perform action checkDiagrams : FnCli::Diagrams::CheckDiagramListCommand {
                doc /* sysml diagrams check tests the listed diagrams against the model and the layout bar. */
            }
        }
        first start then buildRelease.goOnAfterDriftCheck;
        succession flow runDiagramCheck of CommandArguments from buildRelease.goOnAfterDriftCheck to cli.checkDiagrams {
            @Via { interfaceName = "buildCommandLineInvocation"; }
        }
        decide diagramVerdict;
        first cli.checkDiagrams then diagramVerdict;
        first diagramVerdict if not diagramsAreFine then buildRelease.failTheChange;
        first diagramVerdict if diagramsAreFine then buildRelease.compareRequirementTexts;
        decide requirementVerdict;
        first buildRelease.compareRequirementTexts then requirementVerdict;
        first requirementVerdict if not requirementsMatch then buildRelease.failTheChange;
        first requirementVerdict if requirementsMatch then buildRelease.runPlanningCheckInCi;
        first buildRelease.runPlanningCheckInCi then buildRelease.checkPlannedWork;
        decide planVerdict;
        first buildRelease.checkPlannedWork then planVerdict;
        first planVerdict if not plansAreInOrder then buildRelease.failTheChange;
        first planVerdict if plansAreInOrder then done;
        first buildRelease.failTheChange then done;
    }
}
package FnCompositeCiAndPhysical {
    private import Arch::*;
    private import DoDAF::*;
    doc /* Composite functions: a step of a flow that is told on a second level, with its own lanes and steps. */
    #SystemFunction action def CheckDriftDetail {
        doc /* The drift check of the physical tool, in its two parts: the run reads the files of the project folder, and the drift check compares the logical model, the allocations and the physical model, then the code dependencies and the interfaces. */
        part physicalRun : SysmlPhysicalStructure::PhysicalRun {
            perform action readFilesOfProject : FnSysmlPhysical::Running::CheckPhysicalProject {
                doc /* The tool reads the files of the project folder for the drift check. */
            }
        }
        part driftCheck : SysmlPhysicalStructure::DriftCheck {
            perform action findUnallocatedAndUntraced : FnSysmlPhysical::Drift::CheckPhysicalDrift {
                doc /* The tool lists functions without allocation, except planned ones (status open), warns about a planned function that already has code, and lists code that traces to no function and allocations to symbols that are gone. */
            }
            perform action findInterfaceGaps : FnSysmlPhysical::Drift::CheckArchitectureInterfaces {
                doc /* The tool lists code dependencies that no interface covers and interfaces that no dependency realises. */
            }
        }
        first start then physicalRun.readFilesOfProject;
        succession flow fileTexts of InnerPhysical::PhysicalFileTexts from physicalRun.readFilesOfProject to driftCheck.findUnallocatedAndUntraced {
            @Via { interfaceName = "physicalMappingCalls"; }
        }
        first driftCheck.findUnallocatedAndUntraced then driftCheck.findInterfaceGaps;
        first driftCheck.findInterfaceGaps then done;
    }
}

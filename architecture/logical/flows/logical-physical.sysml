/* User flow: logical to physical (extract, allocate, drift check in CI). */
package FlowLogicalPhysical {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: keep a physical model of the source code and detect drift from the logical model.
        Traced through crates/sysml-cli/src/physical_cmd.rs, crates/sysml-physical/src/run.rs (extract_to_disk, collect), extract/ (the Rust and TypeScript readers), allocate.rs and alloc.rs, check.rs (check), config.rs (the [physical] table of sysml.toml) and .github/workflows/ci.yml (job "Physical model of architecture/ is current and has no drift").
        extract reads the source tree named by source in the [physical] table (roots, include, exclude, depth) and writes physical/model.sysml, its library file and the element IDs into .sysml/ids.json, reusing an ID when a symbol moved or was renamed. allocate writes a reviewed allocation from a logical element (qualified name or e_ ID) to a physical element, path::symbol or folder glob into allocations.sysml; --remove deletes it. check parses the logical files, the physical files and the allocations and reports a logical function without allocation, code that traces to no logical element (untraced = error when configured) and an allocation to removed code; exit 1 on errors (--strict also on warnings). CI regenerates the physical model and fails when git shows a difference under architecture, then runs check.
        The agent tools sysml_physical_extract, sysml_physical_allocate and sysml_physical_check run the same functions (PhysicalRunner, tools performed by PhysicalToolHandlers); the language server is not involved. */

    #Capability use case def TraceCodeToLogicalModel {
        doc /* The modeler extracts the physical model, allocates logical elements to code, and CI detects drift. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        actor ci : CiPipeline;
        objective { doc /* Every logical function traces to code and every module traces to a function; CI fails otherwise. */ }
    }

    part def TraceCodeToLogicalModelFlow {
        doc /* Action flow and sequence view of TraceCodeToLogicalModel, in the order the commands run. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Logical to physical: extract, allocate, drift check in CI"; }

        part person : Modeler;
        part pipeline : CiPipeline;
        part files : WorkspaceFiles;
        part workflow : CiWorkflow { perform action stepRunChecks : RunCiChecks; }
        part frontEnd : CliFrontEnd {
            perform action stepRun : RunCommand;
            perform action stepRunCi : RunCommand;
        }
        part physical : SysMLEditorCli::PhysicalCommands {
            perform action stepExportCmd : SysMLEditorCli::'sysml physical extract';
            perform action stepAllocateCmd : SysMLEditorCli::'sysml physical allocate';
            perform action stepCiExtractCmd : SysMLEditorCli::'sysml physical extract';
            perform action stepCheckCmd : SysMLEditorCli::'sysml physical check';
        }
        part runner : PhysicalRunner {
            doc /* Reads the [physical] table of sysml.toml and runs the verb. */
            perform action stepRunExtract : RunPhysicalVerb;
            perform action stepRunAllocate : RunPhysicalVerb;
            perform action stepRunCiExtract : RunPhysicalVerb;
            perform action stepRunCheck : RunPhysicalVerb;
        }
        part extractor : PhysicalExtractor {
            perform action stepExtract : ExtractPhysical;
            perform action stepCiExtract : ExtractPhysical;
        }
        part allocator : AllocationManager { perform action stepAllocate : AllocateLogical; }
        part syntax : Parser { perform action stepParse : Parse; }
        part ids : ElementIds { perform action stepReconcile : ReconcileIds; }
        part drift : DriftChecker { perform action stepCheck : CheckDrift; }
        part envelope : CliEnvelope { perform action stepWrite : WriteEnvelope; }

        part cli : Cli { doc /* The sysml command line process; carries the invocation, file and physical ports. */ }
        part physicalModeler : PhysicalModeler { doc /* The sysml-physical crate; carries the invocation port. */ }

        interface ciCli : CliLink connect pipeline.shell to cli.invocation;
        interface cliPhysical : PhysicalLink connect cli.physical to physicalModeler.invocation;
        interface extractorFiles : FileLink connect extractor.files to files.store;
        interface allocatorFiles : FileLink connect allocator.files to files.store;
        interface cliFiles : FileLink connect cli.files to files.store;

        first frontEnd.stepRun then physical.stepExportCmd;
        first physical.stepExportCmd then runner.stepRunExtract;
        first runner.stepRunExtract then extractor.stepExtract;
        first extractor.stepExtract then physical.stepAllocateCmd;
        first physical.stepAllocateCmd then runner.stepRunAllocate;
        first runner.stepRunAllocate then allocator.stepAllocate;
        first allocator.stepAllocate then workflow.stepRunChecks;
        first workflow.stepRunChecks then frontEnd.stepRunCi;
        first frontEnd.stepRunCi then physical.stepCiExtractCmd;
        first physical.stepCiExtractCmd then runner.stepRunCiExtract;
        first runner.stepRunCiExtract then extractor.stepCiExtract;
        first extractor.stepCiExtract then physical.stepCheckCmd;
        first physical.stepCheckCmd then runner.stepRunCheck;
        first runner.stepRunCheck then syntax.stepParse;
        first syntax.stepParse then ids.stepReconcile;
        first ids.stepReconcile then drift.stepCheck;
        first drift.stepCheck then envelope.stepWrite;

        /* Sequence view. Wire names: sysml physical extract, files physical/model.sysml and .sysml/ids.json, sysml physical allocate with files allocations.sysml, ci.yml, git status --porcelain on architecture, sysml physical check, the JSON envelope and its exit code. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgExtractCommand of CliInvocation from person to frontEnd.stepRun;
        message msgExtractDispatch of CliInvocation from frontEnd.stepRun to physical.stepExportCmd;
        message msgExtractVerb of CliInvocation from physical.stepExportCmd to runner.stepRunExtract;
        message msgExtractRequest of ToolCall from runner.stepRunExtract to extractor.stepExtract;
        message msgSourceFiles of SourceCodeFile from files to extractor.stepExtract;
        message msgPhysicalModel of SysMLEditorFormats::PhysicalModelFile from extractor.stepExtract to files;
        message msgExtractedIds of SysMLEditorFormats::IdsJsonFile from extractor.stepExtract to files;
        message msgAllocateCommand of CliInvocation from person to physical.stepAllocateCmd;
        message msgAllocateVerb of CliInvocation from physical.stepAllocateCmd to runner.stepRunAllocate;
        message msgAllocateRequest of AllocationRequest from runner.stepRunAllocate to allocator.stepAllocate;
        message msgAllocationFile of SysMLEditorFormats::AllocationRecord from allocator.stepAllocate to files;
        message msgCiTrigger of WorkflowRun from pipeline to workflow.stepRunChecks;
        message msgCiExtract of CliInvocation from workflow.stepRunChecks to frontEnd.stepRunCi;
        message msgCiExtractDispatch of CliInvocation from frontEnd.stepRunCi to physical.stepCiExtractCmd;
        message msgCiExtractVerb of CliInvocation from physical.stepCiExtractCmd to runner.stepRunCiExtract;
        message msgCiExtractRequest of ToolCall from runner.stepRunCiExtract to extractor.stepCiExtract;
        message msgRegenerated of SysMLEditorFormats::PhysicalModelFile from extractor.stepCiExtract to files;
        message msgCheckCommand of CliInvocation from workflow.stepRunChecks to physical.stepCheckCmd;
        message msgCheckVerb of CliInvocation from physical.stepCheckCmd to runner.stepRunCheck;
        message msgLogicalFiles of SysMLEditorFormats::SysmlSourceFile from files to syntax.stepParse;
        message msgPhysicalFile of SysMLEditorFormats::PhysicalModelFile from files to syntax.stepParse;
        message msgReconcileTree of SyntaxTree from syntax.stepParse to ids.stepReconcile;
        message msgIdsRead of SysMLEditorFormats::IdsJsonFile from files to ids.stepReconcile;
        message msgModelIds of ModelSnapshot from ids.stepReconcile to drift.stepCheck;
        message msgAllocations of SysMLEditorFormats::AllocationRecord from files to drift.stepCheck;
        message msgDrift of Diagnostic from drift.stepCheck to envelope.stepWrite;
        message msgExitCode of SysMLEditorFormats::CliEnvelope from envelope.stepWrite to workflow.stepRunChecks;

        first msgExtractCommand then msgExtractDispatch;
        first msgExtractDispatch then msgExtractVerb;
        first msgExtractVerb then msgExtractRequest;
        first msgExtractRequest then msgSourceFiles;
        first msgSourceFiles then msgPhysicalModel;
        first msgPhysicalModel then msgExtractedIds;
        first msgExtractedIds then msgAllocateCommand;
        first msgAllocateCommand then msgAllocateVerb;
        first msgAllocateVerb then msgAllocateRequest;
        first msgAllocateRequest then msgAllocationFile;
        first msgAllocationFile then msgCiTrigger;
        first msgCiTrigger then msgCiExtract;
        first msgCiExtract then msgCiExtractDispatch;
        first msgCiExtractDispatch then msgCiExtractVerb;
        first msgCiExtractVerb then msgCiExtractRequest;
        first msgCiExtractRequest then msgRegenerated;
        first msgRegenerated then msgCheckCommand;
        first msgCheckCommand then msgCheckVerb;
        first msgCheckVerb then msgLogicalFiles;
        first msgLogicalFiles then msgPhysicalFile;
        first msgPhysicalFile then msgReconcileTree;
        first msgReconcileTree then msgIdsRead;
        first msgIdsRead then msgModelIds;
        first msgModelIds then msgAllocations;
        first msgAllocations then msgDrift;
        first msgDrift then msgExitCode;
    }
}

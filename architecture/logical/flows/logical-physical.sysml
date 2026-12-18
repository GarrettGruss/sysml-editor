/* User flow: logical to physical (extract, allocate, drift check in CI). Owner: B5. */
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
        The agent tools sysml_physical_extract, sysml_physical_allocate and sysml_physical_check run the same functions (PhysicalRunner, tool group McpPhysicalTools); the language server is not involved. */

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

        /* Sequence view. Wire names: sysml physical extract, files physical/model.sysml and .sysml/ids.json, sysml physical allocate with files allocations.sysml, ci.yml, git status --porcelain on architecture, sysml physical check, the JSON envelope and its exit code. */
        message msgExtractCommand of ToolCall from person to frontEnd.stepRun;
        message msgExtractVerb of ToolCall from physical.stepExportCmd to runner.stepRunExtract;
        message msgSourceFiles of SysmlText from files to extractor.stepExtract;
        message msgPhysicalModel of PhysicalModel from extractor.stepExtract to files;
        message msgAllocateVerb of ToolCall from physical.stepAllocateCmd to runner.stepRunAllocate;
        message msgAllocationFile of AllocationFile from allocator.stepAllocate to files;
        message msgCiTrigger of GitHubRequest from pipeline to workflow.stepRunChecks;
        message msgCiExtract of ToolCall from workflow.stepRunChecks to frontEnd.stepRunCi;
        message msgRegenerated of PhysicalModel from extractor.stepCiExtract to files;
        message msgCheckVerb of ToolCall from physical.stepCheckCmd to runner.stepRunCheck;
        message msgLogicalAndPhysical of SysmlText from files to syntax.stepParse;
        message msgAllocations of AllocationFile from files to drift.stepCheck;
        message msgDrift of Diagnostic from drift.stepCheck to envelope.stepWrite;
        message msgExitCode of ToolResult from envelope.stepWrite to workflow.stepRunChecks;
    }
}

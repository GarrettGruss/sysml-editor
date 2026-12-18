/* User flow: headless check in CI. */
package FlowHeadlessCheckCi {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: a CI job checks the models with the command line, without VS Code.
        Traced through .github/workflows/ci.yml (the job runs sysml validate on test/cli-validate, and sysml physical extract and check on architecture; the latter is flow FlowLogicalPhysical), crates/sysml-cli/src/main.rs, commands.rs (Command::Check), check_cmd.rs (run, analyse, render, save_sidecar_if_clean), headless.rs (load) and envelope.rs, and crates/sysml-core/src/check.rs.
        sysml check never contacts a language server: it loads the project from disk (sysml.toml scope and dependencies), parses, indexes and validates every file, optionally adds the DoDAF plan gaps (--dodaf), and prints the problems as text or as the JSON envelope (--format json). Exit code: 0 no errors, 1 errors (or warnings with --strict), 2 usage error, 3 I/O error, 4 live server error. It also reconciles the element IDs and writes the .sysml/ids.json sidecar when the model is clean. This repository's own ci.yml calls sysml validate in the CI job (a related verb that validates files against the standard library); a project that wants warnings to fail the build calls sysml check --strict. */

    #Capability use case def CheckInCi {
        doc /* A CI pipeline checks every model file and fails the build on problems. */
        subject editor : SysMLEditor;
        actor ci : CiPipeline;
        objective { doc /* A pass or fail by exit code, with the problems as text or JSON, from a plain checkout and the sysml binary. */ }
    }

    part def CheckInCiFlow {
        doc /* Action flow and sequence view of CheckInCi. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Headless check in CI"; }

        part pipeline : CiPipeline;
        part workflow : CiWorkflow {
            doc /* The GitHub Actions job (ci.yml). */
            perform action stepRunChecks : RunCiChecks;
        }
        part frontEnd : CliFrontEnd { perform action stepRun : RunCommand; }
        part backend : CliBackend {
            doc /* check always runs headless on the files on disk; it never looks for a live server. */
            perform action stepSelect : SelectBackend;
        }
        part inspect : SysMLEditorCli::InspectCommands {
            perform action stepCheck : SysMLEditorCli::'sysml check';
        }
        part manifest : ManifestLoader { perform action stepLoadProject : LoadProject; }
        part checker : ModelChecker {
            doc /* check.rs: parse, index, validate and the optional DoDAF plan gaps. */
            perform action stepCheckModel : CheckModel;
        }
        part ids : ElementIds { perform action stepReconcile : ReconcileIds; }
        part envelope : CliEnvelope { perform action stepWrite : WriteEnvelope; }
        part files : WorkspaceFiles;

        part cli : Cli { doc /* The sysml command line process; carries the invocation, file and physical ports. */ }

        interface ciCli : CliLink connect pipeline.shell to cli.invocation;
        interface cliFiles : FileLink connect cli.files to files.store;

        first workflow.stepRunChecks then frontEnd.stepRun;
        first frontEnd.stepRun then backend.stepSelect;
        first backend.stepSelect then inspect.stepCheck;
        first inspect.stepCheck then manifest.stepLoadProject;
        first manifest.stepLoadProject then checker.stepCheckModel;
        first checker.stepCheckModel then ids.stepReconcile;
        first ids.stepReconcile then envelope.stepWrite;

        /* Sequence view. Wire names: shell command sysml check --strict --format json, project files read from disk, .sysml/ids.json written, JSON envelope on stdout, exit code. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgTrigger of WorkflowRun from pipeline to workflow.stepRunChecks;
        message msgInvoke of CliInvocation from workflow.stepRunChecks to frontEnd.stepRun;
        message msgSelectBackend of CliInvocation from frontEnd.stepRun to backend.stepSelect;
        message msgDispatch of CliInvocation from backend.stepSelect to inspect.stepCheck;
        message msgReadManifest of SysMLEditorFormats::SysmlTomlFile from files to manifest.stepLoadProject;
        message msgReadFiles of SysMLEditorFormats::SysmlSourceFile from files to manifest.stepLoadProject;
        message msgProject of ModelSnapshot from manifest.stepLoadProject to checker.stepCheckModel;
        message msgReconcile of ModelSnapshot from checker.stepCheckModel to ids.stepReconcile;
        message msgIdsFile of SysMLEditorFormats::IdsJsonFile from ids.stepReconcile to files;
        message msgProblems of Diagnostic from checker.stepCheckModel to envelope.stepWrite;
        message msgOutcome of CommandOutcome from ids.stepReconcile to envelope.stepWrite;
        message msgEnvelope of SysMLEditorFormats::CliEnvelope from envelope.stepWrite to workflow.stepRunChecks;

        first msgTrigger then msgInvoke;
        first msgInvoke then msgSelectBackend;
        first msgSelectBackend then msgDispatch;
        first msgDispatch then msgReadManifest;
        first msgReadManifest then msgReadFiles;
        first msgReadFiles then msgProject;
        first msgProject then msgReconcile;
        first msgReconcile then msgIdsFile;
        first msgIdsFile then msgProblems;
        first msgProblems then msgOutcome;
        first msgOutcome then msgEnvelope;
    }
}

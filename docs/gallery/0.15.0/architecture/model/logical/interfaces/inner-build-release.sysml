package InnerBuildRelease {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces below BuildRelease: the GitHub workflows run the bundler, the parser parity gate and the installer test as programs, so these interfaces are realised when the workflows run, not by code dependencies. */

    item def ExtensionPackage {
        doc /* The extension as one file for one platform (a .vsix): the bundled scripts, pages, libraries and licences, and the sysml program of that platform. VS Code installs it. */
    }
    item def WebBundle {
        doc /* A bundled browser script of one page with its style sheet. */
    }
    item def ReleaseBinary {
        doc /* The sysml program built for one platform. */
    }
    item def BuildCommand {
        doc /* A call of a build script with its arguments: bundle, package one platform, generate a file or check a package. */
    }
    item def BuildOutput {
        doc /* What a build script leaves: bundles, packages for each platform, generated files and the verdict of a package check. */
    }
    item def GateRun {
        doc /* A request to compare the Rust parser with the reference parser, with the option to record the result. */
    }
    item def GateVerdict {
        doc /* The outcome of the parser parity gate: the measured agreement for each group of files and whether the gate passed. */
    }
    item def InstallerRun {
        doc /* A call of the installer test or of a check of the install scripts. */
    }
    item def InstallScript {
        doc /* The install script that is published with a release. */
    }
    item def InstallerVerdict {
        doc /* The outcome of the installer test: whether it installed, refused a tampered file and could run again. */
    }

    item def PlanningRun {
        doc /* A call of the planning script: list the open work, or check the rules of planned work, with the base revision of the pull request when there is one. */
    }
    item def PlanningVerdict {
        doc /* What the planning script prints: the open work by issue, or one line for each error of the planning rules, and the exit code that fails the job. */
    }

    port def PipelineBuildStepsPort {
        doc /* The calling end of PipelineBuildSteps: a workflow sends a build command and receives what the build leaves. */
        out item buildCommand : BuildCommand;
        in item buildOutput : BuildOutput;
    }
    interface def PipelineBuildSteps {
        doc /* The workflows run the bundler, the package script and the package check as steps of a job. */
        @Protocol;
        end caller : PipelineBuildStepsPort;
        end provider : ~PipelineBuildStepsPort;
        flow of BuildCommand from caller.buildCommand to provider.buildCommand;
        flow of BuildOutput from provider.buildOutput to caller.buildOutput;
    }

    port def PipelineParityRunsPort {
        doc /* The calling end of PipelineParityRuns: a workflow starts the gate and receives its verdict. */
        out item gateRun : GateRun;
        in item gateVerdict : GateVerdict;
    }
    interface def PipelineParityRuns {
        doc /* The continuous integration workflow runs the parser parity gate and fails the job when the gate fails. */
        @Protocol;
        end caller : PipelineParityRunsPort;
        end provider : ~PipelineParityRunsPort;
        flow of GateRun from caller.gateRun to provider.gateRun;
        flow of GateVerdict from provider.gateVerdict to caller.gateVerdict;
    }

    port def PipelineInstallerChecksPort {
        doc /* The calling end of PipelineInstallerChecks: a workflow runs the installer test and takes the install script for the release. */
        out item installerRun : InstallerRun;
        in item installerVerdict : InstallerVerdict;
        in item installScript : InstallScript;
    }
    interface def PipelineInstallerChecks {
        doc /* The workflows run the installer test and the shell check of the install scripts, and the release workflow publishes the install script with the other assets. */
        @Protocol;
        end caller : PipelineInstallerChecksPort;
        end provider : ~PipelineInstallerChecksPort;
        flow of InstallerRun from caller.installerRun to provider.installerRun;
        flow of InstallerVerdict from provider.installerVerdict to caller.installerVerdict;
        flow of InstallScript from provider.installScript to caller.installScript;
    }

    port def PipelinePlanningRunsPort {
        doc /* The calling end of PipelinePlanningRuns: a workflow runs the planning script and receives its lines and exit code. */
        out item planningRun : PlanningRun;
        in item planningVerdict : PlanningVerdict;
    }
    interface def PipelinePlanningRuns {
        doc /* The continuous integration workflow runs the planning check on the released sysml against the base of the pull request and fails the job when it reports an error; a person or an agent runs the same script for the list of open work. */
        @Protocol;
        end caller : PipelinePlanningRunsPort;
        end provider : ~PipelinePlanningRunsPort;
        flow of PlanningRun from caller.planningRun to provider.planningRun;
        flow of PlanningVerdict from provider.planningVerdict to caller.planningVerdict;
    }
}

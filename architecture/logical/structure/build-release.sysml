package BuildReleaseStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerBuildRelease::*;
    private import FnBuildRelease::*;
    doc /* The parts of BuildRelease: its leaf components, which own the code, and the component Release that groups the installer and the workflows. */

    #System #Subsystem part def BuildRelease {
        doc /* Builds, checks and releases the product: bundling the extension, the web pages and the bridge, packaging a build for each platform, the installer, the parser parity gate, and the CI, release and deploy-branch workflows on GitHub. */
        part bundling : Bundling;
        part release : Release;
        part parserGate : ParserGate;
        port toolContractReading : ToolContractReadingPort;
        port extensionBundle : ExtensionBundlePort;
        port diagramPageBundle : DiagramPageBundlePort;
        port requirementsPageBundle : RequirementsPageBundlePort;
        port previewPageBundle : PreviewPageBundlePort;
        port viewerPageBundle : ViewerPageBundlePort;
        port binaryBuild : BinaryBuildPort;
        port galleryPublishing : GalleryPublishingPort;
        port commandLineInvocation : CommandLineInvocationPort;
        port releaseInstallation : ~ReleaseInstallationPort;
        port extensionInstallation : ExtensionInstallationPort;
        port releaseDownload : ReleaseDownloadPort;
        port workflowHosting : ~WorkflowHostingPort;
        bind toolContractReading = bundling.toolContractReading;
        bind extensionBundle = bundling.extensionBundle;
        bind diagramPageBundle = bundling.diagramPageBundle;
        bind requirementsPageBundle = bundling.requirementsPageBundle;
        bind previewPageBundle = bundling.previewPageBundle;
        bind viewerPageBundle = bundling.viewerPageBundle;
        bind binaryBuild = release.binaryBuild;
        bind galleryPublishing = release.galleryPublishing;
        bind commandLineInvocation = release.commandLineInvocation;
        bind releaseInstallation = release.releaseInstallation;
        bind extensionInstallation = release.extensionInstallation;
        bind releaseDownload = release.releaseDownload;
        bind workflowHosting = release.workflowHosting;
        interface pipelineBuildSteps : PipelineBuildSteps connect release.pipelineBuildSteps to bundling.pipelineBuildSteps;
        interface pipelineParityRuns : PipelineParityRuns connect release.pipelineParityRuns to parserGate.pipelineParityRuns;
    }

    #Leaf part def Bundling {
        doc /* The bundler for the extension host, the bridge script and the web pages, the generated skill and manifest files, the viewer page bundler of the gallery, the platform package script and the package check, the development launcher and the workspace-wide build settings. */
        @Owns { glob = "esbuild.mjs"; }
        @Owns { glob = "scripts/{check-vsix,gallery-viewer,generate-manifest,generate-skills,package-targets}.ts"; }
        @Owns { glob = "scripts/dev.sh"; }
        @Owns { glob = "./Cargo.toml"; }
        @Owns { glob = "./rust-toolchain.toml"; }
        @Owns { glob = "./tsconfig.json"; }
        @Owns { glob = "./.vscodeignore"; }
        port toolContractReading : ToolContractReadingPort;
        port extensionBundle : ExtensionBundlePort;
        port diagramPageBundle : DiagramPageBundlePort;
        port requirementsPageBundle : RequirementsPageBundlePort;
        port previewPageBundle : PreviewPageBundlePort;
        port viewerPageBundle : ViewerPageBundlePort;
        port pipelineBuildSteps : ~PipelineBuildStepsPort;
        perform action bundleExtension : Packaging::BundleExtension;
        perform action bundleWebPages : Packaging::BundleWebPages;
        perform action copyBundledLibraries : Packaging::CopyBundledLibraries;
        perform action bundleViewerPage : Packaging::BundleViewerPage;
        perform action packagePlatformBuilds : Packaging::PackagePlatformBuilds;
        perform action checkPackageContents : Packaging::CheckPackageContents;
        perform action generateSkillBundle : Packaging::GenerateSkillBundle;
        perform action generateToolManifest : Packaging::GenerateToolManifest;
        perform action startDevelopmentHost : Packaging::StartDevelopmentHost;
    }

    #Component part def Release {
        doc /* Installing and releasing: the workflows that run on GitHub, the script that installs a release, and the planning script that the workflows run to check planned work. */
        part installer : Installer;
        part workflows : Workflows;
        part planningScript : PlanningScript;
        port binaryBuild : BinaryBuildPort;
        port galleryPublishing : GalleryPublishingPort;
        port commandLineInvocation : CommandLineInvocationPort;
        port releaseInstallation : ~ReleaseInstallationPort;
        port extensionInstallation : ExtensionInstallationPort;
        port releaseDownload : ReleaseDownloadPort;
        port workflowHosting : ~WorkflowHostingPort;
        port pipelineBuildSteps : PipelineBuildStepsPort;
        port pipelineParityRuns : PipelineParityRunsPort;
        bind binaryBuild = workflows.binaryBuild;
        bind galleryPublishing = workflows.galleryPublishing;
        bind commandLineInvocation = workflows.commandLineInvocation;
        bind releaseInstallation = installer.releaseInstallation;
        bind extensionInstallation = installer.extensionInstallation;
        bind releaseDownload = installer.releaseDownload;
        bind workflowHosting = workflows.workflowHosting;
        bind pipelineBuildSteps = workflows.pipelineBuildSteps;
        bind pipelineParityRuns = workflows.pipelineParityRuns;
        interface pipelineInstallerChecks : PipelineInstallerChecks connect workflows.pipelineInstallerChecks to installer.pipelineInstallerChecks;
        interface pipelinePlanningRuns : PipelinePlanningRuns connect workflows.pipelinePlanningRuns to planningScript.pipelinePlanningRuns;
    }

    #Leaf part def Installer {
        doc /* The install script that fetches a release, checks its checksums and sets up the binary and, when VS Code is present, the extension, and the script that tests it. */
        @Owns { glob = "scripts/{install,test-install}.sh"; }
        port pipelineInstallerChecks : ~PipelineInstallerChecksPort;
        port releaseInstallation : ~ReleaseInstallationPort;
        port extensionInstallation : ExtensionInstallationPort;
        port releaseDownload : ReleaseDownloadPort;
        perform action installRelease : Installing::InstallRelease;
        perform action testInstaller : Installing::TestInstaller;
    }

    #Leaf part def Workflows {
        doc /* The GitHub workflows: continuous integration on every pull request and push, the release that builds binaries, packages and publishes assets and the gallery, and the rule that only deploy branches go to main. */
        @Owns { glob = ".github/workflows/*.yml"; }
        port binaryBuild : BinaryBuildPort;
        port galleryPublishing : GalleryPublishingPort;
        port commandLineInvocation : CommandLineInvocationPort;
        port workflowHosting : ~WorkflowHostingPort;
        port pipelineBuildSteps : PipelineBuildStepsPort;
        port pipelineParityRuns : PipelineParityRunsPort;
        port pipelineInstallerChecks : PipelineInstallerChecksPort;
        port pipelinePlanningRuns : PipelinePlanningRunsPort;
        perform action runContinuousIntegration : Pipelines::RunContinuousIntegration;
        perform action checkArchitectureInCi : Pipelines::CheckArchitectureInCi;
        perform action runPlanningCheckInCi : Pipelines::RunPlanningCheckInCi;
        perform action gateParserParityInCi : Pipelines::GateParserParityInCi;
        perform action buildChangeForTests : Pipelines::BuildChangeForTests;
        perform action rejectRemovedCoreReferences : Pipelines::RejectRemovedCoreReferences;
        perform action packageVsixInCi : Pipelines::PackageVsixInCi;
        perform action checkInstallerInCi : Pipelines::CheckInstallerInCi;
        perform action buildPlatformBinaries : Pipelines::BuildPlatformBinaries;
        perform action signReleaseBinaries : Pipelines::SignReleaseBinaries;
        perform action checkReleaseVersion : Pipelines::CheckReleaseVersion;
        perform action packageReleaseAssets : Pipelines::PackageReleaseAssets;
        perform action publishRelease : Pipelines::PublishRelease;
        perform action publishGalleryPages : Pipelines::PublishGalleryPages;
        perform action enforceDeployBranchOnly : Pipelines::EnforceDeployBranchOnly;
    }

    #Leaf part def PlanningScript {
        doc /* The planning script plan.py and the library of planned work. The script lists the open requirements and scenarios by issue and the decision records that are proposed, and checks the rules of planned work on a temporary copy of the model with the released sysml. CI runs the check; a person or an agent runs the list. */
        @Owns { glob = "architecture/tools/plan.py"; }
        @Owns { glob = "architecture/planning/library.sysml"; }
        port pipelinePlanningRuns : ~PipelinePlanningRunsPort;
        perform action listOpenWork : Planning::ListOpenWork;
        perform action checkPlannedWork : Planning::CheckPlannedWork;
    }

    #Leaf part def ParserGate {
        doc /* Compares the Rust parser with the vendored ANTLR grammar as oracle on a corpus and holds the recorded result and the lists of allowed differences. */
        @Owns { glob = "tools/parser-reference/gate.ts"; }
        @Owns { glob = "tools/parser-reference/*.json"; }
        port pipelineParityRuns : ~PipelineParityRunsPort;
        perform action runParserParityGate : Parity::RunParserParityGate;
    }
}

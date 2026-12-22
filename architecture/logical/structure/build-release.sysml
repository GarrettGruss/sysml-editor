package BuildReleaseStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnBuildRelease::*;
    doc /* The parts of BuildRelease: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def BuildRelease {
        doc /* Builds, checks and releases the product: bundling the extension, the web pages and the bridge, packaging platform builds, the installer, the parser parity gate, and the CI, release and deploy-branch workflows on GitHub. */
        part build : Build;
        part release : Release;
        part gate : Gate;
        port toolContractCheck : ToolContractCheckPort;
        port extensionBundle : ExtensionBundlePort;
        port diagramPageBundle : DiagramPageBundlePort;
        port requirementsPageBundle : RequirementsPageBundlePort;
        port previewPageBundle : PreviewPageBundlePort;
        port viewerPageBundle : ViewerPageBundlePort;
        port binaryBuild : BinaryBuildPort;
        port galleryPublishing : GalleryPublishingPort;
        port releaseControls : ~ReleaseControlsPort;
        port githubBuildRelease : GitHubServicesPort;
    }

    #Component part def Build {
        doc /* Bundling and packaging. */
        part bundling : Bundling;
    }

    #Leaf part def Bundling {
        doc /* The bundler for the extension host, the bridge script and the web pages, the generated skill and manifest files, the platform package targets, the package checks, the dev launcher and the workspace-wide build settings. */
        @Owns { glob = "esbuild.mjs"; }
        @Owns { glob = "scripts/{check-vsix,generate-manifest,generate-skills,package-targets}.ts"; }
        @Owns { glob = "scripts/dev.sh"; }
        @Owns { glob = "./Cargo.toml"; }
        @Owns { glob = "./rust-toolchain.toml"; }
        @Owns { glob = "./tsconfig.json"; }
        @Owns { glob = "./.vscodeignore"; }
        perform action bundleExtension : Packaging::BundleExtension;
        perform action packagePlatformBuilds : Packaging::PackagePlatformBuilds;
        perform action checkPackageContents : Packaging::CheckPackageContents;
        perform action generateBuildFiles : Packaging::GenerateBuildFiles;
        perform action startDevelopmentHost : Packaging::StartDevelopmentHost;
    }

    #Component part def Release {
        doc /* Installing and releasing. */
        part installer : Installer;
        part workflows : Workflows;
    }

    #Leaf part def Installer {
        doc /* The install script that fetches a release and sets up the binary, the extension, the skills and the MCP registration, and its test. */
        @Owns { glob = "scripts/{install,test-install}.sh"; }
        perform action installRelease : Installing::InstallRelease;
        perform action testInstaller : Installing::TestInstaller;
    }

    #Leaf part def Workflows {
        doc /* The GitHub workflows: continuous integration on every pull request and push, the release that builds binaries and publishes assets and the gallery, and the rule that only deploy branches go to main. */
        @Owns { glob = ".github/workflows/*.yml"; }
        perform action runContinuousIntegration : Pipelines::RunContinuousIntegration;
        perform action publishRelease : Pipelines::PublishRelease;
        perform action enforceDeployBranchOnly : Pipelines::EnforceDeployBranchOnly;
    }

    #Component part def Gate {
        doc /* The parser parity gate. */
        part parserGate : ParserGate;
    }

    #Leaf part def ParserGate {
        doc /* Compares the Rust parser with the vendored ANTLR grammar as oracle on a corpus and holds the recorded result and allow lists. */
        @Owns { glob = "tools/parser-reference/gate.ts"; }
        @Owns { glob = "tools/parser-reference/*.json"; }
        perform action runParserParityGate : Parity::RunParserParityGate;
    }
}

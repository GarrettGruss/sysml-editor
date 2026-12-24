package FnBuildRelease {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import InnerBuildRelease::*;
    doc /* The functions of BuildRelease, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Packaging {
        doc /* Functions of Bundling: turning the sources into the files that VS Code installs. */
        #SystemFunction action def BundleExtension {
            doc /* Bundle the extension host as one script, with VS Code left out, and the MCP bridge as a second script. */
            @Code { glob = "esbuild.mjs"; }
            out item extensionPackage : ExtensionPackage;
        }
        #SystemFunction action def BundleWebPages {
            doc /* Bundle each web page (diagram, requirements, search, properties and Markdown preview) into one browser script and one style sheet that run under a strict content security policy. */
            @Code { glob = "esbuild.mjs"; }
            out item webBundle : WebBundle;
        }
        #SystemFunction action def CopyBundledLibraries {
            doc /* Copy the standard library with its licence, the requirements document annotations, the agent skills and the libraries of the resources folder (DoDAF and NASA SE) next to the bundles. */
            @Code { glob = "esbuild.mjs"; }
        }
        #SystemFunction action def BundleViewerPage {
            doc /* Bundle the read-only viewer page with the diagram page's style into the folder of a gallery version, where it is kept and never rebuilt. */
            @Code { glob = "scripts/gallery-viewer.ts"; }
            out item webBundle : WebBundle;
        }
        #SystemFunction action def PackagePlatformBuilds {
            doc /* Build the bundles unless told not to, then package one extension for each platform, each with the sysml binary of that platform. */
            @Code { glob = "scripts/package-targets.ts"; }
            in item releaseBinary : ReleaseBinary;
            out item extensionPackage : ExtensionPackage;
        }
        #SystemFunction action def CheckPackageContents {
            doc /* Check that an extension package holds the files it must (the scripts, pages, libraries and licences) and exactly one server binary, and none of the sources, tests or fixtures. */
            @Code { glob = "scripts/check-vsix.ts"; }
            in item extensionPackage : ExtensionPackage;
        }
        #SystemFunction action def GenerateSkillBundle {
            doc /* Collect the agent skill files into one generated source file, from which the hosted MCP server offers them as prompts. */
            @Code { glob = "scripts/generate-skills.ts"; }
        }
        #SystemFunction action def GenerateToolManifest {
            doc /* Write the language model tool section of package.json from the published tool contract, so the two cannot differ. */
            @Code { glob = "scripts/generate-manifest.ts"; }
            in item toolContract : ToolContract;
        }
        #SystemFunction action def StartDevelopmentHost {
            doc /* Build the extension and the binary and open a development VS Code window on a model folder, with the SysML log optionally followed in the terminal. */
            @Code { glob = "scripts/dev.sh"; }
        }
    }

    package Installing {
        doc /* Functions of Installer: getting a release onto a machine. */
        #SystemFunction action def InstallRelease {
            doc /* Download the binary of a release for this machine, check its checksum, put it in place without breaking an installed one, and install the extension when VS Code is present. A download that stands still is dropped, tried again and then ends with a message that names the address. */
            @Code { glob = "scripts/install.sh"; }
            in item releaseBinary : ReleaseBinary;
        }
        #SystemFunction action def TestInstaller {
            doc /* Run the installer against fake release files in a clean home to check versions, checksums, replacement of an installed binary and the extension step. */
            @Code { glob = "scripts/test-install.sh"; }
            out item installerVerdict : InstallerVerdict;
        }
    }

    package Pipelines {
        doc /* Functions of Workflows: what GitHub runs on a change and on a release. */
        #SystemFunction action def RunContinuousIntegration {
            doc /* Check every pull request and every push to main or a deploy branch with format, lint, type check, Rust tests on Linux and Windows, unit, page and integration tests; a newer push to a pull request cancels the run of the older commit. */
            @Code { glob = ".github/workflows/ci.yml"; }
        }
        #SystemFunction action def CheckArchitectureInCi {
            doc /* Fail a change when the architecture model is not current: compare its physical part with the code, check it strictly, require that checking changes no file, run the physical check and check its listed diagrams. It also installs the release of `sysml` named in architecture/planning/SYSML_VERSION into a folder of its own, runs the unit tests of the planning script and fails the change when `plan.py check` reports an error against the base of the pull request. */
            @Code { glob = ".github/workflows/ci.yml"; }
        }
        #SystemFunction action def GateParserParityInCi {
            doc /* Run the parser parity gate on every change and fail the job when the Rust parser disagrees with the reference parser. */
            @Code { glob = ".github/workflows/ci.yml"; }
            out item gateRun : GateRun;
            in item gateVerdict : GateVerdict;
        }
        #SystemFunction action def BuildChangeForTests {
            doc /* Type check and build the bundles once for a change, package them with a debug binary and keep the package for the integration jobs. */
            @Code { glob = ".github/workflows/ci.yml"; }
            out item buildCommand : BuildCommand;
            in item buildOutput : BuildOutput;
        }
        #SystemFunction action def RejectRemovedCoreReferences {
            doc /* Fail a change that mentions source folders or names of the TypeScript core that was removed, outside the places that record its removal. */
            @Code { glob = ".github/workflows/ci.yml"; }
        }
        #SystemFunction action def PackageVsixInCi {
            doc /* Build the static Linux binary, package the Linux x64 extension and check that it holds the binary and that the binary reports the version of package.json. */
            @Code { glob = ".github/workflows/ci.yml"; }
            out item buildCommand : BuildCommand;
            in item buildOutput : BuildOutput;
        }
        #SystemFunction action def CheckInstallerInCi {
            doc /* Run the installer test and the shell check of the install scripts on every change. */
            @Code { glob = ".github/workflows/ci.yml"; }
            out item installerRun : InstallerRun;
            in item installerVerdict : InstallerVerdict;
        }
        #SystemFunction action def BuildPlatformBinaries {
            doc /* Build the sysml binary natively for each of the six platforms (static for Linux) and check that it reports the version of the tag. */
            @Code { glob = ".github/workflows/release.yml"; }
            in item releaseBinary : ReleaseBinary;
        }
        #SystemFunction action def SignReleaseBinaries {
            doc /* Sign the macOS and Windows binaries when the signing secrets are set, and only warn that the binary is unsigned when they are not. */
            @Code { glob = ".github/workflows/release.yml"; }
        }
        #SystemFunction action def CheckReleaseVersion {
            doc /* Check that the tag, or package.json on a dry run, matches the version in package.json before anything is packaged. */
            @Code { glob = ".github/workflows/release.yml"; }
        }
        #SystemFunction action def PackageReleaseAssets {
            doc /* Type check, test and build once more, package the extension for each platform, test the installer against the staged binaries and collect the files and their checksums, refusing missing platforms and duplicate names. */
            @Code { glob = ".github/workflows/release.yml"; }
            in item releaseBinary : ReleaseBinary;
            out item buildCommand : BuildCommand;
            in item buildOutput : BuildOutput;
            out item installerRun : InstallerRun;
            in item installScript : InstallScript;
        }
        #SystemFunction action def PublishRelease {
            doc /* Create the GitHub release with the packages, binaries, checksums and install script when a version tag is pushed; a manual dry run only keeps the files as workflow artifacts. */
            @Code { glob = ".github/workflows/release.yml"; }
        }
        #SystemFunction action def PublishGalleryPages {
            doc /* Build the gallery site from the committed gallery folder when a version tag is pushed and deploy it to GitHub Pages; do nothing when the folder is empty. */
            @Code { glob = ".github/workflows/release.yml"; }
            out item galleryRequest : GalleryRequest;
            in item galleryPages : GalleryPages;
        }
        #SystemFunction action def EnforceDeployBranchOnly {
            doc /* Refuse a pull request to main that does not come from a deploy branch. */
            @Code { glob = ".github/workflows/deploy-branch-only.yml"; }
        }
    }

    package Parity {
        doc /* Functions of ParserGate: the check that the Rust parser accepts the same language as the reference parser. */
        #SystemFunction action def RunParserParityGate {
            doc /* Parse a corpus of SysML and KerML files with both parsers and fail when the Rust parser rejects what the reference accepts, accepts what it rejects, builds a different element tree beyond the recorded allowances, or is too slow; optionally record the result. */
            @Code { glob = "tools/parser-reference/gate.ts"; }
            in item gateRun : GateRun;
            out item gateVerdict : GateVerdict;
        }
    }
}

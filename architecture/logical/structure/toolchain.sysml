/* Structure of the BuildToolchain: level 3 subcomponents, ports and their code. */
package StructureToolchain {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of BuildToolchain and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- Bundler ---- */
    #System part def ExtensionBundler {
        doc /* Bundles the extension host, the parse worker, the MCP bridge and the webviews with esbuild and copies the Rust binary next to them.
            Code: esbuild.mjs. */
        perform action bundle : BundleExtension;
    }
    #System part def SourceGenerators {
        doc /* Generates the DFA snapshot of the TypeScript parser, the skills bundle and the package manifest contributions.
            Code: scripts/{generate-dfa-snapshot,generate-skills,generate-manifest}.ts; scripts/dfa-training/{build-snippets,measure,snippets}.ts. */
        perform action generate : GenerateSources;
    }
    #System part def CliPackager {
        doc /* Builds the Node installer package of the command line that installs the agent skills.
            Code: cli/**. */
        perform action packageCli : BuildCliPackage;
    }
    #System part def TargetPackager {
        doc /* Packages one VSIX per VS Code target, each holding exactly one sysml binary.
            Code: scripts/package-targets.ts. */
        perform action packageTargets : PackageTargets;
    }

    /* ---- TestSuites ---- */
    #System part def UnitTests {
        doc /* Vitest unit tests of the TypeScript modules, run on Node 22.
            Code: the .test.ts files beside the TypeScript sources. */
        perform action unit : RunUnitTests;
    }
    #System part def CargoTests {
        doc /* Cargo tests of the four crates: unit tests in each module and the tests folders.
            Code: the tests folder of each crate and the tests modules in the crate sources. */
        perform action cargo : RunCargoTests;
    }
    #System part def IntegrationTests {
        doc /* VS Code integration tests with test-electron against the built extension.
            Code: test/integration/**. */
        perform action integration : RunIntegrationTests;
    }
    #System part def AcceptanceHarness {
        doc /* The acceptance harness: launches the editor host, runs a case with builder agents and grades the result into the gallery scores.
            Code: test/acceptance/**. */
        perform action acceptance : GradeAcceptanceCase;
    }

    /* ---- ParserGate ---- */
    #System part def TsParserGate {
        doc /* Compares the TypeScript parser with the vendored ANTLR grammar and the official example models, with the DFA snapshot check.
            Code: scripts/{parser-gate,check-dfa-snapshot,reference-dump,parser-bench}.ts. */
        perform action gate : GateParser;
    }
    #System part def RustParserGate {
        doc /* Compares the Rust parser with the TypeScript parser over the same models, with recorded gaps and an allow list.
            Code: scripts/parser-gate-rust.ts. */
        perform action gateRust : GateRustParser;
        port cli : CliPort;
    }
    #System part def CoreComparison {
        doc /* The nightly report of differences between the Rust core and the TypeScript core over the fixture corpus, and the dump scripts that feed it.
            Code: scripts/{compare-cores,compare-diagnostics,dump-element-tree,dump-plan-edits,dump-rename-edits,dump-tool-results}.ts; scripts/plan-corpus/{behavior,ctx,diagrams,packages,requirements,structural}.ts. */
        perform action compare : ReportCoreDifferences;
        port cli : CliPort;
    }

    /* ---- CiWorkflow ---- */
    #System part def PullRequestChecks {
        doc /* The CI workflow on pull requests and pushes: format, clippy, cargo tests, Windows tests, parser parity, installer test, type check, build, package and VSIX check.
            Code: .github/workflows/ci.yml. */
        perform action checks : RunCiChecks;
        port github : GitHubPort;
        port cli : CliPort;
    }
    #System part def DeployBranchGuard {
        doc /* Fails a pull request that targets main from anything but a deploy branch.
            Code: .github/workflows/deploy-branch-only.yml. */
        perform action guard : GuardDeployBranch;
        port github : GitHubPort;
    }
    #System part def NightlyCompare {
        doc /* The scheduled workflow that runs the core comparison and publishes its report as the job summary.
            Code: .github/workflows/nightly-compare.yml. */
        perform action nightly : RunNightlyCompare;
        port github : GitHubPort;
    }

    /* ---- ReleaseWorkflow ---- */
    #System part def ReleaseBuild {
        doc /* The release workflow on a version tag: builds the platform binaries, then type checks, tests, packages and checks the VSIX and creates the GitHub release.
            Code: .github/workflows/release.yml. */
        perform action release : PublishRelease;
        port github : GitHubPort;
    }
    #System part def VsixChecker {
        doc /* Inspects the packaged VSIX: required files present, source and test material absent.
            Code: scripts/check-vsix.ts. */
        perform action checkVsix : CheckVsix;
    }
    #System part def Installer {
        doc /* The shell installer that downloads and verifies the release binary, and its test.
            Code: scripts/{install.sh,test-install.sh}. */
        perform action install : InstallBinary;
    }

    /* ---- GalleryPublisher ---- */
    #System part def GalleryBuilder {
        doc /* Builds the static gallery site from the curated acceptance runs and deploys it to GitHub Pages in the release workflow.
            Code: scripts/{gallery-build,gallery-lib}.ts. */
        perform action gallery : BuildGallery;
        port github : GitHubPort;
    }
    #System part def GalleryAdder {
        doc /* Copies a curated acceptance run into the gallery folder and refuses a document without SVG images or with unresolved image links.
            Code: scripts/gallery-add.ts. */
        perform action add : AddGalleryRun;
    }

}

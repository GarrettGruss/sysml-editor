package FnBuildRelease {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of BuildRelease, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Packaging {
        doc /* Functions of Bundling about packaging. */
        #SystemFunction action def BundleExtension {
            doc /* Bundle the extension host as one script, the bridge script and every web page. */
        }
        #SystemFunction action def PackagePlatformBuilds {
            doc /* Package one extension build per platform with the matching binary. */
        }
        #SystemFunction action def CheckPackageContents {
            doc /* Check that a package holds the files it must and no more. */
        }
        #SystemFunction action def GenerateBuildFiles {
            doc /* Generate the skill bundle and the manifest the build needs. */
        }
        #SystemFunction action def StartDevelopmentHost {
            doc /* Start a development window with a freshly built binary. */
        }
    }

    package Installing {
        doc /* Functions of Installer about installing. */
        #SystemFunction action def InstallRelease {
            doc /* Download a release and install the binary, the extension, the skills and the MCP registration. */
        }
        #SystemFunction action def TestInstaller {
            doc /* Run the installer against a local release in a clean home. */
        }
    }

    package Pipelines {
        doc /* Functions of Workflows about pipelines. */
        #SystemFunction action def RunContinuousIntegration {
            doc /* Build, test and gate every change on the supported platforms. */
        }
        #SystemFunction action def PublishRelease {
            doc /* Build per-platform binaries and packages, publish release assets and update the gallery. */
        }
        #SystemFunction action def EnforceDeployBranchOnly {
            doc /* Refuse a pull request to main that does not come from a deploy branch. */
        }
    }

    package Parity {
        doc /* Functions of ParserGate about parity. */
        #SystemFunction action def RunParserParityGate {
            doc /* Parse the corpus with both parsers and fail when they disagree beyond the recorded allowances. */
        }
    }
}

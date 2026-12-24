package FlowReleaseAndGallery {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    private import InterfacesL1::*;
    private import InnerBuildRelease::*;
    private import Context::*;
    private import SystemStructure::*;
    private import CliStructure::Cli;
    private import LanguageServerStructure::LanguageServer;
    private import ExtensionHostStructure::ExtensionHost;
    private import MarkdownPreviewStructure::MarkdownPreview;
    private import BuildReleaseStructure::BuildRelease;
    private import BuildReleaseStructure::Bundling;
    private import BuildReleaseStructure::Workflows;
    private import BuildReleaseStructure::Installer;
    private import WebViewerStructure::WebViewer;
    private import DiagramWebviewStructure::DiagramWebview;
    doc /* The flows of the release and of the gallery: the rule for the deploy pull request, a version going from tag to published release, the gallery site built on the same tag, a curated case added to the gallery, and a reader browsing a case in the web viewer. */

    #OperationalActivity use case def MergeDeployPullRequest {
        doc /* The maintainer proposes the work of a version to main; only a pull request from a deploy branch may be merged. */
        subject editor : SysMLEditor;
        actor maintainer : Maintainer;
        perform action steps : MergeDeployPullRequestFlow;
    }
    #UserFlow action def MergeDeployPullRequestFlow {
        doc /* Opening or changing a pull request into main starts the workflow deploy-branch-only, which passes only when the branch is named deploy/...; a pass lets the maintainer merge it (agents never merge into main), a failure blocks the merge. */
        attribute branchIsDeploy : Boolean;
        part maintainer : Context::Maintainer {
            perform action openPullRequest {
                doc /* The maintainer opens the pull request of the deploy branch into main. */
            }
            perform action mergePullRequest {
                doc /* The check has passed, so the merge button is open: the maintainer merges the pull request into main. Only a person merges; agents never do. */
            }
        }
        part gitHub : Context::GitHub {
            perform action startCheck {
                doc /* GitHub starts the workflow deploy-branch-only for the pull request. */
            }
        }
        part workflows : Workflows {
            perform action checkBranchName : FnBuildRelease::Pipelines::EnforceDeployBranchOnly {
                doc /* The workflow reads the name of the head branch of the pull request. */
            }
            perform action blockMerge : FnBuildRelease::Pipelines::EnforceDeployBranchOnly {
                doc /* The workflow prints that pull requests into main must come from a deploy branch, and fails; the required status check keeps the merge closed. */
            }
        }
        first start then maintainer.openPullRequest;
        succession flow requestCheck of ContextInterfaces::ReleaseRequest from maintainer.openPullRequest to gitHub.startCheck {
            @Via { interfaceName = "releaseTrigger"; }
        }
        succession flow runWorkflow of ContextInterfaces::WorkflowRun from gitHub.startCheck to workflows.checkBranchName {
            @Via { interfaceName = "workflowHosting"; }
        }
        decide branchCheck;
        first workflows.checkBranchName then branchCheck;
        first branchCheck if branchIsDeploy then maintainer.mergePullRequest;
        first branchCheck if not branchIsDeploy then workflows.blockMerge;
        first maintainer.mergePullRequest then done;
        first workflows.blockMerge then done;
    }

    #OperationalActivity use case def ReleaseVersion {
        doc /* The maintainer tags a version; GitHub builds the program for six platforms, packages the extension for each, checks the installer and creates the release. */
        subject editor : SysMLEditor;
        actor maintainer : Maintainer;
        perform action steps : ReleaseVersionFlow;
    }
    #UserFlow action def ReleaseVersionFlow {
        doc /* After the deploy pull request is merged, the maintainer pushes the tag v... The release workflow first builds and signs the binaries (the job binaries); only then does the job release check the tag against package.json, bundle and package the extension for each platform, test the installer and create the GitHub release. A manual run of the workflow does the same but keeps the files and creates no release. The gallery site is built by a third job of the same workflow (PublishGallerySite). */
        attribute versionMatchesTag : Boolean;
        attribute installerPassed : Boolean;
        part maintainer : Context::Maintainer {
            perform action pushTag {
                doc /* The maintainer pushes the version tag of the merged commit. */
            }
        }
        part gitHub : Context::GitHub {
            perform action startReleaseWorkflow {
                doc /* GitHub starts the release workflow for the tag. */
            }
        }
        part workflows : Workflows {
            perform action buildBinaries : FnBuildRelease::Pipelines::BuildPlatformBinaries {
                doc /* The job binaries builds the sysml program natively on each of six platforms and checks that it reports the version of the tag. */
            }
            perform action signBinaries : FnBuildRelease::Pipelines::SignReleaseBinaries {
                doc /* The macOS and Windows binaries are signed when the signing secrets are set; without them the workflow only warns that they are unsigned. */
            }
            perform action checkVersion : FnBuildRelease::Pipelines::CheckReleaseVersion {
                doc /* The job release checks that the tag matches the version in package.json, before anything is packaged. */
            }
            perform action stopRelease : FnBuildRelease::Pipelines::CheckReleaseVersion {
                doc /* The tag and the package version differ, or the installer test failed: the job fails and nothing is published. */
            }
            perform action stageAndTest : FnBuildRelease::Pipelines::PackageReleaseAssets {
                doc /* The job stages the packages and binaries it has built and runs the installer test against them, before any release exists. */
            }
            perform action createRelease : FnBuildRelease::Pipelines::PublishRelease {
                doc /* The job collects the packages, binaries, install script and checksums, and creates the GitHub release for the tag. */
            }
        }
        part bundling : Bundling {
            perform action bundleTheExtension : FnBuildRelease::Packaging::BundleExtension {
                doc /* The bundler turns the extension host and the bridge into scripts and each page into one script and one style sheet for a strict content security policy (the bundling of the web pages, BundleWebPages, is part of this step). */
            }
            perform action packageEachPlatform : FnBuildRelease::Packaging::PackagePlatformBuilds {
                doc /* The packager builds one extension file for each platform, each with the program of that platform. */
            }
            perform action checkEachPackage : FnBuildRelease::Packaging::CheckPackageContents {
                doc /* Each package must hold the scripts, pages, libraries and licences, exactly one program, and no sources or tests. */
            }
        }
        part installer : Installer {
            perform action testInstallScript : FnBuildRelease::Installing::TestInstaller {
                doc /* The installer is run against the staged files in a clean home: it installs, refuses a tampered file, can run again, and gives up with a message that names the address when a download stands still. */
            }
        }
        first start then maintainer.pushTag;
        succession flow tagPushed of ContextInterfaces::ReleaseRequest from maintainer.pushTag to gitHub.startReleaseWorkflow {
            @Via { interfaceName = "releaseTrigger"; }
        }
        succession flow runWorkflow of ContextInterfaces::WorkflowRun from gitHub.startReleaseWorkflow to workflows.buildBinaries {
            @Via { interfaceName = "workflowHosting"; }
        }
        first workflows.buildBinaries then workflows.signBinaries;
        first workflows.signBinaries then workflows.checkVersion;
        decide versionCheck;
        first workflows.checkVersion then versionCheck;
        first versionCheck if versionMatchesTag then bundling.bundleTheExtension;
        first versionCheck if not versionMatchesTag then workflows.stopRelease;
        flow runBuild of BuildCommand from workflows.checkVersion to bundling.bundleTheExtension {
            @Via { interfaceName = "pipelineBuildSteps"; }
        }
        first bundling.bundleTheExtension then bundling.packageEachPlatform;
        first bundling.packageEachPlatform then bundling.checkEachPackage;
        succession flow packagesChecked of BuildOutput from bundling.checkEachPackage to workflows.stageAndTest {
            @Via { interfaceName = "pipelineBuildSteps"; }
        }
        succession flow installerRun of InstallerRun from workflows.stageAndTest to installer.testInstallScript {
            @Via { interfaceName = "pipelineInstallerChecks"; }
        }
        decide installerCheck;
        first installer.testInstallScript then installerCheck;
        first installerCheck if installerPassed then workflows.createRelease;
        first installerCheck if not installerPassed then workflows.stopRelease;
        flow installerVerdict of InstallerVerdict from installer.testInstallScript to workflows.createRelease {
            @Via { interfaceName = "pipelineInstallerChecks"; }
        }
        first workflows.createRelease then done;
        first workflows.stopRelease then done;
    }

    #OperationalActivity use case def PublishGallerySite {
        doc /* The gallery of acceptance runs is built and published to GitHub Pages when a version is tagged. */
        subject editor : SysMLEditor;
        actor maintainer : Maintainer;
        perform action steps : PublishGallerySiteFlow;
    }
    #UserFlow action def PublishGallerySiteFlow {
        doc /* The gallery job starts with the tag at the same time as the release job and does not wait for it. It builds the site from the committed gallery folder; when the folder is empty it does nothing, else it uploads the site and deploys it to GitHub Pages, which then serves it. */
        attribute siteWasBuilt : Boolean;
        part gitHub : Context::GitHub {
            perform action startGalleryJob {
                doc /* GitHub starts the gallery job of the release workflow for the tag. */
            }
            perform action servePages {
                doc /* GitHub Pages serves the site at the address of the repository. */
            }
        }
        part workflows : Workflows {
            perform action runGalleryJob : FnBuildRelease::Pipelines::PublishGalleryPages {
                doc /* The job runs the site builder of the gallery. */
            }
            perform action deployToPages : FnBuildRelease::Pipelines::PublishGalleryPages {
                doc /* The job configures Pages, uploads the built site and deploys it. */
            }
        }
        part webViewer : WebViewer {
            perform action buildSite : FnWebViewer::Build::BuildGallery {
                doc /* The builder writes the page of each case with its report, downloads and viewer link, an index and the score trend, and copies the viewer of each version as it is. */
            }
        }
        first start then gitHub.startGalleryJob;
        succession flow runWorkflow of ContextInterfaces::WorkflowRun from gitHub.startGalleryJob to workflows.runGalleryJob {
            @Via { interfaceName = "workflowHosting"; }
        }
        succession flow galleryRequest of GalleryRequest from workflows.runGalleryJob to webViewer.buildSite {
            @Via { interfaceName = "galleryPublishing"; }
        }
        decide siteCheck;
        first webViewer.buildSite then siteCheck;
        first siteCheck if siteWasBuilt then workflows.deployToPages;
        first siteCheck if not siteWasBuilt then done;
        flow galleryPages of GalleryPages from webViewer.buildSite to workflows.deployToPages {
            @Via { interfaceName = "galleryPublishing"; }
        }
        succession flow publishedSite of ContextInterfaces::GallerySite from workflows.deployToPages to gitHub.servePages {
            @Via { interfaceName = "workflowHosting"; }
        }
        first gitHub.servePages then done;
    }

    #OperationalActivity use case def PublishCaseToGallery {
        doc /* The maintainer adds a curated acceptance run to the gallery of a version, with the data the web viewer needs to draw its diagrams. */
        subject editor : SysMLEditor;
        actor maintainer : Maintainer;
        perform action steps : PublishCaseToGalleryFlow;
    }
    #UserFlow action def PublishCaseToGalleryFlow {
        doc /* Two scripts run one after the other. gallery-add first checks the run, and stops without copying anything when the document has no pictures or links to missing pictures; only a complete run is copied into the gallery. viewer-data then makes the files the viewer reads: the sysml program lists the model, each diagram is resolved with the editor's own code, and the levels a reader can open are worked out. */
        attribute documentIsComplete : Boolean;
        part maintainer : Context::Maintainer {
            perform action runGalleryAdd {
                doc /* The maintainer runs gallery-add with the version, the case name, the run folder and the report. */
            }
            perform action runViewerData {
                doc /* The maintainer then runs viewer-data for the same run and case. */
            }
        }
        part webViewer : WebViewer {
            perform action checkCase : FnWebViewer::Build::AddCaseToGallery {
                doc /* The script looks for the generated document, its SVG pictures and the picture links before it writes anything; when a picture or a link is missing it stops with a message that names it, and nothing is copied. */
            }
            perform action copyCase : FnWebViewer::Build::AddCaseToGallery {
                doc /* Only when the document is complete, the script copies the report, the model files, the document and its diagrams and pictures into the gallery folder. */
            }
            perform action readModel : FnWebViewer::Build::ExportViewerData {
                doc /* The script copies the run into a temporary folder and asks the sysml program for the model of its documents. */
            }
            perform action resolveDiagrams : FnWebViewer::Build::ExportViewerData {
                doc /* The script resolves each diagram file against the model, as the preview does, and writes its view model and details. */
            }
            perform action writeLevels : FnWebViewer::Build::ExportViewerData {
                doc /* The script writes the levels with the editor's own drill-down code: what is inside which node, the path, and the parent diagram. */
            }
        }
        part cli : Cli {
            perform action printDocuments : FnCli::Commands::PrintModelDocuments {
                doc /* The command sysml model documents prints the element model of the folder with the library documents. */
            }
            perform action answerWithDocuments : FnCli::Commands::WrapInEnvelope {
                doc /* The command prints the documents as JSON. */
            }
        }
        part languageServer : LanguageServer {
            perform action snapshotModel : FnLanguageServer::Snapshots::SnapshotWorkspaceModel {
                doc /* The server code builds the same model of documents from the files on disk, as the running server would. */
            }
        }
        part markdownPreview : MarkdownPreview {
            perform action resolveDiagram : FnMarkdownPreview::Resolve::ResolveLinkedDiagram {
                doc /* The preview's resolver turns one diagram file into the plain view model that the page draws. */
            }
        }
        part extensionHost : ExtensionHost {
            perform action findInside : FnExtensionHostDiagram::State::FindDiagramsInside {
                doc /* The editor's code finds the diagrams that lie inside a node. */
            }
        }
        first start then maintainer.runGalleryAdd;
        succession flow addCase of ContextInterfaces::AcceptanceRun from maintainer.runGalleryAdd to webViewer.checkCase {
            @Via { interfaceName = "galleryAdding"; }
        }
        decide caseCheck;
        first webViewer.checkCase then caseCheck;
        first caseCheck if documentIsComplete then webViewer.copyCase;
        first caseCheck if not documentIsComplete then done;
        first webViewer.copyCase then maintainer.runViewerData;
        succession flow makeViewerData of ContextInterfaces::AcceptanceRun from maintainer.runViewerData to webViewer.readModel {
            @Via { interfaceName = "galleryAdding"; }
        }
        succession flow listModel of CommandArguments from webViewer.readModel to cli.printDocuments {
            @Via { interfaceName = "viewerCommandLineInvocation"; }
        }
        succession flow askSnapshot of ServerStartRequest from cli.printDocuments to languageServer.snapshotModel {
            @Via { interfaceName = "cliServerCalls"; }
        }
        succession flow documents of ModelDocuments from languageServer.snapshotModel to cli.answerWithDocuments {
            @Via { interfaceName = "cliServerCalls"; }
        }
        succession flow documentsJson of Envelope from cli.answerWithDocuments to webViewer.resolveDiagrams {
            @Via { interfaceName = "viewerCommandLineInvocation"; }
        }
        succession flow askResolution of DiagramLink from webViewer.resolveDiagrams to markdownPreview.resolveDiagram {
            @Via { interfaceName = "viewerPreviewResolution"; }
        }
        succession flow resolvedDiagram of ResolvedDiagram from markdownPreview.resolveDiagram to webViewer.writeLevels {
            @Via { interfaceName = "viewerPreviewResolution"; }
        }
        succession flow askLevels of ModelDocuments from webViewer.writeLevels to extensionHost.findInside {
            @Via { interfaceName = "viewerModelReading"; }
        }
        succession flow levels of ModelIndex from extensionHost.findInside to webViewer.writeLevels {
            @Via { interfaceName = "viewerModelReading"; }
        }
        first webViewer.writeLevels then done;
    }

    #OperationalActivity use case def BuildViewerPageForVersion {
        doc /* The maintainer builds the viewer page of a version once; the gallery then keeps it and never rebuilds it. */
        subject editor : SysMLEditor;
        actor maintainer : Maintainer;
        perform action steps : BuildViewerPageForVersionFlow;
    }
    #UserFlow action def BuildViewerPageForVersionFlow {
        doc /* Without the viewer page of its version a case cannot be published: the site build stops with an error that tells the maintainer to run this script. */
        part maintainer : Context::Maintainer {
            perform action runViewerBuild {
                doc /* The maintainer runs gallery-viewer for the version. */
            }
            perform action readReport {
                doc /* The maintainer sees which files the script wrote. */
            }
        }
        part buildRelease : BuildRelease {
            perform action bundleViewerPage : FnBuildRelease::Packaging::BundleViewerPage {
                doc /* The bundler turns the viewer page and the diagram page's style into one script and one style sheet in the folder of the version. */
            }
        }
        first start then maintainer.runViewerBuild;
        succession flow runScript of ContextInterfaces::AcceptanceRun from maintainer.runViewerBuild to buildRelease.bundleViewerPage {
            @Via { interfaceName = "galleryAdding"; }
        }
        succession flow scriptReport of ContextInterfaces::GalleryAddReport from buildRelease.bundleViewerPage to maintainer.readReport {
            @Via { interfaceName = "galleryAdding"; }
        }
        first maintainer.readReport then done;
    }

    #OperationalActivity use case def BrowseCaseInWebViewer {
        doc /* A reader opens a case of the gallery in the browser, looks at its diagrams, selects an element and opens the diagram inside it, without VS Code. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : BrowseCaseInWebViewerFlow;
    }
    #UserFlow action def BrowseCaseInWebViewerFlow {
        doc /* The page reads the address, loads the case's data files, draws the diagram with the editor's own drawing code, and on a click shows the details of the element and, when it has a diagram inside, opens it and writes the new address. */
        attribute elementHasDiagramInside : Boolean;
        part modeler : Context::Modeler {
            perform action openLink {
                doc /* The reader follows a link to a case and a diagram of the gallery. */
            }
            perform action seeAndClickNode {
                doc /* The reader sees the diagram and clicks a node: a plain click only selects it. */
            }
            perform action openMark {
                doc /* The reader clicks the small mark on the node, or presses Enter on the selected node, to open the diagram inside it. */
            }
            perform action readInsideDiagram {
                doc /* The reader sees the diagram inside the node, with the path above it. */
            }
        }
        part webViewer : WebViewer {
            perform action readAddress : FnWebViewer::Data::ResolveViewerAddress {
                doc /* The page reads the case, the diagram and the item from the address. */
            }
            perform action loadCase : FnWebViewer::Data::LoadViewerData {
                doc /* The page reads the manifest of the case, which lists its diagrams, and the files of the diagram, from its own site. */
            }
            perform action showDiagram : FnWebViewer::Viewer::ViewDiagramReadOnly {
                doc /* The page gives the view model to the drawing code and lets the reader pan, zoom and select. */
            }
            perform action selectElement : FnWebViewer::Viewer::SelectViewerItem {
                doc /* The page selects the node, says what it is and shows its details as text. */
            }
            perform action workOutLevels : FnWebViewer::Data::NavigateViewerLevels {
                doc /* The page reads from the manifest which diagrams lie inside the node, and where the reader came from. With none it selects the node and says that no diagram is inside it; its details stay on the screen. */
            }
            perform action openInside : FnWebViewer::Viewer::OpenViewerLevel {
                doc /* The page opens the diagram inside the node, with a chooser when there are several, writes the new address into the history and gives the view model of that diagram to the drawing code. */
            }
        }
        part diagramWebview : DiagramWebview {
            perform action drawDiagram : FnDiagramWebview::Drawing::DrawDiagram {
                doc /* The drawing code lays out and draws the diagram as the editor does. */
            }
            perform action drawInsideDiagram : FnDiagramWebview::Drawing::DrawDiagram {
                doc /* The drawing code draws the diagram inside. */
            }
        }
        first start then modeler.openLink;
        succession flow openedLink of ContextInterfaces::UserAction from modeler.openLink to webViewer.readAddress {
            @Via { interfaceName = "galleryBrowsing"; }
        }
        first webViewer.readAddress then webViewer.loadCase;
        first webViewer.loadCase then webViewer.showDiagram;
        succession flow drawRequest of DiagramToDraw from webViewer.showDiagram to diagramWebview.drawDiagram {
            @Via { interfaceName = "viewerDrawing"; }
        }
        succession flow screenDiagram of ContextInterfaces::ScreenUpdate from diagramWebview.drawDiagram to modeler.seeAndClickNode {
            @Via { interfaceName = "galleryBrowsing"; }
        }
        succession flow clickedNode of ContextInterfaces::UserAction from modeler.seeAndClickNode to webViewer.selectElement {
            @Via { interfaceName = "galleryBrowsing"; }
        }
        succession flow detailsShown of ContextInterfaces::ScreenUpdate from webViewer.selectElement to modeler.openMark {
            @Via { interfaceName = "galleryBrowsing"; }
        }
        succession flow markClicked of ContextInterfaces::UserAction from modeler.openMark to webViewer.workOutLevels {
            @Via { interfaceName = "galleryBrowsing"; }
        }
        decide insideCheck;
        first webViewer.workOutLevels then insideCheck;
        first insideCheck if elementHasDiagramInside then webViewer.openInside;
        first insideCheck if not elementHasDiagramInside then done;
        succession flow drawInsideRequest of DiagramToDraw from webViewer.openInside to diagramWebview.drawInsideDiagram {
            @Via { interfaceName = "viewerDrawing"; }
        }
        succession flow screenInside of ContextInterfaces::ScreenUpdate from diagramWebview.drawInsideDiagram to modeler.readInsideDiagram {
            @Via { interfaceName = "galleryBrowsing"; }
        }
        first modeler.readInsideDiagram then done;
    }
}

package FlowReleaseAndGallery {
    private import FnCompositeRelease::*;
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
    private import WebViewerStructure::WebViewer;
    private import DiagramWebviewStructure::DiagramWebview;
    doc /* The flows of the release and of the gallery: a version goes from the deploy pull request to a published release and site, a curated case is added to the gallery, and a reader browses a case in the web viewer. */

    #OperationalActivity use case def ReleaseVersion {
        doc /* The maintainer merges the deploy pull request into main and tags the version; GitHub builds, packages and publishes the release and the gallery site. */
        subject editor : SysMLEditor;
        actor maintainer : Maintainer;
        perform action steps : ReleaseVersionFlow;
    }
    #UserFlow action def ReleaseVersionFlow {
        doc /* Only a deploy branch may be merged into main. The version tag starts the release workflow: binaries for six platforms are built and signed, the version is checked, the extension is packaged for each platform, and a tag push creates the release and builds the gallery; a manual run keeps the files and publishes nothing. */
        attribute isTagPush : Boolean;
        part buildRelease : BuildRelease {
            perform action refuseOtherBranches : FnBuildRelease::Pipelines::EnforceDeployBranchOnly;
            perform action buildBinaries : FnBuildRelease::Pipelines::BuildPlatformBinaries;
            perform action signBinaries : FnBuildRelease::Pipelines::SignReleaseBinaries;
            perform action checkVersion : FnBuildRelease::Pipelines::CheckReleaseVersion;
            perform action packageAssets : FnCompositeRelease::PackageReleaseAssetsDetail;
            perform action createRelease : FnBuildRelease::Pipelines::PublishRelease;
            perform action keepDryRunFiles : FnBuildRelease::Pipelines::PublishRelease;
            perform action startGalleryJob : FnBuildRelease::Pipelines::PublishGalleryPages;
        }
        part webViewer : WebViewer {
            perform action buildSite : FnWebViewer::Build::BuildGallery;
        }
        first start then buildRelease.refuseOtherBranches;
        first buildRelease.refuseOtherBranches then buildRelease.buildBinaries;
        first buildRelease.buildBinaries then buildRelease.signBinaries;
        first buildRelease.signBinaries then buildRelease.checkVersion;
        first buildRelease.checkVersion then buildRelease.packageAssets;
        decide tagCheck;
        first buildRelease.packageAssets then tagCheck;
        first tagCheck if isTagPush then buildRelease.createRelease;
        first tagCheck if not isTagPush then buildRelease.keepDryRunFiles;
        first buildRelease.createRelease then buildRelease.startGalleryJob;
        flow galleryRequest of GalleryRequest from buildRelease.startGalleryJob to webViewer.buildSite {
            @Via { interfaceName = "galleryPublishing"; }
        }
        first webViewer.buildSite then done;
        first buildRelease.keepDryRunFiles then done;
    }
    #OperationalActivity use case def PublishCaseToGallery {
        doc /* The maintainer adds a curated acceptance run to the gallery of a version, with the data the web viewer needs to draw its diagrams. */
        subject editor : SysMLEditor;
        actor maintainer : Maintainer;
        perform action steps : PublishCaseToGalleryFlow;
    }
    #UserFlow action def PublishCaseToGalleryFlow {
        doc /* The case is copied into the gallery only when its document has pictures that exist; then the viewer data is made from the model: the sysml program lists the model, each diagram is resolved with the editor's own code, and the levels a reader can open are worked out. */
        attribute documentIsComplete : Boolean;
        part webViewer : WebViewer {
            perform action copyCase : FnWebViewer::Build::AddCaseToGallery;
            perform action refuseCase : FnWebViewer::Build::AddCaseToGallery;
            perform action readModel : FnWebViewer::Build::ExportViewerData;
            perform action resolveDiagrams : FnWebViewer::Build::ExportViewerData;
            perform action describeNodes : FnWebViewer::Data::DefineViewerDataFormat;
            perform action writeLevels : FnWebViewer::Build::ExportViewerData;
        }
        part cli : Cli {
            perform action printDocuments : FnCli::Commands::PrintModelDocuments;
            perform action answerWithDocuments : FnCli::Commands::WrapInEnvelope;
        }
        part languageServer : LanguageServer {
            perform action snapshotModel : FnLanguageServer::Snapshots::SnapshotWorkspaceModel;
        }
        part markdownPreview : MarkdownPreview {
            perform action resolveDiagram : FnMarkdownPreview::Resolve::ResolveLinkedDiagram;
        }
        part extensionHost : ExtensionHost {
            perform action findInside : FnExtensionHostDiagram::State::FindDiagramsInside;
        }
        first start then webViewer.copyCase;
        decide caseCheck;
        first webViewer.copyCase then caseCheck;
        first caseCheck if documentIsComplete then webViewer.readModel;
        first caseCheck if not documentIsComplete then webViewer.refuseCase;
        flow listModel of CommandArguments from webViewer.readModel to cli.printDocuments {
            @Via { interfaceName = "viewerCommandLineInvocation"; }
        }
        flow askSnapshot of ServerStartRequest from cli.printDocuments to languageServer.snapshotModel {
            @Via { interfaceName = "cliServerCalls"; }
        }
        flow documents of ModelDocuments from languageServer.snapshotModel to cli.answerWithDocuments {
            @Via { interfaceName = "cliServerCalls"; }
        }
        flow documentsJson of Envelope from cli.answerWithDocuments to webViewer.resolveDiagrams {
            @Via { interfaceName = "viewerCommandLineInvocation"; }
        }
        flow askResolution of DiagramLink from webViewer.resolveDiagrams to markdownPreview.resolveDiagram {
            @Via { interfaceName = "viewerPreviewResolution"; }
        }
        flow resolvedDiagram of ResolvedDiagram from markdownPreview.resolveDiagram to webViewer.describeNodes {
            @Via { interfaceName = "viewerPreviewResolution"; }
        }
        first webViewer.describeNodes then webViewer.writeLevels;
        flow askLevels of ModelDocuments from webViewer.writeLevels to extensionHost.findInside {
            @Via { interfaceName = "viewerModelReading"; }
        }
        flow levels of ModelIndex from extensionHost.findInside to webViewer.writeLevels {
            @Via { interfaceName = "viewerModelReading"; }
        }
        first webViewer.writeLevels then done;
        first webViewer.refuseCase then done;
    }

    #OperationalActivity use case def BrowseCaseInWebViewer {
        doc /* A reader opens a case of the gallery in the browser, looks at its diagrams, selects an element and opens the diagram inside it, without VS Code. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : BrowseCaseInWebViewerFlow;
    }
    #UserFlow action def BrowseCaseInWebViewerFlow {
        doc /* The page reads the address, loads the case's data files, draws the diagram with the editor's own drawing code, shows the details of a selected element and, when the element has a diagram inside, opens it and updates the address. */
        attribute elementHasDiagramInside : Boolean;
        part webViewer : WebViewer {
            perform action readAddress : FnWebViewer::Data::ResolveViewerAddress;
            perform action loadCase : FnWebViewer::Data::LoadViewerData;
            perform action listDiagrams : FnWebViewer::Viewer::ListCaseDiagrams;
            perform action showDiagram : FnWebViewer::Viewer::ViewDiagramReadOnly;
            perform action selectElement : FnWebViewer::Viewer::SelectViewerItem;
            perform action showDetails : FnWebViewer::Viewer::ShowElementDetails;
            perform action workOutLevels : FnWebViewer::Data::NavigateViewerLevels;
            perform action openInside : FnWebViewer::Viewer::OpenViewerLevel;
            perform action showInsideDiagram : FnWebViewer::Viewer::ViewDiagramReadOnly;
            perform action writeAddress : FnWebViewer::Data::ResolveViewerAddress;
        }
        part diagramWebview : DiagramWebview {
            perform action drawDiagram : FnDiagramWebview::Drawing::DrawDiagram;
            perform action drawInsideDiagram : FnDiagramWebview::Drawing::DrawDiagram;
        }
        first start then webViewer.readAddress;
        first webViewer.readAddress then webViewer.loadCase;
        first webViewer.loadCase then webViewer.listDiagrams;
        first webViewer.listDiagrams then webViewer.showDiagram;
        flow drawRequest of DiagramViewModel from webViewer.showDiagram to diagramWebview.drawDiagram {
            @Via { interfaceName = "viewerDrawing"; }
        }
        flow drawnDiagram of DrawnDiagram from diagramWebview.drawDiagram to webViewer.selectElement {
            @Via { interfaceName = "viewerDrawing"; }
        }
        first webViewer.selectElement then webViewer.showDetails;
        first webViewer.showDetails then webViewer.workOutLevels;
        decide insideCheck;
        first webViewer.workOutLevels then insideCheck;
        first insideCheck if elementHasDiagramInside then webViewer.openInside;
        first insideCheck if not elementHasDiagramInside then done;
        first webViewer.openInside then webViewer.showInsideDiagram;
        flow drawInsideRequest of DiagramViewModel from webViewer.showInsideDiagram to diagramWebview.drawInsideDiagram {
            @Via { interfaceName = "viewerDrawing"; }
        }
        flow drawnInside of DrawnDiagram from diagramWebview.drawInsideDiagram to webViewer.writeAddress {
            @Via { interfaceName = "viewerDrawing"; }
        }
        first webViewer.writeAddress then done;
    }
}
package FnCompositeRelease {
    private import Arch::*;
    private import DoDAF::*;
    private import InnerBuildRelease::*;
    private import BuildReleaseStructure::Bundling;
    private import BuildReleaseStructure::Workflows;
    private import BuildReleaseStructure::Installer;
    doc /* The composite functions of the release flows: a step of a flow that is told on a second level. */
    #SystemFunction action def PackageReleaseAssetsDetail {
        doc /* Packages one version: type check, test and build once more, bundle the extension and the pages, pack one extension for each platform with the program of that platform, check each package, and test the installer against the staged files. */
        part workflows : Workflows {
            perform action startPackaging : FnBuildRelease::Pipelines::PackageReleaseAssets;
            perform action startInstallerTest : FnBuildRelease::Pipelines::PackageReleaseAssets;
        }
        part bundling : Bundling {
            perform action bundleTheExtension : FnBuildRelease::Packaging::BundleExtension;
            perform action bundleThePages : FnBuildRelease::Packaging::BundleWebPages;
            perform action copyTheLibraries : FnBuildRelease::Packaging::CopyBundledLibraries;
            perform action packageEachPlatform : FnBuildRelease::Packaging::PackagePlatformBuilds;
            perform action checkEachPackage : FnBuildRelease::Packaging::CheckPackageContents;
        }
        part installer : Installer {
            perform action runInstallerSelfTest : FnBuildRelease::Installing::TestInstaller;
        }
        first start then workflows.startPackaging;
        flow runBuild of BuildCommand from workflows.startPackaging to bundling.bundleTheExtension {
            @Via { interfaceName = "pipelineBuildSteps"; }
        }
        first bundling.bundleTheExtension then bundling.bundleThePages;
        first bundling.bundleThePages then bundling.copyTheLibraries;
        first bundling.copyTheLibraries then bundling.packageEachPlatform;
        first bundling.packageEachPlatform then bundling.checkEachPackage;
        flow packagesChecked of BuildOutput from bundling.checkEachPackage to workflows.startInstallerTest {
            @Via { interfaceName = "pipelineBuildSteps"; }
        }
        flow installerRun of InstallerRun from workflows.startInstallerTest to installer.runInstallerSelfTest {
            @Via { interfaceName = "pipelineInstallerChecks"; }
        }
        first installer.runInstallerSelfTest then done;
    }
}

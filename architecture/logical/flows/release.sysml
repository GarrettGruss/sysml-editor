/* User flow: release (deploy PR, tag, release workflow, gallery). */
package FlowRelease {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: deliver a version to users.
        Traced through CONTRIBUTING.md (deploy PRs, the steps Start a version to Let the workflow publish the release), .github/workflows/deploy-branch-only.yml (a pull request into main must come from a deploy branch), ci.yml (the pull request checks), release.yml (jobs binaries, release, gallery) and scripts/gallery-build.ts.
        Order: the maintainer creates the branch deploy/vX.Y.Z and opens the deploy pull request into main; work pull requests are merged into the deploy branch (agents may do this); the checks of deploy-branch-only.yml and ci.yml run on the pull request and report to it; a human deletes the marker section of the description and merges the deploy pull request into main (an agent never does); the maintainer tags the merge commit vX.Y.Z (after checking that package.json and cli/package.json say that version) and pushes the tag. The tag starts release.yml: the binaries job builds sysml for each platform; the release job runs type check and tests, bundles the extension (npm run package, the bundler), checks the VSIX, packages per-platform VSIX files, tests the installer and creates the GitHub release with the VSIX files, the binaries, install.sh and SHA256SUMS; the gallery job, on a tag only, runs independently of the release job (release.yml has no needs for it), builds the acceptance gallery and deploys it to GitHub Pages. The step for the merge by a human has no function; it is a message from the maintainer. */

    #Capability use case def ReleaseVersion {
        doc /* The maintainer delivers a version through a deploy pull request, a tag and the release workflow. */
        subject editor : SysMLEditor;
        actor maintainer : Maintainer;
        objective { doc /* A GitHub release with the VSIX and the command line binaries, and the gallery on GitHub Pages. */ }
    }

    part def ReleaseVersionFlow {
        doc /* Action flow of ReleaseVersion. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Release: deploy PR, tag, release workflow, gallery"; }

        part person : Maintainer;
        part github : GitHub;
        part checks : CiWorkflow {
            doc /* deploy-branch-only.yml and ci.yml on the deploy pull request. */
            perform action stepChecks : RunCiChecks;
        }
        part bundler : Bundler { perform action stepBundle : BundleExtension; }
        part release : ReleaseWorkflow {
            doc /* release.yml, job release: runs the tests, calls the bundler (npm run package), checks the VSIX, packages one VSIX per target and creates the GitHub release with the assets. The binaries job before it builds sysml for each platform. */
            perform action stepPublish : PublishRelease;
        }
        part gallery : GalleryPublisher {
            doc /* release.yml, job gallery: starts on the tag like the release job and does not wait for it (no needs). It runs scripts/gallery-build.ts and deploys the site with actions/deploy-pages. */
            perform action stepGallery : BuildGallery;
        }

        interface maintainerGitHub : GitHubLink connect person.github to github.api;
        interface releaseToBundler : SysMLEditorLinks::ReleaseToBundler connect release.toBundler to bundler.fromRelease;

        /* The pull request checks come first; after the human merge and the tag the two jobs of release.yml start side by side: the release job (which calls the bundler) and the gallery job. Neither waits for the other. */
        first checks.stepChecks then release.stepPublish;
        first release.stepPublish then bundler.stepBundle;
        first checks.stepChecks then gallery.stepGallery;

        /* Wire names: deploy pull request from deploy/vX.Y.Z into main, pull request checks reported to the pull request, merge by a human, annotated tag vX.Y.Z pushed, release.yml run (jobs release and gallery), npm run package, gh release create, actions/deploy-pages. Every step of the action flow is the target of a message and the messages are in step order. A sequence view lists messages in one order, so the gallery job, which runs beside the release job, has its messages after the start of the release job and its deployment last. */
        message msgOpenDeployPr of PullRequest from person to github;
        message msgChecksRun of WorkflowRun from github to checks.stepChecks;
        message msgChecksReport of TestReport from checks.stepChecks to github;
        message msgHumanMerge of PullRequest from person to github;
        message msgPushTag of GitTag from person to github;
        message msgReleaseRun of WorkflowRun from github to release.stepPublish;
        message msgGalleryRun of WorkflowRun from github to gallery.stepGallery;
        message msgBundle of BuildScriptRun from release.stepPublish to bundler.stepBundle;
        message msgBuiltAssets of ReleaseAsset from bundler.stepBundle to release.stepPublish;
        message msgCreateRelease of ReleaseAsset from release.stepPublish to github.releases;
        message msgDeployPages of PagesDeployment from gallery.stepGallery to github.pages;

        first msgOpenDeployPr then msgChecksRun;
        first msgChecksRun then msgChecksReport;
        first msgChecksReport then msgHumanMerge;
        first msgHumanMerge then msgPushTag;
        first msgPushTag then msgReleaseRun;
        first msgReleaseRun then msgGalleryRun;
        first msgGalleryRun then msgBundle;
        first msgBundle then msgBuiltAssets;
        first msgBuiltAssets then msgCreateRelease;
        first msgCreateRelease then msgDeployPages;
    }
}

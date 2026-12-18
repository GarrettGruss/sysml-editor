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
        Order: the maintainer creates the branch deploy/vX.Y.Z and opens the deploy pull request into main; work pull requests are merged into the deploy branch (agents may do this); the checks of deploy-branch-only.yml and ci.yml run on the pull request; a human deletes the marker section of the description and merges the deploy pull request into main (an agent never does); the maintainer tags the merge commit vX.Y.Z (after checking that package.json and cli/package.json say that version) and pushes the tag. The tag starts release.yml: the binaries job builds sysml for each platform; the release job runs type check and tests, bundles the extension, checks the VSIX, packages per-platform VSIX files, tests the installer and creates the GitHub release with the VSIX files, the binaries, install.sh and SHA256SUMS; the gallery job, on a tag only, builds the acceptance gallery and deploys it to GitHub Pages. The step for the merge by a human has no function; it is a message from the maintainer. */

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
            doc /* release.yml: builds the binaries and the VSIX files and creates the release. */
            perform action stepPublish : PublishRelease;
        }
        part gallery : GalleryPublisher { perform action stepGallery : BuildGallery; }


        interface maintainerGitHub : GitHubLink connect person.github to github.api;

        first checks.stepChecks then bundler.stepBundle;
        first bundler.stepBundle then release.stepPublish;
        first release.stepPublish then gallery.stepGallery;

        /* Wire names: deploy pull request from deploy/vX.Y.Z into main, pull request checks, merge by a human, annotated tag vX.Y.Z pushed, release.yml run, gh release create, actions/deploy-pages. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgOpenDeployPr of PullRequest from person to github;
        message msgChecksRun of WorkflowRun from github to checks.stepChecks;
        message msgChecksReport of TestReport from checks.stepChecks to bundler.stepBundle;
        message msgHumanMerge of PullRequest from person to github;
        message msgPushTag of GitTag from person to github;
        message msgBuiltAssets of ReleaseAsset from bundler.stepBundle to release.stepPublish;
        message msgReleaseRun of WorkflowRun from github to release.stepPublish;
        message msgCreateRelease of ReleaseAsset from release.stepPublish to github.releases;
        message msgGalleryBuild of ReleaseAsset from release.stepPublish to gallery.stepGallery;
        message msgDeployPages of PagesDeployment from gallery.stepGallery to github.pages;

        first msgOpenDeployPr then msgChecksRun;
        first msgChecksRun then msgChecksReport;
        first msgChecksReport then msgHumanMerge;
        first msgHumanMerge then msgPushTag;
        first msgPushTag then msgBuiltAssets;
        first msgBuiltAssets then msgReleaseRun;
        first msgReleaseRun then msgCreateRelease;
        first msgCreateRelease then msgGalleryBuild;
        first msgGalleryBuild then msgDeployPages;
    }
}

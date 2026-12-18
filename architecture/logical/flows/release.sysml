/* User flow: release (deploy PR, tag, release workflow, gallery). Owner: B5. */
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
        part tests : TestSuites { perform action stepTest : RunTestSuites; }
        part bundler : Bundler { perform action stepBundle : BundleExtension; }
        part release : ReleaseWorkflow {
            doc /* release.yml: builds the binaries and the VSIX files and creates the release. */
            perform action stepPublish : PublishRelease;
        }
        part gallery : GalleryPublisher { perform action stepGallery : BuildGallery; }


        interface maintainerGitHub : GitHubLink connect person.github to github.api;

        first checks.stepChecks then tests.stepTest;
        first tests.stepTest then bundler.stepBundle;
        first bundler.stepBundle then release.stepPublish;
        first release.stepPublish then gallery.stepGallery;

        /* Wire names: deploy pull request from deploy/vX.Y.Z into main, pull request checks, merge by a human, annotated tag vX.Y.Z pushed, release.yml run, gh release create, actions/deploy-pages. */
        message msgOpenDeployPr of GitHubRequest from person to github;
        message msgChecksRun of GitHubRequest from github to checks.stepChecks;
        message msgHumanMerge of GitHubRequest from person to github;
        message msgPushTag of GitHubRequest from person to github;
        message msgReleaseRun of GitHubRequest from github to release.stepPublish;
        message msgCreateRelease of GitHubRequest from release.stepPublish to github.releases;
        message msgDeployPages of GitHubRequest from gallery.stepGallery to github.pages;
    }
}

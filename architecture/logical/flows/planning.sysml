package FlowPlanning {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    private import InterfacesL1::*;
    private import Context::*;
    private import SystemStructure::*;
    private import CliStructure::Cli;
    private import BuildReleaseStructure::BuildRelease;
    doc /* The flows of planned work in the model: how an agent that follows the skill sysml-planning proposes a change of a requirement as edited SysML in a pull request, how the maintainer approves it, and how the work is built with its evidence, finished or dropped. Git keeps the old texts, the differences and the undo; the model holds only what is in force and what is open. */

    #OperationalActivity use case def ProposeChange {
        doc /* The maintainer asks an agent for a change of a requirement. The agent proposes it in the model itself, as a pull request that holds only the SysML (and a decision record when a choice was made), and the maintainer approves or declines it before any code is written. */
        subject editor : SysMLEditor;
        actor maintainer : Maintainer;
        actor aiAgent : AiAgent;
        perform action steps : ProposeChangeFlow;
    }
    #UserFlow action def ProposeChangeFlow {
        doc /* The agent reads the skill sysml-planning, the related requirements, the open work and the decision records, writes the new or changed requirement at its final place with the status open, its issue and its reason, and checks it with sysml and with the planning script. A draft pull request shows the old and the new text as a diff, the continuous integration runs the planning check on the released sysml against the base of the pull request, and the maintainer approves or declines. */
        attribute proposalIsApproved : Boolean;
        part maintainer : Context::Maintainer {
            perform action askForChange {
                doc /* The maintainer asks for a new, changed or removed requirement and names the issue. */
            }
            perform action decideOnProposal {
                doc /* The maintainer reads the diff and the open questions of the pull request and approves or declines. */
            }
        }
        part aiAgent : Context::AiAgent {
            perform action chooseWay {
                doc /* The agent reads the skill, the related requirements in all files and the decision records, and chooses one pull request or several and whether a decision record is needed. */
            }
            perform action writeProposal {
                doc /* The agent edits the SysML at the final place: the new text in doc, the status open, the issue, the reason and the scenarios; for a removal it deletes the element and its links and retires the number. It writes no code. */
            }
            perform action openDraftPullRequest {
                doc /* The agent commits the SysML with the generated ID file and opens a draft pull request that lists the open requirements and the questions for the owner. */
            }
        }
        part cli : Cli {
            perform action checkModel : FnCli::Checking::RunCheckCommand {
                doc /* sysml fmt and sysml check --strict report every problem of the written SysML, among them a word of planning that the libraries do not define. */
            }
        }
        part buildRelease : BuildRelease {
            perform action listOpenWork : FnBuildRelease::Planning::ListOpenWork {
                doc /* plan.py list prints the open requirements and scenarios by issue and the decision records that are proposed. */
            }
            perform action checkPlannedWork : FnBuildRelease::Planning::CheckPlannedWork {
                doc /* The agent runs plan.py check on its own copy: an open requirement without an issue, a status word that does not exist, a number used twice are reported with the line to correct. */
            }
            perform action runPlanningCheckInCi : FnBuildRelease::Pipelines::RunPlanningCheckInCi {
                doc /* The workflow installs the release of sysml named in SYSML_VERSION and runs plan.py check against the base of the pull request; new or changed text without the status open or done fails the change. */
            }
        }
        part gitHub : Context::GitHub {
            perform action showDifference {
                doc /* The pull request shows the old and the new text of each requirement as a diff and holds the discussion. */
            }
            perform action acceptProposal {
                doc /* For work in one pull request, the usual case, the approved draft stays open and takes the code next. For work in several, the proposal is merged into the deploy branch, which accepts it, with everything that is not true yet marked open. */
            }
            perform action closeProposal {
                doc /* A declined proposal is closed, so the model never had it. */
            }
        }
        first start then maintainer.askForChange;
        first maintainer.askForChange then aiAgent.chooseWay;
        first aiAgent.chooseWay then buildRelease.listOpenWork;
        first buildRelease.listOpenWork then aiAgent.writeProposal;
        succession flow runModelCheck of CommandArguments from aiAgent.writeProposal to cli.checkModel {
            @Via { interfaceName = "agentCommandLine"; }
        }
        first cli.checkModel then buildRelease.checkPlannedWork;
        flow checkReport of Envelope from cli.checkModel to aiAgent.openDraftPullRequest {
            @Via { interfaceName = "agentCommandLine"; }
        }
        first buildRelease.checkPlannedWork then aiAgent.openDraftPullRequest;
        first aiAgent.openDraftPullRequest then gitHub.showDifference;
        first gitHub.showDifference then buildRelease.runPlanningCheckInCi;
        first buildRelease.runPlanningCheckInCi then maintainer.decideOnProposal;
        decide approval;
        first maintainer.decideOnProposal then approval;
        first approval if proposalIsApproved then gitHub.acceptProposal;
        first approval if not proposalIsApproved then gitHub.closeProposal;
        first gitHub.acceptProposal then done;
        first gitHub.closeProposal then done;
    }

    #OperationalActivity use case def FinishOrDropChange {
        doc /* After the approval the agent builds the change with its tests in the same or in later pull requests, and finishes it: status done, a satisfying part, a method for each scenario. Work that is dropped is undone with git and the model gets its earlier text back. */
        subject editor : SysMLEditor;
        actor maintainer : Maintainer;
        actor aiAgent : AiAgent;
        perform action steps : FinishOrDropChangeFlow;
    }
    #UserFlow action def FinishOrDropChangeFlow {
        doc /* The agent writes code and tests, then in the pull request that makes a requirement true changes its status to done, removes its issue, links the part that satisfies it and names the method of each scenario with the test. The physical check proves that the part has code and the planning check proves the evidence. Work that is dropped before the merge ends with its pull request closed. After the merge it can still be dropped: one pull request reverts it with git, the decision record gets the status dropped and the planning check passes on the earlier text. */
        attribute workIsDropped : Boolean;
        part aiAgent : Context::AiAgent {
            perform action buildWithTests {
                doc /* After the approval the agent marks the decision record accepted and an approved design done, then writes the code and its tests, in the same pull request or one step in each; when the proposal proves wrong it first changes the SysML and asks again, and never narrows a requirement in silence. */
            }
            perform action markDone {
                doc /* The agent sets the status done, removes the issue, links the satisfying part with sysml relate, and gives each scenario its method and, for a test, the file and the name of the test. */
            }
            perform action revertWork {
                doc /* For work that is dropped the agent reverts the merge with git revert, so that each open requirement of the issue has its earlier text back or is deleted if it was new, sets the decision record to dropped with the reason and retires the new numbers. */
            }
        }
        part cli : Cli {
            perform action checkPhysical : FnCli::Physical::CheckPhysicalCommand {
                doc /* sysml physical check proves that the part that satisfies the requirement owns code, and reports a planned function that has an allocation. */
            }
        }
        part buildRelease : BuildRelease {
            perform action checkEvidenceInCi : FnBuildRelease::Pipelines::RunPlanningCheckInCi {
                doc /* The workflow runs plan.py check against the base of the pull request: done without a satisfying part, a scenario without a method or a test that does not exist is an error, and so is an open requirement that lost its status without evidence. */
            }
            perform action checkRevertInCi : FnBuildRelease::Pipelines::RunPlanningCheckInCi {
                doc /* The same check passes on the reverted text, because dropped work gets its earlier text back and needs no status; a text that goes back to one in the history of the file is found there. */
            }
        }
        part gitHub : Context::GitHub {
            perform action mergeChange {
                doc /* The pull request is merged into the deploy branch; the issue is closed when no open requirement names it. */
            }
            perform action mergeRevert {
                doc /* The pull request with the revert is merged; the model never shows the dropped work as in force. */
            }
        }
        first start then aiAgent.buildWithTests;
        first aiAgent.buildWithTests then aiAgent.markDone;
        succession flow runPhysicalCheck of CommandArguments from aiAgent.markDone to cli.checkPhysical {
            @Via { interfaceName = "agentCommandLine"; }
        }
        first cli.checkPhysical then buildRelease.checkEvidenceInCi;
        first buildRelease.checkEvidenceInCi then gitHub.mergeChange;
        decide dropVerdict;
        first gitHub.mergeChange then dropVerdict;
        first dropVerdict if workIsDropped then aiAgent.revertWork;
        first dropVerdict if not workIsDropped then done;
        first aiAgent.revertWork then buildRelease.checkRevertInCi;
        first buildRelease.checkRevertInCi then gitHub.mergeRevert;
        first gitHub.mergeRevert then done;
    }
}

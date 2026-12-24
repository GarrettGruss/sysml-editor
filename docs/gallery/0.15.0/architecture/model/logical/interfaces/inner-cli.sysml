package InnerCli {
    private import Arch::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    doc /* The interfaces below the Cli subsystem: how the shared frame hands a command its arguments, how the commands reuse each other's problem reports, and how the frame reaches the files and the live server. */
    item def CliCommandOutcome {
        doc /* What one command produced: the text for people, the data for the JSON envelope, its problem list and the exit code. */
    }
    item def CliLoadedWorkspace {
        doc /* The files of a project read from disk, with its element IDs, ready to be checked, queried or planned on. */
    }
    item def CliProblemList {
        doc /* The problems found in a project, each with file, position, code and message, in the order they are printed. */
    }
    item def CliUsageProblem {
        doc /* A message about a wrong use of a command or a file that cannot be read or written, to be turned into an outcome with the matching exit code. */
    }

    port def CliCommandRunsPort {
        doc /* The calling end of CliCommandRuns: the frame hands over arguments and the workspace and takes back the outcome and the plan to write. */
        out item commandArguments : CommandArguments;
        out item cliLoadedWorkspace : CliLoadedWorkspace;
        in item cliCommandOutcome : CliCommandOutcome;
        in item fileWrite : FileWrite;
    }
    interface def CliCommandRuns {
        doc /* The shared frame runs a command of a group: it passes the parsed arguments and the loaded workspace, the command answers with its outcome and the files to write, and the frame prints the outcome in the envelope. */
        end caller : CliCommandRunsPort;
        end provider : ~CliCommandRunsPort;
        flow of CommandArguments from caller.commandArguments to provider.commandArguments;
        flow of CliLoadedWorkspace from caller.cliLoadedWorkspace to provider.cliLoadedWorkspace;
        flow of CliCommandOutcome from provider.cliCommandOutcome to caller.cliCommandOutcome;
        flow of FileWrite from provider.fileWrite to caller.fileWrite;
    }

    port def CliErrorOutcomesPort {
        doc /* The calling end of CliErrorOutcomes: a command sends a message and receives the outcome built from it. */
        out item cliUsageProblem : CliUsageProblem;
        in item cliCommandOutcome : CliCommandOutcome;
    }
    interface def CliErrorOutcomes {
        doc /* The commands of other groups build their usage and file error outcomes with the helpers that the check command keeps, so that every command reports errors in the same form and with the same exit codes. */
        end caller : CliErrorOutcomesPort;
        end provider : ~CliErrorOutcomesPort;
        flow of CliUsageProblem from caller.cliUsageProblem to provider.cliUsageProblem;
        flow of CliCommandOutcome from provider.cliCommandOutcome to caller.cliCommandOutcome;
    }

    port def CliCheckReusePort {
        doc /* The calling end of CliCheckReuse: a command hands over the loaded workspace and receives the problem list. */
        out item cliLoadedWorkspace : CliLoadedWorkspace;
        in item cliProblemList : CliProblemList;
    }
    interface def CliCheckReuse {
        doc /* The apply command runs the same analysis as the check command on the result of its operations, and saves the ID file only when the result is clean. */
        end caller : CliCheckReusePort;
        end provider : ~CliCheckReusePort;
        flow of CliLoadedWorkspace from caller.cliLoadedWorkspace to provider.cliLoadedWorkspace;
        flow of CliProblemList from provider.cliProblemList to caller.cliProblemList;
    }

    port def CliHeadlessServicesPort {
        doc /* The calling end of CliHeadlessServices: the dispatcher sends the folder and library settings and receives the workspace. */
        out item commandArguments : CommandArguments;
        in item cliLoadedWorkspace : CliLoadedWorkspace;
    }
    interface def CliHeadlessServices {
        doc /* The dispatcher gives the headless access the project folder, the library folders and the unsaved text it may overlay, and the access hands back the workspace the commands run on. */
        end caller : CliHeadlessServicesPort;
        end provider : ~CliHeadlessServicesPort;
        flow of CommandArguments from caller.commandArguments to provider.commandArguments;
        flow of CliLoadedWorkspace from provider.cliLoadedWorkspace to caller.cliLoadedWorkspace;
    }
}

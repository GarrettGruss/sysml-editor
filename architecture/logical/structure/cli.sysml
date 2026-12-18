/* Structure of the Cli: level 3 subcomponents, ports and their code. Owner: B4. */
package StructureCli {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of Cli and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- CliFrontEnd ---- */
    #System part def ArgumentParser {
        doc /* Parses the command line with clap into the Commands enum that mirrors schemas/cli.schema.json, and prints usage errors as JSON when --format json is set.
            Code: crates/sysml-cli/src/{main,args}.rs. */
        perform action parse : ParseArguments;
        port callApi : ~CallPort;
    }
    #System part def HelpRenderer {
        doc /* Renders help: clap's help followed by an Examples section from the HelpExamples table.
            Code: crates/sysml-cli/src/help.rs. */
        perform action renderHelp : RenderHelp;
        port call : CallPort;
    }
    #System part def CommandDispatcher {
        doc /* Runs a parsed command: parse, validate, format and diagram migrate directly, and hands every other verb to its command group; maps the outcome to the exit code.
            Code: crates/sysml-cli/src/commands.rs. */
        perform action run : RunCommand;
        port callApi : ~CallPort;
        port call : CallPort;
    }
    #System part def VerbComposer {
        doc /* Composes create, rename, delete, set, relate and tool from one tool call each, runs them against a live server or headless, and applies the plan.
            Code: crates/sysml-cli/src/verbs.rs. */
        perform action compose : ComposeEditVerb;
        port callApi : ~CallPort;
        port call : CallPort;
    }

    /* ---- CliBackend ---- */
    #System part def HeadlessModel {
        doc /* Headless model access on disk: loads the workspace, plans with the core, applies a plan to the files atomically and keeps .sysml/ids.json in step.
            Code: crates/sysml-cli/src/headless.rs. */
        perform action loadHeadless : LoadWorkspaceHeadless;
    }
    #System part def ServerDiscovery {
        doc /* Finds live servers through the .sysml/server.json discovery records and selects one by process ID or the dev preference, else falls back to headless.
            Code: crates/sysml-cli/src/discovery.rs. */
        perform action select : SelectBackend;
        perform action discover : DiscoverServer;
    }

}

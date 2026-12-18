/* Interface inventory: the sysml command line. Owner: B1. Header and the five command groups were created by the architect; B1 adds the command action defs, the port and interface defs of the surface, and fills the groups with perform lines. */
package SysMLEditorCli {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Every command and subcommand of the sysml command line, with arguments, flags, output (text and JSON envelope) and exit codes. See CONVENTIONS.md, section CLI command. Do not import SysMLEditorComponents here. */

    #System part def InspectCommands {
        doc /* Commands that read and check: parse, validate, check, format, index, query. Code: crates/sysml-cli/src/check_cmd.rs, index_cmd.rs, query_cmd.rs. Level 2 component of Cli. */
    }

    #System part def EditCommands {
        doc /* Commands that change the model: apply, create, rename, delete, set, relate, diagram (and its subcommands), tool. Code: crates/sysml-cli/src/apply_cmd.rs. Level 2 component of Cli. */
    }

    #System part def ProjectCommands {
        doc /* Manifest and archive commands: init, add, remove, lock, sync, tree, export, import, project (and its subcommands). Code: crates/sysml-cli/src/project_cmd.rs. Level 2 component of Cli. */
    }

    #System part def PhysicalCommands {
        doc /* The physical verbs: physical extract, check, allocate. Code: crates/sysml-cli/src/physical_cmd.rs. Level 2 component of Cli. */
    }

    #System part def ServerCommands {
        doc /* server (and list), skills, mcp (and install, status). Code: crates/sysml-cli/src/server_cmd.rs, skills_cmd.rs, mcp.rs. Level 2 component of Cli. */
    }
}

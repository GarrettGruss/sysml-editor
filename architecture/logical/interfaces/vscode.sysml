/* Interface inventory: VS Code contributions. Owner: B3. Header and the five command groups were created by the architect; B3 adds one action def per command, the settings, views, custom editors, menus, keybindings, walkthroughs, the port and interface defs of the surface, and the perform lines in the groups. */
package SysMLEditorVsCode {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Every command (id and title), setting (key, type, default), view, custom editor and context menu group contributed by package.json, and the language model tools and MCP provider. See CONVENTIONS.md, section VS Code command. Do not import SysMLEditorComponents here. */

    #System part def VsCodeTreeCommands {
        doc /* Commands sysml.tree.* and sysml.search.*, sysml.findReplace, sysml.goToDefinition, sysml.searchUnder. Level 3 component of ModelTree. */
    }

    #System part def VsCodeDiagramCommands {
        doc /* Commands sysml.diagram.*, sysml.newDiagram, sysml.showInDiagram, sysml.shownIn, sysml.addToActiveDiagram. Level 3 component of DiagramHost. */
    }

    #System part def VsCodeRequirementsCommands {
        doc /* Commands sysml.openRequirementsEditor, sysml.openConfigurationsTable, sysml.copyDocumentAnnotations. Level 3 component of RequirementsHost. */
    }

    #System part def VsCodeDodafCommands {
        doc /* Commands sysml.dodaf.generate, sysml.dodaf.addLibrary, sysml.nasaSe.addLibrary. Level 3 component of DodafGenerator. */
    }

    #System part def VsCodeProjectCommands {
        doc /* Commands sysml.initProject, sysml.libraries.addFolder and any other command no other group owns. Level 3 component of ExtensionHost. */
    }
}

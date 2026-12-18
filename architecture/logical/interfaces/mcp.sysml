/* Interface inventory: MCP agent tools. Owner: B2. Header and the seven tool groups were created by the architect; B2 adds one action def per tool, the port and interface defs of the surface, and the perform lines in the groups. */
package SysMLEditorMcp {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Every tool in schemas/mcp-tools.schema.json, with inputs and outputs, grouped by category. See CONVENTIONS.md, section MCP tool. Do not import SysMLEditorComponents here. */

    #System part def McpReadTools {
        doc /* Tools of category read: sysml_list_files, sysml_get_element_tree, sysml_get_element, sysml_validate, sysml_guide, sysml_related_elements, sysml_shown_in, sysml_relationship_kinds, sysml_delete_impact. Level 3 component of ToolHandlers. */
    }

    #System part def McpEditTools {
        doc /* Tools of category edit: create, delete, rename, set properties, relationships, transitions, repair, redefine, find and replace, duplicate, export package, state action, case members, variation, variant, visibility, expression. Level 3 component of ToolHandlers. */
    }

    #System part def McpDiagramTools {
        doc /* Tools of category diagram: list, read, create, add to, remove from, layout, aspect, view, show or hide members. Level 3 component of ToolHandlers. */
    }

    #System part def McpRequirementsTools {
        doc /* Tools of category requirements: read requirements document, create requirement, requirement part, read verification matrix. Level 3 component of ToolHandlers. */
    }

    #System part def McpDodafTools {
        doc /* Tool of category dodaf: sysml_dodaf_generate. Level 3 component of DodafGenerator. */
    }

    #System part def McpPhysicalTools {
        doc /* Tools of category physical: sysml_physical_extract, allocate, check. Level 3 component of PhysicalRunner. */
    }

    #System part def McpUiTools {
        doc /* Tools of category editor: sysml_get_editor_context and the sysml_ui_* tools. Level 3 component of UiDriver. */
    }
}

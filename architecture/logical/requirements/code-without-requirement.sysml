package CodeWithoutRequirement {
    doc /* Code and parts that no requirement of openspec/specs names. Each comment is about the leaf that owns the code and begins with "requirement missing" (a feature a user sees that has no requirement) or "internal" (a part that is not a feature of its own). This is a list for the maintainer; it is not a requirement and nothing satisfies it. */

    comment installerNoRequirement about BuildReleaseStructure::Installer /* requirement missing: scripts/install.sh installs the sysml binary, the extension, the skills and the MCP registration from a release; no spec states it. */
    comment nasaLibraryNoRequirement about ExtensionHostStructure::DodafGenerate /* requirement missing: the command "Add NASA SE Library" and resources/nasa-se (the NasaRequirement table of the requirements editor) have no requirement. */
    comment convertKindNoRequirement about ExtensionHostStructure::ModelEditHost /* requirement missing: the commands "Convert Kind...", "Reverse Relationship" (sysml.tree.reverse) and "Replace Reference..." (sysml.tree.replaceReference) have no requirement. */
    comment repairElementNoRequirement about RustCoreEditStructure::ModelEditTools /* requirement missing: the tool sysml_repair_element (edit_tools.rs) has no requirement. */
    comment zoomDetailNoRequirement about DiagramWebviewStructure::Renderer /* requirement missing: "Toggle Less Detail When Zoomed Out" (sysml.diagram.zoomDetail, zoom-detail.ts) and the focus on the neighbours of a selected element (focus.ts, #884) have no requirement. */
    comment editSupportInternal about ExtensionHostStructure::EditSupport /* internal: plan data and small checks shared by the edit commands; it has no feature of its own, only ARC-10 names it. */
    comment requirementsProtocolInternal about RequirementsWebviewStructure::RequirementsProtocol /* internal: the messages between the requirements editor and its page; only ARC-13 names it. */
    comment facadeInternal about RustCoreEditStructure::Facade /* internal: the module list and public re-exports of the core crate; CLI-03 names only the Diagnostic type that it exports. */
}

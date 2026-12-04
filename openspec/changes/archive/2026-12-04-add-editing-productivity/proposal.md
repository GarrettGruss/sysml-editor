## Why

Four editing gaps from the Cameo trade study slow architecture work: relationships need many steps to create (#54), the properties panel only exists inside the diagram and only for some elements (#55), names and documentation cannot be replaced in bulk (#57), and an inherited feature cannot be redefined from a usage (#58). They are planned together because they share the edit planner, the tree context menu and one properties surface.

## What Changes

- #54: a "Create Relationship" action on two selected diagram nodes, or on a tree element, that offers only the valid kinds and writes the relationship to the text.
- #55: a general properties panel for any element (name, kind, documentation, type, multiplicity, relationships), with inherited features read-only on a usage.
- #57: "Find and Replace in Model" with a preview, for names (through the rename planner) and documentation text, applied as one undoable edit.
- #58: "Redefine" on an inherited feature of a usage, which inserts a redefinition in the usage and leaves the definition untouched.
- Agent tools: `sysml_relationship_kinds` (query), `sysml_find_replace` (preview and apply), `sysml_redefine_feature`; `sysml_get_element` also reports relationships and inherited features. `sysml_create_relationship` is unchanged.

## Capabilities

### New Capabilities
- `model-editing`: relationship kinds, redefinition and find-and-replace planners.

### Modified Capabilities
- `diagram-editor`: Create Relationship from a selection.
- `model-tree-view`: Create Relationship, Redefine, Find and Replace actions; the properties panel.
- `agent-integration`: the tools above.

## Impact

- Follows `fix-diagram-editing` and the authoring changes; builds on `src/edit/` (`connect.ts`, `rename.ts`, `props.ts`, `specialize.ts`), `src/model/inherited.ts`, `src/diagram/protocol.ts` (`PropertyChanges`), `src/model-service/`, `src/agent-tools/`, and the `package.json` menus.
- Model edits are saved at once (D21); a model edit never saves diagram layout. Planners and the model index stay `vscode`-free.
- Decisions D96 to D103. Source issues: #54, #55, #57, #58.

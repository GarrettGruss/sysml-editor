# Tasks

Order: 1 (#58), 2 (#54), 3 (#57), 4 (#55). Each group is one PR; the panel comes last because it hosts the Redefine button and the relationships list.

## 1. Redefine an inherited feature (#58)

- [x] 1.1 Add `planRedefine` in `src/edit/redefine.ts`, export from `src/edit/index.ts`; tests in `src/edit/redefine.test.ts` for every scenario (definition text unchanged, result parses, refused cases)
- [x] 1.2 Service operation in `src/model-service/service.ts` and command `sysml.tree.redefine` (context menu on an inherited node, `package.json`); test in `src/model-service/redefine.test.ts`
- [x] 1.3 Agent tool `sysml_redefine_feature` in `src/agent-tools/edit-tools.ts`; `sysml_get_element` reports inherited features; tests in `src/agent-tools/redefine-tool.test.ts`
- [x] 1.4 Integration test in `test/integration/` for the tree action and the tree showing the redefinition

## 2. Create a relationship (#54)

- [ ] 2.1 `src/edit/relationship-kinds.ts` (table, reasons) over the existing planners; `src/edit/relationship-kinds.test.ts` for valid and invalid pairs
- [ ] 2.2 `relate` intent in `src/diagram/protocol.ts`, host handling in `src/diagram/diagram-editor.ts` (pick, one undo entry, no layout save); `src/diagram/relate.test.ts`
- [ ] 2.3 Context menu for two selected nodes in `src/webview/diagram/menu.ts`; test in `src/webview/diagram/menu.test.ts`
- [ ] 2.4 Tree action `sysml.tree.createRelationship` and target picker (`src/tree/`, `package.json`); test with a stubbed picker
- [ ] 2.5 Agent tool `sysml_relationship_kinds` in `src/agent-tools/`; test in `src/agent-tools/relationship-kinds-tool.test.ts`

## 3. Find and replace (#57)

- [ ] 3.1 `src/edit/find-replace.ts`: preview, names-only default with documentation opt-in, name replace merged from the rename planner, documentation replace, clash refusal; tests in `src/edit/find-replace.test.ts` including `*/` escaping
- [ ] 3.2 Command `sysml.findReplace`, preview list and one-step apply/undo in `src/model-service/service.ts`; test in `src/model-service/find-replace.test.ts`
- [ ] 3.3 Agent tool `sysml_find_replace` in `src/agent-tools/edit-tools.ts`; tests in `src/agent-tools/find-replace-tool.test.ts`

## 4. General properties panel (#55)

- [x] 4.1 Panel state builder (fields, relationships, inherited section, disabled reasons) in `src/model-service/properties.ts`, `vscode`-free; `src/model-service/properties.test.ts`
- [x] 4.2 Webview `src/webview/properties/` and sidebar view registration in `package.json`; message types shared with `PropertyChanges`; render test in `src/webview/properties/properties.test.ts`
- [x] 4.3 Selection from tree, diagram and text cursor; refresh on index revision; test in `src/model-service/properties-selection.test.ts`
- [x] 4.4 Wire edits to existing planners, the read-only inherited section and the Redefine button (uses group 1); tests per scenario
- [x] 4.5 Update README and the `sysml-modeling` skill text for the new tools and panel

# Tasks

Order (performance 21 and markdown preview 22 last): small and independent first (1 to 5), then tree and Properties (6 to 8), diagram canvas (9 to 11), authoring (12 to 16), requirements (17 to 18), validation and search (19 to 20), performance last (21). Each group is one PR.

## 1. Tree options (#70)

- [x] 1.1 Settings for sort order, qualified names and a Relations branch in `src/tree/`; unit test in `src/tree/options.test.ts`
- [x] 1.2 Tree refreshes at once on a setting change; integration test in `test/integration/`

## 2. Find in diagram (#68)

- [x] 2.1 Find box with next/previous and centred highlight in `src/webview/diagram/`; test in `src/webview/diagram/find.test.ts`

## 3. Duplicate (#379)

- [x] 3.1 `planDuplicate` in `src/edit/duplicate.ts`; tests for unique name, contents, refusal, multi-selection, undo
- [x] 3.2 Tree command, Ctrl+D and palette action, one undo step; test in `src/model-service/duplicate.test.ts` and an integration test
- [x] 3.3 Agent tool `sysml_duplicate_element`; test in `src/agent-tools/duplicate-tool.test.ts`

## 4. Deletion impact, shorthand, visibility, browser (#389)

- [x] 4.1 `planDeleteImpact` and Alt+Delete binding; test in `src/edit/delete-impact.test.ts`
- [x] 4.2 `parseShorthand` and label editing; test in `src/edit/shorthand.test.ts`
- [x] 4.3 Visibility field, model browser picker, nested redefinition path; tests in `src/edit/redefine.test.ts`
- [x] 4.4 Agent tools `sysml_delete_impact`, `sysml_set_visibility`; tool tests

## 5. Expressions (#387)

- [x] 5.1 `planSetExpression`, text span read in the index; test in `src/edit/expression.test.ts`
- [x] 5.2 Tree label, expression-internals filter, Properties field with Ctrl+Enter and Update; test in `src/model-service/properties.test.ts`
- [x] 5.3 Agent tool `sysml_set_expression`; tool test; update `docs/editing-coverage.md`

## 6. Tree selection, filters, move, libraries (#388)

- [x] 6.1 Selection follows into open diagrams (selection only); test in `src/diagram/selection-follow.test.ts`
- [x] 6.2 Filter toggles and Libraries category; unit test in `src/tree/filters.test.ts`
- [x] 6.3 Drag and drop move with refusal messages; integration test of the drop
- [x] 6.4 Read-only library edits refused; test in `src/model-service/readonly-library.test.ts`

## 7. Inheritance, structure and related elements (#60)

- [x] 7.1 Definition, usage and related-elements trees in `src/tree/`; unit test and an integration test; refresh on file change

## 8. Package export and templates (#65)

- [ ] 8.1 `planExportPackage` rewriting imports so references resolve; test in `src/edit/export-package.test.ts`
- [ ] 8.2 New-from-template and import wizard; integration test; agent tool `sysml_export_package` with a tool test

## 9. Canvas tools (#380)

- [x] 9.1 Palette search, snap toggle and helper lines in the webview; tests in `src/webview/diagram/`
- [x] 9.2 Drop-target feedback, row/column/grid arrange, same size; test; confirm no model edit or layout save

## 10. Visibility controls (#381, #64)

- [x] 10.1 Hide, fade, pin, filter menu, icon and inherited toggles; view-model tests
- [x] 10.2 Expose and recursive on the diagram, stored in `.sysmld`; serialization test in `src/diagram/`
- [x] 10.3 Display paths and selection modes (#64); test
- [x] 10.4 Agent tool `sysml_diagram_view`; tool test

## 11. Frames, banners, style (#63)

- [x] 11.1 Frame, banner and node style in the file format and webview; round-trip test; test that a model edit does not save the file

## 12. Action flow authoring (#382)

- [x] 12.1 Start and done from the palette, items compartment with add item; planner tests and a diagram test
- [x] 12.2 Update `docs/editing-coverage.md`; agent tool coverage test

## 13. Connectors (#384)

- [x] 13.1 Port direction at creation and change; planner tests
- [x] 13.2 Interface usage, binding, allocation, subsetting, redefinition edge styles; planner and view-model tests; refused pairs
- [x] 13.3 Agent tool coverage and `docs/editing-coverage.md`

## 14. State authoring (#383)

- [x] 14.1 Start/done, entry/do/exit planners; tests
- [x] 14.2 Transition compartment and exhibit state; diagram and planner tests; agent tool test

## 15. Occurrences and variability (#393)

- [ ] 15.1 `timeslice` and `snapshot` planners, drawing and tree; tests
- [ ] 15.2 `variation` and `variant` planners; tests; agent tool `sysml_create_variation`
- [ ] 15.3 Configurations table with one row per feature path; test in `src/requirements/configurations.test.ts`

## 16a. Editor context and lasso select (#403, #404)

- [x] 16a.1 Selection state for tree, requirements and text plus `lastSurface`; additive output schema; tests in `src/agent-tools/editor-context.test.ts`
- [x] 16a.2 Integration test: select in tree, requirements editor and text, and read the context
- [x] 16a.3 `src/webview/diagram/lasso.ts` polygon hit tests; unit tests in `src/webview/diagram/lasso.test.ts`
- [x] 16a.4 Lasso toggle and Alt-drag, Shift add, Esc cancel; integration test of the gesture and that `selected` reports it

## 16. Agent tools for new kinds and use cases (#378)

- [x] 16.2 `use case def`, `use case`, actor, subject and `include` in `sysml_create_element`, `sysml_add_case_member`, `sysml_create_relationship`, `sysml_relationship_kinds`; handler tests in `src/agent-tools/use-case-tool.test.ts`
- [x] 16.3 Use case, actor and include palette items; palette test; update the sysml-modeling guide

- [ ] 16.1 `sysml_create_timeslice` and related handlers; handler tests; agent testability coverage test

## 17. Requirement parts (#385)

- [ ] 17.1 Require/assume constraints, stakeholders, framed concerns planners; tests including invalid references
- [ ] 17.2 Compartments in the requirements editor and diagram; agent tool `sysml_requirement_part`; tool test

## 18. Requirements table rows (#386)

- [ ] 18.1 Remove from table (table state only), add sub-requirement, hierarchy toggle; tests in `src/requirements/`

## 19. Validation (#390)

- [x] 19.1 `src/diagnostics/spec-rules.ts`, single incomplete-redefinition error; unit tests including fixtures with no false positives
- [x] 19.2 Problems panel and `sysml_validate` report rule id and element; tool test

## 20. Queries and shown-in (#391)

- [ ] 20.1 `under:` search scope; test; list diagrams and tables showing an element with open and delete; integration test
- [ ] 20.2 Agent tools `sysml_related_elements`, `sysml_shown_in`; tool tests

## 21. Performance (#392)

- [x] 21.1 Generated 10 MB model scale test with recorded times; `npm test`
- [x] 21.2 1,000-element diagram culling and 2,000-diagram lazy listing; tests; fix or file hot paths; document budgets

## 22. Markdown preview (#402)

- [ ] 22.1 markdown-it plugin marking `.sysmld` links; unit test in `src/markdown/plugin.test.ts`
- [ ] 22.2 Host resolver sending diagram data or an error message (`vscode`-free core); test in `src/markdown/resolve.test.ts`
- [ ] 22.3 Preview script with the read-only renderer; integration test for a working link, a missing file and a live update

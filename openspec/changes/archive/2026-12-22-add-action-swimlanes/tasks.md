# Tasks

Each numbered group is one pull request. Group 1 depends on nothing. Group 2 needs groups 6 and 7 of `add-layout-groups`; group 3 needs group 2.

## 1. Variant and portion notation (#865)
Touches: `src/diagram/view-model.ts`, `src/webview/diagram/svg.ts`, `legend.ts`, `crates/sysml-core/src/tools/diagram_model.rs`, parity goldens, tests.
- [x] 1.1 `variants`, `timeslices` and `snapshots` compartments (D227, D228)
- [x] 1.2 Derived variant and portion lines in the view model and in the Rust description (D229)
- [x] 1.3 The two line symbols, compared with the images of the standard; legend entries
- [x] 1.4 Tests on the shared models; goldens updated by hand and listed in the pull request

## 2. Lanes: assignment, layout, drawing
Touches: `src/webview/diagram/swimlanes.ts` (new), `layout.ts`, `svg.ts`, `src/diagram/view-model.ts` (performer of an action), tests.
- [x] 2.1 Lane of each node, lane order and headers (D223); one test per rule
- [x] 2.2 Rows and columns (D224); tests: every action is inside its lane, lanes share top and bottom, the standard's four-action example gives its two rows
- [x] 2.3 Dashed lanes with headers; start and done outside; lines across lanes routed and counted

## 3. Lanes: setting, tools, editor
Touches: `src/diagram/create.ts`, `agent/diagram-tools.ts`, `commands.ts`, `package.json`, `src/webview/diagram/interaction.ts`, `crates/sysml-core/src/tools/diagram_model.rs`, `diagram_tools.rs`, `diagram_list.rs`, `docs/diagram-format.md`, `src/skills/sysml-modeling/SKILL.md`, parity goldens, tests.
- [x] 3.1 `style.swimlanes` and its default for new views, in both languages; tests with 1, 2, 6 and 7 performers (D226)
- [x] 3.2 Toolbar button and command; drop in another lane (D225)
- [x] 3.3 `swimlanes` argument, `lanes` in the answers, the note above 6 performers, `swimlanes` in the diagram list; goldens updated by hand
- [x] 3.4 Integration test: a flow with three performers opens with three lanes and the right actions in each
- [x] 3.5 Document swimlanes and the variant and portion notation

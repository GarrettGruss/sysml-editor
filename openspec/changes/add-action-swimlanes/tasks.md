# Tasks

Each numbered group is sized for one agent PR and names the files it touches. Groups 2 and 3 depend on `add-layout-groups` groups 1 and 2 (the `groups` key and the group engine); group 1 and group 4 do not.

## 1. Mockup
Touches: `docs/mockups/swimlanes.html`, `docs/mockups/index.html`.
- [x] 1.1 Static mockup: one flow, three performers, before and after (written with this change)
- [ ] 1.2 Maintainer approval of the mockup before group 3 starts

## 2. Lane derivation and layout
Touches: `src/webview/diagram/layout-groups.ts` (the `lanes` algorithm; coordinate with `add-layout-groups` group 2), new `src/webview/diagram/swimlanes.ts`, `swimlanes.test.ts`, `src/diagram/` view model for performers.
- [ ] 2.1 Performer of each action from the model; lane list, order and the root lane (D223); unit tests for performer, no performer, control nodes, order
- [ ] 2.2 `lanes` container algorithm and the `lanes` preset (D222, D224); tests that every action stays in its lane and all lanes share top and bottom
- [ ] 2.3 Lines across lanes use the group router; crossings counted (D224)

## 3. Drawing, setting and tools
Touches: `src/webview/diagram/renderer.ts`, `interaction.ts`, `src/diagram/agent/diagram-tools.ts`, `crates/sysml-core/src/tools/diagram_tools.rs`, `crates/sysml-core/src/diagram/` (style key), `docs/diagram-format.md`, `crates/sysml-core/tests/tools_parity.rs`.
- [ ] 3.1 Draw lane headers (`«performer»`, name, type) and borders; drag returns the node to its lane with the notice (D225)
- [ ] 3.2 `style.swimlanes`, toolbar toggle and commands Show/Hide Swimlanes; default for new flows (D226)
- [ ] 3.3 `swimlanes` argument of `sysml_diagram_view` and `sysml_layout_diagram`; answer lists lanes; update parity goldens by hand and list them in the PR
- [ ] 3.4 Integration test: open a flow with three performers, three lanes with the right actions (one VS Code run at a time)

## 4. Variant and time slice notation
Touches: `src/diagram/view-model.ts` (derived lines), `src/webview/diagram/renderer.ts` (keywords, compartments, line styles), `crates/sysml-core/src/tools/diagram_tools.rs` (derived lines in the description), `crates/sysml-core/tests/tools_parity.rs`, tests.
- [ ] 4.1 `«variation»` and `«variant»` keywords, variants compartment (D227)
- [ ] 4.2 Derived variant line when both ends are drawn; in both the view model and the Rust description (D227, D229)
- [ ] 4.3 `timeslices` and `snapshots` compartments and the derived `«portion»` line (D228)
- [ ] 4.4 Fixtures from D229; golden updates listed in the PR

## 5. Docs and skill
Touches: `docs/diagram-format.md` (if not yet), `src/skills/sysml-modeling/SKILL.md`, `README.md`.
- [ ] 5.1 Describe swimlanes and the variant and portion notation, with the open points of the standard

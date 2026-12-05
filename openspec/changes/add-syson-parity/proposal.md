## Why

A comparison with Eclipse SysON (MBSE study, 2026-12-04) found gaps in diagram authoring, requirements authoring, the tree, editing aids, validation, search and scale. Six older Cameo-study issues overlap the same surfaces. They are planned as one change for v0.8.0 because they share the edit planner, the diagram protocol and the tree.

## What Changes

- Editing aids: duplicate an element or node (#379); label shorthand, deletion impact report with Alt+Delete, visibility, model browser, nested redefinition (#389); expressions in tree and Properties with an expression editor (#387).
- Diagram canvas: palette search, drop-target feedback, snap toggle, helper lines, row/column/grid arrange, same size (#380); hide, fade, pin, filter menu, icon and inherited toggles, expose a package (#381); find in diagram (#68); display paths on demand and selection modes (#64); frames, banners and style properties (#63).
- Diagram authoring: start and done nodes and an items compartment in action flows (#382); state authoring, entry/do/exit, transition compartments, exhibit states (#383); port direction, interface usages, binding connectors, allocation and subsetting edges (#384); occurrences and variability with a configurations table (#393).
- Requirements: `require`/`assume` constraints, stakeholders, `frame concern` (#385); table row actions (#386).
- Tree and project: selection follows into diagrams, filters, drag-and-drop move, Libraries category, read-only libraries (#388); inheritance and structure trees with related elements (#60); sort, qualified names, relations branch (#70); package export and new-from-template (#65).
- Validation and search: specification validation constraints and a single incomplete-redefinition error (#390); selection-scoped queries and diagrams/tables that show an element (#391).
- Agent tools and palette for use cases, actors and `include` (#378); read-only diagrams in the Markdown preview (#402).
- Editor context reports tree, requirements and text selections (#403); lasso select in the diagram (#404).
- Scale: 10 MB / 150,000-element model and 1,000-element diagram budgets (#392).
- Agent tools for each of the above (see design D107 to D123).

## Capabilities

### New Capabilities
- `markdown-preview` : Markdown preview diagrams (#402).

### Modified Capabilities
- `diagram-editor`: canvas tools, visibility, find, paths, frames, new element kinds, connectors.
- `model-tree-view`: selection follow, filters, move, Libraries, trees, options, search, expressions.
- `model-editing`: duplicate, shorthand, impact report, nested redefinition, visibility, expressions, export, validation.
- `requirements-editor`: constraints, stakeholders, concerns, row actions, configurations table.
- `agent-integration`: new tools and validation output.
- `diagram-files`: stored visibility, pin, style, frame and banner.
- `model-synchronization`: scale budgets.


## Impact

- Touches `src/edit/`, `src/model/`, `src/diagnostics/`, `src/diagram/` (protocol, serialization), `src/webview/diagram/`, `src/webview/requirements/`, `src/tree/`, `src/model-service/`, `src/agent-tools/`, `package.json`, `docs/editing-coverage.md`.
- Model edits are saved at once; layout, style, visibility, pin and table-only state stay in memory until the user saves. Planners, index, diagnostics and tool handlers stay `vscode`-free.
- Decisions D107 to D123. Source issues: #60, #63, #64, #65, #68, #70, #378 to #393, #402, #403, #404.

## Out of scope

- Anything needing a server or several users: sharing a diagram link, collaboration, a hosted library registry. Library import is by local folder only (#388).
- Bugs #394, #149, #158 and the diagram open budget #395.
- A general query language beyond the documented filters (#391); full OCL-style evaluation of expressions.

# v0.12.0 acceptance (#591): architecture of this repository, final run

Case: `test/acceptance/cases/architecture/case.md`. The model also holds the repository's OpenSpec requirements decomposed into SysML requirements, each satisfied by components (303 requirements, 525 criteria, 684 satisfy links, 64 requirements and satisfaction diagrams). Branch `acceptance/architecture-v2`, extension commit `dd066f10`. Four grading rounds for the architecture and two for the requirements; builders Sonnet (high effort), graders Opus (low effort). Skills used: sysml-modeling `ea67cf22`, sysml-dodaf `6f50f177`, sysml-tutor `9de9d517`, sysml-ui-testing `8e3ee4b3` (last commit touching each `src/skills/` folder). This run replaces the earlier, thinner snapshot of the same case.

## Scores

| Metric | Round 1 | Round 2 | Round 3 | Round 4 |
|---|---:|---:|---:|---:|
| Completeness | 5 | 5 | 5 | 5 |
| Traceability | 4 | 5 | 5 | 5 |
| Decomposition | 3 | 4 | 5 | 5 |
| Interface consistency | 4 | 4 | 4 | 5 |
| Diagram readability | 3 | 3 | 3 | 4 |
| Requirements completeness | – | – | – | 5 |
| Requirements text fidelity | – | – | – | 5 |
| Requirements decomposition | – | – | – | 5 |
| Requirements satisfaction | – | – | – | 4.5 |
| Requirements diagram readability | – | – | – | 4 |

Verdict (round 4): ready to publish as the v0.12.0 acceptance result; no blocking defect.

## Mechanical checks (round 4)

- `sysml check --strict --project architecture`: 43 files, 0 errors, 0 warnings; IDs 25300 kept, 0 added, 0 orphaned.
- `sysml physical check`: 0 errors, 4 warnings, all `physical-allocation-glob-empty` for the four globs the case allows (`deploy-branch-only.yml`, `esbuild.mjs`, `cli/build.mjs`, `scripts/install.sh`; issue #729).
- `sysml physical extract`: `physical/model.sysml: unchanged (5951 elements)`.
- No module is owned by two leaf components; every flow checks against its workflow or code (release flow: 4 steps, 11 messages).

## Coverage (recounted from the code by the grader)

| Inventory | Modelled |
|---|---|
| CLI top-level commands (27 plus help; 36 command elements in the model, counting subcommands) | 28/28 |
| MCP tools (`schemas/mcp-tools.schema.json`) | 53/53 |
| VS Code commands (`package.json`) | 90/90 |
| VS Code settings | 24/24 |
| Custom LSP methods (`sysml/*`, `model/*`) | 14/14 |
| Webview messages | 63/63 |
| File formats | 8/8 |
| User flows (activity and sequence view each) | 15/15 |
| State machines | 3/3 |

The LSP, webview message and format counts are from the round 2 and 3 reports; round 4 states the rest as unchanged.

## Model size

- 11 subsystems, 155 leaf components (3 levels, single ownership).
- 183 logical functions, 36 CLI commands, 53 MCP tools, 90 VS Code commands, each performed by one component.
- 818 allocations to code (323 module targets and 11 globs for components; functions, commands and tools to modules or entry points).
- 15 flows with 196 steps and 269 messages; 3 state machines.
- 274 pair interface definitions and 265 interface usages inside the structure (architecture check reports no violation).
- 61 `.sysml` files (17 of them requirements), 194 diagrams (130 architecture, 23 requirements trees, 41 satisfaction views).
- 303 requirements with 525 acceptance criteria and 684 `satisfy` links (see Requirements below).

## What each round fixed

1. Round 1 (3 to 5): baseline. TypeScript copies sat under the Rust core, about 20 modules had two leaf owners, core structure diagrams had 44 to 97 crossings, wrong `mcp install` trace, duplicate def.
2. Round 2: TypeScript core became its own subsystem, single ownership of modules, cross-core and wrong traces fixed, EditPlanner split.
3. Round 3: flow payloads typed by the format and item defs, steps messaged, double ownership through command groups removed, activity views added, L2 views split.
4. Round 4: release flow ordering matches `release.yml`, tutor flow goes through bridge and server, `server.json` writer modelled, coarse allocations made precise, crowded L2, L3 and allocation views split.

## Remaining polish (round 4)

1. LanguageServerLifecycle state view: 20 crossings.
2. Views at 8 or 9 crossings: AllocationTsDiagramModelHost, L2_TypeScriptCore (boundary bindings drawn outside the frame), AllocationTsDodafViews, AllocationTsRequirements, the system context, L3_ExtensionHost_DiagramHost_Storage, L3_MarkdownPreview_MarkdownPlugin.
3. Activity views have no swimlanes (colour legend in the frame title only).
4. Command allocations point to registration tables, not handlers.
5. Editor: the crossing count is missing on reopen for some views, and untouched allocation views changed crossings (0 to 7) because allocate lines now leave the side of the box.

## Issues filed by this run

Issues found by the run and its parents, newest milestone state from GitHub on 2026-12-18 (#138, #186, #308 and #565 matched the search but belong to earlier runs and are left out):

- #591 Acceptance: sysml-physical on this repository (Rust and TypeScript sources) (v0.12.0, open)
- #729 sysml physical: extract .js/.mjs, and file-level elements for non-code files (shell, YAML) (v0.13.0, open)
- #730 physical architecture-check ignores hierarchy and usage typing (1,237 false violations on architecture/) (v0.12.0, open)
- #731 Diagrams draw no line for @Allocation records (allocation views show no links) (v0.12.0, open)
- #734 sysml physical (Rust): cross-crate use edges are dropped and mod declarations count as dependencies (v0.12.0, open)
- #736 sysml server: --socket, --log-level and bare 'sysml server' advertised but exit 3 'not implemented yet' (v0.13.0, open)
- #737 Feature is not allowed in Action when a parameter is named with a reserved word (type, ref) (v0.13.0, closed)
- #738 Paths through a redefined nested part resolve inconsistently in succession and message ends (v0.13.0, open)
- #739 sysml check prints 'ids: 0 kept, 0 added' when a file has a syntax error (v0.13.0, open)
- #740 Editor MCP tools: modal 'file changed on disk' dialog not reported in prompts (sysml_ui_command save) (v0.13.0, open)
- #741 sysml_layout_diagram on a diagram that is not open returns applied:none with no explanation (v0.13.0, open)
- #742 sysml_create_diagram: elements limited to direct members of the root; edges must be listed (v0.13.0, open)
- #743 sysml_create_diagram: quoted name for a plain identifier does not resolve (SysMLEditorLsp::'initialize') (v0.13.0, open)
- #744 State transition view: some transition lines routed past the right edge of the frame and clipped (v0.13.0, closed)
- #745 sysml physical allocate: explicit --glob, brace lists, and a batch form (v0.13.0, open)
- #746 Text rename (F2 / textDocument/rename) is applied but not saved (v0.13.0, open)
- #747 Layering for TypeScript-core removal: webview imports the edit planner, core imports extension-host diagram code (v0.13.0, open)
- #748 sysml physical extract: honour .gitignore so a local build and CI extract the same files (v0.13.0, open)
- #749 physical check: a file whose docs mention @Allocation is treated as an allocation file and dropped from the logical model (v0.12.0, open)
- #750 physical extract (Rust): path-qualified calls into another workspace crate produce no edge (v0.12.0, open)
- #752 CLI routes edits to another workspace's live server when a folder holds a copied .sysml/server.json (v0.12.0, open)
- #754 Live language server does not reload a .sysml file changed on disk (git checkout) while it is not open (v0.13.0, open)
- #755 sysml_read_diagram on an open diagram lists no derived allocate edges (v0.13.0, open)
- #756 sysml_remove_from_diagram on a package node also removes its nested member nodes (v0.13.0, open)
- #757 Rebuilding a closed diagram at the same path intermittently keeps only part of the nodes and no allocation lines (v0.13.0, open)
- #758 sysml_layout_diagram accepts only direction down or right (v0.13.0, open)
- #759 sysml_read_diagram on a closed diagram sometimes returns no crossings field (v0.13.0, open)
- #760 Auto layout: hub-aware ordering for interconnection diagrams with many interfaces on one part (v0.13.0, open)
- #761 sysml_ui_command does not allow workbench.action.closeAllEditors (v0.13.0, open)
- #762 sysml check does not report two definitions with the same name in one package (v0.13.0, open)
- #763 physical check: optional rule that each module is allocated to exactly one leaf component (v0.13.0, open)
- #764 Router crosses lines that fan out from one node to a column of targets (v0.13.0, open)
- #765 Crossing count counts lines that share an endpoint or run from the same node (v0.13.0, open)
- #766 sysml_list_diagrams reports open: false for a diagram that is open (v0.13.0, open)
- #767 sysml_add_to_diagram silently adds nothing for an unquoted keyword-named part in a qualified name (v0.13.0, open)
- #768 Action-flow diagram rooted on a part def (v0.13.0, open)
- #769 sysml_layout_diagram replaces a better stored layout and leaves the diagram unsaved even when the result is worse (v0.13.0, open)
- #770 Dragging a state node does not re-route its transitions (v0.13.0, open)
- #771 Diagram banner is drawn above and below the diagram; frame title limited to 200 characters (v0.13.0, open)
- #772 Interconnection views draw boundary-port delegation lines outside the frame (v0.13.0, open)
- #773 State-machine layout: auto-layout gives many crossings (v0.13.0, open)

## Requirements (decomposition and satisfaction)

Source: the 11 OpenSpec main specs (`openspec/specs/`) plus the delta specs of the unarchived changes (those of rewrite-language-server, add-text-first-authoring, add-logical-physical-model, add-project-manifest and add-agent-acceptance hold the six capabilities not yet in `openspec/specs/`; MODIFIED requirements use the modified text). The model files are `logical/requirements/*.sysml`, one per capability: capability, then requirement, then acceptance criterion, each requirement carrying its source spec and a status, and `satisfy` links to the components that implement it.

| Code | Capability | Source spec | Requirements | Criteria | Proposed or out of scope | Satisfied | Satisfy links |
|---|---|---|---:|---:|---:|---:|---:|
| SYNC | model-synchronization | `openspec/specs/model-synchronization/spec.md` | 16 | 26 | 0 | 16 | 37 |
| EDIT | model-editing | `openspec/specs/model-editing/spec.md` | 11 | 20 | 0 | 11 | 21 |
| TREE | model-tree-view | `openspec/specs/model-tree-view/spec.md` | 28 | 52 | 0 | 28 | 52 |
| DGF | diagram-files | `openspec/specs/diagram-files/spec.md` | 14 | 25 | 0 | 14 | 38 |
| DGE | diagram-editor | `openspec/specs/diagram-editor/spec.md` | 91 | 153 | 0 | 91 | 214 |
| REQ | requirements-editor | `openspec/specs/requirements-editor/spec.md` | 34 | 49 | 0 | 34 | 81 |
| AGT | agent-integration | `openspec/specs/agent-integration/spec.md` | 48 | 96 | 1 | 47 | 112 |
| DODD | dodaf-document | `openspec/specs/dodaf-document/spec.md` | 4 | 4 | 0 | 4 | 9 |
| DODL | dodaf-library | `openspec/specs/dodaf-library/spec.md` | 3 | 3 | 0 | 3 | 7 |
| DODT | dodaf-tables | `openspec/specs/dodaf-tables/spec.md` | 3 | 3 | 0 | 3 | 6 |
| MDP | markdown-preview | `openspec/specs/markdown-preview/spec.md` | 2 | 3 | 0 | 2 | 7 |
| CLI | cli | `openspec/changes/rewrite-language-server/specs/cli/spec.md` | 12 | 25 | 0 | 12 | 26 |
| LS | language-server | `openspec/changes/rewrite-language-server/specs/language-server/spec.md` | 9 | 22 | 0 | 9 | 26 |
| TFA | text-first-authoring | `openspec/changes/add-text-first-authoring/specs/text-first-authoring/spec.md` | 4 | 4 | 1 | 3 | 6 |
| PHYS | physical-model | `openspec/changes/add-logical-physical-model/specs/physical-model/spec.md` | 5 | 9 | 0 | 5 | 12 |
| PROJ | project-manifest | `openspec/changes/add-project-manifest/specs/project-manifest/spec.md` | 13 | 25 | 0 | 13 | 30 |
| ACC | agent-acceptance | `openspec/changes/add-agent-acceptance/specs/agent-acceptance/spec.md` | 6 | 6 | 6 | 0 | 0 |
| | Total | | 303 | 525 | 8 | 295 | 684 |

- 295 requirements are implemented and each is satisfied by at least one component (684 links in all).
- 1 proposed: TFA-04 (unsaved-buffer notice for `.sysml` documents; task 3.1 of add-text-first-authoring is open).
- 7 out of scope, with a reason in the model: ACC-01 to ACC-05 (issue template, skill, grader and statistics are acceptance tooling), ACC-06 (runs need VS Code, a process rule) and AGT-30 (a coverage table and a test rerun, not product behaviour).

### Grading

- Round 1 (model only): requirements 303/303 and criteria 525/525, texts identical to the sources, all 296 then-implemented requirements linked. Found: ACC-06 marked implemented and satisfied by `mcpDiscoveryFile` (wrong; now out of scope without a link), contradictory comments on ACC-01..05 (fixed), `svgNotation` added as a blanket co-satisfier of 54 requirements (removed where another component does the work, each removal commented), DGE-13 lacking the core edit planner (memberEditor and refactorEditor now linked). Scores 5, 5, 5 and satisfaction 4.
- Round 2 (model, diagrams, documents, final): defects fixed, 303 and 525 unchanged, every requirement in exactly one tree and all 684 satisfy statements drawn once. Scores below.
- Sampled links: 27 in round 1 (22 correct, 4 coarse, 1 wrong) and 15 new in round 2 (12 correct, 3 coarse, 0 wrong); 34 of 42 correct, 7 coarse, 1 wrong (fixed). Coarse: DGE-80, DGF-05, REQ-27 and the `svgNotation` links.
- `sysml check --strict --project architecture`: 60 files, 0 errors, 0 warnings, IDs kept. `physical check`: 0 errors, the same 4 empty-glob warnings. `physical extract`: unchanged.

Remaining polish (round 2):

1. SatisfactionCore_ToolHandlers_Part1 is a very wide two-row strip, illegible at fit-to-window; re-lay out as columns.
2. Tree grids are not in ID order.
3. A few interaction-only `svgNotation` links remain (multiSelectWithModifiers, ctrlDragPinsANode, realPointerGestures, inlineRename, outsideClickConfirmsARoute).
4. Matrix tool: outOfScope requirements show "not satisfied", and the Status column mixes satisfaction and verification.
5. The sysmld JSON Schema and `requirements.css` are not modelled as allocated files (DGF-05, REQ-27).
6. The 4 empty physical allocation globs (as in the structure model).

### Tool fixes and issues

Fixed in v0.12.0 by this run: #780 (nested requirements in the document tool) and #781 (matrix roll-up counts read "child requirements"; attribute columns filled), merged as PR #782. Filed: #783 (diagram tools cannot draw `satisfy` lines owned by another package), #784, #785, #786. Comments added on #687 (uncapped document export), #742 (create_diagram limited to direct members) and #761.

### Documents and matrices

Exported with `sysml_read_requirements_document` and `sysml_read_verification_matrix` (markdown). The AgentIntegration and DiagramEditor documents are cut at the tool's 60,000-character cap; an uncapped export is #687 (v0.13.0).

| Capability | Document | Verification matrix |
|---|---|---|
| model-synchronization | [document](requirements/document/ModelSynchronization.md) | [matrix](requirements/matrix/ModelSynchronization.md) |
| model-editing | [document](requirements/document/ModelEditing.md) | [matrix](requirements/matrix/ModelEditing.md) |
| model-tree-view | [document](requirements/document/ModelTreeView.md) | [matrix](requirements/matrix/ModelTreeView.md) |
| diagram-files | [document](requirements/document/DiagramFiles.md) | [matrix](requirements/matrix/DiagramFiles.md) |
| diagram-editor | [document](requirements/document/DiagramEditor.md) (truncated, #687) | [matrix](requirements/matrix/DiagramEditor.md) |
| requirements-editor | [document](requirements/document/RequirementsEditor.md) | [matrix](requirements/matrix/RequirementsEditor.md) |
| agent-integration | [document](requirements/document/AgentIntegration.md) (truncated, #687) | [matrix](requirements/matrix/AgentIntegration.md) |
| dodaf-document | [document](requirements/document/DodafDocument.md) | [matrix](requirements/matrix/DodafDocument.md) |
| dodaf-library | [document](requirements/document/DodafLibrary.md) | [matrix](requirements/matrix/DodafLibrary.md) |
| dodaf-tables | [document](requirements/document/DodafTables.md) | [matrix](requirements/matrix/DodafTables.md) |
| markdown-preview | [document](requirements/document/MarkdownPreview.md) | [matrix](requirements/matrix/MarkdownPreview.md) |
| cli | [document](requirements/document/Cli.md) | [matrix](requirements/matrix/Cli.md) |
| language-server | [document](requirements/document/LanguageServer.md) | [matrix](requirements/matrix/LanguageServer.md) |
| text-first-authoring | [document](requirements/document/TextFirstAuthoring.md) | [matrix](requirements/matrix/TextFirstAuthoring.md) |
| physical-model | [document](requirements/document/PhysicalModel.md) | [matrix](requirements/matrix/PhysicalModel.md) |
| project-manifest | [document](requirements/document/ProjectManifest.md) | [matrix](requirements/matrix/ProjectManifest.md) |
| agent-acceptance | [document](requirements/document/AgentAcceptance.md) | [matrix](requirements/matrix/AgentAcceptance.md) |

### Requirements trees (23)

One tree per capability, split above 25 requirements; containment is drawn as nesting. Crossings are 0 for all.

| Diagram | Crossings | Files |
|---|---:|---|
| AgentAcceptanceRequirements | 0 | [sysmld](model/diagrams/requirements/AgentAcceptanceRequirements.sysmld), [svg](svg/requirements/AgentAcceptanceRequirements.svg) |
| AgentIntegration_1 | 0 | [sysmld](model/diagrams/requirements/AgentIntegration_1.sysmld), [svg](svg/requirements/AgentIntegration_1.svg) |
| AgentIntegration_2 | 0 | [sysmld](model/diagrams/requirements/AgentIntegration_2.sysmld), [svg](svg/requirements/AgentIntegration_2.svg) |
| CliRequirements | 0 | [sysmld](model/diagrams/requirements/CliRequirements.sysmld), [svg](svg/requirements/CliRequirements.svg) |
| DiagramEditor_1 | 0 | [sysmld](model/diagrams/requirements/DiagramEditor_1.sysmld), [svg](svg/requirements/DiagramEditor_1.svg) |
| DiagramEditor_2 | 0 | [sysmld](model/diagrams/requirements/DiagramEditor_2.sysmld), [svg](svg/requirements/DiagramEditor_2.svg) |
| DiagramEditor_3 | 0 | [sysmld](model/diagrams/requirements/DiagramEditor_3.sysmld), [svg](svg/requirements/DiagramEditor_3.svg) |
| DiagramEditor_4 | 0 | [sysmld](model/diagrams/requirements/DiagramEditor_4.sysmld), [svg](svg/requirements/DiagramEditor_4.svg) |
| DiagramFilesRequirements | 0 | [sysmld](model/diagrams/requirements/DiagramFilesRequirements.sysmld), [svg](svg/requirements/DiagramFilesRequirements.svg) |
| DodafDocumentRequirements | 0 | [sysmld](model/diagrams/requirements/DodafDocumentRequirements.sysmld), [svg](svg/requirements/DodafDocumentRequirements.svg) |
| DodafLibraryRequirements | 0 | [sysmld](model/diagrams/requirements/DodafLibraryRequirements.sysmld), [svg](svg/requirements/DodafLibraryRequirements.svg) |
| DodafTablesRequirements | 0 | [sysmld](model/diagrams/requirements/DodafTablesRequirements.sysmld), [svg](svg/requirements/DodafTablesRequirements.svg) |
| LanguageServerRequirements | 0 | [sysmld](model/diagrams/requirements/LanguageServerRequirements.sysmld), [svg](svg/requirements/LanguageServerRequirements.svg) |
| MarkdownPreviewRequirements | 0 | [sysmld](model/diagrams/requirements/MarkdownPreviewRequirements.sysmld), [svg](svg/requirements/MarkdownPreviewRequirements.svg) |
| ModelEditingRequirements | 0 | [sysmld](model/diagrams/requirements/ModelEditingRequirements.sysmld), [svg](svg/requirements/ModelEditingRequirements.svg) |
| ModelSynchronizationRequirements | 0 | [sysmld](model/diagrams/requirements/ModelSynchronizationRequirements.sysmld), [svg](svg/requirements/ModelSynchronizationRequirements.svg) |
| ModelTreeView_1 | 0 | [sysmld](model/diagrams/requirements/ModelTreeView_1.sysmld), [svg](svg/requirements/ModelTreeView_1.svg) |
| ModelTreeView_2 | 0 | [sysmld](model/diagrams/requirements/ModelTreeView_2.sysmld), [svg](svg/requirements/ModelTreeView_2.svg) |
| PhysicalModelRequirements | 0 | [sysmld](model/diagrams/requirements/PhysicalModelRequirements.sysmld), [svg](svg/requirements/PhysicalModelRequirements.svg) |
| ProjectManifestRequirements | 0 | [sysmld](model/diagrams/requirements/ProjectManifestRequirements.sysmld), [svg](svg/requirements/ProjectManifestRequirements.svg) |
| RequirementsEditor_1 | 0 | [sysmld](model/diagrams/requirements/RequirementsEditor_1.sysmld), [svg](svg/requirements/RequirementsEditor_1.svg) |
| RequirementsEditor_2 | 0 | [sysmld](model/diagrams/requirements/RequirementsEditor_2.sysmld), [svg](svg/requirements/RequirementsEditor_2.svg) |
| TextFirstAuthoringRequirements | 0 | [sysmld](model/diagrams/requirements/TextFirstAuthoringRequirements.sysmld), [svg](svg/requirements/TextFirstAuthoringRequirements.svg) |

![Requirements tree, CLI](svg/requirements/CliRequirements.svg)

### Satisfaction views (41)

Per subsystem, split by leaf group at 20 requirements or fewer; each draws the `satisfy` lines from components to requirements, 684 in total. The 41 views were generated from the model by script, because the tools could not draw `satisfy` lines owned by another package (#783), then laid out and saved in the editor.

| Diagram | Crossings | Files |
|---|---:|---|
| SatisfactionCli_BackendAndInspectCommands | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionCli_BackendAndInspectCommands.sysmld), [svg](svg/satisfaction/SatisfactionCli_BackendAndInspectCommands.svg) |
| SatisfactionCli_FrontEndAndServerCommands | 2 | [sysmld](model/diagrams/satisfaction/SatisfactionCli_FrontEndAndServerCommands.sysmld), [svg](svg/satisfaction/SatisfactionCli_FrontEndAndServerCommands.svg) |
| SatisfactionCore_DiagramSerializerAndParser | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionCore_DiagramSerializerAndParser.sysmld), [svg](svg/satisfaction/SatisfactionCore_DiagramSerializerAndParser.svg) |
| SatisfactionCore_EditPlanner_Part1 | 1 | [sysmld](model/diagrams/satisfaction/SatisfactionCore_EditPlanner_Part1.sysmld), [svg](svg/satisfaction/SatisfactionCore_EditPlanner_Part1.svg) |
| SatisfactionCore_EditPlanner_Part2 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionCore_EditPlanner_Part2.sysmld), [svg](svg/satisfaction/SatisfactionCore_EditPlanner_Part2.svg) |
| SatisfactionCore_EditPlanner_Part3 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionCore_EditPlanner_Part3.sysmld), [svg](svg/satisfaction/SatisfactionCore_EditPlanner_Part3.svg) |
| SatisfactionCore_EditPlanner_Part4 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionCore_EditPlanner_Part4.sysmld), [svg](svg/satisfaction/SatisfactionCore_EditPlanner_Part4.svg) |
| SatisfactionCore_ManifestLoaderAndElementIds | 4 | [sysmld](model/diagrams/satisfaction/SatisfactionCore_ManifestLoaderAndElementIds.sysmld), [svg](svg/satisfaction/SatisfactionCore_ManifestLoaderAndElementIds.svg) |
| SatisfactionCore_ToolHandlers_Part1 | 4 | [sysmld](model/diagrams/satisfaction/SatisfactionCore_ToolHandlers_Part1.sysmld), [svg](svg/satisfaction/SatisfactionCore_ToolHandlers_Part1.svg) |
| SatisfactionCore_ToolHandlers_Part2 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionCore_ToolHandlers_Part2.sysmld), [svg](svg/satisfaction/SatisfactionCore_ToolHandlers_Part2.svg) |
| SatisfactionCore_WorkspaceEngineAndToolHandlers | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionCore_WorkspaceEngineAndToolHandlers.sysmld), [svg](svg/satisfaction/SatisfactionCore_WorkspaceEngineAndToolHandlers.svg) |
| SatisfactionDiagramWebview_Interaction_Part1 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionDiagramWebview_Interaction_Part1.sysmld), [svg](svg/satisfaction/SatisfactionDiagramWebview_Interaction_Part1.svg) |
| SatisfactionDiagramWebview_Interaction_Part2 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionDiagramWebview_Interaction_Part2.sysmld), [svg](svg/satisfaction/SatisfactionDiagramWebview_Interaction_Part2.svg) |
| SatisfactionDiagramWebview_Layout_Part1 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionDiagramWebview_Layout_Part1.sysmld), [svg](svg/satisfaction/SatisfactionDiagramWebview_Layout_Part1.svg) |
| SatisfactionDiagramWebview_Layout_Part2 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionDiagramWebview_Layout_Part2.sysmld), [svg](svg/satisfaction/SatisfactionDiagramWebview_Layout_Part2.svg) |
| SatisfactionDiagramWebview_Renderer_Part1 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionDiagramWebview_Renderer_Part1.sysmld), [svg](svg/satisfaction/SatisfactionDiagramWebview_Renderer_Part1.svg) |
| SatisfactionDiagramWebview_Renderer_Part2 | 2 | [sysmld](model/diagrams/satisfaction/SatisfactionDiagramWebview_Renderer_Part2.sysmld), [svg](svg/satisfaction/SatisfactionDiagramWebview_Renderer_Part2.svg) |
| SatisfactionExtensionHost_DiagramHostAndOverview | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_DiagramHostAndOverview.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_DiagramHostAndOverview.svg) |
| SatisfactionExtensionHost_DiagramHostAndWebviewHighlighter | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_DiagramHostAndWebviewHighlighter.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_DiagramHostAndWebviewHighlighter.svg) |
| SatisfactionExtensionHost_DiagramHost_Part1 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_DiagramHost_Part1.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_DiagramHost_Part1.svg) |
| SatisfactionExtensionHost_DiagramHost_Part2 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_DiagramHost_Part2.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_DiagramHost_Part2.svg) |
| SatisfactionExtensionHost_DiagramHost_Part3 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_DiagramHost_Part3.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_DiagramHost_Part3.svg) |
| SatisfactionExtensionHost_DiagramHost_Part4 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_DiagramHost_Part4.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_DiagramHost_Part4.svg) |
| SatisfactionExtensionHost_DiagramHost_Part5 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_DiagramHost_Part5.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_DiagramHost_Part5.svg) |
| SatisfactionExtensionHost_DodafGenerator | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_DodafGenerator.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_DodafGenerator.svg) |
| SatisfactionExtensionHost_Host | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_Host.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_Host.svg) |
| SatisfactionExtensionHost_ModelHost | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_ModelHost.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_ModelHost.svg) |
| SatisfactionExtensionHost_ModelHostAndPropertiesView | 3 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_ModelHostAndPropertiesView.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_ModelHostAndPropertiesView.svg) |
| SatisfactionExtensionHost_ModelTree | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_ModelTree.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_ModelTree.svg) |
| SatisfactionExtensionHost_ModelTreeAndSearchView | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_ModelTreeAndSearchView.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_ModelTreeAndSearchView.svg) |
| SatisfactionExtensionHost_UiDriver | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionExtensionHost_UiDriver.sysmld), [svg](svg/satisfaction/SatisfactionExtensionHost_UiDriver.svg) |
| SatisfactionLanguageServer | 1 | [sysmld](model/diagrams/satisfaction/SatisfactionLanguageServer.sysmld), [svg](svg/satisfaction/SatisfactionLanguageServer.svg) |
| SatisfactionMarkdownPreview | 3 | [sysmld](model/diagrams/satisfaction/SatisfactionMarkdownPreview.sysmld), [svg](svg/satisfaction/SatisfactionMarkdownPreview.svg) |
| SatisfactionMcp | 1 | [sysmld](model/diagrams/satisfaction/SatisfactionMcp.sysmld), [svg](svg/satisfaction/SatisfactionMcp.svg) |
| SatisfactionPhysicalModeler | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionPhysicalModeler.sysmld), [svg](svg/satisfaction/SatisfactionPhysicalModeler.svg) |
| SatisfactionRequirementsWebview_RequirementsHost_Part1 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionRequirementsWebview_RequirementsHost_Part1.sysmld), [svg](svg/satisfaction/SatisfactionRequirementsWebview_RequirementsHost_Part1.svg) |
| SatisfactionRequirementsWebview_RequirementsHost_Part2 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionRequirementsWebview_RequirementsHost_Part2.sysmld), [svg](svg/satisfaction/SatisfactionRequirementsWebview_RequirementsHost_Part2.svg) |
| SatisfactionRequirementsWebview_RequirementsView_Part1 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionRequirementsWebview_RequirementsView_Part1.sysmld), [svg](svg/satisfaction/SatisfactionRequirementsWebview_RequirementsView_Part1.svg) |
| SatisfactionRequirementsWebview_RequirementsView_Part2 | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionRequirementsWebview_RequirementsView_Part2.sysmld), [svg](svg/satisfaction/SatisfactionRequirementsWebview_RequirementsView_Part2.svg) |
| SatisfactionToolchain | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionToolchain.sysmld), [svg](svg/satisfaction/SatisfactionToolchain.svg) |
| SatisfactionTypeScriptCore | 0 | [sysmld](model/diagrams/satisfaction/SatisfactionTypeScriptCore.sysmld), [svg](svg/satisfaction/SatisfactionTypeScriptCore.svg) |

![Satisfaction view, manifest loader and element IDs](svg/satisfaction/SatisfactionCore_ManifestLoaderAndElementIds.svg)

## Model files

All paths are relative to this folder. `model/` is the repository's `architecture/` folder without `.sysml/`.

| File | Content |
|---|---|
| [README.md](model/README.md) | Layout, regenerate and check commands, what is allocated |
| [sysml.toml](model/sysml.toml) | Manifest and `[physical]` settings (roots, infrastructure, `untraced = "error"`, `architecture-check`) |
| [sysml.lock](model/sysml.lock) | Locked dependencies (DoDAF library) |
| [allocations.sysml](model/allocations.sysml) | 818 reviewed allocations by element ID |
| [logical/CONVENTIONS.md](model/logical/CONVENTIONS.md) | Naming and layout contract for the logical files |
| [logical/metadata.sysml](model/logical/metadata.sysml) | Metadata used by the model |
| [logical/context.sysml](model/logical/context.sysml) | System of interest, actors and external systems |
| [logical/capabilities.sysml](model/logical/capabilities.sysml) | Capabilities |
| [logical/requirements.sysml](model/logical/requirements.sysml) | Architecture constraints as requirements with `satisfy` links |
| [logical/functions.sysml](model/logical/functions.sysml) | 183 logical functions (`action def`) |
| [logical/states.sysml](model/logical/states.sysml) | The three state machines |
| [physical/Physical.sysml](model/physical/Physical.sysml) | Metadata definitions `CodeRef`, `Infrastructure`, `Allocation` |
| [physical/model.sysml](model/physical/model.sysml) | Generated physical model (5951 elements), never edited by hand |
| [logical/data/](model/logical/data/) | Items, ports, formats and interface definitions |
| [logical/interfaces/](model/logical/interfaces/) | CLI, MCP, VS Code, LSP and webview inventories |
| [logical/structure/](model/logical/structure/) | Subsystems and components (12 files) and `links.sysml` (pair interface defs) |
| [logical/flows/](model/logical/flows/) | 15 flows, each with an action flow and a sequence view |
| [logical/requirements/](model/logical/requirements/) | 17 files, one per capability: 303 requirements, 525 criteria, 684 `satisfy` links |
| [diagrams/](model/diagrams/) | 194 `.sysmld` diagrams in eight groups |

## Diagrams

130 diagrams. Crossings are the editor's count after layout (a dash means the editor reported none because the diagram has no lines); allocation views draw `allocate` lines that the editor's read tool does not list, so their crossings were measured.

### context (1)

| Diagram | Kind | Crossings | Files |
|---|---|---:|---|
| SysMLEditorSystemContext | interconnection | 8 | [sysmld](model/diagrams/context/SysMLEditorSystemContext.sysmld), [svg](svg/context/SysMLEditorSystemContext.svg) |

![System context](svg/context/SysMLEditorSystemContext.svg)

### structure (47)

| Diagram | Kind | Crossings | Files |
|---|---|---:|---|
| L1_System | interconnection | 6 | [sysmld](model/diagrams/structure/L1_System.sysmld), [svg](svg/structure/L1_System.svg) |
| L2_Cli_BackendAndEnvelope | interconnection | 6 | [sysmld](model/diagrams/structure/L2_Cli_BackendAndEnvelope.sysmld), [svg](svg/structure/L2_Cli_BackendAndEnvelope.svg) |
| L2_Cli_Dispatch | interconnection | 1 | [sysmld](model/diagrams/structure/L2_Cli_Dispatch.sysmld), [svg](svg/structure/L2_Cli_Dispatch.svg) |
| L2_Core_Foundation | interconnection | 2 | [sysmld](model/diagrams/structure/L2_Core_Foundation.sysmld), [svg](svg/structure/L2_Core_Foundation.svg) |
| L2_Core_Services | interconnection | 1 | [sysmld](model/diagrams/structure/L2_Core_Services.sysmld), [svg](svg/structure/L2_Core_Services.svg) |
| L2_Core_Services_WorkspaceAndParser | interconnection | 1 | [sysmld](model/diagrams/structure/L2_Core_Services_WorkspaceAndParser.sysmld), [svg](svg/structure/L2_Core_Services_WorkspaceAndParser.svg) |
| L2_DiagramWebview | interconnection | 2 | [sysmld](model/diagrams/structure/L2_DiagramWebview.sysmld), [svg](svg/structure/L2_DiagramWebview.svg) |
| L2_ExtensionHost_DiagramsAndDodaf | interconnection | 2 | [sysmld](model/diagrams/structure/L2_ExtensionHost_DiagramsAndDodaf.sysmld), [svg](svg/structure/L2_ExtensionHost_DiagramsAndDodaf.svg) |
| L2_ExtensionHost_ModelAndTree | interconnection | 2 | [sysmld](model/diagrams/structure/L2_ExtensionHost_ModelAndTree.sysmld), [svg](svg/structure/L2_ExtensionHost_ModelAndTree.svg) |
| L2_LanguageServer | interconnection | 0 | [sysmld](model/diagrams/structure/L2_LanguageServer.sysmld), [svg](svg/structure/L2_LanguageServer.svg) |
| L2_MarkdownPreview | interconnection | 1 | [sysmld](model/diagrams/structure/L2_MarkdownPreview.sysmld), [svg](svg/structure/L2_MarkdownPreview.svg) |
| L2_Mcp | interconnection | 4 | [sysmld](model/diagrams/structure/L2_Mcp.sysmld), [svg](svg/structure/L2_Mcp.svg) |
| L2_PhysicalModeler | interconnection | 3 | [sysmld](model/diagrams/structure/L2_PhysicalModeler.sysmld), [svg](svg/structure/L2_PhysicalModeler.svg) |
| L2_RequirementsWebview | interconnection | 5 | [sysmld](model/diagrams/structure/L2_RequirementsWebview.sysmld), [svg](svg/structure/L2_RequirementsWebview.svg) |
| L2_Toolchain | interconnection | 0 | [sysmld](model/diagrams/structure/L2_Toolchain.sysmld), [svg](svg/structure/L2_Toolchain.svg) |
| L2_TypeScriptCore | interconnection | 9 | [sysmld](model/diagrams/structure/L2_TypeScriptCore.sysmld), [svg](svg/structure/L2_TypeScriptCore.svg) |
| L3_Cli_CliFrontEnd | interconnection | 0 | [sysmld](model/diagrams/structure/L3_Cli_CliFrontEnd.sysmld), [svg](svg/structure/L3_Cli_CliFrontEnd.svg) |
| L3_Core_EditPlanner_BehaviorEditing | interconnection | 3 | [sysmld](model/diagrams/structure/L3_Core_EditPlanner_BehaviorEditing.sysmld), [svg](svg/structure/L3_Core_EditPlanner_BehaviorEditing.svg) |
| L3_Core_EditPlanner_BehaviorEditing_RefactorAndConnections | interconnection | 3 | [sysmld](model/diagrams/structure/L3_Core_EditPlanner_BehaviorEditing_RefactorAndConnections.sysmld), [svg](svg/structure/L3_Core_EditPlanner_BehaviorEditing_RefactorAndConnections.svg) |
| L3_Core_EditPlanner_ProjectOperations | interconnection | 1 | [sysmld](model/diagrams/structure/L3_Core_EditPlanner_ProjectOperations.sysmld), [svg](svg/structure/L3_Core_EditPlanner_ProjectOperations.svg) |
| L3_Core_EditPlanner_ProjectOperations_SharedEditors | interconnection | 4 | [sysmld](model/diagrams/structure/L3_Core_EditPlanner_ProjectOperations_SharedEditors.sysmld), [svg](svg/structure/L3_Core_EditPlanner_ProjectOperations_SharedEditors.svg) |
| L3_Core_EditPlanner_SharedPlanning | interconnection | 3 | [sysmld](model/diagrams/structure/L3_Core_EditPlanner_SharedPlanning.sysmld), [svg](svg/structure/L3_Core_EditPlanner_SharedPlanning.svg) |
| L3_Core_ElementIds | interconnection | 0 | [sysmld](model/diagrams/structure/L3_Core_ElementIds.sysmld), [svg](svg/structure/L3_Core_ElementIds.svg) |
| L3_Core_ManifestLoader | interconnection | 1 | [sysmld](model/diagrams/structure/L3_Core_ManifestLoader.sysmld), [svg](svg/structure/L3_Core_ManifestLoader.svg) |
| L3_Core_ModelIndex | interconnection | 2 | [sysmld](model/diagrams/structure/L3_Core_ModelIndex.sysmld), [svg](svg/structure/L3_Core_ModelIndex.svg) |
| L3_Core_Parser | interconnection | 0 | [sysmld](model/diagrams/structure/L3_Core_Parser.sysmld), [svg](svg/structure/L3_Core_Parser.svg) |
| L3_Core_ToolHandlers | interconnection | 1 | [sysmld](model/diagrams/structure/L3_Core_ToolHandlers.sysmld), [svg](svg/structure/L3_Core_ToolHandlers.svg) |
| L3_Core_WorkspaceEngine | interconnection | 0 | [sysmld](model/diagrams/structure/L3_Core_WorkspaceEngine.sysmld), [svg](svg/structure/L3_Core_WorkspaceEngine.svg) |
| L3_DiagramWebview_DiagramLayoutEngine | interconnection | 4 | [sysmld](model/diagrams/structure/L3_DiagramWebview_DiagramLayoutEngine.sysmld), [svg](svg/structure/L3_DiagramWebview_DiagramLayoutEngine.svg) |
| L3_ExtensionHost_DiagramHost | interconnection | 2 | [sysmld](model/diagrams/structure/L3_ExtensionHost_DiagramHost.sysmld), [svg](svg/structure/L3_ExtensionHost_DiagramHost.svg) |
| L3_ExtensionHost_DiagramHost_Storage | interconnection | 8 | [sysmld](model/diagrams/structure/L3_ExtensionHost_DiagramHost_Storage.sysmld), [svg](svg/structure/L3_ExtensionHost_DiagramHost_Storage.svg) |
| L3_ExtensionHost_DodafGenerator | interconnection | 2 | [sysmld](model/diagrams/structure/L3_ExtensionHost_DodafGenerator.sysmld), [svg](svg/structure/L3_ExtensionHost_DodafGenerator.svg) |
| L3_ExtensionHost_ExtensionHost | interconnection | 6 | [sysmld](model/diagrams/structure/L3_ExtensionHost_ExtensionHost.sysmld), [svg](svg/structure/L3_ExtensionHost_ExtensionHost.svg) |
| L3_ExtensionHost_ModelHost | interconnection | 0 | [sysmld](model/diagrams/structure/L3_ExtensionHost_ModelHost.sysmld), [svg](svg/structure/L3_ExtensionHost_ModelHost.svg) |
| L3_ExtensionHost_ModelTree | interconnection | 0 | [sysmld](model/diagrams/structure/L3_ExtensionHost_ModelTree.sysmld), [svg](svg/structure/L3_ExtensionHost_ModelTree.svg) |
| L3_ExtensionHost_UiDriver | interconnection | 4 | [sysmld](model/diagrams/structure/L3_ExtensionHost_UiDriver.sysmld), [svg](svg/structure/L3_ExtensionHost_UiDriver.svg) |
| L3_MarkdownPreview_MarkdownPlugin | interconnection | 8 | [sysmld](model/diagrams/structure/L3_MarkdownPreview_MarkdownPlugin.sysmld), [svg](svg/structure/L3_MarkdownPreview_MarkdownPlugin.svg) |
| L3_Mcp_McpServer | interconnection | 1 | [sysmld](model/diagrams/structure/L3_Mcp_McpServer.sysmld), [svg](svg/structure/L3_Mcp_McpServer.svg) |
| L3_PhysicalModeler_AllocationManager | interconnection | 7 | [sysmld](model/diagrams/structure/L3_PhysicalModeler_AllocationManager.sysmld), [svg](svg/structure/L3_PhysicalModeler_AllocationManager.svg) |
| L3_PhysicalModeler_PhysicalExtractor | interconnection | 3 | [sysmld](model/diagrams/structure/L3_PhysicalModeler_PhysicalExtractor.sysmld), [svg](svg/structure/L3_PhysicalModeler_PhysicalExtractor.svg) |
| L3_PhysicalModeler_PhysicalRunner | interconnection | 1 | [sysmld](model/diagrams/structure/L3_PhysicalModeler_PhysicalRunner.sysmld), [svg](svg/structure/L3_PhysicalModeler_PhysicalRunner.svg) |
| L3_RequirementsWebview_RequirementsHost | interconnection | 0 | [sysmld](model/diagrams/structure/L3_RequirementsWebview_RequirementsHost.sysmld), [svg](svg/structure/L3_RequirementsWebview_RequirementsHost.svg) |
| L3_RequirementsWebview_RequirementsView | interconnection | 2 | [sysmld](model/diagrams/structure/L3_RequirementsWebview_RequirementsView.sysmld), [svg](svg/structure/L3_RequirementsWebview_RequirementsView.svg) |
| L3_Toolchain_Bundler | interconnection | 7 | [sysmld](model/diagrams/structure/L3_Toolchain_Bundler.sysmld), [svg](svg/structure/L3_Toolchain_Bundler.svg) |
| L3_Toolchain_CiWorkflow | interconnection | 2 | [sysmld](model/diagrams/structure/L3_Toolchain_CiWorkflow.sysmld), [svg](svg/structure/L3_Toolchain_CiWorkflow.svg) |
| L3_Toolchain_ParserGate | interconnection | 0 | [sysmld](model/diagrams/structure/L3_Toolchain_ParserGate.sysmld), [svg](svg/structure/L3_Toolchain_ParserGate.svg) |
| L3_Toolchain_ReleaseWorkflow | interconnection | 1 | [sysmld](model/diagrams/structure/L3_Toolchain_ReleaseWorkflow.sysmld), [svg](svg/structure/L3_Toolchain_ReleaseWorkflow.svg) |

![L1 system structure](svg/structure/L1_System.svg)

### interfaces (7)

| Diagram | Kind | Crossings | Files |
|---|---|---:|---|
| CliSurface | general | 0 | [sysmld](model/diagrams/interfaces/CliSurface.sysmld), [svg](svg/interfaces/CliSurface.svg) |
| LspCustomMethods | general | 0 | [sysmld](model/diagrams/interfaces/LspCustomMethods.sysmld), [svg](svg/interfaces/LspCustomMethods.svg) |
| LspStandardMethods | general | 0 | [sysmld](model/diagrams/interfaces/LspStandardMethods.sysmld), [svg](svg/interfaces/LspStandardMethods.svg) |
| McpTools | general | 0 | [sysmld](model/diagrams/interfaces/McpTools.sysmld), [svg](svg/interfaces/McpTools.svg) |
| VsCodeCommandsDiagram | general | 0 | [sysmld](model/diagrams/interfaces/VsCodeCommandsDiagram.sysmld), [svg](svg/interfaces/VsCodeCommandsDiagram.svg) |
| VsCodeCommandsTreeAndProject | general | 0 | [sysmld](model/diagrams/interfaces/VsCodeCommandsTreeAndProject.sysmld), [svg](svg/interfaces/VsCodeCommandsTreeAndProject.svg) |
| VsCodeSettings | general | 0 | [sysmld](model/diagrams/interfaces/VsCodeSettings.sysmld), [svg](svg/interfaces/VsCodeSettings.svg) |

![MCP tools interface view](svg/interfaces/McpTools.svg)

### flows (30)

| Diagram | Kind | Crossings | Files |
|---|---|---:|---|
| AgentSessionFlow | sequence | 0 | [sysmld](model/diagrams/flows/AgentSessionFlow.sysmld), [svg](svg/flows/AgentSessionFlow.svg) |
| AgentSessionFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/AgentSessionFlowActivity.sysmld), [svg](svg/flows/AgentSessionFlowActivity.svg) |
| AuthorRequirementsFlow | sequence | 0 | [sysmld](model/diagrams/flows/AuthorRequirementsFlow.sysmld), [svg](svg/flows/AuthorRequirementsFlow.svg) |
| AuthorRequirementsFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/AuthorRequirementsFlowActivity.sysmld), [svg](svg/flows/AuthorRequirementsFlowActivity.svg) |
| BrowseModelTreeFlow | sequence | 0 | [sysmld](model/diagrams/flows/BrowseModelTreeFlow.sysmld), [svg](svg/flows/BrowseModelTreeFlow.svg) |
| BrowseModelTreeFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/BrowseModelTreeFlowActivity.sysmld), [svg](svg/flows/BrowseModelTreeFlowActivity.svg) |
| CheckInCiFlow | sequence | 0 | [sysmld](model/diagrams/flows/CheckInCiFlow.sysmld), [svg](svg/flows/CheckInCiFlow.svg) |
| CheckInCiFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/CheckInCiFlowActivity.sysmld), [svg](svg/flows/CheckInCiFlowActivity.svg) |
| CreateAndEditDiagramFlow | sequence | 0 | [sysmld](model/diagrams/flows/CreateAndEditDiagramFlow.sysmld), [svg](svg/flows/CreateAndEditDiagramFlow.svg) |
| CreateAndEditDiagramFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/CreateAndEditDiagramFlowActivity.sysmld), [svg](svg/flows/CreateAndEditDiagramFlowActivity.svg) |
| DescribeWithDodafFlow | sequence | 0 | [sysmld](model/diagrams/flows/DescribeWithDodafFlow.sysmld), [svg](svg/flows/DescribeWithDodafFlow.svg) |
| DescribeWithDodafFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/DescribeWithDodafFlowActivity.sysmld), [svg](svg/flows/DescribeWithDodafFlowActivity.svg) |
| DrawBehaviorFlow | sequence | 0 | [sysmld](model/diagrams/flows/DrawBehaviorFlow.sysmld), [svg](svg/flows/DrawBehaviorFlow.svg) |
| DrawBehaviorFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/DrawBehaviorFlowActivity.sysmld), [svg](svg/flows/DrawBehaviorFlowActivity.svg) |
| DriveEditorUiFlow | sequence | 0 | [sysmld](model/diagrams/flows/DriveEditorUiFlow.sysmld), [svg](svg/flows/DriveEditorUiFlow.svg) |
| DriveEditorUiFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/DriveEditorUiFlowActivity.sysmld), [svg](svg/flows/DriveEditorUiFlowActivity.svg) |
| EditModelFromDiagramFlow | sequence | 0 | [sysmld](model/diagrams/flows/EditModelFromDiagramFlow.sysmld), [svg](svg/flows/EditModelFromDiagramFlow.svg) |
| EditModelFromDiagramFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/EditModelFromDiagramFlowActivity.sysmld), [svg](svg/flows/EditModelFromDiagramFlowActivity.svg) |
| EditTextFlow | sequence | 0 | [sysmld](model/diagrams/flows/EditTextFlow.sysmld), [svg](svg/flows/EditTextFlow.svg) |
| EditTextFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/EditTextFlowActivity.sysmld), [svg](svg/flows/EditTextFlowActivity.svg) |
| ManageProjectFlow | sequence | 0 | [sysmld](model/diagrams/flows/ManageProjectFlow.sysmld), [svg](svg/flows/ManageProjectFlow.svg) |
| ManageProjectFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/ManageProjectFlowActivity.sysmld), [svg](svg/flows/ManageProjectFlowActivity.svg) |
| PreviewDiagramInMarkdownFlow | sequence | 0 | [sysmld](model/diagrams/flows/PreviewDiagramInMarkdownFlow.sysmld), [svg](svg/flows/PreviewDiagramInMarkdownFlow.svg) |
| PreviewDiagramInMarkdownFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/PreviewDiagramInMarkdownFlowActivity.sysmld), [svg](svg/flows/PreviewDiagramInMarkdownFlowActivity.svg) |
| ReleaseVersionFlow | sequence | 0 | [sysmld](model/diagrams/flows/ReleaseVersionFlow.sysmld), [svg](svg/flows/ReleaseVersionFlow.svg) |
| ReleaseVersionFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/ReleaseVersionFlowActivity.sysmld), [svg](svg/flows/ReleaseVersionFlowActivity.svg) |
| StartEditorFlow | sequence | 0 | [sysmld](model/diagrams/flows/StartEditorFlow.sysmld), [svg](svg/flows/StartEditorFlow.svg) |
| StartEditorFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/StartEditorFlowActivity.sysmld), [svg](svg/flows/StartEditorFlowActivity.svg) |
| TraceCodeToLogicalModelFlow | sequence | 0 | [sysmld](model/diagrams/flows/TraceCodeToLogicalModelFlow.sysmld), [svg](svg/flows/TraceCodeToLogicalModelFlow.svg) |
| TraceCodeToLogicalModelFlowActivity | actionFlow | 0 | [sysmld](model/diagrams/flows/TraceCodeToLogicalModelFlowActivity.sysmld), [svg](svg/flows/TraceCodeToLogicalModelFlowActivity.svg) |

![Release flow, sequence view](svg/flows/ReleaseVersionFlow.svg)

![Release flow, activity view](svg/flows/ReleaseVersionFlowActivity.svg)

### states (3)

| Diagram | Kind | Crossings | Files |
|---|---|---:|---|
| DiagramDocumentLifecycle | stateTransition | 5 | [sysmld](model/diagrams/states/DiagramDocumentLifecycle.sysmld), [svg](svg/states/DiagramDocumentLifecycle.svg) |
| LanguageServerLifecycle | stateTransition | 20 | [sysmld](model/diagrams/states/LanguageServerLifecycle.sysmld), [svg](svg/states/LanguageServerLifecycle.svg) |
| McpBridgeConnection | stateTransition | 2 | [sysmld](model/diagrams/states/McpBridgeConnection.sysmld), [svg](svg/states/McpBridgeConnection.svg) |

![Language server lifecycle](svg/states/LanguageServerLifecycle.svg)

### allocation (42)

| Diagram | Kind | Crossings | Files |
|---|---|---:|---|
| AllocationBuildAndRelease | general | 1 | [sysmld](model/diagrams/allocation/AllocationBuildAndRelease.sysmld), [svg](svg/allocation/AllocationBuildAndRelease.svg) |
| AllocationCoreComparison_DumpAndCompare | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreComparison_DumpAndCompare.sysmld), [svg](svg/allocation/AllocationCoreComparison_DumpAndCompare.svg) |
| AllocationCoreComparison_PlanCorpus | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreComparison_PlanCorpus.sysmld), [svg](svg/allocation/AllocationCoreComparison_PlanCorpus.svg) |
| AllocationCoreEditingBehavior | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreEditingBehavior.sysmld), [svg](svg/allocation/AllocationCoreEditingBehavior.svg) |
| AllocationCoreEditingStructure_Connections | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreEditingStructure_Connections.sysmld), [svg](svg/allocation/AllocationCoreEditingStructure_Connections.svg) |
| AllocationCoreEditingStructure_Members | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreEditingStructure_Members.sysmld), [svg](svg/allocation/AllocationCoreEditingStructure_Members.svg) |
| AllocationCoreEditingStructure_Properties | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreEditingStructure_Properties.sysmld), [svg](svg/allocation/AllocationCoreEditingStructure_Properties.svg) |
| AllocationCoreEditingStructure_Refactoring | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreEditingStructure_Refactoring.sysmld), [svg](svg/allocation/AllocationCoreEditingStructure_Refactoring.svg) |
| AllocationCoreParsingAndIndex_ElementIds | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreParsingAndIndex_ElementIds.sysmld), [svg](svg/allocation/AllocationCoreParsingAndIndex_ElementIds.svg) |
| AllocationCoreParsingAndIndex_Grammar | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreParsingAndIndex_Grammar.sysmld), [svg](svg/allocation/AllocationCoreParsingAndIndex_Grammar.svg) |
| AllocationCoreParsingAndIndex_ModelAndNames | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreParsingAndIndex_ModelAndNames.sysmld), [svg](svg/allocation/AllocationCoreParsingAndIndex_ModelAndNames.svg) |
| AllocationCoreParsingAndIndex_ParserAndLexer | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreParsingAndIndex_ParserAndLexer.sysmld), [svg](svg/allocation/AllocationCoreParsingAndIndex_ParserAndLexer.svg) |
| AllocationCoreTools | general | 2 | [sysmld](model/diagrams/allocation/AllocationCoreTools.sysmld), [svg](svg/allocation/AllocationCoreTools.svg) |
| AllocationCoreWorkspaceAndManifest | general | 0 | [sysmld](model/diagrams/allocation/AllocationCoreWorkspaceAndManifest.sysmld), [svg](svg/allocation/AllocationCoreWorkspaceAndManifest.svg) |
| AllocationMcpAndAgents | general | 0 | [sysmld](model/diagrams/allocation/AllocationMcpAndAgents.sysmld), [svg](svg/allocation/AllocationMcpAndAgents.svg) |
| AllocationParserGates | general | 1 | [sysmld](model/diagrams/allocation/AllocationParserGates.sysmld), [svg](svg/allocation/AllocationParserGates.svg) |
| AllocationRustCrates | general | 0 | [sysmld](model/diagrams/allocation/AllocationRustCrates.sysmld), [svg](svg/allocation/AllocationRustCrates.svg) |
| AllocationRustPhysical | general | 0 | [sysmld](model/diagrams/allocation/AllocationRustPhysical.sysmld), [svg](svg/allocation/AllocationRustPhysical.svg) |
| AllocationTsClientAndWorkspace | general | 1 | [sysmld](model/diagrams/allocation/AllocationTsClientAndWorkspace.sysmld), [svg](svg/allocation/AllocationTsClientAndWorkspace.svg) |
| AllocationTsCoreEditPlanner_Behaviour | general | 4 | [sysmld](model/diagrams/allocation/AllocationTsCoreEditPlanner_Behaviour.sysmld), [svg](svg/allocation/AllocationTsCoreEditPlanner_Behaviour.svg) |
| AllocationTsCoreEditPlanner_ReferencesAndImpact | general | 4 | [sysmld](model/diagrams/allocation/AllocationTsCoreEditPlanner_ReferencesAndImpact.sysmld), [svg](svg/allocation/AllocationTsCoreEditPlanner_ReferencesAndImpact.svg) |
| AllocationTsCoreEditPlanner_Requirements | general | 4 | [sysmld](model/diagrams/allocation/AllocationTsCoreEditPlanner_Requirements.sysmld), [svg](svg/allocation/AllocationTsCoreEditPlanner_Requirements.svg) |
| AllocationTsCoreEditPlanner_Structure | general | 7 | [sysmld](model/diagrams/allocation/AllocationTsCoreEditPlanner_Structure.sysmld), [svg](svg/allocation/AllocationTsCoreEditPlanner_Structure.svg) |
| AllocationTsCoreEditPlanner_TextAndParsing | general | 7 | [sysmld](model/diagrams/allocation/AllocationTsCoreEditPlanner_TextAndParsing.sysmld), [svg](svg/allocation/AllocationTsCoreEditPlanner_TextAndParsing.svg) |
| AllocationTsCoreModel_IndexAndLibrary | general | 7 | [sysmld](model/diagrams/allocation/AllocationTsCoreModel_IndexAndLibrary.sysmld), [svg](svg/allocation/AllocationTsCoreModel_IndexAndLibrary.svg) |
| AllocationTsCoreModel_SyntaxAndNames | general | 4 | [sysmld](model/diagrams/allocation/AllocationTsCoreModel_SyntaxAndNames.sysmld), [svg](svg/allocation/AllocationTsCoreModel_SyntaxAndNames.svg) |
| AllocationTsCoreParser | general | 1 | [sysmld](model/diagrams/allocation/AllocationTsCoreParser.sysmld), [svg](svg/allocation/AllocationTsCoreParser.svg) |
| AllocationTsCoreToolHandlers_EditTools | general | 7 | [sysmld](model/diagrams/allocation/AllocationTsCoreToolHandlers_EditTools.sysmld), [svg](svg/allocation/AllocationTsCoreToolHandlers_EditTools.svg) |
| AllocationTsCoreToolHandlers_QueryAndExport | general | 4 | [sysmld](model/diagrams/allocation/AllocationTsCoreToolHandlers_QueryAndExport.sysmld), [svg](svg/allocation/AllocationTsCoreToolHandlers_QueryAndExport.svg) |
| AllocationTsCoreToolHandlers_RegistryAndSchema | general | 7 | [sysmld](model/diagrams/allocation/AllocationTsCoreToolHandlers_RegistryAndSchema.sysmld), [svg](svg/allocation/AllocationTsCoreToolHandlers_RegistryAndSchema.svg) |
| AllocationTsCoreToolHandlers_UiAndDiagrams | general | 4 | [sysmld](model/diagrams/allocation/AllocationTsCoreToolHandlers_UiAndDiagrams.sysmld), [svg](svg/allocation/AllocationTsCoreToolHandlers_UiAndDiagrams.svg) |
| AllocationTsDiagramEditorHost_AgentAndStorage | general | 0 | [sysmld](model/diagrams/allocation/AllocationTsDiagramEditorHost_AgentAndStorage.sysmld), [svg](svg/allocation/AllocationTsDiagramEditorHost_AgentAndStorage.svg) |
| AllocationTsDiagramEditorHost_InputAndIndex | general | 0 | [sysmld](model/diagrams/allocation/AllocationTsDiagramEditorHost_InputAndIndex.sysmld), [svg](svg/allocation/AllocationTsDiagramEditorHost_InputAndIndex.svg) |
| AllocationTsDiagramEditorHost_Session | general | 0 | [sysmld](model/diagrams/allocation/AllocationTsDiagramEditorHost_Session.sysmld), [svg](svg/allocation/AllocationTsDiagramEditorHost_Session.svg) |
| AllocationTsDiagramModelHost | general | 9 | [sysmld](model/diagrams/allocation/AllocationTsDiagramModelHost.sysmld), [svg](svg/allocation/AllocationTsDiagramModelHost.svg) |
| AllocationTsDiagramWebviewInteraction | general | 5 | [sysmld](model/diagrams/allocation/AllocationTsDiagramWebviewInteraction.sysmld), [svg](svg/allocation/AllocationTsDiagramWebviewInteraction.svg) |
| AllocationTsDiagramWebviewRender | general | 4 | [sysmld](model/diagrams/allocation/AllocationTsDiagramWebviewRender.sysmld), [svg](svg/allocation/AllocationTsDiagramWebviewRender.svg) |
| AllocationTsDodafViews | general | 8 | [sysmld](model/diagrams/allocation/AllocationTsDodafViews.sysmld), [svg](svg/allocation/AllocationTsDodafViews.svg) |
| AllocationTsModelService | general | 1 | [sysmld](model/diagrams/allocation/AllocationTsModelService.sysmld), [svg](svg/allocation/AllocationTsModelService.svg) |
| AllocationTsRequirements | general | 8 | [sysmld](model/diagrams/allocation/AllocationTsRequirements.sysmld), [svg](svg/allocation/AllocationTsRequirements.svg) |
| AllocationTsTreeAndDiagnostics | general | 1 | [sysmld](model/diagrams/allocation/AllocationTsTreeAndDiagnostics.sysmld), [svg](svg/allocation/AllocationTsTreeAndDiagnostics.svg) |
| AllocationTsUiAndMarkdown | general | 0 | [sysmld](model/diagrams/allocation/AllocationTsUiAndMarkdown.sysmld), [svg](svg/allocation/AllocationTsUiAndMarkdown.svg) |

![Allocation view, diagram model host](svg/allocation/AllocationTsDiagramModelHost.svg)

## How to open it

Copy `model/` to a folder and open that folder in VS Code with the SysML Editor extension; the diagrams are in `model/diagrams/` and open in the diagram editor. `sysml physical extract` must be run from `architecture/` in the repository (its `sysml.toml` has `source = ".."`, which names the repository root only there), not from the copy. The `.sysml/` folder (element IDs and the live-server record) is not included; the editor creates it on first load.

# v0.12.0 acceptance (#591): architecture of this repository, final run

Case: `test/acceptance/cases/architecture/case.md`. Branch `acceptance/architecture-v2`, extension commit `dd066f10`. Four grading rounds; builders Sonnet (high effort), graders Opus (low effort). Skills used: sysml-modeling `ea67cf22`, sysml-dodaf `6f50f177`, sysml-tutor `9de9d517`, sysml-ui-testing `8e3ee4b3` (last commit touching each `src/skills/` folder). This run replaces the earlier, thinner snapshot of the same case.

## Scores

| Metric | Round 1 | Round 2 | Round 3 | Round 4 |
|---|---:|---:|---:|---:|
| Completeness | 5 | 5 | 5 | 5 |
| Traceability | 4 | 5 | 5 | 5 |
| Decomposition | 3 | 4 | 5 | 5 |
| Interface consistency | 4 | 4 | 4 | 5 |
| Diagram readability | 3 | 3 | 3 | 4 |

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
- 44 `.sysml` files, 130 diagrams.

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
| [diagrams/](model/diagrams/) | 130 `.sysmld` diagrams in six groups |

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

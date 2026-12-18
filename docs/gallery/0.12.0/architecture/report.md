# v0.12.0 acceptance (#591): architecture model of this repository, independent grade (PR #722)

Branch `acceptance/v0120-architecture`, graded at the PR head. Binary: `cargo build --release -p sysml-cli` (CLI reports 0.11.0). Spec: `openspec/changes/add-logical-physical-model/` (D174 to D181).

## Review copy of the model

A full snapshot of the `architecture/` folder of `deploy/v0.12.0` (logical model, allocations, generated physical model), with diagrams, for maintainer review. `architecture/` in the repository stays the source of truth; this folder is a copy. Checks on the copy: `sysml check --strict --project` 9 files, 0 errors, 0 warnings; `sysml physical check --project` 9 files, 0 errors, 0 warnings. The copy's `sysml.toml` keeps `source = ".."`; that names the repository root only inside the repository, so run `physical extract` from `architecture/` there.

### Model files

| File | Content |
|---|---|
| [README.md](model/README.md) | Layout, regenerate and check commands, what is allocated |
| [sysml.toml](model/sysml.toml) | Project manifest and `[physical]` settings (roots, infrastructure globs, `untraced = "error"`) |
| [logical/data.sysml](model/logical/data.sysml) | Items, ports and interface definitions |
| [logical/functions.sysml](model/logical/functions.sysml) | Logical functions (`action def`) and the `EditModel` and `CheckModel` pipelines |
| [logical/components.sysml](model/logical/components.sysml) | Logical components, their ports and the connections between them |
| [logical/capabilities.sysml](model/logical/capabilities.sysml) | Capabilities |
| [logical/requirements.sysml](model/logical/requirements.sysml) | Architecture requirements with `satisfy` links |
| [allocations.sysml](model/allocations.sysml) | 135 reviewed allocations, by `e_` element ID (readable tables below) |
| [physical/model.sysml](model/physical/model.sysml) | Generated physical model (modules and public entry points with `@CodeRef`), about 15k lines |
| [physical/Physical.sysml](model/physical/Physical.sysml) | Metadata definitions `CodeRef`, `Infrastructure`, `Allocation` |
| [views/allocation-view.sysml](model/views/allocation-view.sysml) | Review-only: code areas and `allocate` statements derived from `allocations.sysml`, used by the two allocation diagrams. Not part of `architecture/`. |

### Diagrams

The `.sysmld` files are in [diagrams/](diagrams/). To open them in the editor, put `diagrams/` and `model/` in one folder (the diagrams refer to `logical/` and `views/` relative to the model root).

#### System structure (interconnection)

The seven processes and the interfaces between them: LSP, MCP stdio, model access and the physical invocation. The post-message links inside the extension are not drawn here (see tooling findings).

![System structure](diagrams/SysMLEditor-Structure.svg)

#### System with its actors (interconnection)

![System with actors](diagrams/SysMLEditor-Context.svg)

#### Core components (general)

![Core components](diagrams/Components-Core.svg)

#### Extension components (general)

![Extension components](diagrams/Components-Extension.svg)

#### Edit pipeline (action flow)

`EditModel`: plan the edit, then apply it.

![EditModel flow](diagrams/EditModel-Flow.svg)

#### Check pipeline (action flow)

`CheckModel`: parse, index, validate.

![CheckModel flow](diagrams/CheckModel-Flow.svg)

#### Allocation, Rust side (general)

Logical components to the Rust code areas they own. A code area groups folder globs and modules (see its doc in `views/allocation-view.sysml`). `SysmlCore` (allocated to `lib.rs`) is left out.

![Allocation, Rust](diagrams/Allocation-Rust.svg)

#### Allocation, TypeScript side (general)

Logical components to the TypeScript folders and root files they own.

![Allocation, TypeScript](diagrams/Allocation-TypeScript.svg)

#### Requirements and satisfy links (requirements)

A requirement satisfied by a nested part (for example `extension::diagramEditor`) is drawn at the top-level part it belongs to.

![Requirements](diagrams/Requirements-Satisfy.svg)

### Allocation tables

Derived from `allocations.sysml` by resolving the `e_` IDs; globs are folder allocations, other entries are single modules or entry points.

#### Components (79 allocations)

| Component | Allocated to |
|---|---|
| `Cli` | `crates/sysml-cli/src/**` |
| `DiagramEditor` | `src/webview/diagram/**` |
| `DiagramHost` | `src/diagram/*.ts` |
| `DiagramSerializer` | `crates/sysml-core/src/diagram/**`, `src/diagram/format.ts`, `src/diagram/write-file.ts`, `src/diagram/write-uri.ts` |
| `DodafGenerator` | `crates/sysml-core/src/tools/dodaf*.rs`, `src/dodaf/**` |
| `EditPlanner` | `crates/sysml-core/src/edit/**`, `src/edit/**` |
| `ExtensionHost` | `src/client/**`, `src/extension.ts` |
| `LanguageServer` | `crates/sysml-ls/src/**` |
| `ManifestLoader` | `crates/sysml-core/src/dependencies.rs`, `crates/sysml-core/src/kpar.rs`, `crates/sysml-core/src/lock.rs`, `crates/sysml-core/src/manifest.rs`, `crates/sysml-core/src/project.rs`, `crates/sysml-core/src/resolver.rs` |
| `MarkdownPreview` | `src/markdown/**`, `src/webview/markdown/**` |
| `McpBridge` | `crates/sysml-cli/src/mcp.rs`, `src/mcp-bridge.ts`, `src/mcp/bridge-*.ts` |
| `McpServer` | `src/agent-channels.ts`, `src/agent-integration.ts`, `src/agent-paths.ts`, `src/mcp/discovery.ts`, `src/mcp/server*.ts` |
| `ModelHost` | `src/diagnostics/**`, `src/model-service/**`, `src/parse-worker.ts`, `src/workspace/**` |
| `ModelIndex` | `crates/sysml-core/src/assist.rs`, `crates/sysml-core/src/cache.rs`, `crates/sysml-core/src/check.rs`, `crates/sysml-core/src/engine.rs`, `crates/sysml-core/src/ids/**`, `crates/sysml-core/src/model/**`, `crates/sysml-core/src/model_api.rs`, `crates/sysml-core/src/nav.rs`, `crates/sysml-core/src/pipeline.rs`, `crates/sysml-core/src/resolve.rs`, `crates/sysml-core/src/snapshot*.rs`, `crates/sysml-core/src/validate.rs`, `crates/sysml-core/src/workspace.rs`, `src/edit/related.ts`, `src/model/**` |
| `ModelTree` | `src/tree/**`, `src/webview/properties/**`, `src/webview/search/**`, `src/webview/shared/**` |
| `Parser` | `crates/sysml-core/src/cst.rs`, `crates/sysml-core/src/lexer.rs`, `crates/sysml-core/src/parser/**`, `crates/sysml-core/src/syntax_kind.rs`, `src/model/antlr-*.ts`, `src/model/keywords.ts`, `src/parser/**` |
| `PhysicalModeler` | `crates/sysml-physical/src/**` |
| `RequirementsEditor` | `src/requirements/**`, `src/webview/requirements/**` |
| `SysmlCore` | `crates/sysml-core/src/lib.rs` |
| `ToolHandlers` | `crates/sysml-core/src/apply.rs`, `crates/sysml-core/src/tools/*_model.rs`, `crates/sysml-core/src/tools/*_tool*.rs`, `crates/sysml-core/src/tools/mod.rs`, `crates/sysml-core/src/tools/read.rs`, `crates/sysml-core/src/tools/schema.rs`, `crates/sysml-core/src/tools/service.rs`, `crates/sysml-core/src/tools/write.rs`, `src/agent-tools/**` |
| `UiDriver` | `src/agent-tools/editor-surfaces.ts`, `src/agent-tools/ui-*.ts`, `src/agent-ui-driver.ts`, `src/command-events.ts`, `src/diagram/gesture-drop.ts`, `src/ui-gestures.ts` |

#### Functions (56 allocations)

| Function | Allocated to |
|---|---|
| `ApplyEdit` | `crates/sysml-cli/src/headless.rs`, `src/model-service/undo.ts`, `src/model-service/vscode-host.ts` |
| `BridgeMcp` | `src/mcp/bridge-core.ts`, `src/mcp/bridge-main.ts` |
| `BrowseModel` | `src/tree/tree-provider.ts` |
| `CheckDrift` | `crates/sysml-physical/src/check.rs`, `crates/sysml-physical/src/run.rs` |
| `CheckModel` | `crates/sysml-core/src/check.rs` |
| `DriveEditorUi` | `src/agent-tools/ui-tools.ts`, `src/agent-ui-driver.ts`, `src/command-events.ts` |
| `EditModel` | `crates/sysml-core/src/edit/mod.rs`, `crates/sysml-ls/src/plan.rs` |
| `EditRequirements` | `src/requirements/editor.ts`, `src/webview/requirements/main.ts` |
| `ExtractPhysical` | `crates/sysml-physical/src/run.rs` |
| `GenerateDoDAF` | `crates/sysml-core/src/tools/dodaf_gen.rs`, `src/dodaf/generate.ts` |
| `HostDiagram` | `src/diagram/diagram-editor.ts`, `src/diagram/session.ts` |
| `IndexModel` | `crates/sysml-core/src/workspace.rs`, `src/model/index.ts` |
| `LayOutDiagram` | `src/webview/diagram/layout.ts`, `src/webview/diagram/selection-layout.ts`, `src/webview/diagram/sequence-layout.ts` |
| `LoadProject` | `crates/sysml-core/src/manifest.rs`, `crates/sysml-core/src/project.rs`, `crates/sysml-core/src/resolver.rs` |
| `Parse` | `crates/sysml-core/src/parser/mod.rs`, `src/parser/parse.ts` |
| `PlanEdit` | `crates/sysml-core/src/edit/rename.rs`, `crates/sysml-ls/src/plan.rs`, `src/edit/index.ts` |
| `PreviewMarkdownDiagram` | `src/markdown/plugin.ts`, `src/markdown/preview.ts`, `src/markdown/resolve.ts` |
| `PublishProblems` | `src/diagnostics/diagram-publisher.ts`, `src/diagnostics/publisher.ts` |
| `RenderDiagram` | `src/webview/diagram/interaction.ts`, `src/webview/diagram/main.ts`, `src/webview/diagram/renderer.ts` |
| `ReportEditorContext` | `src/agent-tools/editor-surfaces.ts` |
| `RouteIntentToServer` | `src/client/plan-requests.ts`, `src/client/tool-routing.ts` |
| `RouteLspRequest` | `crates/sysml-ls/src/lib.rs` |
| `RunCommand` | `crates/sysml-cli/src/commands.rs`, `crates/sysml-cli/src/main.rs` |
| `SerializeDiagram` | `crates/sysml-core/src/diagram/mod.rs`, `src/diagram/format.ts`, `src/diagram/write-file.ts` |
| `ServeTools` | `crates/sysml-core/src/tools/mod.rs`, `src/agent-tools/index.ts`, `src/mcp/server.ts` |
| `ValidateModel` | `crates/sysml-core/src/validate.rs`, `src/diagnostics/spec-rules.ts` |

### Tooling findings from building the diagrams

1. A requirement view rooted at a requirement drops the `satisfy` edges; they appear only when the owning package is the root, and then the package frame forces long edges that need manual placement.
2. A `satisfy`, `connect` or `interface` whose end is a nested part of a typed usage (`extension.diagramHost.diagramView`) is drawn on the top-level part, so the two post-message links become self-loops on `extension`; they cannot be shown between the nested parts.
3. `allocate X to 'name with spaces'` is accepted but draws no edge in a general diagram; names without spaces work.
4. The diagram's root node is a frame when it is a package or part def, and children stay inside it, so root choice decides whether lines cross a frame. An area part as root gave the cleanest layout.
5. Action flow views do not draw flows from the action's own parameters (`flow from text to parse.text`).
6. Auto layout of a general view with allocations gives one column of components and areas inside a package frame with 30 crossings; it needed a root change and per-node "Hide All Content".
7. The live editor reports `Unresolved import target 'DoDAF'` on `logical/capabilities.sysml` for this folder while `sysml check` reports none.

## Summary

| Area | Result |
|---|---|
| Mechanics (check, extract, porcelain, physical check, CI steps) | Pass |
| Drift tests a to d | 4/4 pass |
| Logical model fidelity | 4 |
| Allocation correctness | 5 (24 correct, 1 coarse, 0 wrong) |
| Infrastructure globs justified | 5 |
| README usefulness | 5 |
| Allocation file reviewability | 4 |
| Previous grade | 4/4/4/4; 20 correct, 5 coarse, 0 wrong |

## 1. Mechanics

| Command | Result |
|---|---|
| `sysml check --strict --project architecture` | 8 files, 0 errors, 0 warnings; 12313 IDs kept, 0 added, 0 orphaned; exit 0 |
| `sysml physical extract --project architecture` | `physical/model.sysml: unchanged (5778 elements)`; exit 0 |
| `git status --porcelain -- architecture` | empty |
| `sysml physical check --project architecture` | 8 files, 0 errors, 0 warnings; exit 0 |
| CI `sysml validate test/cli-validate/clean` / `error` | exit 0 / exit 1 |

CI builds a debug binary (`target/debug/sysml`). This grade used the release binary with the same commands.

## 2. Drift tests

Each test was restored with `git checkout -- . && git clean -fd architecture src crates`.

| Test | Result |
|---|---|
| (a) `physical allocate --remove SysMLEditorFunctions::Parse e_fhkjkgjrz6k9 e_hvj2rb3c98r6` | 133 allocations written; check: `error physical-unallocated-function: Logical function SysMLEditorFunctions::Parse (e_78frm9w6hfcp) is not allocated`; exit 1. Pass |
| (b) `pub fn check_project` made private in `crates/sysml-core/src/check.rs`, re-extract | extract: `removed: crates::sysml-core::check::check_project ... allocations to it are now errors`; check: `allocations.sysml:13:9: error physical-allocation-removed: ... check_project in crates/sysml-core/src/check.rs (e_ry5nreazcng0)`; exit 1. Pass |
| (c) new `src/gradeprobe/probe.ts` with `export function probe()` | 2 errors `physical-untraced-element` (module `src/gradeprobe/probe` and entry point `src/gradeprobe/probe#probe`); exit 1. Pass |
| (d) rename `layoutSelection` to `layoutSelectionRenamed` (3 files) | `renamed kept its ID (e_n67me1jr38dd)`; check 0 errors, 0 warnings; exit 0. Pass |

## 3. Quality

| Criterion | Score | Reason |
|---|---|---|
| Logical model fidelity | 4 | Functions, components, ports and pipelines match the real split (Rust core, LS, CLI, MCP bridge, extension host, webviews, PhysicalModeler outside the core per D179). The TypeScript copies are modelled as shared components, not as a separate legacy core. |
| Allocation correctness | 5 | 24 of 25 sampled entries are correct, 1 is coarse and none are wrong (list below). |
| Infrastructure globs justified | 5 | 11 narrow entries, each explained in `sysml.toml` and the README: test helpers, bundled skill text, and shared helpers. No folder-wide escape hatch except `src/skills/**`, which is generated text. |
| README usefulness | 5 | Covers the file layout, why `source = ".."`, how to regenerate and check, the correct full-symbol `allocate` syntax, the intended overlaps and the CI policy. |
| Allocation file reviewability | 4 | 135 entries, 35 globs, sorted by source. Sources appear only as `e_` IDs, so a reviewer needs `ids.json` to see which function each entry belongs to. |

### Allocation sample (25 of 135, `random.seed(722)`, sorted by source)

| # | Source | Target | Verdict |
|---|---|---|---|
| 1 | Cli | `crates/sysml-cli/src/**` | correct |
| 2 | DiagramHost | `src/diagram/*.ts` | correct |
| 3 | DodafGenerator | `src/dodaf/**` | correct |
| 4 | ManifestLoader | `crates::sysml-core::project` | correct |
| 5 | McpBridge | `crates::sysml-cli::mcp` (relays to the live server) | correct |
| 6 | McpServer | `src/agent-paths` (path mapping helper) | coarse |
| 7 | ModelHost | `src/workspace/**` | correct |
| 8 | ModelIndex | `crates::sysml-core::pipeline` | correct |
| 9 | ModelTree | `src/webview/search/**` | correct |
| 10 | ModelTree | `src/tree/**` | correct |
| 11 | Parser | `src/model/keywords` (lexer reserved words) | correct |
| 12 | Parser | `src/parser/**` | correct |
| 13 | ToolHandlers | `crates::sysml-core::apply` | correct |
| 14 | UiDriver | `src/agent-tools/ui-*.ts` | correct |
| 15 | ApplyEdit | `src/model-service/vscode-host` | correct |
| 16 | DriveEditorUi | `src/agent-ui-driver` | correct |
| 17 | EditModel | `crates::sysml-core::edit::plan_json` | correct |
| 18 | ExtractPhysical | `crates::sysml-physical::run::extract_to_disk` | correct |
| 19 | GenerateDoDAF | `crates::sysml-core::tools::dodaf_gen::generate` | correct |
| 20 | HostDiagram | `src/diagram/session` | correct |
| 21 | LayOutDiagram | `src/webview/diagram/selection-layout#layoutSelection` | correct |
| 22 | LoadProject | `crates::sysml-core::manifest` | correct |
| 23 | PreviewMarkdownDiagram | `src/markdown/preview` | correct |
| 24 | ReportEditorContext | `src/agent-tools/editor-surfaces` | correct |
| 25 | ValidateModel | `crates::sysml-core::validate::validate_document` | correct |

Every glob in the sample covers a folder that belongs to its component.

## 4. Tooling findings (not the model)

1. **`physical allocate` rejects the short `path::symbol` form.** `crates/sysml-core/src/parser/mod.rs::parse`, `crates/sysml-core/src/apply.rs::parse_ops` and `src/parser/parse.ts::parse` all fail with `No physical element matches` (exit 2). Only the full extracted symbol works, for example `src/parser/parse.ts::src/parser/parse#parse`. The `--help` example `src/engine.rs::run` suggests the short form should work. Either resolve the short name within the file or correct the help text.
2. **Allocation entries are hard to read on their own.** They carry only the source `e_` ID, with no name for the logical function. After a rename, `targetSymbol` stays stale (test d kept `#layoutSelection`), which is harmless but can mislead a reviewer. `extract` or `check` could refresh `targetSymbol`, and `allocate` could write a `sourceName`.
3. **The CLI still reports version 0.11.0** on the v0.12.0 branch.
4. `allocate --remove` also writes tombstones to `.sysml/ids.json` (expected, but worth noting for reviewers).

## Comparison with the previous grade

The previous grade was 4/4/4/4 with 20 correct, 5 coarse and 0 wrong. This grade is 4/5/5/5 for the same four criteria, plus 4 for the new reviewability criterion, with 24 correct, 1 coarse and 0 wrong. Allocation precision improved, the infrastructure list is narrower and documented, and the README now gives the working `allocate` syntax. All drift tests pass.

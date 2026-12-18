# v0.12.0 acceptance (#591): architecture model of this repository, independent grade (PR #722)

Branch `acceptance/v0120-architecture`, graded at the PR head. Binary: `cargo build --release -p sysml-cli` (CLI reports 0.11.0). Spec: `openspec/changes/add-logical-physical-model/` (D174 to D181).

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

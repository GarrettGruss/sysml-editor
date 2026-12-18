## Why

DoDAF-style architecture models describe what a system should be (logical), but nothing ties them to the code that exists. Models and code drift apart and nobody notices. We want a physical model of the real codebase that cannot be wrong by hand, a reviewed link from the logical model to it, and checks that fail in CI when they disagree.

## What Changes

- Add a coarse, hand-written logical model convention (DoDAF capability and component level, reusing the existing DoDAF library).
- Add a generated physical model: an extractor reads a codebase (modules, public classes and functions, call and dependency graph) and writes SysML `part`s and `action`s, each carrying a `@CodeRef { path; symbol; language; }` metadata anchor. It is regenerated in CI and never hand-edited (D174, D175).
- Add the link: SysML v2 `allocate` from logical functions and components to physical parts and actions, in a separate reviewed file, keyed to stable `e_` IDs from v0.9.0 (D176). The extractor reuses an element's ID when its symbol only moved or was renamed (D177).
- Add drift checks as validation rules run by `sysml validate` in CI (D178).
- Add a `[physical]` table to the v0.11.0 project manifest `sysml.toml` for languages, source roots, include/exclude globs and infrastructure globs (D180); no standalone config file.
- Acceptance (#591): a logical model of this repository, the generated physical model and reviewed allocations committed under `architecture/`, checked in CI by `sysml physical check`.
- Implement it as an extension of the Rust core library, in a new crate `sysml-physical` depending on `sysml-core`, exposed through the `sysml` CLI (`sysml physical extract`, `sysml physical check`) and agent tools. No TypeScript implementation (D179).

## Capabilities

### New Capabilities
- `physical-model`: extraction, anchors, allocation file, ID reuse and drift checks.

## Impact

- New crate `sysml-physical` plus CLI subcommands and agent tool handlers. Depends on `rewrite-language-server` (v0.9.0: Rust core, `sysml` CLI, `e_` IDs, `ids.json`) and `add-project-manifest` (v0.11.0: `sysml.toml`).
- Parser dependencies (tree-sitter grammars) are added only to the new crate.
- Risk: extraction granularity. A full symbol graph is noisy; the default is module level plus public entry points, configurable in the `[physical]` table of `sysml.toml` (D180).
- `fixtures/` is not touched.

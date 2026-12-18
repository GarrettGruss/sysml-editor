# Tasks

## A. Crate and metadata. Files: new crate `sysml-physical`, metadata library

- [x] A.1 Create crate `sysml-physical` depending on `sysml-core`; add the `CodeRef` metadata definition (D175, D179)
- [x] A.2 Load and validate the `[physical]` table of `sysml.toml` through the manifest loader; defaults (D180)

## B. Extractor

- [x] B.1 Extractor trait and Python, TypeScript and Rust tree-sitter implementations (D181)
- [x] B.2 Emit `part`s, `action`s and dependency edges with `@CodeRef` (D174, D175)
- [x] B.3 ID reuse on move and rename through `ids.json` (D177); test move, rename, removal

## C. Allocation and checks

- [x] C.1 Allocation file format keyed by `e_` ID (D176)
- [x] C.2 Drift rules 1 to 3 in `sysml validate` and `sysml physical check` (D178)
- [x] C.3 Optional architecture-violation rule (D178)

## D. CLI, tools, CI

- [x] D.1 `sysml physical extract` and `check` subcommands, agent tool handlers (D179)
- [x] D.2 CI job: regenerate, fail on diff, run `sysml validate`
- [x] D.3a Resolve the open questions in design.md (proposed defaults, pending maintainer review)
- [x] D.3b Document the feature

## E. Acceptance (#591). Files: `architecture/`, CI workflow

- [x] E.1 Write the logical model of this repository by hand in `architecture/logical/` (capabilities and components, reusing the DoDAF library)
- [x] E.2 Generate `architecture/physical/` with `sysml physical extract` and commit it
- [x] E.3 Write and review `architecture/allocations.sysml` (keyed by `e_` ID)
- [x] E.4 Add `architecture/sysml.toml` (dependency `dodaf`; `nasa-se` left out because the model uses no NASA requirement attributes; `[physical]` table) and `architecture/README.md`
- [x] E.5 CI runs `sysml physical check` on `architecture/` and fails on drift or on a diff after regeneration

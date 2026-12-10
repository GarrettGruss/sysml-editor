# Tasks

## A. Crate and metadata. Files: new crate `sysml-physical`, metadata library

- [ ] A.1 Create crate `sysml-physical` depending on `sysml-core`; add the `CodeRef` metadata definition (D151, D155)
- [ ] A.2 Config loading and defaults (D156)

## B. Extractor

- [ ] B.1 Extractor trait and Python, TypeScript and Rust tree-sitter implementations (D157)
- [ ] B.2 Emit `part`s, `action`s and dependency edges with `@CodeRef` (D150, D151)
- [ ] B.3 ID reuse on move and rename through `ids.json` (D153); test move, rename, removal

## C. Allocation and checks

- [ ] C.1 Allocation file format keyed by `e_` ID (D152)
- [ ] C.2 Drift rules 1 to 3 in `sysml validate` and `sysml physical check` (D154)
- [ ] C.3 Optional architecture-violation rule (D154)

## D. CLI, tools, CI

- [ ] D.1 `sysml physical extract` and `check` subcommands, agent tool handlers (D155)
- [ ] D.2 CI job: regenerate, fail on diff, run `sysml validate`
- [ ] D.3 Resolve the open questions in design.md and document the feature

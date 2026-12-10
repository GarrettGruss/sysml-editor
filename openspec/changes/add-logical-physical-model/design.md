# Design

## Context

v0.9.0 moves the core into Rust with a `sysml` CLI, stable `e_` element IDs and a committed `.sysml/ids.json` reconciler. This change builds on those. Decision numbers continue after D149.

## Decisions

### D150: Logical is hand-written and coarse, physical is generated
The logical model stays at capability and component level and is written by people. The physical model is machine output only. If the physical model is wrong, the extractor is fixed; the generated file is never edited by hand and is regenerated in CI (a diff after regeneration fails the build).

### D151: Code anchor metadata
Every generated `part` and `action` carries `@CodeRef { path; symbol; language; }` from a small metadata library shipped with the tool. `path` is workspace-relative, `symbol` is the language-qualified name (for a module, the module path).

### D152: Allocation lives in a separate reviewed file
`allocate` relationships from logical functions and components to physical parts and actions are kept in their own `.sysml` file, the only hand-maintained part of the physical side. Targets are referenced by `e_` ID (through `ids.json`), not by name, so a rename does not break them.

### D153: ID reuse across moves and renames
On regeneration the extractor matches old to new elements by `@CodeRef` first, then by a content hash of the symbol and its owner. A symbol that only moved or was renamed keeps its `e_` ID and its allocations; an unmatched old symbol is reported as removed, an unmatched new symbol gets a new ID through the v0.9.0 reconciler.

### D154: Drift checks are validation rules
Run by `sysml validate` (headless, so CI can use it) and by `sysml physical check`:
1. Every logical function is allocated (error).
2. Every significant physical element traces to a logical element or is marked infrastructure (warning, configurable to error).
3. An allocation to a removed symbol is an error that names the symbol and path.
4. Optional: each logical interface has a matching physical dependency edge, and a physical edge between components with no logical interface is reported (architecture-violation check).

### D155: Rust crate, CLI and agent tools only
New crate `sysml-physical` depends on `sysml-core`; it does not change core. The CLI gains `sysml physical extract <src> --lang <lang>` and `sysml physical check`. Agent tools call the same functions. There is no TypeScript implementation and no standalone mode beyond the CLI that v0.9.0 already provides.

### D156: Granularity is module level plus public entry points by default
Configurable by a config file: depth (module, public symbol, all), include and exclude globs, and the call-edge limit. Defaults keep the output reviewable.

### D157: Language support through tree-sitter
Supported languages: Python, TypeScript and Rust (maintainer decision, 2026-12-10), using tree-sitter grammars behind one extractor trait, so later languages add a module only. `--lang` accepts `python`, `typescript` and `rust`.

## Risks / Trade-offs

- Granularity: too fine and the model is noise, too coarse and drift is missed. Mitigated by D156.
- Call graphs from syntax alone miss dynamic dispatch; edges are best effort and labelled as such.
- ID matching can mis-pair after large refactors; unmatched cases are reported, never guessed silently.

## Open Questions

1. Whether tree-sitter is enough or a language server is needed for call edges.
2. Config format for granularity (TOML next to `ids.json`, or in a SysML metadata block).
3. Where the generated file lives (committed `model/physical.sysml` or generated in CI only).
4. How infrastructure is marked (a `@Infrastructure` metadata on the element, a config glob list, or both).

# Design

## Context

v0.9.0 moves the core into Rust with a `sysml` CLI, stable `e_` element IDs and a committed `.sysml/ids.json` reconciler. This change builds on those. v0.11.0 added the project manifest `sysml.toml` (`add-project-manifest`, D150 to D173), so this change's decisions are D174 to D181.

## Decisions

### D174: Logical is hand-written and coarse, physical is generated
The logical model stays at capability and component level and is written by people. The physical model is machine output only. If the physical model is wrong, the extractor is fixed; the generated file is never edited by hand and is regenerated in CI (a diff after regeneration fails the build).

### D175: Code anchor metadata
Every generated `part` and `action` carries `@CodeRef { path; symbol; language; }` from a small metadata library shipped with the tool. `path` is workspace-relative, `symbol` is the language-qualified name (for a module, the module path).

### D176: Allocation lives in a separate reviewed file
`allocate` relationships from logical functions and components to physical parts and actions are kept in their own `.sysml` file, the only hand-maintained part of the physical side. Targets are referenced by `e_` ID (through `ids.json`), not by name, so a rename does not break them.

Format (implemented): each allocation is an `allocation` element with `@Allocation { source = "e_..."; target = "e_..."; }` (metadata `Physical::Allocation`; optional `targetPath` and `targetSymbol` hints that name the target in messages if it is removed). `source` and `target` are `e_` IDs of `.sysml/ids.json`, so run `sysml index` once so hand-written elements have IDs. Diagnostic codes: `physical-unallocated-function`, `physical-untraced-element`, `physical-allocation-removed`, `physical-allocation-source-missing`, `physical-allocation-format`, and for rule 4 `physical-interface-unrealized` and `physical-architecture-violation` (warnings; enabled by `architecture-check = true` in `[physical]`; `untraced = "error"` makes rule 2 an error). Instead of one `target`, an allocation may carry `targetGlob = "src/dodaf/**"` (a glob over `@CodeRef` paths): it covers every module and entry point under it for rule 2, so one reviewable entry allocates a component. Rule 3 does not apply to a glob, but a glob that matches nothing is the warning `physical-allocation-glob-empty`. `sysml physical allocate <logical> <physical>... [--remove] [--file FILE]` and the tool `sysml_physical_allocate` add or remove allocations (logical as qualified name or `e_` ID; physical as `path[::symbol]`, qualified name, `e_` ID or a glob), resolving through `.sysml/ids.json`, into `allocations.sysml` by default; idempotent and sorted. Allocation element names derive from the source ID and the target path and symbol (or glob), not the target ID, so retargeting one allocation does not rename the others. A module counts as traced when it or one of its entry points is allocated. An allocation file is one whose code (not comments, `doc` text or strings) uses `@Allocation`. Rust edges come from `use` declarations and from path-qualified references (`other_crate::m::f()`, type paths) whose first segment is a workspace crate. Rule 4 matches interface ends to logical parts by simple name and reads physical edges from the generated `dependency` lines.

### D177: ID reuse across moves and renames
On regeneration the extractor matches old to new elements by `@CodeRef` first, then by a content hash of the symbol and its owner. A symbol that only moved or was renamed keeps its `e_` ID and its allocations; an unmatched old symbol is reported as removed, an unmatched new symbol gets a new ID through the v0.9.0 reconciler. `sysml physical extract --check` (#779) regenerates in memory and reports structural differences only, with exit codes and `--format json` like `sysml check`; the hashes stay in the committed model and hash-only differences pass with a count. If the committed hash is stale (the body changed, `--check` passed, and the function or file was then renamed or moved), the element is matched by structure instead: the only function that disappeared from and appeared in a module, or the only one of its name that moved, with the same call edges; or a module with the same path or members. The output marks such an ID (`data.reused[].matchedBy` = `structure`) and lists its allocations so you can confirm it. If the match is not certain, no ID is carried over: the element is listed as removed with its candidates and the affected allocations. Structure is evidence here because a body change that alters call edges fails `--check`, so the committed edges are current. Trivial source (empty, only whitespace or comments, or under 12 non-blank characters) is excluded from hash-based move and rename matching and gets a new ID, so an empty `__init__.py` deleted in one place and added in another does not inherit the old ID (lead default, pending maintainer review).

### D178: Drift checks are validation rules
Run by `sysml validate` (headless, so CI can use it) and by `sysml physical check`:
1. Every logical function is allocated (error).
2. Every significant physical element traces to a logical element or is marked infrastructure (warning, configurable to error).
3. An allocation to a removed symbol is an error that names the symbol and path.
4. Optional (`architecture-check = true`), hierarchical:
   - Ends of an `interface`, `connection`, `connect` or `bind` are resolved along their full dotted path from the owning definition through part usages to the deepest part usage (a trailing port is not a part), then to its definition.
   - The component tree: a part definition's children are the definitions of the part usages it owns, recursively. A definition used in several places has several parents. A component's code is the modules allocated to it or to any descendant; a function counts for the component that performs it (`perform action`).
   - 4a (`physical-interface-unrealized`): an interface joining components c and d is unrealised when no physical dependency edge runs between code(c) and code(d). An interface whose definition, or a definition it specialises, carries `@Protocol` (library `Physical`) is realised at run time by a protocol (LSP, postMessage, HTTP, a spawned process, files) and is never reported; it still counts for 4b.
   - 4b (`physical-architecture-violation`): a physical dependency edge between modules m1 and m2 is covered when an interface joins an ancestor-or-self c of an owner of m1 with an ancestor-or-self d of an owner of m2, with c and d distinct and neither an ancestor of the other. A subsystem-pair interface covers all edges between the leaves beneath it; an edge between two leaves inside one subsystem needs an interface below their common ancestor. Edges between modules owned by the same component, or by a component and one of its descendants (for example code of a function performed by a non-leaf component), are internal and not checked. An interface end whose dotted path does not resolve in full is ignored rather than attributed to an ancestor.
   - A binding or connection between a component and one of its own descendants (delegation) is neither an interface between components nor unrealised.
   - Messages name the components (qualified names) and, for 4b, the two modules.

### D179: Rust crate, CLI and agent tools only
New crate `sysml-physical` depends on `sysml-core`; it does not change core. The CLI gains `sysml physical extract <src> --lang <lang>` and `sysml physical check`. Agent tools call the same functions. There is no TypeScript implementation and no standalone mode beyond the CLI that v0.9.0 already provides.

### D180: Granularity is module level plus public entry points by default
Configured in a `[physical]` table of the project's `sysml.toml` (manifest format and discovery: add-project-manifest D151, D152), not a standalone file: `languages`, `source` (the folder SRC defaults to, relative to the project folder, for example `..` for an architecture project in a subfolder; an explicit SRC overrides it), `roots` (source roots, relative to that folder), `include` and `exclude` globs, `infrastructure` globs, `depth` (module, public symbol, all) and the call-edge limit. Defaults keep the output reviewable; the default `exclude` skips `node_modules`, `target`, `.git`, `dist`, Rust tests (`**/tests.rs`, `**/tests_*.rs`, `**/tests/**`) and TypeScript tests (`**/*.test.ts`, `**/*.spec.ts`, `**/test/**`). The table is optional; without it `sysml physical` needs `--lang` and a source path. A root must stay inside the source folder (the project directory unless `source` is set): one that is absolute, climbs out with `..`, or resolves outside through a symlink is a `physical-value` error. Symlinks are not followed while walking the roots.

### D181: Language support through tree-sitter
Supported languages: Python, TypeScript and Rust (maintainer decision, 2026-12-10), using tree-sitter grammars behind one extractor trait, so later languages add a module only. `--lang` accepts `python`, `typescript` and `rust`.

## Risks / Trade-offs

- Granularity: too fine and the model is noise, too coarse and drift is missed. Mitigated by D180.
- Call graphs from syntax alone miss dynamic dispatch; edges are best effort and labelled as such.
- ID matching can mis-pair after large refactors; unmatched cases are reported, never guessed silently.

## Resolved Questions

Proposed defaults by the lead, pending maintainer review. The maintainer has not decided these.

1. Parsing: tree-sitter only, no language server. Call edges are best effort and labelled as such in the output.
2. Config: the `[physical]` table in `sysml.toml` (see D180).
3. Generated file: `architecture/physical/` is committed; CI regenerates it and fails on a diff.
4. Infrastructure: marked by `infrastructure` globs in `[physical]` plus an `@Infrastructure` metadata tag on the element; either marks it.

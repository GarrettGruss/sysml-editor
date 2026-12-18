# Design

## Context

Decision numbers continue after D149 (the highest used under `openspec/`).

### What the standard defines (verified locally)

Source: `fixtures/sysml-v2-release/sysml-v2-release/doc/1-Kernel_Modeling_Language.pdf`, clause 10.3 "Model Interchange Projects" (Figure 42, Tables 12 and 13), and `doc/2a-OMG_Systems_Modeling_Language.pdf` (Part 1, Model Interchange Conformance). The local release is KerML v1.1 Beta 2 and SysML v2.1 Beta 2, not 1.0; the 1.0 wording was not checked, so the field names below are from 1.1 Beta 2 and are TBR against 1.0. The normative JSON schema `ModelInterchange.json` is referenced by the spec but is not in the fixtures (TBR).

- A project interchange file is a ZIP archive of model interchange files, one per root namespace, in a clause 10.2 format (`.kerml`, `.json`, `.xmi`; for SysML, textual files use `.sysml`). Extension `.kpar` (KerML Project Archive); SysML conformance requires `.kpar`.
- The archive top level contains exactly one `.project.json` and exactly one `.meta.json`. Other file names are free; subdirectories are allowed but the project global scope is a flat namespace of the root namespaces; each file has a unique archive path. Paths in metadata are relative to the archive root, `/` separated.
- `.project.json` (InterchangeProject, Table 12): `name` (string, required), `version` (string, required), `description`, `license`, `maintainer` (array of strings), `website` (IRI), `topic` (array of strings), `usage` (array of objects) with `resource` (IRI, required) and `versionConstraint` (string, optional).
- `.meta.json` (Table 13): `index` (required; each name and shortName of top-level elements of root namespaces mapped to the file path), `created` (required, ISO 8601), `metamodel` (IRI, optional; default KerML for `.kpar`; SysML's version-specific OMG IRI, exact value TBR), `includesDerived`, `includesImplied` (booleans), `checksum` (optional; path to list of `{value, algorithm}`; algorithm rules in Note 6, not read, TBR).
- Versions: semantic versioning recommended; constraints recommended as semver ranges; tools should report constraint violations on import for used projects with dereferenceable IRIs. Every referenced element must be in the archive or a used project.
- The standard defines no authoring manifest, no lock file, no registry, and no way to resolve a `resource` IRI beyond "if dereferenceable, it should resolve to a project interchange file".

## Decisions

### D150: The project file is `sysml.toml`; `.kpar` is interchange only
Maintainer decision (relayed by the coordinator). Authoring uses a Cargo-style TOML file at the project root, not `.project.json`: comments, ranges and path dependencies, and no generated data (index, created, checksum). File name: see D162.

### D151: Manifest format
```toml
[project]
name = "vehicle-architecture"      # required, [a-z0-9][a-z0-9._-]*
version = "0.1.0"                  # required, semver
description = "..."
license = "MIT"
maintainers = ["A. Person"]
website = "https://example.org"
topics = ["automotive"]

[scope]
include = ["**/*.sysml", "**/*.kerml"]   # default; relative to the project root
exclude = ["**/node_modules/**"]   # same meaning as sysml.exclude

[dependencies]
dodaf = "^2.2"
nasa-se = { version = "1", path = "../libs/nasa-se" }
vehicle-lib = { path = "../vehicle-lib" }

[library]
standard = true                    # implicit; false is an error for now (D166)
```
`sysml init --lib` marks a project meant to be depended on (no behavioural difference in v0.11.0 except the starter file). Unknown keys are a warning. Versions and ranges follow semver and npm range syntax, as the KerML text recommends.

### D152: Discovery and scope
The project root is the nearest ancestor directory (of the cwd, the opened folder or file) containing `sysml.toml`. The editor, language server and CLI load the `.sysml` files under the root filtered by `[scope]` (plus the hidden-folder rule, `files.exclude`, `search.exclude`) and the files of transitive dependencies, whichever folder is opened. A file in a nested project belongs to that nested project only; the outer project reaches it by declaring a path dependency. No manifest at or above the opened folder gives today's behaviour exactly. `sysml.exclude` is merged with `[scope].exclude` (union): the manifest travels with the repo, the setting stays per user.

### D153: Dependency resolution
A dependency is `name = "range"` or a table with `path` and optional `version`. Sources in order: (1) `path`, relative to the manifest; (2) library folders from the setting `sysml.libraryPaths` and CLI `--library-path` (each subfolder with a `sysml.toml`, indexed by name and version); (3) bundled projects (DoDAF 2.02 and NASA SE libraries, each with a manifest; names from a built-in table, D170). The standard library is implicit and never listed. The dependency's own `[project].name` must equal its key. One version per name per project graph. Dependency elements are read-only (existing library rule). No registry, git or URL sources in v0.11.0 (Q6): the standard defines none, and collaboration is git.

### D154: `ids.json`, diagrams, `exclude`
`.sysml/ids.json` lives at the project root, covers only the project's own files, with project-relative paths. Dependency elements get deterministic `lib_`-style ids from project name, version and qualified name, never stored. `.sysmld` `root`/`sources` paths stay relative to the diagram file; a source inside a dependency is a dependency reference (qualified-name form, D165) so a diagram survives moving the dependency. A folder with no manifest keeps its sidecar at the opened folder.

### D155: `architecture/` (#591)
The v0.12.0 `architecture/` folder is created with its own `sysml.toml` declaring `dodaf` and `nasa-se` dependencies (via `sysml init` and `sysml add`). Inside a repo with other models it is a nested project. #591 consumes this change and must not duplicate scope logic.

### D156: Diagnostics
Reported by `sysml check` and `sysml project check`, and in the editor on `sysml.toml` with the range of the offending key: `manifest-parse`, `dependency-unresolved`, `dependency-version` (found, no version satisfies), `dependency-conflict` (two ranges on one name with no common version, naming both requesters), `dependency-cycle`, `dependency-name-mismatch`, `lock-stale` (see D160). Errors give a non-zero exit (`--strict` includes warnings). The editor still loads what resolves.

### D157: `.kpar` export
`sysml export --kpar [-o file]` writes a ZIP with the project's own `.sysml` files (relative paths kept; `.sysmld` diagrams and `.sysml/ids.json` only with `--with-diagrams`, D169), `.project.json` and `.meta.json`.

| sysml.toml | .project.json |
|---|---|
| project.name, version, description, license, website | name, version, description, license, website |
| project.maintainers | maintainer |
| project.topics | topic |
| dependencies.X | usage[].resource, usage[].versionConstraint |
| scope, library, sysml.lock | no equivalent |

`usage.resource` is an IRI: for path or bundled dependencies `urn:sysml-editor:project:<name>` (TBR, D164); the standard library its OMG IRI (TBR). `.meta.json` is generated: `index` from root namespaces' names and shortNames, `created` now (UTC; `SOURCE_DATE_EPOCH` honoured), `metamodel` the SysML IRI (TBR), `checksum` a SHA-256 per file, written by default (D171; `--no-checksum` omits it), `includesDerived` and `includesImplied` false.

### D158: `.kpar` import
`sysml import FILE.kpar [-d dir]` unzips into a new folder (refuses a non-empty one), validates the two top-level files and that `index` paths exist, writes `sysml.toml` from `.project.json`. `.sysml` and `.kerml` files are imported; `.json` and `.xmi` model files are reported unsupported and skipped (D168). Each `usage` becomes a dependency: a `resource` matching a bundled or library project by name becomes a name dependency; others a `path` placeholder plus `dependency-unresolved`. Nothing is fetched from IRIs.

Does not round-trip: `[scope]`, `[library]` and `sysml.lock` (TOML-only); comments and key order in `sysml.toml`; exact `resource` IRIs of path dependencies; `created`, `index`, `checksum` (regenerated on export, dropped on import); `.sysmld` diagrams and `.sysml/` data (excluded by default, D169); non-`.sysml` model files; `includesDerived` and `includesImplied`; version constraints not expressible as semver ranges (export warns).

### D159: CLI generates and maintains `sysml.toml` (maintainer decision)
Maintainer decision (relayed by the coordinator): like uv with `pyproject.toml`.
- `sysml init [DIR] [--name N] [--lib] [--from-folder]`: creates `sysml.toml` (name from the folder name, version `0.1.0`), a starter `model.sysml` if the folder has no `.sysml` file, and a `.gitignore` entry if one is needed (reserved for future use; no cache exists in v0.11.0, D172). `--from-folder` infers `[scope].include` globs from existing `.sysml` files. Refuses to overwrite a manifest.
- `sysml add <dep> [--path P] [--version RANGE]` and `sysml remove <dep>`: edit `[dependencies]` in place preserving comments and formatting (the `toml_edit` crate), then re-resolve and update `sysml.lock`. `add` without `--path` and `--version` resolves from library folders or bundled projects and writes `^<found version>`.
- `sysml tree`: prints the resolved dependency tree (`--json`). `sysml project check`: validates manifest and resolution (D156).
- All commands find the nearest `sysml.toml` upward from the cwd; `--project DIR` overrides (`--workspace` is kept as an alias of `--project`, D173). `--no-project` ignores manifests. Live-session discovery (`discovery.rs`) keys on the project root when a manifest exists, else on the folder, so a CLI run in a subfolder finds the editor that opened the project.

### D160: Lock file and sync (maintainer decision)
Maintainer decision (relayed by the coordinator). `sysml lock` writes `sysml.lock` (TOML, committed): per resolved package `name`, `version`, `source` (`path`, `library` or `bundled`) and `hash` (SHA-256 over the package's sorted file paths and contents; bundled projects also carry the extension version). `sysml sync` fills no cache: it resolves the dependencies, verifies hashes and writes the lock file (D172). The standard library entry records the bundled version (D166). The `hash` is the SHA-256 reused from the `.meta.json` checksum scheme (D171). `--locked` fails when `sysml.lock` would change (manifest and lock disagree, or a hash differs); `--frozen` additionally forbids resolving anything not in the lock and forbids resolving anything not in the lock. Both report `lock-stale`. Plain `lock`, `add`, `remove` and `sync` update or create the lock. Without a lock, `sysml check` resolves fresh and warns.

### D161: Editor integration (maintainer decision)
Maintainer decision (relayed by the coordinator). The command "Initialise SysML Project" runs the same core logic as `sysml init` (one implementation in `sysml-core`, called through the language server or the bundled binary; no TypeScript copy). It asks for the name and whether to infer globs, then opens `sysml.toml`. Edits to `sysml.toml` or `sysml.lock` (by hand or by the CLI) reload the language server's project scope and dependencies without a window reload; diagnostics from D156 show on `sysml.toml`.

## Risks / Trade-offs
- Two sources of scope (`sysml.exclude` and `[scope]`): the union rule is simple; surprising only when a user widens by manifest what the setting removes.
- A lock with only local sources is low value today; kept for the workflow, for pinning the standard library version and for hash checking of bundled libraries across extension upgrades.
- Export IRIs and metamodel values are unverified (TBR); export is gated on confirming them.

### D162: File name is `sysml.toml` (maintainer decision, 2026-12-14)
The manifest is `sysml.toml` at the project root. `.sysml/project.toml` and `sysml-project.toml` are rejected.

### D163: Upward search; multi-root (maintainer decision, 2026-12-14)
The manifest is found by searching upward from the opened folder or file, as Cargo and uv do. In a multi-root VS Code workspace each project gets its own language-server workspace (one per project root); roots without a manifest keep today's behaviour.

### D164: IRI scheme (maintainer decision, 2026-12-14)
The IRI scheme for `usage.resource` follows the KerML 1.0 text. Anything the text leaves unsettled stays marked TBR (the path and bundled `urn:sysml-editor:project:<name>` form, the standard library IRI and the `metamodel` value) until confirmed against `ModelInterchange.json`.

### D165: Diagram references into dependencies (maintainer decision, 2026-12-14)
A diagram refers to an element of a dependency by qualified name. The `.sysmld` format version is not bumped; readers that do not know dependencies resolve the qualified name as before.

### D166: Standard library version (maintainer decision, 2026-12-14)
The version of the bundled standard library is pinned in `sysml.lock` as an entry with source `bundled`. A newer extension keeps the locked version when it still ships it, else reports `lock-stale`.

### D167: Remote sources out of scope (maintainer decision, 2026-12-14)
Git, URL and registry sources are out of scope for v0.11.0. Revisit later; collaboration is git.

### D168: `.kpar` import formats (maintainer decision, 2026-12-14)
Import supports `.sysml` and `.kerml` model files only. `.json` and `.xmi` model files are reported unsupported in the non-round-trip report and skipped.

### D169: Diagrams and `ids.json` in `.kpar` (maintainer decision, 2026-12-14)
`.sysmld` diagrams and `.sysml/ids.json` are excluded from a `.kpar` by default; `sysml export --kpar --with-diagrams` includes them under their project-relative paths. Import of such a `.kpar` restores them.

### D170: Bundled library names (maintainer decision, 2026-12-14)
The names and versions of the bundled libraries (`dodaf`, `nasa-se`, and the standard library) come from a built-in table in the CLI (in `sysml-core`, shared with the language server), not from shipped manifests.

### D171: Checksums (maintainer decision, 2026-12-14)
`.meta.json` checksums use SHA-256 and are written by default. The lock file's package `hash` reuses the same hashing scheme.

### D172: `sysml sync` (maintainer decision, 2026-12-14)
`sysml sync` fills no cache. It resolves dependencies and writes the lock file only.

### D173: `--workspace` (maintainer decision, 2026-12-14)
`--workspace` is kept as an alias of `--project`.

# Tasks

Each numbered group is sized for one agent PR. Groups 1 to 3 are sequential; 4 to 7 depend on 1 to 3; 8 depends on all earlier groups. Decisions D162 to D173 are recorded in design.md.

## 1. Manifest parse and model (`sysml-core`)
- [x] 1.1 `sysml-core` manifest module: parse and validate `sysml.toml` (D151, D162), unknown-key warnings, semver ranges; unit tests
- [x] 1.2 Built-in table of bundled library names and versions (`dodaf`, `nasa-se`, standard library) (D170); the DoDAF and NASA SE libraries become named projects, the standard library stays implicit
- [x] 1.3 Manifest diagnostics `manifest-parse` and `dependency-name-mismatch` with key ranges (D156); one test per diagnostic

## 2. Discovery and scope (workspace scan, language server)
- [x] 2.1 Upward project discovery (nested projects, `--no-project`) and `[scope]` filtering in `crates/sysml-core/src/project.rs` (D152, D163); tests for subfolder, nested, no manifest
- [x] 2.2 Dependency resolver: path, library folders, bundled projects, one version per name, cycles (D153, D156); one test per diagnostic
- [x] 2.3 Language server loads project scope and dependencies, one language-server workspace per project root in a multi-root workspace (D163), reloads on `sysml.toml` or `sysml.lock` change, publishes D156 diagnostics on `sysml.toml` (D161)

## 3. Lock file
- [x] 3.1 `sysml.lock` writer and reader with SHA-256 package hashes reusing the checksum scheme (D160, D171); deterministic output test
- [x] 3.2 Pin the bundled standard library version in the lock (D166); `lock-stale` diagnostic; tests for stale manifest, changed hash, upgraded extension

## 4. CLI commands
- [x] 4.1 `sysml init [DIR] [--name] [--lib] [--from-folder]` with starter `model.sysml` and `.gitignore` entry; refuses to overwrite (D159)
- [x] 4.2 `sysml add` and `sysml remove` editing `[dependencies]` with `toml_edit`, preserving comments and formatting, then re-resolve and lock; golden-file tests on a commented manifest
- [x] 4.3 `sysml lock` and `sysml sync` (resolve, verify, write the lock; no cache, D172), `--locked`, `--frozen`; tests for stale manifest, changed hash, frozen with unlocked dependency
- [x] 4.4 `sysml tree` (text and `--json`) and `sysml project check`
- [x] 4.5 Nearest-manifest-upward lookup from the cwd, `--project DIR`, `--workspace` kept as alias (D173), `--no-project`; `discovery.rs` keyed on project root

## 5. `.kpar` export
- [x] 5.1 `sysml export --kpar` with `.project.json` and `.meta.json` (index, created, SHA-256 checksums by default, `--no-checksum`) (D157, D171); deterministic test
- [x] 5.2 Diagrams and `.sysml/ids.json` excluded by default, `--with-diagrams` includes them (D169); IRIs and `metamodel` follow the KerML 1.0 text, unsettled values marked TBR (D164)

## 6. `.kpar` import
- [x] 6.1 `sysml import FILE.kpar [-d dir]`: unzip, validate, write `sysml.toml` from `.project.json`, dependencies from `usage` (D158)
- [x] 6.2 Accept `.sysml` and `.kerml` only; report `.json` and `.xmi` unsupported; non-round-trip report; round-trip test with a dependency and with `--with-diagrams` (D168, D169)

## 7. Extension integration and settings
- [x] 7.1 Command "Initialise SysML Project" calling the shared core logic; `sysml.libraryPaths` setting; `sysml.exclude` description updated; dependency elements read-only (D161)
- [x] 7.2 `ids.json` at project root with project-relative paths; diagram references into dependencies by qualified name, no `.sysmld` format bump (D154, D165)
- [x] 7.3 Integration test: edit `sysml.toml` in the editor and see the scope change (one VS Code run at a time)

## 8. Docs and skills
- [x] 8.1 Document in README and the sysml-modeling skill (manifest, lock, CLI commands, `.kpar`); confirm remote sources are out of scope (D167)
- [ ] 8.2 Tell #591 the project is ready

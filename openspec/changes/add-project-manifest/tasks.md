# Tasks

## 0. Resolve before coding
- [ ] 0.1 Answer open questions 1, 2, 3, 4 and 9 in design.md; confirm IRIs and `metamodel` against `ModelInterchange.json` (not in fixtures)

## 1. Manifest in core
- [ ] 1.1 `sysml-core` manifest module: parse and validate `sysml.toml` (D151), unknown-key warnings, semver ranges; unit tests
- [ ] 1.2 Project discovery (upward search, nested projects, `--no-project`) and scope filtering in `workspace.rs` (D152); tests for subfolder, nested, no manifest
- [ ] 1.3 Dependency resolver: path, library folders, bundled projects, one version per name, cycles (D153, D156); one test per diagnostic

## 2. Bundled libraries as projects
- [ ] 2.1 Ship the DoDAF and NASA SE libraries with project names and versions; standard library stays implicit

## 3. Lock and sync
- [ ] 3.1 `sysml.lock` writer and reader, content hashing (D160); deterministic output test
- [ ] 3.2 `sysml lock`, `sysml sync`, `--locked`, `--frozen`, `lock-stale` diagnostic; tests for stale manifest, changed hash, frozen with unlocked dep

## 4. CLI
- [ ] 4.1 `sysml init [DIR] [--name] [--lib] [--from-folder]` incl. starter `model.sysml` and `.gitignore` entry; refuses to overwrite (D159)
- [ ] 4.2 `sysml add` and `sysml remove` editing `[dependencies]` with `toml_edit`, preserving comments and formatting, then re-resolve and lock; golden-file tests on a commented manifest
- [ ] 4.3 `sysml tree` (text and `--json`) and `sysml project check`
- [ ] 4.4 Nearest-manifest-upward lookup from the cwd, `--project DIR`, `--workspace` alias, `--no-project`; `discovery.rs` keyed on project root

## 5. Language server and extension
- [ ] 5.1 Language server loads project scope and dependencies, reloads on `sysml.toml` or `sysml.lock` change, publishes D156 diagnostics on `sysml.toml` (D161)
- [ ] 5.2 Command "Initialise SysML Project" calling the shared core logic; `sysml.libraryPaths` setting; `sysml.exclude` description updated; dependency elements read-only
- [ ] 5.3 `ids.json` at project root with project-relative paths; diagram dependency references per Q4 (D154)
- [ ] 5.4 Integration test: edit `sysml.toml` in the editor and see the scope change (one VS Code run at a time)

## 6. Interchange
- [ ] 6.1 `sysml export --kpar` with `.project.json` and `.meta.json` (D157); deterministic test
- [ ] 6.2 `sysml import` (D158) with a non-round-trip report; round-trip test with a dependency

## 7. Hand-off
- [ ] 7.1 Document in README and the sysml-modeling skill; tell #591 the project is ready

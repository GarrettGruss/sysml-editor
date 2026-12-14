## Why

Model scope today is "the opened folder, minus `sysml.exclude`, plus the embedded standard library". There is no way to say that a folder is one project, which other projects it depends on, or to hand a model to another tool. The `architecture/` folder planned for v0.12.0 (#591) needs to be a project of its own that uses the bundled DoDAF and NASA SE libraries by declared dependency. The SysML v2 / KerML project interchange (`.kpar` with `.project.json` and `.meta.json`, KerML clause 10.3) is a standard exchange format but a poor authoring format (JSON, no comments, generated index and creation time).

## What Changes

- A `sysml.toml` file at a folder root (Cargo-style) makes that folder a project: `[project]`, `[dependencies]`, scope globs, library options. Maintainer decision (D150).
- Discovery by manifest: the editor, language server and CLI load only the project's files and its declared dependencies, whichever folder is opened. Nested projects are separate. No manifest keeps today's behaviour.
- Dependencies by name and version range, resolved from a relative path, a local library folder, or the bundled DoDAF and NASA SE libraries (which become projects). The standard library stays implicit.
- The CLI generates and maintains `sysml.toml` the way uv maintains `pyproject.toml`: `sysml init`, `add`, `remove`, `lock`, `sync`, `tree`, `project check`. Maintainer decision (D159, D160).
- `sysml.lock` records resolved versions and content hashes; `--locked` and `--frozen` fail in CI when it is stale.
- The editor offers "Initialise SysML Project" (same logic) and reloads the language server scope when `sysml.toml` changes (D161).
- Diagnostics for unresolved dependencies, version conflicts, cycles and stale locks.
- `.kpar` is an import/export format only: `sysml export --kpar` writes `.project.json` and `.meta.json` from `sysml.toml`; `sysml import` creates `sysml.toml` from a `.kpar`. The field mapping and what does not round-trip are specified.

## Capabilities

### New Capabilities
- `project-manifest`: `sysml.toml`, `sysml.lock`, project discovery and scope, dependencies, diagnostics, project CLI, `.kpar` import and export.

## Impact

- Touches `crates/sysml-core/src/workspace.rs` (scope and library set), `crates/sysml-cli/src/discovery.rs` and the CLI commands, the language server's workspace loading, the extension's file discovery and the `sysml.exclude` setting description. The parser, index and edit planner stay `vscode`-free; there is no standalone mode (the editor command and CLI share one core implementation).
- `.sysml/ids.json` and `.sysmld` paths keep their meaning, now relative to the project root (D154).
- First user: the `architecture/` project of #591 (v0.12.0).
- Decisions D150 to D161. Milestone v0.11.0.

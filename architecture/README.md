# Architecture model of the SysML Editor

A logical model of this repository, written by hand in SysML v2 under `logical/`, plus the settings that let `sysml physical` compare it with the code (add-logical-physical-model, D174 to D181).

| File | Content |
|---|---|
| `logical/data.sysml` | Items, ports and interface definitions (LSP, postMessage, MCP stdio, CLI, files, in-process model access) |
| `logical/functions.sysml` | Logical functions as `action def` (parse, index, validate, plan and apply an edit, lay out and render a diagram, serve tools, generate DoDAF, extract physical, check drift, ...) and two pipelines (`EditModel`, `CheckModel`) |
| `logical/components.sysml` | Logical parts: the Rust core and its subcomponents, language server, CLI, MCP server and bridge, the VS Code extension host, the diagram and requirements webviews, the model tree, the DoDAF generator; the connections between them; the actors (AI agent, CI) |
| `logical/capabilities.sysml` | Capabilities (DoDAF `#Capability`) in plain language |
| `logical/requirements.sysml` | The architecture constraints of `CLAUDE.md` as requirements, with `satisfy` links; numbers marked TBR are estimates |

The logical model reuses the DoDAF library (dependency `dodaf` in `sysml.toml`): components carry `#System`, functions `#SystemFunction`, capabilities `#Capability`. Logical functions are performed by components with `perform action`; they are not allocated to code yet (allocations come with `allocations.sysml`, keyed by element ID).

```bash
sysml check --strict --project architecture     # 0 errors, 0 warnings
```

## `[physical]` configuration

The sources are in `crates/` and `src/` at the repository root, outside this project folder (`architecture/`). A `root` in `[physical]` must stay inside the project (D180: no absolute path, no `..`), so the roots cannot name `../crates`. The `SRC` argument of the command is the folder that `roots` and `@CodeRef` paths are relative to, and it may be outside the project. So the roots are `crates` and `src`, and the command passes the repository root as `SRC`:

```bash
# from the repository root
sysml physical extract .. --project architecture    # SRC is resolved against the project folder
sysml physical check --project architecture
```

`include` keeps `crates/*/src/**` and `src/**`; `exclude` drops tests (`*.test.ts`, `test/`, `tests/`), generated files, `node_modules` and `target`. `depth = "public"` gives modules plus public entry points. Languages are `rust` and `typescript`.

Output goes to `architecture/physical/` (generated; never edit it by hand). Run `sysml index` or `sysml check` after changing `logical/` so `.sysml/ids.json` keeps IDs for the hand-written elements.

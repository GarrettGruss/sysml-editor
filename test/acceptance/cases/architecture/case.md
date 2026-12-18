# Case: architecture of this repository (v0.12.0)

Acceptance case for #591. The output is committed in `architecture/` and checked in CI by `sysml physical check`.

## Starting input

This repository at the deploy branch head: `crates/`, `src/`, `scripts/`, `package.json`, `schemas/`, `openspec/specs/`, `README.md`, `docs/`, `.github/workflows/`. The model describes the system as it is built, not as specified.

Scope: the shipped system and its build and release tooling. Tests (unit, cargo, integration, acceptance) are out of scope (maintainer decision, 2026-12-18).

## Standard

The model is a full architectural decomposition of the SysML Editor. A reader who has never seen the code should be able to answer, from the model alone: what the system's parts are, what every user-facing command does and which part does it, how each user flow runs from the user's action to the saved file, and which code implements each part.

## Must contain

Context
- system of interest `SysMLEditor` with its actors: modeler (human user), AI agent, CI pipeline, maintainer (release); external systems: VS Code, file system/git workspace, GitHub (Actions, Releases, Pages)
- every external interface typed by an interface or port definition

Structure (decomposition)
- at least three levels: system → subsystems → components, and subcomponents where a component has distinct parts
- subsystems: Rust core library, language server, CLI, sysml-physical, VS Code extension host, diagram webview, requirements webview, Markdown preview, MCP server and bridge, build and release tooling; the legacy opt-in TypeScript core (removed in v0.13.0, #514) may be its own subsystem
- every Rust crate module and every top-level folder under `src/` is covered by exactly one leaf component (checked through allocations)
- ports on every component that talks to another, typed by the interface definitions below, and a connection for every runtime interaction

Interfaces (every item in each inventory, by its real name)
- CLI: every command and subcommand of `sysml` (recursive `--help`), with its arguments, flags, output (text and the JSON envelope) and exit codes
- MCP agent tools: every tool in `schemas/mcp-tools.schema.json`, with inputs and outputs, grouped by category
- VS Code: every contributed command (id and title), setting (key, type, default), view, custom editor and context menu group
- LSP: the standard methods the server implements and every custom `sysml/*` request and notification, with direction and payload
- webview ↔ extension message protocol, for each webview
- file formats: `.sysml`/`.kerml`, `.sysmld` (v2), `sysml.toml`, `sysml.lock`, `.sysml/ids.json`, `.kpar`, allocation records, the CLI envelope

Behaviour (user flows)
- each user flow is a use case with its actors and an action flow whose steps are performed by named components and cross named interfaces; key flows also have a sequence (message) view
- flows, at least: open a workspace and browse the Model tree; edit SysML text with live diagnostics, hover, completion and rename; create and edit a diagram (add, connect, route, auto layout, save); edit the model from a diagram with the text saved at once; requirements (create, Document view palette, satisfy/verify trace, verification matrix, Markdown export); behaviour diagrams (state machine, action flow, sequence); DoDAF (add library, tag, plan, generate); Markdown preview of a diagram; project manifest (`sysml init`, `add`, `lock`, `sync`, `export --kpar`, `import`); headless check in CI; AI agent session over MCP (read context, write SysML text, `sysml check`, refactor with a tool); agent UI control and tutor; logical–physical (extract, allocate, drift check in CI); activation and core selection (Rust or TypeScript server, binary discovery, MCP bridge discovery); release (deploy PR, tag, release workflow, gallery)
- state machines for the language server lifecycle, a diagram document (clean, dirty, saved, stale) and the MCP bridge connection

Traceability
- every function is performed by exactly one component; every flow step names a function
- every CLI command, MCP tool and VS Code command traces to the function that implements it
- the architecture constraints of `CLAUDE.md` as requirements, each satisfied by a component
- `sysml physical check --project architecture`: 0 errors, `untraced = "error"`; the only warnings allowed are the 4 `physical-allocation-glob-empty` ones for build functions whose code is not TypeScript, Rust or Python (`esbuild.mjs`, `cli/build.mjs`, `install.sh`, a workflow step), until #729 lands in v0.13.0
- `sysml check --strict --project architecture`: 0 errors, 0 warnings

Requirements (decomposition and satisfaction)
- source: every requirement in `openspec/specs/*/spec.md`, plus the delta specs of the changes not yet archived (`openspec/changes/*/specs/`, with ADDED, MODIFIED, REMOVED and RENAMED applied); each OpenSpec requirement appears exactly once
- decomposition: one capability requirement per capability (its text is the spec's Purpose) → one requirement per `### Requirement:` (its text is the requirement statement, SHALL kept) → one acceptance-criterion requirement per `#### Scenario:` (its text is the WHEN/THEN); each has an ID as short name (`<CAP>-NN`, `<CAP>-NN.k`) and a reference to its source (spec path and requirement title)
- status: a requirement whose change is not implemented yet (open tasks, or no code) is marked proposed with the change named; a test, acceptance-tooling or process requirement is marked out of scope (tests are outside this model); neither needs a satisfy link
- satisfaction: every implemented requirement is satisfied (`satisfy ... by ...`) by the leaf components, or the subsystem for a cross-cutting requirement (with the reason in a comment), whose code implements it; acceptance criteria are covered through their parent
- requirements document per capability (Markdown, from the requirements document tool) and a satisfaction matrix (requirement × satisfying component) in the gallery

Diagrams (`.sysmld` with SVG in the gallery)
- context; one per decomposition level (system, each subsystem); interface overview per surface (CLI, MCP, VS Code, LSP); one per user flow; the three state machines; allocation overviews; one requirements tree per capability; one satisfaction view per subsystem (requirements to the components that satisfy them)

## Grading

The grader builds its own inventory from the code (not from the builders' notes) and reports, per must-contain group, found / partly / missing with element paths, plus coverage counts (for example "CLI commands 31/31", "VS Code commands 88/90", "OpenSpec requirements 290/290", "scenarios 450/450", "implemented requirements satisfied 270/270"). It samples at least 20 requirement texts against the source and 25 satisfy links against the code (correct / coarse / wrong). Scores 0 to 5 with one-line reasons: completeness, traceability (flow → function → component → code), decomposition sanity, interface consistency, diagram readability. No threshold applies; the maintainer reviews the result before the deploy PR is merged.

## Runs

1 (the model is committed, not sampled)

## Models

Builders: sonnet, high. Grader: opus, low.

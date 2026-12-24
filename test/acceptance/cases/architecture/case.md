# Case: architecture of this repository (v0.12.0, rerun for v0.14.0)

Acceptance case for #591. The output is committed in `architecture/` and checked in CI by `sysml physical check`.

## Starting input

This repository at the deploy branch head: `crates/`, `src/`, `scripts/`, `package.json`, `schemas/`, `architecture/logical/requirements/cli/cli.schema.json`, `openspec/specs/`, `README.md`, `docs/`, `.github/workflows/`. The model describes the system as it is built, not as specified.

For a rerun the builders start from an empty `architecture/` (only `sysml.toml` with its `[physical]` settings is given, and the contract files that the build reads, today `logical/requirements/cli/cli.schema.json`: without it `sysml` does not compile) and do not read the committed model, its git history or the gallery (the requirements of a capability that lives in the model are given to them as Markdown, see below): the run shows what the tool and its skills produce, not how well an old model is patched. The committed model is compared with the result afterwards.

Scope: the shipped system and its build and release tooling. Tests (unit, cargo, integration, acceptance) are out of scope (maintainer decision, 2026-12-18).

## Standard

The model is a full architectural decomposition of the SysML Editor. A reader who has never seen the code should be able to answer, from the model alone: what the system's parts are, what every user-facing command does and which part does it, how each user flow runs from the user's action to the saved file, and which code implements each part.

## Must contain

Context
- system of interest `SysMLEditor` with its actors: modeler (human user), AI agent, CI pipeline, maintainer (release); external systems: VS Code, file system/git workspace, GitHub (Actions, Releases, Pages)
- every external interface typed by an interface or port definition

Structure (decomposition)
- at least three levels: system → subsystems → components, and subcomponents where a component has distinct parts
- subsystems: Rust core library, language server, CLI, sysml-physical, VS Code extension host, diagram webview, requirements webview, Markdown preview, web viewer (gallery), MCP server and bridge, build and release tooling
- every Rust crate module and every top-level folder under `src/` is covered by exactly one leaf component (checked through allocations)
- ports on every component that talks to another, typed by the interface definitions below, and a connection for every runtime interaction

Interfaces (every item in each inventory, by its real name)
- CLI: every command and subcommand of `sysml` (recursive `--help`), with its arguments, flags, output (text and the JSON envelope) and exit codes
- MCP agent tools: every tool in `schemas/mcp-tools.schema.json`, with inputs and outputs, grouped by category
- VS Code: every contributed command (id and title), setting (key, type, default), view, custom editor and context menu group
- LSP: the standard methods the server implements and every custom `sysml/*` request and notification, with direction and payload
- webview ↔ extension message protocol, for each webview
- file formats: `.sysml`/`.kerml`, `.sysmld` (v2), `sysml.toml`, `sysml.lock`, `.sysml/ids.json`, `.kpar`, `diagrams.toml`, layout groups in `.sysmld`, allocation records, the CLI envelope

Behaviour (user flows)
- each user flow is a use case with its actors and an action flow whose steps are performed by named components and cross named interfaces; key flows also have a sequence (message) view
- flows, at least: open a workspace and browse the Model tree; edit SysML text with live diagnostics, hover, completion and rename; create and edit a diagram (add, connect, route, auto layout, save); edit the model from a diagram with the text saved at once; requirements (create, Document view palette, satisfy/verify trace, verification matrix, Markdown export); behaviour diagrams (state machine, action flow, sequence); DoDAF (add library, tag, plan, generate); Markdown preview of a diagram; project manifest (`sysml init`, `add`, `lock`, `sync`, `export --kpar`, `import`); headless check in CI; AI agent session over MCP (read context, write SysML text, `sysml check`, refactor with a tool); agent UI control and tutor; logical–physical (extract, allocate, drift check in CI); activation (server binary discovery and supervision, MCP bridge discovery); drill-down (open inside, path, go up); build a list of diagrams in one command; edit a diagram by keyboard alone; format a file and a project; several projects in one workspace (rename across a dependency); browse a case in the web viewer; release (deploy PR, tag, release workflow, gallery)
- state machines for the language server lifecycle, a diagram document (clean, dirty, saved, stale) and the MCP bridge connection

Traceability
- every function is performed by exactly one component; every flow step names a function
- every CLI command, MCP tool and VS Code command traces to the function that implements it
- the architecture constraints of `CLAUDE.md` as requirements, each satisfied by a component
- `sysml physical check --project architecture`: 0 errors and 0 warnings, `untraced = "error"`
- `sysml check --strict --project architecture`: 0 errors, 0 warnings

Requirements (decomposition and satisfaction)
- source: every requirement in `openspec/specs/*/spec.md` and, for a capability that lives in the model (today `cli`), in the Markdown file that the orchestrator exports for the builders (below), plus the delta specs of the changes not yet archived (`openspec/changes/*/specs/`, with ADDED, MODIFIED, REMOVED and RENAMED applied); each requirement appears exactly once
- export, before `architecture/` is emptied, one file for each capability that `h_verify.py` prints as living in the model: `sysml export requirements ReqCli --format md --project architecture | grep -v '^- Satisfied by:' > <run folder>/requirements-source/cli.md`. It holds numbers, names, texts and scenarios. The builders get this file and never the `.sysml` file: that one also holds the `satisfy` links and the code behind them, which the run has to find itself. Its path and the requirement name are the reference to the source
- decomposition: one capability requirement per capability (its text is the spec's Purpose) → one requirement per `### Requirement:` (its text is the requirement statement, SHALL kept) → one acceptance-criterion requirement per `#### Scenario:` (its text is the WHEN/THEN); each has an ID as short name (`<CAP>-NN`, `<CAP>-NN.k`) and a reference to its source (spec path and requirement title)
- status: a requirement whose change is not implemented yet (open tasks, or no code) is marked proposed with the change named; a test, acceptance-tooling or process requirement is marked out of scope (tests are outside this model); neither needs a satisfy link
- satisfaction: every implemented requirement is satisfied (`satisfy ... by ...`) by the leaf components, or the subsystem for a cross-cutting requirement (with the reason in a comment), whose code implements it; acceptance criteria are covered through their parent
- requirements document per capability (Markdown, from the requirements document tool) and a satisfaction matrix (requirement × satisfying component) in the gallery

Diagrams (`.sysmld` with SVG in the gallery)
- context; one per decomposition level (system, each subsystem); interface overview per surface (CLI, MCP, VS Code, LSP); one per user flow; the three state machines; allocation overviews; one requirements tree per capability; one satisfaction view per subsystem (requirements to the components that satisfy them)
- a reader can follow each diagram (maintainer feedback on v0.12.0: "some VERY large diagrams and is difficult to follow"): at most 20 elements in a view (TBR), one level of the decomposition per diagram, and the next level behind a node that opens it (drill-down); a view that would be larger is split by what it says, never cut in numbered parts
- flows show who performs each step with swimlanes, not with colours and a key; a flow with more than 6 performers is told on two levels
- every diagram is in `architecture/diagrams.toml` and meets the bar of `sysml diagrams build` (0 FAIL); no diagram is arranged by hand unless the reason is written in the list
- a person who opens the context diagram reaches every other structure, flow and state diagram by drill-down or Shown In, without the file list

## Grading

The grader builds its own inventory from the code (not from the builders' notes) and reports, per must-contain group, found / partly / missing with element paths, plus coverage counts (for example "CLI commands 31/31", "VS Code commands 88/90", "OpenSpec requirements 290/290", "scenarios 450/450", "implemented requirements satisfied 270/270"). It samples at least 20 requirement texts against the source and 25 satisfy links against the code (correct / coarse / wrong). It opens at least 15 diagrams of all kinds as pictures and says for each whether a newcomer would understand it, and walks from the context diagram down to the code of three functions. It counts diagrams over 20 elements. Scores 0 to 5 with one-line reasons: completeness, traceability (flow → function → component → code), decomposition sanity, interface consistency, diagram readability. For a rerun it also compares with the committed model: what is new, what is missing, what is told better or worse. No threshold applies; the maintainer reviews the result before the deploy PR is merged.

## Runs

1 (the model is committed, not sampled). Order: the model with its requirements and allocations first, graded through the CLI until nothing blocking is left; then it is frozen, and the diagrams are drawn once from `diagrams.toml`. Record agent time, tool calls and tokens for the model and for the diagrams separately, to compare with v0.12.0, where diagrams took about 45% of the agent time.

## Models

Builders: sonnet, high. Grader: opus, low.

# sysml-editor

A VS Code extension for SysML v2 (Node 22+, npm).

## Install

Requires Node 22 or newer and VS Code 1.106 or newer.

```bash
curl -fsSL https://github.com/GarrettGruss/sysml-editor/releases/latest/download/install.sh | sh
```

This installs the `sysml` CLI, the VS Code extension (if `code` is on your PATH) and the Claude Code skills. Set `SYSML_VERSION=0.6.0` to pick a version, `SYSML_NO_EXTENSION=1` to skip the extension, `SYSML_NO_SKILLS=1` to skip the skills, `SYSML_NO_MCP=1` to skip registering the MCP server with Claude Code (done when `claude` is on the PATH). The skills are optional: an agent connected over MCP gets the same guidance from the server itself (see **AI agents**).

Manually, from a [release](https://github.com/GarrettGruss/sysml-editor/releases):

```bash
npm install -g https://github.com/GarrettGruss/sysml-editor/releases/download/v0.6.0/sysml-editor-0.6.0.tgz   # the CLI
code --install-extension sysml-editor-0.6.0.vsix                                                                # the extension
```

### CLI

```bash
sysml skills          # optional: install the skills into ~/.claude/skills for Claude Code skill discovery
sysml skills -p       # ... or into ./.claude/skills
sysml skills -pf      # overwrite skills that differ
sysml mcp install     # register the MCP bridge with Claude Code (user scope); install.sh does this when `claude` is found
sysml mcp status      # running VS Code servers
sysml -h              # help; also: sysml skills -h, man sysml
```

## Development

```bash
npm install                 # install dependencies
npm run typecheck           # tsc --noEmit
npm run build               # bundle dist/extension.js and dist/mcp-bridge.js
npm test                    # Vitest unit tests (vscode-free modules)
npm run test:integration    # @vscode/test-electron (needs a display and downloads VS Code)
```

## What you can do

Test fixtures in `fixtures/` are git submodules: run `git submodule update --init` after cloning. To try the extension, open this folder in VS Code and press F5.

### Browse the model

The **SysML Model** view in the activity bar is a tree of the elements in your workspace's `.sysml` files and `.sysmld` diagrams, with search (`kind:`, `in:`, `doc:`), new file and folder actions, and Go to Definition.

> TODO: screenshot `docs/images/model-tree.png` (alt: "The SysML Model tree listing packages, definitions and diagrams"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

### Edit the model from the tree

Add Child, Rename (F2), Delete, Redefine Inherited Feature and Create Relationship change the `.sysml` text with a minimal edit and save it at once; one Undo reverses it.

> TODO: screenshot `docs/images/tree-edit.png` (alt: "Context menu on a part in the Model tree showing edit commands"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

### Find and replace across the model

**Find and Replace in Model...** lists every planned rename in a checkable preview, follows references and diagram files, and applies the rest as one undoable edit.

> TODO: screenshot `docs/images/find-replace.png` (alt: "Find and Replace preview listing planned changes with checkboxes"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

### Draw General and Interconnection diagrams

A `.sysmld` file opens as a graphical General, Interconnection or Requirements view that follows the model within a second of a text edit; layout and style are stored in the diagram file ([format](docs/diagram-format.md)).

> TODO: screenshot `docs/images/diagram-general.png` (alt: "General View diagram of part definitions with compartments"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

### Edit the model from a diagram

Use the palette to create elements and connections, rename inline, and edit in the properties panel; model edits are saved at once, while moves and resizes wait until you save the diagram.

> TODO: screenshot `docs/images/diagram-palette.png` (alt: "Diagram editor with the palette and properties panel open"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

### Model behaviour

Action Flow, State Transition and Sequence views draw actions, states and messages from the model, and their palettes write the SysML statements (`first a then b;`, `transition ...`, `message ...`).

> TODO: screenshot `docs/images/behavior-diagrams.png` (alt: "State Transition View with states and labelled transitions"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

### Model use cases

In a General View a use case is an oval joined to its `«subject»` and `«actor»` boxes, with `«include»` as a dashed arrow.

> TODO: screenshot `docs/images/use-case-diagram.png` (alt: "Use case diagram with an oval, an actor and an include arrow"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

### Inspect and edit properties

The **Properties** view below the tree shows the selected element's name, kind, documentation, type, multiplicity and relationships, lists inherited features, and edits them in place.

> TODO: screenshot `docs/images/properties-view.png` (alt: "Properties view for a selected part with inherited features"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

### Write requirements

`SysML: Open Requirements Editor` opens a table of requirements (with satisfy and verify counts) and a Document view that renders the package as a numbered specification ([details](docs/requirements-document.md)).

> TODO: screenshot `docs/images/requirements-editor.png` (alt: "Requirements editor table with ids, names and text"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

### Work with AI agents

Agents read, validate and edit the model and diagrams through MCP tools (`sysml_*`) with the same operations as the UI, and can ask what you are looking at; the guides ship in the server via `sysml_guide`. See [docs/agents.md](docs/agents.md).

> TODO: screenshot `docs/images/agent-flow.png` (alt: "An agent session editing the model through MCP tools beside the diagram"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

### Generate DoDAF 2.02 documents

`sysml_dodaf_generate` builds the DoDAF views, such as SV-1, from annotated elements. See [docs/dodaf.md](docs/dodaf.md).

> TODO: screenshot `docs/images/dodaf-output.png` (alt: "Generated DoDAF SV-1 view"). Capture with `sysml_ui_screenshot` once VS Code is running; no image yet.

Other details: the diagram linter reports oversized diagrams in the Problems panel, `schemas/mcp-tools.schema.json` publishes the MCP tool schemas, and "Developer: Set Log Level..." set to SysML enables debug logging.

## License

MIT, see [LICENSE](LICENSE). Bundled third-party material (the SysML v2 grammar and standard library, antlr4ng, elkjs) keeps its own license; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

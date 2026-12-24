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
code --install-extension sysml-editor-0.6.0-linux-x64.vsix   # the extension (the platform build bundles the `sysml` binary; use the binary beside it as the CLI)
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

### Formatting

`sysml fmt [PATHS...]` rewrites the project's own `.sysml` and `.kerml` files in one layout (spacing, indent, one member per line) and keeps every comment and element ID; `--check` writes nothing and exits 1 when a file would change, `--stdin` formats text from standard input. `sysml format` is the old name of the same command: in earlier versions it changed nothing, now it writes the files, so use `sysml format --check` in a script that must not. `sysml check` reports files that differ as a `format-drift` hint (`[format] check = "warn"|"error"|"off"` in `sysml.toml`, `[format] indent` sets the indent). In VS Code, Format Document and Format Selection use the same formatter, `editor.formatOnSave` works for both file types, and two commands cover a project: "SysML: Format Project" formats every own file as one edit, saves them, and says how many files changed, were already formatted or were skipped (a file that has a syntax error or is read-only is skipped, never edited); "SysML: List Files to Format" lists the files that would change, opens the one you choose, and changes nothing. Both are in the Command Palette and in the `...` menu of the Model view. Undo in one of the files takes the project format back in all of them (VS Code asks first). Open files are formatted from their buffers; a file with unsaved edits is formatted but left unsaved.

### Projects: `sysml.toml` and `sysml.lock`

A folder with a `sysml.toml` is a project. The editor, language server and CLI find the nearest `sysml.toml` at or above the opened folder (or the CLI's current directory) and load the `.sysml` and `.kerml` files under it, filtered by `[scope]`, plus the files of its dependencies. With no manifest nothing changes. The command **SysML: Initialise Project** (or `sysml init`) creates one, and then runs the `init` of each extension that fits the project: `physical` when the repository has Rust, TypeScript or Python code writes the `[physical]` table. The editor command shows what they added. `sysml init --dry-run` shows it without writing; `--without NAME` leaves one out and `--with NAME` takes one that does not fit by itself (`--with physical` before there is code writes a table with comments that say how to complete it); `sysml <extension> init` does the same alone in a project that exists.

```toml
[project]
name = "vehicle-architecture"      # required: [a-z0-9][a-z0-9._-]*
version = "0.1.0"                  # required: semver
description = "..."                # also license, maintainers, website, topics

[scope]
include = ["**/*.sysml", "**/*.kerml"]   # default; relative to the project root
exclude = ["**/node_modules/**"]         # merged with the sysml.exclude setting

[dependencies]
dodaf = "^2.2"                                   # bundled project
nasa-se = "^1"                                   # bundled project
vehicle-lib = { path = "../vehicle-lib" }        # path dependency
```

A dependency is resolved from its `path`, then from library folders (`--library-path DIR` or the `sysml.libraryPaths` setting; each subfolder with a `sysml.toml` is a library), then from the bundled projects `dodaf` and `nasa-se`. The standard library is implicit and never listed. One version per name; dependency elements are read-only. Git, URL and registry sources are not supported; share models with git. `sysml.lock` records the resolved packages with SHA-256 hashes (commit it).

```bash
sysml init [DIR] [--name N] [--lib] [--from-folder] [--with X] [--without X] [--dry-run]
                                      # create sysml.toml (and a starter model.sysml), then the init of every extension that fits
sysml physical init [--force] [--dry-run]   # write [physical] (languages, source folders) and the library physical/Physical.sysml in a project that exists;
                                      # without source code: a table to complete. --force keeps a table you edited
sysml planning init [--force] [--dry-run]   # write the skill sysml-planning to .claude/skills/ at the root of the git repository
                                      # (the project folder without one); `sysml init` does it for every project. --force replaces a skill that differs
sysml add dodaf                                       # add a dependency, update sysml.lock
sysml add vehicle-lib --path ../vehicle-lib [--version '^1']
sysml remove dodaf
sysml lock                       # resolve and write sysml.lock
sysml sync                       # resolve, verify and write sysml.lock (no cache is filled)
sysml lock --locked              # CI: fail instead of changing sysml.lock
sysml lock --frozen              # CI: like --locked, resolve nothing that is not locked
sysml tree                       # resolved dependency tree
sysml project check              # validate sysml.toml, dependencies and sysml.lock
sysml export --kpar [-o FILE] [--with-diagrams] [--no-checksum]   # NAME-VERSION.kpar
sysml import FILE.kpar [-d DIR]  # into a new, empty folder
```

Options on every command: `--project DIR` (alias `--workspace`) picks the project folder instead of searching upward, `--no-project` ignores `sysml.toml`, `--library-path DIR` (repeatable) adds a library folder. A `.kpar` is the KerML project archive (ZIP with `.project.json`, `.meta.json` and the model files); import reads `.sysml` and `.kerml` only and reports `.json` and `.xmi` models as unsupported. `sysml skills --project` is now `sysml skills --local` (`-p`), because `--project` now means the project folder.

**Diagram files.** The editor, the Markdown preview and the web viewer read diagram format version 1 only. `sysml diagram migrate FILE` stops and writes nothing, because it would write version 2 (stable IDs), which only the CLI and the language server can read; `--allow-version-2` allows it if you use only the CLI (the original is kept as `FILE.v1.bak`). `sysml diagram migrate --to 1 FILE` writes a version 2 file back as version 1 (from the IDs, falling back to the stored hint, and it lists the references it could not resolve; the original is kept as `FILE.v2.bak`; an older backup with other contents is renamed to `FILE.v1.bak.1`, `FILE.v2.bak.1` and so on, never overwritten). `sysml diagram check` names version 2 files as unreadable by the editor. Opening one in the editor says the same and how to get back.

VS Code settings: `sysml.libraryPaths` (folders searched for library projects) and `sysml.project.ignoreManifest` (ignore `sysml.toml` and open the folder as before).

### Several projects in one window

When two or more projects are open (workspace folders with a `sysml.toml`, or projects nested up to three levels below a folder without one), every project has its own model: the same package or element name in two projects is no clash, element IDs and `.sysml/ids.json` are kept per project, and diagrams, documents and listings read the model of their project. The Model view then has one node per project. Projects see each other only through a `path` dependency. A rename or delete in a project also changes the open projects that depend on it, in one undo step; a move inside a project only reports references that no longer resolve in others. Elements cannot be moved, duplicated or exported from one project into another. With one project, or none, nothing changes. Folders without a `sysml.toml` still share one model among themselves, but no longer see the names of a project, nor it theirs: give such a folder a `sysml.toml` to depend on it. A name that no longer resolves because another open project has it says so in Problems; `sysml add NAME --path DIR` makes that project a dependency. Set `sysml.project.separateModels` to `false` to read all folders as one model, as before version 0.14.0; a reload of the window applies it.

A call of an agent tool (and a `sysml` CLI verb) says which project it means with `project` (the root folder, or the name when only one project has it). Without it, the project is the only one, or the one that the files and elements it names belong to. Otherwise the call is refused as `project-ambiguous` with the names and roots of the projects; the active editor never decides for an agent. Tools that list answer for every project, each result tagged with its project; the paths they show are below that project's root, and a call that names the project accepts them as they are.

**`ids.json` and repositories that several people share.** The file `.sysml/ids.json` now lives at each project root, with paths relative to it. Before, one file at the first workspace folder could hold the entries of every project. When v0.14.0 opens such a repository, it moves the entries of each file into the ID file of the project the file belongs to, after copying the old file to `.sysml/ids.json.bak` (once; an existing copy is kept). If a project already has an ID file with entries for the same file, those win, which is the file git holds and the one `@Allocation` records use; the dropped ones are kept in a numbered backup (`ids.json.bak.2`), except for elements that only the old file knows, whose IDs are taken over. The backups are listed in `.sysml/.gitignore`; delete them when you no longer need them. Entries of folders that are not open stay where they are. Commit the changed ID files together, and every collaborator who opens the repository gets the same IDs. Both directions are safe: with `sysml.project.separateModels` off the server reads the ID files of every project (the first folder's file first), so no element loses its ID and switching on again finds the same ones, those of elements added or renamed meanwhile included; it writes nothing into the other projects' files. A collaborator who still opens the repository with v0.13.0 reads only the ID file of the first folder: elements of the other projects are missing there and get new IDs on that machine, which then show up as changes in `ids.json` when committed. Update everyone to v0.14.0 before sharing the moved files, and review the `ids.json` changes of a pull request that comes from v0.13.0.

**Merging branches, and the local hash file.** `.sysml/ids.json` holds only the ID, file, kind, ordinal and path of each element, so an edit of text does not change it. Its lines stand in the order of the model text, so elements that two branches add in different places of the text merge too; additions at the same place conflict in the text and in this file. After such a merge, resolve the text and run `sysml check`, which repairs the file. The line of a deleted element leaves the file, so branches that delete different elements merge as well (before 0.15.0 the file kept a list of deleted elements, `tombstones`, which is dropped at the next save); an element that is written again later gets a new ID, unless git brings its line back. The hashes of the element texts, which keep an ID across a rename or move made while no server ran, are in `.sysml/ids.local.json`, which git ignores: `sysml` writes `.sysml/.gitignore`, which lists the local files and itself, so a fresh clone followed by `sysml check` leaves `git status` empty. If your project has committed a `.sysml/.gitignore` that does not cover `ids.local.json` (v0.14.0 wrote one without it), `sysml` adds the missing lines once: commit that change, or remove the file from git. A missing or damaged local file is no error. Known limit: a rename or move made in a fresh clone before the model was loaded there once gives the element a new ID; load the model (open it or run `sysml check`) first. Old files with `contentHash` are read once and written in the new form at the next save. `sysml` 0.14.0 reads the new file too (each entry keeps `"contentHash": ""`) but matches by name only.

### Logical–physical mapping

The logical model (capabilities, functions, components) is written by people. The physical model (modules and public entry points of the code, with their dependencies) is generated from source and never edited by hand. A separate allocation file links the two, and `sysml physical check` reports drift between them.

```bash
sysml physical extract [SRC] [--lang python|typescript|rust]... [--out FILE] [--package NAME] [--check]
sysml physical check [--strict]
sysml physical allocate <logical> <physical>... [--remove] [--file FILE]
```

`extract` reads the source folder with tree-sitter and writes `physical/model.sysml` (package `PhysicalModel`; change with `--out` and `--package`, `--out` is relative to the project folder). `SRC` is resolved against the project folder when `--project` is given, otherwise against the current directory; `@CodeRef` paths and the `roots` of `[physical]` are relative to it. For a project in `architecture/` over the code in the parent folder, set `source = ".."` in `[physical]` (below) and run `sysml physical extract --project architecture`; an explicit `SRC` overrides `source`. Every generated `part` and `action` carries `@CodeRef { path; symbol; language; }` (metadata from the bundled `Physical` library). With `--check` nothing is written: it regenerates in memory and lists structural differences only (elements added, removed, renamed or moved, `@CodeRef` changes, call edges, IDs of existing elements), exit code 1 if there are any; symbol-hash-only differences pass and one summary line gives their count (`--format json`: `data.structural`, `data.hashOnly`). A stale committed hash does not lose IDs on the next regeneration (matched by `@CodeRef` first). If the committed hash is stale (the body changed, `--check` passed, and the function or file was then renamed or moved), the element is matched by structure instead: the only function that disappeared from and appeared in a module, or the only one of its name that moved, with the same call edges; or a module with the same path or members. The output marks such an ID (`data.reused[].matchedBy` = `structure`) and lists its allocations so you can confirm it. If the match is not certain, no ID is carried over: the element is listed as removed with its candidates and the affected allocations. Regeneration keeps the `e_` ID of a symbol that only moved or was renamed (matched by `@CodeRef`, then by a content hash), and lists symbols that disappeared as removed.

Optional `[physical]` table in `sysml.toml` (defaults shown):

```toml
[physical]
source = "."                         # folder SRC defaults to, relative to the project folder (e.g. ".." for a project in a subfolder)
languages = []                       # python, typescript, rust; empty: use --lang
roots = ["."]                        # source roots, relative to the source folder; may not leave the project
include = ["**/*"]
exclude = ["**/node_modules/**", "**/target/**", "**/.git/**", "**/dist/**",
           "**/tests.rs", "**/tests_*.rs", "**/tests/**",            # Rust tests
           "**/*.test.ts", "**/*.spec.ts", "**/test/**"]            # TypeScript tests
infrastructure = []                  # globs of code that needs no logical allocation
depth = "public"                     # "module", "public" (modules and public entry points) or "all"
call-edge-limit = 20                 # maximum call edges emitted per element
untraced = "warning"                 # "error" makes physical-untraced-element an error
architecture-check = false           # true enables the two architecture rules below
```

Allocations are the only hand-maintained part of the physical side, kept in their own `.sysml` file. Each one is an `allocation` element carrying `@Allocation` (from `library package Physical`). `source` is the `e_` ID of the logical function or component, `target` the `e_` ID of the physical part or action, both from `.sysml/ids.json` (run `sysml index` once so hand-written elements have IDs). `targetPath` and `targetSymbol` are optional hints that name the target in messages if it is removed. Because IDs are used, a rename or move does not break an allocation.

Rather than writing allocations by hand, use `sysml physical allocate`. It resolves a qualified name, an `e_` ID, `path` (the module) or `path::symbol` (the `path` and `symbol` of the element's `@CodeRef` in `physical/model.sysml`, so a Rust function in `src/engine.rs` is `src/engine.rs::src/engine.rs::run`) or a glob, adds or (with `--remove`) removes the allocation in `allocations.sysml` (change with `--file`, relative to the project folder), keeps the file sorted and is idempotent:

```bash
sysml physical allocate Logical::engine::compute src/engine.rs src/engine.rs::src/engine.rs::run --project architecture
sysml physical allocate Logical::engine 'src/engine/**' --project architecture
sysml physical allocate Logical::engine::compute src/engine.rs --remove
```

A glob is stored as `targetGlob` instead of `target` and traces every module and entry point whose path matches, including ones added later, so a component can be allocated to a whole folder with one entry:

```sysml
allocation a_e_3f2a_glob {
    @Allocation { source = "e_3f2a"; targetGlob = "src/engine/**"; }
}
```

```sysml
package Allocations {
    private import Physical::*;
    allocation a_e_3f2a_e_91bc {
        @Allocation { source = "e_3f2a"; target = "e_91bc"; targetPath = "src/brake.py"; targetSymbol = "brake"; }
    }
}
```

`sysml physical check` (also part of `sysml validate` once the workspace holds a generated physical model or allocations) reports:

| Code | Severity | Meaning |
|---|---|---|
| `physical-unallocated-function` | error | a logical function has no allocation (none for a function whose `StatusInfo` is `open`) |
| `physical-planned-function-built` | warning | a function whose `StatusInfo` is `open` is allocated to code that exists: it is built and its status is out of date |
| `physical-untraced-element` | warning (error with `untraced = "error"`) | a physical part or action is allocated to by nothing and is not infrastructure; a module counts as traced when it or one of its entry points is allocated |
| `physical-allocation-removed` | error | an allocation targets a symbol that no longer exists (names the symbol and path) |
| `physical-allocation-source-missing` | error | an allocation's source element no longer exists |
| `physical-allocation-glob-empty` | warning | a `targetGlob` allocation matches no module or entry point |
| `physical-allocation-format` | error | an allocation is malformed (never guessed) |
| `physical-interface-unrealized` | warning | architecture check: no physical dependency runs between the code of an interface's two components (a component's code includes its sub-components'); interfaces whose definition carries `@Protocol` are exempt |
| `physical-architecture-violation` | warning | architecture check: a physical dependency between modules is covered by no logical interface between an ancestor-or-self of each module's component |

Mark code as infrastructure with the `infrastructure` globs or an `@Infrastructure` tag on the element. Exit code 1 means errors (or, with `--strict`, any finding). The same operations are the agent tools `sysml_physical_extract`, `sysml_physical_check` and `sysml_physical_allocate`.

CI pattern: regenerate, fail on a diff, then check.

```bash
sysml physical extract --project architecture --check   # with source = ".." in sysml.toml; exit 1 on structural drift (hash-only changes pass)
sysml physical check --project architecture --strict
```

Limits: call edges come from syntax alone and are best effort (dynamic dispatch is missed; capped by `call-edge-limit`); TypeScript imports are followed only when relative; symlinks are not followed; trivial files (empty, only whitespace or comments, or under 12 non-blank characters) are not matched by hash, so they get a new ID instead of inheriting one.

## Development

```bash
npm install                 # install dependencies
npm run typecheck           # tsc --noEmit
npm run build               # bundle dist/extension.js and dist/mcp-bridge.js
npm test                    # Vitest unit tests (vscode-free modules)
npm run test:integration    # @vscode/test-electron (needs a display and downloads VS Code)
npm run test:page           # the gallery viewer in headless Chromium (first: npx playwright-core install chromium)
```

### Gallery viewer

From v0.14.0 each acceptance case in the published gallery has a read-only viewer for its diagrams: pan, zoom, find, details, an outline beside the drawing (the same words as the editor, with every line reachable by Tab), levels (open inside, go up), light, dark and forced colours, and links that name a diagram and an item. To look at a gallery on your machine (the page needs HTTP; opened as a file it only says so):

```bash
npx tsx scripts/gallery-build.ts /tmp/gallery-site
python3 -m http.server --directory /tmp/gallery-site 8000   # then open http://localhost:8000/
```

`docs/acceptance.md` lists how a release prepares the viewer and its data. `npm run test:page` builds a small gallery, serves it and checks the page in a browser (no error, no request to another origin, axe-core in light, dark and forced colours, keyboard only, copied links, blocked storage, size limits, an older gallery unchanged). Playwright is `playwright-core` only (about 14 MB in `node_modules`, a second or two in `npm ci`); the browser is downloaded in the CI job `viewer-page` alone.

## What you can do

Test fixtures in `fixtures/` are git submodules: run `git submodule update --init` after cloning. To try the extension, open this folder in VS Code and press F5.

### Browse the model

The **SysML Model** view in the activity bar is a tree of the elements in your workspace's `.sysml` files and `.sysmld` diagrams, with search (`kind:`, `in:`, `doc:`), new file and folder actions, and Go to Definition.

Three settings tune the tree and apply at once: `sysml.tree.sort` (`source` or `alphabetical`), `sysml.tree.qualifiedNames` (show `A::B::c` labels) and `sysml.tree.relations` (a Relations branch under each element that declares types, specializations, subsettings, redefinitions, references or connection ends).

**Structure branches.** With `sysml.tree.structure` on, each element gets branches below it: a definition lists its Specializations and Usages, a usage or definition its Type chain, a usage its Inherited features, and every element its Related elements (what it references and what references it). Selecting an entry opens its declaration in the text. The branches refresh when files change.

Selecting an element in the tree also selects its node in every open diagram that shows it (selection only; no diagram is changed or saved; `sysml.tree.selectInDiagrams`). Toggles for what the tree lists: `sysml.tree.showMemberships` (imports and exposes), `sysml.tree.showStandardLibraries`, `sysml.tree.showUserLibraries` and `sysml.tree.showRootNamespaces`. A **Libraries** category lists the standard library and the user library folders, which are read-only. **SysML: Add Library Folder...** (also on a folder in the tree) records a workspace folder, or a folder inside one, in the workspace setting `sysml.libraries.folders`; nothing is written into the model. Editor commands and agent tools refuse to edit a file in a library folder with a message; the files themselves stay writable on disk.

Drag an element in the tree onto another element to move its declaration there. It is saved at once and one Undo reverses it; a target that cannot own it, a move into the element itself or its own content, or a library is refused with a message and nothing changes. To add an element to a diagram, drag it from the tree onto the canvas and hold Shift while you drop (VS Code gives a drop to an editor of this kind only with Shift), or use **Add to Active Diagram**.

![The SysML Model tree with the Properties panel below it](docs/images/model-tree.png)

### Edit the model from the tree

Add Child, Rename (F2), Delete, Redefine Inherited Feature and Create Relationship change the `.sysml` text with a minimal edit and save it at once; one Undo reverses it.

![Context menu on a part in the Model tree showing Add Child, Rename, Create Relationship and Delete](docs/images/tree-edit.png)

**Duplicate...** (Ctrl+D in the tree) copies the selected elements, with their owned contents and their own types and specializations by default, under a unique name (`Name_copy`) in the same or a chosen owner. In a diagram, Ctrl+D or **Duplicate** in a node's menu does the same and adds a node for each copy beside its original (the node position stays in memory until you save the diagram). It is one edit and one Undo; a forbidden owner or a name clash is refused and nothing changes.

**Packages and templates.** **Export Package...** (tree context menu on a package) moves or copies a package to its own new `.sysml` file. A nested package becomes a top-level package of the new file; references written through its old owner are rewritten and an import of the old owner is added when the package needs it, or the export is refused with the reason (one undo step also removes the new file). **Import Package...** adds `private import <package>::*;` to the selected package so the names of a package in another file resolve. **New File from Template...** (folder context menu or the Command Palette) creates a `.sysml` file from a bundled template (empty package, system structure, requirements, behavior). Agents use `sysml_export_package`.

**Expressions.** The tree shows the text of an attribute value, a constraint or a succession or transition guard beside the element. The Properties view has an expression field for these elements: type the text and press Ctrl+Enter or click Update, and it is saved at once. **Edit Expression...** in the tree menu does the same from an input box and creates the expression when there is none. Text that does not parse, or names something that does not exist, is refused with the reason and nothing is saved. The setting `sysml.tree.expressionInternals` (off by default) lists the names an expression uses under the element's Relations branch.

**Deletion impact.** **Delete...** in the tree and **Delete from Model...** in a diagram show a report before they ask: the direct effects (the elements deleted with it and the references elsewhere that will no longer resolve) and the indirect ones (diagram nodes, relationships that lose an end, requirements that are no longer satisfied). **Alt+Delete** on a selected diagram node or line always opens that report first. Agents get the same report from `sysml_delete_impact` before deleting.

**Shorthand labels.** Renaming a node in a diagram accepts `name <short> :> base : Type [0..*]` and `:>> redefined`: the name, short name, subsetting, type and multiplicity it gives are set as one edit, and a mistake is reported with the offending token and changes nothing. **Visibility** (public, private, protected) is a choice in the Properties view, applied at once (agents: `sysml_set_visibility`).

**Model browser.** **Replace Reference...** and **Set Type...** pick the new element from a quick-pick tree over the model instead of a flat list. **Redefine Inherited Feature...** (tree, and **Redefine Inherited Feature...** in a diagram node's menu) also offers nested features such as `engine.power`, written as `:>> engine.power`; the definition that declares the feature is never changed.

### Find and replace across the model

**Find and Replace in Model...** lists every planned rename in a checkable preview, follows references and diagram files, and applies the rest as one undoable edit.

### Draw General and Interconnection diagrams

A `.sysmld` file opens as a graphical General, Interconnection or Requirements view that follows the model within a second of a text edit; layout and style are stored in the diagram file ([format](docs/diagram-format.md)). Many diagrams are listed in `diagrams.toml` and built with one call ([diagram list](docs/diagram-list.md)).

![Interconnection View of the EmergencyOperations performers with the palette on the left](docs/images/diagram-general.png)

Lines attach to snap points on node outlines, and where lines cross they draw hops (**View > Line hops**). Ctrl+drag pins a node; Ctrl, Shift or Cmd+click toggles the selection. The `edge-crossings` lint warns about crossings (`sysml.diagram.lint.crossings`, `sysml.diagram.lint.crossingsMin`).

Press Ctrl+F (or the Find button) in a diagram to search the labels of the nodes shown: Enter and Shift+Enter step through the matches, and each match is selected and centred. Find changes neither the model text nor the layout.

**Open Inside and Go Up.** Select a node and press Enter (or use the first item of its menu, the button above the canvas, or the marker in its corner) to open the diagram inside it: the diagram of the element, else that of its definition, a list when there are several, else a new unsaved diagram that shows what the element has and inherits. Shift+Enter or **Go Up** goes back to the diagram you came from, with the element selected; the path above the canvas leads to any level. Looking inside writes no file; the new diagram is saved only when you save it. **Properties** lists what the selected element (or, with nothing selected, the diagram's element) is connected to under **Connected to** and **Flows**, and says when the other end is outside the diagram; nothing outside is drawn, and a row opens a diagram that shows it. Agents do the same steps with `sysml_ui_diagram` (`openInside`, `goUp`, `breadcrumb`, `marker`), and `sysml_ui_state` lists the path of each open diagram.

**Visibility controls.** The node menu hides, fades and pins the selected nodes (a pinned node keeps its place on Auto-layout), and hides all content, shows only valued content or resets it. The toolbar View menu turns node icons and inherited members (also those of standard libraries) on or off, filters nodes by kind or state and then selects, collapses, expands, shows, hides, fades or pins them, exposes a package (its members, and with Recursive those of nested packages) and shows hidden nodes. **Display Paths** draws the relationships between two or more selected nodes, and **Select Same Kind** and **Select Same Owner** extend the selection. These are diagram state: they stay in memory until you save the diagram and never change the model text. **Less detail when zoomed out** (setting `sysml.diagram.zoomDetail`) and **Focus on Selected Element** (setting `sysml.diagram.focusSelected`) are View menu options of the view only: they change nothing in the file, the layout or an export ([details](docs/editing-coverage.md)).

**Canvas tools.** The palette has a search field that lists only the tools whose name matches what you type (clear it with the x or Escape). The toolbar has **Snap** (snap to the 8 px grid while moving and resizing; on by default) and **Guides** (helper lines that line up the dragged element with its neighbours); both are kept with the open diagram view. While you drag a node, the containers that can take it (same nesting rules as nesting by dropping) are outlined and the others are faded; releasing over a faded one changes nothing. With two or more nodes selected, **Arrange in Row / Column / Grid** and **Same Width / Same Height / Same Size** are in the node menu and the command palette (`sysml.diagram.arrangeRow` and so on, `sysml.diagram.toggleSnap`, `sysml.diagram.toggleHelperLines`). These change the layout in memory only until you save the diagram; they never edit the model text. **Group for Layout** (Ctrl/Cmd+G) goes further: it keeps the selected nodes together as a group, first as a row in the order you selected them. Properties then changes the title, the arrangement (row, column, grid, tree and others), the order and the direction, and can draw an outline that exports show too. Only the group is laid out, and a node moves away only when the group needs its place. The node menu also adds nodes to a group, removes them, and dissolves the group (Ctrl/Cmd+Shift+G); a group chosen whole can go into another group. Click the dashed outline of a group or its title to select the group (a drag moves it whole, double-click the title edits it, right-click offers Rename Group and Ungroup); click the border of the frame to select the frame. Groups are part of the diagram, not of the model. **Set Layout Strategy** (View menu, or Properties with nothing selected) arranges the whole diagram as layers, a tree, two facing columns or a hub; Automatic chooses for you.

**Frame, banner and style.** **Set Diagram Frame...** draws a frame with a `kind title` tab round the diagram, **Set Diagram Banner...** draws a line of text (for example a classification marking) above and below it, and **Style...** in the node menu (or **Style Selected Nodes...**) sets the fill, line and font colour and bold of the selected nodes. They appear in exported images too. They are diagram state: they stay in memory until you save the diagram, are restored when it reopens, and a model edit never saves them.

### Show diagrams in Markdown

A link to a diagram file in a Markdown file, such as `[Logical architecture](diagrams/Model-SV-1.sysmld)`, draws that diagram below the link in VS Code's Markdown preview. It is read-only (no palette, selection or editing), uses the saved layout (or an automatic layout that is not saved), resolves against the workspace model like the diagram editor, and follows model and diagram changes while the preview is open. The link still opens the diagram editor, and relative links resolve from the Markdown file's folder. A missing file, an invalid diagram or a model with errors shows a short message under the link and the rest of the preview renders. Inline diagram source (a fenced block) is not supported. The preview never edits the model or the diagram file.

### Edit the model from a diagram

Use the palette to create elements and connections (In Port, Out Port and Inout Port give a port its direction; Create Relationship offers connection, interface usage, binding connector, allocation and subsetting for a valid pair, each drawn with its own line), rename inline, and edit in the properties panel; model edits are saved at once, while moves and resizes wait until you save the diagram.

**Lasso select.** The toolbar's **Lasso** toggle, or Alt-drag on empty canvas, draws a freehand loop that selects every node and line it touches (a node need not lie inside it). Shift adds to the selection and Esc cancels the loop. Selecting changes nothing in the model or the layout, and agents see the result in `sysml_get_editor_context`, which also reports what you selected in the Model tree, the requirements editor and a text editor, and which of them you used last.

![Diagram editor with the palette listing the kinds that can be created, beside two capability nodes](docs/images/diagram-palette.png)

### Model behaviour

Action Flow, State Transition and Sequence views (the picture shows an Action Flow View) draw actions, states and messages from the model, and their palettes write the SysML statements (`first start;`, `then done;`, `entry; then s;`, `first a then b;`, `transition ...`, `message ...`). An action node lists its items in an items compartment and offers Add Item... in its menu. A state node lists the transitions that are not drawn as lines in a transitions compartment and offers Add Transition... and Add, Edit and Remove for its entry, do and exit actions; `exhibit state` can be created in a part.

![Action Flow View of HandleEmergency with four actions joined by succession flows](docs/images/behavior-diagrams.png)

### Model use cases

In a General View a use case is an oval joined to its `«subject»` and `«actor»` boxes, with `«include»` as a dashed arrow.

![Use case diagram for the 911 dispatch model: three use cases linked to Caller and Dispatcher actors, with DispatchResponder including SelectResponderUseCase](docs/images/use-case-diagram.png)

### Inspect and edit properties

The **Properties** view below the tree shows the selected element's name, kind, documentation, type, multiplicity and relationships, lists inherited features, and edits them in place.

![Properties panel for the selected part definition, below the Model tree](docs/images/model-tree.png)

### Write requirements

`SysML: Open Requirements Editor` opens a table of requirements (with satisfy and verify counts) and a Document view that renders the package as a numbered specification ([details](docs/requirements-document.md)).

**Row actions.** Right-click a Matrix row (or press the context-menu key or Shift+F10 on its requirement link) to open the same action palette as the Document view, with **Sub-requirement** (creates a requirement owned by that row, saved at once), **Satisfied by…**, **Verified by…**, **Derive from…**, **Remove from table** (hides the row in the table only; the element stays in the model and the row can be added back from the list above the table), **Reveal in Model view** and **Delete**. Hover or focus a satisfied-by or verified-by link to show its remove (x) control. The **Hierarchy** checkbox switches between rows nested by ownership and a flat list. Removed rows and the toggle are view state, never written to the model. Deleting from the model keeps its confirmation.

![Requirements editor with ids, names, text and satisfied-by links](docs/images/requirements-editor.png)

### Constraints, stakeholders and concerns of a requirement

In the Document view each requirement lists its parts under its text, with buttons to add them: **Add require** and **Add assume** (asks for the constraint expression), **Add stakeholder** (pick an existing part usage; it is written as `stakeholder s ::> usage;`) and **Add framed concern** (`frame concern c;`); the × button removes a part. In a Requirements diagram the **Require constraint**, **Assume constraint** and **Frame concern** palette items add the same members, and a requirement node lists them in `require`, `assume`, `stakeholders` and `frames` compartments. Agents use `sysml_requirement_part`. Each edit is saved at once and undone in one step; a stakeholder that is not a part usage is refused with a message.
### Model occurrences and variants

In a General diagram, the **Timeslice** and **Snapshot** palette tools add `timeslice t;` and `snapshot s;` members to an occurrence, item or part node (Add Child in the tree offers the same). They are drawn with a dashed border and a keyword. Variations are written in the text (`variation part def Engines { variant part four; variant part six; }`) or created by an agent (`sysml_create_variation`); a variation shows as `«variation part def»` and its variants as `«variant part»`.

`SysML: Open Configurations Table` (right-click a part, item or definition in the Model view) lists one row per feature path of that element: its kind, type, attribute values, and, for each variation point, its variants. On a usage, a list per variation point chooses the variant: the choice is written as `part :>> engine = engine::four;` in the usage, saved at once, and undone in one step. The definition that declares the variation point is never edited. Constraint solving and temporal ordering of timeslices are not modelled.
### Build use cases

In a General diagram the **Use case def**, **Use case** and **Actor** palette items add `use case def U;`, `use case u : U;` and `actor a;` (an actor goes into a use case node), and the **Include** tool draws `include use case i : U;` from the including use case to the included use case definition. The same elements are created from the tree's Add Child, and by agents with `sysml_create_element` (`use case def`, `use case`), `sysml_add_case_member` (actor, subject) and `sysml_create_relationship` with kind `include`. Each is saved at once and undone in one step.

### Work with AI agents

Agents write new content as SysML text and run `sysml check` (one problem list with line, column and fix hint; `sysml apply --ops` runs many tool operations as one transaction), and read, refactor and edit diagrams through MCP tools (`sysml_*`) with the same operations as the UI, and can ask what you are looking at; the guides ship in the server via `sysml_guide`. See [docs/agents.md](docs/agents.md).

```mermaid
flowchart LR
  A[Agent<br/>Claude Code] -- sysml_* tools --> B[MCP bridge<br/>sysml mcp]
  B --> C[SysML Editor<br/>in VS Code]
  C -- minimal edit, saved at once --> D[.sysml files]
  C -- redraws --> E[Diagrams and<br/>requirements editor]
```

### Generate DoDAF 2.02 documents

`sysml_dodaf_generate` builds the DoDAF views, such as SV-1, from annotated elements. See [docs/dodaf.md](docs/dodaf.md).

![Generated DoDAF SV-1 Structure view](docs/images/dodaf-output.png)

**Search and Shown In.** The search box accepts `kind:`, `in:`, `doc:` and `under:Pkg::element`, which limits a search to an element and everything inside it (a quoted name is allowed, `under:"A::'My Pkg'"`). **Search Within** on a tree element fills in `under:` for you. **Shown In...** on an element lists the diagrams (and, for a requirement, the requirements table) that show it; pick one to open it, or delete a diagram after a confirmation (only the `.sysmld` file is removed, never the model). Agents get the same from `sysml_shown_in` and `sysml_related_elements`.

**Validation.** Besides syntax errors and unresolved names, the Problems panel and `sysml_validate` report nine core SysML v2 specification rules (multiplicity bounds, feature typing, redefinition and subsetting conformance, connector ends, incomplete redefinition). Each problem names the rule and the element; the rules run when edits go idle, so opening a file is not slowed. The list is in [docs/agents.md](docs/agents.md#specification-rules).

**Large models.** A model of about 10 MB and 150,000 elements, a diagram of 1,000 elements and a workspace of 2,000 diagrams are covered by tests; diagrams of 300 nodes or more draw only what is near the visible area. Budgets and recorded times are in [docs/performance.md](docs/performance.md).

Other details: the diagram linter reports oversized diagrams in the Problems panel, `schemas/mcp-tools.schema.json` publishes the MCP tool schemas, and "Developer: Set Log Level..." set to SysML enables debug logging.

## License

MIT, see [LICENSE](LICENSE). Bundled third-party material (the SysML v2 grammar and standard library, antlr4ng, elkjs) keeps its own license; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

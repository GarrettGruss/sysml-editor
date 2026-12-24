# Using SysML Editor with AI agents

The extension gives AI agents read access to the SysML v2 model of the open workspace, and lets them read and edit
diagrams (`.sysmld` files). The tools see the same model as the editor, including unsaved edits. They only work while
VS Code is open on that workspace.

## Tools

| Tool | Purpose |
| --- | --- |
| `sysml_list_files` | List the workspace `.sysml` files, their root packages and whether each has syntax errors. |
| `sysml_get_element_tree` | Browse the element hierarchy (default depth limit; request a subtree by qualified name). |
| `sysml_get_element` | Details of one element: kind, type, multiplicity, documentation, annotation values (`annotations`) and attribute values (`attributes`), members, relationships, file and lines. |
| `sysml_related_elements` | The elements an element's declaration refers to (`references`) and the elements whose declarations refer to it (`referencedBy`), each with its `via` (type, specializes, subsets, redefines, references, end, alias, import). Read-only. |
| `sysml_shown_in` | The diagrams (path and node id) and tables (a requirement's package table) that show an element. Read-only. |
| `sysml_validate` | Syntax errors, unresolved names and nine core SysML v2 specification rules (see below), with file and line, for one file or the whole workspace. A rule problem also carries `rule` and `element`. |
| `sysml_list_diagrams` | List the `.sysmld` diagram files with kind, root element, node count, whether each parses and whether it is open in an editor. |
| `sysml_read_diagram` | One diagram as JSON (kind, root, nodes and edges with resolved names, kinds and types, containment, positions, unresolved references). `includeImage: true` adds a PNG. |
| `sysml_create_diagram` | Create a diagram of a given kind for a root element (optionally only some members) and return its path and description. |
| `sysml_dodaf_generate` | Generate a DoDAF 2.02 document (`root`, `folder` default `docs/dodaf`, `views`, `format` svg or png, `plan`): table views as Markdown, diagram views created beside the root (never overwriting a `.sysmld`) and exported as images; `plan: true` writes nothing. Reports gaps and missing annotations. Refused in untrusted workspaces. |
| `sysml_add_to_diagram` | Add elements (qualified names) to a diagram, with the lines between each new node and the nodes shown, of the kinds the diagram shows or draws as its main lines; `lines` names more kinds. The answer lists the lines drawn and how many were left out. |
| `sysml_remove_from_diagram` | Remove nodes or edges (ids from `sysml_read_diagram`) from a diagram. |
| `sysml_layout_diagram` | Arrange a diagram again (automatic layout). |
| `sysml_build_diagrams` | Build every diagram of the list `diagrams.toml` in one call: create or update the files, lay out those that need it, check and save them. Answers one line for each diagram that is not ok, or from which something was kept or removed, and one summary line; `all` gives a line for every diagram. `sysml diagrams init --from FILE` makes the list from a JSON list (format: `docs/diagram-list.md`) (`sysml diagrams build` is the same call from a shell with the editor open; a diagram open with unsaved changes is skipped and named). |
| `sysml_diagram_view` | Hide, show, fade or pin nodes, turn node icons and inherited members on or off, set a diagram frame, a banner and node style (fill, line, font colour, bold), and expose a package (optionally recursive); stored in the diagram, never the model. |
| `sysml_get_editor_context` | What the user is looking at: the active diagram (path, kind, root), the node or line under the pointer, the selected elements (each identified by qualified name or locator plus the diagram node or edge id) and the other open diagrams. It also reports `tree` (the elements selected in the Model tree), `requirements` (the requirement or section selected in the requirements editor), `text` (for a `.sysml` text editor, the element at the cursor and the elements of the selected text) and `lastSurface` (`diagram`, `tree`, `requirements` or `text`: where the user selected last, so "the selected X" means the one that surface names); the new fields are additive. A lasso selection in a diagram is reported in `selected` at once. Read-only; `activeDiagram` is null when no diagram editor is active. |
| `sysml_create_element` | Create an element (part, port, definition, ...) in an owner's `.sysml` source; optionally also place it on a diagram. |
| `sysml_delete_element` | Delete an element from the model (its declaration and body, and its entries on every diagram). Not the same as removing it from a diagram. |
| `sysml_rename_element` | Rename an element, every reference to it, and the diagram files that refer to it. |
| `sysml_delete_impact` | Preview what deleting an element changes, without changing anything: direct effects (owned elements deleted with it, references that would no longer resolve) and indirect ones (diagram nodes, relationships that lose an end, requirements no longer satisfied). Call it before `sysml_delete_element`. |
| `sysml_set_visibility` | Set `public`, `private` or `protected` in front of a member's declaration (`none` removes it). Saved at once, one undo step; refused for a top-level element or an inherited feature. |
| `sysml_state_action` | Add, change or remove the `entry`, `do` or `exit` action of a state, state definition or exhibit state (`state`, `kind`, `op` add, set or remove, `action`), as the state node's menu does. One of each kind per state; saved at once, one undo step. Start and done states are `sysml_create_element` kinds `start` (optional `target`) and `done`. |
| `sysml_duplicate_element` | Duplicate one or more elements (`elements`, or `element`) under a unique name (`Name_copy`, `Name_copy2`) into the same owner or into `owner`. Copies owned members and the copy's own outgoing references by default (`withContents: false`, `withReferences: false` leave them out); connections to elements outside the copy are not duplicated. One edit and one undo step; returns `created`. Refused, with nothing changed, for a forbidden owner, a clashing explicit `name`, and read-only content. |
| `sysml_export_package` | Export a package to its own new `.sysml` file (`package`, `file`, `mode` `move` or `copy`). A nested package becomes a top-level package of the new file; references written through its old owner are rewritten and an import of the old owner is added when needed. Refused when a reference could not be kept valid. One undo step removes the new file again. |
| `sysml_requirement_part` | Add (`op: "add"`, `requirement`, `part`: `require`, `assume`, `stakeholder` with `partUsage`, or `concern`; optional `name`, `expression`, `concernDefinition`) or remove (`op: "remove"`, `element`) a constraint, stakeholder or framed concern of a requirement. A stakeholder must refer to a part usage. Saved at once, one undo step. |
| `sysml_create_variation` | Variability: create a `variation <kind> [def]` with `variants` in an `owner`, add variants to a `variation`, or turn an `element` into a variation (`asVariation`) or a variant (`asVariant`). Saved at once, one undo step; refused for names that exist, library files and elements that are not variations. |
| `sysml_set_variant` | Choose the variant of a variation point in a usage (`usage`, `point`, `variant`): writes `part :>> engine = engine::four;` or replaces the value already there; without `variant` the choice is cleared. Never edits the definition that declares the point. |
| `sysml_add_case_member` | Add an `actor` or the `subject` of a use case (`owner` is a `use case` or `use case def`, `kind`, `name`, optional `type`): `subject s : S;`, `actor a : A;`. One subject per use case. Use case elements are created with `sysml_create_element` kinds `use case def` and `use case`; `sysml_create_relationship` kind `include` writes `include use case i : U;`. |
| `sysml_set_expression` | Set or create the expression text of an attribute value, a constraint body, or a succession or transition guard (`element`, or `statement` for an unnamed one); only that slice of text changes. `sysml_get_element` returns the text as `expression`. The edited file is parsed again: text that does not parse or names that do not resolve is refused with the reason and nothing is saved. |
| `sysml_find_replace` | Find and replace across the model. Names only by default (each match is renamed with its references and diagram entries); `scope: documentation` or `both` also changes `doc` text. Previews by default (`items`, `count`); `apply: true` applies everything as one edit and one undo step. Refused, with the clashes listed, when a new name would collide. |
| `sysml_set_element_properties` | Change name, short name, type, multiplicity, documentation or the `value` of an attribute (`attribute id = "x";`, a string, number, boolean or `{ raw }`) of an element, or add (`addMetadata`) and remove (`removeMetadata`) metadata usages: `#Tag` prefixes and `@Annotation { attr = value; }` members. |
| `sysml_create_relationship` | Add a `connect` (connection), an `interface` (`interface a to b;`, two ports) or a `binding` (`bind a = b;`, two features), a `subsetting` (`:>` on a usage), `satisfy`, `verify` or `derivation` (a `#derivation connection`) statement, a `succession` (`first a then b;`, optional guard), a `transition` (`transition first a accept T if g do e then b;`) a `message` (`message [name] [of T] from a to b;`, ordered after the last message), an `allocate` (`allocate a to b;`) or a `flow` (`flow [name] [of T] from a to b { doc ... }`, with item type, name and documentation). `metadata` (same shape as in `sysml_create_element`) tags a new `flow`, `allocate` or `connect` statement in the same edit (`#OperationalExchange flow ...`). |
| `sysml_relationship_kinds` | Which relationship kinds (specialization, satisfy, verify, derivation, allocate, dependency, connect, interface, binding, subsetting, flow, succession, transition) can go from `source` to `target`, with the reason for each refused kind. Read-only; the same table the diagram and the tree use for Create Relationship. |
| `sysml_redefine_feature` | Redefine a feature a usage inherits: inserts `attribute :>> mass;` (kind and direction copied; optional `type`, `multiplicity`, `value`) into the usage's body and never edits the definition. Usages only; refused with a reason for an already redefined, library, read-only or non-redefinable feature. `sysml_get_element` lists a usage's `inheritedFeatures`. |
| `sysml_set_transition` | Change the trigger, guard and effect of an existing transition; the text is parsed before anything changes. |
| `sysml_repair_element` | Convert an element kind (part def to item def), replace a referenced element, or reverse a relationship; one text edit, refused with a reason when not allowed. |
| `sysml_create_requirement` | Create a requirement (or `requirement def`) with an optional id (`<'R1'>`) and documentation. |
| `sysml_read_requirements_document` | Read a package as a specification document in Markdown: generated section numbers, table of contents, paragraphs, requirement items and appendices, each heading and requirement followed by a `<!-- qn: ... -->` marker with its qualified name. Read-only; output is cut at 60000 characters with a note. |

| `sysml_read_verification_matrix` | Read the requirements verification matrix of a package, the same rows, columns and status as the editor's Matrix view: one row per requirement, numbered by ownership, with satisfied by, verification method (from `VerificationMethod` metadata), verified by and status (`not satisfied`, `no verification`, `covered`). `format`: `json` (default), `markdown` or `csv`. Read-only; at most 1000 rows. |

Results are JSON text. The read-only tools (`sysml_list_files`, `sysml_get_element_tree`, `sysml_get_element`, `sysml_validate`, `sysml_get_editor_context`, `sysml_read_verification_matrix`, `sysml_relationship_kinds`) never write
files. The diagram write tools (`sysml_create_diagram`, `sysml_add_to_diagram`, `sysml_remove_from_diagram`,
`sysml_layout_diagram`, `sysml_diagram_view`) change only `.sysmld` files, never the model or any `.sysml` file; they are marked as not read-only
(`readOnlyHint: false` over MCP, the `edits-diagram` tag in the manifest).

## Specification rules

`sysml_validate` and the Problems panel check a file that parses against a first set of SysML v2 validation constraints (`src/diagnostics/spec-rules.ts`). Each problem names the rule id (also its diagnostic code and a `[rule]` suffix in the message) and the qualified element:

| Rule | Reports |
|---|---|
| `validateFeatureTypingType` | a usage typed by another usage instead of a definition |
| `validateRedefinitionDirectionConformance` | a redefining feature whose direction differs from the redefined one |
| `validateRedefinitionFeaturingTypes` | a redefinition (by qualified name) of a feature of a definition the owner does not specialize |
| `validateRedefinitionMultiplicityConformance` | a redefining multiplicity outside the redefined one |
| `validateSubsettingMultiplicityConformance` | a subsetting feature whose upper bound exceeds the subsetted feature's |
| `validateMultiplicityBounds` | a lower bound above the upper bound |
| `validateFeatureDirectionConjugation` | a conjugated typing (`~T`) on something that is not a port |
| `validateConnectorEnds` | a `connect` or `bind` with one end |
| `validateRedefinitionComplete` | one error for a redefinition whose target is declared nowhere; the other redefinition and subsetting rules skip that element until it is fixed |

The rules are conservative: the standard library and the release examples produce no problems. In the Problems panel they run when edits go idle (about two seconds), off the open path; `sysml_validate` always runs them.

## DoDAF generation: safety

`sysml_dodaf_generate` is not read-only: it writes files. It is refused in an untrusted workspace (only `plan: true`, which writes nothing, still works). Every path it writes is workspace-relative and checked (no absolute paths, `..` segments, backslashes or NUL characters; the real path must stay inside the workspace). It writes only the Markdown document, images under `<folder>/images/`, and new `.sysmld` diagram files beside the root's source; it never changes a `.sysml` model file and never overwrites an existing `.sysmld`. The Markdown and images in the output folder are overwritten on each run, so point `folder` at a directory meant for generated output. An `@OV1Graphic { path }` picture is read from inside the workspace only and must be a png, svg, jpg or gif file.

## Diagram edits: open or closed

Each write tool call is one edit, applied without an approval prompt:

- **The diagram is open in an editor**: the change is applied to the open document as an undoable edit and left **unsaved**.
  The tab shows as modified, the editor updates at once, and the user can undo it (Ctrl+Z) or save it. `sysml_read_diagram` of an
  open diagram describes the in-memory content, including unsaved changes (`open` and `unsaved` in the result say so).
  `sysml_layout_diagram` runs the same code path as the Auto-layout command.
- **The diagram is not open**: the change is written to the `.sysmld` file. `sysml_layout_diagram` lays the
  diagram out in a temporary panel, by the same rules as an open one, and saves positions, sizes and routes. The better of the
  saved and the new layout is kept (`force` takes the new one). The editor cannot undo that write; version control has the
  earlier file. It is the only call that saves a layout: a model edit never does. Without VS Code (the `sysml` CLI or `sysml mcp` alone) there is
  no layout engine, so `sysml_layout_diagram` refuses with a message saying so and changes nothing.
- `sysml_create_diagram` always writes a new file. Without `path` it goes beside the root's source file under the root's name
  (a library element or a source outside the workspace uses the first workspace folder) and never overwrites: a taken name gets a number.
  An explicit `path` must be workspace-relative, end in `.sysmld`, stay inside the workspace, and must not exist.

The result of each write says how it was applied (`applied`: `editor`, `file` or `none`) and includes the diagram as it is now.

### Paths, symlinks and excluded files

Tool inputs are treated as untrusted. Every diagram path is checked before any read or write:

- It must lie inside a workspace folder by its **real path**: the real path of the target (or of its deepest existing parent
  folder, for a new file) must be inside the real path of a workspace folder. A symbolic link that points outside the workspace
  is refused, whether it is a folder on the way or the file itself. Links that stay inside the workspace work.
- A **dangling symbolic link** is never written through: for `sysml_create_diagram` any existing entry at the target name,
  a dangling link included, counts as taken.
- Paths matched by `sysml.exclude` or `files.exclude` (the same rule the diagram file index uses) are refused with an error
  for read, edit, create and layout, and do not appear in `sysml_list_diagrams`.
- A closed diagram is re-checked just before it is written. If the file changed on disk since it was read, the call fails with
  "the diagram changed on disk; read it again" and nothing is written. If an editor opened the diagram in the meantime,
  the edit is applied to the open document instead.

### Untrusted workspaces

In an untrusted workspace (`vscode.workspace.isTrusted` is false) all write tools (the four diagram tools and the six model
edit tools below) return an error and change nothing. The read tools (`sysml_list_diagrams`, `sysml_read_diagram`, including images,
and the model read tools) keep working.

## Model edits

`sysml_create_element` (which also creates `timeslice` and `snapshot` members of an occurrence, item or part), `sysml_add_case_member`, `sysml_create_variation`, `sysml_set_variant`, `sysml_requirement_part`, `sysml_delete_element`, `sysml_rename_element`, `sysml_duplicate_element`, `sysml_export_package`, `sysml_state_action`, `sysml_set_visibility`, `sysml_find_replace`, `sysml_set_element_properties`,
`sysml_create_relationship`, `sysml_redefine_feature`, `sysml_set_expression` and `sysml_set_transition` change the SysML text, the source of truth. They go through the same operations as the tree
(Add Child, Rename, Delete) and the diagram editor (palette, connection tool, Delete from Model, inline rename, properties panel), so an agent and a
person making the same edit produce byte-identical text (a parity test runs each operation both ways).

- **One tool edit, saved at once.** Agents write new content as SysML text and run `sysml check` (or `sysml apply --ops` for many tool operations in one all-or-nothing call); the tools are for refactors. Each tool call is applied as one VS Code workspace edit, with no approval prompt, and the changed
  `.sysml` files are saved, because agents outside VS Code read from disk. The user can undo it with one Ctrl+Z in the text editor. If a
  file already had unsaved edits by the user, saving writes those too.
- **Minimal text edits.** Only the needed spans change; formatting, comments and order are kept. Types and connection ends are
  written so they resolve from where they are written: the short name when visible, otherwise an import is added, otherwise the
  qualified name. Names that need it are quoted.
- **Refusals are errors with a reason, and nothing changes**: a file with a syntax error (the message gives the location), library
  content (the standard library, and files in a user library folder listed in `sysml.libraries.folders`, which are read-only for every edit tool), files outside the workspace or excluded by `sysml.exclude`, a kind that is not allowed for the owner (`kind` must be one that fits under it: packages take everything, definitions and usages take usages), a name that already exists in the owner, an untrusted workspace, and inherited features. A feature that a usage only
  inherits from its definition (`Model::vehicle1::engine`, declared in `Vehicle`) cannot be deleted, renamed, retyped or extended from the
  usage, and neither can anything inside it (`Model::vehicle1::engine::piston`); the error names the declaring definition. Use the definition's own qualified name to change it for every usage.
  Creating an element inside a usage adds it to that usage only.
- **Diagrams.** With `diagram` (create tools), a node (or edge) is placed on that diagram in the same operation. Deleting an element
  removes its entries from every diagram file; renaming updates the references in the diagram files. These changes are written to the `.sysmld` files at once on top of each file's last saved state. Pending layout in a diagram that is open is **not** saved by a model edit.
  If the diagram is open, the model edit and the node are one undo step from that diagram.
- **A save that fails after the edit was applied is not a failure.** The edit stays applied (as unsaved changes in VS Code), diagram updates and the undo step still happen, and the result lists `filesChanged`, `filesSaved` and `filesNotSaved` exactly; the user gets a warning with a "Save All" action. Do not repeat the edit. "No files were changed" only appears on refusals, where it is true.
- **Diagram problems are reported**: `diagramFilesNotUpdated` lists diagram files that could not be updated (unreadable, with parse errors, or changed on disk meanwhile).
- **`diagrams.toml` follows the model**: a rename, a move and a delete also change the names in the diagram list of each project in the workspace (`root`, `elements`, `exclude`), in the same undo step. Patterns are changed only in their
  leading names without a wildcard. `diagramListNotes` says what could not be followed (a pattern that no longer matches an element, a deleted root) and what to change in the list.
- **Results** are JSON with `filesChanged` (workspace-relative paths), the resulting `qualifiedName`, and for renames `referencesUpdated` and
  `couldNotJudge` (mentions of the old name the tool could not decide about, with a few locations). A delete reports `remainingReferences` (with locations) and, separately, `remainingMentionsNotChecked`.
- The six tools are marked not read-only (`readOnlyHint: false` over MCP, the `edits-model` tag in the manifest).

### Behaviour: actions, states, successions, transitions and messages

`sysml_create_diagram` and `sysml_read_diagram` handle the kinds `actionFlow`, `stateTransition` and `sequence` (the root must fit the kind; otherwise the error says why). The JSON description of an edge has a `behavior` object: a succession has its `guard` (`else` for an else branch) and `implied` when it is written as part of a node declaration (`then action b;`); a flow its `item` and the parameter ends; a transition its `trigger`, `guard` and `effect` as source text; a message its `itemType`, its `order` in time (from 0) and `unordered: true` when the model gives no order between it and another message. A sequence diagram also lists `messages` in time order. Unnamed statements have a `locator` in `element` (the same `{ owner, kind, ends, index? }` the diagram file uses) and a `fingerprint` (a hash of the statement's text and its ordinal). Pass the fingerprint inside `statement` to `sysml_delete_element` or `sysml_set_transition`; the call is refused, and nothing changes, when the statement the locator now addresses is not the one that was read.

`sysml_create_element` also takes `value` for an attribute (`attribute id = "NENA-i3";`; `sysml_set_element_properties` changes or removes it). `documentation` and `addMetadata` on a body-less declaration such as `package Model;` go into one new body in one call. `sysml_create_element` also takes `ref: true` (a `ref item x : T;` usage that cites an element) and `metadata` (tags and annotations written with the declaration, in the same edit). It also creates `state`, `state def` and, inside an action, the control nodes `fork`, `join`, `decide` and `merge` (give them a name: successions refer to nodes by name), and `start` and `done` (no name: `first start;` first in the body, `then done;` last, once each; done needs a node to follow). `direction` (`in`, `out`, `inout`) writes `in item parcel : Parcel;` for a port, item or attribute usage. `sysml_create_relationship` with `kind` `succession`, `transition` or `message` writes the same text as the Action Flow, State Transition and Sequence palettes (`first a then b;`, `transition first a accept T then b;`, `then message m of T from a to b;` right after the last message). A succession that already exists is refused. Trigger, guard and effect are parsed with the edit and refused with the syntax error when invalid. `sysml_delete_element` deletes an action, state, control node or message together with the successions, transitions and flows that connect it, in one edit; an unnamed relationship (succession, transition, message, dependency, satisfy, derivation, connection) is given as `statement` (its locator); `addMetadata` takes an unqualified metadata name when it is unique and adds one package import (`private import DoDAF::*;`). A succession written as `then ...` inside a node declaration cannot be deleted on its own.

### Images

`sysml_read_diagram` with `includeImage: true` returns the JSON text plus a PNG (`image/png`, light theme, at most 1600 px wide),
rendered by the diagram view: an `image` content item next to the text over MCP, a `LanguageModelDataPart.image` next to the
text part over Language Model Tools. If the diagram is open in an editor, that editor's view is used. Otherwise VS Code has no
way to render a webview invisibly (a webview in a tab that is not visible is not loaded), so the extension opens a short-lived
panel titled "SysML diagram (rendering)" beside the active editor **without taking focus**, exports the image and closes the
panel. The active editor, its tab and the focus stay as they were, and no tab is left open, but the panel is briefly visible
(and when there is no editor group beside the current one, a group appears and disappears again). If rendering fails or takes
longer than 20 seconds, the call still succeeds: the JSON is returned with `image: { available: false, reason }`.

Limits: temporary render panels are used one at a time, and at most 8 requests may wait; further requests get
`image: { available: false, reason: "too many pending image requests" }`. An image larger than 1 MB is exported again at
half the width (repeatedly, down to 400 px); if it still exceeds 1 MB the reason is `"image too large"`.

## UI control: driving the editor like a tester

Seven tools let an agent use the editor's own UI: `sysml_ui_command`, `sysml_ui_answer`, `sysml_ui_state`,
`sysml_ui_diagram`, `sysml_ui_requirements`, `sysml_ui_tree` and `sysml_ui_screenshot`. They are meant for testing and
for tasks that need the real UI (menus, prompts, undo, the tree).

**They are off by default.** Turn them on with the user setting `sysml.agent.uiControl` (user level only; a value in
`.vscode/settings.json` is ignored, so a cloned repository cannot enable it). They also need a trusted workspace. When
off, every UI tool refuses and says which setting to change, and `sysml_ui_state` answers `enabled: false`.

| Tool | Purpose |
| --- | --- |
| `sysml_ui_command` | Run an allowlisted command: any `sysml.*` command, undo, redo, save, save all, back, forward. Returns when it finishes or opens a prompt. |
| `sysml_ui_answer` | Answer an open prompt (pick, picks, text, confirm, save path, cancel). Unanswered prompts time out as cancelled. |
| `sysml_ui_state` | Active editor and dirty flag, diagram selections, open menus, undo and redo labels, user messages (drained on read), open prompts, navigation history of the requirements editor, the path, Go Up and unsaved state of each open diagram, clipboard kind. |
| `sysml_ui_diagram` | Replay a gesture in a diagram (`openInside`, `goUp`, `breadcrumb` and `marker` drill down and up: the result names the diagram that is open afterwards, its path, whether it is unsaved, the nodes with a marker and any open chooser; the node menu action `nodeStyle`, and the commands `sysml.diagram.setFrame`, `sysml.diagram.setBanner` and `sysml.diagram.styleNodes` run through `sysml_ui_command`; select, drag, keys, context menu and click by label, palette and palette search, legend, snap and helper-line toggles, drag with drop feedback, connect, inline edit, ...) and observe nodes, menu, legend, palette, drop feedback, clipboard. |
| `sysml_ui_requirements` | Open a view (table, matrix, document), click, type, drag a section in the contents, export the matrix, observe. |
| `sysml_ui_tree` | List, select one node, collapse all, and run the tree commands a node offers. Selecting several nodes is refused (the tree API cannot). |
| `sysml_ui_screenshot` | A PNG of a diagram or requirements webview (only that webview, never the screen). |

Safety: commands outside the allowlist are refused; file arguments must lie inside the workspace; delete commands still
ask their confirmation, which the agent must answer; the clipboard is reported by kind, never content. Every call writes
one line (tool, target, arguments) to the "SysML Agent UI" output channel before it runs.

## Tutor: teaching the user in the editor

Two more tools let an agent teach: `sysml_ui_highlight` and `sysml_ui_wait_for_user`. They only display and observe; they
never change the model. They are off by default and have their own user setting, `sysml.agent.tutor` (user level only; a
value in `.vscode/settings.json` is ignored). Either `sysml.agent.tutor` or `sysml.agent.uiControl` turns them on, and they
need a trusted workspace. With only the tutor setting on, `sysml_ui_state` and `sysml_ui_screenshot` also work (so the agent
can check what it showed), but the control tools above stay refused. When both settings are off, the tutor tools refuse and
name `sysml.agent.tutor`. Every call is written to the "SysML Agent UI" output channel.

| Tool | Purpose |
| --- | --- |
| `sysml_ui_highlight` | Spotlight a target with a callout. In a diagram: `path` with `node` (a node id) or `selector` (a CSS selector such as `[data-testid=...]`). In a requirements editor: `package` or `file` with `selector`. The editor is brought to the front first. The callout is plain text, cut to 280 characters. A new highlight replaces the last. |
| `sysml_ui_wait_for_user` | Wait up to `timeoutSeconds` (default 60, at most 300) for the user to do something, and report `{ event: { kind, id? } }` (`kind`: `command`, `selection`, `editor` or `gesture`; kinds and ids only, never text the user typed), or `{ event: null, timedOut: true }`. The agent's own actions are never reported. |

The user dismisses a highlight with Esc or the close button of the callout; it also clears when its target disappears.

VS Code's own screen (the Model view, its New File and New Folder buttons, the Command Palette) cannot be drawn on. For these,
`sysml_ui_highlight` takes `chrome` instead of a target (`modelTree`, `treeNewFile`, `treeNewFolder`, `commandPalette`; the
last takes an optional `command` to type in). The view is revealed, or the Command Palette opened, and the result carries a
fixed description of where the target is (`highlighted: false`, `description`), which the agent passes on in words.

Two walkthroughs, opened from the Welcome page (Get Started), cover the same ground without an agent: **SysML: First Steps**
(the Model view, creating a file, the requirements editor) and **SysML: Diagram Basics** (creating a diagram, placing an
element, connecting, saving). Their steps complete when the user runs the matching command.

## Guidance in the server

Five guides are kept in `src/skills/` (as Claude skills) and are built into the MCP server, so an agent connected over MCP needs no skill install: `sysml-modeling` (read the model, write new content as text and `sysml check` it, use tools for refactors and
diagrams), `sysml-dodaf` (tag a model and generate a DoDAF document), `sysml-planning` (plan, build, finish and drop a change of requirements that a project keeps in SysML), `sysml-ui-testing` (drive and test the UI, record acceptance results) and `sysml-tutor` (teach with highlights). The server delivers them three ways: its
instructions (sent on connect), the `sysml_guide` tool (`topic` is one of the five names; without it the topics are listed) and MCP prompts of the same names.

Optionally, `sysml skills` copies the guides into a Claude skills folder so Claude Code can discover them as skills: `sysml skills` installs them into `~/.claude/skills`, `sysml skills -p` (`--local`, formerly `--project`) into `./.claude/skills`, `-d DIR` into a folder of your choice, `-f` overwrites changed skills and `-n` previews. See `sysml skills -h` or `man sysml`. `sysml init` and `sysml planning init` write `sysml-planning` alone to `.claude/skills/` at the root of the git repository of the project, so everybody who works on it follows the same rules; Claude Code uses a copy in `~/.claude/skills` instead, and `init` never changes that one. In this repository the others are linked from `.claude/skills/`.

## Channels

- **Language Model Tools**: registered with VS Code, so agents built into VS Code (Copilot agent mode and others) can call the tools directly.
- **MCP**: the extension hosts an MCP server (Streamable HTTP on `127.0.0.1`, random port, per-session bearer token). Agents inside VS Code can use it through VS Code's MCP support; harnesses outside VS Code reach it through the stdio bridge below.

Both channels return identical results.

### `sysml.agent.channels`

| Value | Language Model Tools | MCP server | Registered with VS Code |
| --- | --- | --- | --- |
| `both` (default) | yes | yes (for external clients) | no, so in-editor agents see each tool once |
| `mcp` | no | yes | yes |
| `lmTools` | yes | no | no |

Changes apply immediately, without reloading the window.

## VS Code setup

Install the extension and open the workspace folder. Nothing else is needed: with `both` or `lmTools` the tools appear in the
agent's tool picker (names start with `sysml_`). With `mcp` the server appears in the MCP server list (command
"MCP: List Servers"). In `mcp` mode the `sysml_*` tools are declared hidden from VS Code's chat tool picker and calling them fails. The hiding relies on a `when` condition in the extension manifest and has not been confirmed by an automated test.

## MCP clients outside VS Code (the bridge)

The quickest setup is the CLI: `sysml mcp install` runs `claude mcp add --scope user sysml -- sysml mcp`, so Claude Code in any folder open in VS Code connects, and the entry survives extension upgrades (it does not contain the versioned extension path). Without `claude` on the PATH it prints the `mcpServers` entry for another client. `sysml mcp install --scope project` writes or merges the entry into `./.mcp.json`; the extension never writes that file. `sysml mcp status` lists the running VS Code servers. `sysml mcp [--workspace <dir>]` (`--project <dir>` is the same option; without it the nearest `sysml.toml` upward from the current folder sets the project root, and an explicit `--project <dir>` is used as given, not searched upward) is the same bridge as below, bundled in the CLI.

The manual route:

The extension ships `dist/mcp-bridge.js`, a stdio MCP server that forwards to the server VS Code hosts for a workspace.
Add one entry per workspace to the client's MCP configuration:

```json
{
  "mcpServers": {
    "sysml": {
      "command": "node",
      "args": ["<extension path>/dist/mcp-bridge.js"]
    }
  }
}
```

Find the extension path with `ls ~/.vscode/extensions | grep sysml-editor` (Windows: `%USERPROFILE%\.vscode\extensions`);
it is a folder such as `~/.vscode/extensions/<publisher>.sysml-editor-<version>`. In an extension development host it is the
repository root after `npm run build`. The path changes with each extension version.

`--workspace <dir>` is optional (add `"--workspace", "/absolute/path"` to the args to choose a window); without it the bridge uses its current directory. It finds the running server through a file in
`~/.sysml-editor/servers/` (readable by your user only). If VS Code is not open on that workspace, the bridge prints
`VS Code must be open on this workspace` to stderr and exits with code 1.

### Several windows, several folders, and limits

- **Several VS Code windows on the same workspace**: each window runs its own server. The first window owns
  `<hash>.json`; later ones write `<hash>.<pid>.json`. A window removes only its own entries when it stops. The bridge
  uses the newest entry whose process is alive and deletes entries of dead processes.
- **Multi-root workspaces**: all folders are served. Paths in the first folder are plain relative paths; files in other
  folders are prefixed with the folder name (`<folderName>/<relative path>`). One discovery entry is written per folder
  path, so the bridge can be pointed at any of them. Adding or removing folders re-applies this. With no folder open the
  server is not started.
- **Choosing a window**: the bridge takes the live server whose folder equals, contains or is contained by the target
  (`--workspace`, else the current directory), preferring the closest, then the newest. Failing that, a single running
  server is used; with several and no match it fails and lists their folders. Entries that are malformed or belong to
  dead processes are deleted on every start.
- **Security**: the server listens on `127.0.0.1` only, requires the bearer token, and rejects any request that has an
  `Origin` header or a `Host` other than `127.0.0.1:<port>` / `localhost:<port>` (403). Discovery files are written
  atomically with mode 0600 in a 0700 directory. On Windows these modes do not apply; the file relies on the permissions
  of your user profile.
- **Stale entries**: if an entry exists but connecting fails, the bridge prints
  `Stale server entry for this workspace; reopen it in VS Code` and exits with code 1. If the connection to VS Code is lost
  while the bridge is idle it also exits with code 1 and a message on stderr.
- **Output limits**: `sysml_validate` returns at most 200 problems (the note gives the total; call it per file);
  `sysml_list_files` at most 500 files; `sysml_get_element` at most 200 owned members (with `ownedMembersTotal`) and 20
  declarations; `sysml_get_element_tree` at most 500 nodes; `sysml_list_diagrams` at most 500 diagrams;
  `sysml_read_diagram` at most 500 nodes, 1000 edges and 500 unresolved items (with a note); `sysml_create_diagram` and
  `sysml_add_to_diagram` at most 200 elements per call; `sysml_remove_from_diagram` at most 200 ids.

## Requirements

`sysml_read_requirements_document` returns the same projection as the Document view of the requirements editor (see
[requirements-document.md](requirements-document.md)): the title (from `@DocumentRoot`, else the package name), a table of
contents, numbered sections (`1`, `1.1`, ...; numbers are computed, never in the model), paragraphs, requirement items with
their relationships, and appendices (`@Appendix`, lettered A, B, ...). Headings and requirements end with a marker such as
`<!-- qn: VehicleSpec::'Performance Requirements'::massLimit -->`; pass that qualified name to the edit tools. Text from the model
cannot forge a marker (`<!--` and `-->` in model text are escaped).

The Matrix view's row actions (the right-click palette: Sub-requirement, Satisfied by, Verified by, Remove from table; and Hierarchy) are editor gestures (`sysml_ui_requirements` mouse `contextmenu` on the row, then click `menu-<action>`); agents create a sub-requirement with `sysml_create_requirement` (owner: the requirement) and the removed rows are view state only, so no tool reads them.

`sysml_read_verification_matrix` returns the matrix of the requirements editor's Matrix view for a package: rows nested and numbered
by ownership (packages are section rows), each requirement with `satisfiedBy`, `methods`, `verifiedBy` and `status`. The method is
read from the standard `@VerificationMethod { kind = VerificationMethodKind::test; }` metadata on the verification case
(`inspect`, `analyze`, `demo`, `test`). A child requirement counts the `satisfy` of its parent (and of a usage of its owning
definition); such links carry `via`. A requirement usage also counts the `verify` of its definition (`via` names the
definition), unless it redefines or subsets another requirement or adds a constraint, a concern, a nested requirement, an attribute value or a `doc` of its own: then it is a different claim. Pass/fail results are not part of the model and not shown. `format: "markdown"` or `"csv"` returns
the editor's export text.

`sysml_create_requirement` and the `verify` and `derivation` kinds of `sysml_create_relationship` go through the same
`ModelService` operations as the requirements editor and the Requirements View palette, so the text is byte-identical:

- `kind: "verify"` with `requirement` and either `verificationCase` (an existing case, whose objective gets `verify <requirement>;`;
  an objective is created when missing) or `newVerificationCase` (a name; `verification <name> { objective { verify <requirement>; } }`
  is created in `owner`, default the requirement's package). SysML v2 allows `verify` only inside a verification case.
  A requirement definition is verified as `verify requirement : R;`.
- `kind: "derivation"` with `original` and `derived` (a list; usages only, a definition is refused; a second derivation from the same original in the same owner extends the existing connection): `#derivation connection { end #original ::> a; end #derive ::> b; }`
  in `owner` (default the package of the first derived requirement), plus `private import RequirementDerivation::*;` when
  those names are not visible there.

String inputs are bounded (names and ids 1000 characters, qualified names 4096, documentation 100000); ids and names are quoted as needed (`<'R 1'>`).
Comment text containing `*/` is stored as `*\/`; Markdown read through `sysml_read_requirements_document` shows it unescaped (one backslash is removed from each run of backslashes between `*` and `/`).

Both channels (language model tools and MCP) return identical results; write tools are refused in an untrusted workspace and on
files with syntax errors.

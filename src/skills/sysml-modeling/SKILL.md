---
name: sysml-modeling
description: Read and edit a SysML v2 model and its diagrams: write new content as SysML text and run `sysml check`, use the SysML Editor tools (sysml_*) for refactors, diagrams and requirements. Use when the user asks to inspect, create, change or verify SysML elements, relationships, requirements or .sysmld diagrams in a workspace open in VS Code.
---

# SysML modeling: write text, check, use tools for refactors

## Alpha software: report what you find

The SysML Editor is in alpha. Expect gaps: SysML constructs it does not parse or draw, layouts that read badly, tools that refuse or return less than you need. Do not silently work around a deficiency. When you notice one, report it to the user in your final answer. File a GitHub issue on https://github.com/GarrettGruss/sysml-editor only if the user asks you to; never file one on your own. If the user asks:

1. Search first (`gh issue list --repo GarrettGruss/sysml-editor --search "<words>"`); add a comment to a matching issue instead of opening a duplicate.
2. Tell the user what you plan to file, since an issue is public.
3. Title it `fix(<area>): …` or `feat(<area>): …`. In the body give the editor version, the current behavior, the expected behavior, and a minimal example: a small `.sysml` file and, for diagrams, the `.sysmld` file, plus the steps to see it.
4. File with `gh issue create --repo GarrettGruss/sysml-editor`, then give the user the issue link and carry on with the task.

## Text first

New content is written as SysML text, several elements per file write, and then checked once. This takes a handful of calls where one create call per element takes hundreds.

1. Read what exists: `sysml_get_element_tree` (or `sysml query --name 'Eng*'`) and, for a package you extend, its file.
2. Write or extend `.sysml` files with your file tools: packages, definitions, usages, connections, flows, messages, requirements and DoDAF metadata tags (`#Tag part x;`, `@Annotation { attr = "v"; }`). Write whole files, not half-finished ones. Name the root package after the system, not `Model`.
3. Run `sysml check` (all files; or `sysml check FILE...`, names still resolve against the whole workspace). Each problem is `path:line:col severity code message (hint: ...)`; fix by the hint and run it again until it prints 0 errors. Exit 0 means no errors (warnings allowed), 1 errors, 2 a usage error, 3 an I/O error. `--dodaf` adds DoDAF plan gaps as warnings (`dodaf.*` codes). `--strict` also exits 1 on warnings (use it in CI). `--format json` gives the same list in `diagnostics`, with `data.ids`.
4. No shell or no file write access: put the operations in a list and run `sysml apply --ops ops.json` (or `--ops -` for stdin): `[{ "tool": "sysml_create_element", "args": {...} }, ...]`. All operations run in order on one snapshot, each sees the result of the previous one, and if one fails nothing is written and the output names the failed index and error. Success prints the same problem list as `check`.

`check` keeps element IDs by qualified name. Do not rename in text: it reads as one element removed and one added, so diagrams and references that name the element by ID lose the link (`check` reports a `probable-rename` warning with this hint). Rename with `sysml rename --qualified-name P::Old New`, which rewrites references and keeps the ID.

A usage must not change a feature it inherits from its definition: declaring `attribute mass;` in a usage typed by a definition that has `mass` is the error `inherited-feature`. Change the definition, or redefine in the usage with `:>> mass = 5;`.

Use the tools (below) where a text edit is risky: `rename`, `delete` (with impact), move (`sysml_export_package`, drag in the tree), `sysml_redefine_feature`, find and replace, and everything about diagrams and the live editor. Each tool call is one edit saved at once.

## CLI first, MCP for the live session

Read the model, check it and refactor it with the `sysml` command line (the release binary, installed with the installer; there is no npm package). It costs fewer tokens than the MCP tool schemas and works in a shell, in CI and in scripts. Each call goes to the running VS Code server of the workspace when there is one, so it sees unsaved edits; otherwise it runs on the files on disk. The commands `query` and `validate` name the files whose unsaved text they read (a note on stderr, `data.unsaved` in JSON): line numbers are then those of the editor, not of the file on disk. `sysml check` always reads the disk. `sysml mcp status` says which case applies. A server that runs but does not answer yet is waited for (up to 5 s); if it still does not, the command exits 4 with a message and writes nothing: run it again, never edit the files by hand meanwhile. With no live server, CLI edits are written to the files on disk and the open editor reloads them; they do not go through the editor. Anything that needs the editor (DoDAF document generation with images) must go through MCP then. Learn a command from `sysml <command> -h`, which ends with examples. The `create` verb also takes `--doc TEXT`, `--metadata SPEC` (repeatable: `#Name`, `Pkg::Name` or `Name` tags; `Name:key=value;key=value` annotates, values typed like `--value`, a "double-quoted" value is text and may hold `;`), `--value VALUE` (an attribute: true/false or an exactly written number is typed, anything else is text), `--value-raw TEXT` (source text such as `10 [kg]` or an enum literal) and `--ref` (a ref usage). `--quiet` prints only the qualified name of the element that create, rename, delete, set or relate edited (nothing for other commands), for scripts. Add `--format json` to get data back; a refusal exits 1 with the reason and changes nothing.

`query` names each element as `sysml_get_element` does, besides its own fields: `keyword` is the kind as written in SysML (`part def`; `kind` stays the type name `PartDefinition`), `startLine` and `endLine` count from 1 like the tool's lines (`range` counts from 0), and the text form prints `(part def)` and `FILE:START-END`.

```
sysml check
sysml check model/vehicle.sysml --format json
sysml check --strict
sysml apply --ops ops.json --format json
sysml validate
sysml query --name 'Engine*' --format json
sysml query --qualified-name Vehicle::engine --format json
sysml create part engine --in Vehicle --file model/vehicle.sysml --dry-run --format json
sysml create 'part def' Dispatcher --in Ops --doc 'Routes calls.' --metadata '#OperationalPerformer' --quiet
sysml create attribute id --in Standards::Nena --value NENA-i3
sysml create item std --in Ops::Dispatcher --type Standards::Nena --ref
sysml rename --qualified-name Vehicle::engine motor --dry-run --format json
sysml delete --qualified-name Vehicle::engine --dry-run --format json
sysml set --qualified-name Vehicle::engine type=Engine multiplicity=2
sysml relate satisfy --from Vehicle --to Reqs::MaxMass --dry-run
sysml tool sysml_relationship_kinds --args '{"source":"Vehicle::engine","target":"Vehicle::transmission"}' --format json
```

- `sysml tool NAME --args JSON` (or `--args-file FILE`) reaches every model tool named below, so any `sysml_*` tool in this skill has a CLI form. Pass `--format json` to get the tool output unchanged. The `sysml_ui_*` tools, `sysml_get_editor_context` and screenshots need the live editor and are MCP-only; `sysml tool NAME` refuses them with exit 2.
- Preview with `--dry-run` (`create`, `rename`, `delete`, `set`, `relate`) before you write.
- If two VS Code windows serve one folder the command fails with exit 4 and lists them; choose with `--pid PID`, `--prefer-dev` or `SYSML_SERVER_PID`. `sysml mcp status` lists the live servers.
- Scope: a `sysml.toml` marks a project. Commands and the editor use the nearest one at or above the current folder and read only the files its `[scope]` selects plus its dependencies (dependency elements are read-only). `--project DIR` (alias `--workspace`) picks the folder, `--no-project` ignores the manifest, `--library-path DIR` adds a library folder (also the `sysml.libraryPaths` setting). Do not edit `sysml.lock` by hand.
- Several projects (two or more folders with a `sysml.toml` open): each has its own model, so equal names and IDs can occur in two. A tool call acts on the project of the `project` argument (root folder, or name when only one has it), else of the files and elements it names, else the only project. When the call answers `project-ambiguous`, read the projects it lists and repeat the call with `project`; do not guess. Lists answer for every project, each result tagged, with paths below that project's root: pass such a path together with `project`. Elements cannot be moved or duplicated between projects.
- Manage a project with `sysml init --name vehicle` (add `--lib` for a library, `--from-folder` to infer the scope; it also runs the `init` of each extension that fits, for example `[physical]` for a repository with Rust, TypeScript or Python code, and `--dry-run` shows that first; `sysml physical init` does it in a project that exists; without code `--with physical` writes a table to complete, and `sysml physical init --force` fills it in later unless it was edited), `sysml add dodaf` / `sysml add lib --path ../lib --version ^1.0`, `sysml remove dodaf`, `sysml lock`, `sysml sync`, `sysml tree`, `sysml project check`. In CI use `sysml lock --locked` (or `--frozen`). Dependencies come from a path, a library folder or the bundled `dodaf` and `nasa-se` projects; there are no git, URL or registry sources.
- Logical-physical mapping: when the user keeps code and a hand-written logical model together, `sysml physical extract SRC --project DIR` generates `physical/model.sysml` (never edit it by hand; `--check` writes nothing and exits 1 if stale) and `sysml physical check` (add `--strict` to fail on warnings) reports drift: unallocated logical functions, allocations to removed symbols (errors) and untraced physical elements (warning). Do not hand-write allocations: use `sysml physical allocate LOGICAL PHYSICAL --project DIR` (qualified name, `e_` ID, a source path (module), `path::symbol` copied from the element's `@CodeRef` in `physical/model.sysml`, or a glob such as `src/engine/**` as the target; `--remove` deletes) or the tool `sysml_physical_allocate`; it edits `allocations.sysml`, the only part of the physical side that holds allocations. Configure with the `[physical]` table of `sysml.toml` (`source` sets the folder SRC defaults to). Run extract, then check, after changing code or the logical model; the tools `sysml_physical_extract`, `sysml_physical_check` and `sysml_physical_allocate` do the same without a shell. Call edges are best effort.
- `sysml export --kpar` (or `sysml export --kpar -o model.kpar --with-diagrams`) writes a KerML project archive; `sysml import model.kpar -d imported` unpacks one into a new folder (`.sysml` and `.kerml` only).
- `sysml skills -p` installs these skills into `./.claude/skills` (`--local` is the long form of `-p`, formerly `--project`; `-d DIR` for another folder, `-f` to overwrite, `-n` to preview).
- Clients without a shell use the MCP server instead: `sysml mcp` (stdio; `sysml mcp install` registers it with Claude Code; `--workspace <absolute folder>` picks a workspace). If it prints `VS Code must be open on this workspace`, ask the user to open that folder.

The sections below name the model tools; call each through `sysml tool NAME`, or directly over MCP.

## Read before you write

1. `sysml_list_files`: files, root packages, syntax errors. Fix or report files with errors first; edits to them are refused.
2. `sysml_get_element_tree` (subtree by qualified name; unnamed connect, flow, satisfy and allocate statements carry a `summary` such as `connect a to b`, and `metadata` lists the tags and annotations on an element) and `sysml_get_element` for details, relationships, file and lines (`annotations` holds the values of `@StatusInfo`, `@Rationale`, `@Issue` and other annotations that have values, text without quotation marks; `attributes` the values an element gives its attributes).
3. `sysml_validate` for syntax errors and unresolved names.
4. Requirements: `sysml_read_requirements_document` (a verification case inside a requirement is a scenario and is listed below it with its text, method and test; one elsewhere is only named under "Verified by"; the status word of a requirement stands after its kind, then its `Rationale`, `Issue`, attribute values and the files that a `dependency` links to it), `sysml_read_verification_matrix` (status `open` is a requirement whose `StatusInfo` says `open`, own or the nearest owner's, or a requirement definition without a status of which every usage is open: not covered and not a gap, counted by itself; status `no method` is a satisfied requirement with a case inside it that names no `VerificationMethod`, or with no case at all that names one: a gap; attributes declared on the requirements' definitions are extra columns; `attributes` picks and orders them; `SysML: Add NASA SE Library` adds `NasaSE::NasaRequirement` for NASA Table D-1).
5. What the user is looking at: `sysml_get_editor_context` (the diagram selection, plus `tree`, `requirements` and `text` selections, a Go to Definition counts as a text selection; `lastSurface` says which one the user used last, so "the selected X" means that one).

## Edit with tools

The Properties view in the SysML sidebar shows and edits the selected element (name, type, multiplicity, documentation, relationships; inherited features are read-only with a Redefine button); there is no tool for the panel, because `sysml_set_element_properties` edits the same fields.

Write tools: `sysml_create_element`, `sysml_delete_element`, `sysml_rename_element`, `sysml_duplicate_element`, `sysml_export_package`, `sysml_add_case_member`, `sysml_create_variation`, `sysml_set_variant`, `sysml_requirement_part`, `sysml_set_visibility`, `sysml_set_element_properties`, `sysml_create_relationship`, `sysml_set_transition`, `sysml_repair_element`, `sysml_create_requirement`, `sysml_find_replace`.

- Bulk text changes: `sysml_find_replace` previews by default (names only; `scope: documentation` or `both` is opt-in) and applies as one edit with `apply: true`. Preview first; a name clash refuses the whole replace.

- The element a tool targets is `qualifiedName` in most tools; `sysml_get_element_tree` calls it `root`, and `sysml_delete_element`, `sysml_rename_element` and a few others call it `element`. Keep those names; every one of them also accepts `qualifiedName` as an alias.
- Write a requirement for every timing, rate or quantity the input implies (`sysml_create_requirement`), preferring a TBR-flagged estimate over TBD, as the `sysml-dodaf` skill describes, and report them to the user. Model a direct exchange the input names as one relationship between those two parts; an intermediary performer (a call taker between caller and dispatcher) is allowed when the input implies one.
- Name the root package after the system being modeled (`EmergencyDispatch`, `PatientMonitor`), not `Model`; it becomes the title of generated documents.
- An activity (`action def` or `action`) does not need a `done` succession: the validator does not ask for one and no tool adds one. Add `succession` from the last action to `done` (`sysml_create_relationship`, `target: "done"`) only when the flow should show an explicit end node in a diagram.
- Requirement traceability is by model relation, not text alone: link each sub-budget requirement to the end-to-end requirement it divides with `sysml_create_relationship` kind `derivation` (or make it a `subrequirement` of it), and trace a requirement to the capability it supports with a relation (`dependency` or `satisfy`), not only a mention in its text or doc.
- `satisfy` adds a wildcard `private import Pkg::*;` of the requirement's package when that does not change how existing names resolve (later requirements of that package then need no import); otherwise it falls back to a single-element `private import Pkg::Req;` per requirement. Do not add imports by hand.
- Each tool call is one edit, saved at once to the `.sysml` files, with no approval prompt. Do not repeat an edit after a failed save; read `filesChanged`, `filesSaved`, `filesNotSaved` in the result.
- A refusal is an error with a reason and nothing changed (syntax errors in the file, library content, a kind not allowed for the owner, a duplicate name, an untrusted workspace).
- A feature a usage only inherits from its definition cannot be changed from the usage. The error names the declaring definition; use that definition's qualified name instead. A usage can instead redefine an inherited feature in its own body with `sysml_redefine_feature` (`usage`, `feature`, optional `type`, `multiplicity`, `value`): it inserts `:>> name;` into the usage and leaves the definition unchanged. `sysml_get_element` lists a usage's `inheritedFeatures`.
- Tag and annotate in the text (`#Tag part x;`, `@Annotation { attr = value; }`), or with tools on an element that already exists: `metadata` on `sysml_create_element` and `addMetadata`/`removeMetadata` on `sysml_set_element_properties` write `#Tag` and `@Annotation { attr = value; }`; `sysml_create_relationship` kinds `allocate` and `flow` (with `itemType`, `name`, `documentation`) write allocations and item flows (both, and `connection`, take `metadata` such as `[{ name: "OperationalExchange", hash: true }]`); `hash: true` writes a bare `#Tag` and takes no `values` (the call is refused if both are given), while `values` need `hash` left out or false and write an `@Annotation { attr = value; }`; `value` on `sysml_create_element` / `sysml_set_element_properties` sets an attribute value (`attribute id = "x";`); `ref: true` on `sysml_create_element` adds a ref usage citing an element.
- Requirement parts: `sysml_requirement_part` adds `require` or `assume` constraints (`expression`), a `stakeholder` that refers to an existing part usage (`partUsage`; anything else is refused) or a framed `concern`, and removes them with `op: "remove"`.
- An `assume` or `require` constraint states a checkable condition on real features of the requirement's subject (`vehicle.mass <= 1500 [kg]`), never just `true`. An interface usage is typed by the interface definition written for it (`interface link : SensorLink connect a.out to b.in;`), not left untyped.
- Occurrences and variability: `sysml_create_element` kinds `timeslice` and `snapshot` (members of an occurrence, item or part); `sysml_create_variation` creates `variation` elements with variants, adds variants, or marks an element; `sysml_set_variant` chooses a variant in a usage (`part :>> engine = engine::four;`) and never edits the definition of the variation point.
- Use cases: `sysml_create_element` kinds `use case def` and `use case`; `sysml_add_case_member` adds an `actor` or the one `subject` (`subject s : S;`, `actor a : A;`); `sysml_create_relationship` kind `include` writes `include use case i : U;` in the including use case (target a use case definition).
- Pass `diagram` to a create tool to place the new node on a diagram in the same operation.
- `sysml_create_relationship` parameters by `kind` (all values are qualified names; names the tool cannot resolve are refused with the reason):

  | kind | parameters | meaning |
  |---|---|---|
  | `connection`, `interface`, `binding` | `owner`, `source`, `target` | ends are features of `owner`; `owner` is required |
  | `specialization` | `source`, `target` | `source` is the specializing definition, `target` the one it specializes |
  | `dependency`, `subsetting`, `allocate`, `include` | `source`, `target` | `allocate`: function to the system or activity it is allocated to |
  | `satisfy` | `requirement`, `by`, optional `owner` | CLI `sysml relate satisfy --from <by> --to <requirement>` |
  | `verify` | `requirement`, `verificationCase` or `newVerificationCase` | |
  | `derivation` | `original`, `derived` (list) | |
  | `succession`, `transition` | `owner`, `source`, `target`, optional `guard`; transition also `trigger`, `effect` | `source`/`target` may be `start` or `done` |
  | `message` | `owner`, `from`, `to`, optional `name`, `itemType` | `from` and `to` are bare member names of `owner` |
  | `flow` | `owner`, `from`, `to`, optional `itemType`, `name`, `documentation` | `from` and `to` are feature paths inside `owner` |

  `connection`, `flow` and `allocate` also take `metadata`; any kind takes `diagram` to place the edge. The kind is `connection`, never `connect`.
- Specialization: make `part def Car :> Vehicle` with `sysml_create_relationship` `{ kind: "specialization", source: "M::Car", target: "M::Vehicle" }` (CLI: `sysml relate specialization --from M::Car --to M::Vehicle`); `sysml_create_element` has no parameter for it.
- Before `sysml_create_relationship` on a pair you are unsure about, `sysml_relationship_kinds { source, target }` (read-only) lists the valid kinds and the reason for each refused one.
- Unnamed statements (succession, transition, message, dependency, satisfy, derivation, connection; also for `sysml_delete_element`) are addressed by the `statement` locator and `fingerprint` from `sysml_read_diagram`.
- `sysml_delete_element` deletes from the model. `sysml_remove_from_diagram` only removes a node from a diagram.

## Diagrams

- One diagram or many: list them in `diagrams.toml` (`sysml diagrams init`, or `init --from list.json`; keys in `docs/diagram-list.md`), then `sysml diagrams build` or `sysml_build_diagrams`. Read only the `FAIL` lines. No `FAIL` means finished: no reading back, no pictures, no moving by hand.
- Each `FAIL` has one remedy: over the size limit, split by meaning (subsystem, scenario, requirement group); layout problems, set `strategy` (auto, layered, tree, two-sided, hub) on the entry, or `groups` with `sysml_layout_diagram` (stored in the diagram); nodes placed by hand, `replacePlaced`. Build once more; if it still fails, stop and report.
- Groups, nested, in `sysml_layout_diagram`: `groups: [{ id: "g1", members: ["n3", "g2"], layout: { algorithm: "row" } }, { id: "g2", members: ["n5", "n6"], layout: { algorithm: "column" } }]`. Algorithms: row, column, grid, tree, layered, columns, radial, stress.
- Up to about 20 elements and one level of the decomposition per diagram. The next level is another diagram with that element (or its definition) as `root`, so Open Inside from the node opens it; list it and check once with `sysml_ui_diagram` `openInside`. Action flows get swimlanes by default with 2 to 6 performers.
- Single steps: `sysml_list_diagrams`, `sysml_read_diagram` (`includeImage: true` for a PNG), `sysml_create_diagram` (`root`, `kind`: general, interconnection, requirements, actionFlow, stateTransition or sequence), `sysml_add_to_diagram`, `sysml_remove_from_diagram`, `sysml_layout_diagram` (`direction` down, right, left or up; its note starts with "Done" or "Not done"; `notPlaced` and `linesNotDrawn` list what is missing), `sysml_diagram_view` (hide, show, fade, pin; `swimlanes`; frame, banner, style; view state only).
- A line the user routed by hand (segment, bend, end point) is marked `byHand` in the file. A layout takes it along with its two nodes in the shape the user gave it, and draws it again, without the mark, where that shape no longer fits; the answer's `keptRoutes` and `redrawnRoutes` count both, and the build lists them as `kept-routes`. A layout of yours never sets the mark; Reset Route on the line removes it.
- Edits to an open diagram stay unsaved and undoable; a model edit never saves a layout.
- Name sub-diagrams alike (`SV-4-<Function>`). Sequence: only lifelines that send or receive. `sysml_validate` warns about diagram size: split or trim.

## Verify

Files written from outside the editor (`sed -i`, a file write) are picked up before each tool call; a file that is open with unsaved editor text and was also changed on disk is a conflict, and the tool refuses it and changes nothing.

After writing text: `sysml fmt` (one layout, comments and IDs kept; `--check` only lists), then `sysml check`. After changing diagrams: `sysml diagram check [PATHS...]` (or the tool `sysml_diagram_check`) lists stale references, stale routes, crossings and overlaps. After a tool edit: `sysml check` (or `sysml_validate`), then `sysml_get_element` (or `sysml_read_diagram`) on the changed element and check name, type, multiplicity and the `filesChanged` list. Report what you read, not what you assumed.

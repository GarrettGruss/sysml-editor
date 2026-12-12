---
name: sysml-modeling
description: Read and edit a SysML v2 model and its diagrams through the SysML Editor MCP tools (sysml_*). Use when the user asks to inspect, create, change or verify SysML elements, relationships, requirements or .sysmld diagrams in a workspace open in VS Code.
---

# SysML modeling with the SysML Editor tools

## Alpha software: report what you find

The SysML Editor is in alpha. Expect gaps: SysML constructs it does not parse or draw, layouts that read badly, tools that refuse or return less than you need. Do not silently work around a deficiency. When you notice one, report it to the user in your final answer. File a GitHub issue on https://github.com/GarrettGruss/sysml-editor only if the user asks you to; never file one on your own. If the user asks:

1. Search first (`gh issue list --repo GarrettGruss/sysml-editor --search "<words>"`); add a comment to a matching issue instead of opening a duplicate.
2. Tell the user what you plan to file, since an issue is public.
3. Title it `fix(<area>): …` or `feat(<area>): …`. In the body give the editor version, the current behavior, the expected behavior, and a minimal example: a small `.sysml` file and, for diagrams, the `.sysmld` file, plus the steps to see it.
4. File with `gh issue create --repo GarrettGruss/sysml-editor`, then give the user the issue link and carry on with the task.

## CLI first, MCP for the live session

Read and edit the model with the `sysml` command line (the release binary, installed with the installer; there is no npm package). It costs fewer tokens than the MCP tool schemas and works in a shell, in CI and in scripts. Each call goes to the running VS Code server of the workspace when there is one, so it sees unsaved edits; otherwise it runs on the files on disk. `sysml mcp status` says which case applies. With no live server (the default `sysml.core` = `typescript` publishes none, even with the editor open), CLI edits are written to the files on disk and the open editor reloads them; they do not go through the editor. The CLI reaches the live editor only with `sysml.core` set to `rust` in the VS Code settings (check `sysml mcp status`), and anything that needs the editor (DoDAF document generation with images) must go through MCP when it is `typescript`. Learn a command from `sysml <command> -h`, which ends with examples. The `create` verb also takes `--doc TEXT`, `--metadata SPEC` (repeatable: `#Name`, `Pkg::Name` or `Name` tags; `Name:key=value;key=value` annotates, values typed like `--value`, a "double-quoted" value is text and may hold `;`), `--value VALUE` (an attribute: true/false or an exactly written number is typed, anything else is text), `--value-raw TEXT` (source text such as `10 [kg]` or an enum literal) and `--ref` (a ref usage). `--quiet` prints only the qualified name of the element that create, rename, delete, set or relate edited (nothing for other commands), for scripts. Add `--format json` to get data back; a refusal exits 1 with the reason and changes nothing.

```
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
- `sysml skills -p` installs these skills into `./.claude/skills` (`-d DIR` for another folder, `-f` to overwrite, `-n` to preview).
- Clients without a shell use the MCP server instead: `sysml mcp` (stdio; `sysml mcp install` registers it with Claude Code; `--workspace <absolute folder>` picks a workspace). If it prints `VS Code must be open on this workspace`, ask the user to open that folder.

The sections below name the model tools; call each through `sysml tool NAME`, or directly over MCP.

## Read before you write

1. `sysml_list_files`: files, root packages, syntax errors. Fix or report files with errors first; edits to them are refused.
2. `sysml_get_element_tree` (subtree by qualified name; unnamed connect, flow, satisfy and allocate statements carry a `summary` such as `connect a to b`, and `metadata` lists the tags and annotations on an element) and `sysml_get_element` for details, relationships, file and lines.
3. `sysml_validate` for syntax errors and unresolved names.
4. Requirements: `sysml_read_requirements_document`, `sysml_read_verification_matrix` (attributes declared on the requirements' definitions are extra columns; `attributes` picks and orders them; `SysML: Add NASA SE Library` adds `NasaSE::NasaRequirement` for NASA Table D-1).
5. What the user is looking at: `sysml_get_editor_context` (the diagram selection, plus `tree`, `requirements` and `text` selections; `lastSurface` says which one the user used last, so "the selected X" means that one).

## Edit the model

The Properties view in the SysML sidebar shows and edits the selected element (name, type, multiplicity, documentation, relationships; inherited features are read-only with a Redefine button); there is no tool for the panel, because `sysml_set_element_properties` edits the same fields.

Write tools: `sysml_create_element`, `sysml_delete_element`, `sysml_rename_element`, `sysml_duplicate_element`, `sysml_export_package`, `sysml_add_case_member`, `sysml_create_variation`, `sysml_set_variant`, `sysml_requirement_part`, `sysml_set_visibility`, `sysml_set_element_properties`, `sysml_create_relationship`, `sysml_set_transition`, `sysml_repair_element`, `sysml_create_requirement`, `sysml_find_replace`.

- Bulk text changes: `sysml_find_replace` previews by default (names only; `scope: documentation` or `both` is opt-in) and applies as one edit with `apply: true`. Preview first; a name clash refuses the whole replace.

- The element a tool targets is `qualifiedName` in most tools; `sysml_get_element_tree` calls it `root`, and `sysml_delete_element`, `sysml_rename_element` and a few others call it `element`. Keep those names; every one of them also accepts `qualifiedName` as an alias.
- Write a requirement for every timing, rate or quantity the input implies (`sysml_create_requirement`), preferring a TBR-flagged estimate over TBD, as the `sysml-dodaf` skill describes, and report them to the user. Model a direct exchange the input names as one relationship between those two parts; an intermediary performer (a call taker between caller and dispatcher) is allowed when the input implies one.
- Name the root package after the system being modeled (`EmergencyDispatch`, `PatientMonitor`), not `Model`; it becomes the title of generated documents.
- An activity (`action def` or `action`) does not need a `done` succession: the validator does not ask for one and no tool adds one. Add `succession` from the last action to `done` (`sysml_create_relationship`, `target: "done"`) only when the flow should show an explicit end node in a diagram.
- Requirement traceability is by model relation, not text alone: link each sub-budget requirement to the end-to-end requirement it divides with `sysml_create_relationship` kind `derivation` (or make it a `subrequirement` of it), and trace a requirement to the capability it supports with a relation (`dependency` or `satisfy`), not only a mention in its text or doc.
- `satisfy` adds a wildcard `private import Pkg::*;` of the requirement's package when that does not change how existing names resolve (later requirements of that package then need no import); otherwise it falls back to a single-element `private import Pkg::Req;` per requirement. Do not add imports by hand.
- Each call is one edit, saved at once to the `.sysml` files, with no approval prompt. Do not repeat an edit after a failed save; read `filesChanged`, `filesSaved`, `filesNotSaved` in the result.
- A refusal is an error with a reason and nothing changed (syntax errors in the file, library content, a kind not allowed for the owner, a duplicate name, an untrusted workspace).
- A feature a usage only inherits from its definition cannot be changed from the usage. The error names the declaring definition; use that definition's qualified name instead. A usage can instead redefine an inherited feature in its own body with `sysml_redefine_feature` (`usage`, `feature`, optional `type`, `multiplicity`, `value`): it inserts `:>> name;` into the usage and leaves the definition unchanged. `sysml_get_element` lists a usage's `inheritedFeatures`.
- Tag and annotate with tools, not file edits: `metadata` on `sysml_create_element` and `addMetadata`/`removeMetadata` on `sysml_set_element_properties` write `#Tag` and `@Annotation { attr = value; }`; `sysml_create_relationship` kinds `allocate` and `flow` (with `itemType`, `name`, `documentation`) write allocations and item flows (both, and `connection`, take `metadata` such as `[{ name: "OperationalExchange", hash: true }]`); `hash: true` writes a bare `#Tag` and takes no `values` (the call is refused if both are given), while `values` need `hash` left out or false and write an `@Annotation { attr = value; }`; `value` on `sysml_create_element` / `sysml_set_element_properties` sets an attribute value (`attribute id = "x";`); `ref: true` on `sysml_create_element` adds a ref usage citing an element.
- Requirement parts: `sysml_requirement_part` adds `require` or `assume` constraints (`expression`), a `stakeholder` that refers to an existing part usage (`partUsage`; anything else is refused) or a framed `concern`, and removes them with `op: "remove"`.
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

- `sysml_list_diagrams`, `sysml_read_diagram` (add `includeImage: true` for a PNG), `sysml_create_diagram` (kinds: general, interconnection, requirements, actionFlow, stateTransition, sequence), `sysml_add_to_diagram`, `sysml_remove_from_diagram`, `sysml_layout_diagram` (optional `direction`: `down` or `right`), `sysml_diagram_view` (hide, show, fade, pin nodes; icons; inherited members; expose a package, optionally recursive; frame, banner and node style; view state only).
- Diagram edits to an open diagram stay unsaved and undoable; a model edit never saves a diagram's layout.
- Keep each diagram to about 20 elements. Split a complex view into sub-diagrams (per subsystem, per operational activity, per scenario) and name them consistently, e.g. `SV-4-<Function>`.
- In a sequence diagram include only lifelines that send or receive a message.
- A requirements diagram with many `satisfy` edges can exceed 20 elements: make one diagram per satisfying subsystem or per requirement group, each showing its requirements, the satisfiers and the edges between them.
- After creating diagrams, run `sysml_validate` and act on any diagram-size warning (over 20 elements, oversized layout, idle lifelines) by splitting or trimming.

## Verify

After every edit: `sysml_validate`, then `sysml_get_element` (or `sysml_read_diagram`) on the changed element and check name, type, multiplicity and the `filesChanged` list. Report what you read, not what you assumed.

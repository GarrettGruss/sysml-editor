---
name: sysml-dodaf
description: Produce a DoDAF 2.02 architecture description (17 core views) from a SysML v2 model with the SysML Editor tool sysml_dodaf_generate. Use when the user asks for DoDAF views, an architecture description document, or to tag a model for DoDAF.
---

# DoDAF documents from a SysML v2 model

## Alpha software: report what you find

The SysML Editor is in alpha. Expect gaps: SysML constructs it does not parse or draw, layouts that read badly, tools that refuse or return less than you need. Do not silently work around a deficiency. When you notice one, report it to the user in your final answer. File a GitHub issue on https://github.com/GarrettGruss/sysml-editor only if the user asks you to; never file one on your own. If the user asks:

1. Search first (`gh issue list --repo GarrettGruss/sysml-editor --search "<words>"`); add a comment to a matching issue instead of opening a duplicate.
2. Tell the user what you plan to file, since an issue is public.
3. Title it `fix(<area>): …` or `feat(<area>): …`. In the body give the editor version, the current behavior, the expected behavior, and a minimal example: a small `.sysml` file and, for diagrams, the `.sysmld` file, plus the steps to see it.
4. File with `gh issue create --repo GarrettGruss/sysml-editor`, then give the user the issue link and carry on with the task.

Read and edit the model with the `sysml` command line, as the `sysml-modeling` skill teaches (it lists the `sysml_create_relationship` parameters per kind). Rarely needed detail is in the `sysml-dodaf-reference` skill (`sysml_guide` topic). `sysml_dodaf_generate` is a model tool, so run it with `sysml tool sysml_dodaf_generate --args '{"root":"<package>","plan":true}' --format json` (or over MCP). `sysml_ui_command` needs the live VS Code session and is MCP-only.

## The idea

The generator never guesses. It picks elements only by metadata annotations from the DoDAF library (`DoDAF.sysml`) and reports what is missing. Tag first, plan, fill the gaps, then generate.

## Steps

1. **Library.** Call `sysml_dodaf_generate` with `addLibrary: true` (never overwrites; or ask the user to run `SysML: Add DoDAF Library`). No tool adds an import: the first DoDAF tag you add writes `private import DoDAF::*;` automatically. Check with `sysml_get_element` on the package or `sysml_validate` (an unresolved `DoDAF::` name means it is missing).
2. **Tag.** Annotate elements, for example `#OperationalPerformer part dispatcher;`, `#OperationalActivity action HandleIncident { ... }`, `#System part callSystem : CallSystem;`. Put `@ArchitectureDescription { purpose = "..."; scope = "..."; dateModified = "YYYY-MM-DD"; }` (AV-1 shows `dateModified`; leave it out and the field is empty) in the root package and `@Vision { text = "..."; }` in each `#Capability`. Use `sysml_create_element`, `sysml_set_element_properties` (documentation) and `sysml_create_relationship` (`connection`, `message`, `succession`). Give every tagged element a `doc`.
   - Tag and relate with the tools, never by hand-editing `.sysml`: `metadata` on `sysml_create_element` (`[{ name: "Capability", hash: true }]`) or `addMetadata` on `sysml_set_element_properties`; `sysml_create_relationship` kinds `allocate`, `flow`, `message`, `connection`. Tag a definition once (usages typed by it count). Avoid SysML keywords as names; use `ScalarValues::String` etc. for attribute types. More in the reference, "Tagging details".
   - Messages and flows (OV-6c, SV-10c, SV-1, SV-2): own each `message` by a part that is, or contains, a tagged performer or system; put `flow`/`connection` statements in the part that owns both ends; create messages one at a time, in order; a flow and a message in one owner cannot share a name. Details: `sysml_guide` topic `sysml-dodaf-reference`, section "Messages, flows and connections".
   - Give every usage a `doc`. Put the systems or performers in one `part def` container that owns their `connection`, `flow` and `message` statements, and declare one `part` typed by it. Details: reference, section "Containers and documentation".
   - SV-4: link functions with a package-level `flow`, and allocate each function to its system. StdV-1: a `#Standard` item def cited by a `ref item` owned by a part def or part (never a package). Details: reference, section "SV-4, StdV-1 and the `ref item` citation".
   - Derive a measurable `requirement` (time, rate or quantity, e.g. a dispatch within 30 seconds) from every timing, throughput or count the input implies, and model each direct exchange the input names between two parties as one `connection`, `flow` or `message` between them, not through an intermediary. Put measurable needs from the source in `requirement` elements (`sysml_create_requirement`) linked with `sysml_create_relationship` `kind: "satisfy"` to the system that meets them; keep `@Vision` for capability intent. CV-2 capability hierarchy uses `:>`.
   - Tag per view: AV-1 `@ArchitectureDescription`; CV-1/CV-2 `@Capability`; OV-1/OV-2/OV-6c `@OperationalPerformer`; OV-4 `@Organization`; OV-5a/OV-5b `@OperationalActivity`; SV-1/SV-2/SV-10c `@System`; SV-4 `@SystemFunction`; SV-5a `allocate <function> to <activity>;`; StdV-1 `@Standard`; DIV-2 `item def` with typed attributes. The reference has the full rules for each.
3. **Plan.** Call `sysml_dodaf_generate` with `{ "root": "<package>", "plan": true }` (writes nothing). Read `missing`, `gaps`, each view's `status` and `notes`. Details: reference, "Plan step in full".
4. **Fill the gaps.** Tag or document what is missing, or tell the user a view is intentionally empty; plan again. Do not invent content to silence a gap; ask the user. SV views need at least two systems joined by `connection` with flows and messages; decomposing the named system into the subsystems its functions imply is normal modelling, but organizations, standards, numbers, requirements and values the input does not imply are not. Details: reference, "Gap handling in full".
5. **Generate.** Call `sysml_dodaf_generate` without `plan` (options `folder`, `views`, `format`, `overwrite`, `refresh`). It writes `docs/dodaf/<Root>.md`, images and `<Root>-<VIEW>.sysmld` diagrams; a file it did not write makes the call fail unless `overwrite: true`, which you set only when the user agrees. Details: reference, "Generate step in full".
6. **Review.** Read the document and `sysml_read_diagram` for the diagrams. Check skipped or empty views, image notes such as "image not exported", and that tables say what the user meant. Report remaining gaps to the user.

## Rules

- The tool is refused in an untrusted workspace (`plan: true` still works). Tell the user to trust the workspace; do not look for a way around it.
- Keep each view's diagram to about 20 elements. Split a complex view into sub-diagrams (per subsystem, per operational activity, per scenario) named consistently, e.g. `SV-4-<Function>`; sequence diagrams show only lifelines that send or receive a message. After creating diagrams, run `sysml_validate` and act on diagram-size warnings.
- Folder paths are workspace-relative. Do not point `folder` at a directory holding files you want to keep: files the tool wrote are replaced and others are refused without `overwrite: true`.
- Report editor deficiencies you hit (a view that cannot be drawn, a wrong table) to the user; file an issue only if they ask, as described above.

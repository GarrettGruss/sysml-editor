---
name: sysml-dodaf
description: Produce a DoDAF 2.02 architecture description (17 core views) from a SysML v2 model with the SysML Editor tool sysml_dodaf_generate. Use when the user asks for DoDAF views, an architecture description document, or to tag a model for DoDAF.
---

# DoDAF documents from a SysML v2 model

## Alpha software: report what you find

The SysML Editor is in alpha. Expect gaps: SysML constructs it does not parse or draw, layouts that read badly, tools that refuse or return less than you need. Do not silently work around a deficiency. When you notice one, tell the user. Only when the user or your task allows it, raise it as a GitHub issue on https://github.com/GarrettGruss/sysml-editor; never file one on your own, and if the task says not to, only list the deficiencies in your report:

1. Search first (`gh issue list --repo GarrettGruss/sysml-editor --search "<words>"`); add a comment to a matching issue instead of opening a duplicate.
2. Tell the user what you plan to file and get their go-ahead, since an issue is public.
3. Title it `fix(<area>): …` or `feat(<area>): …`. In the body give the editor version, the current behavior, the expected behavior, and a minimal example: a small `.sysml` file and, for diagrams, the `.sysmld` file, plus the steps to see it.
4. File with `gh issue create --repo GarrettGruss/sysml-editor`, then give the user the issue link and carry on with the task.

The tools only work while VS Code is open on the workspace with the SysML Editor extension. For modeling edits use the `sysml-modeling` skill.

## The idea

The generator never guesses. It picks elements only by metadata annotations from the DoDAF library (`DoDAF.sysml`) and reports what is missing. Tag first, plan, fill the gaps, then generate.

## Steps

1. **Library.** Call `sysml_dodaf_generate` with `addLibrary: true` (or ask the user to run `SysML: Add DoDAF Library`, command id `sysml.dodaf.addLibrary`) (copies `DoDAF.sysml` into the workspace; it never overwrites). Import it in your architecture package: `private import DoDAF::*;`.
2. **Tag.** Annotate elements, for example `#OperationalPerformer part dispatcher;`, `#OperationalActivity action HandleIncident { ... }`, `#System part callSystem : CallSystem;`. Put `@ArchitectureDescription { purpose = "..."; scope = "..."; dateModified = "YYYY-MM-DD"; }` (AV-1 shows `dateModified`; leave it out and the field is empty) in the root package and `@Vision { text = "..."; }` in each `#Capability`. Use `sysml_create_element`, `sysml_set_element_properties` (documentation) and `sysml_create_relationship` (`connect`, `message`, `succession`). Give every tagged element a `doc`.
   - Tag and relate with the tools, never by hand-editing `.sysml`: `metadata` on `sysml_create_element` (`[{ name: "Capability", hash: true }, { name: "Vision", values: { text: "..." } }]`) and `addMetadata` / `removeMetadata` on `sysml_set_element_properties` write `#Tag` and `@Annotation { attr = value; }`; `ref: true` on `sysml_create_element` adds a `ref item std : Standard;` usage; `sysml_create_relationship` with `kind: "allocate"` (`source`, `target`) and `kind: "flow"` (`owner`, `from`, `to`, `itemType`, `name`, `documentation`) writes `allocate a to b;` and `flow n of T from a to b { doc ... }`. Example: `sysml_create_element { owner: "M::Ops", kind: "part def", name: "Dispatcher", metadata: [{ name: "OperationalPerformer", hash: true }], documentation: "..." }`.
   - Tag definitions or usages: a usage typed by a tagged definition counts as tagged (tag the definition once); tag a usage only for a one-off. `sysml_get_element` lists an element's `metadata` (its tags). Tagged container actions do not cause gaps. To change an element's kind, `sysml_repair_element` `replace` refuses: delete and recreate it with the right kind and tags.
   - Messages (OV-6c, SV-10c): the `message` must be owned by a part that is, or contains, a tagged performer/system (or the root package); create it with `sysml_create_relationship` `kind: "message"` and `owner` set to that part. Put `flow`/`connect` statements in the part that owns both ends. SV-1 draws only `connect` statements and interfaces between the systems; without any it has no edges and looks like SV-2, so add them. OV-1 shows the `connect` statements between performers; SV-2 needs `flow` statements between the systems (connects alone, as in SV-1, give it no exchanges). Create messages one at a time (sequentially, never in parallel tool calls): message order is the event order, and parallel calls do not keep it.
   - `metadata` on `sysml_create_relationship` (`kind` flow, allocate or connection) tags the new statement in the same call (`#OperationalExchange`); `value` on `sysml_create_element` / `sysml_set_element_properties` sets an attribute value such as a standard's `id` (pass the text without quotes).
   - CV-2: relate capabilities with `:>` (a parent capability), e.g. `part def Child :> Parent`, so the view shows a hierarchy; the diagram shows only the capabilities.
   - SV-4: link functions with a package-level `flow` between the functions (`sysml_create_relationship` `kind: "flow"`), not a succession; allocate each function to its system (`allocate <function> to <system>;`, the system being a tagged part or part def), and it is drawn inside that system. StdV-1: a `#Standard` item def cited by `ref item x : Def` counts as cited, and its `id` counts.
   - Capture measurable needs from the source (for example "dispatch within N seconds of call answer") as `requirement def` / `requirement` elements (`sysml_create_requirement`) and link each with `sysml_create_relationship` `kind: "satisfy"` to the performer, system or function that meets it. Keep `@Vision` for capability intent only; a quantified need belongs in a requirement so it is traceable.
   - AV-1 package doc plus `@ArchitectureDescription`; CV-1 and CV-2 `@Capability`; OV-1, OV-2, OV-6c `@OperationalPerformer` (OV-2 flows `@OperationalExchange`); OV-4 `@Organization` (list the performers an organization contains by nesting parts in it, e.g. `#Organization part def Psap { part callTaker : CallTaker; }`; parts typed by a tagged performer and nested organizations appear under it, otherwise organizations are a flat list; give each nested usage a `doc` too, or OV-4 reports a gap for it); OV-5a and OV-5b `@OperationalActivity`; SV-1, SV-2, SV-10c `@System`; SV-4 `@SystemFunction`; SV-5a `allocate <function> to <activity>;` (direction: function to activity, never activity to function; the SV-5a section also includes requirements traceability, so link requirements with `satisfy`; a container activity or function is left out of the matrix when its children are listed); StdV-1 `@Standard` cited by a `ref`; DIV-2 `item def` with typed attributes.
   - Optional `@OV1Graphic { path = "art/ov1.png"; }` links your own OV-1 picture instead of a drawing.
3. **Plan.** Call `sysml_dodaf_generate` with `{ "root": "<package>", "plan": true }`. It writes nothing. Read `missing` (annotation definitions no element uses, per view) and `gaps` (model problems such as an element without documentation, an activity not allocated to a function), and the per-view `status`.
4. **Fill the gaps.** Tag or document what is missing, or tell the user a view is intentionally empty. Plan again until the lists are acceptable. Do not invent content to silence a gap; ask the user.
5. **Generate.** Call it without `plan` (optionally `folder`, `views`, `format` svg or png, `overwrite`). It writes `<folder>/<Root>.md` (default `docs/dodaf`) and images in `<folder>/images/`, and creates diagram files beside the root's source named `<Root>-<VIEW>.sysmld`. An existing `.sysmld` is never rewritten, so a hand-arranged diagram is kept; a document and images the tool wrote earlier (marked `<!-- generated by sysml_dodaf_generate -->`) are replaced, but any other existing file in the folder makes the call fail unless you pass `overwrite: true`, which you should set only when the user agrees.
6. **Review.** Read the document and `sysml_read_diagram` for the diagrams. Check skipped or empty views, image notes such as "image not exported", and that tables say what the user meant. Report remaining gaps to the user.

## Rules

- The tool is refused in an untrusted workspace (`plan: true` still works). Tell the user to trust the workspace; do not look for a way around it.
- Keep each view's diagram to about 20 elements. Split a complex view into sub-diagrams (per subsystem, per operational activity, per scenario) named consistently, e.g. `SV-4-<Function>`; sequence diagrams show only lifelines that send or receive a message. After creating diagrams, run `sysml_validate` and act on diagram-size warnings.
- Folder paths are workspace-relative. Do not point `folder` at a directory holding files you want to keep: files the tool wrote are replaced and others are refused without `overwrite: true`.
- Report editor deficiencies you hit (a view that cannot be drawn, a wrong table) as issues, as described above.

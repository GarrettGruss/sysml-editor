---
name: sysml-dodaf-reference
description: Detail for the sysml-dodaf skill, read only when needed - messages and flows (OV-6c, SV-1, SV-2, SV-10c), part def containers, SV-4 and StdV-1 special cases, ref item citations, and the per-view tag list. Use after sysml-dodaf when a plan reports a gap you cannot resolve from its rules.
---

# DoDAF reference detail

Companion to the `sysml-dodaf` skill; the same rules apply. The sections after the cheat-sheet are moved out of the main skill unchanged, except that the relationship kind `connection` is written `connection`; where they say "with the tools", the same statement can be written as text.

## DoDAF tag patterns in text (cheat-sheet)

The tags are metadata definitions of the DoDAF library package (`DoDAF.sysml`; add it with `sysml tool sysml_dodaf_generate --args '{"addLibrary":true}'`). Put `private import DoDAF::*;` in the package that uses them (the tools add it themselves; in text you write it). `#Tag` before a declaration tags it; `@Tag { attr = value; }` tags it with values. Write `doc /* ... */` in every tagged element. Names are examples. Run `sysml check --dodaf` after writing.

```sysml
package EmergencyDispatch {
  private import DoDAF::*;
  private import ScalarValues::*;
  doc /* Emergency call handling and dispatch. */
  @ArchitectureDescription { purpose = "Describe call handling"; scope = "One PSAP"; dateModified = "2026-12-01"; }   // AV-1

  #Capability part def CallHandling { doc /* Answer and route calls. */ @Vision { text = "Every call is answered"; } }   // CV-1
  #Capability part def Dispatching :> CallHandling { doc /* Send responders. */ @Vision { text = "Responders leave fast"; } }  // CV-2: :> is the hierarchy

  #OperationalPerformer part def Caller { doc /* Reports an incident. */ }                          // OV-1, OV-2, OV-6c
  #OperationalPerformer part def CallTaker { doc /* Takes the call. */ }
  #Organization part def Psap { doc /* The call centre. */ part callTaker : CallTaker { doc /* Staff. */ } }   // OV-4

  #OperationalActivity action def HandleIncident {                                                    // OV-5a, OV-5b: tag the container
    doc /* Handle one incident. */
    action answer { doc /* Answer. */ }
    action dispatch { doc /* Dispatch. */ }
    first answer then dispatch;
    flow of Incident from answer to dispatch;
  }
  item def Incident { doc /* Incident data. */ attribute location : String; }                        // DIV-2: item def with typed attributes

  part def Exchanges {                                                                                // owns the connections, flows, messages
    doc /* Exchanges between the performers. */
    part caller : Caller { doc /* A caller. */ }
    part taker : CallTaker { doc /* A call taker. */ }
    connect caller to taker;
    #OperationalExchange flow callData of Incident from caller to taker { doc /* The call. */ }      // OV-2 flow
    message reportCall of Incident from caller to taker;                                                // OV-6c
  }
  part exchanges : Exchanges { doc /* The exchanges. */ }

  #System part def CallSystem { doc /* Receives calls. */ ref item std : NenaStd; }                  // SV-1, SV-2, SV-10c; StdV-1 citation
  #System part def DispatchSystem { doc /* Assigns units. */ }
  part def Systems {                                                                                  // owns the systems' connect, flow, message
    doc /* The systems and their interfaces. */
    part calls : CallSystem { doc /* Call intake. */ }
    part dispatch : DispatchSystem { doc /* Dispatch. */ }
    connect calls to dispatch;                                                                        // SV-1
    flow incidentFlow of Incident from calls to dispatch { doc /* Incident data. */ }                 // SV-2
    message dispatchIncident of Incident from calls to dispatch;                                           // SV-10c
  }
  part systems : Systems { doc /* The systems. */ }
  #SystemFunction action def Route { doc /* Route a call. */ }                                       // SV-4
  #SystemFunction action def Assign { doc /* Assign a unit. */ }
  flow routed of Incident from Route to Assign;                                                       // SV-4: package-level flow
  #Standard item def NenaStd { doc /* NENA i3. */ attribute id = "NENA-i3"; }                         // StdV-1
  allocate Route to CallSystem;                                                                       // SV-4: function to its system
  allocate Assign to DispatchSystem;
  allocate Route to HandleIncident;                                                                   // SV-5a: function to activity
  allocate Assign to HandleIncident;
}
```

Derivation (a requirement derived from another) is a standard-library tag, not a DoDAF one: import `RequirementDerivation::*` next to `DoDAF::*` and write the `#derivation` connection with one `#original` end and one or more `#derive` ends. The generator resolves it like a DoDAF tag, so it is not an AV-2 gap.

```sysml
package EmergencyDispatch {
  private import DoDAF::*;
  private import RequirementDerivation::*;
  #derivation connection {
    end #original ::> DispatchLatency;      // the source requirement
    end #derive ::> SelectLatency;          // a requirement derived from it
    end #derive ::> OrderDeliveryLatency;
  }
}
```

Notes: a usage typed by a tagged definition counts as tagged. SV-1 needs `connect` between systems and SV-2 needs `flow` between them, inside one `part def` container that a `part` is typed by. Each requirement is `requirement <'REQ-1'> Name { doc /* shall ... (TBR) */ }` linked with `satisfy Name by CallSystem;` and `derivation`/`dependency` statements. A `ref item` goes in a part def or part, never a package. Avoid SysML keywords as names.

## Messages, flows and connections (OV-6c, SV-1, SV-2, SV-10c)

Messages (OV-6c, SV-10c): the `message` must be owned by a part that is, or contains, a tagged performer/system (or the root package); create it with `sysml_create_relationship` `kind: "message"` and `owner` set to that part. Put `flow`/`connection` statements in the part that owns both ends. SV-1 draws only `connection` statements and interfaces between the systems; without any it has no edges and looks like SV-2, so add them. OV-1 shows the `connection` statements between performers; SV-2 needs `flow` statements between the systems (connects alone, as in SV-1, give it no exchanges). Create messages one at a time (sequentially, never in parallel tool calls): message order is the event order, and parallel calls do not keep it. A flow and a message in one owner cannot share a name (SysML names are unique per owner): give them different names: the flow a noun (`callData`), the message the event as a verb phrase (`reportIncident`); never a `Msg` or `Message` suffix (sequence diagrams label the message with its exact name plus ` : PayloadType`). SV-1 generates a second diagram, `SV-1-Structure`, and system specialisations (`part def X :> Y`) appear there. For a meaningful SV-1 structure, declare a system specialisation (for example `part def DispatchSystem :> EmergencySystem`) so the diagram has hierarchy to show. The generated views list has its own image entry for `SV-1-Structure`, and the document gives it a heading and caption. Standard citations (`ref item`) are left out of SV-1 and SV-2. In OV-2 a pair of performers that has a flow is drawn with the flow arrows only; its `connection` line is left out (it stays in the model, SV-1 and the tables), and a pair with a connect and no flow keeps the line. SV-2 draws flows only.

## Containers and documentation

Give every definition a `doc`. A usage without its own `doc` falls back to the doc of the definition that types it (AV-2, CV-1, OV-4, OV-5a), so the plan flags only usages with no doc of their own and none from a definition. Put the systems or performers in one `part def` container (for example `part def DispatchSystems { part a : A; part b : B; connect a to b; flow ...; message ...; }`) and declare one `part` typed by it. That container owns the `connection`, `flow` and `message` statements for OV-1, OV-2, OV-6c, SV-1, SV-2 and SV-10c. Systems that are parts of an untyped usage get no SV-1 composition edges (the plan reports a gap). SV-10c shows only the systems that exchange messages; a system that has flows but no `message` is left out (the plan notes it). AV-1 shows Viewpoint and Date created only when `@ArchitectureDescription` sets `viewpointName` and `dateCreated`.

## SV-4, StdV-1 and the `ref item` citation

SV-4: link functions with a package-level `flow` between the functions (`sysml_create_relationship` `kind: "flow"`), not a succession; allocate each function to its system (`allocate <function> to <system>;`, the system being a tagged part or part def), and it is drawn inside that system. StdV-1: a `#Standard` item def cited by `ref item x : Def` counts as cited, and its `id` counts. The `ref item` must be owned by the citing definition or usage (a `part def` or `part`), never by a package: `sysml_create_element` with `ref: true` on a package owner fails with "A ref usage can only be added to a definition or a usage". Example: `sysml_create_element { owner: "M::Systems::CallSystem", kind: "item", ref: true, name: "nena", type: "M::Standards::Nena" }` (`CallSystem` is a `part def`).

## Tags per view

AV-1 package doc plus `@ArchitectureDescription`; CV-1 and CV-2 `@Capability`; OV-1, OV-2, OV-6c `@OperationalPerformer` (OV-2 flows `@OperationalExchange`); OV-4 `@Organization` (nested usages show as `usage : Type`; list the performers an organization contains by nesting parts in it, e.g. `#Organization part def Psap { part callTaker : CallTaker; }`; parts typed by a tagged performer and nested organizations appear under it, otherwise organizations are a flat list; give each nested usage a `doc` too, or OV-4 reports a gap for it); OV-5a and OV-5b `@OperationalActivity` (tag the container activity, the top `action def` or `action`: OV-5a lists it with every action nested in it, tagged or not, and OV-5b draws one diagram per outermost action that holds a tagged action, so the steps need no tag; tagging only a step still draws the diagram of its outermost action, but OV-5a then lists the steps as separate trees without the container; OV-5b draws each diagram from the outermost action's child actions and their successions and flows, so give each activity steps: a parent `action def` with child `action`s joined by `first a then b;` and `flow of Item from a to b;`; an activity with no steps is reported as an OV-5b gap and no diagram is drawn; OV-5a and SV-5a list the tagged action def, with a usage's own name in parentheses; an `allocate <function> to <container>.<step>;` to an untagged step of a tagged container is listed in SV-5a as that step (the container is then left out), but an allocate target that is untagged and not inside a tagged activity is an SV-5a gap: tag it `#OperationalActivity`; AV-2 rows are sorted alphabetically by name; AV-2 leaves out untagged part defs that only own connects, flows and messages, and untagged flows everywhere; tagged `@OperationalExchange` flows are listed; flows whose name differs from their item show `name : Item` labels in OV-2 and SV-2); SV-1, SV-2, SV-10c `@System`; SV-4 `@SystemFunction`; SV-5a `allocate <function> to <activity>;` (a function allocated both to a system for SV-4 and to an activity for SV-5a needs two `allocate` calls, one for each target) (direction: function to activity, never activity to function; the SV-5a section also includes requirements traceability, so link requirements with `satisfy`, and give each requirement an id with a short name (`requirement <'REQ-1'> AnswerWithinTenSeconds { ... }`) or `attribute id = "REQ-1";`, which fills the Id column; a container activity or function is left out of the matrix when its children are listed; rule: SV-5a reports every activity step that is not the target of an `allocate` from a system function as a gap); StdV-1 `@Standard` cited by a `ref`; DIV-2 `item def` with typed attributes.

Optional `@OV1Graphic { path = "art/ov1.png"; }` links your own OV-1 picture instead of a drawing.

## Tagging details

Tag and relate in the text (see the cheat-sheet above), or with the tools on an element that already exists: `metadata` on `sysml_create_element` (`[{ name: "Capability", hash: true }, { name: "Vision", values: { text: "..." } }]`) and `addMetadata` / `removeMetadata` on `sysml_set_element_properties` write `#Tag` and `@Annotation { attr = value; }`; `ref: true` on `sysml_create_element` adds a `ref item std : Standard;` usage; `sysml_create_relationship` with `kind: "allocate"` (`source`, `target`) and `kind: "flow"` (`owner`, `from`, `to`, `itemType`, `name`, `documentation`) writes `allocate a to b;` and `flow n of T from a to b { doc ... }`. Example: `sysml_create_element { owner: "M::Ops", kind: "part def", name: "Dispatcher", metadata: [{ name: "OperationalPerformer", hash: true }], documentation: "..." }`.

Tag definitions or usages: a usage typed by a tagged definition counts as tagged (tag the definition once); tag a usage only for a one-off. `sysml_get_element` lists an element's `metadata` (its tags). Tagged container actions do not cause gaps. To change an element's kind, `sysml_repair_element` `replace` refuses: delete and recreate it with the right kind and tags.

Attribute types may be `ScalarValues::String`, `ScalarValues::Integer` and so on (DIV-2 attributes need a type).

Avoid SysML keywords as usage names (for example `assign`, `send`, `accept`, `start`, `done`): a keyword-named usage is written with a quoted name (`'assign'`) and is awkward to refer to; choose another name.

`metadata` on `sysml_create_relationship` (`kind` flow, allocate or connection) tags the new statement in the same call (`#OperationalExchange`); `value` works only on attribute usages. To set a standard's id (StdV-1 reads the `id` attribute, then `identifier`, then the short name), create the attribute inside the standard's item def: `sysml_create_element { owner: "M::Standards::Nena", kind: "attribute", name: "id", value: "NENA-i3" }` (text without quotes; not on the `ref item` usage and not with kind `item`). Change it later with `sysml_set_element_properties` on that attribute.

CV-2: relate capabilities with `:>` (a parent capability), e.g. `part def Child :> Parent`, so the view shows a hierarchy; the diagram shows only the capabilities.

Capture measurable needs from the source (for example "dispatch within N seconds of call answer") as `requirement def` / `requirement` elements (`sysml_create_requirement` takes `id` and `documentation` in one call) and link each with `sysml_create_relationship` `kind: "satisfy"` to the performer, system or function that meets it; prefer requirements satisfied by systems (`satisfy <req> by <system>`), since SV-5 traceability and the requirements view read those. Keep `@Vision` for capability intent only; a quantified need belongs in a requirement so it is traceable.

## Library step in full

**Library.** Either route copies `DoDAF.sysml` into the workspace and never overwrites: call `sysml_dodaf_generate` with `addLibrary: true`, (from the CLI use `sysml tool sysml_dodaf_generate --args '{"addLibrary":true}'`; UI commands such as `sysml.dodaf.addLibrary` run only over MCP with `sysml_ui_command`, which needs the setting `sysml.agent.uiControl`, and `sysml tool sysml_ui_command` is not available), or ask the user to run `SysML: Add DoDAF Library`. A just-copied file can take a moment to be indexed, so `sysml_list_files` may not show it at once. No tool adds an import: the first DoDAF tag you add (`metadata` on `sysml_create_element` or `addMetadata` on `sysml_set_element_properties`) adds `private import DoDAF::*;` to the package automatically. Check with `sysml_get_element` on the package, or `sysml_validate` (an unresolved `DoDAF::` name means the import is missing).

## Plan step in full

**Plan.** Call `sysml_dodaf_generate` with `{ "root": "<package>", "plan": true }`. It writes nothing. Read `missing` (annotation definitions no element uses, per view) and `gaps` (model problems such as an element without documentation, an activity not allocated to a function), and the per-view `status`. Also read each view entry's `notes`: they flag things `gaps` and `missing` do not, such as an SV-2 note about flows with no matching SV-4 function flow.

## Gap handling in full

**Fill the gaps.** Tag or document what is missing, or mark an intentionally empty view with a standard SysML comment, `comment /* OV-4 is intentionally left empty: the system is operated by one team. */`, and tell the user (the text must name the view id and say "intentionally left empty"; the plan then reports the reason on that view and drops its gap and `missing` entry; the generated document shows the reason as the only content of that view; if the view gains real content, its gaps are reported as normal). Plan again until the lists are acceptable. Do not invent content to silence a gap; ask the user. The SV views (SV-1, SV-2, SV-10c, SV-1 structure) describe how systems interact, so the model needs at least two systems connected by interfaces (`connection`) with resource flows and messages. Decomposing the named system into the subsystems its stated functions imply is normal modelling, not invention: "an emergency dispatch system that takes 911 calls and sends responders" becomes a call-handling system and a dispatch system under a common parent (composition and specialisation), with an interface and a flow between them. The no-invention rule still applies to what the input does not imply: organizations, standards, numbers, requirements and attribute values.

## Generate step in full

**Generate.** Call it without `plan` (optionally `folder`, `views`, `format` svg or png, `overwrite`). It writes `<folder>/<Root>.md` (default `docs/dodaf`) and images in `<folder>/images/`, and creates diagram files beside the root's source named `<Root>-<VIEW>.sysmld`. An existing `.sysmld` is never rewritten, so a hand-arranged diagram is kept; a document and images the tool wrote earlier (marked `<!-- generated by sysml_dodaf_generate -->`) are replaced, but any other existing file in the folder makes the call fail unless you pass `overwrite: true`, which you should set only when the user agrees. With `views`, only those sections of an existing generated document are updated and the others are kept; a document the tool did not write is refused unless `overwrite: true`. With `refresh: true`, diagrams are recreated from the model: one open in an editor without unsaved changes is recreated and reloaded in place, one with unsaved changes is kept and reported as a gap (save or close it, then refresh again).

## Concurrency

Parallel `sysml_create_element` calls on one file are safe: the editor applies edits one at a time. Only messages (and anything that refers to an element created in the same batch, such as a relationship to it) need sequencing: create the elements first, then the messages.

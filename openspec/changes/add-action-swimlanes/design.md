# Design

## Context

Decision numbers D222 to D229 follow `add-layout-groups` (D210 to D221).

### What the standard says (quoted from `fixtures/sysml-v2-release/bnf/SysML-graphical-bnf.kgbnf` and the extracted texts)

Swimlanes (clause 8.2.3.17 Actions Graphical Notation, `kgbnf` lines 1105 to 1310):
```
action-flow-compartment =
      <img src="images/action-flow-compartment.svg" width="408.0">
      action-flow-view
action-flow-view =
     (dependencies-and-annotations-element)*
     (action-flow-element)*
     (perform-action-swimlanes)?
...
perform-actions-swimlanes = (swimlane)*
swimlane =
      <img src="images/swimlane.svg" width="180.0">
performer-node = part | action | part-def | action-def | distinguished-parameter
usage-edge =| succession perform-edge
// Note. All swimlanes are attached to each other on vertical edges and aligned along the top and bottom horizontal edges.
```
The specification's example (sysml.txt, SwimLanes table, Part 1) shows a view `«view» part0ActionFlowView1 : ActionFlowView` with `«part» part0 : PartDef0` whose compartments are `parts` and `perform actions` (`«action» part0.action0`), then one lane per nested performer headed `«performer» part0.part1` and `«performer» part0.part2`, each with a `perform actions` compartment listing `«action» action1`, `«action» action4` (and `action2`, `action3`). The textual notation of the example: `part part0 : PartDef0 { perform action0; part part1 : PartDef1 { perform action0.action1; perform action0.action4; } part part2 : PartDef2 { perform action0.action2; perform action0.action3; } }` and `action action0 { action action1; action action2; action action3; action action4; }`. Release note SYSML21-455 corrects qualified names to feature chaining in these swimlane examples. The training text (graphical.txt, "Action Flow") says "Swimlanes represent performers of actions".

Variation (graphical.txt, "Variability"; BNF lines 225 to 246):
```
compartment =|
      features-compartment
    | variants-compartment
    | variant-elementusages-compartment
variants-compartment = <img .../> variants-compartment-contents
variants-compartment-contents = members-compartment-contents
variant-elementusages-compartment = <img .../> variants-compartment-contents
```
The slide draws `«variation» «part» engine` above its `«variant» «part» engine4cyl` and `«variant» «part» engine6cyl` as separate nodes below it, with no drawn line; the textual keywords `variation` and `variant` come from the definition and usage prefixes.

Time slice and snapshot (BNF lines 370 to 480):
```
usage-node =| occurrence | occurrence-ref | timeslice-or-snapshot-node
timeslice-or-snapshot-node = timeslice | snapshot
timeslice-name-compartment = '«timeslice»' usage-name-with-alias
snapshots-name-compartment = '«snapshot»' usage-name-with-alias
general-relationship =| portion-relationship
portion-relationship = <img src="images/portion-relationship.svg" width="577.92">
compartment =|  occurrences-compartment | individuals-compartment | timeslices-compartment | snapshots-compartment | sequence-compartment
timeslices-compartment-contents = (timeslices-compartment-element)* '…'?
```

### What the standard leaves open
- `swimlane` and `portion-relationship` are defined only by an image (no textual structure): lane header content beyond the performer name, lane width rules, how a `perform-edge` or flow crossing a lane is routed, and the arrowhead and line style of a portion relationship are not in the BNF text. The text note says only that lanes touch on vertical edges and align along top and bottom.
- The BNF names the optional part `perform-action-swimlanes` but defines `perform-actions-swimlanes` (one name is a typo; no effect).
- Actions with no performer, the order of lanes, nested performers (lane inside lane) and a performer that is a definition: not specified.
- The BNF has no drawn line for variant membership: variants appear as compartments (`variants-compartment`, `variant-elementusages-compartment`) of the variation node; the slide draws them as nodes under it.
- The `portion-relationship` production exists but its symbol is not given in text; the specification's time slice slide draws no line either, only the `«timeslice»`/`«snapshot»` nodes under an `«individual»`.
Every choice below that is not from the standard is marked "ours".

## Decisions

### D222: A swimlane is a layout group
Swimlanes use the group mechanism of `add-layout-groups`: storage (`groups`, D210), compound mapping (D213), the router for lines across borders (D214), and the group size and crossing report. A lane is a group with `hull: "header"` (a drawn header with the performer's `«performer»` keyword and name), `layout: { algorithm: "layered", direction: "down" }` inside. The set of lanes is one parent group with `layout.algorithm: "lanes"`: its children are laid side by side, share their top and bottom edge (the BNF note), have no gap between them, and take the height of the tallest. `lanes` is a sixth container algorithm offered next to those of D215, defined in `layout-groups.ts` by this change (it is a row of compounds with equal height; not an ELK algorithm). Lanes are stored when the user or tool saves the diagram; with `swimlanes: true` and no stored lane groups they are derived at layout time like the auto groups of D216 (the preset `lanes`).

### D223: Lane assignment from performers
A node of an action in an Action Flow view belongs to the lane of its performer: the owner of the `perform action` (the part usage that has `perform action0.action1;`, or the part that owns the performed action usage). Rules:
1. One lane per distinct performer among the drawn actions, headed `«performer»` plus the part's name and, when it has one, its type (as `part1 : PartDef1`; ours: the BNF image decides the header, the text example shows `«performer» part0.part1`).
2. Actions with no performer (not under a `perform`) go in a lane for the view's root (headed with the root's name), placed first (ours).
3. Lane order: the order of first appearance in the flow (the first action of the succession chain decides), ties by declaration order (ours; the standard gives none).
4. A performer with no drawn action gets no lane.
5. Nested performers: a lane per performer at the leaf level; the owner chain is not nested as lanes in v0.14.0 (ours); the header shows the path relative to the view root when the name is not unique.
6. Parameters, pins, control nodes (fork, join, decide, merge, start, done) with no performer follow their neighbour: the lane of the node they are connected to by succession, else the root lane.
The assignment is derived from the model every time the diagram opens; it is not stored, so a model edit (renaming a performer, moving a perform) changes the lanes correctly and needs no file edit. Only the stored group data (sizes, manual order if the user dragged a lane) stays.

### D224: Layout inside lanes
Each lane is laid out by `layered` DOWN with its own actions, in succession order (ELK sees only the lines among the lane's actions, as in D213). Successions and flows that cross lanes are lines across group borders (D214): they leave a lane at the gate nearest the other lane, so they cross lane borders once; the router counts them. Lane widths are the widest action of the lane plus padding; all lanes have the same height. Each lane is vertically ordered by flow rank: actions of different lanes that follow each other are placed so the line between them runs down, not up, where the cycle allows (rank is the successor depth taken from the whole diagram, passed to each lane as a vertical position constraint, `elk.layered.layering.layerChoiceConstraint`). When the preset gives more than 6 lanes (TBR) the tool reports `lanes: n` in `size` (D219) and the diagram warns of width.

### D225: Dragging between lanes
Dragging an action across lanes moves it only visually in the session, never changes the model (maintainer wording in #791). On drop the node returns to its performer's lane and the editor shows "The performer comes from the model". To change who performs an action the user edits the model (text, or the existing relationship tools). The model edit a drop could offer ("Make X perform this action") is out of scope (open question 3).

### D226: Setting and tools
`style.swimlanes` (boolean, in the diagram's `style`, next to `layoutDirection`): default false for diagrams that exist (no change to saved files), true for a new Action Flow view whose actions have two or more performers (ours; open question 1). Set from the toolbar and from "Show Swimlanes"/"Hide Swimlanes" commands as a layout edit (in memory until saved). Tools: `sysml_diagram_view` gains `swimlanes: boolean`; `sysml_layout_diagram` gains `swimlanes: boolean` (stored, then the layout runs with the `lanes` preset), and its `layout` answer lists `lanes: [{ performer, actions }]` and the `size` of D219. Off (false) restores the layout of the ungrouped diagram. A diagram with stored lane groups and `swimlanes: false` keeps the groups unused.
Colour by performer (the workaround in the v0.12.0 diagrams) stays possible through node style; not removed.

### D227: Variation and variant notation (#865)
From the BNF (`variants-compartment`, `variant-elementusages-compartment`) the standard notation is a compartment of the variation node listing its variants. We draw both:
1. Node keywords: a definition or usage marked `variation` shows `«variation»` before its kind keyword, a variant usage shows `«variant»` (the textual prefixes, as the slide draws them).
2. A `variants` compartment (the BNF compartment) on the variation node lists the variants (name and type) when the variants are not drawn as nodes. It is on by default; the compartment follows the existing compartment toggles.
3. When a variant is drawn as a node, a solid line with an open arrowhead (the specialisation style, ours: SysML v2 states that a variant of a usage implicitly subsets the variation usage, and of a definition is implicitly defined by it) runs from the variant node to the variation node, labelled `«variant»`. The line is derived, like composition and typing lines, not stored; it is drawn only when both ends are drawn. The BNF gives no line here: this is ours and optional with the compartment (open question 2).
`sysml_read_diagram` lists the derived line with `relationship: "variant"` (both in the TypeScript view model and the Rust description, #865 says both).

### D228: Time slice, snapshot and portion relationship (#865)
`timeslice` and `snapshot` nodes keep the dashed border and `«timeslice»`/`«snapshot»` keyword already drawn (D113). Added: the `timeslices` and `snapshots` compartments of the BNF (`timeslices-compartment`, `snapshots-compartment`) on the occurrence or individual node, listing time slices and snapshots by name and type, and a derived `portion-relationship` line from each time slice or snapshot node to its occurrence when both are drawn. The standard draws the symbol only as an image; ours: a dashed line with an open arrowhead, labelled `«portion»` ("portion" is the model term, `PortionKind` in the metamodel), derived from the model, never stored.

### D229: Where derivation lives, and tests
Derived lines and compartments are computed where the view model is built (TypeScript view model in `src/diagram/` for the editor, the Rust description in `crates/sysml-core/src/tools/diagram_tools.rs` for tool output). Both are tested against the same SysML fixtures: a variation with two variants; an occurrence with two time slices and a snapshot; a flow with three performers and one unperformed action; no node changes in a diagram that has none of these.

## Open questions (recommended default)
1. Default for new Action Flow views: swimlanes on when two or more performers (default), or always off until the user turns them on.
2. Draw the variant line in addition to the compartment (default: yes for drawn variant nodes, off when only the compartment is shown).
3. Offer "Make X perform this action" on a cross-lane drop (default: no, later).
4. Nested performers as nested lanes (default: flat lanes; a performer path in the header).
5. The `portion` line style: dashed open arrow (default) until the standard's image symbol is checked.

## Risks / Trade-offs
- The standard fixes little (a note and an image); a reader comparing with other tools may see differences in header text and in the variant line. Each one ours is marked.
- Derived lanes cost a second grouping pass on open; bounded by the group layout of `add-layout-groups`.

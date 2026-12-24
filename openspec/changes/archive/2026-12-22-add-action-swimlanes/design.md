# Design

## Context

Decision numbers D222 to D229 follow `add-layout-groups` (D210 to D221).

### What the standard says

Sources, all under `fixtures/sysml-v2-release/`: the grammar `bnf/SysML-graphical-bnf.kgbnf` (line numbers below), its symbol images in `bnf/images/`, and the notation tables of the specification in `doc/images/sysml/clause-7/`. The grammar gives most symbols only as an image, so the images were read too.

**Swimlanes** (lines 1116 to 1119, 1285 to 1288, 1302, 1308):
```
action-flow-view =
     (dependencies-and-annotations-element)*
     (action-flow-element)*
     (perform-action-swimlanes)?

perform-actions-swimlanes = (swimlane)*

swimlane =
      <img src="images/swimlane.svg" width="180.0">

performer-node = part | action | part-def | action-def | distinguished-parameter

// Note. All swimlanes are attached to each other on vertical edges and aligned along the top and bottom horizontal edges.
```
- `swimlane.svg`: a dashed rectangle with a usage name compartment at the top and action flow nodes below.
- `7.17.1-row-07-perform-actions-swimlanes-1.svg` and `-2.svg`: lanes headed `«performer»` and `part0.part1`, `part0.part2`, a dashed line under the header, the compartment title `perform actions`, and the start and done nodes to the left, outside the lanes. Consecutive actions of two performers stand in one row.
- The grammar writes both `perform-action-swimlanes` and `perform-actions-swimlanes`; one is a misprint.

**Variation and variant** (lines 225 to 246, and `7.06.1-row-21-variant-membership.svg`):
```
variants-compartment =
    <img src="images/variants-compartment.svg" width="408.0">
      variants-compartment-contents

variants-compartment-contents = members-compartment-contents
```
The table "variant membership" draws a solid line from each `«variant part»` node to the `«variation part»` node, with a circled plus at the variation. This is the owned membership symbol of the grammar (`owned-membership`, line 197). The compartment is titled `variants`.

**Time slice, snapshot, portion** (lines 374, 398 to 414, 439 to 479, and `7.09.1-row-05-time-slices-snapshots-and-portion-membership.svg`):
```
general-relationship =| portion-relationship

portion-relationship =
      <img src="images/portion-relationship.svg" width="577.92">

timeslices-compartment =
      <img src="images/timeslices-compartment.svg" width="408.0">
      timeslices-compartment-contents

timeslices-compartment-contents = (timeslices-compartment-element)* '…'?
```
The symbol is a solid line with a filled disc that has a notch, at the end of the occurrence. A snapshot of a time slice is joined to the time slice, not to the individual.

### What the standard leaves open
The order of lanes, the rows inside them, actions without a performer, where fork, join, decide and merge nodes go, performers that own performers, and how lines cross lanes. Choices for these are marked **ours**.

### What the code does today
- The keywords `«variation part»` and `«variant part»` and the dashed border of time slices and snapshots are drawn already (`view-model.ts`, D113). There is no `variants`, `timeslices` or `snapshots` compartment and no line for either relationship.
- An Action Flow view shows no performer.

## Decisions

### D222: Lanes are computed, only the setting is saved
A lane is not stored. The diagram file holds `style.swimlanes` (true or false); which lanes exist and what is in them comes from the model each time the diagram is drawn. For layout, a lane is a level of `add-layout-groups` D213, made on the fly, so that lines across lanes are routed and counted like lines across groups. With swimlanes on, stored groups of that diagram are kept but not used.

### D223: Which lane an action is in
1. The performer of an action is the usage that owns its `perform action`. One lane per performer with at least one drawn action.
2. The header has `«performer»` and the performer's name. A performer owned by another part usage has the path, as in the standard: `part0.part1`. The type follows when there is one: `host : ExtensionHost` (**ours**; the name compartment allows it).
3. Performers that own performers are not nested: each has its own lane, with the path in the header (**ours**).
4. An action that nobody performs is in a lane for the view's root, headed with the root's name, without `«performer»`. It is the first lane (**ours**, from #791). When no drawn action has a performer there is no lane at all: a lane for the root alone says nothing about who does what. The view is then laid out and drawn as without lanes, and the summary of the lanes is empty and says why.
5. Start and done stand to the left, outside the lanes, as in the standard. Fork, join, decide and merge are in the lane of the action before them, else of the action after them (**ours**).
6. Lanes are ordered by the first action of each in succession order; ties follow the order in the model (**ours**).

### D224: Layout with lanes
**Ours** throughout, except that lanes touch and share their top and bottom. Computed by our own code in `swimlanes.ts`, not by ELK, for direction down:
1. Take the actions in succession order: depth first from the start node, or from the nodes without a predecessor, ignoring lines that go back to a node already seen. A node comes after all its other predecessors.
2. A node goes in the row of its latest predecessor when its lane is another one, its cell there is empty, and every cell between the two is empty. Otherwise it goes in the first row below in which its cell is empty.
3. A node without a predecessor goes in the first row.
4. A row is as high as its highest node plus 40 px. A lane is as wide as its widest node or its header plus 60 px. All lanes have the height of all rows.
5. Start stands at the row of its first successor, done at the row of its last predecessor.
6. All lines are drawn by the router (D214). An end keeps 16 px (TBR) off the middle of a pin it does not belong to, so that a succession does not look like a flow of that pin. No label stands on a lane's border or header; a lane is wide enough for the guards beside its decisions.
7. Lanes stand where the layout puts them: dragging a node never moves a border.

With direction right, lanes are rows, one above the other, with the header at the left, and "row" and "column" swap (**ours**).

The result is the only candidate of D216 for this diagram. More than 6 lanes (TBR) gives the warning `many-lanes`, because each lane adds its full width; it does not fail the bar.

### D225: Dragging
An action can be moved inside its lane. Dropped in another lane, or moved there with the arrow keys or Align, it returns to its own, and the editor says "The performer comes from the model." The model does not change, and the drop does not offer to change it. Dragging a lane header does nothing.

### D226: Setting and tools
- A new Action Flow view gets `style.swimlanes: true` when its actions have 2 to 6 performers (TBR), however it is created: editor, tool, build command or DoDAF generation. With one performer or more than 6 it gets `false`. The value is set once, when the view is created with its elements or when a view that shows only its root gets its first ones; it does not change later when performers come or go. Turning lanes off stores `false`, so "off" and "never decided" (no key) differ: only a view without the key and without more than its root gets the default. An existing diagram without the key is drawn without lanes, as before.
- With more than 6 performers, the answer of the tool that created or built the view has `swimlanes: { on: false, performers: 9, note }`. The note says that lanes are off because of the number of performers, and suggests splitting the flow or showing part of it in a detail diagram (`add-diagram-drill-down`).
- Lanes can be turned on for any flow, whatever the number of performers.
- Toolbar button and command "Toggle Swimlanes": a layout edit, undoable, unsaved until the diagram is saved. Turning lanes on or off lays the diagram out; one undo takes back both.
- `sysml_layout_diagram` and `sysml_diagram_view` take `swimlanes: true | false`. The answer and `sysml_read_diagram` list `lanes: [{ performer, actions }]`, in the order the lanes are drawn (D223.6), with the actions in flow order.
- `[[diagram]]` entries in `diagrams.toml` may set `swimlanes`.

### D227: Variants (#865)
- A variation has a `variants` compartment with the name and type of each variant that is not drawn as a node. It obeys the existing compartment toggles.
- When a variation and its variant are both drawn, a solid line joins them with the circled plus at the variation, as in the standard. No label.
- The line is derived from the model and not stored. `sysml_read_diagram` reports it with `relationship: "variant"`.

### D228: Time slices and snapshots (#865)
- An occurrence has `timeslices` and `snapshots` compartments, listing those not drawn as nodes.
- When both are drawn, a solid line with the notched disc at the occurrence joins a time slice or snapshot to its direct owner. No label. Derived, not stored, reported with `relationship: "portion"`.
- `timeslice part t` and `snapshot part s` are portions like `timeslice t` and `snapshot s`. The notch of the disc opens toward the line, as in `portion-relationship.svg`.
- A variant, time slice or snapshot is not a part: no composition line leads to it or to its type. In a new layout its owner stands first, as with a composition.

### D229: Where it is computed
The lines and compartments are computed in the TypeScript view model for the editor and in `crates/sysml-core/src/tools/diagram_model.rs` for the tools, and both are tested on the same models: a variation with two variants; an individual with a time slice that has two snapshots; a flow with three performers and one action without a performer. A diagram with none of these does not change.

## Decided by the lead
- Swimlanes are on for new Action Flow views with 2 to 6 performers (TBR). Above that they are off, and the tool says so and suggests a split or drill-down (D226).
- Nested performers are flat lanes with the path in the header (D223).
- The variant line is drawn when variant nodes are on the diagram (D227).
- A drop in another lane does not offer to change the performer (D225).
- The mockup does not hold up the implementation; the maintainer sees it in the deploy pull request.

## Risks / Trade-offs
- Lanes make a flow with many performers wide, hence the limit of 6. Of the 15 activity diagrams of the architecture, 9 have 2 to 6 performers and 6 have more; `AgentSessionFlowActivity` has 17 for 25 actions.
- A diagram that is created with lanes looks different from one made by v0.13.0 from the same model.

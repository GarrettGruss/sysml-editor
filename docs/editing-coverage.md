# Editing coverage

The diagram editor is a visual editor for the SysML text ([decision D21](../openspec/changes/archive/2026-12-04-add-model-editing/design.md#d21-the-diagram-editor-is-a-visual-editor-for-the-sysml-text)).
This table lists, construct by construct, how each one can be edited today. Constructs marked **text only** are edited in the text editor.

Cell values: **create**, **rename**, **delete** and **properties** (the diagram's properties panel) are supported. **read only** means shown but not editable. **—** means not shown. **text only** means only the text editor can change it.

Columns: *Diagram* is any diagram view that offers the construct. *Tree* is the Elements view context menu. *Requirements editor* is the requirements editor. *Agent tools* are the `sysml_*` write tools.

## Structure

| Construct | Diagram | Tree | Requirements editor | Agent tools | Notes |
| --- | --- | --- | --- | --- | --- |
| Package | — | create, rename, delete | section: rename (heading), add, delete, move | create, rename, delete, set properties | No palette entry. Nested package is a section. |
| part def | create (General), rename, delete, properties | create, rename, delete | — | create, rename, delete, set properties | Properties panel: name, short name, documentation. |
| port def | create (General), rename, delete, properties | create, rename, delete | — | create, rename, delete, set properties | |
| attribute def | create (General), rename, delete, properties | create, rename, delete | — | create, rename, delete, set properties | Values and constraints: text only. |
| item def | create (General), rename, delete, properties | create, rename, delete | — | create, rename, delete, set properties | |
| part | create (General, Interconnection), rename, delete, properties | create, rename, delete | — | create, rename, delete, set properties | Type and multiplicity in properties (usages only). Inherited: read-only from usage. |
| port | create (General, Interconnection; In Port, Out Port and Inout Port give the direction), rename, delete, properties, Set Direction | create, rename, delete | direction in the Properties view | create (`direction`), rename, delete, set properties (`direction`) | Drawn on the owner's border. The direction keyword (`in`, `out`, `inout`) is written before `port` and can be changed or removed later. Inherited: read-only from usage. |
| attribute | create (General, Interconnection), rename, delete, properties | create, rename, delete | — | create, rename, delete, set properties | Values: text only. Inherited: read-only from usage. |
| item | create (General), rename, delete, properties | create, rename, delete | — | create, rename, delete, set properties | Item type of a flow or message: text only. |
| connection (`connect a to b;`) | create (Interconnection, between two ends) | — | — | create (`sysml_create_relationship`) | Written in the nearest common owner. Agent delete does not take a connection. Diagram delete from model not verified. |
| interface usage (`interface a to b;`) | create (Create Relationship on two ports), drawn with square ends | — | — | create (`sysml_create_relationship` kind `interface`) | Both ends must be port usages; written in the nearest common owner. Typing to an interface definition: text only. |
| binding connector (`bind a = b;`) | create (Create Relationship on two features), drawn with dotted ends | — | — | create (kind `binding`) | Written `bind a = b;`; `connect a = b` is never written. Both ends must be part, port, item or attribute usages. |
| allocate (`allocate a to b;`) | create (Create Relationship), drawn dashed with an arrow and `«allocate»` | — | — | create (kind `allocate`) | |
| subsetting (`:>` on a usage) | create (Create Relationship, source usage then target usage), drawn dotted with `«subsets»`, also by the shorthand label (`name :> base`) | shorthand rename | — | create (kind `subsetting`) | Same kind of usage on both ends; a cycle or a repeat is refused. Inherited: read-only from the usage. |
| require constraint, assume constraint | create (Requirements palette; listed in a compartment), delete | create, rename, delete | create (Document view button asks for the expression), remove | create, remove (`sysml_requirement_part`) | The expression is edited as text. |
| stakeholder (`stakeholder s ::> partUsage;`) | listed in a compartment | — | create (picks a part usage), remove | create, remove (`sysml_requirement_part`) | Only part usages are accepted. |
| frame concern | create (Requirements palette; listed in the `frames` compartment), delete | create, rename, delete | create, remove | create, remove (`sysml_requirement_part`) | Typing by a concern definition: agent tool only. |
| timeslice, snapshot | create (General palette, on an occurrence, item or part node; dashed border), rename, delete | create, rename, delete | — | create (`sysml_create_element`), rename, delete | `timeslice t;`, `snapshot s;`, optionally typed. `portion`, the Individual and Time roles and ordering of timeslices: text only. |
| variation, variant | text only (drawn with `«variation»` and `«variant»` keywords) | text only; configurations table (Open Configurations Table) | configurations table: choose a variant | create variation and variants, mark, choose variant (`sysml_create_variation`, `sysml_set_variant`) | The choice is `part :>> point = point::variant;` in a usage. No constraint solving. |
| use case def, use case | create (General palette), rename, delete, properties | create, rename, delete | — | create (`sysml_create_element`), rename, delete | Drawn as an oval. |
| actor, subject | create (General palette: Actor; in a use case node) | create, rename, delete | — | create (`sysml_add_case_member`) | One subject per use case. |
| include use case | create (General palette: Include tool, use case to use case def) | — | — | create (`sysml_create_relationship` kind `include`) | `include use case i : U;` in the including use case. |
| interface | text only | text only | — | text only | No create kind. Drawing not verified. |

## Behaviour

| Construct | Diagram | Tree | Requirements editor | Agent tools | Notes |
| --- | --- | --- | --- | --- | --- |
| action def | create (General), rename, delete, properties | create, rename, delete | — | create, rename, delete, set properties | |
| action | create (General, Action Flow), rename, delete, properties | create, rename, delete | — | create, rename, delete, set properties | Action Flow nodes. |
| perform, send, accept, assign, terminate, if, while, loop, for | read only | text only | — | text only | Drawn as action nodes. Not created by any tool. Tree delete and rename not verified. |
| start, done (`first start;`, `then done;`) | create (Action Flow palette: Start, Done), delete from model | create (Add Child on an action) | — | create (`kind` start or done, no name) | Once each per action; done needs a node to follow. Written first and last in the body. |
| item in an action (`in item parcel : Parcel;`) | items compartment lists them; Add Item... on the action node (name, direction, type); rename, delete | create, rename, delete | — | create (`direction` in, out, inout), rename, delete | The compartment is shown or hidden like the others (diagram style). |
| fork, join, decide, merge | create (Action Flow), rename, delete | create, rename, delete | — | create, rename, delete | Need a name. Only inside an action or action def. |
| succession (`first a then b;`) | create (Action Flow), delete from model | — | — | create (guard optional), delete | Guard: agent only. `then x;` written inside a node cannot be deleted alone. |
| flow (`flow from a.x to b.y;`) | read only | text only | — | text only | Drawn in Action Flow. No create tool. |
| state | create (State Transition), rename, delete, properties | create, rename, delete | — | create, rename, delete, set properties | Nested state inside a state. |
| state def | — | create, rename, delete | — | create, rename, delete, set properties | Not in any palette. A State Transition View can be made from it. |
| start and done of a state (`entry; then s;`, `then done;`) | create (State Transition palette: Start, Done) | create (Add Child on a state) | — | create (`sysml_create_element` kind `start` with optional `target`, `done`) | Once each per state; start leads into one of the states (asked when there are several); done follows the last state. The `first start then s;` form is read and counts as the start. |
| entry, do, exit actions (`entry action a;`) | listed in the state node; Add, Edit and Remove from the node menu | text only | — | `sysml_state_action` (add, set, remove) | One of each kind per state; an action with a body is edited in the text. |
| transitions compartment | lists the transitions of a state node that the diagram does not draw as lines (source, target, trigger, guard); Add Transition... on the node menu asks source, target and trigger | — | — | `sysml_create_relationship` kind `transition` | Guard and effect: Properties panel. The compartment is shown or hidden like the others. |
| exhibit state (`exhibit state s;`) | create (General palette, in a part or part definition); a State Transition View can be made from it and lists its transitions | create (Add Child on a part) | — | create (`sysml_create_element` kind `exhibit state`) | Only in a part or part definition. |
| transition (`transition first a accept T if g do e then b;`) | create (State Transition), delete from model | — | — | create, set transition, delete | Trigger, guard and effect as text fields in the properties panel. |
| message (`message m from a to b;`) | create (Sequence), delete from model | — | — | create, delete | Name and item type at creation only. Order: written after the last message. |
| use case, use case def, include use case | read only | text only | — | text only | Drawn in General. No create kind. Tree rename and delete not verified. |

## Requirements

| Construct | Diagram | Tree | Requirements editor | Agent tools | Notes |
| --- | --- | --- | --- | --- | --- |
| requirement def | create (Requirements), rename, delete | create, rename, delete | create, edit id, name, text; delete | create (definition flag), rename, delete | Text is the doc comment. |
| requirement | create (Requirements), rename, delete | create, rename, delete | create, edit id, name, text; delete | create, rename, delete | Id is the short name. Subject and attributes: text only. |
| satisfy (`satisfy R by x;`) | create (Requirements palette) | — | add, remove | create | Written in the owner package. `not satisfy` is read, not created. |
| verify (`verify R;`) | create (Requirements palette) | — | add (existing or new case), remove | create (existing or new case) | Only inside a verification objective. |
| derivation (`#derivation connection`) | create (Requirements palette) | — | add, remove | create | Hand-written forms are read. Removing one derived end of a hand-written connection is refused. |
| verification def, verification | — | create, rename, delete | created by verify | create, rename, delete | |
| document annotations (`@DocumentRoot`, `@Appendix`) | — | — | read (title, version); add appendix section | read (requirements document) | Title is not editable in the view. |

## Cross-cutting

| Construct | Diagram | Tree | Requirements editor | Agent tools | Notes |
| --- | --- | --- | --- | --- | --- |
| names | rename (inline or F2), properties | rename | edit id, name; heading renames package | rename, set properties | Quoted when needed. References follow. Inherited: read-only from usage. |
| short names | properties | — | requirement id | create, set properties | |
| types | properties (usages only) | — | — | create, set properties | One type only. Import added when needed. |
| multiplicities | properties (usages only) | — | — | create, set properties | For example `0..1`, `*`. |
| doc comments | properties (any element) | — | edit, add paragraph (packages) | create, set properties | Paragraphs use `doc` or `comment` in the document view. |
| imports | text only | text only | text only | text only | Added automatically when a reference needs one. |
| specialization | create (Specialization tool), drawn as an edge | — | — | create | |
| redefinition (`:>>`) | create (Redefine Inherited Feature), drawn dash-dot with `«redefines»` between usages that are both shown | Redefine Inherited Feature | — | `sysml_redefine_feature` | |
| visibility | text only | text only | text only | text only | |
| expressions (attribute value, constraint body, succession and transition guard) | properties (Expression field, Ctrl+Enter or Update); tree description; Edit Expression… | — | text only | create, set (`sysml_set_expression`; `sysml_get_element` reads it) | Only the expression text is replaced. Text that does not parse or names something that does not resolve is refused and not saved. The names an expression mentions are listed in the tree under Relations with `sysml.tree.expressionInternals` (off by default). |
| other values | properties (`sysml_set_element_properties` `value`) | — | text only | create, set properties | |

## Diagram pointer and line routing (v0.8.1)

- **Modifier keys.** Ctrl, Shift or Cmd+click toggles nodes and lines in the selection. Ctrl+drag pins a node (pin badge) in one undo step. Alt while dragging a line end leaves a rectangle or bar end free; diamond and ellipse ends always snap.
- **Double-click** is detected from pointer timing (not the browser `dblclick` event), so it works with Lasso on and off.
- **Snap points.** Line ends attach to snap points on a shape's outline (side and index); they are saved only when the diagram is saved. Dragging a line end shows them.
- **Reset Position** on the line menu clears a line's manual route.
- **Line hops.** Where two lines cross, one draws a small hop. **View > Line hops** turns this on or off.
- **Less detail when zoomed out.** **View > Less detail when zoomed out** (on by default; setting `sysml.diagram.zoomDetail`; command Diagram: Toggle Less Detail When Zoomed Out). Below a zoom at which a name would be smaller than about 7 px on screen (TBR), compartment text, descriptions, line labels and pin labels are hidden and each name is drawn larger inside its own box. The name gets the room first and the keyword only what is left; a long name breaks at spaces, after `_`, `.`, `-` and `::` and at a capital inside a word, on up to three lines. A name that would still be under about 5.5 px (TBR) is cut in its middle. Names keep clear of the marker of a diagram inside, pins and icons, and titles of swimlanes, sequence contexts and the frame stay inside their header. Boxes, lines, markers and positions do not change. A name that is cut or small is shown in full in the pointer tooltip, and beside the selected or keyboard-current node. Leaving the low-detail drawing takes a zoom about 15% larger than entering it, so the wheel does not make it flicker. It is view state: the file, the layout, exports (SVG, PNG, Markdown preview, gallery), undo and the unsaved mark do not change, and a screen reader, **Find**, the outline and `sysml_read_diagram` still get everything. The web viewer has the same option as the **Less detail** button.
- **Fit** uses the part of the canvas that the palette, Properties and the toolbar leave free, also when a diagram is first opened.
- **Focus on Selected Element.** **View > Focus on Selected Element** (off by default; setting `sysml.diagram.focusSelected`; command Diagram: Toggle Focus on Selected Element). With nodes or lines selected (or the keyboard's current item while browsing with Tab), these, their lines and the other ends of those lines stay as drawn, with their owners up to the frame and what a selected node holds; everything else is dimmed to 60% opacity (text keeps at least 3:1 contrast). In the high contrast themes nothing is dimmed and the kept elements get a thicker outline. In a sequence the lifeline keeps its messages and their other ends; in a flow with swimlanes the lane of a kept step stays. With nothing selected nothing is dimmed. It is separate from the saved **Fade** style (a faded node keeps its own fade) and is turned on and off through the live region. View state only, like the option above. The web viewer has a **Focus** button that follows the selected item.
- **`edge-crossings` lint.** A diagram whose line crossings reach the minimum gets a warning. Settings: `sysml.diagram.lint.crossings` (on or off) and `sysml.diagram.lint.crossingsMin` (the count that triggers it).
- **Testing.** `sysml_ui_diagram` gestures are synthetic and can miss real-mouse bugs; `test/integration/pointer.ts` drives real mouse input over CDP `Input.dispatchMouseEvent` (port from `DevToolsActivePort`).

## Not read by the diagrams

From the header of `src/model/behavior.ts`. These are not drawn. They stay in the text and are not changed by the diagrams:

- successions that bind to nested features by a path beyond the first segment (`then a.b;`);
- the bodies of `perform` actions;
- `send` and `accept` actions used as message ends;
- messages without `from` and `to`;
- flows between ports.

Anything else a view cannot place is not drawn.

## Not yet verified

These cells were written from the code without running the feature, and may understate what works:

- Deleting a connection, or a satisfy, verify or derivation relationship, from a diagram with Delete from Model. The agent delete tool cannot delete a connection (it takes qualified names or succession, transition and message locators).
- Renaming and deleting use cases, flows and action-like nodes (perform, send, accept, assign, terminate, if, while, loop, for) from the tree. The tree's commands are generic, so these probably work; they are marked "text only" until tested.
- Whether state definitions are drawn by any view.
- Whether a succession's guard is shown on the diagram (it can be set only by the agent tool).

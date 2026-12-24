package ReqDiagramEditor {
    private import Arch::*;
    requirement <'DED'> DiagramEditorCapability {
        doc /* The webview diagram editor: viewing, laying out, authoring, and editing diagrams of the model. */
        @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'DED-01'> DiagramEditorOpensDiagramFiles {
            doc /* Opening a `.sysmld` file SHALL open it in a graphical custom editor inside VS Code, which renders its referenced elements using live data from the SysML model. The editor SHALL participate in VS Code's dirty state, save, revert, undo, and redo. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram editor opens diagram files"; }
            @Status { value = "implemented"; }
            requirement <'DED-01.1'> OpenDiagram {
                doc /* WHEN the user opens `vehicle.sysmld` THEN a graphical editor tab shows the stored nodes and edges, labeled with current names and types from the model */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram editor opens diagram files: Open diagram"; }
            }
        }
        requirement <'DED-02'> SupportedDiagramKinds {
            doc /* The editor SHALL support at minimum: a General View (definitions, usages, and specialization/composition/typing relationships), an Interconnection View (parts, ports, and connections nested within a part), and a Requirements View (requirements with satisfy, verify, and derivation relationships). Notation SHALL follow the SysML v2 graphical notation for the supported element kinds (compartmented boxes, kind keyword in guillemets, port squares on borders). */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Supported diagram kinds"; }
            @Status { value = "implemented"; }
            requirement <'DED-02.1'> InterconnectionView {
                doc /* WHEN an Interconnection View of part `vehicle` is open THEN nested parts render inside `vehicle`, ports render on their owner's border, and connections render as edges between ports */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Supported diagram kinds: Interconnection View"; }
            }
        }
        requirement <'DED-03'> LayoutEditing {
            doc /* The user SHALL be able to select (single and multi), move, resize, and auto-lay-out nodes, route edges, and pan and zoom. Layout edits SHALL modify only the diagram file. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Layout editing"; }
            @Status { value = "implemented"; }
            requirement <'DED-03.1'> ResizeNode {
                doc /* WHEN the user resizes a node THEN the new size persists after save and reopen, and no `.sysml` file changes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Layout editing: Resize node"; }
            }
        }
        requirement <'DED-04'> AddExistingElements {
            doc /* The user SHALL be able to add existing model elements to a diagram by dragging from the tree view onto the diagram or by "Add to Diagram" in the tree's context menu, without changing the model. The diagram toolbar SHALL NOT have a "Show Element…" button. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Add existing elements"; }
            @Status { value = "implemented"; }
            requirement <'DED-04.1'> DragFromTree {
                doc /* WHEN the user drags part def `Wheel` from the tree onto a diagram of any kind THEN a `Wheel` node appears at the pointer and only the diagram file changes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Add existing elements: Drag from tree"; }
            }
            requirement <'DED-04.2'> NoShowElementButton {
                doc /* WHEN the user opens a diagram THEN the toolbar has no "Show Element…" button */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Add existing elements: No Show Element button"; }
            }
        }
        requirement <'DED-05'> RemoveFromDiagram {
            doc /* The user SHALL be able to remove an element from a diagram without changing the model. The Delete key SHALL perform this action. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Remove from diagram"; }
            @Status { value = "implemented"; }
            requirement <'DED-05.1'> RemoveFromDiagram {
                doc /* WHEN the user chooses "Remove from Diagram" on `engine` THEN the node is removed from the diagram and the `.sysml` file is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Remove from diagram: Remove from diagram"; }
            }
        }
        requirement <'DED-06'> ThemeAndAccessibility {
            doc /* The editor SHALL use VS Code theme colors, support light, dark, and high-contrast themes, and support keyboard operation for selection and removal. Accessibility requirements beyond these, including the WCAG 2.2 AA target, are in the `accessibility` capability. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Theme and accessibility"; }
            @Status { value = "implemented"; }
            requirement <'DED-06.1'> KeyboardDelete {
                doc /* WHEN a node is selected and the user presses Delete THEN "Remove from Diagram" is performed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Theme and accessibility: Keyboard delete"; }
            }
        }
        requirement <'DED-07'> AutoLayoutOfTheSelection {
            doc /* When nodes are selected, Auto-layout SHALL arrange only the selected nodes and the lines between them; unselected nodes SHALL keep their positions, and lines joining a selected and an unselected node SHALL be re-routed. With nothing selected, Auto-layout SHALL arrange the whole diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Auto-layout of the selection"; }
            @Status { value = "implemented"; }
            requirement <'DED-07.1'> SelectedNodesOnly {
                doc /* WHEN three of eight nodes are selected and the user runs Auto-layout THEN only those three nodes move, keeping their group near its previous position without overlapping unselected nodes, and the other five nodes stay where they were */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Auto-layout of the selection: Selected nodes only"; }
            }
        }
        requirement <'DED-08'> DraggingLines {
            doc /* Every drawn line with a stored route (for example transitions, successions, flows, connections, satisfy and verify), but not derived lines (composition, typing) or sequence messages, SHALL be adjustable as an orthogonal route, following draw.io conventions. Route changes are layout: they SHALL change only the diagram file and are saved when the user saves the diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Dragging lines"; }
            @Status { value = "implemented"; }
            requirement <'DED-08.1'> DragASegment {
                doc /* WHEN the user drags a segment of a line THEN the segment moves perpendicular to its direction, the adjacent segments stretch to stay orthogonal, and the line stays attached to the borders of its two nodes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Dragging lines: Drag a segment"; }
            }
            requirement <'DED-08.2'> DragBeyondANode {
                doc /* WHEN the user drags an end segment past the edge of the node it connects to THEN bend points are added so the route goes around the node and still meets its border orthogonally */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Dragging lines: Drag beyond a node"; }
            }
            requirement <'DED-08.3'> AddABendPoint {
                doc /* WHEN the user double-clicks on a line, or drags the handle shown at the middle of a segment THEN a bend point is added there and the route stays orthogonal */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Dragging lines: Add a bend point"; }
            }
            requirement <'DED-08.4'> NodeMovedTheUserSRouteKeepsItsBendsAndStaysAttached {
                doc /* WHEN an end node of a line with a user-shaped route is moved or resized THEN the route keeps its bends and stays attached: only its end segments are adjusted to meet the node's border orthogonally, and a computed route replaces it only when no valid adjusted route exists */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Dragging lines: Node moved: the user's route keeps its bends and stays attached"; }
            }
            requirement <'DED-08.5'> RemoveBendPoints {
                doc /* WHEN the user drags a segment back into line with its neighbours so that two consecutive segments are collinear THEN the redundant bend points are removed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Dragging lines: Remove bend points"; }
            }
        }
        requirement <'DED-09'> AdjustableLabels {
            doc /* Labels drawn on lines (names, guards, triggers, effects, keywords such as `«include»`) SHALL be movable and resizable by dragging a handle, and SHALL wrap their text within their width by default. Right-clicking a label handle SHALL offer "Reset Position and Size" and a "Wrap Text" check toggle. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Adjustable labels"; }
            @Status { value = "implemented"; }
            requirement <'DED-09.1'> LabelLayoutIsStoredAsLayout {
                doc /* WHEN the user moves, resizes or changes wrapping of a label THEN only the diagram file changes, the change is saved when the user saves the diagram, and the label's text still comes from the model */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Adjustable labels: Label layout is stored as layout"; }
            }
            requirement <'DED-09.2'> MoveAndResizeALabel {
                doc /* WHEN the user drags a transition's label away from the line and widens it THEN the label stays at the new place and size relative to its line when the line or its nodes move, and after save and reopen */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Adjustable labels: Move and resize a label"; }
            }
            requirement <'DED-09.3'> ResetALabel {
                doc /* WHEN the user right-clicks the label's handle and chooses "Reset Position and Size" THEN the label returns to its computed place and size */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Adjustable labels: Reset a label"; }
            }
            requirement <'DED-09.5'> ALabelIsReadAsTheNameOfItsOwnLineOnly1014 {
                doc /* WHEN a diagram has parallel lines whose labels cannot stand beside their lines clearly nearer to them than to any other line THEN each label stands, in this order, beside its own line and clearly nearer to it than to any other; else on its own line, which the label's background interrupts, where it covers no other line, label or line end, moved sideways on an upright stretch where that keeps it off the lines beside it; else there wrapped after the colon; else on its own line where it covers the least AND no label stands on a node or nearer to another line than to its own, and a place the user gave a label stays */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Adjustable labels: A label is read as the name of its own line only (#1014)"; }
            }
            requirement <'DED-09.6'> RoomForTheLabelsOfParallelLines1014 {
                doc /* WHEN a layout places two nodes that face each other with two or more labelled lines between them THEN the gap between the nodes is long enough for the labels one above the other, or for the widest label where the lines run sideways AND two loops on one side of a node stand one above the other, each with its label, where the node is tall enough */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Adjustable labels: Room for the labels of parallel lines (#1014)"; }
            }
            requirement <'DED-09.7'> NothingOutsideTheFrame1014 {
                doc /* WHEN a line or label of the diagram lies outside the boxes of the nodes THEN the frame and the picture export contain it */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Adjustable labels: Nothing outside the frame (#1014)"; }
            }
            requirement <'DED-09.4'> TurnWrappingOff {
                doc /* WHEN the user right-clicks the label's handle and unchecks "Wrap Text" THEN the label shows its text on one line, ignoring its width */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Adjustable labels: Turn wrapping off"; }
            }
        }
        requirement <'DED-10'> AddElementsFromPalette {
            doc /* The editor SHALL provide a palette of element and relationship kinds valid for the diagram kind. Creating an element from the palette SHALL create the corresponding SysML element in the model (owned by the element the user dropped it into, or the diagram's root element) and place it on the diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Add elements from palette"; }
            @Status { value = "implemented"; }
            requirement <'DED-10.1'> AddPartToAPartDef {
                doc /* WHEN the user drags "Part" from the palette into part def `Vehicle` and names it `engine` THEN `part engine;` is inserted inside `Vehicle`'s body in the `.sysml` file, and a node for `engine` appears inside `Vehicle` on the diagram */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Add elements from palette: Add part to a part def"; }
            }
            requirement <'DED-10.2'> AddConnection {
                doc /* WHEN the user draws a connection between ports `engine.drive` and `transmission.input` THEN a `connect engine.drive to transmission.input;` declaration is added to the common owner, and an edge appears */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Add elements from palette: Add connection"; }
            }
        }
        requirement <'DED-11'> DeleteFromModel {
            doc /* The editor SHALL provide "Delete from Model", distinct from "Remove from Diagram", which deletes the SysML element and its owned members from the source and removes it from all open diagrams. It SHALL require an explicit command, and confirmation, preceded by a report of direct and indirect effects (also opened by Alt+Delete), when the element has owned members or is referenced elsewhere. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Delete from model"; }
            @Status { value = "implemented"; }
            requirement <'DED-11.1'> DeleteFromModel {
                doc /* WHEN the user chooses "Delete from Model" on `engine` and confirms THEN `part engine ...;` (including its body) is removed from the `.sysml` file and the node disappears from every open diagram */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Delete from model: Delete from model"; }
            }
            requirement <'DED-11.2'> DeleteKeyDoesNotDeleteFromModel {
                doc /* WHEN a node is selected and the user presses Delete THEN the node is removed from the diagram only and the `.sysml` file is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Delete from model: Delete key does not delete from model"; }
            }
            requirement <'DED-11.3'> ImpactReport {
                doc /* WHEN the user presses Alt+Delete on a node that is referenced elsewhere THEN a report lists the references and relationships that would be affected before confirmation */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Delete from model: Impact report"; }
            }
        }
        requirement <'DED-12'> InlineAndPropertyEditing {
            doc /* The user SHALL be able to rename elements inline on the diagram and edit common properties (name, short name, type, multiplicity, documentation) in a properties panel; these edits SHALL modify the SysML text. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inline and property editing"; }
            @Status { value = "implemented"; }
            requirement <'DED-12.1'> ChangeType {
                doc /* WHEN the user sets the type of `engine` to `Engine` in the properties panel THEN the declaration becomes `part engine : Engine;` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inline and property editing: Change type"; }
            }
        }
        requirement <'DED-13'> InheritedFeaturesAreReadOnly {
            doc /* When a diagram shows a feature that a usage inherits from its definition, the feature SHALL be drawn as inherited and SHALL NOT be deleted, renamed, or retyped from that usage, by a person or by an agent. The refusal SHALL offer navigation to the definition. Adding a feature inside a usage SHALL add it to that usage only and SHALL NOT change the definition. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inherited features are read-only"; }
            @Status { value = "implemented"; }
            requirement <'DED-13.1'> DeleteRefused {
                doc /* WHEN `part vehicle1 : Vehicle` shows `engine`, which is declared in `Vehicle`, and the user chooses "Delete from Model" on it THEN nothing is deleted, and a message explains that `engine` is inherited from `Vehicle` and offers "Go to Definition" */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inherited features are read-only: Delete refused"; }
            }
            requirement <'DED-13.2'> AddGoesToTheUsage {
                doc /* WHEN the user drags "Part" from the palette into `vehicle1` and names it `battery` THEN `part battery;` is added inside the body of `vehicle1`, `Vehicle` is unchanged, and other usages of `Vehicle` do not show `battery` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inherited features are read-only: Add goes to the usage"; }
            }
            requirement <'DED-13.3'> AgentEditRefused {
                doc /* WHEN an agent calls delete-element on the inherited `engine` of `vehicle1` THEN the tool returns an error naming the definition that declares it, and no file changes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inherited features are read-only: Agent edit refused"; }
            }
        }
        requirement <'DED-14'> RequirementRelationshipsOnDiagrams {
            doc /* The Requirements View palette SHALL offer satisfy, verify, and derivation relationships, and drawing one SHALL produce the same text as the requirements editor. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Requirement relationships on diagrams"; }
            @Status { value = "implemented"; }
            requirement <'DED-14.1'> DrawDerivation {
                doc /* WHEN the user draws a derivation edge from `massLimit` to `chassisMass` on a Requirements View THEN a `#derivation connection` is added to the model and the edge appears */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Requirement relationships on diagrams: Draw derivation"; }
            }
        }
        requirement <'DED-15'> ActionFlowView {
            doc /* The editor SHALL support an Action Flow View that shows the actions nested in an action, their successions and control nodes (start, done, fork, join, decide, merge), and the flows between their parameters, in SysML v2 graphical notation. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Action Flow View"; }
            @Status { value = "implemented"; }
            requirement <'DED-15.1'> SuccessionItem {
                doc /* WHEN an Action Flow View of an action containing `first start; then action provide; then action deliver;` is open THEN `provide` and `deliver` are shown as action nodes connected in that order, starting from the start node */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Action Flow View: Succession"; }
            }
            requirement <'DED-15.2'> Decision {
                doc /* WHEN the action contains a `decide` node with guarded successions THEN the decision node is shown with one outgoing edge per branch, labeled with its guard */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Action Flow View: Decision"; }
            }
        }
        requirement <'DED-120'> StepsPerformedByPartsOfTheAction {
            doc /* A new Action Flow View SHALL hold, besides the actions that its root owns, the actions that part usages owned by the root perform, at any depth of part usages, and SHALL place them in the frame of the root with its control nodes, start and done. The same SHALL hold for each action shown in the view that has steps of its own. The performers may be parts, items, actors or occurrences, also as references. Actions performed by a part that the root does not own, and actions that are declared in the definition of a part, SHALL NOT be added by default, and SHALL stand outside the frame of the root when they are listed. An Action Flow View that the editor makes with inherited members SHALL also hold the actions that inherited part usages perform. Diagrams that are stored SHALL NOT get these actions by themselves. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Steps performed by parts of the action"; }
            @Status { value = "implemented"; }
            requirement <'DED-120.1'> PerformersInsideTheAction {
                doc /* WHEN an Action Flow View is created for an action that owns `part user { perform action press; }` and `part host { perform action save; }` THEN `press` and `save` stand in the frame of the action, and each is in the lane of its part */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Steps performed by parts of the action: Performers inside the action"; }
            }
            requirement <'DED-120.2'> PartInAPart {
                doc /* WHEN a part usage inside a part usage of the action performs `scan` THEN `scan` stands in the frame of the action */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Steps performed by parts of the action: Part in a part"; }
            }
            requirement <'DED-120.3'> PartBesideTheAction {
                doc /* WHEN a step `open` of a part that the owner of the action holds is listed for the view THEN `open` stands outside the frame of the action */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Steps performed by parts of the action: Part beside the action"; }
            }
        }
        requirement <'DED-121'> FlowsBetweenSteps {
            doc /* An Action Flow View SHALL draw a `flow`, a `succession flow` and a `message` whose ends are steps of the action, or features of these steps, from step to step or from pin to pin, with the item as label. An end that goes through the part usages of the action to an action they own (`user.press`) SHALL be read as that step. A `succession flow` SHALL be a line kind of its own, `succession-flow`; how the two kinds look is said in "Labels of lines keep off boxes and their text". `lines` and `exclude-lines` of a diagram list SHALL treat `flow` and `succession-flow` as two kinds. A `flow` or a `succession flow` between the same two steps as a succession SHALL be drawn on the line of the succession, unless the user routed it. The ends of a `succession flow` SHALL be movable by the same rules as those of a flow. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Flows between steps"; }
            @Status { value = "implemented"; }
            requirement <'DED-121.1'> FlowBetweenPerformedSteps {
                doc /* WHEN the action holds `flow click of Click from user.press to host.save;` THEN a solid line labelled `click : Click` runs from `press` to `save` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Flows between steps: Flow between performed steps"; }
            }
            requirement <'DED-121.2'> SuccessionAndSuccessionFlowOfOnePair {
                doc /* WHEN the action holds `first a then b;` and `succession flow of Item from a to b;` THEN one dashed line with the label `Item` is drawn from `a` to `b` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Flows between steps: Succession and succession flow of one pair"; }
            }
            requirement <'DED-121.3'> PlainFlowsLeftOut {
                doc /* WHEN a diagram list has `exclude-lines = ["flow"]` for the view THEN its flows are left out and its succession flows are drawn */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Flows between steps: Plain flows left out"; }
            }
            requirement <'DED-121.4'> MoveTheEndOfASuccessionFlow {
                doc /* WHEN the user drags the end of a succession flow onto a fork THEN the move is refused, because flows connect features and not control nodes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Flows between steps: Move the end of a succession flow"; }
            }
        }
        requirement <'DED-16'> StateTransitionView {
            doc /* The editor SHALL support a State Transition View that shows the states nested in a state, their entry, do, and exit actions, and the transitions between them labeled with trigger, guard, and effect. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "State Transition View"; }
            @Status { value = "implemented"; }
            requirement <'DED-16.1'> TransitionItem {
                doc /* WHEN a State Transition View of a state containing `transition off_to_on first off accept TurnOn then on;` is open THEN `off` and `on` are shown as state nodes joined by an edge labeled `TurnOn` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "State Transition View: Transition"; }
            }
            requirement <'DED-16.2'> NestedStates {
                doc /* WHEN a state contains nested states THEN the nested states are drawn inside their owner */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "State Transition View: Nested states"; }
            }
        }
        requirement <'DED-17'> SequenceView {
            doc /* The editor SHALL support a Sequence View that shows the parts taking part in an interaction as lifelines and the messages between them in time order. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Sequence View"; }
            @Status { value = "implemented"; }
            requirement <'DED-17.1'> MessagesInOrder {
                doc /* WHEN a Sequence View of an occurrence containing two `message` usages ordered by succession is open THEN each participating part is a lifeline, and the two messages are drawn as arrows between lifelines, the earlier one above the later one */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Sequence View: Messages in order"; }
            }
        }
        requirement <'DED-18'> UseCasesInTheGeneralView {
            doc /* The General View SHALL show use case definitions and usages, their subject and actors, and include relationships, in SysML v2 graphical notation. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Use cases in the General View"; }
            @Status { value = "implemented"; }
            requirement <'DED-18.1'> UseCaseWithActor {
                doc /* WHEN a General View shows a use case that declares `actor driver : Driver;` THEN the use case and the actor are shown, connected to each other */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Use cases in the General View: Use case with actor"; }
            }
        }
        requirement <'DED-19'> EditActionsFromTheActionFlowView {
            doc /* The Action Flow View SHALL provide a palette to add actions and control nodes and to draw successions between them, and SHALL allow deleting them from the model. Each edit SHALL be written to the SysML text under the model-synchronization rules. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit actions from the Action Flow View"; }
            @Status { value = "implemented"; }
            requirement <'DED-19.1'> AddAction {
                doc /* WHEN the user drags "Action" from the palette into action `deliverOrder` and names it `pack` THEN `action pack;` is inserted in the body of `deliverOrder` and a `pack` node appears */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit actions from the Action Flow View: Add action"; }
            }
            requirement <'DED-19.2'> DrawSuccession {
                doc /* WHEN the user draws a succession from `pack` to `ship` THEN `first pack then ship;` is added to the owning action and the edge appears */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit actions from the Action Flow View: Draw succession"; }
            }
        }
        requirement <'DED-20'> EditStatesFromTheStateTransitionView {
            doc /* The State Transition View SHALL provide a palette to add states and to draw transitions between them, SHALL allow editing a transition's trigger, guard, and effect as text in the properties panel, and SHALL allow deleting states and transitions from the model. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit states from the State Transition View"; }
            @Status { value = "implemented"; }
            requirement <'DED-20.1'> AddState {
                doc /* WHEN the user drags "State" from the palette into state `operating` and names it `idle` THEN `state idle;` is inserted in the body of `operating` and an `idle` node appears */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit states from the State Transition View: Add state"; }
            }
            requirement <'DED-20.2'> DrawTransition {
                doc /* WHEN the user draws a transition from `off` to `on` and enters trigger `TurnOn` THEN a transition declaration `first off accept TurnOn then on` is added to the owning state and the labeled edge appears */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit states from the State Transition View: Draw transition"; }
            }
            requirement <'DED-20.3'> InvalidGuardText {
                doc /* WHEN the user enters guard text that is not a valid expression THEN the edit is refused with the syntax error, and the text is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit states from the State Transition View: Invalid guard text"; }
            }
        }
        requirement <'DED-21'> EditMessagesFromTheSequenceView {
            doc /* The Sequence View SHALL allow adding a message between two lifelines and deleting a message from the model. The vertical order of messages SHALL always reflect the model's time order. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit messages from the Sequence View"; }
            @Status { value = "implemented"; }
            requirement <'DED-21.1'> AddMessage {
                doc /* WHEN the user draws a message from lifeline `driver` to lifeline `vehicle` THEN a `message` declaration from `driver` to `vehicle` is added to the interaction, ordered after the existing messages, and the arrow appears below them */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit messages from the Sequence View: Add message"; }
            }
            requirement <'DED-21.2'> TimeOrderIsNotEditableByDragging {
                doc /* WHEN the user drags a message above an earlier message THEN the message returns to its position in time order and no file changes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit messages from the Sequence View: Time order is not editable by dragging"; }
            }
        }
        requirement <'DED-22'> LayoutOfBehaviourDiagrams {
            doc /* In the Action Flow, State Transition, and Sequence views the user SHALL be able to arrange nodes, add existing elements, and remove elements from the diagram without changing the model, as in the other diagram kinds. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Layout of behaviour diagrams"; }
            @Status { value = "implemented"; }
            requirement <'DED-22.1'> MoveAState {
                doc /* WHEN the user moves a state node and saves THEN only the `.sysmld` file changes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Layout of behaviour diagrams: Move a state"; }
            }
        }
        requirement <'DED-23'> SegmentDragRoutesAroundNodes {
            doc /* Dragging a line segment past a node SHALL route the line around the side of that node and keep it orthogonal. This is a layout edit, saved with the diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Segment drag routes around nodes"; }
            @Status { value = "implemented"; }
            requirement <'DED-23.1'> DragPastAState {
                doc /* WHEN the user drags the horizontal segment of `test` to `Packaged` below `test` THEN the route goes around the side of `test` and does not reset to the computed route */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Segment drag routes around nodes: Drag past a state"; }
            }
        }
        requirement <'DED-24'> BendDragFlipsTheCorner {
            doc /* Dragging a bend SHALL move the corner to the pointer, move its two adjacent segments with it, and flip the corner when the pointer crosses to the other side. The route SHALL stay a simple orthogonal path attached to the node border. This is a layout edit. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Bend drag flips the corner"; }
            @Status { value = "implemented"; }
            requirement <'DED-24.1'> CornerBesideTheEndNode {
                doc /* WHEN the user drags the lower-left corner down and right beside `test` THEN the route has no extra segments, does not cross itself, and leaves `test` from the nearer side */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Bend drag flips the corner: Corner beside the end node"; }
            }
        }
        requirement <'DED-25'> NoFlickerOnRelease {
            doc /* After a drag of a line, node, or label is released, the preview SHALL stay drawn until the host confirms or rejects the edit. On rejection the last committed state SHALL be restored. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "No flicker on release"; }
            @Status { value = "implemented"; }
            requirement <'DED-25.1'> ReleaseALineDrag {
                doc /* WHEN the user releases a dragged line THEN the old route is never drawn again between release and confirmation */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "No flicker on release: Release a line drag"; }
            }
        }
        requirement <'DED-26'> ClickALabelSelectsItsLine {
            doc /* A click on a label's drawn text box SHALL select the label's line and show the label handles at once. Only the enlarged handle area SHALL need the line to be selected. Labels SHALL be drawn above nodes. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Click a label selects its line"; }
            @Status { value = "implemented"; }
            requirement <'DED-26.1'> ResizeInOneGo {
                doc /* WHEN the user clicks the label of an unselected transition and then resizes it THEN the label is selected by the first click and resized without selecting the line first */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Click a label selects its line: Resize in one go"; }
            }
        }
        requirement <'DED-27'> SelectedLineHighlight {
            doc /* A selected line SHALL be drawn with a wide translucent stroke in the selection colour behind it, in light, dark, and high-contrast themes. Handles SHALL stay above the highlight. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Selected line highlight"; }
            @Status { value = "implemented"; }
            requirement <'DED-27.1'> SelectAStraightLine {
                doc /* WHEN the user selects a straight transition THEN a highlight runs along the whole line */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Selected line highlight: Select a straight line"; }
            }
        }
        requirement <'DED-28'> LabelsDoNotOverlapAfterAutoLayout {
            doc /* Auto-layout SHALL wrap each label to a default width, reserve space for it, give each self-transition its own loop, and place each label beside its own loop or segment. The number of labels overlapping other labels SHALL be 0. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Labels do not overlap after Auto-layout"; }
            @Status { value = "implemented"; }
            requirement <'DED-28.1'> ManySelfTransitions {
                doc /* WHEN the user runs Auto-layout on a state with many self-transitions that have long labels THEN no two labels overlap and no label runs past the frame */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Labels do not overlap after Auto-layout: Many self-transitions"; }
            }
        }
        requirement <'DED-29'> TransitionsBetweenNestedStates {
            doc /* Drawing a transition or succession SHALL work when an end is a state or action nested below the owner. The text SHALL use a dotted path and the owner SHALL be the nearest common ancestor. When an end is unreachable the message SHALL say why. This is a model edit, saved at once. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Transitions between nested states"; }
            @Status { value = "implemented"; }
            requirement <'DED-29.1'> NestedEnd {
                doc /* WHEN the user draws a transition from `idle` to `operating.high` THEN `transition first idle then operating.high;` is written and no "out of date" message is shown */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Transitions between nested states: Nested end"; }
            }
            requirement <'DED-29.2'> UnnamedControlNode {
                doc /* WHEN the user draws a succession from an action to an unnamed `fork`, `join`, `decide` or `merge` THEN the node is named with the next free name of its kind in its owner (`fork;` becomes `fork fork1;`, keeping the statements and comments after it) and the succession is written with that name, as one edit and one undo step, and the node stays drawn in place; where naming is impossible the message says why */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Transitions between nested states: Unnamed control node"; }
            }
            requirement <'DED-29.3'> UnreachableEnd {
                doc /* WHEN an end cannot be reached from the owner THEN the message names the end and the reason */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Transitions between nested states: Unreachable end"; }
            }
        }
        requirement <'DED-30'> DirectedFeatures {
            doc /* The model SHALL record the direction of `in`, `out`, and `inout` features. Compartments SHALL show them as "parameters" with the direction. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Directed features"; }
            @Status { value = "implemented"; }
            requirement <'DED-30.1'> DirectedFeatureCompartment {
                doc /* WHEN a part definition has `in scanCommand : ShipCommand;` THEN its "parameters" compartment shows `in scanCommand : ShipCommand` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Directed features: Directed feature compartment"; }
            }
        }
        requirement <'DED-31'> DiagramRootRules {
            doc /* "New Diagram…" SHALL offer only the kinds that fit the root: Interconnection needs a part, item, interface, or connection definition or usage. Opening a diagram with an invalid root SHALL show a message with the actions "Change root" and "Convert to General". */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram root rules"; }
            @Status { value = "implemented"; }
            requirement <'DED-31.1'> PackageRoot {
                doc /* WHEN the user opens an Interconnection diagram rooted at a package THEN a message explains that it needs a part definition or usage, with "Change root" and "Convert to General" */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram root rules: Package root"; }
            }
            requirement <'DED-31.2'> KindChoice {
                doc /* WHEN the user runs "New Diagram…" on a package THEN Interconnection is not offered */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram root rules: Kind choice"; }
            }
        }
        requirement <'DED-32'> FitOnFirstOpen {
            doc /* A diagram with no stored view SHALL be fitted to the window on open. A stored zoom and pan SHALL be kept. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Fit on first open"; }
            @Status { value = "implemented"; }
            requirement <'DED-32.1'> NewDiagram {
                doc /* WHEN the user opens a diagram with no stored view THEN all content is visible and centered */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Fit on first open: New diagram"; }
            }
        }
        requirement <'DED-33'> CanvasFocusIndicator {
            doc /* The canvas SHALL NOT show a focus border on mouse focus. Keyboard focus SHALL show a thin inset line that does not look like a selection. The requirements editor SHALL be checked for the same border. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Canvas focus indicator"; }
            @Status { value = "implemented"; }
            requirement <'DED-33.1'> ClickTheCanvas {
                doc /* WHEN the user clicks the canvas THEN no blue border is drawn */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Canvas focus indicator: Click the canvas"; }
            }
        }
        requirement <'DED-118'> LessDetailWhenZoomedOut {
            doc /* Below the zoom at which names would be smaller than about 7 px on screen (TBR), a diagram SHALL hide compartments, documentation and line and pin labels, and SHALL draw the names larger inside the same boxes. This SHALL change neither the file, nor the layout, nor exported images. The View menu and the setting `sysml.diagram.zoomDetail` SHALL switch it off. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Less detail when zoomed out"; }
            @Status { value = "implemented"; }
            requirement <'DED-118.1'> SeeTheWholeOfALargeDiagram {
                doc /* WHEN the user fits a diagram of 30 parts into the window and the names would be smaller than 7 px THEN the boxes show enlarged names without compartments, and a name that is cut shows in full in its tooltip */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Less detail when zoomed out: See the whole of a large diagram"; }
            }
            requirement <'DED-118.2'> SaveWhileZoomedOut {
                doc /* WHEN the user saves the diagram in that state THEN the file is the same as when saved at full zoom */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Less detail when zoomed out: Save while zoomed out"; }
            }
        }
        requirement <'DED-119'> FocusOnTheSelectedElement {
            doc /* With "Focus on Selected Element" switched on in the View menu, the selected elements, their lines and the elements at the other ends SHALL stay as drawn, with their owners up to the frame, and all others SHALL be dimmed. In the high contrast themes nothing SHALL be dimmed and what stays SHALL get a thicker outline. This SHALL be view state that is not saved in the file. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Focus on the selected element"; }
            @Status { value = "implemented"; }
            requirement <'DED-119.1'> FollowTheLinesOfOnePart {
                doc /* WHEN focus is on and the user selects a part with two connections THEN the part, both lines and both connected parts stay as drawn and the rest is dimmed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Focus on the selected element: Follow the lines of one part"; }
            }
            requirement <'DED-119.2'> NothingSelected {
                doc /* WHEN focus is on and nothing is selected THEN nothing is dimmed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Focus on the selected element: Nothing selected"; }
            }
        }
        requirement <'DED-34'> WheelZoomSpeed {
            doc /* The wheel zoom per step SHALL be 1.5 times the earlier exponent, symmetric for zoom in and out. Toolbar zoom steps and panning speed SHALL not change. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Wheel zoom speed"; }
            @Status { value = "implemented"; }
            requirement <'DED-34.1'> ZoomInAndOut {
                doc /* WHEN the user scrolls one step in and one step out THEN the zoom returns to its start value */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Wheel zoom speed: Zoom in and out"; }
            }
        }
        requirement <'DED-35'> ArrowKeysPan {
            doc /* When the canvas has focus and nothing is selected, the arrow keys SHALL pan the view by 40 px per press (larger with Shift), repeating while held. With a selection, arrow keys SHALL nudge as before. Escape SHALL clear the selection. Panning SHALL NOT happen while a text input has focus. Panning is a view change, not saved as a model edit. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Arrow keys pan"; }
            @Status { value = "implemented"; }
            requirement <'DED-35.1'> PanWithNothingSelected {
                doc /* WHEN the user presses the left arrow with nothing selected THEN the view pans 40 px */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Arrow keys pan: Pan with nothing selected"; }
            }
            requirement <'DED-35.2'> NudgeWithSelection {
                doc /* WHEN a node is selected and the user presses an arrow key THEN the node is nudged and the view does not pan */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Arrow keys pan: Nudge with selection"; }
            }
        }
        requirement <'DED-36'> GhostLineForConnectionTools {
            doc /* Every connection tool SHALL show a dashed orthogonal preview with an arrowhead from the source to the pointer, highlight a valid target and snap to its border, show the not-allowed cursor over an invalid target, and cancel on Escape or right-click. The preview is on screen only. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ghost line for connection tools"; }
            @Status { value = "implemented"; }
            requirement <'DED-36.1'> ValidTarget {
                doc /* WHEN the user starts a succession and moves over a valid action THEN that action is highlighted and the preview snaps to its border */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ghost line for connection tools: Valid target"; }
            }
            requirement <'DED-36.2'> Cancel {
                doc /* WHEN the user presses Escape while connecting THEN the preview is removed and nothing is written */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ghost line for connection tools: Cancel"; }
            }
        }
        requirement <'DED-37'> QuickConnectHandles {
            doc /* Selecting (by mouse or keyboard) one state, an Action Flow node (action, decision, merge, fork, join, start, final, subject to its allowed sides) or a Sequence View lifeline SHALL show a small box at each allowed side for as long as it is the one selected node, wherever the pointer is; a pointer over another node SHALL show nothing, and a press on a node that is not selected SHALL select it and never start a line. A handle and a resize handle of the same node SHALL stay apart at every zoom. Dragging from one SHALL start a connection leaving from that side with the ghost line and highlighted valid targets. Dropping on a node SHALL write the relation like the palette tool. Dropping on empty canvas SHALL open a picker of valid node kinds, most likely first; choosing one SHALL create the node and the line as one model edit and one undo step, saved at once. Escape SHALL cancel and write nothing. */
            @SpecRef { spec = "openspec/changes/refine-quick-handles/specs/diagram-editor/spec.md"; title = "Quick-connect handles"; }
            @Status { value = "implemented"; change = "refine-quick-handles"; }
            requirement <'DED-37.1'> HandleToAnotherState {
                doc /* WHEN the user drags from the right handle of `idle` onto `running` THEN `transition first idle then running;` is written and the route leaves from the right side */
                @SpecRef { spec = "openspec/changes/refine-quick-handles/specs/diagram-editor/spec.md"; title = "Quick-connect handles: Handle to another state"; }
            }
            requirement <'DED-37.2'> HandleToEmptyCanvas {
                doc /* WHEN the user drags from the bottom handle of an action to empty canvas and chooses Decision THEN the decision and the succession to it are written together and one undo removes both */
                @SpecRef { spec = "openspec/changes/refine-quick-handles/specs/diagram-editor/spec.md"; title = "Quick-connect handles: Handle to empty canvas"; }
            }
        }
        requirement <'DED-38'> LinesToEmptySpace {
            doc /* Releasing a connection over empty canvas SHALL cancel it, except that a succession and a transition SHALL keep the ghost line and show a quick bar at its end with the node kinds valid for the diagram and line. Choosing one SHALL create the node and the line as one model edit and one undo step. Escape or a click elsewhere SHALL cancel. A line without a target SHALL never be written. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lines to empty space"; }
            @Status { value = "implemented"; }
            requirement <'DED-38.1'> MessageToEmptySpace {
                doc /* WHEN the user releases a message drawn from a lifeline's handle over empty canvas THEN a list asks which part to add as a lifeline, and the message to it is written */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lines to empty space: Message to empty space"; }
            }
            requirement <'DED-38.2'> ActionFlowSuccession {
                doc /* WHEN the user releases a succession over empty canvas and chooses Fork THEN the fork and the succession to it are written together */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lines to empty space: Action Flow succession"; }
            }
            requirement <'DED-38.3'> Cancel {
                doc /* WHEN the user presses Escape with the quick bar open THEN nothing is written */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lines to empty space: Cancel"; }
            }
        }
        requirement <'DED-39'> ReconnectLineEnds {
            doc /* A selected line SHALL show a handle at each end. Dragging one SHALL show the ghost line and highlight valid targets. Dropping on a valid node SHALL rewrite that end in the text and keep the rest of the statement. Dropping on empty canvas or an invalid node SHALL snap back. This is a model edit, saved at once. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Reconnect line ends"; }
            @Status { value = "implemented"; }
            requirement <'DED-39.1'> RetargetASuccession {
                doc /* WHEN the user drags the target end of `detectThreat` to `engageDefenses` onto a fork THEN the `then` target is rewritten and the rest of the statement is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Reconnect line ends: Retarget a succession"; }
            }
            requirement <'DED-39.2'> FlowToAFork {
                doc /* WHEN the user drags an item flow end onto a fork THEN the not-allowed cursor shows a tooltip saying flows connect features */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Reconnect line ends: Flow to a fork"; }
            }
        }
        requirement <'DED-40'> PaletteGhostAndInlineNaming {
            doc /* Choosing a palette tool SHALL show a ghost with a default name following the pointer. Clicking the canvas SHALL place it and open an inline input with the name selected. Enter or a click elsewhere SHALL write the element with the typed name as one model edit saved at once. Escape SHALL cancel and write nothing. The quick input box SHALL NOT be used. Unnamed elements (Fork, Join, Decide, Merge) SHALL be placed without the input. Name errors SHALL show under the input. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Palette ghost and inline naming"; }
            @Status { value = "implemented"; }
            requirement <'DED-40.1'> PlaceAState {
                doc /* WHEN the user picks State, clicks the canvas, types `idle`, and presses Enter THEN `state idle;` is written in the owner */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Palette ghost and inline naming: Place a state"; }
            }
            requirement <'DED-40.2'> DuplicateName {
                doc /* WHEN the typed name already exists in the owner THEN an error shows under the input and nothing is written */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Palette ghost and inline naming: Duplicate name"; }
            }
            requirement <'DED-40.3'> Escape {
                doc /* WHEN the user presses Escape in the input THEN nothing is written and the ghost is removed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Palette ghost and inline naming: Escape"; }
            }
        }
        requirement <'DED-41'> InlineRename {
            doc /* Double-clicking an element's name SHALL open an inline input with the name selected. Enter or a click outside SHALL save a model rename with references updated; Escape SHALL cancel. Inherited elements SHALL NOT offer the input and SHALL have a tooltip saying why. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inline rename"; }
            @Status { value = "implemented"; }
            requirement <'DED-41.1'> ClickOutsideSaves {
                doc /* WHEN the user edits the name and clicks outside THEN the rename is saved */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inline rename: Click outside saves"; }
            }
        }
        requirement <'DED-42'> ShowDocumentationOnNodes {
            doc /* A node SHALL show the first `doc` of its element in a description area below the name, wrapped and clipped with an ellipsis, with the full text in the tooltip. Inherited elements are read-only. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Show documentation on nodes"; }
            @Status { value = "implemented"; }
            requirement <'DED-42.1'> LongDoc {
                doc /* WHEN a doc is longer than the node THEN it is clipped with an ellipsis and the tooltip shows the full text */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Show documentation on nodes: Long doc"; }
            }
        }
        requirement <'DED-43'> EditDocumentationInline {
            // A comment cannot hold a star followed by a slash; in this text 'star-slash' names that pair and 'star-backslash-slash' names the pair with a backslash between.
            doc /* Double-clicking the description SHALL open a multi-line inline input: Enter or a click outside saves, Shift+Enter adds a line, Escape cancels. Saving SHALL rewrite or add the `doc` comment (model edit, saved at once); an empty result removes it; `star-slash` is stored as `star-backslash-slash`. Elements without a doc SHALL have "Add Description" in the context menu. A per-diagram toggle SHALL show or hide descriptions, stored as diagram style (layout edit). */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit documentation inline"; }
            @Status { value = "implemented"; }
            requirement <'DED-43.1'> EditADoc {
                // A comment cannot hold a star followed by a slash, so where the source text has them here a backslash stands between them.
                doc /* WHEN the user double-clicks the description, types text, and presses Enter THEN the element's `doc /* … *\/` has the new text */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit documentation inline: Edit a doc"; }
            }
            requirement <'DED-43.2'> EmptyRemoves {
                doc /* WHEN the user clears the text and presses Enter THEN the `doc` is removed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit documentation inline: Empty removes"; }
            }
            requirement <'DED-43.3'> HideDescriptions {
                doc /* WHEN the user turns the toggle off THEN descriptions are hidden, the `.sysml` file is unchanged, and the diagram is marked changed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Edit documentation inline: Hide descriptions"; }
            }
        }
        requirement <'DED-44'> NestByDropping {
            doc /* Dropping a state, action, or part onto a node of a kind that can own it SHALL move its declaration into that node (model edit, saved at once, undoable), only after a deliberate drop. Moving a node out SHALL move it one level up, to its parent's owner. References SHALL be rewritten to still resolve or the move SHALL be refused with a reason. Inherited elements SHALL NOT be movable from a usage. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Nest by dropping"; }
            @Status { value = "implemented"; }
            requirement <'DED-44.1'> NestAState {
                doc /* WHEN the user drops `test` onto the state `big` THEN the declaration of `test` is inside `big` and moving `big` moves `test` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Nest by dropping: Nest a state"; }
            }
            requirement <'DED-44.2'> DeliberateDrop {
                doc /* WHEN the pointer is at least 12 px inside the target and the target has been highlighted for 400 ms THEN the drop nests, and the highlight appeared only then */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Nest by dropping: Deliberate drop"; }
            }
            requirement <'DED-44.3'> MoveOut {
                doc /* WHEN the whole box of a nested node ends outside its parent (a small overshoot stays a clamped layout move) THEN the declaration moves to the parent's owner, or the move is refused when there is none */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Nest by dropping: Move out"; }
            }
            requirement <'DED-44.4'> EdgeOfASibling {
                doc /* WHEN the user releases a state with the pointer within 12 px of another state's border, or before the target has been highlighted for 400 ms THEN nothing is nested and the move is a layout edit */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Nest by dropping: Edge of a sibling"; }
            }
            requirement <'DED-44.5'> RefusedMove {
                doc /* WHEN a reference cannot be rewritten THEN the move is refused and the message gives the reason */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Nest by dropping: Refused move"; }
            }
        }
        requirement <'DED-45'> ParameterPins {
            doc /* In Action Flow, an action's directed features (own and inherited) SHALL be drawn as pins on its border, inputs left or top and outputs right or bottom, labelled with the name and with the type in the tooltip. Item flows SHALL connect pin to pin with the item type as label. New and reconnected flows SHALL be able to target a pin and write the dotted feature path. Pins SHALL be placed by ELK as ports and be slidable along the border (layout edit). Inherited pins SHALL be read-only. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Parameter pins"; }
            @Status { value = "implemented"; }
            requirement <'DED-45.1'> PinToPinFlow {
                doc /* WHEN the user drags a flow from pin `scanReport` of `detectThreat` to pin `report` of `engageDefenses` THEN `flow from detectThreat.scanReport to engageDefenses.report;` is written */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Parameter pins: Pin to pin flow"; }
            }
            requirement <'DED-45.2'> SlideAPin {
                doc /* WHEN the user slides a pin along the border THEN only the diagram changes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Parameter pins: Slide a pin"; }
            }
        }
        requirement <'DED-46'> ShowAndHidePartsAndPorts {
            doc /* A node command SHALL list the direct parts and ports of the selected element, own and inherited, with a tick for each one drawn. Ticking adds the node and its lines; unticking removes only the node and its lines from the diagram. This is a layout edit; the model text SHALL NOT change. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Show and hide parts and ports"; }
            @Status { value = "implemented"; }
            requirement <'DED-46.1'> ShowPorts {
                doc /* WHEN the user selects `Frigate`, opens Show/Hide Parts and Ports and ticks `radarPort` THEN `radarPort` is drawn on the border of `Frigate` and the `.sysml` text is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Show and hide parts and ports: Show ports"; }
            }
            requirement <'DED-46.2'> HideAPart {
                doc /* WHEN the user unticks `engine` THEN `engine` and its lines leave the diagram and stay in the model */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Show and hide parts and ports: Hide a part"; }
            }
        }
        requirement <'DED-47'> DisplayRelatedElements {
            doc /* A node command SHALL ask for relation kinds among those present for the selected element (connections, flows, specialization, typing, satisfy, verify, derivation, ownership) and add the related nodes and lines not yet drawn, laid out near the source. This is a layout edit. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Display related elements"; }
            @Status { value = "implemented"; }
            requirement <'DED-47.1'> PickAKind {
                doc /* WHEN the user chooses Display Related Elements on `Frigate` and picks only specialization THEN its general and specific definitions and the lines between them are added */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Display related elements: Pick a kind"; }
            }
            requirement <'DED-47.2'> NothingToAdd {
                doc /* WHEN every related element is already drawn THEN a message says so and nothing changes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Display related elements: Nothing to add"; }
            }
        }
        requirement <'DED-48'> CopyAndPasteNodes {
            doc /* Copy SHALL put references to the selected nodes and the lines among them on a clipboard shared by all open diagrams; paste SHALL add nodes for the same elements, offset from the copied position, skipping elements already drawn. Pasting SHALL NOT create model elements. Paste into a diagram whose kind cannot show an element SHALL skip it and report how many. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Copy and paste nodes"; }
            @Status { value = "implemented"; }
            requirement <'DED-48.1'> CopyToAnotherDiagram {
                doc /* WHEN the user copies two nodes in diagram A and pastes in diagram B THEN B shows nodes for the same two elements and the model is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Copy and paste nodes: Copy to another diagram"; }
            }
            requirement <'DED-48.2'> AlreadyDrawn {
                doc /* WHEN the user pastes into a diagram that already shows one of them THEN only the missing one is added */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Copy and paste nodes: Already drawn"; }
            }
        }
        requirement <'DED-49'> AlignAndDistribute {
            doc /* With two or more nodes selected, commands SHALL align left, right, top, bottom, centre and middle, and distribute horizontally and vertically (three or more). Nodes inside a selected parent SHALL move with it. This is a layout edit and one undo step. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Align and distribute"; }
            @Status { value = "implemented"; }
            requirement <'DED-49.1'> AlignLeft {
                doc /* WHEN the user selects three nodes and chooses Align Left THEN their left edges equal the leftmost edge */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Align and distribute: Align left"; }
            }
            requirement <'DED-49.2'> DistributeNeedsThree {
                doc /* WHEN two nodes are selected THEN the node menu does not offer the distribute commands */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Align and distribute: Distribute needs three"; }
            }
        }
        requirement <'DED-50'> CompartmentVisibility {
            doc /* A node with attribute, port, part, or doc compartments SHALL offer a menu to show or hide each compartment. The choice is diagram style, held in memory until the diagram is saved; hidden compartments SHALL shrink the node. Inherited features follow the same rule. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Compartment visibility"; }
            @Status { value = "implemented"; }
            requirement <'DED-50.1'> HideAttributes {
                doc /* WHEN the user hides the attributes compartment of `Frigate` THEN the compartment is gone, the node is smaller, and the model text is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Compartment visibility: Hide attributes"; }
            }
        }
        requirement <'DED-51'> Legend {
            doc /* A diagram SHALL offer a toggle for a legend listing each node kind and line kind currently drawn with its symbol. The legend SHALL update as content changes and SHALL appear in image exports. The toggle is diagram style. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Legend"; }
            @Status { value = "implemented"; }
            requirement <'DED-51.1'> ShowLegend {
                doc /* WHEN the user turns the legend on in a diagram with parts and connections THEN a box lists Part and Connection with their symbols */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Legend: Show legend"; }
            }
        }
        requirement <'DED-52'> Aspects {
            doc /* The user SHALL be able to save the currently drawn nodes as a named aspect of the diagram, apply an aspect, and delete one. Applying an aspect SHALL hide the nodes not in it; clearing SHALL show all again. Aspects are diagram style and never change the model. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Aspects"; }
            @Status { value = "implemented"; }
            requirement <'DED-52.1'> Apply {
                doc /* WHEN an aspect `Power` lists three nodes and the user applies it THEN only those nodes and the lines among them are drawn */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Aspects: Apply"; }
            }
            requirement <'DED-52.2'> Clear {
                doc /* WHEN the user clears the aspect THEN every node is drawn again */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Aspects: Clear"; }
            }
        }
        requirement <'DED-53'> SpecializationAndDependencyTools {
            doc /* The general diagram SHALL offer relationship tools for specialization and dependency, with the click-source-then-target flow and the ghost line. Each SHALL write the language text (`:>` on the source, or a `dependency` statement) as a model edit saved at once, and draw the line. Invalid pairs (kind mismatch, cycle, inherited source) SHALL be refused with a reason. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Specialization and dependency tools"; }
            @Status { value = "implemented"; }
            requirement <'DED-53.1'> Specialize {
                doc /* WHEN the user connects part def `Frigate` to part def `Ship` with the specialization tool THEN `part def Frigate :> Ship` is written and a specialization line is drawn */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Specialization and dependency tools: Specialize"; }
            }
            requirement <'DED-53.2'> Cycle {
                doc /* WHEN the user connects `Ship` to `Frigate` after that THEN nothing is written and a reason is shown */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Specialization and dependency tools: Cycle"; }
            }
        }
        requirement <'DED-54'> DiagramNavigationHistory {
            doc /* Each editor group SHALL keep a back and forward history of the diagrams opened in it, with commands and title buttons. Back reopens the previous diagram in the same group; opening a new diagram clears forward entries. A diagram whose file is gone SHALL be skipped. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram navigation history"; }
            @Status { value = "implemented"; }
            requirement <'DED-54.1'> BackAndForward {
                doc /* WHEN the user opens diagram A, then B in the same editor group, then runs Back THEN A is shown, and Forward shows B */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram navigation history: Back and forward"; }
            }
        }
        requirement <'DED-55'> HighlightOverlayAndDismissal {
            doc /* The diagram and requirements webviews SHALL draw highlights only on request from the host over `postMessage`. Esc and a close button on the callout SHALL clear all highlights. A highlight SHALL clear when its target disappears (node deleted, menu closed, view switched). Highlights SHALL not block input to the target and SHALL not change the model or diagram state. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Highlight overlay and dismissal"; }
            @Status { value = "implemented"; }
            requirement <'DED-55.1'> EscClears {
                doc /* WHEN a highlight is shown and the user presses Esc THEN all highlights are removed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Highlight overlay and dismissal: Esc clears"; }
            }
            requirement <'DED-55.2'> CloseButton {
                doc /* WHEN the user presses the callout's close button THEN that highlight is removed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Highlight overlay and dismissal: Close button"; }
            }
            requirement <'DED-55.3'> TargetDisappears {
                doc /* WHEN the highlighted node is deleted THEN the highlight is cleared */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Highlight overlay and dismissal: Target disappears"; }
            }
        }
        requirement <'DED-56'> Walkthroughs {
            doc /* The extension SHALL contribute two walkthroughs: "First Steps" (browse the model tree, create a file, open the requirements editor) and "Diagram Basics" (create a diagram, place an element, connect elements, save). A step that names a command SHALL complete when that command runs. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Walkthroughs"; }
            @Status { value = "implemented"; }
            requirement <'DED-56.1'> StepCompletes {
                doc /* WHEN the user runs the command a step names THEN the step shows as completed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Walkthroughs: Step completes"; }
            }
        }
        requirement <'DED-57'> DecisionsSitBetweenTheirNeighbours {
            doc /* In an Action Flow View, Auto-layout SHALL place each `decide` node in a layer after its incoming succession source and before its targets, so no succession out of a decision points upward. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Decisions sit between their neighbours"; }
            @Status { value = "implemented"; }
            requirement <'DED-57.1'> ReviewAction {
                doc /* WHEN the user runs Auto-layout on the Action Flow View of `Review` (`inspect`, decision, `approve`, `deny`) THEN the decision is below `inspect` and above `approve` and `deny` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Decisions sit between their neighbours: Review action"; }
            }
        }
        requirement <'DED-58'> LayoutDirection {
            doc /* A diagram SHALL accept `"style": { "layoutDirection": "down" | "right" | "up" | "left" }`. Auto-layout SHALL use it for every diagram kind that has a direction; when absent it SHALL use the default (down for action flow and state transition, right otherwise). The toolbar SHALL offer a Direction button that steps through the four directions in memory; it is saved with the diagram like other layout style. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Layout direction"; }
            @Status { value = "implemented"; }
            requirement <'DED-58.1'> PartsTreeDownward {
                doc /* WHEN a General View has `layoutDirection` `down` and the user runs Auto-layout on `Vehicle`, `engine`, `wheels` THEN `engine` and `wheels` are below `Vehicle` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Layout direction: Parts tree downward"; }
            }
        }
        requirement <'DED-59'> ActorDefinitionAssociation {
            doc /* In the General View, when a use case has an `actor` usage that is typed by a definition shown on the diagram and the usage is not shown, an `association` edge SHALL be drawn from the use case to that definition. Several use cases SHALL share one actor node. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Actor definition association"; }
            @Status { value = "implemented"; }
            requirement <'DED-59.1'> OneOperator {
                doc /* WHEN `Operator`, `StartJob` and `StopJob` are shown and each use case has `actor operator : Operator` THEN one association edge joins `StartJob` to `Operator` and one joins `StopJob` to `Operator` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Actor definition association: One operator"; }
            }
        }
        requirement <'DED-60'> RequirementContainmentEdges {
            doc /* The Requirements View SHALL accept the style `containment: true`. With it, an owned requirement usage shown as its own node (not nested) SHALL be joined to its owner by a derived `composition` edge drawn with the containment symbol. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Requirement containment edges"; }
            @Status { value = "implemented"; }
            requirement <'DED-60.1'> TopRequirement {
                doc /* WHEN `top`, `top::child1`, `top::child2` are shown as separate nodes with `containment` on THEN two containment edges run from `top` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Requirement containment edges: Top requirement"; }
            }
        }
        requirement <'DED-61'> InterfaceEdges {
            doc /* An interface usage SHALL be drawn with the `connection` edge style and its name as the label. Edges between the same two ends SHALL be routed apart and their labels SHALL NOT overlap after Auto-layout. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Interface edges"; }
            @Status { value = "implemented"; }
            requirement <'DED-61.1'> TwoInterfaces {
                doc /* WHEN `statusApi` and `dataApi` both connect `client.output` to `server.input` and the user runs Auto-layout THEN two connection edges have different routes and their labels do not overlap */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Interface edges: Two interfaces"; }
            }
        }
        requirement <'DED-62'> AlternativesInTheSequenceView {
            doc /* The Sequence View SHALL draw alternative messages as a frame labelled `alt` with a guard for each branch, separated by dashed lines. Two or more messages that each follow the same message by a succession, and that the model leaves unordered against each other, SHALL be the branches: the guard of the first is its name, that of the others `else`. Reply messages SHALL be drawn with a dashed line: a message is a reply when a request the other way is still open, and it closes the newest such request; any other message is a request and stays open until answered, and a reply opens nothing. A message to oneself SHALL NOT be a reply. An alternative to a reply answers the same request and closes no other. The drawing, the outline and the spoken text SHALL use this one rule. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Alternatives in the Sequence View"; }
            @Status { value = "implemented"; }
            requirement <'DED-62.1'> OkOrError {
                doc /* WHEN the view of `RequestSequence` has `first request then ok;` and `first request then error;` and no order between `ok` and `error` THEN one `alt` frame holds `ok` under its guard and `error` under an `else` guard, and both are dashed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Alternatives in the Sequence View: Ok or error"; }
            }
            requirement <'DED-62.2'> ARequestAfterAReply {
                doc /* WHEN a sequence has `a` to `b`, then `b` to `a`, then `a` to `b` THEN only the second message is dashed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Alternatives in the Sequence View: A request after a reply"; }
            }
            requirement <'DED-62.3'> NestedCalls {
                doc /* WHEN `a` calls `b`, `b` calls `a`, and the calls are answered in the reverse order THEN each answer is dashed and closes the newest open call it answers */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Alternatives in the Sequence View: Nested calls"; }
            }
        }
        requirement <'DED-63'> CreateRelationshipFromASelection {
            doc /* Selecting two diagram elements SHALL offer "Create Relationship..." listing only the valid kinds. The webview SHALL send the request to the host by message. The relationship SHALL be written to the text and saved at once; diagram layout SHALL stay in memory until the diagram is saved. Undo SHALL restore the text. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Create relationship from a selection"; }
            @Status { value = "implemented"; }
            requirement <'DED-63.1'> TwoSelectedElements {
                doc /* WHEN the user selects two elements and chooses Create Relationship THEN only valid kinds are offered, the chosen one is written to the text, and the diagram file is not saved by this edit */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Create relationship from a selection: Two selected elements"; }
            }
            requirement <'DED-63.2'> InvalidPair {
                doc /* WHEN the pair has no valid kind or the chosen kind is refused THEN a message says why and the text is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Create relationship from a selection: Invalid pair"; }
            }
            requirement <'DED-63.3'> Undo {
                doc /* WHEN the user undoes the creation THEN the text before the creation is restored */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Create relationship from a selection: Undo"; }
            }
        }
        requirement <'DED-64'> PropertiesPanelForAnyElement {
            doc /* The properties panel SHALL be a view in the SysML sidebar and SHALL show, for any selected element (from the diagram, the tree or the text cursor), name, kind, documentation, type, multiplicity and relationships. Edits SHALL go through the edit planner and be saved at once. On a usage, inherited features SHALL be shown read-only. The panel SHALL update when the text changes. It SHALL talk to the host only by message. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Properties panel for any element"; }
            @Status { value = "implemented"; }
            requirement <'DED-64.1'> ShowAnElement {
                doc /* WHEN the user selects a part usage THEN its name, kind, documentation, type, multiplicity and relationships are shown */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Properties panel for any element: Show an element"; }
            }
            requirement <'DED-64.2'> EditAField {
                doc /* WHEN the user changes the multiplicity THEN the text changes and is saved at once */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Properties panel for any element: Edit a field"; }
            }
            requirement <'DED-64.3'> InheritedFeatureOnAUsage {
                doc /* WHEN the selected usage inherits `mass` THEN `mass` is listed read-only with its definition, and its inputs are disabled */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Properties panel for any element: Inherited feature on a usage"; }
            }
            requirement <'DED-64.4'> TextChanges {
                doc /* WHEN the element is renamed in the text editor THEN the panel shows the new name without a reselect */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Properties panel for any element: Text changes"; }
            }
        }
        requirement <'DED-65'> CanvasTools {
            doc /* The diagram editor SHALL offer palette search, a snap-to-grid toggle, helper lines, drop-target feedback, row, column and grid arrange, and same-size resize. These SHALL change layout in memory only and SHALL NOT edit the model or save the diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Canvas tools"; }
            @Status { value = "implemented"; }
            requirement <'DED-65.1'> PaletteSearch {
                doc /* WHEN the user types "fork" in the palette search THEN only tools whose name matches are listed, and clearing the field lists all */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Canvas tools: Palette search"; }
            }
            requirement <'DED-65.2'> DropFeedback {
                doc /* WHEN the user drags a node over an invalid container and releases THEN the container was faded while dragging and nothing changes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Canvas tools: Drop feedback"; }
            }
        }
        requirement <'DED-66'> VisibilityControls {
            doc /* The diagram editor SHALL let the user hide, fade and pin nodes, filter by kind or state, toggle icons and inherited members, and expose a package with an optional recursive setting. The state SHALL be stored in the diagram file when saved and SHALL NOT edit the model. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Visibility controls"; }
            @Status { value = "implemented"; }
            requirement <'DED-66.1'> PinnedNodeAndAutoLayout {
                doc /* WHEN a pinned node is selected with others and the user runs Auto-layout THEN the pinned node keeps its position */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Visibility controls: Pinned node and auto layout"; }
            }
            requirement <'DED-66.2'> RecursiveExpose {
                doc /* WHEN a package is exposed with recursive set THEN all nested members of the package are shown */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Visibility controls: Recursive expose"; }
            }
            requirement <'DED-66.3'> AgentViewOrLayoutChange {
                doc /* WHEN an agent changes the view (`sysml_diagram_view`) or the layout (`sysml_layout_diagram`) of a diagram that is closed THEN the change is written to the diagram file, as the other agent layout tools do, and a pinned node keeps its position WHEN the diagram is open in an editor THEN the change is an undoable edit that stays in memory until the user saves the diagram */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Visibility controls: Agent view or layout change"; }
            }
            requirement <'DED-66.4'> SelectSameOwner {
                doc /* WHEN the user selects nodes of the same owner THEN the nodes whose elements have the same model owner (the qualified name without its last segment) are selected, however the diagram nests them */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Visibility controls: Select same owner"; }
            }
        }
        requirement <'DED-67'> FindInDiagram {
            doc /* The diagram editor SHALL provide a find box that matches node labels, highlights and centres a match, and moves between matches with next and previous, without changing text or layout. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Find in diagram"; }
            @Status { value = "implemented"; }
            requirement <'DED-67.1'> FindANode {
                doc /* WHEN the user types "engine" and presses Enter twice THEN the second matching node is highlighted and centred */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Find in diagram: Find a node"; }
            }
        }
        requirement <'DED-68'> DisplayPathsAndSelectionModes {
            doc /* The diagram editor SHALL display the relationship paths between selected nodes on demand, by adding the relationship lines not yet drawn as one undoable edit of the diagram that is saved when the user saves it, and select nodes by kind or by owner. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Display paths and selection modes"; }
            @Status { value = "implemented"; }
            requirement <'DED-68.1'> ShowPaths {
                doc /* WHEN two nodes are selected and the user runs Display Paths THEN the edges between them are shown and the SysML text is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Display paths and selection modes: Show paths"; }
            }
        }
        requirement <'DED-69'> FrameBannerAndStyle {
            doc /* A diagram SHALL support a frame, a banner and node style properties (fill, line, font), stored in the diagram file only when the user saves. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Frame, banner and style"; }
            @Status { value = "implemented"; }
            requirement <'DED-69.1'> StyleRestored {
                doc /* WHEN a saved diagram with a node fill is reopened THEN the node shows that fill */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Frame, banner and style: Style restored"; }
            }
        }
        requirement <'DED-70'> DuplicateNodes {
            doc /* The diagram editor SHALL duplicate selected nodes and their elements from the node menu, the Duplicate command and with Ctrl+D as one saved model edit and one undo step. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Duplicate nodes"; }
            @Status { value = "implemented"; }
            requirement <'DED-70.1'> DuplicateWithCtrlD {
                doc /* WHEN two nodes are selected and the user presses Ctrl+D THEN two new elements with unique names are saved and shown as new nodes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Duplicate nodes: Duplicate with Ctrl+D"; }
            }
        }
        requirement <'DED-71'> ActionFlowStartAndDoneNodes {
            doc /* The Action Flow View SHALL create start and done nodes from the palette and an items compartment on an action node that lists and adds items. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Action flow start and done nodes"; }
            @Status { value = "implemented"; }
            requirement <'DED-71.1'> CreateDoneNode {
                doc /* WHEN the user picks Done in the palette on a root action THEN a done node is written to the text at once */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Action flow start and done nodes: Create done node"; }
            }
        }
        requirement <'DED-72'> StateAuthoring {
            doc /* The State Transition View SHALL create start and done states, entry, do and exit actions, transitions in a transition compartment, and `exhibit state` usages, each saved at once. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "State authoring"; }
            @Status { value = "implemented"; }
            requirement <'DED-72.1'> AddEntryAction {
                doc /* WHEN the user adds an entry action to a state THEN `entry action` is written inside the state */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "State authoring: Add entry action"; }
            }
        }
        requirement <'DED-73'> ConnectorKinds {
            doc /* The diagram editor SHALL create `in`, `out` or `inout` ports, interface usages and binding connectors between ports, `allocate` relationships and subsetting, each with its own edge style, and SHALL refuse invalid pairs with a message. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Connector kinds"; }
            @Status { value = "implemented"; }
            requirement <'DED-73.1'> BindingConnector {
                doc /* WHEN the user connects two ports and picks binding THEN a binding connector is written to the text and drawn */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Connector kinds: Binding connector"; }
            }
        }
        requirement <'DED-74'> TimeslicesAndSnapshots {
            doc /* The General View palette SHALL offer Timeslice and Snapshot for occurrence, item and part nodes, written as `timeslice` and `snapshot` members and drawn distinctly. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Timeslices and snapshots"; }
            @Status { value = "implemented"; }
            requirement <'DED-74.1'> AddSnapshot {
                doc /* WHEN the user picks Snapshot in the palette and places it in a part node THEN a `snapshot` member is saved and a snapshot node is drawn */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Timeslices and snapshots: Add snapshot"; }
            }
        }
        requirement <'DED-75'> UseCasePaletteItems {
            doc /* The General View palette SHALL create use cases, actors and include relationships, each saved at once. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Use case palette items"; }
            @Status { value = "implemented"; }
            requirement <'DED-75.1'> AddActor {
                doc /* WHEN the user picks Actor in the palette on a use case THEN an `actor` member is written to the text */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Use case palette items: Add actor"; }
            }
        }
        requirement <'DED-76'> LassoSelect {
            doc /* The diagram editor SHALL select every node and line intersecting a freehand loop drawn with the Lasso toggle or Alt-drag on empty canvas, add to the selection with Shift, cancel with Esc, and change neither model nor layout. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lasso select"; }
            @Status { value = "implemented"; }
            requirement <'DED-76.1'> IntersectingNode {
                doc /* WHEN the user draws a loop that crosses a node's corner THEN that node is selected and `sysml_get_editor_context` reports it */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lasso select: Intersecting node"; }
            }
            requirement <'DED-76.2'> Cancel {
                doc /* WHEN the user presses Esc during the loop THEN the selection is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lasso select: Cancel"; }
            }
        }
        requirement <'DED-77'> RealPointerGestures {
            doc /* The diagram editor SHALL respond to real mouse input: double-click on a node, Ctrl, Cmd or Shift click, hover then move to a quick-connect handle, and drag. A double-click SHALL be two pointer-downs on the same node within 500 ms and 4 px, and SHALL NOT depend on the DOM `dblclick` event. Automated UI tests SHALL send real input events for these gestures. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Real pointer gestures"; }
            @Status { value = "implemented"; }
            requirement <'DED-77.1'> DoubleClickRenames {
                doc /* WHEN the user double-clicks the name of a node, with Lasso on or off THEN the inline rename editor opens, and on the description the description editor opens */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Real pointer gestures: Double-click renames"; }
            }
            requirement <'DED-77.2'> SelectionReRender {
                doc /* WHEN the first click selects a node and re-renders it THEN the second click within 500 ms still completes the double-click */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Real pointer gestures: Selection re-render"; }
            }
        }
        requirement <'DED-78'> MultiSelectWithModifiers {
            doc /* Ctrl, Cmd or Shift click SHALL add an unselected node or line to the selection and remove a selected one, on a freshly opened diagram and with or without the lasso used. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Multi-select with modifiers"; }
            @Status { value = "implemented"; }
            requirement <'DED-78.1'> CtrlClickOnAFreshDiagram {
                doc /* WHEN the user clicks one node and Ctrl+clicks another THEN both are selected, and Ctrl+click on one of them removes it */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Multi-select with modifiers: Ctrl+click on a fresh diagram"; }
            }
            requirement <'DED-78.2'> ShiftClickOnATransition {
                doc /* WHEN a node is selected and the user Shift+clicks a transition THEN the transition is added to the selection, and a second Shift+click removes it */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Multi-select with modifiers: Shift+click on a transition"; }
            }
        }
        requirement <'DED-79'> QuickConnectHandlesStayReachable {
            doc /* The quick-connect squares of the selected node SHALL stay visible while the pointer moves from the node to a square or anywhere else, and dragging one SHALL start a transition or succession. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Quick-connect handles stay reachable"; }
            @Status { value = "implemented"; }
            requirement <'DED-79.1'> SelectThenDrag {
                doc /* WHEN a state is selected, the pointer moves from its centre to a square in small steps and drags THEN the squares stay visible during the move and a transition is started */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Quick-connect handles stay reachable: Select, then drag"; }
            }
            requirement <'DED-79.2'> HoverShowsNothing {
                doc /* WHEN the pointer rests over a state that is not selected THEN no square is shown, and a press there selects the state and starts no line */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Quick-connect handles stay reachable: Hover shows nothing"; }
            }
        }
        requirement <'DED-80'> OutsideClickConfirmsARoute {
            doc /* After a route or handle drag on a transition, a click on empty canvas, inside or outside the enclosing frame, SHALL confirm the new route. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Outside click confirms a route"; }
            @Status { value = "implemented"; }
            requirement <'DED-80.1'> ClickOutsideThePartDef {
                doc /* WHEN the user drags a transition's route and clicks the canvas outside the enclosing part def THEN the new route is kept as one undo step */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Outside click confirms a route: Click outside the part def"; }
            }
        }
        requirement <'DED-81'> ContextMenuStaysVisible {
            doc /* A context menu SHALL be fully visible: it opens upward or shifts at the lower and right edges of the view, and scrolls if taller than the view. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Context menu stays visible"; }
            @Status { value = "implemented"; }
            requirement <'DED-81.1'> NearTheBottomEdge {
                doc /* WHEN the user right-clicks a node near the lower edge THEN every item of the menu is within the view */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Context menu stays visible: Near the bottom edge"; }
            }
        }
        requirement <'DED-82'> CtrlDragPinsANode {
            doc /* Dragging a node with Ctrl or Cmd held SHALL place it and set `style.pinned`, shown on the node, and Unpin SHALL restore normal layout. A plain drag SHALL NOT pin. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ctrl+drag pins a node"; }
            @Status { value = "implemented"; }
            requirement <'DED-82.1'> PinByDrag {
                doc /* WHEN the user Ctrl+drags a part and runs Auto-layout THEN the part stays where it was dropped */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ctrl+drag pins a node: Pin by drag"; }
            }
        }
        requirement <'DED-83'> ConnectionSnapPoints {
            doc /* Each shape SHALL define connection snap points and every line end SHALL attach to one: the four vertices of a decide or merge diamond, the middle and evenly spaced points of each side of a rectangle, the four quadrant points of an ellipse or circle, and evenly spaced points along the long sides of a fork or join bar. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Connection snap points"; }
            @Status { value = "implemented"; }
            requirement <'DED-83.1'> LineMeetsTheOutline {
                doc /* WHEN a line ends at a decide node THEN the end lies exactly on one of the diamond's four vertices */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Connection snap points: Line meets the outline"; }
            }
        }
        requirement <'DED-84'> SnapPointChoiceAndDragging {
            doc /* Auto routing SHALL prefer the snap point facing the other end, keep alternatives on distinct points, and spread lines over free points. Dragging a line end SHALL snap to the nearest point and show the points, and Alt SHALL allow a free point on the outline. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Snap point choice and dragging"; }
            @Status { value = "implemented"; }
            requirement <'DED-84.1'> LineEndDrag {
                doc /* WHEN the user drags a line end near a rectangle's side THEN the points show and the end snaps to the nearest one */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Snap point choice and dragging: Line end drag"; }
            }
            requirement <'DED-84.2'> UseCaseEllipsesSideBySide {
                doc /* WHEN a line joins two ellipses that sit side by side THEN it is horizontal and meets each ellipse at its horizontal centre line */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Snap point choice and dragging: Use case ellipses side by side"; }
            }
            requirement <'DED-84.3'> DecideNodeBranches {
                doc /* WHEN a decide node has two outgoing successions THEN they leave opposite vertices, the incoming one uses another vertex, and each guard label sits beside its own branch */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Snap point choice and dragging: Decide node branches"; }
            }
            requirement <'DED-84.4'> DragADecideNode {
                doc /* WHEN the user drags a decide node THEN every attached line ends on a vertex of the diamond at its new place */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Snap point choice and dragging: Drag a decide node"; }
            }
        }
        requirement <'DED-85'> ResetPositionOfATransition {
            doc /* The context menu of a transition SHALL offer Reset Route, which drops the stored route, label position and snap points so the line is routed automatically. It SHALL be one undo step and leave the diagram unsaved. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Reset position of a transition"; }
            @Status { value = "implemented"; }
            requirement <'DED-85.1'> Reset {
                doc /* WHEN the user chooses Reset Route on a hand-routed transition THEN the line is auto-routed and the diagram shows unsaved changes */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Reset position of a transition: Reset"; }
            }
        }
        requirement <'DED-86'> LineHops {
            doc /* Where two lines cross at an angle, the line higher in z-order SHALL draw a hop of about 6 px at zoom 1, scaled with zoom and clear of end points and labels. Overlapping lines and lines that meet at a node SHALL get no hop. Hops SHALL appear in exports and screenshots, SHALL be stored nowhere, and a View option SHALL turn them off. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Line hops"; }
            @Status { value = "implemented"; }
            requirement <'DED-86.1'> PerpendicularCrossing {
                doc /* WHEN a horizontal line crosses a vertical one drawn earlier THEN the horizontal line shows a hop over the vertical one */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Line hops: Perpendicular crossing"; }
            }
            requirement <'DED-86.2'> HopsOff {
                doc /* WHEN the user turns Line hops off in the View menu THEN crossings are drawn without hops */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Line hops: Hops off"; }
            }
        }
        requirement <'DED-87'> LayoutOrdersTargetsByCompartmentRows {
            doc /* Auto layout of a definition tree SHALL start each composition line at its compartment row and order target blocks by the first row that points to each, leaving the compartment and the `.sysml` text unchanged. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Layout orders targets by compartment rows"; }
            @Status { value = "implemented"; }
            requirement <'DED-87.1'> ShuffledDeclarationOrder {
                doc /* WHEN a part def has five rows to distinct types declared in another order THEN auto layout draws the lines with no crossings */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Layout orders targets by compartment rows: Shuffled declaration order"; }
            }
        }
        requirement <'DED-88'> DiagramOpenTime {
            doc /* A diagram of up to 100 nodes whose model is already parsed SHALL open, from the open request to the webview reporting ready, within 500 ms. The debug log SHALL report the time of each phase of the open, and the time the server took for the diagram as `server_ms`, which SHALL be under 80 ms for 100 nodes. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram open time"; }
            @Status { value = "implemented"; }
            requirement <'DED-88.1'> N20NodeDiagramWithNoStoredPositions {
                doc /* WHEN a diagram of 20 nodes with no stored positions is opened and its model is already parsed THEN it is laid out and the webview reports ready within 500 ms of the open request */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram open time: 20-node diagram with no stored positions"; }
            }
            requirement <'DED-88.2'> N100NodeDiagram {
                doc /* WHEN a diagram of 100 nodes is opened and its model is already parsed THEN the webview reports ready within 500 ms of the open request */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram open time: 100-node diagram"; }
            }
            requirement <'DED-88.3'> DebugLogBreakdown {
                doc /* WHEN a diagram is opened with debug logging on THEN the log shows the time of each phase (`model_ms`, `resolve_ms`, `post_ms`, `webview_ms`), `server_ms` and `total_ms`, and the four phases sum to `total_ms` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram open time: Debug log breakdown"; }
            }
        }
        requirement <'DED-89'> OpenInside {
            doc /* Open Inside SHALL open the diagram whose root is the selected element. When the element is a usage and no diagram has it as root, Open Inside SHALL open the diagram whose root is its definition. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Open Inside"; }
            @Status { value = "implemented"; }
            requirement <'DED-89.1'> OwnDiagram {
                doc /* WHEN the selected part has one diagram whose root is that part and the user runs Open Inside THEN that diagram opens */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Open Inside: Own diagram"; }
            }
            requirement <'DED-89.2'> DefinitionSDiagramForAUsage {
                doc /* WHEN the selected usage is the root of no diagram and its definition is the root of one THEN the definition's diagram opens without a question */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Open Inside: Definition's diagram for a usage"; }
            }
            requirement <'DED-89.3'> OwnDiagramBeforeTheDefinitionS {
                doc /* WHEN the selected usage and its definition are each the root of one diagram THEN the usage's diagram opens */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Open Inside: Own diagram before the definition's"; }
            }
        }
        requirement <'DED-90'> ChooseBetweenSeveralDiagrams {
            doc /* When Open Inside finds more than one diagram, it SHALL offer a list of them that shows the kind of each and ends with a "New diagram…" entry. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Choose between several diagrams"; }
            @Status { value = "implemented"; }
            requirement <'DED-90.1'> ChooseOne {
                doc /* WHEN the element is the root of an Interconnection View and a State Transition View and the user runs Open Inside THEN the list shows both files with their kinds and then "New diagram…", and choosing a file opens it */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Choose between several diagrams: Choose one"; }
            }
            requirement <'DED-90.2'> Cancel {
                doc /* WHEN the user closes the list without choosing THEN the diagram stays as it was with the element selected */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Choose between several diagrams: Cancel"; }
            }
        }
        requirement <'DED-91'> NewUnsavedDiagramWhenNoneExists {
            doc /* When Open Inside finds no diagram and the element has something inside, it SHALL open a new unsaved diagram. The kind SHALL be Interconnection View for a part, item, interface or connection, Action Flow View for an action, State Transition View for a state, and General View for any other element. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "New unsaved diagram when none exists"; }
            @Status { value = "implemented"; }
            requirement <'DED-91.1'> PartWithoutADiagram {
                doc /* WHEN neither the selected part nor its definition is the root of a diagram and the user runs Open Inside THEN a new Interconnection View opens and its tab is marked unsaved */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "New unsaved diagram when none exists: Part without a diagram"; }
            }
            requirement <'DED-91.2'> ActionWithoutADiagram {
                doc /* WHEN the selected action has steps and no diagram and the user runs Open Inside THEN a new Action Flow View opens */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "New unsaved diagram when none exists: Action without a diagram"; }
            }
            requirement <'DED-91.3'> OpenedAgainBeforeSaving {
                doc /* WHEN the unsaved diagram is still open and the user runs Open Inside on the same element again THEN that unsaved diagram is shown and no second one is made */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "New unsaved diagram when none exists: Opened again before saving"; }
            }
        }
        requirement <'DED-92'> RootOfANewDiagram {
            doc /* The root of a new diagram made by Open Inside SHALL be the element that was opened, also when it is a usage. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Root of a new diagram"; }
            @Status { value = "implemented"; }
            requirement <'DED-92.1'> UsageWithoutADiagram {
                doc /* WHEN `calls : CallHandlingSystem` and its definition have no diagram and the user runs Open Inside on `calls` THEN the new diagram has `calls` as its root and shows it as `«part» calls : CallHandlingSystem` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Root of a new diagram: Usage without a diagram"; }
            }
            requirement <'DED-92.2'> SavedDiagramBelongsToTheUsage {
                doc /* WHEN the user saves that diagram and runs Open Inside on another usage of `CallHandlingSystem` THEN the diagram of `calls` does not open, and a new unsaved diagram of the other usage does */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Root of a new diagram: Saved diagram belongs to the usage"; }
            }
        }
        requirement <'DED-93'> InheritedMembersInANewDiagram {
            doc /* A new diagram made by Open Inside for a usage SHALL show the members that the usage inherits from its user-defined definition, drawn as inherited, together with the usage's own members and the lines between the members shown. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inherited members in a new diagram"; }
            @Status { value = "implemented"; }
            requirement <'DED-93.1'> UsageWithoutMembersOfItsOwn {
                doc /* WHEN `calls` declares nothing, `CallHandlingSystem` owns `queue` and `recorder` connected by `audio`, and the user runs Open Inside on `calls` THEN the new diagram shows `queue` and `recorder` as inherited, and the line `audio` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inherited members in a new diagram: Usage without members of its own"; }
            }
            requirement <'DED-93.2'> ActionUsage {
                doc /* WHEN an action usage declares no steps, its definition owns two steps in succession, and neither has a diagram THEN the new Action Flow View shows both steps as inherited, and the succession */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inherited members in a new diagram: Action usage"; }
            }
            requirement <'DED-93.3'> InheritedMemberCannotBeChangedHere {
                doc /* WHEN the user renames the inherited `queue` in the diagram of `calls` THEN the rename is refused and the refusal offers "Go to Definition" */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inherited members in a new diagram: Inherited member cannot be changed here"; }
            }
            requirement <'DED-93.4'> NewMemberGoesToTheUsage {
                doc /* WHEN the user places a part `logger` on the empty canvas of the diagram of `calls` THEN `part logger;` is written in the body of `calls` and `CallHandlingSystem` is unchanged */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Inherited members in a new diagram: New member goes to the usage"; }
            }
        }
        requirement <'DED-94'> UnsavedNotice {
            doc /* A diagram that has never been saved SHALL show a notice above the drawing that says it is not saved and offers Save. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Unsaved notice"; }
            @Status { value = "implemented"; }
            requirement <'DED-94.1'> SaveFromTheNotice {
                doc /* WHEN the user presses Save in the notice THEN the file is written and the notice disappears */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Unsaved notice: Save from the notice"; }
            }
        }
        requirement <'DED-95'> LookingInsideNeverWritesAFile {
            doc /* Open Inside and Go Up SHALL NOT write any file. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Looking inside never writes a file"; }
            @Status { value = "implemented"; }
            requirement <'DED-95.1'> CloseWithoutSaving {
                doc /* WHEN Open Inside opens a new diagram and the user closes it and declines to save THEN no file was created */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Looking inside never writes a file: Close without saving"; }
            }
            requirement <'DED-95.2'> ExistingDiagramsStayClean {
                doc /* WHEN the user goes inside and back up between two saved diagrams THEN neither diagram is marked changed */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Looking inside never writes a file: Existing diagrams stay clean"; }
            }
        }
        requirement <'DED-96'> NothingInside {
            doc /* When the element has no diagram and nothing a diagram could show inside it, Open Inside SHALL leave the diagram open with the element selected and say that nothing is inside. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Nothing inside"; }
            @Status { value = "implemented"; }
            requirement <'DED-96.1'> EmptyPart {
                doc /* WHEN the selected part has no diagram and neither it nor its definition has members, own or inherited THEN it stays selected and the message "Nothing is inside map" is shown */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Nothing inside: Empty part"; }
            }
            requirement <'DED-96.2'> UnresolvedNode {
                doc /* WHEN the selected node is unresolved and the user runs Open Inside THEN it stays selected and the message says it cannot be resolved */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Nothing inside: Unresolved node"; }
            }
            requirement <'DED-96.3'> ParameterPin {
                doc /* WHEN a parameter pin drawn from the model is selected and the user runs Open Inside THEN it is handled as the usage it stands for, and the message about a line is said only for a line */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Nothing inside: Parameter pin"; }
            }
        }
        requirement <'DED-97'> WaysToOpenInside {
            doc /* Open Inside SHALL run from Enter on one selected node, the first item of the node menu, a button above the canvas, the node's marker and the model tree's element menu. The button and the menu item SHALL be disabled when Open Inside has nothing to open for the selected node, as the host answers, and the tooltip of the button SHALL say why. Enter SHALL keep its message. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ways to open inside"; }
            @Status { value = "implemented"; }
            requirement <'DED-97.1'> SameResult {
                doc /* WHEN the user selects a part and uses each of Enter, the menu item, the button and the marker in turn THEN each opens the same diagram */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ways to open inside: Same result"; }
            }
            requirement <'DED-97.2'> ButtonWithoutANode {
                doc /* WHEN no node or more than one node is selected, or a line THEN the Open Inside button is disabled */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ways to open inside: Button without a node"; }
            }
            requirement <'DED-97.4'> NothingToOpen {
                doc /* WHEN the selected action has nothing inside THEN the button and the menu item are disabled and the tooltip says "Nothing is inside" and its name */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ways to open inside: Nothing to open"; }
            }
            requirement <'DED-97.3'> DoubleClick {
                doc /* WHEN the user double-clicks the name of a node that has a marker THEN the inline rename opens and no diagram opens */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ways to open inside: Double-click"; }
            }
        }
        requirement <'DED-98'> ShownInFromTheDiagram {
            doc /* The node menu SHALL offer "Shown In…", with the same result as in the model tree. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Shown In from the diagram"; }
            @Status { value = "implemented"; }
            requirement <'DED-98.1'> ShownIn {
                doc /* WHEN the user chooses "Shown In…" on a node whose element is on another diagram THEN the list names that diagram */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Shown In from the diagram: Shown In"; }
            }
        }
        requirement <'DED-99'> GoUp {
            doc /* Go Up SHALL open the parent diagram with the element the user came from selected and in view. The parent SHALL be the diagram from which Open Inside opened this one, and otherwise the diagram of the nearest owner of the root that has one. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Go Up"; }
            @Status { value = "implemented"; }
            requirement <'DED-99.1'> EnterThenShiftEnter {
                doc /* WHEN the user selects a part, presses Enter, then Shift+Enter THEN the first diagram is shown with that part selected and inside the visible area */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Go Up: Enter then Shift+Enter"; }
            }
            requirement <'DED-99.2'> TwoLevels {
                doc /* WHEN the user opens the inside of `centre`, then of `console`, and goes up twice THEN the first diagram is shown with `centre` selected */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Go Up: Two levels"; }
            }
            requirement <'DED-99.3'> DiagramOpenedFromTheFileList {
                doc /* WHEN the diagram of `Vehicle::engine` was opened from the Explorer and `Vehicle` has a diagram that shows `engine` THEN Go Up opens the diagram of `Vehicle` with `engine` selected */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Go Up: Diagram opened from the file list"; }
            }
            requirement <'DED-99.4'> ElementNoLongerShown {
                doc /* WHEN the parent diagram no longer shows the element THEN the parent opens with nothing selected and the whole drawing in view */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Go Up: Element no longer shown"; }
            }
        }
        requirement <'DED-100'> WaysToGoUp {
            doc /* Go Up SHALL run from Shift+Enter, an item in the node menu and a button above the canvas. With no parent diagram the item and the button SHALL be disabled and Shift+Enter SHALL do nothing. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ways to go up"; }
            @Status { value = "implemented"; }
            requirement <'DED-100.1'> NothingSelected {
                doc /* WHEN the canvas has focus, nothing is selected and the user presses Shift+Enter THEN the parent diagram opens */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ways to go up: Nothing selected"; }
            }
            requirement <'DED-100.2'> TopLevel {
                doc /* WHEN the diagram was not opened by Open Inside and no owner of its root has a diagram THEN the Go Up button is disabled */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Ways to go up: Top level"; }
            }
        }
        requirement <'DED-101'> FocusAfterMovingBetweenLevels {
            doc /* After Open Inside or Go Up, the canvas of the diagram that opened SHALL have keyboard focus. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Focus after moving between levels"; }
            @Status { value = "implemented"; }
            requirement <'DED-101.1'> KeysKeepWorking {
                doc /* WHEN the user presses Enter on a part and, once the diagram has opened, Shift+Enter THEN the first diagram is shown again without a click */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Focus after moving between levels: Keys keep working"; }
            }
        }
        requirement <'DED-102'> WhenEnterAndShiftEnterDoNotMoveBetweenLevels {
            doc /* Enter SHALL NOT open the inside, and Shift+Enter SHALL NOT go up, while an inline editor, the find box, the palette search, a menu or a quick bar has focus, or while a palette or connection tool is active. Enter SHALL NOT open the inside while a line, a frame part, a compartment row or several nodes are selected. Holding either key SHALL move one level only. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "When Enter and Shift+Enter do not move between levels"; }
            @Status { value = "implemented"; }
            requirement <'DED-102.1'> FindBox {
                doc /* WHEN the find box has focus and the user presses Enter THEN the next match is selected and no diagram opens */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "When Enter and Shift+Enter do not move between levels: Find box"; }
            }
            requirement <'DED-102.2'> PaletteTool {
                doc /* WHEN a palette tool is active, a node is selected and the user presses Enter THEN no diagram opens */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "When Enter and Shift+Enter do not move between levels: Palette tool"; }
            }
            requirement <'DED-102.3'> KeyHeldDown {
                doc /* WHEN the user holds Enter on a part whose inside has further levels THEN only one diagram opens */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "When Enter and Shift+Enter do not move between levels: Key held down"; }
            }
        }
        requirement <'DED-103'> DiagramMarker {
            doc /* A node SHALL show a marker when its element, or the definition of its usage, is the root of a diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram marker"; }
            @Status { value = "implemented"; }
            requirement <'DED-103.1'> DefinitionHasADiagram {
                doc /* WHEN `units : ResponderUnit` is drawn and only `ResponderUnit` is the root of a diagram THEN the node `units` shows the marker */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram marker: Definition has a diagram"; }
            }
            requirement <'DED-103.2'> MarkerFollowsFiles {
                doc /* WHEN a diagram of an element is created or deleted while another diagram that shows the element is open THEN the marker appears or disappears within 2 s (TBR) without reopening the diagram */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Diagram marker: Marker follows files"; }
            }
        }
        requirement <'DED-104'> MarkerIsRecognisableWithoutSightOrColour {
            doc /* The marker SHALL be a shape, not a colour difference. The marker SHALL have the tooltip "Open Inside" and the accessible name "Open Inside <name>". The accessible name of a node with a marker SHALL say that it has a diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Marker is recognisable without sight or colour"; }
            @Status { value = "implemented"; }
            requirement <'DED-104.1'> Names {
                doc /* WHEN the node `part centre : DispatchCentre` has a marker THEN its accessible name ends with "has a diagram" and the marker has the tooltip "Open Inside" and is named "Open Inside centre" */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Marker is recognisable without sight or colour: Names"; }
            }
        }
        requirement <'DED-105'> MarkersDoNotSlowDownOpening {
            doc /* Markers and the path SHALL NOT delay the first drawing of a diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Markers do not slow down opening"; }
            @Status { value = "implemented"; }
            requirement <'DED-105.1'> ManyDiagramFiles {
                doc /* WHEN a diagram is opened in a workspace with 1,000 diagram files that have not been read yet THEN the diagram is drawn before the markers are known */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Markers do not slow down opening: Many diagram files"; }
            }
        }
        requirement <'DED-106'> NavigationAidsAreNotPartOfTheDiagram {
            doc /* The marker, the path, the buttons above the canvas and the unsaved notice SHALL be absent from the diagram file, from saved and copied images and from the images agents read from a diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Navigation aids are not part of the diagram"; }
            @Status { value = "implemented"; }
            requirement <'DED-106.1'> Export {
                doc /* WHEN the user saves or copies an image of a diagram whose nodes have markers THEN the image contains no marker, path, button or notice */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Navigation aids are not part of the diagram: Export"; }
            }
            requirement <'DED-106.2'> ScreenshotOfTheEditor {
                doc /* WHEN an agent takes a screenshot of the diagram editor with `sysml_ui_screenshot` THEN the screenshot shows the markers and the path, because it shows what the user sees */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Navigation aids are not part of the diagram: Screenshot of the editor"; }
            }
        }
        requirement <'DED-107'> Breadcrumb {
            doc /* The diagram editor SHALL show the path to the open diagram in a navigation landmark above the canvas. A level that has a diagram SHALL be a button that opens it, every other level SHALL be text, and the last level SHALL be marked as the current page. When the element of the open diagram is the root of more than one diagram, the path SHALL end with a level that holds the title of the open diagram (the title of its frame, else its file name without `.sysmld`; the file name when another of those diagrams has the same title), the level of the element SHALL list those diagrams, the open one included, and this SHALL stay so when Open Inside is used from that diagram. An element with one diagram SHALL keep its path. The web viewer SHALL show the same path. When there is not enough room, the title SHALL be shortened before the element in front of it disappears, and the full path is the tooltip. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Breadcrumb"; }
            @Status { value = "implemented"; }
            requirement <'DED-107.1'> PathOfADiagramOpenedDirectly {
                doc /* WHEN the diagram of `Fleet::Vehicle::engine` is opened from the Explorer and only `Vehicle` has a diagram THEN the path shows `Fleet` as text, `Vehicle` as a button and `engine` as the current page */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Breadcrumb: Path of a diagram opened directly"; }
            }
            requirement <'DED-107.3'> ElementWithTwoDiagrams {
                doc /* WHEN `Modeler` is the root of the diagrams `Map: the interfaces` and `Map: the behaviour` and the first is open THEN the path ends with `Context / Modeler / Map: the interfaces`, the title is the current page, and activating `Modeler` lists both diagrams */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Breadcrumb: Element with two diagrams"; }
            }
            requirement <'DED-107.4'> OpenInsideFromOneOfTwoDiagrams {
                doc /* WHEN the user opens the inside of `SurfaceCli` from `Map: the interfaces` THEN the path is `Context / Modeler / Map: the interfaces / SurfaceCli`, and activating the title opens exactly that diagram */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Breadcrumb: Open Inside from one of two diagrams"; }
            }
            requirement <'DED-107.2'> GoUpByThePath {
                doc /* WHEN the user opened the inside of `centre` from the diagram of `dispatchSystem` and activates `dispatchSystem` in the path THEN that diagram opens with `centre` selected and in view */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Breadcrumb: Go up by the path"; }
            }
        }
        requirement <'DED-108'> ThePathShowsWhereTheUserCameFrom {
            doc /* When a diagram was opened by Open Inside, its path SHALL be the path of the diagram the user came from followed by the element that was opened. This SHALL be remembered in memory only, until the tab is closed. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The path shows where the user came from"; }
            @Status { value = "implemented"; }
            requirement <'DED-108.1'> UsageRemembered {
                doc /* WHEN the diagram of `ResponderUnit` opens for the usage `units` in the diagram of `dispatchSystem` THEN the path ends with `dispatchSystem / units : ResponderUnit` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The path shows where the user came from: Usage remembered"; }
            }
            requirement <'DED-108.2'> ForgottenAfterClosing {
                doc /* WHEN the user closes that tab and opens the same file from the Explorer THEN the path ends with `ResponderUnit` under its owners */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The path shows where the user came from: Forgotten after closing"; }
            }
        }
        requirement <'DED-109'> ConnectedToAndFlowsInProperties {
            doc /* The diagram editor's Properties panel SHALL list the connections of the selected element under "Connected to" and its flows under "Flows". Each row SHALL name the other end and the connector or flow, and SHALL say "outside this diagram" when the other end is not on the diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Connected to and Flows in Properties"; }
            @Status { value = "implemented"; }
            requirement <'DED-109.1'> OutsideEnd {
                doc /* WHEN the selected part is connected by `radioLink` to `units`, which is not on the diagram THEN a row under "Connected to" shows `units`, `radioLink` and "outside this diagram" */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Connected to and Flows in Properties: Outside end"; }
            }
            requirement <'DED-109.2'> NothingDrawnOutside {
                doc /* WHEN an element inside the frame connects to something outside it THEN the port stays on the frame and no extra symbol is drawn */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Connected to and Flows in Properties: Nothing drawn outside"; }
            }
        }
        requirement <'DED-110'> OutsideConnectionsOfTheWholeDiagram {
            doc /* With nothing selected, the Properties panel SHALL list what the diagram's element connects to outside the diagram. When the diagram was opened for a usage, the list SHALL be that of the usage. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Outside connections of the whole diagram"; }
            @Status { value = "implemented"; }
            requirement <'DED-110.1'> UsageContext {
                doc /* WHEN the diagram of `DispatchCentre` was opened for `centre`, which `reportLink` connects to `calls` THEN with nothing selected Properties lists `calls` via `reportLink` under "Connected to, outside this diagram" */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Outside connections of the whole diagram: Usage context"; }
            }
        }
        requirement <'DED-111'> FollowAConnection {
            doc /* Activating a connection or flow row SHALL select the other end when it is on the diagram. When it is not, activating the row SHALL open a diagram that shows the other end, with it selected and in view. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Follow a connection"; }
            @Status { value = "implemented"; }
            requirement <'DED-111.1'> OtherEndOnTheParentDiagram {
                doc /* WHEN the other end is on the diagram the user came from and the user activates the row THEN that diagram opens with the other end selected */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Follow a connection: Other end on the parent diagram"; }
            }
            requirement <'DED-111.2'> ShownNowhere {
                doc /* WHEN no diagram shows the other end THEN a message says so and nothing opens */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Follow a connection: Shown nowhere"; }
            }
        }
        requirement <'DED-112'> WhatIsInsideInProperties {
            doc /* The Properties panel SHALL say, for the selected node, which diagram Open Inside would open, that a new unsaved diagram would open, or that nothing is inside. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "What is inside, in Properties"; }
            @Status { value = "implemented"; }
            requirement <'DED-112.1'> DefinitionSDiagram {
                doc /* WHEN `units` is selected and only its definition has a diagram THEN Properties names that file and says it is the diagram of its definition */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "What is inside, in Properties: Definition's diagram"; }
            }
        }
        requirement <'DED-113'> DrillDownForAgents {
            doc /* `sysml_ui_diagram` SHALL be able to open the inside of a node, go up, activate a level of the path, and activate a marker. Its result SHALL name the diagram that is open afterwards, whether it is unsaved, its path, the nodes with a marker and any open prompt. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Drill-down for agents"; }
            @Status { value = "implemented"; }
            requirement <'DED-113.1'> AgentDrillDown {
                doc /* WHEN an agent opens the inside of a node and then goes up THEN each result names the diagram that opened, and the last one lists the node it came from as selected */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Drill-down for agents: Agent drill-down"; }
            }
            requirement <'DED-113.2'> SeveralDiagrams {
                doc /* WHEN an agent opens the inside of an element with two diagrams THEN the result lists the open prompt with both, and `sysml_ui_answer` chooses one */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Drill-down for agents: Several diagrams"; }
            }
        }
        requirement <'DED-114'> DrillDownStateForAgents {
            doc /* `sysml_ui_state` SHALL report, for each open diagram, its path, whether it can go up and whether it is unsaved. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Drill-down state for agents"; }
            @Status { value = "implemented"; }
            requirement <'DED-114.1'> StateRead {
                doc /* WHEN an agent reads `sysml_ui_state` after opening an inside THEN the path of that diagram names each level and says which levels are buttons and which is current */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Drill-down state for agents: State read"; }
            }
        }
        requirement <'DED-115'> DrillDownInTheMarkdownPreview {
            doc /* The Markdown preview SHALL show no marker and no path, and SHALL NOT act on Enter or Shift+Enter in a drawn diagram. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Drill-down in the Markdown preview"; }
            @Status { value = "implemented"; }
            requirement <'DED-115.1'> Preview {
                doc /* WHEN a Markdown preview draws a diagram whose nodes have diagrams THEN no marker is drawn, and the link still opens the diagram editor */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Drill-down in the Markdown preview: Preview"; }
            }
        }
        requirement <'DED-122'> LabelsOfLinesKeepOffBoxesAndTheirText {
            doc /* No label of a line SHALL lie on a node or its text, or on another label. The gap between two swimlanes SHALL be wide enough for the labels of the lines that stand in it (a long label breaks after the colon of `name : Type`); where it is not, the label SHALL go to a free piece of its line. The text of a label SHALL stand on a ground in the colour of what lies behind it, so that no line or border runs through its letters; the ground SHALL NOT cover a node or an arrow head and SHALL take no pointer events. As in the graphical notation (SysML 2.1 beta 2, page 222), a flow SHALL be a solid line and a succession flow a dashed line, both with a filled head; an item flow drawn on the line of a succession is drawn as a succession flow. A succession flow SHALL carry no keyword on its line: its style, its tooltip and the legend say what it is. Stored diagrams keep their nodes, places, routes and lines; only text and the widths that follow from it change, and a box whose width a user has set keeps it. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Labels of lines keep off boxes and their text"; }
            @Status { value = "implemented"; }
            requirement <'DED-122.1'> ALabelBetweenTwoLanes {
                doc /* WHEN a line with the label `saveCommand : UserAction` joins an action of one lane to an action of the next THEN the label stands in the gap between the two boxes, or wrapped after the colon, and touches neither box */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Labels of lines keep off boxes and their text: A label between two lanes"; }
            }
            requirement <'DED-122.2'> ASuccessionFlow {
                doc /* WHEN an item flows on a succession THEN the label is the item (`name : Type`) without `«succession flow»`, the tooltip of the line says succession flow and the legend lists Succession flow */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Labels of lines keep off boxes and their text: A succession flow"; }
            }
        }
        requirement <'DED-123'> AParameterIsDrawnOnce {
            doc /* An Action Flow view SHALL draw each parameter of an action as a pin and SHALL NOT list it again in the `items` compartment; the list stays for parameters that have no pin. The label of a pin SHALL NOT lie on other text of the box. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "A parameter is drawn once"; }
            @Status { value = "implemented"; }
            requirement <'DED-123.1'> TwoInputsTwoOutputsAndADescription {
                doc /* WHEN an action with two `in` and two `out` items and a description is drawn THEN four pins are drawn, no `items` compartment lists them, and no pin label lies on another text */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "A parameter is drawn once: Two inputs, two outputs and a description"; }
            }
        }
        requirement <'DED-124'> ADiagramShowsTheLastNameOfAType {
            doc /* Titles, compartments, lane headers, pins and labels of lines SHALL show a type by its last name (`saveDiagram : SaveDiagram`). Where two different types in one diagram have the same last name, each SHALL be shown with the owner before it (`DiagramEditing::SaveDiagram`), but never with more than the model writes. Only types are shortened: names, guards and other expressions SHALL stay as written. The types written after a colon in the actions of a state (`do locate : Pkg::Locate`) and in the effect of a transition SHALL be shortened too; the tooltip keeps the path. Find in the diagram SHALL still find a node by the whole path of its type. A quoted name that contains `::` SHALL stay whole. The tooltip, Properties, the inline editor of the type and the model text SHALL keep what is written; the answers of agent tools keep qualified names. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "A diagram shows the last name of a type"; }
            @Status { value = "implemented"; }
            requirement <'DED-124.1'> AQualifiedType {
                doc /* WHEN an action is typed by `FnExtensionHostDiagram::DiagramEditing::SaveDiagram` THEN its title is `saveDiagram : SaveDiagram` and its Properties show the whole name */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "A diagram shows the last name of a type: A qualified type"; }
            }
        }
        requirement <'DED-125'> ADescriptionUsesTheWidthOfItsBox {
            doc /* The description in a frame or box SHALL use the width of the box, at most three lines, with an ellipsis only when more follows. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "A description uses the width of its box"; }
            @Status { value = "implemented"; }
            requirement <'DED-125.1'> AWideFrame {
                doc /* WHEN a frame is much wider than 250 px and holds a description that fits in two lines of that width THEN the description is two lines, without an ellipsis */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "A description uses the width of its box: A wide frame"; }
            }
        }
        requirement <'DED-126'> ATransitionThatIsDrawnIsNotListed {
            doc /* A state machine SHALL NOT list in the `transitions` compartment of a state the transitions that the diagram draws as lines. A transition without a line in the diagram, also because its states are hidden, SHALL stay in the list. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "A transition that is drawn is not listed"; }
            @Status { value = "implemented"; }
            requirement <'DED-126.1'> AllTransitionsDrawn {
                doc /* WHEN every transition of a state machine is drawn as a line THEN its frame has no `transitions` compartment */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "A transition that is drawn is not listed: All transitions drawn"; }
            }
            requirement <'DED-126.2'> OneTransitionNotDrawn {
                doc /* WHEN the line of one transition is not in the diagram THEN the compartment lists that transition alone */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "A transition that is drawn is not listed: One transition not drawn"; }
            }
        }
        requirement <'DED-127'> TheOutlineOfAGroupIsSeenInsideABox {
            doc /* The outline of a layout group that lies inside a box SHALL be drawn above the fill of the boxes its members lie in and below the members of the group and the lines, in the editor, in exports, in the Markdown preview and in the web viewer, in every theme. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The outline of a group is seen inside a box"; }
            @Status { value = "implemented"; }
            requirement <'DED-127.1'> GroupInsideAPartDefinition {
                doc /* WHEN an Interconnection view shows a part definition as a frame with two groups of parts inside it THEN the dashed outline of each group is visible on the fill of the frame, and the parts stand above it */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The outline of a group is seen inside a box: Group inside a part definition"; }
            }
        }
        requirement <'DED-129'> TheFrameBorderAndTheOutlineOfAGroupTakeThePointer {
            doc /* In the editor, a press within the reach of a line (5 px on screen at any zoom) of the border of the diagram frame SHALL select the frame as a press on its title tab does: it is highlighted, Properties shows it, double-click edits its title and right-click offers Edit Frame and Remove Frame. A press within the same reach of a drawn outline of a layout group, or on its title, SHALL select the group: the outline is highlighted, the members are selected so that a drag of the outline or the title moves the whole group, and Properties shows the Layout group section of that group, also for a group with one member and for a group in a group. Double-click on the title SHALL edit it in place (Enter saves, Escape cancels), and right-click SHALL offer Rename Group and Ungroup. While a group is selected, F2 SHALL edit its title, Ctrl+Shift+G (Cmd+Shift+G) SHALL dissolve that group and no group in it, and a click on one of its members SHALL select only that member. A node, port, line or label under the pointer SHALL win over an outline, an outline SHALL win over the frame border, and of nested outlines the nearest SHALL win. A click on the empty area inside a frame or a group SHALL clear the selection and a drag there SHALL pan or draw the lasso, as before. Exports SHALL NOT change. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The frame border and the outline of a group take the pointer"; }
            @Status { value = "implemented"; }
            requirement <'DED-129.1'> SelectTheFrameByItsBorder {
                doc /* WHEN the user clicks 3 px from the border of the frame THEN the frame is selected and Properties shows its title */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The frame border and the outline of a group take the pointer: Select the frame by its border"; }
            }
            requirement <'DED-129.2'> SelectAGroupByItsOutline {
                doc /* WHEN the user clicks on the dashed outline of a group with one member THEN the group is highlighted, its member is selected and Properties shows the Layout group section */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The frame border and the outline of a group take the pointer: Select a group by its outline"; }
            }
            requirement <'DED-129.3'> DragTheOutline {
                doc /* WHEN the user drags the outline of a group THEN every member of the group moves */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The frame border and the outline of a group take the pointer: Drag the outline"; }
            }
            requirement <'DED-129.4'> NestedOutlines {
                doc /* WHEN the user clicks on the outline of a group that lies inside another group THEN the inner group is selected */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The frame border and the outline of a group take the pointer: Nested outlines"; }
            }
            requirement <'DED-129.5'> ALineWins {
                doc /* WHEN a line crosses an outline and the user clicks on the line at that place THEN the line is selected */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The frame border and the outline of a group take the pointer: A line wins"; }
            }
        }
        requirement <'DED-128'> LinesOfAnAutomaticLayoutDoNotLieOnOneTrack {
            doc /* In an automatic layout no stretch of one line SHALL lie on the same track (the same x or y, within 1 px) as a stretch of another line over more than 2 px, whatever router, strategy, layout group, swimlane or state diagram produced the route, and also when one line is routed again after a node was moved by hand. Stretches of different lines that run side by side over more than 12 px SHALL keep at least 8 px from each other where there is room for it without a new crossing, without running along another node's border and without two ends on one point. A stretch on another line's track moves to the nearest free track, at least 8 px away where there is room; when it must cross the other line for that, it crosses it. An automatic layout of the whole diagram SHALL store the routes that are drawn the same when the file is opened again. A stored route that fits its ends SHALL NOT be moved for this rule, because the file does not say which routes the user drew; a pass of the drawing that would put it on another line SHALL leave it off that line. Two lines that start or end at one point (a vertex of a decision, a port) may share the first 24 px from it. A route the user is dragging, specialisation branches of one tree and lines drawn as one bundle (`mergeCandidates`) are left as they are. The readability bar SHALL name an overlap that is still left, or two lines less than 4 px apart over more than 24 px, as the problem `line-overlap` with the names of both lines, so that `No further check is needed.` is not printed for a diagram that has one; when choosing between layouts an overlap counts worse than a crossing. `sysml diagrams check` applies the same rule to the stored routes. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lines of an automatic layout do not lie on one track"; }
            @Status { value = "implemented"; }
            requirement <'DED-128.1'> TwoLinesShareAHeightInTheHeadersOfTheirNodes {
                doc /* WHEN one line ends at the height at which another line starts, over 100 px, in the layout of a requirements diagram THEN one of them runs at another height, no stretches of two lines overlap by more than 2 px, and the diagram is ok */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lines of an automatic layout do not lie on one track: Two lines share a height in the headers of their nodes"; }
            }
            requirement <'DED-128.2'> AnOverlapThatCannotBeRemoved {
                doc /* WHEN two stored routes run on one track over 40 px THEN both are drawn as stored, and the bar and `sysml diagrams check` report `line-overlap` with the names of the two lines */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lines of an automatic layout do not lie on one track: An overlap that cannot be removed"; }
            }
            requirement <'DED-128.4'> TwoLinesThatLookLikeOne {
                doc /* WHEN two lines run 2 px apart over 80 px in an automatic layout THEN one of them moves so that they are 8 px apart; when both are stored routes they stay and the bar and `sysml diagrams check` report `line-overlap`; at 4 px or more nothing is reported */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lines of an automatic layout do not lie on one track: Two lines that look like one"; }
            }
            requirement <'DED-128.3'> MoreLinesThanVertices {
                doc /* WHEN two lines leave the same vertex of a decision diamond that has more lines than vertices and part within 24 px THEN no `line-overlap` is reported; when they would run together farther, one turns off or steps aside there */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Lines of an automatic layout do not lie on one track: More lines than vertices"; }
            }
        }
        requirement <'DED-130'> TheFrameTextStandsAtTheTopOfTheFrame {
            doc /* The text of a diagram frame (`frame.legend`) SHALL be drawn below the title tab with room between them, left aligned and before the elements, above every element, line, lane and group outline. The frame SHALL grow upwards for it: no element moves, and a diagram without frame text SHALL be drawn as before. Click, double-click, right-click and Properties on the text SHALL work as before, also with several lines. The banner SHALL stay outside the frame. The editor, exports, the Markdown preview and the web viewer SHALL show it in the same place, and fit SHALL show the whole frame. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The frame text stands at the top of the frame"; }
            @Status { value = "implemented"; }
            requirement <'DED-130.1'> FrameTextAboveTheDrawing {
                doc /* WHEN a diagram has frame text THEN the text stands between the title tab and the first element, the frame's lower edge and every element are where they are without the text, and the frame's upper edge is higher by the height of the text */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "The frame text stands at the top of the frame: Frame text above the drawing"; }
            }
        }
        requirement <'DED-131'> EveryCompartmentRowAndTheDescriptionCanBeSelected {
            doc /* A click on a row of any compartment that stands for a named element (parts, attributes, items, ports, actions, states, parameters, decides and the like, and the `entry /`, `do /` and `exit /` rows and the rows of the `transitions` compartment of a state) SHALL select that element as a click on a part row does: a dashed outline, and Properties shows that element with the same locks (inherited, library, read-only). Edits in Properties and Go to Definition SHALL reach that element. A click on the description SHALL outline the description, and Properties SHALL bring the Documentation field of the node into view without taking the focus. A row with no element of its own, or whose name leads to another element (two features with one name), SHALL select the node. While a row is selected, Delete, Alt+Delete, copy, duplicate and Enter SHALL change nothing and say that the row and not the box is selected, and F2 SHALL go to its name in Properties; while the description is selected, Delete and Alt+Delete SHALL do the same and F2 SHALL edit the description. A right-click SHALL select the node, which its menu acts on. A row whose element is renamed SHALL stay selected. Dragging from a row SHALL still move the node. A selected row SHALL be said to a screen reader by kind and name, and `sysml_get_editor_context` SHALL report its element (`selectedPart`). Composition lines SHALL still start only at part rows, and the layout, exports, the Markdown preview and the web viewer SHALL NOT change. */
            @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Every compartment row and the description can be selected"; }
            @Status { value = "implemented"; }
            requirement <'DED-131.1'> AttributeRow {
                doc /* WHEN the user clicks the row `speed : Real` of the attributes compartment THEN the row has a dashed outline and Properties shows the attribute `speed` */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Every compartment row and the description can be selected: Attribute row"; }
            }
            requirement <'DED-131.2'> Description {
                doc /* WHEN the user clicks the description of a node THEN the description is outlined, Properties shows the node and its Documentation field is in view, and the focus stays on the canvas */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Every compartment row and the description can be selected: Description"; }
            }
            requirement <'DED-131.3'> DeleteWithARowSelected {
                doc /* WHEN the row `speed : Real` is selected and the user presses Delete THEN the node stays on the diagram and a notice says that a row is selected, not the box */
                @SpecRef { spec = "openspec/specs/diagram-editor/spec.md"; title = "Every compartment row and the description can be selected: Delete with a row selected"; }
            }
        }
        requirement <'DED-116'> QuickHandleClickAndKeyboard {
            doc /* Clicking a handle SHALL create the first picker item one grid step away in that direction, connected, with its name selected for rename. With one node selected, Alt+Arrow SHALL do the same for that side and Alt+Shift+Arrow SHALL open the picker; in the picker Up, Down and Tab SHALL move, Enter SHALL choose and Escape SHALL cancel. Focus SHALL move to the new node. */
            @SpecRef { spec = "openspec/changes/refine-quick-handles/specs/diagram-editor/spec.md"; title = "Quick handle click and keyboard"; }
            @Status { value = "implemented"; change = "refine-quick-handles"; }
            requirement <'DED-116.1'> KeyboardChain {
                doc /* WHEN an action is selected and the user presses Alt+Down, then Alt+Shift+Down and chooses Final THEN a second action follows the first, then a final node follows it, each connected */
                @SpecRef { spec = "openspec/changes/refine-quick-handles/specs/diagram-editor/spec.md"; title = "Quick handle click and keyboard: Keyboard chain"; }
            }
        }
        requirement <'DED-117'> SequenceViewQuickHandles {
            doc /* A lifeline SHALL show handles; dragging one down to empty canvas SHALL offer a lifeline to add and write a message to it ordered after the previous message; dropping on another lifeline SHALL write a message to it; a click SHALL write a message to the nearest lifeline on that side. The vertical order of messages SHALL always reflect the model's time order. */
            @SpecRef { spec = "openspec/changes/refine-quick-handles/specs/diagram-editor/spec.md"; title = "Sequence View quick handles"; }
            @Status { value = "implemented"; change = "refine-quick-handles"; }
            requirement <'DED-117.1'> MessageToANewLifeline {
                doc /* WHEN the user drags from the handle of lifeline `driver` to empty canvas and chooses part `vehicle` THEN `vehicle` is shown as a lifeline and a message from `driver` to `vehicle` is written after the previous message */
                @SpecRef { spec = "openspec/changes/refine-quick-handles/specs/diagram-editor/spec.md"; title = "Sequence View quick handles: Message to a new lifeline"; }
            }
        }
    }
    satisfy DiagramEditorCapability::DiagramEditorOpensDiagramFiles by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy DiagramEditorCapability::DiagramEditorOpensDiagramFiles by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::SupportedDiagramKinds by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::SupportedDiagramKinds by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramEditorCapability::LayoutEditing by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::LayoutEditing by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::LayoutEditing by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::AddExistingElements by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramEditorCapability::AddExistingElements by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::RemoveFromDiagram by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::RemoveFromDiagram by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::ThemeAndAccessibility by DiagramWebviewStructure::PageEntry;
    satisfy DiagramEditorCapability::ThemeAndAccessibility by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::AutoLayoutOfTheSelection by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::DraggingLines by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::AdjustableLabels by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::AddElementsFromPalette by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::AddElementsFromPalette by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::AddElementsFromPalette by ExtensionHostStructure::ModelService;
    satisfy DiagramEditorCapability::DeleteFromModel by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy DiagramEditorCapability::DeleteFromModel by ExtensionHostStructure::ModelEditHost;
    satisfy DiagramEditorCapability::InlineAndPropertyEditing by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::InlineAndPropertyEditing by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::InlineAndPropertyEditing by RustCoreEditStructure::PropertyEdits;
    satisfy DiagramEditorCapability::InheritedFeaturesAreReadOnly by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::InheritedFeaturesAreReadOnly by ExtensionHostStructure::ModelService;
    satisfy DiagramEditorCapability::RequirementRelationshipsOnDiagrams by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::RequirementRelationshipsOnDiagrams by RustCoreEditStructure::RequirementEdits;
    satisfy DiagramEditorCapability::ActionFlowView by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::ActionFlowView by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::StepsPerformedByPartsOfTheAction by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::StepsPerformedByPartsOfTheAction by RustCoreEditStructure::DiagramTools;
    satisfy DiagramEditorCapability::FlowsBetweenSteps by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::FlowsBetweenSteps by ExtensionHostStructure::ModelReader;
    satisfy DiagramEditorCapability::FlowsBetweenSteps by RustCoreEditStructure::BehaviourEdits;
    satisfy DiagramEditorCapability::FlowsBetweenSteps by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::FlowsBetweenSteps by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::FlowsBetweenSteps by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::StateTransitionView by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::StateTransitionView by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::SequenceView by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::SequenceView by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::UseCasesInTheGeneralView by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::UseCasesInTheGeneralView by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::EditActionsFromTheActionFlowView by RustCoreEditStructure::BehaviourEdits;
    satisfy DiagramEditorCapability::EditActionsFromTheActionFlowView by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::EditStatesFromTheStateTransitionView by RustCoreEditStructure::BehaviourEdits;
    satisfy DiagramEditorCapability::EditStatesFromTheStateTransitionView by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::EditMessagesFromTheSequenceView by RustCoreEditStructure::BehaviourEdits;
    satisfy DiagramEditorCapability::EditMessagesFromTheSequenceView by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::LayoutOfBehaviourDiagrams by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::SegmentDragRoutesAroundNodes by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::BendDragFlipsTheCorner by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::NoFlickerOnRelease by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::NoFlickerOnRelease by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::ClickALabelSelectsItsLine by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::ClickALabelSelectsItsLine by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::SelectedLineHighlight by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::SelectedLineHighlight by DiagramWebviewStructure::PageEntry;
    satisfy DiagramEditorCapability::LabelsDoNotOverlapAfterAutoLayout by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::LabelsDoNotOverlapAfterAutoLayout by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::TransitionsBetweenNestedStates by RustCoreEditStructure::BehaviourEdits;
    // The compartment named "parameters" is made in compartmentsOf (view-model.ts, title = kind + "s"); the pin on the border is another requirement (DED-45).
    satisfy DiagramEditorCapability::DirectedFeatures by RustCoreStructure::ElementModel;
    satisfy DiagramEditorCapability::DirectedFeatures by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::DiagramRootRules by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramEditorCapability::DiagramRootRules by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::FitOnFirstOpen by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::CanvasFocusIndicator by DiagramWebviewStructure::PageEntry;
    satisfy DiagramEditorCapability::CanvasFocusIndicator by RequirementsWebviewStructure::RequirementsPage;
    satisfy DiagramEditorCapability::LessDetailWhenZoomedOut by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::LessDetailWhenZoomedOut by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramEditorCapability::FocusOnTheSelectedElement by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::FocusOnTheSelectedElement by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramEditorCapability::WheelZoomSpeed by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::ArrowKeysPan by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::ArrowKeysPan by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::GhostLineForConnectionTools by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::QuickConnectHandles by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::QuickConnectHandles by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::QuickConnectHandles by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::LinesToEmptySpace by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::LinesToEmptySpace by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::ReconnectLineEnds by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::ReconnectLineEnds by RustCoreEditStructure::RelationEdits;
    satisfy DiagramEditorCapability::PaletteGhostAndInlineNaming by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::PaletteGhostAndInlineNaming by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::InlineRename by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::InlineRename by RustCoreEditStructure::RenameMove;
    satisfy DiagramEditorCapability::ShowDocumentationOnNodes by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::ShowDocumentationOnNodes by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::EditDocumentationInline by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::EditDocumentationInline by RustCoreEditStructure::PlanCore;
    satisfy DiagramEditorCapability::NestByDropping by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::NestByDropping by RustCoreEditStructure::RenameMove;
    satisfy DiagramEditorCapability::ParameterPins by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::ParameterPins by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::ShowAndHidePartsAndPorts by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::ShowAndHidePartsAndPorts by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::DisplayRelatedElements by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::DisplayRelatedElements by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::CopyAndPasteNodes by ExtensionHostDiagramStructure::DiagramLayoutCommands;
    satisfy DiagramEditorCapability::AlignAndDistribute by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::CompartmentVisibility by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::CompartmentVisibility by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy DiagramEditorCapability::Legend by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::Legend by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramEditorCapability::Aspects by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::Aspects by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramEditorCapability::SpecializationAndDependencyTools by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::SpecializationAndDependencyTools by RustCoreEditStructure::RelationEdits;
    satisfy DiagramEditorCapability::DiagramNavigationHistory by ExtensionHostDiagramStructure::DiagramNavigation;
    satisfy DiagramEditorCapability::HighlightOverlayAndDismissal by DiagramWebviewStructure::WebviewSupport;
    satisfy DiagramEditorCapability::HighlightOverlayAndDismissal by McpServerStructure::EditorUiDriver;
    satisfy DiagramEditorCapability::Walkthroughs by ExtensionHostStructure::Activation;
    satisfy DiagramEditorCapability::DecisionsSitBetweenTheirNeighbours by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::LayoutDirection by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::LayoutDirection by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::ActorDefinitionAssociation by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::ActorDefinitionAssociation by RustCoreEditStructure::DiagramTools;
    satisfy DiagramEditorCapability::RequirementContainmentEdges by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::RequirementContainmentEdges by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::InterfaceEdges by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::InterfaceEdges by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::InterfaceEdges by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::InterfaceEdges by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::AlternativesInTheSequenceView by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::AlternativesInTheSequenceView by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::CreateRelationshipFromASelection by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramEditorCapability::CreateRelationshipFromASelection by RustCoreEditStructure::RelationEdits;
    satisfy DiagramEditorCapability::PropertiesPanelForAnyElement by ExtensionHostStructure::SidebarViews;
    satisfy DiagramEditorCapability::PropertiesPanelForAnyElement by ExtensionHostStructure::PropertiesState;
    satisfy DiagramEditorCapability::CanvasTools by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::CanvasTools by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::VisibilityControls by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::VisibilityControls by ExtensionHostDiagramStructure::DiagramLayoutCommands;
    satisfy DiagramEditorCapability::FindInDiagram by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::DisplayPathsAndSelectionModes by ExtensionHostDiagramStructure::DiagramLayoutCommands;
    satisfy DiagramEditorCapability::DisplayPathsAndSelectionModes by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::FrameBannerAndStyle by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::FrameBannerAndStyle by ExtensionHostDiagramStructure::DiagramLayoutCommands;
    satisfy DiagramEditorCapability::DuplicateNodes by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy DiagramEditorCapability::DuplicateNodes by RustCoreEditStructure::RenameMove;
    satisfy DiagramEditorCapability::ActionFlowStartAndDoneNodes by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::ActionFlowStartAndDoneNodes by RustCoreEditStructure::BehaviourEdits;
    satisfy DiagramEditorCapability::StateAuthoring by RustCoreEditStructure::BehaviourEdits;
    satisfy DiagramEditorCapability::StateAuthoring by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::ConnectorKinds by RustCoreEditStructure::RelationEdits;
    satisfy DiagramEditorCapability::ConnectorKinds by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::TimeslicesAndSnapshots by RustCoreEditStructure::BehaviourEdits;
    satisfy DiagramEditorCapability::TimeslicesAndSnapshots by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::UseCasePaletteItems by RustCoreEditStructure::BehaviourEdits;
    satisfy DiagramEditorCapability::UseCasePaletteItems by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::LassoSelect by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::RealPointerGestures by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::MultiSelectWithModifiers by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::QuickConnectHandlesStayReachable by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::OutsideClickConfirmsARoute by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::OutsideClickConfirmsARoute by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::ContextMenuStaysVisible by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::CtrlDragPinsANode by DiagramWebviewStructure::Gestures;
    satisfy DiagramEditorCapability::CtrlDragPinsANode by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::ConnectionSnapPoints by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::SnapPointChoiceAndDragging by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::ResetPositionOfATransition by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::ResetPositionOfATransition by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::LineHops by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::LineHops by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::LayoutOrdersTargetsByCompartmentRows by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::DiagramOpenTime by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy DiagramEditorCapability::OpenInside by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::OpenInside by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy DiagramEditorCapability::ChooseBetweenSeveralDiagrams by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::ChooseBetweenSeveralDiagrams by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy DiagramEditorCapability::NewUnsavedDiagramWhenNoneExists by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::RootOfANewDiagram by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::InheritedMembersInANewDiagram by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::UnsavedNotice by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::LookingInsideNeverWritesAFile by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::NothingInside by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::WaysToOpenInside by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::WaysToOpenInside by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::WaysToOpenInside by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::ShownInFromTheDiagram by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::ShownInFromTheDiagram by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::GoUp by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::GoUp by ExtensionHostDiagramStructure::DiagramNavigation;
    satisfy DiagramEditorCapability::WaysToGoUp by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::WaysToGoUp by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::FocusAfterMovingBetweenLevels by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::WhenEnterAndShiftEnterDoNotMoveBetweenLevels by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::DiagramMarker by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::MarkerIsRecognisableWithoutSightOrColour by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::MarkersDoNotSlowDownOpening by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy DiagramEditorCapability::MarkersDoNotSlowDownOpening by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::NavigationAidsAreNotPartOfTheDiagram by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::Breadcrumb by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::ThePathShowsWhereTheUserCameFrom by ExtensionHostDiagramStructure::DiagramNavigation;
    satisfy DiagramEditorCapability::ConnectedToAndFlowsInProperties by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::ConnectedToAndFlowsInProperties by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::OutsideConnectionsOfTheWholeDiagram by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::FollowAConnection by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::FollowAConnection by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy DiagramEditorCapability::WhatIsInsideInProperties by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramEditorCapability::WhatIsInsideInProperties by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::DrillDownForAgents by McpServerStructure::AgentTools;
    satisfy DiagramEditorCapability::DrillDownForAgents by McpServerStructure::EditorUiDriver;
    satisfy DiagramEditorCapability::DrillDownStateForAgents by McpServerStructure::EditorUiDriver;
    satisfy DiagramEditorCapability::DrillDownStateForAgents by McpServerStructure::AgentTools;
    satisfy DiagramEditorCapability::DrillDownInTheMarkdownPreview by MarkdownPreviewStructure::PreviewScript;
    satisfy DiagramEditorCapability::LabelsOfLinesKeepOffBoxesAndTheirText by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::LabelsOfLinesKeepOffBoxesAndTheirText by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::AParameterIsDrawnOnce by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::ADiagramShowsTheLastNameOfAType by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::ADiagramShowsTheLastNameOfAType by DiagramWebviewStructure::Keyboard;
    satisfy DiagramEditorCapability::ADescriptionUsesTheWidthOfItsBox by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::ATransitionThatIsDrawnIsNotListed by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::TheOutlineOfAGroupIsSeenInsideABox by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::TheFrameBorderAndTheOutlineOfAGroupTakeThePointer by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::TheFrameBorderAndTheOutlineOfAGroupTakeThePointer by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::LinesOfAnAutomaticLayoutDoNotLieOnOneTrack by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramEditorCapability::LinesOfAnAutomaticLayoutDoNotLieOnOneTrack by RustCoreStructure::DiagramCheck;
    satisfy DiagramEditorCapability::LinesOfAnAutomaticLayoutDoNotLieOnOneTrack by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::TheFrameTextStandsAtTheTopOfTheFrame by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::EveryCompartmentRowAndTheDescriptionCanBeSelected by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::EveryCompartmentRowAndTheDescriptionCanBeSelected by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::EveryCompartmentRowAndTheDescriptionCanBeSelected by DiagramWebviewStructure::PaletteAndProperties;
    satisfy DiagramEditorCapability::QuickHandleClickAndKeyboard by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::QuickHandleClickAndKeyboard by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramEditorCapability::SequenceViewQuickHandles by DiagramWebviewStructure::Renderer;
    satisfy DiagramEditorCapability::SequenceViewQuickHandles by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramEditorCapability::SequenceViewQuickHandles by RustCoreEditStructure::BehaviourEdits;
    // derived from 90 of 131 requirements (leaves of DiagramWebview satisfy them); not a judgement of its own
    satisfy DiagramEditorCapability by DiagramWebviewStructure::DiagramWebview;
    // derived from 66 of 131 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy DiagramEditorCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 24 of 131 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy DiagramEditorCapability by RustCoreStructure::RustCore;
    // derived from 3 of 131 requirements (leaves of McpServer satisfy them); not a judgement of its own
    satisfy DiagramEditorCapability by McpServerStructure::McpServer;
}

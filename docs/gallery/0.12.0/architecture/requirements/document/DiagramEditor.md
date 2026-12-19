# DiagramEditor <!-- qn: SysMLEditorRequirements::DiagramEditor -->

1 **DGE diagramEditorCapability** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability -->

The webview diagram editor: viewing, laying out, authoring, and editing diagrams of the model.

1.1 **DGE-01 diagramEditorOpensDiagramFiles** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::diagramEditorOpensDiagramFiles -->

Opening a `.sysmld` file SHALL open it in a graphical custom editor inside VS Code, which renders its referenced elements using live data from the SysML model. The editor SHALL participate in VS Code's dirty state, save, revert, undo, and redo.

- Satisfied by: diagramCustomEditor

1.1.1 **DGE-01.1 openDiagram** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::diagramEditorOpensDiagramFiles::openDiagram -->

WHEN the user opens `vehicle.sysmld` THEN a graphical editor tab shows the stored nodes and edges, labeled with current names and types from the model

1.2 **DGE-02 supportedDiagramKinds** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::supportedDiagramKinds -->

The editor SHALL support at minimum: a General View (definitions, usages, and specialization/composition/typing relationships), an Interconnection View (parts, ports, and connections nested within a part), and a Requirements View (requirements with satisfy, verify, and derivation relationships). Notation SHALL follow the SysML v2 graphical notation for the supported element kinds (compartmented boxes, kind keyword in guillemets, port squares on borders).

- Satisfied by: diagramViewModelBuilder, svgNotation, structureLayout

1.2.1 **DGE-02.1 interconnectionView** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::supportedDiagramKinds::interconnectionView -->

WHEN an Interconnection View of part `vehicle` is open THEN nested parts render inside `vehicle`, ports render on their owner's border, and connections render as edges between ports

1.3 **DGE-03 layoutEditing** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::layoutEditing -->

The user SHALL be able to select (single and multi), move, resize, and auto-lay-out nodes, route edges, and pan and zoom. Layout edits SHALL modify only the diagram file.

- Satisfied by: gestureEngine, structureLayout, edgeRouter, diagramCustomEditor

1.3.1 **DGE-03.1 resizeNode** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::layoutEditing::resizeNode -->

WHEN the user resizes a node THEN the new size persists after save and reopen, and no `.sysml` file changes

1.4 **DGE-04 addExistingElements** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::addExistingElements -->

The user SHALL be able to add existing model elements to a diagram by dragging from the tree view onto the diagram or by "Add to Diagram" in the tree's context menu, without changing the model. The diagram toolbar SHALL NOT have a "Show Element…" button.

- Satisfied by: treeProvider, svgNotation, diagramAuthoring, diagramCommandBinding

1.4.1 **DGE-04.1 dragFromTree** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::addExistingElements::dragFromTree -->

WHEN the user drags part def `Wheel` from the tree onto a diagram of any kind THEN a `Wheel` node appears at the pointer and only the diagram file changes

1.4.2 **DGE-04.2 noShowElementButton** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::addExistingElements::noShowElementButton -->

WHEN the user opens a diagram THEN the toolbar has no "Show Element…" button

1.5 **DGE-05 removeFromDiagram** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::removeFromDiagram -->

The user SHALL be able to remove an element from a diagram without changing the model. The Delete key SHALL perform this action.

- Satisfied by: diagramAuthoring

1.5.1 **DGE-05.1 removeFromDiagram** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::removeFromDiagram::removeFromDiagram -->

WHEN the user chooses "Remove from Diagram" on `engine` THEN the node is removed from the diagram and the `.sysml` file is unchanged

1.6 **DGE-06 themeAndAccessibility** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::themeAndAccessibility -->

The editor SHALL use VS Code theme colors, support light, dark, and high-contrast themes, and support keyboard operation for selection and removal.

- Satisfied by: svgNotation, gestureEngine

1.6.1 **DGE-06.1 keyboardDelete** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::themeAndAccessibility::keyboardDelete -->

WHEN a node is selected and the user presses Delete THEN "Remove from Diagram" is performed

1.7 **DGE-07 autoLayoutOfTheSelection** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::autoLayoutOfTheSelection -->

When nodes are selected, Auto-layout SHALL arrange only the selected nodes and the lines between them; unselected nodes SHALL keep their positions, and lines joining a selected and an unselected node SHALL be re-routed. With nothing selected, Auto-layout SHALL arrange the whole diagram.

- Satisfied by: selectionLayout, diagramAuthoring

1.7.1 **DGE-07.1 selectedNodesOnly** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::autoLayoutOfTheSelection::selectedNodesOnly -->

WHEN three of eight nodes are selected and the user runs Auto-layout THEN only those three nodes move, keeping their group near its previous position without overlapping unselected nodes, and the other five nodes stay where they were

1.8 **DGE-08 draggingLines** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::draggingLines -->

Every drawn line with a stored route (for example transitions, successions, flows, connections, satisfy and verify), but not derived lines (composition, typing) or sequence messages, SHALL be adjustable as an orthogonal route, following draw.io conventions. Route changes are layout: they SHALL change only the diagram file and are saved when the user saves the diagram.

- Satisfied by: edgeRouter, diagramAuthoring

1.8.1 **DGE-08.1 dragASegment** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::draggingLines::dragASegment -->

WHEN the user drags a segment of a line THEN the segment moves perpendicular to its direction, the adjacent segments stretch to stay orthogonal, and the line stays attached to the borders of its two nodes

1.8.2 **DGE-08.2 dragBeyondANode** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::draggingLines::dragBeyondANode -->

WHEN the user drags an end segment past the edge of the node it connects to THEN bend points are added so the route goes around the node and still meets its border orthogonally

1.8.3 **DGE-08.3 addABendPoint** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::draggingLines::addABendPoint -->

WHEN the user double-clicks on a line, or drags the handle shown at the middle of a segment THEN a bend point is added there and the route stays orthogonal

1.8.4 **DGE-08.4 nodeMovedTheUsersRouteKeepsItsBends** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::draggingLines::nodeMovedTheUsersRouteKeepsItsBends -->

WHEN an end node of a line with a user-shaped route is moved or resized THEN the route keeps its bends and stays attached: only its end segments are adjusted to meet the node's border orthogonally, and a computed route replaces it only when no valid adjusted route exists

1.8.5 **DGE-08.5 removeBendPoints** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::draggingLines::removeBendPoints -->

WHEN the user drags a segment back into line with its neighbours so that two consecutive segments are collinear THEN the redundant bend points are removed

1.9 **DGE-09 adjustableLabels** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::adjustableLabels -->

Labels drawn on lines (names, guards, triggers, effects, keywords such as `«include»`) SHALL be movable and resizable by dragging a handle, and SHALL wrap their text within their width by default. Right-clicking a label handle SHALL offer "Reset Position and Size" and a "Wrap Text" check toggle.

- Satisfied by: edgeRouter

1.9.1 **DGE-09.1 labelLayoutIsStoredAsLayout** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::adjustableLabels::labelLayoutIsStoredAsLayout -->

WHEN the user moves, resizes or changes wrapping of a label THEN only the diagram file changes, the change is saved when the user saves the diagram, and the label's text still comes from the model

1.9.2 **DGE-09.2 moveAndResizeALabel** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::adjustableLabels::moveAndResizeALabel -->

WHEN the user drags a transition's label away from the line and widens it THEN the label stays at the new place and size relative to its line when the line or its nodes move, and after save and reopen

1.9.3 **DGE-09.3 resetALabel** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::adjustableLabels::resetALabel -->

WHEN the user right-clicks the label's handle and chooses "Reset Position and Size" THEN the label returns to its computed place and size

1.9.4 **DGE-09.4 turnWrappingOff** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::adjustableLabels::turnWrappingOff -->

WHEN the user right-clicks the label's handle and unchecks "Wrap Text" THEN the label shows its text on one line, ignoring its width

1.10 **DGE-10 addElementsFromPalette** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::addElementsFromPalette -->

The editor SHALL provide a palette of element and relationship kinds valid for the diagram kind. Creating an element from the palette SHALL create the corresponding SysML element in the model (owned by the element the user dropped it into, or the diagram's root element) and place it on the diagram.

- Satisfied by: diagramShell, diagramAuthoring, diagramCustomEditor, memberEditor

1.10.1 **DGE-10.1 addPartToAPartDef** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::addElementsFromPalette::addPartToAPartDef -->

WHEN the user drags "Part" from the palette into part def `Vehicle` and names it `engine` THEN `part engine;` is inserted inside `Vehicle`'s body in the `.sysml` file, and a node for `engine` appears inside `Vehicle` on the diagram

1.10.2 **DGE-10.2 addConnection** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::addElementsFromPalette::addConnection -->

WHEN the user draws a connection between ports `engine.drive` and `transmission.input` THEN a `connect engine.drive to transmission.input;` declaration is added to the common owner, and an edge appears

1.11 **DGE-11 deleteFromModel** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::deleteFromModel -->

The editor SHALL provide "Delete from Model", distinct from "Remove from Diagram", which deletes the SysML element and its owned members from the source and removes it from all open diagrams. It SHALL require an explicit command, and confirmation, preceded by a report of direct and indirect effects (also opened by Alt+Delete), when the element has owned members or is referenced elsewhere.

- Satisfied by: diagramCustomEditor, modelInteraction, deleteImpactAnalyzer, memberEditor

1.11.1 **DGE-11.1 deleteFromModel** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::deleteFromModel::deleteFromModel -->

WHEN the user chooses "Delete from Model" on `engine` and confirms THEN `part engine ...;` (including its body) is removed from the `.sysml` file and the node disappears from every open diagram

1.11.2 **DGE-11.2 deleteKeyDoesNotDeleteFromModel** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::deleteFromModel::deleteKeyDoesNotDeleteFromModel -->

WHEN a node is selected and the user presses Delete THEN the node is removed from the diagram only and the `.sysml` file is unchanged

1.11.3 **DGE-11.3 impactReport** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::deleteFromModel::impactReport -->

WHEN the user presses Alt+Delete on a node that is referenced elsewhere THEN a report lists the references and relationships that would be affected before confirmation

1.12 **DGE-12 inlineAndPropertyEditing** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::inlineAndPropertyEditing -->

The user SHALL be able to rename elements inline on the diagram and edit common properties (name, short name, type, multiplicity, documentation) in a properties panel; these edits SHALL modify the SysML text.

- Satisfied by: diagramShell, modelInteraction, propertyEditor, refactorEditor

1.12.1 **DGE-12.1 changeType** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::inlineAndPropertyEditing::changeType -->

WHEN the user sets the type of `engine` to `Engine` in the properties panel THEN the declaration becomes `part engine : Engine;`

1.13 **DGE-13 inheritedFeaturesAreReadOnly** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::inheritedFeaturesAreReadOnly -->

When a diagram shows a feature that a usage inherits from its definition, the feature SHALL be drawn as inherited and SHALL NOT be deleted, renamed, or retyped from that usage, by a person or by an agent. The refusal SHALL offer navigation to the definition. Adding a feature inside a usage SHALL add it to that usage only and SHALL NOT change the definition.

- Satisfied by: modelService, editToolHandlers, toolDispatcher, memberEditor, refactorEditor, svgNotation

1.13.1 **DGE-13.1 deleteRefused** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::inheritedFeaturesAreReadOnly::deleteRefused -->

WHEN `part vehicle1 : Vehicle` shows `engine`, which is declared in `Vehicle`, and the user chooses "Delete from Model" on it THEN nothing is deleted, and a message explains that `engine` is inherited from `Vehicle` and offers "Go to Definition"

1.13.2 **DGE-13.2 addGoesToTheUsage** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::inheritedFeaturesAreReadOnly::addGoesToTheUsage -->

WHEN the user drags "Part" from the palette into `vehicle1` and names it `battery` THEN `part battery;` is added inside the body of `vehicle1`, `Vehicle` is unchanged, and other usages of `Vehicle` do not show `battery`

1.13.3 **DGE-13.3 agentEditRefused** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::inheritedFeaturesAreReadOnly::agentEditRefused -->

WHEN an agent calls delete-element on the inherited `engine` of `vehicle1` THEN the tool returns an error naming the definition that declares it, and no file changes

1.14 **DGE-14 requirementRelationshipsOnDiagrams** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::requirementRelationshipsOnDiagrams -->

The Requirements View palette SHALL offer satisfy, verify, and derivation relationships, and drawing one SHALL produce the same text as the requirements editor.

- Satisfied by: diagramCustomEditor, requirementEditor, diagramAuthoring

1.14.1 **DGE-14.1 drawDerivation** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::requirementRelationshipsOnDiagrams::drawDerivation -->

WHEN the user draws a derivation edge from `massLimit` to `chassisMass` on a Requirements View THEN a `#derivation connection` is added to the model and the edge appears

1.15 **DGE-15 actionFlowView** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::actionFlowView -->

The editor SHALL support an Action Flow View that shows the actions nested in an action, their successions and control nodes (start, done, fork, join, decide, merge), and the flows between their parameters, in SysML v2 graphical notation.

- Satisfied by: diagramViewModelBuilder, svgNotation, structureLayout

1.15.1 **DGE-15.1 successionCase** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::actionFlowView::successionCase -->

WHEN an Action Flow View of an action containing `first start; then action provide; then action deliver;` is open THEN `provide` and `deliver` are shown as action nodes connected in that order, starting from the start node

1.15.2 **DGE-15.2 decision** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::actionFlowView::decision -->

WHEN the action contains a `decide` node with guarded successions THEN the decision node is shown with one outgoing edge per branch, labeled with its guard

1.16 **DGE-16 stateTransitionView** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::stateTransitionView -->

The editor SHALL support a State Transition View that shows the states nested in a state, their entry, do, and exit actions, and the transitions between them labeled with trigger, guard, and effect.

- Satisfied by: diagramViewModelBuilder, svgNotation, structureLayout

1.16.1 **DGE-16.1 transitionCase** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::stateTransitionView::transitionCase -->

WHEN a State Transition View of a state containing `transition off_to_on first off accept TurnOn then on;` is open THEN `off` and `on` are shown as state nodes joined by an edge labeled `TurnOn`

1.16.2 **DGE-16.2 nestedStates** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::stateTransitionView::nestedStates -->

WHEN a state contains nested states THEN the nested states are drawn inside their owner

1.17 **DGE-17 sequenceView** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::sequenceView -->

The editor SHALL support a Sequence View that shows the parts taking part in an interaction as lifelines and the messages between them in time order.

- Satisfied by: diagramViewModelBuilder, sequenceLayout, svgNotation

1.17.1 **DGE-17.1 messagesInOrder** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::sequenceView::messagesInOrder -->

WHEN a Sequence View of an occurrence containing two `message` usages ordered by succession is open THEN each participating part is a lifeline, and the two messages are drawn as arrows between lifelines, the earlier one above the later one

1.18 **DGE-18 useCasesInTheGeneralView** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::useCasesInTheGeneralView -->

The General View SHALL show use case definitions and usages, their subject and actors, and include relationships, in SysML v2 graphical notation.

- Satisfied by: diagramViewModelBuilder, svgNotation

1.18.1 **DGE-18.1 useCaseWithActor** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::useCasesInTheGeneralView::useCaseWithActor -->

WHEN a General View shows a use case that declares `actor driver : Driver;` THEN the use case and the actor are shown, connected to each other

1.19 **DGE-19 editActionsFromTheActionFlowView** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editActionsFromTheActionFlowView -->

The Action Flow View SHALL provide a palette to add actions and control nodes and to draw successions between them, and SHALL allow deleting them from the model. Each edit SHALL be written to the SysML text under the model-synchronization rules.

- Satisfied by: diagramCustomEditor, behaviorEditor, diagramAuthoring

1.19.1 **DGE-19.1 addAction** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editActionsFromTheActionFlowView::addAction -->

WHEN the user drags "Action" from the palette into action `deliverOrder` and names it `pack` THEN `action pack;` is inserted in the body of `deliverOrder` and a `pack` node appears

1.19.2 **DGE-19.2 drawSuccession** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editActionsFromTheActionFlowView::drawSuccession -->

WHEN the user draws a succession from `pack` to `ship` THEN `first pack then ship;` is added to the owning action and the edge appears

1.20 **DGE-20 editStatesFromTheStateTransitionView** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editStatesFromTheStateTransitionView -->

The State Transition View SHALL provide a palette to add states and to draw transitions between them, SHALL allow editing a transition's trigger, guard, and effect as text in the properties panel, and SHALL allow deleting states and transitions from the model.

- Satisfied by: diagramCustomEditor, behaviorEditor, modelInteraction

1.20.1 **DGE-20.1 addState** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editStatesFromTheStateTransitionView::addState -->

WHEN the user drags "State" from the palette into state `operating` and names it `idle` THEN `state idle;` is inserted in the body of `operating` and an `idle` node appears

1.20.2 **DGE-20.2 drawTransition** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editStatesFromTheStateTransitionView::drawTransition -->

WHEN the user draws a transition from `off` to `on` and enters trigger `TurnOn` THEN a transition declaration `first off accept TurnOn then on` is added to the owning state and the labeled edge appears

1.20.3 **DGE-20.3 invalidGuardText** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editStatesFromTheStateTransitionView::invalidGuardText -->

WHEN the user enters guard text that is not a valid expression THEN the edit is refused with the syntax error, and the text is unchanged

1.21 **DGE-21 editMessagesFromTheSequenceView** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editMessagesFromTheSequenceView -->

The Sequence View SHALL allow adding a message between two lifelines and deleting a message from the model. The vertical order of messages SHALL always reflect the model's time order.

- Satisfied by: diagramCustomEditor, behaviorEditor, sequenceLayout

1.21.1 **DGE-21.1 addMessage** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editMessagesFromTheSequenceView::addMessage -->

WHEN the user draws a message from lifeline `driver` to lifeline `vehicle` THEN a `message` declaration from `driver` to `vehicle` is added to the interaction, ordered after the existing messages, and the arrow appears below them

1.21.2 **DGE-21.2 timeOrderIsNotEditableByDragging** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editMessagesFromTheSequenceView::timeOrderIsNotEditableByDragging -->

WHEN the user drags a message above an earlier message THEN the message returns to its position in time order and no file changes

1.22 **DGE-22 layoutOfBehaviourDiagrams** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::layoutOfBehaviourDiagrams -->

In the Action Flow, State Transition, and Sequence views the user SHALL be able to arrange nodes, add existing elements, and remove elements from the diagram without changing the model, as in the other diagram kinds.

- Satisfied by: gestureEngine, diagramAuthoring

1.22.1 **DGE-22.1 moveAState** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::layoutOfBehaviourDiagrams::moveAState -->

WHEN the user moves a state node and saves THEN only the `.sysmld` file changes

1.23 **DGE-23 segmentDragRoutesAroundNodes** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::segmentDragRoutesAroundNodes -->

Dragging a line segment past a node SHALL route the line around the side of that node and keep it orthogonal. This is a layout edit, saved with the diagram.

- Satisfied by: edgeRouter, diagramViewModelBuilder

1.23.1 **DGE-23.1 dragPastAState** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::segmentDragRoutesAroundNodes::dragPastAState -->

WHEN the user drags the horizontal segment of `test` to `Packaged` below `test` THEN the route goes around the side of `test` and does not reset to the computed route

1.24 **DGE-24 bendDragFlipsTheCorner** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::bendDragFlipsTheCorner -->

Dragging a bend SHALL move the corner to the pointer, move its two adjacent segments with it, and flip the corner when the pointer crosses to the other side. The route SHALL stay a simple orthogonal path attached to the node border. This is a layout edit.

- Satisfied by: edgeRouter

1.24.1 **DGE-24.1 cornerBesideTheEndNode** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::bendDragFlipsTheCorner::cornerBesideTheEndNode -->

WHEN the user drags the lower-left corner down and right beside `test` THEN the route has no extra segments, does not cross itself, and leaves `test` from the nearer side

1.25 **DGE-25 noFlickerOnRelease** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::noFlickerOnRelease -->

After a drag of a line, node, or label is released, the preview SHALL stay drawn until the host confirms or rejects the edit. On rejection the last committed state SHALL be restored.

- Satisfied by: svgNotation, diagramCustomEditor

1.25.1 **DGE-25.1 releaseALineDrag** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::noFlickerOnRelease::releaseALineDrag -->

WHEN the user releases a dragged line THEN the old route is never drawn again between release and confirmation

1.26 **DGE-26 clickALabelSelectsItsLine** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::clickALabelSelectsItsLine -->

A click on a label's drawn text box SHALL select the label's line and show the label handles at once. Only the enlarged handle area SHALL need the line to be selected. Labels SHALL be drawn above nodes.

- Satisfied by: edgeRouter, svgNotation

1.26.1 **DGE-26.1 resizeInOneGo** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::clickALabelSelectsItsLine::resizeInOneGo -->

WHEN the user clicks the label of an unselected transition and then resizes it THEN the label is selected by the first click and resized without selecting the line first

1.27 **DGE-27 selectedLineHighlight** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::selectedLineHighlight -->

A selected line SHALL be drawn with a wide translucent stroke in the selection colour behind it, in light, dark, and high-contrast themes. Handles SHALL stay above the highlight.

- Satisfied by: svgNotation

1.27.1 **DGE-27.1 selectAStraightLine** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::selectedLineHighlight::selectAStraightLine -->

WHEN the user selects a straight transition THEN a highlight runs along the whole line

1.28 **DGE-28 labelsDoNotOverlapAfterAutoLayout** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::labelsDoNotOverlapAfterAutoLayout -->

Auto-layout SHALL wrap each label to a default width, reserve space for it, give each self-transition its own loop, and place each label beside its own loop or segment. The number of labels overlapping other labels SHALL be 0.

- Satisfied by: edgeRouter, structureLayout

1.28.1 **DGE-28.1 manySelfTransitions** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::labelsDoNotOverlapAfterAutoLayout::manySelfTransitions -->

WHEN the user runs Auto-layout on a state with many self-transitions that have long labels THEN no two labels overlap and no label runs past the frame

1.29 **DGE-29 transitionsBetweenNestedStates** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::transitionsBetweenNestedStates -->

Drawing a transition or succession SHALL work when an end is a state or action nested below the owner. The text SHALL use a dotted path and the owner SHALL be the nearest common ancestor. When an end is unreachable the message SHALL say why. This is a model edit, saved at once.

- Satisfied by: diagramCustomEditor, behaviorEditor

1.29.1 **DGE-29.1 nestedEnd** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::transitionsBetweenNestedStates::nestedEnd -->

WHEN the user draws a transition from `idle` to `operating.high` THEN `transition first idle then operating.high;` is written and no "out of date" message is shown

1.29.2 **DGE-29.2 unnamedControlNode** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::transitionsBetweenNestedStates::unnamedControlNode -->

WHEN the user draws a succession from an action to an unnamed `fork`, `join`, `decide` or `merge` THEN the node is named with the next free name of its kind in its owner (`fork;` becomes `fork fork1;`, keeping the statements and comments after it) and the succession is written with that name, as one edit and one undo step, and the node stays drawn in place; where naming is impossible the message says why

1.29.3 **DGE-29.3 unreachableEnd** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::transitionsBetweenNestedStates::unreachableEnd -->

WHEN an end cannot be reached from the owner THEN the message names the end and the reason

1.30 **DGE-30 directedFeatures** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::directedFeatures -->

The model SHALL record the direction of `in`, `out`, and `inout` features. Compartments SHALL show them as "parameters" with the direction.

- Satisfied by: elementGraph, propertyEditor, svgNotation

1.30.1 **DGE-30.1 directedFeatureCompartment** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::directedFeatures::directedFeatureCompartment -->

WHEN a part definition has `in scanCommand : ShipCommand;` THEN its "parameters" compartment shows `in scanCommand : ShipCommand`

1.31 **DGE-31 diagramRootRules** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::diagramRootRules -->

"New Diagram…" SHALL offer only the kinds that fit the root: Interconnection needs a part, item, interface, or connection definition or usage. Opening a diagram with an invalid root SHALL show a message with the actions "Change root" and "Convert to General".

- Satisfied by: diagramAuthoring, diagramCustomEditor

1.31.1 **DGE-31.1 packageRoot** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::diagramRootRules::packageRoot -->

WHEN the user opens an Interconnection diagram rooted at a package THEN a message explains that it needs a part definition or usage, with "Change root" and "Convert to General"

1.31.2 **DGE-31.2 kindChoice** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::diagramRootRules::kindChoice -->

WHEN the user runs "New Diagram…" on a package THEN Interconnection is not offered

1.32 **DGE-32 fitOnFirstOpen** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::fitOnFirstOpen -->

A diagram with no stored view SHALL be fitted to the window on open. A stored zoom and pan SHALL be kept.

- Satisfied by: svgNotation, diagramShell

1.32.1 **DGE-32.1 newDiagram** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::fitOnFirstOpen::newDiagram -->

WHEN the user opens a diagram with no stored view THEN all content is visible and centered

1.33 **DGE-33 canvasFocusIndicator** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::canvasFocusIndicator -->

The canvas SHALL NOT show a focus border on mouse focus. Keyboard focus SHALL show a thin inset line that does not look like a selection. The requirements editor SHALL be checked for the same border.

- Satisfied by: svgNotation, requirementsDocumentView

1.33.1 **DGE-33.1 clickTheCanvas** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::canvasFocusIndicator::clickTheCanvas -->

WHEN the user clicks the canvas THEN no blue border is drawn

1.34 **DGE-34 wheelZoomSpeed** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::wheelZoomSpeed -->

The wheel zoom per step SHALL be 1.5 times the earlier exponent, symmetric for zoom in and out. Toolbar zoom steps and panning speed SHALL not change.

- Satisfied by: gestureEngine

1.34.1 **DGE-34.1 zoomInAndOut** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::wheelZoomSpeed::zoomInAndOut -->

WHEN the user scrolls one step in and one step out THEN the zoom returns to its start value

1.35 **DGE-35 arrowKeysPan** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::arrowKeysPan -->

When the canvas has focus and nothing is selected, the arrow keys SHALL pan the view by 40 px per press (larger with Shift), repeating while held. With a selection, arrow keys SHALL nudge as before. Escape SHALL clear the selection. Panning SHALL NOT happen while a text input has focus. Panning is a view change, not saved as a model edit.

- Satisfied by: gestureEngine

1.35.1 **DGE-35.1 panWithNothingSelected** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::arrowKeysPan::panWithNothingSelected -->

WHEN the user presses the left arrow with nothing selected THEN the view pans 40 px

1.35.2 **DGE-35.2 nudgeWithSelection** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::arrowKeysPan::nudgeWithSelection -->

WHEN a node is selected and the user presses an arrow key THEN the node is nudged and the view does not pan

1.36 **DGE-36 ghostLineForConnectionTools** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::ghostLineForConnectionTools -->

Every connection tool SHALL show a dashed orthogonal preview with an arrowhead from the source to the pointer, highlight a valid target and snap to its border, show the not-allowed cursor over an invalid target, and cancel on Escape or right-click. The preview is on screen only.

- Satisfied by: gestureEngine, svgNotation

1.36.1 **DGE-36.1 validTarget** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::ghostLineForConnectionTools::validTarget -->

WHEN the user starts a succession and moves over a valid action THEN that action is highlighted and the preview snaps to its border

1.36.2 **DGE-36.2 cancel** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::ghostLineForConnectionTools::cancel -->

WHEN the user presses Escape while connecting THEN the preview is removed and nothing is written

1.37 **DGE-37 quickConnectHandles** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::quickConnectHandles -->

Hovering or keyboard-selecting a state, an Action Flow node (action, decision, merge, fork, join, start, final, subject to its allowed sides) or a Sequence View lifeline SHALL show a small box at each allowed side, kept for a 200 ms grace after the pointer leaves. Dragging from one SHALL start a connection leaving from that side with the ghost line and highlighted valid targets. Dropping on a node SHALL write the relation like the palette tool. Dropping on empty canvas SHALL open a picker of valid node kinds, most likely first; choosing one SHALL create the node and the line as one model edit and one undo step, saved at once. Escape SHALL cancel and write nothing.

- Satisfied by: gestureEngine, svgNotation

1.37.1 **DGE-37.1 handleToAnotherState** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::quickConnectHandles::handleToAnotherState -->

WHEN the user drags from the right handle of `idle` onto `running` THEN `transition first idle then running;` is written and the route leaves from the right side

1.37.2 **DGE-37.2 handleToEmptyCanvas** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::quickConnectHandles::handleToEmptyCanvas -->

WHEN the user drags from the bottom handle of an action to empty canvas and chooses Decision THEN the decision and the succession to it are written together and one undo removes both

1.38 **DGE-38 linesToEmptySpace** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::linesToEmptySpace -->

Releasing a connection over empty canvas SHALL keep the ghost line and show a quick bar at its end with the node kinds valid for the diagram and line. Choosing one SHALL create the node and the line as one model edit and one undo step. Escape or a click elsewhere SHALL cancel. A line without a target SHALL never be written.

- Satisfied by: svgNotation, diagramAuthoring, diagramCustomEditor

1.38.1 **DGE-38.1 actionFlowSuccession** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::linesToEmptySpace::actionFlowSuccession -->

WHEN the user releases a succession over empty canvas and chooses Fork THEN the fork and the succession to it are written together

1.38.2 **DGE-38.2 cancel** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::linesToEmptySpace::cancel -->

WHEN the user presses Escape with the quick bar open THEN nothing is written

1.39 **DGE-39 reconnectLineEnds** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::reconnectLineEnds -->

A selected line SHALL show a handle at each end. Dragging one SHALL show the ghost line and highlight valid targets. Dropping on a valid node SHALL rewrite that end in the text and keep the rest of the statement. Dropping on empty canvas or an invalid node SHALL snap back. This is a model edit, saved at once.

- Satisfied by: svgNotation, modelService, diagramCustomEditor

1.39.1 **DGE-39.1 retargetASuccession** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::reconnectLineEnds::retargetASuccession -->

WHEN the user drags the target end of `detectThreat` to `engageDefenses` onto a fork THEN the `then` target is rewritten and the rest of the statement is unchanged

1.39.2 **DGE-39.2 flowToAFork** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::reconnectLineEnds::flowToAFork -->

WHEN the user drags an item flow end onto a fork THEN the not-allowed cursor shows a tooltip saying flows connect features

1.40 **DGE-40 paletteGhostAndInlineNaming** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::paletteGhostAndInlineNaming -->

Choosing a palette tool SHALL show a ghost with a default name following the pointer. Clicking the canvas SHALL place it and open an inline input with the name selected. Enter or a click elsewhere SHALL write the element with the typed name as one model edit saved at once. Escape SHALL cancel and write nothing. The quick input box SHALL NOT be used. Unnamed elements (Fork, Join, Decide, Merge) SHALL be placed without the input. Name errors SHALL show under the input.

- Satisfied by: diagramShell, svgNotation, diagramAuthoring

1.40.1 **DGE-40.1 placeAState** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::paletteGhostAndInlineNaming::placeAState -->

WHEN the user picks State, clicks the canvas, types `idle`, and presses Enter THEN `state idle;` is written in the owner

1.40.2 **DGE-40.2 duplicateName** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::paletteGhostAndInlineNaming::duplicateName -->

WHEN the typed name already exists in the owner THEN an error shows under the input and nothing is written

1.40.3 **DGE-40.3 escape** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::paletteGhostAndInlineNaming::escape -->

WHEN the user presses Escape in the input THEN nothing is written and the ghost is removed

1.41 **DGE-41 inlineRename** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::inlineRename -->

Double-clicking an element's name SHALL open an inline input with the name selected. Enter or a click outside SHALL save a model rename with references updated; Escape SHALL cancel. Inherited elements SHALL NOT offer the input and SHALL have a tooltip saying why.

- Satisfied by: svgNotation, diagramShell, refactorEditor

1.41.1 **DGE-41.1 clickOutsideSaves** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::inlineRename::clickOutsideSaves -->

WHEN the user edits the name and clicks outside THEN the rename is saved

1.42 **DGE-42 showDocumentationOnNodes** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::showDocumentationOnNodes -->

A node SHALL show the first `doc` of its element in a description area below the name, wrapped and clipped with an ellipsis, with the full text in the tooltip. Inherited elements are read-only.

- Satisfied by: svgNotation, diagramViewModelBuilder

1.42.1 **DGE-42.1 longDoc** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::showDocumentationOnNodes::longDoc -->

WHEN a doc is longer than the node THEN it is clipped with an ellipsis and the tooltip shows the full text

1.43 **DGE-43 editDocumentationInline** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editDocumentationInline -->

Double-clicking the description SHALL open a multi-line inline input: Enter or a click outside saves, Shift+Enter adds a line, Escape cancels. Saving SHALL rewrite or add the `doc` comment (model edit, saved at once); an empty result removes it; `*/` is stored as `*/`. Elements without a doc SHALL have "Add Description" in the context menu. A per-diagram toggle SHALL show or hide descriptions, stored as diagram style (layout edit).

- Satisfied by: svgNotation, diagramShell, propertyEditor

1.43.1 **DGE-43.1 editADoc** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editDocumentationInline::editADoc -->

WHEN the user double-clicks the description, types text, and presses Enter THEN the element's `doc /* … */` has the new text

1.43.2 **DGE-43.2 emptyRemoves** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editDocumentationInline::emptyRemoves -->

WHEN the user clears the text and presses Enter THEN the `doc` is removed

1.43.3 **DGE-43.3 hideDescriptions** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::editDocumentationInline::hideDescriptions -->

WHEN the user turns the toggle off THEN descriptions are hidden, the `.sysml` file is unchanged, and the diagram is marked changed

1.44 **DGE-44 nestByDropping** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::nestByDropping -->

Dropping a state, action, or part onto a node of a kind that can own it SHALL move its declaration into that node (model edit, saved at once, undoable), only after a deliberate drop. Moving a node out SHALL move it one level up, to its parent's owner. References SHALL be rewritten to still resolve or the move SHALL be refused with a reason. Inherited elements SHALL NOT be movable from a usage.

- Satisfied by: gestureEngine, modelService, memberEditor

1.44.1 **DGE-44.1 nestAState** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::nestByDropping::nestAState -->

WHEN the user drops `test` onto the state `big` THEN the declaration of `test` is inside `big` and moving `big` moves `test`

1.44.2 **DGE-44.2 deliberateDrop** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::nestByDropping::deliberateDrop -->

WHEN the pointer is at least 12 px inside the target and the target has been highlighted for 400 ms THEN the drop nests, and the highlight appeared only then

1.44.3 **DGE-44.3 moveOut** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::nestByDropping::moveOut -->

WHEN the whole box of a nested node ends outside its parent (a small overshoot stays a clamped layout move) THEN the declaration moves to the parent's owner, or the move is refused when there is none

1.44.4 **DGE-44.4 edgeOfASibling** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::nestByDropping::edgeOfASibling -->

WHEN the user releases a state with the pointer within 12 px of another state's border, or before the target has been highlighted for 400 ms THEN nothing is nested and the move is a layout edit

1.44.5 **DGE-44.5 refusedMove** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::nestByDropping::refusedMove -->

WHEN a reference cannot be rewritten THEN the move is refused and the message gives the reason

1.45 **DGE-45 parameterPins** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::parameterPins -->

In Action Flow, an action's directed features (own and inherited) SHALL be drawn as pins on its border, inputs left or top and outputs right or bottom, labelled with the name and with the type in the tooltip. Item flows SHALL connect pin to pin with the item type as label. New and reconnected flows SHALL be able to target a pin and write the dotted feature path. Pins SHALL be placed by ELK as ports and be slidable along the border (layout edit). Inherited pins SHALL be read-only.

- Satisfied by: svgNotation, diagramViewModelBuilder, diagramAuthoring

1.45.1 **DGE-45.1 pinToPinFlow** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::parameterPins::pinToPinFlow -->

WHEN the user drags a flow from pin `scanReport` of `detectThreat` to pin `report` of `engageDefenses` THEN `flow from detectThreat.scanReport to engageDefenses.report;` is written

1.45.2 **DGE-45.2 slideAPin** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::parameterPins::slideAPin -->

WHEN the user slides a pin along the border THEN only the diagram changes

1.46 **DGE-46 showAndHidePartsAndPorts** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::showAndHidePartsAndPorts -->

A node command SHALL list the direct parts and ports of the selected element, own and inherited, with a tick for each one drawn. Ticking adds the node and its lines; unticking removes only the node and its lines from the diagram. This is a layout edit; the model text SHALL NOT change.

- Satisfied by: diagramCommandBinding, diagramViewModelBuilder

1.46.1 **DGE-46.1 showPorts** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::showAndHidePartsAndPorts::showPorts -->

WHEN the user selects `Frigate`, opens Show/Hide Parts and Ports and ticks `radarPort` THEN `radarPort` is drawn on the border of `Frigate` and the `.sysml` text is unchanged

1.46.2 **DGE-46.2 hideAPart** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::showAndHidePartsAndPorts::hideAPart -->

WHEN the user unticks `engine` THEN `engine` and its lines leave the diagram and stay in the model

1.47 **DGE-47 displayRelatedElements** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::displayRelatedElements -->

A node command SHALL ask for relation kinds among those present for the selected element (connections, flows, specialization, typing, satisfy, verify, derivation, ownership) and add the related nodes and lines not yet drawn, laid out near the source. This is a layout edit.

- Satisfied by: diagramCommandBinding, diagramViewModelBuilder

1.47.1 **DGE-47.1 pickAKind** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::displayRelatedElements::pickAKind -->

WHEN the user chooses Display Related Elements on `Frigate` and picks only specialization THEN its general and specific definitions and the lines between them are added

1.47.2 **DGE-47.2 nothingToAdd** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::displayRelatedElements::nothingToAdd -->

WHEN every related element is already drawn THEN a message says so and nothing changes

1.48 **DGE-48 copyAndPasteNodes** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::copyAndPasteNodes -->

Copy SHALL put references to the selected nodes and the lines among them on a clipboard shared by all open diagrams; paste SHALL add nodes for the same elements, offset from the copied position, skipping elements already drawn. Pasting SHALL NOT create model elements. Paste into a diagram whose kind cannot show an element SHALL skip it and report how many.

- Satisfied by: diagramAuthoring

1.48.1 **DGE-48.1 copyToAnotherDiagram** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::copyAndPasteNodes::copyToAnotherDiagram -->

WHEN the user copies two nodes in diagram A and pastes in diagram B THEN B shows nodes for the same two elements and the model is unchanged

1.48.2 **DGE-48.2 alreadyDrawn** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::copyAndPasteNodes::alreadyDrawn -->

WHEN the user pastes into a diagram that already shows one of them THEN only the missing one is added

1.49 **DGE-49 alignAndDistribute** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::alignAndDistribute -->

With two or more nodes selected, commands SHALL align left, right, top, bottom, centre and middle, and distribute horizontally and vertically (three or more). Nodes inside a selected parent SHALL move with it. This is a layout edit and one undo step.

- Satisfied by: selectionLayout, diagramCommandBinding

1.49.1 **DGE-49.1 alignLeft** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::alignAndDistribute::alignLeft -->

WHEN the user selects three nodes and chooses Align Left THEN their left edges equal the leftmost edge

1.49.2 **DGE-49.2 distributeNeedsThree** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::alignAndDistribute::distributeNeedsThree -->

WHEN two nodes are selected THEN the distribute commands are disabled

1.50 **DGE-50 compartmentVisibility** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::compartmentVisibility -->

A node with attribute, port, part, or doc compartments SHALL offer a menu to show or hide each compartment. The choice is diagram style, held in memory until the diagram is saved; hidden compartments SHALL shrink the node. Inherited features follow the same rule.

- Satisfied by: diagramStyleEditor, svgNotation, structureLayout

1.50.1 **DGE-50.1 hideAttributes** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::compartmentVisibility::hideAttributes -->

WHEN the user hides the attributes compartment of `Frigate` THEN the compartment is gone, the node is smaller, and the model text is unchanged

1.51 **DGE-51 legend** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::legend -->

A diagram SHALL offer a toggle for a legend listing each node kind and line kind currently drawn with its symbol. The legend SHALL update as content changes and SHALL appear in image exports. The toggle is diagram style.

- Satisfied by: svgNotation, diagramStyleEditor, imageExporter

1.51.1 **DGE-51.1 showLegend** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::legend::showLegend -->

WHEN the user turns the legend on in a diagram with parts and connections THEN a box lists Part and Connection with their symbols

1.52 **DGE-52 aspects** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::aspects -->

The user SHALL be able to save the currently drawn nodes as a named aspect of the diagram, apply an aspect, and delete one. Applying an aspect SHALL hide the nodes not in it; clearing SHALL show all again. Aspects are diagram style and never change the model.

- Satisfied by: diagramStyleEditor, diagramCommandBinding

1.52.1 **DGE-52.1 apply** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::aspects::apply -->

WHEN an aspect `Power` lists three nodes and the user applies it THEN only those nodes and the lines among them are drawn

1.52.2 **DGE-52.2 clear** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::aspects::clear -->

WHEN the user clears the aspect THEN every node is drawn again

1.53 **DGE-53 specializationAndDependencyTools** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::specializationAndDependencyTools -->

The general diagram SHALL offer relationship tools for specialization and dependency, with the click-source-then-target flow and the ghost line. Each SHALL write the language text (`:>` on the source, or a `dependency` statement) as a model edit saved at once, and draw the line. Invalid pairs (kind mismatch, cycle, inherited source) SHALL be refused with a reason.

- Satisfied by: diagramCustomEditor, refactorEditor, connectionEditor

1.53.1 **DGE-53.1 specialize** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::specializationAndDependencyTools::specialize -->

WHEN the user connects part def `Frigate` to part def `Ship` with the specialization tool THEN `part def Frigate :> Ship` is written and a specialization line is drawn

1.53.2 **DGE-53.2 cycle** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::specializationAndDependencyTools::cycle -->

WHEN the user connects `Ship` to `Frigate` after that THEN nothing is written and a reason is shown

1.54 **DGE-54 diagramNavigationHistory** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::diagramNavigationHistory -->

Each diagram tab SHALL keep a back and forward history of the diagrams opened in it, with commands and title buttons. Back reopens the previous diagram in the same tab; opening a new diagram clears forward entries. A diagram whose file is gone SHALL be skipped.

- Satisfied by: diagramCustomEditor, diagramCommandBinding

1.54.1 **DGE-54.1 backAndForward** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::diagramNavigationHistory::backAndForward -->

WHEN the user opens diagram A, then B in the same tab, then runs Back THEN A is shown, and Forward shows B

1.55 **DGE-55 highlightOverlayAndDismissal** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::highlightOverlayAndDismissal -->

The diagram and requirements webviews SHALL draw highlights only on request from the host over `postMessage`. Esc and a close button on the callout SHALL clear all highlights. A highlight SHALL clear when its target disappears (node deleted, menu closed, view switched). Highlights SHALL not block input to the target and SHALL not change the model or diagram state.

- Satisfied by: webviewHighlighter, diagramCustomEditor

1.55.1 **DGE-55.1 escClears** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::highlightOverlayAndDismissal::escClears -->

WHEN a highlight is shown and the user presses Esc THEN all highlights are removed

1.55.2 **DGE-55.2 closeButton** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::highlightOverlayAndDismissal::closeButton -->

WHEN the user presses the callout's close button THEN that highlight is removed

1.55.3 **DGE-55.3 targetDisappears** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::highlightOverlayAndDismissal::targetDisappears -->

WHEN the highlighted node is deleted THEN the highlight is cleared

1.56 **DGE-56 walkthroughs** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::walkthroughs -->

The extension SHALL contribute two walkthroughs: "First steps" (create a file, create a diagram, add a requirement) and "Diagram basics". Each step SHALL complete when its command runs.

- Satisfied by: extensionHost

1.56.1 **DGE-56.1 stepCompletes** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::walkthroughs::stepCompletes -->

WHEN the user runs the command a step names THEN the step shows as completed

1.57 **DGE-57 decisionsSitBetweenTheirNeighbours** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::decisionsSitBetweenTheirNeighbours -->

In an Action Flow View, Auto-layout SHALL place each `decide` node in a layer after its incoming succession source and before its targets, so no succession out of a decision points upward.

- Satisfied by: structureLayout

1.57.1 **DGE-57.1 reviewAction** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::decisionsSitBetweenTheirNeighbours::reviewAction -->

WHEN the user runs Auto-layout on the Action Flow View of `Review` (`inspect`, decision, `approve`, `deny`) THEN the decision is below `inspect` and above `approve` and `deny`

1.58 **DGE-58 layoutDirection** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::layoutDirection -->

A diagram SHALL accept `"style": { "layoutDirection": "down" | "right" }`. Auto-layout SHALL use it for every diagram kind; when absent it SHALL keep today's default (down for action flow and state transition, right otherwise). The toolbar SHALL offer a toggle that sets the style in memory; it is saved with the diagram like other layout style.

- Satisfied by: diagramStyleEditor, structureLayout, diagramShell

1.58.1 **DGE-58.1 partsTreeDownward** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::layoutDirection::partsTreeDownward -->

WHEN a General View has `layoutDirection` `down` and the user runs Auto-layout on `Vehicle`, `engine`, `wheels` THEN `engine` and `wheels` are below `Vehicle`

1.59 **DGE-59 actorDefinitionAssociation** (requirement) <!-- qn: SysMLEditorRequirements::DiagramEditor::diagramEditorCapability::actorDefinitionAssociation -->


[Truncated at 60000 characters. Request a nested package (its qualified name is in the <!-- qn: --> marker of its heading) to read the rest.]


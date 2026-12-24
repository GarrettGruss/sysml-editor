package FnRustCoreEdit {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import InnerRustCoreEdit::*;
    doc /* The functions of the edit planner (operations turned into text edits), of the agent tool handlers and of the thin faces of the crate. Each function is performed by exactly one component, which names it in a perform line. */

    package Planning {
        doc /* Functions of PlanCore: building the model snapshot a plan is made from, planning, checking and writing declarations, references and comments. */
        #SystemFunction action def LoadEditProject {
            doc /* Build the snapshot that plans are made from: parse the files, index them over the standard library, give every element its stable ID (also in a file with syntax errors, where the elements that cannot be read keep their IDs) and hold the dependencies and loaded diagrams. A qualified name that the project and a dependency both declare means the project's own element (own_first). */
            @Code { glob = "crates/sysml-core/src/edit/mod.rs"; place = "pub fn new(files: &[SourceFile], prev: &Sidecar)"; }
            @Code { glob = "crates/sysml-core/src/edit/mod.rs"; place = "pub fn with_dependencies"; }
            @Code { glob = "crates/sysml-core/src/edit/mod.rs"; place = "pub fn own_first"; }
        }
        #SystemFunction action def PlanEdit {
            doc /* Turn one operation addressed by element ID into text edits per file, the ID changes, the diagram files that follow and the elements affected, or refuse with a reason. */
            @Code { glob = "crates/sysml-core/src/edit/mod.rs"; place = "pub fn plan(&self, op: &Op)"; }
            @Code { glob = "crates/sysml-core/src/edit/mod.rs"; place = "fn plan_op"; }
            @Code { glob = "crates/sysml-core/src/edit/mod.rs"; symbol = "plan_json"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def ValidatePlan {
            doc /* Refuse a plan that edits library or KerML content, touches a file with a syntax error, overlaps its own edits or leaves more syntax errors than the text had. */
            @Code { glob = "crates/sysml-core/src/edit/mod.rs"; place = "fn check_element"; }
            @Code { glob = "crates/sysml-core/src/edit/mod.rs"; place = "fn validate(&self, edits"; }
            in item plan : EditPlan;
        }
        #SystemFunction action def SpliceTextEdits {
            doc /* Apply text edits to a text by byte offset and refuse edits that overlap; the language server and the batch runner use it to apply plans. */
            @Code { glob = "crates/sysml-core/src/edit/text.rs"; }
            in item editFragment : EditFragment;
        }
        #SystemFunction action def InsertMember {
            doc /* Write a new declaration into an owner in the style of its file: its line ending, indent, position and a body where the owner has none. */
            @Code { glob = "crates/sysml-core/src/edit/insert.rs"; symbol = "plan_create"; }
            @Code { glob = "crates/sysml-core/src/edit/insert.rs"; symbol = "insert_decls"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanAddElement {
            doc /* Create a member whose type is an element, with the import the type needs, optional documentation, tags and a value, in one edit. */
            @Code { glob = "crates/sysml-core/src/edit/add_element.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanAddMember {
            doc /* Create a member of a given kind with a resolved type, the import it needs and an optional doc comment; the actor, subject and requirement tools use it. */
            @Code { glob = "crates/sysml-core/src/edit/add_member.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def LocateDeclaration {
            doc /* Find where the declaration of an element starts and ends, with the comments attached to it and the token runs that name a reference. */
            @Code { glob = "crates/sysml-core/src/edit/decl.rs"; }
            in item planningRequest : PlanningRequest;
            out item planningAnswer : PlanningAnswer;
        }
        #SystemFunction action def WriteReference {
            doc /* Write a reference to an element as short as it still resolves and add the import that the reference needs. */
            @Code { glob = "crates/sysml-core/src/edit/refs.rs"; }
            in item planningRequest : PlanningRequest;
            out item planningAnswer : PlanningAnswer;
        }
        #SystemFunction action def ScanReferences {
            doc /* Find every reference to an element across all files by resolving each reference text. */
            @Code { glob = "crates/sysml-core/src/edit/refscan.rs"; symbol = "scan_references"; }
            @Code { glob = "crates/sysml-core/src/edit/refscan.rs"; symbol = "walk_references"; }
            in item planningRequest : PlanningRequest;
            out item planningAnswer : PlanningAnswer;
        }
        #SystemFunction action def PlanSetDocumentation {
            doc /* Change the documentation or the body of a comment of an element in the style of the existing comment; the comment is written in front of a prefix keyword (then, return, entry, first, do, exit, subject, objective) that starts the first member. */
            @Code { glob = "crates/sysml-core/src/edit/comment.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
    }

    package PropertyEditing {
        doc /* Functions of PropertyEdits: changes to one property of one element. */
        #SystemFunction action def PlanSetProperties {
            doc /* Change the short name, multiplicity, visibility, type or direction of an element. */
            @Code { glob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
    }

    package Refactoring {
        doc /* Functions of RenameMove: edits that change many places at once and keep every name resolving. */
        #SystemFunction action def PlanRename {
            doc /* Rename an element and every reference to it, and refuse when a name would then resolve to something else. */
            @Code { glob = "crates/sysml-core/src/edit/rename.rs"; symbol = "plan_rename"; }
            @Code { glob = "crates/sysml-core/src/edit/rename.rs"; symbol = "check_resolution_preserved"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanMove {
            doc /* Cut a declaration with the comments attached to it and put it back at the start or end of its owner or next to a sibling; the requirements editor uses it to reorder requirements, sections and paragraphs. Into another owner it changes the qualified name, so the open projects that depend on this one are told which of their references no longer resolve, and none of their files is changed. A step that starts with then is refused, because moving it would change the order of the steps. */
            @Code { glob = "crates/sysml-core/src/edit/move_member.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanNest {
            doc /* Move a state, action or part into another owner by drop and rewrite the references that would stop resolving, or refuse with the reason. */
            @Code { glob = "crates/sysml-core/src/edit/nest.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanDuplicate {
            doc /* Copy declarations under a unique name, with or without their members and their own outgoing references. */
            @Code { glob = "crates/sysml-core/src/edit/duplicate.rs"; symbol = "plan_duplicate"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanExportPackage {
            doc /* Move or copy a package into its own file and rewrite references and imports so every name still resolves; also add the import of a package into an owner. */
            @Code { glob = "crates/sysml-core/src/edit/export_package.rs"; symbol = "plan_export_package"; }
            @Code { glob = "crates/sysml-core/src/edit/export_package.rs"; symbol = "plan_import_package"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanFindReplace {
            doc /* Find and replace names and documentation, give a preview of every match and refuse name clashes; names change through the rename plan, and the open dependent projects follow all the names of one replace together. */
            @Code { glob = "crates/sysml-core/src/edit/find_replace.rs"; symbol = "plan_find_replace"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanDelete {
            doc /* Delete an element with its declaration, its attached comments and the imports and statements that point at it. */
            @Code { glob = "crates/sysml-core/src/edit/delete.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def ListDeleteImpact {
            doc /* Say what a delete would change before it is done: the elements that go with it, the references that would break (those in the open projects that depend on this one are reported apart) and the diagram nodes that would go. */
            @Code { glob = "crates/sysml-core/src/edit/delete_impact.rs"; symbol = "plan_delete_impact"; }
            @Code { glob = "crates/sysml-core/src/edit/delete_impact.rs"; symbol = "format_delete_impact"; }
            in item refactoringRequest : RefactoringRequest;
        }
        #SystemFunction action def PlanFollowDependents {
            doc /* Follow a rename, a Find and Replace of names (all its names in one step, so a reference that holds several of them is followed whole) or a delete into the open projects that depend on the edited one, and refuse the whole change naming the project that cannot follow. A name that a dependent declares itself is its own element and is left alone; a move is not followed, the dependents only learn which of their references no longer resolve. */
            @Code { glob = "crates/sysml-core/src/edit/follow.rs"; place = "pub fn step("; }
            @Code { glob = "crates/sysml-core/src/edit/follow.rs"; place = "Followable::Move"; }
            @Code { glob = "crates/sysml-core/src/edit/follow.rs"; place = "fn follow_rename"; }
            @Code { glob = "crates/sysml-core/src/edit/follow.rs"; place = "fn follow_delete"; }
            in item plan : EditPlan;
            out item editFragment : EditFragment;
        }
    }

    package Relationships {
        doc /* Functions of RelationEdits about relationships and statements. */
        #SystemFunction action def ListRelationshipKindsOfPair {
            doc /* Say which relationship kinds are valid between two elements and why the others are not. */
            @Code { glob = "crates/sysml-core/src/edit/kinds.rs"; }
        }
        #SystemFunction action def PlanRelationship {
            doc /* Write a connection, interface, binding, flow, allocation, satisfy or dependency statement. */
            @Code { glob = "crates/sysml-core/src/edit/connect.rs"; }
            in item statementRequest : StatementRequest;
            out item editFragment : EditFragment;
        }
        #SystemFunction action def PlanSpecialization {
            doc /* Make a definition specialize another or a usage subset another. */
            @Code { glob = "crates/sysml-core/src/edit/specialize.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanRedefinition {
            doc /* Redefine an inherited feature inside a usage, by name or by a path through its parts; the file that declares the inherited feature is never edited. */
            @Code { glob = "crates/sysml-core/src/edit/redefine.rs"; }
            in item statementRequest : StatementRequest;
            out item editFragment : EditFragment;
        }
        #SystemFunction action def PlanTagging {
            doc /* Add or remove a tag or an annotation with values, and set the value of a feature. */
            @Code { glob = "crates/sysml-core/src/edit/tagging.rs"; symbol = "plan_add_metadata"; }
            @Code { glob = "crates/sysml-core/src/edit/tagging.rs"; symbol = "plan_remove_metadata"; }
            @Code { glob = "crates/sysml-core/src/edit/tagging.rs"; symbol = "plan_set_value"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanExpressionEdit {
            doc /* Change the value of a usage, the body of a constraint or the guard of a succession or transition as text, and refuse a text with a name that does not resolve. */
            @Code { glob = "crates/sysml-core/src/edit/expression.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanRepair {
            doc /* Change a kind keyword, replace a reference or reverse a statement. */
            @Code { glob = "crates/sysml-core/src/edit/repair.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanShorthandLabel {
            doc /* Read the shorthand label of a usage and write its subsetting and redefinition into the usage header. */
            @Code { glob = "crates/sysml-core/src/edit/shorthand.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
    }

    package Behaviour {
        doc /* Functions of BehaviourEdits about behaviour. */
        #SystemFunction action def PlanSuccession {
            doc /* Add a succession, a start, done or connected node to an action flow, move one end of a succession, transition or flow, or delete a node with the statements that connect it. */
            @Code { glob = "crates/sysml-core/src/edit/behavior.rs"; symbol = "plan_add_succession"; }
            @Code { glob = "crates/sysml-core/src/edit/behavior.rs"; symbol = "plan_reconnect"; }
            @Code { glob = "crates/sysml-core/src/edit/behavior.rs"; symbol = "plan_delete_behavior"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanTransition {
            doc /* Add or change a transition with trigger, guard and effect, written again from its parts. */
            @Code { glob = "crates/sysml-core/src/edit/behavior.rs"; symbol = "plan_add_transition"; }
            @Code { glob = "crates/sysml-core/src/edit/behavior.rs"; symbol = "plan_set_transition"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanStateAction {
            doc /* Add, change or remove an entry, do or exit action of a state. */
            @Code { glob = "crates/sysml-core/src/edit/behavior.rs"; symbol = "plan_add_state_action"; }
            @Code { glob = "crates/sysml-core/src/edit/behavior.rs"; symbol = "plan_set_state_action"; }
            @Code { glob = "crates/sysml-core/src/edit/behavior.rs"; symbol = "plan_remove_state_action"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanMessage {
            doc /* Add a message to a sequence, in time order, with an optional item type and a new part for its receiver. */
            @Code { glob = "crates/sysml-core/src/edit/behavior.rs"; symbol = "plan_add_message"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanUseCaseMember {
            doc /* Include a use case in another use case; actors and subjects are added as members by the member plan. */
            @Code { glob = "crates/sysml-core/src/edit/use_case.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanVariability {
            doc /* Declare variations and variants, mark an element as a variation or a variant, and choose a variant of a variation point in a usage. */
            @Code { glob = "crates/sysml-core/src/edit/variability.rs"; symbol = "plan_create_variation"; }
            @Code { glob = "crates/sysml-core/src/edit/variability.rs"; symbol = "plan_add_variant"; }
            @Code { glob = "crates/sysml-core/src/edit/variability.rs"; symbol = "plan_set_variant"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def ReadBehaviourModel {
            doc /* Read successions, flows, succession flows, states, transitions and interactions, with the implied start and done nodes, from the text of an element. A flow end through the parts that perform the steps is the step, a message between the steps of an action is a flow between them, and a flow that ends at a part holding two features is kept as a statement but not drawn. */
            @Code { glob = "crates/sysml-core/src/edit/behavior_model.rs"; symbol = "analyze"; }
            @Code { glob = "crates/sysml-core/src/edit/behavior_model.rs"; symbol = "state_actions"; }
            @Code { glob = "crates/sysml-core/src/edit/behavior_model.rs"; symbol = "interaction_of"; }
        }
    }

    package Requirements {
        doc /* Functions of RequirementEdits about requirements. */
        #SystemFunction action def PlanRequirementLink {
            doc /* Add or remove a verify or derivation link, or remove a satisfy statement. */
            @Code { glob = "crates/sysml-core/src/edit/requirements.rs"; symbol = "plan_verify"; }
            @Code { glob = "crates/sysml-core/src/edit/requirements.rs"; symbol = "plan_derivation"; }
            @Code { glob = "crates/sysml-core/src/edit/requirements.rs"; symbol = "plan_remove_satisfy"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanDocumentBlock {
            doc /* Add a section or a paragraph to a requirements document, above a given block or at the end. */
            @Code { glob = "crates/sysml-core/src/edit/requirements.rs"; symbol = "plan_add_section"; }
            @Code { glob = "crates/sysml-core/src/edit/requirements.rs"; symbol = "plan_add_paragraph"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
        #SystemFunction action def PlanRequirementPart {
            doc /* Add a require or assume constraint, a stakeholder or a framed concern to a requirement. */
            @Code { glob = "crates/sysml-core/src/edit/requirement_parts.rs"; }
            in item operation : EditOperation;
            out item plan : EditPlan;
        }
    }

    package Synchronisation {
        doc /* Functions of DiagramSync about synchronisation. */
        #SystemFunction action def UpdateDiagramsAfterEdit {
            doc /* Rewrite the names in version 1 diagram files after an edit, and name the nodes and lines of version 2 diagrams that an edit removes. */
            @Code { glob = "crates/sysml-core/src/edit/diagrams.rs"; symbol = "update_diagrams"; }
            @Code { glob = "crates/sysml-core/src/edit/diagrams.rs"; symbol = "items_for"; }
            in item changedNames : ChangedNames;
            out item diagramFileUpdate : DiagramFileUpdate;
        }
        #SystemFunction action def UpdateDiagramListAfterEdit {
            doc /* Rewrite the element names in diagrams.toml after a rename, move or delete, and report what a pattern no longer matches. */
            @Code { glob = "crates/sysml-core/src/edit/list_names.rs"; symbol = "after_map"; }
            @Code { glob = "crates/sysml-core/src/edit/list_names.rs"; symbol = "after_delete"; }
            in item changedNames : ChangedNames;
            out item diagramFileUpdate : DiagramFileUpdate;
        }
        #SystemFunction action def RecordPlanSources {
            doc /* Record a hash of the exact text of each file a plan read or edits, so that a client can tell that the plan was made from an older text. */
            @Code { glob = "crates/sysml-core/src/edit/diagrams.rs"; symbol = "source_of"; }
            @Code { glob = "crates/sysml-core/src/edit/diagrams.rs"; symbol = "hash_text"; }
            out item plan : EditPlan;
        }
    }

    package Dispatch {
        doc /* Functions of ToolDispatch about running a tool by name, checking its input, the read tools, and the tools that rename, delete or set the visibility of any element. */
        #SystemFunction action def CallTool {
            doc /* Run a tool by name on a model snapshot and return its result and, for a write tool, its plan. */
            @Code { glob = "crates/sysml-core/src/tools/mod.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ListContractTools {
            doc /* Say which tools the published contract has, with their schemas, which of them write, and which need the open editor and so are not served. */
            @Code { glob = "crates/sysml-core/src/tools/mod.rs"; }
        }
        #SystemFunction action def ValidateToolInput {
            doc /* Check a tool call's input against its schema with the same messages everywhere. */
            @Code { glob = "crates/sysml-core/src/tools/schema.rs"; }
            in item toolCall : ToolCall;
        }
        #SystemFunction action def LocateToolTarget {
            doc /* Find the element a tool names by qualified name, also through inheritance, and refuse library content and members that a usage only inherits. */
            @Code { glob = "crates/sysml-core/src/tools/service.rs"; symbol = "locate"; }
            @Code { glob = "crates/sysml-core/src/tools/service.rs"; symbol = "locate_edit"; }
            @Code { glob = "crates/sysml-core/src/tools/service.rs"; symbol = "inherited_refusal"; }
            in item toolServiceRequest : ToolServiceRequest;
            out item toolServiceAnswer : ToolServiceAnswer;
        }
        #SystemFunction action def ComposeToolPlan {
            doc /* Plan one operation, or several steps one after the other on the result of the earlier ones, and join them into one plan with a summary for the result. */
            @Code { glob = "crates/sysml-core/src/tools/service.rs"; symbol = "compose"; }
            @Code { glob = "crates/sysml-core/src/tools/service.rs"; symbol = "planned"; }
            in item toolServiceRequest : ToolServiceRequest;
            out item toolServiceAnswer : ToolServiceAnswer;
        }
        #SystemFunction action def ListModelFiles {
            doc /* Answer sysml_list_files: files, root packages and syntax errors. */
            @Code { glob = "crates/sysml-core/src/tools/read.rs"; place = "fn list_files("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadElementTree {
            doc /* Answer sysml_get_element_tree: a subtree by qualified name. */
            @Code { glob = "crates/sysml-core/src/tools/read.rs"; place = "fn element_tree("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadElement {
            doc /* Answer sysml_get_element: details, relationships, file and lines of one element. */
            @Code { glob = "crates/sysml-core/src/tools/read.rs"; place = "fn get_element("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ValidateModelTool {
            doc /* Answer sysml_validate: syntax errors and unresolved names. */
            @Code { glob = "crates/sysml-core/src/tools/read.rs"; place = "fn validate("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadUsageGuide {
            doc /* Answer sysml_guide: the bundled usage guides. */
            @Code { glob = "crates/sysml-core/src/tools/guide_tool.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadRelatedElements {
            doc /* Answer sysml_related_elements: what the declaration of an element refers to and which elements refer to it. */
            @Code { glob = "crates/sysml-core/src/tools/read.rs"; place = "fn related("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadRelationshipKindsTool {
            doc /* Answer sysml_relationship_kinds: the kinds that can go from one element to another. */
            @Code { glob = "crates/sysml-core/src/tools/read.rs"; place = "fn kinds("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadDeleteImpactTool {
            doc /* Answer sysml_delete_impact: what deleting an element would change, without changing anything. */
            @Code { glob = "crates/sysml-core/src/tools/read.rs"; place = "fn delete_impact("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def SetVisibilityTool {
            doc /* Answer sysml_set_visibility: write or remove the visibility keyword of a member. */
            @Code { glob = "crates/sysml-core/src/tools/write.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RenameElementTool {
            doc /* Answer sysml_rename_element: rename an element and every reference and diagram file that names it. */
            @Code { glob = "crates/sysml-core/src/tools/write.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def DeleteElementTool {
            doc /* Answer sysml_delete_element: delete an element from the model with the imports and diagram nodes that depend on it. */
            @Code { glob = "crates/sysml-core/src/tools/write.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
    }

    package DiagramToolCalls {
        doc /* Functions of DiagramTools about diagram tool calls and the diagram model they share with the webview. */
        #SystemFunction action def ListDiagrams {
            doc /* Answer sysml_list_diagrams. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn list(ctx: &ToolContext"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadDiagram {
            doc /* Answer sysml_read_diagram with nodes, lines, lanes and positions; the image needs the open editor and is not served. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn read(ctx: &ToolContext"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def CreateDiagram {
            doc /* Answer sysml_create_diagram for a root element and a kind. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn create(ctx: &ToolContext"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def AddToDiagram {
            doc /* Answer sysml_add_to_diagram: add elements to a diagram as nodes, and the lines between them. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn add(ctx: &ToolContext"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RemoveFromDiagram {
            doc /* Answer sysml_remove_from_diagram: remove nodes or lines from a diagram by id or by the element they show. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn remove(ctx: &ToolContext"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def LayoutDiagram {
            doc /* Answer sysml_layout_diagram: check the direction, strategy, groups and swimlanes asked for and refuse with a hint, because only the open diagram editor computes a layout. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn layout(ctx: &ToolContext"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def SetDiagramView {
            doc /* Answer sysml_diagram_view: hide, show, fade, pin, frame, banner and style what a diagram shows. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn view(ctx: &ToolContext"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ShowHideDiagramMembersTool {
            doc /* Answer sysml_show_hide_diagram_members: show or hide the parts and ports of one node. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn show_hide(ctx: &ToolContext"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ApplyDiagramAspect {
            doc /* Answer sysml_apply_diagram_aspect. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn aspect(ctx: &ToolContext"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadShownIn {
            doc /* Answer sysml_shown_in: the diagrams and tables that show an element. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn shown_in(ctx: &ToolContext"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def CheckDiagramTool {
            doc /* Answer sysml_diagram_check: the problems of diagram files against the model, including the Rust check of saved lines (a stale route, which allows a line to end at a pin that sits half outside its action; line crossings, lines on one track (line-overlap) and node overlaps, measured from the saved positions of the nodes that are drawn, and for a diagram of diagrams.toml crossings only above its max-crossings); the diagram page decides about stale lines on its own while it draws and edits. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools/check.rs"; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; place = "fn stale_routes("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def BuildDiagramListTool {
            doc /* Answer sysml_build_diagrams: create the file of each diagram of diagrams.toml and bring its nodes and lines up to date with the model; the diagrams that need a layout are named for the editor. The build also drops the stored route of a line that no longer joins its ends and the saved form of a derived line that the model no longer derives, and its last line says that no further check is needed, or how many diagrams the editor must still measure. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools/list.rs"; symbol = "build_tool"; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools/list.rs"; symbol = "list_build"; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools/list.rs"; place = "fn drop_stale_routes"; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools/list.rs"; place = "pub fn last_line"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def CheckDiagramList {
            doc /* Check every entry of diagrams.toml against the model: unknown elements, a missing or stale diagram, lines the entry leaves out; this is the check of the diagrams commands. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools/list.rs"; symbol = "list_check"; }
        }
        #SystemFunction action def CreateDiagramListFile {
            doc /* Write diagrams.toml from the diagram files that exist or from a given list. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_tools/list.rs"; symbol = "list_init"; }
        }
        #SystemFunction action def ComputeDiagramRelations {
            doc /* Decide which elements are drawn as lines, between which ends, which lane each action is in, and which nodes and lines a diagram document of each kind starts with. An end is resolved as sysml check resolves it (all declarations of a package, imports and aliases); a verify statement belongs to its verification case, with or without a named objective, and verify requirement : R names the requirement; a requirement lists the cases on the diagram that verify it; an element left out gets its reason (an end not on the diagram, or a line this kind of view does not draw); an allocation pattern holds brace lists, several patterns separated by ; and ! exclusions; a file of a dependency is named in the sources of the diagram by its project and the path in it, never by a path of this machine. A new Action Flow view holds the steps that part usages owned by the root perform, at any depth, in the frame of the root; a step added later goes into the node of its nearest shown owning action, else into the frame, when the root owns or inherits it (a part the root does not own keeps its steps outside); a succession flow is a line kind of its own (succession-flow) that the lists of lines can name. */
            @Code { glob = "crates/sysml-core/src/tools/diagram_model.rs"; symbol = "relation_of"; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_model.rs"; symbol = "lanes_of"; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_model.rs"; symbol = "create_diagram_with"; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_model.rs"; place = "fn owned_statements"; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_model.rs"; place = "fn performed_steps("; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_model.rs"; place = "fn step_parent("; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_model.rs"; place = "fn ends_reason"; }
            @Code { glob = "crates/sysml-core/src/tools/diagram_model.rs"; place = "fn source_file"; }
            in item diagramBuildRequest : DiagramBuildRequest;
            out item diagramDocument : DiagramDocument;
        }
    }

    package EditTools {
        doc /* Functions of ModelEditTools: the write tools of the structural, behaviour and package kinds. */
        #SystemFunction action def CreateElementTool {
            doc /* Answer sysml_create_element with the new declaration and its plan. */
            @Code { glob = "crates/sysml-core/src/tools/edit_tools.rs"; place = "fn create_element("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def SetPropertiesTool {
            doc /* Answer sysml_set_element_properties. */
            @Code { glob = "crates/sysml-core/src/tools/edit_tools.rs"; place = "fn set_properties("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def SetExpressionTool {
            doc /* Answer sysml_set_expression: set the expression text of a value, a constraint body or a guard. */
            @Code { glob = "crates/sysml-core/src/tools/behavior_tools.rs"; place = "fn set_expression(ctx"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def CreateRelationshipTool {
            doc /* Answer sysml_create_relationship. */
            @Code { glob = "crates/sysml-core/src/tools/edit_tools.rs"; place = "fn create_relationship("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RepairElementTool {
            doc /* Answer sysml_repair_element: change a kind keyword, replace a reference or reverse a statement. */
            @Code { glob = "crates/sysml-core/src/tools/edit_tools.rs"; place = "fn repair_element("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RedefineFeatureTool {
            doc /* Answer sysml_redefine_feature: redefine a feature that a usage inherits, inside the usage. */
            @Code { glob = "crates/sysml-core/src/tools/edit_tools.rs"; place = "fn redefine_feature("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def DuplicateElementTool {
            doc /* Answer sysml_duplicate_element. */
            @Code { glob = "crates/sysml-core/src/tools/edit_tools.rs"; place = "fn duplicate_element("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def SetTransitionTool {
            doc /* Answer sysml_set_transition. */
            @Code { glob = "crates/sysml-core/src/tools/edit_tools.rs"; place = "fn set_transition("; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def StateActionTool {
            doc /* Answer sysml_state_action: add, change or remove the entry, do or exit action of a state. */
            @Code { glob = "crates/sysml-core/src/tools/behavior_tools.rs"; place = "fn state_action(ctx"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def AddCaseMemberTool {
            doc /* Answer sysml_add_case_member. */
            @Code { glob = "crates/sysml-core/src/tools/behavior_tools.rs"; place = "fn add_case_member(ctx"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def CreateVariationTool {
            doc /* Answer sysml_create_variation. */
            @Code { glob = "crates/sysml-core/src/tools/behavior_tools.rs"; place = "fn create_variation(ctx"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def SetVariantTool {
            doc /* Answer sysml_set_variant: choose the variant of a variation point in a usage. */
            @Code { glob = "crates/sysml-core/src/tools/behavior_tools.rs"; place = "fn set_variant(ctx"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def RequirementPartTool {
            doc /* Answer sysml_requirement_part: add or remove a require or assume constraint, a stakeholder or a framed concern of a requirement. */
            @Code { glob = "crates/sysml-core/src/tools/behavior_tools.rs"; place = "fn requirement_part(ctx"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ExportPackageTool {
            doc /* Answer sysml_export_package. */
            @Code { glob = "crates/sysml-core/src/tools/package_tools.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def FindReplaceTool {
            doc /* Answer sysml_find_replace. */
            @Code { glob = "crates/sysml-core/src/tools/package_tools.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
    }

    package RequirementToolCalls {
        doc /* Functions of RequirementsTools about requirement tool calls and the requirements model they read. */
        #SystemFunction action def ReadRequirementsDocument {
            doc /* Answer sysml_read_requirements_document: a package as a specification document in Markdown, with scenarios, status, reasons and artifacts. */
            @Code { glob = "crates/sysml-core/src/tools/requirements_tools.rs"; place = "sysml_read_requirements_document"; }
            @Code { glob = "crates/sysml-core/src/tools/requirements_model.rs"; symbol = "document_markdown"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def CreateRequirementTool {
            doc /* Answer sysml_create_requirement: a requirement or requirement definition with its ID and documentation. */
            @Code { glob = "crates/sysml-core/src/tools/requirements_tools.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ReadVerificationMatrix {
            doc /* Answer sysml_read_verification_matrix: one row for each requirement with its verification status, where a verification without a method is a gap and an open requirement is not counted. */
            @Code { glob = "crates/sysml-core/src/tools/requirements_tools.rs"; place = "sysml_read_verification_matrix"; }
            @Code { glob = "crates/sysml-core/src/tools/requirements_model.rs"; symbol = "matrix_text"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def ExportRequirementsDocument {
            doc /* Write a requirements package as one Markdown document, with its verification matrix when asked; the export command and the editor's Export Document use it. */
            @Code { glob = "crates/sysml-core/src/tools/requirements_tools.rs"; symbol = "export_requirements"; }
            @Code { glob = "crates/sysml-core/src/tools/requirements_model.rs"; symbol = "export_markdown"; }
        }
        #SystemFunction action def ReadPlanningValues {
            doc /* Read the annotations of an element with their values, its status (its own or that of the nearest owner) and the artifacts linked to it, as the document, the matrix and sysml_get_element report them. */
            @Code { glob = "crates/sysml-core/src/tools/planning_values.rs"; place = "fn planned("; }
            @Code { glob = "crates/sysml-core/src/tools/planning_values.rs"; place = "fn effective_status("; }
            @Code { glob = "crates/sysml-core/src/tools/planning_values.rs"; place = "fn artifacts_of("; }
        }
        #SystemFunction action def ReadRequirementRelations {
            doc /* Find which requirements are satisfied, verified or derived, by what and with which verification method, from the statements of the model. */
            @Code { glob = "crates/sysml-core/src/tools/requirements_model.rs"; symbol = "build_relations"; }
        }
    }

    package DodafToolCalls {
        doc /* Functions of DodafTools about dodaf tool calls. */
        #SystemFunction action def PlanDodafViewsTool {
            doc /* Answer sysml_dodaf_generate with plan: which views would be made and what the model lacks for them. */
            @Code { glob = "crates/sysml-core/src/tools/dodaf_gen.rs"; place = "fn plan_views"; }
            @Code { glob = "crates/sysml-core/src/tools/dodaf_checks.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def GenerateDodafTool {
            doc /* Answer sysml_dodaf_generate: make the diagrams, tables and the Markdown document of the DoDAF views from tagged elements and return the files to write. */
            @Code { glob = "crates/sysml-core/src/tools/dodaf_gen.rs"; symbol = "generate"; }
            @Code { glob = "crates/sysml-core/src/tools/dodaf_tables.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def AddDodafLibraryTool {
            doc /* Answer sysml_dodaf_generate with addLibrary: copy the DoDAF library into the workspace. */
            @Code { glob = "crates/sysml-core/src/tools/dodaf.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
        #SystemFunction action def CheckDodafViewGaps {
            doc /* Find views that would be empty on purpose, a missing measurable requirement, a missing standard and weak SV-4 flows before generating. */
            @Code { glob = "crates/sysml-core/src/tools/dodaf_checks.rs"; symbol = "declared_empty"; }
            @Code { glob = "crates/sysml-core/src/tools/dodaf_checks.rs"; symbol = "measurable_gap"; }
            @Code { glob = "crates/sysml-core/src/tools/dodaf_checks.rs"; symbol = "weak_flow_gap"; }
        }
        #SystemFunction action def BuildDodafTables {
            doc /* Build the AV-1, AV-2, CV-1, OV-4, OV-5a, SV-4, SV-5a, StdV-1, DIV-2 and requirement trace tables from the tags of the model, and write them as Markdown. */
            @Code { glob = "crates/sysml-core/src/tools/dodaf_tables.rs"; symbol = "build_av1"; }
            @Code { glob = "crates/sysml-core/src/tools/dodaf_tables.rs"; symbol = "build_sv5a"; }
            @Code { glob = "crates/sysml-core/src/tools/dodaf_tables.rs"; symbol = "render_markdown"; }
        }
    }

    package ModelRequests {
        doc /* Functions of ModelApi about model requests. */
        #SystemFunction action def AnswerModelTree {
            doc /* Answer the model tree request lazily by element ID. */
            @Code { glob = "crates/sysml-core/src/model_api.rs"; symbol = "tree"; }
            @Code { glob = "crates/sysml-core/src/model_api.rs"; symbol = "tree_without"; }
        }
        #SystemFunction action def AnswerModelElement {
            doc /* Answer the details of one element. */
            @Code { glob = "crates/sysml-core/src/model_api.rs"; symbol = "element"; }
        }
        #SystemFunction action def AnswerModelValidate {
            doc /* Answer the problems of one file or of the whole workspace in plain JSON, leaving out files without problems. */
            @Code { glob = "crates/sysml-core/src/model_api.rs"; symbol = "validate"; }
            @Code { glob = "crates/sysml-core/src/model_api.rs"; symbol = "validate_without"; }
        }
        #SystemFunction action def AnswerModelDocuments {
            doc /* Answer the whole element model of the requested documents at once, and name the documents that are not in the workspace. */
            @Code { glob = "crates/sysml-core/src/model_api.rs"; symbol = "documents"; }
            @Code { glob = "crates/sysml-core/src/model_api.rs"; symbol = "documents_without"; }
        }
        #SystemFunction action def DescribeElementForDisplay {
            doc /* Give an element its icon key, its one-line description and the text of its documentation, and say which kinds the tree hides. */
            @Code { glob = "crates/sysml-core/src/model_api.rs"; symbol = "icon_key"; }
            @Code { glob = "crates/sysml-core/src/model_api.rs"; symbol = "description"; }
            @Code { glob = "crates/sysml-core/src/model_api.rs"; symbol = "documentation"; }
        }
    }

    package Transactions {
        doc /* Functions of BatchApply about transactions. */
        #SystemFunction action def ParseOperationList {
            doc /* Read the list of tool operations from JSON and reject a list that is empty or names an unknown or editor-only tool. */
        }
        #SystemFunction action def ApplyOperations {
            doc /* Run a list of tool operations in order, each seeing the result of the previous one, and write nothing if one fails. */
        }
        #SystemFunction action def FollowDependentsInBatch {
            doc /* Follow each rename or delete of a batch into the open projects that depend on this one, and fail the operation that a dependent cannot follow. */
        }
    }

    package Exposure {
        doc /* Functions of Facade about exposure. */
        #SystemFunction action def ExposeCoreApi {
            doc /* List the modules of the crate as its public interface: parser, model, planner, tools, project files and the small shared types for a position, a severity and a diagnostic. */
        }
    }
}

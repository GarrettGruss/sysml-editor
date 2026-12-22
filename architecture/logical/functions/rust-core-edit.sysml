package FnRustCoreEdit {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of RustCore (Edit), grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Planning {
        doc /* Functions of PlanCore about planning. */
        #SystemFunction action def PlanEdit {
            doc /* Turn one operation into text edits per file and ID changes. */
        }
        #SystemFunction action def InsertMember {
            doc /* Write a new declaration into an owner in the style of its file. */
        }
        #SystemFunction action def ScanReferences {
            doc /* Find every reference to an element across all files. */
        }
        #SystemFunction action def PlanSetProperties {
            doc /* Change name, short name, multiplicity, visibility, type or documentation of an element. */
        }
    }

    package Refactoring {
        doc /* Functions of RenameMove about refactoring. */
        #SystemFunction action def PlanRename {
            doc /* Rename an element and every reference to it. */
        }
        #SystemFunction action def PlanMove {
            doc /* Move a member to another owner, or nest it by drop, and rewrite the references that break. */
        }
        #SystemFunction action def PlanDuplicate {
            doc /* Copy declarations under a unique name. */
        }
        #SystemFunction action def PlanExportPackage {
            doc /* Move or copy a package into its own file. */
        }
        #SystemFunction action def PlanFindReplace {
            doc /* Find and replace names and documentation, refusing name clashes. */
        }
        #SystemFunction action def PlanDelete {
            doc /* Delete an element and what depends on it. */
        }
        #SystemFunction action def ListDeleteImpact {
            doc /* Say what a delete would change before it is done. */
        }
        #SystemFunction action def PlanFollowDependents {
            doc /* Follow a rename or delete into the open projects that depend on the edited one. */
        }
    }

    package Relationships {
        doc /* Functions of RelationEdits about relationships. */
        #SystemFunction action def ListRelationshipKinds {
            doc /* Say which relationship kinds are valid between two elements and why others are not. */
        }
        #SystemFunction action def PlanRelationship {
            doc /* Write a connection, interface, binding, flow, allocation, satisfy or dependency statement. */
        }
        #SystemFunction action def PlanSpecialization {
            doc /* Make a definition specialize another or a usage subset another. */
        }
        #SystemFunction action def PlanRedefinition {
            doc /* Redefine an inherited feature inside a usage. */
        }
        #SystemFunction action def PlanTagging {
            doc /* Add or remove a tag or an annotation with values. */
        }
        #SystemFunction action def PlanExpressionEdit {
            doc /* Change the value of a usage, a constraint body or a guard as text. */
        }
        #SystemFunction action def PlanRepair {
            doc /* Change a kind keyword, replace a reference or reverse a statement. */
        }
        #SystemFunction action def PlanShorthandLabel {
            doc /* Apply the shorthand label grammar to a usage header. */
        }
    }

    package Behaviour {
        doc /* Functions of BehaviourEdits about behaviour. */
        #SystemFunction action def PlanSuccession {
            doc /* Add or remove a succession or a control node in an action flow. */
        }
        #SystemFunction action def PlanTransition {
            doc /* Add or change a transition with trigger, guard and effect. */
        }
        #SystemFunction action def PlanStateAction {
            doc /* Add an entry, do or exit action to a state. */
        }
        #SystemFunction action def PlanMessage {
            doc /* Add or change a message in a sequence. */
        }
        #SystemFunction action def PlanUseCaseMember {
            doc /* Add an actor, a subject or an included use case. */
        }
        #SystemFunction action def PlanVariability {
            doc /* Declare variations and variants and choose a variant in a usage. */
        }
        #SystemFunction action def ReadBehaviourModel {
            doc /* Read successions, flows, states and interactions from the model. */
        }
    }

    package Requirements {
        doc /* Functions of RequirementEdits about requirements. */
        #SystemFunction action def PlanRequirementLink {
            doc /* Add or remove a verify or derivation link. */
        }
        #SystemFunction action def PlanRequirementMove {
            doc /* Move a requirement, section or paragraph in the document order. */
        }
        #SystemFunction action def PlanRequirementPart {
            doc /* Add or remove a require or assume constraint, a stakeholder or a concern. */
        }
    }

    package Synchronisation {
        doc /* Functions of DiagramSync about synchronisation. */
        #SystemFunction action def UpdateDiagramsAfterEdit {
            doc /* Rewrite diagram files so they still name the elements that an edit changed. */
        }
        #SystemFunction action def UpdateDiagramListAfterEdit {
            doc /* Rewrite the element names in diagrams.toml after a rename, move or delete. */
        }
    }

    package Dispatch {
        doc /* Functions of ToolDispatch about dispatch. */
        #SystemFunction action def CallTool {
            doc /* Run a tool by name on a model snapshot and return its result and plan. */
        }
        #SystemFunction action def ValidateToolInput {
            doc /* Check a tool call's input against its schema with the same messages everywhere. */
        }
        #SystemFunction action def ListModelFiles {
            doc /* Answer sysml_list_files: files, root packages and syntax errors. */
        }
        #SystemFunction action def ReadElementTree {
            doc /* Answer sysml_get_element_tree: a subtree by qualified name. */
        }
        #SystemFunction action def ReadElement {
            doc /* Answer sysml_get_element: details, relationships, file and lines of one element. */
        }
        #SystemFunction action def ValidateModelTool {
            doc /* Answer sysml_validate: syntax errors and unresolved names. */
        }
        #SystemFunction action def ReadUsageGuide {
            doc /* Answer sysml_guide: the bundled usage guides. */
        }
        #SystemFunction action def ReadRelatedElements {
            doc /* Answer sysml_related_elements and sysml_shown_in. */
        }
        #SystemFunction action def SetVisibilityTool {
            doc /* Answer sysml_set_visibility and the delete-impact read tool. */
        }
    }

    package DiagramToolCalls {
        doc /* Functions of DiagramTools about diagram tool calls. */
        #SystemFunction action def ListDiagrams {
            doc /* Answer sysml_list_diagrams. */
        }
        #SystemFunction action def ReadDiagram {
            doc /* Answer sysml_read_diagram with nodes, lines, lanes and an optional image. */
        }
        #SystemFunction action def CreateDiagram {
            doc /* Answer sysml_create_diagram for a root element and a kind. */
        }
        #SystemFunction action def AddToDiagram {
            doc /* Answer sysml_add_to_diagram and sysml_remove_from_diagram. */
        }
        #SystemFunction action def LayoutDiagram {
            doc /* Answer sysml_layout_diagram: direction, groups, swimlanes. */
        }
        #SystemFunction action def SetDiagramView {
            doc /* Answer sysml_diagram_view and sysml_show_hide_diagram_members: hide, show, fade, pin, frame, banner, style. */
        }
        #SystemFunction action def ApplyDiagramAspect {
            doc /* Answer sysml_apply_diagram_aspect. */
        }
        #SystemFunction action def CheckDiagramTool {
            doc /* Answer sysml_diagram_check. */
        }
        #SystemFunction action def BuildDiagramListTool {
            doc /* Answer sysml_build_diagrams: create, fill, check and save every diagram of the list. */
        }
        #SystemFunction action def ComputeDiagramRelations {
            doc /* Decide which elements are drawn as lines, between which ends, and which lane each action is in. */
        }
    }

    package EditTools {
        doc /* Functions of ModelEditTools about edit tools. */
        #SystemFunction action def CreateElementTool {
            doc /* Answer sysml_create_element with the new declaration and its plan. */
        }
        #SystemFunction action def RenameElementTool {
            doc /* Answer sysml_rename_element and sysml_delete_element. */
        }
        #SystemFunction action def SetPropertiesTool {
            doc /* Answer sysml_set_element_properties and sysml_set_expression. */
        }
        #SystemFunction action def CreateRelationshipTool {
            doc /* Answer sysml_create_relationship. */
        }
        #SystemFunction action def RepairElementTool {
            doc /* Answer sysml_repair_element and sysml_redefine_feature. */
        }
        #SystemFunction action def DuplicateElementTool {
            doc /* Answer sysml_duplicate_element. */
        }
        #SystemFunction action def SetTransitionTool {
            doc /* Answer sysml_set_transition and sysml_state_action. */
        }
        #SystemFunction action def AddCaseMemberTool {
            doc /* Answer sysml_add_case_member. */
        }
        #SystemFunction action def CreateVariationTool {
            doc /* Answer sysml_create_variation and sysml_set_variant. */
        }
        #SystemFunction action def ExportPackageTool {
            doc /* Answer sysml_export_package. */
        }
        #SystemFunction action def FindReplaceTool {
            doc /* Answer sysml_find_replace. */
        }
    }

    package RequirementToolCalls {
        doc /* Functions of RequirementsTools about requirement tool calls. */
        #SystemFunction action def ReadRequirementsDocument {
            doc /* Answer sysml_read_requirements_document. */
        }
        #SystemFunction action def CreateRequirementTool {
            doc /* Answer sysml_create_requirement and sysml_requirement_part. */
        }
        #SystemFunction action def ReadVerificationMatrix {
            doc /* Answer sysml_read_verification_matrix. */
        }
    }

    package DodafToolCalls {
        doc /* Functions of DodafTools about dodaf tool calls. */
        #SystemFunction action def PlanDodafViewsTool {
            doc /* Answer sysml_dodaf_generate with plan: which views, what is missing. */
        }
        #SystemFunction action def GenerateDodafTool {
            doc /* Generate DoDAF tables and the document from tagged elements. */
        }
        #SystemFunction action def AddDodafLibraryTool {
            doc /* Copy the DoDAF library into the workspace. */
        }
    }

    package ModelRequests {
        doc /* Functions of ModelApi about model requests. */
        #SystemFunction action def AnswerModelTree {
            doc /* Answer the model tree request lazily by element ID. */
        }
        #SystemFunction action def AnswerModelElement {
            doc /* Answer the details of one element. */
        }
    }

    package Transactions {
        doc /* Functions of BatchApply about transactions. */
        #SystemFunction action def ApplyOperations {
            doc /* Run a list of tool operations in order, each seeing the result of the previous one, and write nothing if one fails. */
        }
    }

    package Exposure {
        doc /* Functions of Facade about exposure. */
        #SystemFunction action def ExposeCoreApi {
            doc /* Expose the parser, model, planner and tools to the other crates. */
        }
    }
}

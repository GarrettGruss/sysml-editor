package RustCoreEditStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnRustCoreEdit::*;
    doc /* The parts of RustCore (Edit): its components and, below them, the leaf components that own the code. */

    #Component part def EditPlanner {
        doc /* Turns an operation on elements into a plan of text edits per file, without touching any file. */
        part planCore : PlanCore;
        part renameMove : RenameMove;
        part relationEdits : RelationEdits;
        part behaviourEdits : BehaviourEdits;
        part requirementEdits : RequirementEdits;
        part diagramSync : DiagramSync;
    }

    #Leaf part def PlanCore {
        doc /* The base of the planner: ID-addressed operations in, a plan out; creating members, writing references with their imports, comments, properties and types. */
        @Owns { glob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member,props,settype,direction}.rs"; }
        perform action planEdit : Planning::PlanEdit;
        perform action insertMember : Planning::InsertMember;
        perform action scanReferences : Planning::ScanReferences;
        perform action planSetProperties : Planning::PlanSetProperties;
    }

    #Leaf part def RenameMove {
        doc /* Refactoring plans: rename, move, nest by drop, duplicate, export a package, find and replace, delete with its impact, and following a change into dependent projects. */
        @Owns { glob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
        perform action planRename : Refactoring::PlanRename;
        perform action planMove : Refactoring::PlanMove;
        perform action planDuplicate : Refactoring::PlanDuplicate;
        perform action planExportPackage : Refactoring::PlanExportPackage;
        perform action planFindReplace : Refactoring::PlanFindReplace;
        perform action planDelete : Refactoring::PlanDelete;
        perform action listDeleteImpact : Refactoring::ListDeleteImpact;
        perform action planFollowDependents : Refactoring::PlanFollowDependents;
    }

    #Leaf part def RelationEdits {
        doc /* Plans for relationships and statements: connections, interfaces, bindings, flows, allocations, satisfy, specialization, redefinition, tags, expressions and repairs. */
        @Owns { glob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
        perform action listRelationshipKinds : Relationships::ListRelationshipKinds;
        perform action planRelationship : Relationships::PlanRelationship;
        perform action planSpecialization : Relationships::PlanSpecialization;
        perform action planRedefinition : Relationships::PlanRedefinition;
        perform action planTagging : Relationships::PlanTagging;
        perform action planExpressionEdit : Relationships::PlanExpressionEdit;
        perform action planRepair : Relationships::PlanRepair;
        perform action planShorthandLabel : Relationships::PlanShorthandLabel;
    }

    #Leaf part def BehaviourEdits {
        doc /* Plans and reading for behaviour: successions, transitions, state actions, messages, use cases and variability. */
        @Owns { glob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
        perform action planSuccession : Behaviour::PlanSuccession;
        perform action planTransition : Behaviour::PlanTransition;
        perform action planStateAction : Behaviour::PlanStateAction;
        perform action planMessage : Behaviour::PlanMessage;
        perform action planUseCaseMember : Behaviour::PlanUseCaseMember;
        perform action planVariability : Behaviour::PlanVariability;
        perform action readBehaviourModel : Behaviour::ReadBehaviourModel;
    }

    #Leaf part def RequirementEdits {
        doc /* Plans for the requirements editor: verify and derivation links, moving requirements and sections, and the parts of a requirement. */
        @Owns { glob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
        perform action planRequirementLink : Requirements::PlanRequirementLink;
        perform action planRequirementMove : Requirements::PlanRequirementMove;
        perform action planRequirementPart : Requirements::PlanRequirementPart;
    }

    #Leaf part def DiagramSync {
        doc /* Keeps diagram files and diagrams.toml in step with model edits such as renames, moves and deletes. */
        @Owns { glob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
        perform action updateDiagramsAfterEdit : Synchronisation::UpdateDiagramsAfterEdit;
        perform action updateDiagramListAfterEdit : Synchronisation::UpdateDiagramListAfterEdit;
    }

    #Component part def ToolHandlers {
        doc /* Runs the named agent tools of the tool contract on a model snapshot and returns JSON results and edit plans. */
        part toolDispatch : ToolDispatch;
        part diagramTools : DiagramTools;
        part modelEditTools : ModelEditTools;
        part requirementsTools : RequirementsTools;
        part dodafTools : DodafTools;
    }

    #Leaf part def ToolDispatch {
        doc /* Runs a named tool: checks its input against the contract, runs the read tools and returns the write tools' changes as a plan for the caller to apply. */
        @Owns { glob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
        perform action callTool : Dispatch::CallTool;
        perform action validateToolInput : Dispatch::ValidateToolInput;
        perform action listModelFiles : Dispatch::ListModelFiles;
        perform action readElementTree : Dispatch::ReadElementTree;
        perform action readElement : Dispatch::ReadElement;
        perform action validateModelTool : Dispatch::ValidateModelTool;
        perform action readUsageGuide : Dispatch::ReadUsageGuide;
        perform action readRelatedElements : Dispatch::ReadRelatedElements;
        perform action setVisibilityTool : Dispatch::SetVisibilityTool;
    }

    #Leaf part def DiagramTools {
        doc /* The diagram tools and the diagram model they share with the webview: list, read, create, add, remove, layout, view, aspects, build list and checks, and which elements are drawn as lines and lanes. */
        @Owns { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; }
        @Owns { glob = "crates/sysml-core/src/tools/diagram_tools/**"; }
        @Owns { glob = "crates/sysml-core/src/tools/diagram_model.rs"; }
        perform action listDiagrams : DiagramToolCalls::ListDiagrams;
        perform action readDiagram : DiagramToolCalls::ReadDiagram;
        perform action createDiagram : DiagramToolCalls::CreateDiagram;
        perform action addToDiagram : DiagramToolCalls::AddToDiagram;
        perform action layoutDiagram : DiagramToolCalls::LayoutDiagram;
        perform action setDiagramView : DiagramToolCalls::SetDiagramView;
        perform action applyDiagramAspect : DiagramToolCalls::ApplyDiagramAspect;
        perform action checkDiagramTool : DiagramToolCalls::CheckDiagramTool;
        perform action buildDiagramListTool : DiagramToolCalls::BuildDiagramListTool;
        perform action computeDiagramRelations : DiagramToolCalls::ComputeDiagramRelations;
    }

    #Leaf part def ModelEditTools {
        doc /* The write tools: create, rename, delete, set properties, relationships, repair, redefine, duplicate, transitions, state actions, case members, variations, expressions, package export and find and replace. */
        @Owns { glob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
        perform action createElementTool : EditTools::CreateElementTool;
        perform action renameElementTool : EditTools::RenameElementTool;
        perform action setPropertiesTool : EditTools::SetPropertiesTool;
        perform action createRelationshipTool : EditTools::CreateRelationshipTool;
        perform action repairElementTool : EditTools::RepairElementTool;
        perform action duplicateElementTool : EditTools::DuplicateElementTool;
        perform action setTransitionTool : EditTools::SetTransitionTool;
        perform action addCaseMemberTool : EditTools::AddCaseMemberTool;
        perform action createVariationTool : EditTools::CreateVariationTool;
        perform action exportPackageTool : EditTools::ExportPackageTool;
        perform action findReplaceTool : EditTools::FindReplaceTool;
    }

    #Leaf part def RequirementsTools {
        doc /* The requirements tools and the requirements model they read: a package as a specification document, creating a requirement, the verification matrix and the requirement part tool. */
        @Owns { glob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
        perform action readRequirementsDocument : RequirementToolCalls::ReadRequirementsDocument;
        perform action createRequirementTool : RequirementToolCalls::CreateRequirementTool;
        perform action readVerificationMatrix : RequirementToolCalls::ReadVerificationMatrix;
    }

    #Leaf part def DodafTools {
        doc /* The DoDAF tool: the library copy, the plan with its checks and the generation of views, tables and the document. */
        @Owns { glob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
        perform action planDodafViewsTool : DodafToolCalls::PlanDodafViewsTool;
        perform action generateDodafTool : DodafToolCalls::GenerateDodafTool;
        perform action addDodafLibraryTool : DodafToolCalls::AddDodafLibraryTool;
    }

    #Component part def Api {
        doc /* The thin faces of the crate that other programs call. */
        part modelApi : ModelApi;
        part batchApply : BatchApply;
        part facade : Facade;
    }

    #Leaf part def ModelApi {
        doc /* The model requests of the language server in plain JSON: tree by ID, element details and validation. */
        @Owns { glob = "crates/sysml-core/src/model_api.rs"; }
        perform action answerModelTree : ModelRequests::AnswerModelTree;
        perform action answerModelElement : ModelRequests::AnswerModelElement;
    }

    #Leaf part def BatchApply {
        doc /* Runs many tool operations as one all-or-nothing transaction over one snapshot. */
        @Owns { glob = "crates/sysml-core/src/apply.rs"; }
        perform action applyOperations : Transactions::ApplyOperations;
    }

    #Leaf part def Facade {
        doc /* The crate's module list and public re-exports. */
        @Owns { glob = "crates/sysml-core/src/lib.rs"; }
        perform action exposeCoreApi : Exposure::ExposeCoreApi;
    }
}

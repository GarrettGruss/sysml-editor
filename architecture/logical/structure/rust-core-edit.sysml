package RustCoreEditStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerRustCore::*;
    private import InnerRustCoreEdit::*;
    private import FnRustCoreEdit::*;
    doc /* The parts of RustCore that plan edits, run the agent tools and face the other programs: the edit planner, the agent tool handlers and the thin faces of the crate, with their components and, below them, the leaf components that own the code. */

    #Component part def EditPlanner {
        doc /* Turns an operation on elements into a plan of text edits per file, without touching any file. */
        part planCore : PlanCore;
        part propertyEdits : PropertyEdits;
        part renameMove : RenameMove;
        part relationEdits : RelationEdits;
        part behaviourEdits : BehaviourEdits;
        part requirementEdits : RequirementEdits;
        part diagramSync : DiagramSync;
        port editPlannerModelCalls : EditPlannerModelCallsPort;
        bind editPlannerModelCalls = planCore.editPlannerModelCalls;
        port editPlannerSyntaxCalls : EditPlannerSyntaxCallsPort;
        bind editPlannerSyntaxCalls = planCore.editPlannerSyntaxCalls;
        port editPlannerDiagramsCalls : EditPlannerDiagramsCallsPort;
        bind editPlannerDiagramsCalls = diagramSync.editPlannerDiagramsCalls;
        port analysisEditPlannerCalls : ~AnalysisEditPlannerCallsPort;
        bind analysisEditPlannerCalls = planCore.analysisEditPlannerCalls;
        port projectEditPlannerCalls : ~ProjectEditPlannerCallsPort;
        bind projectEditPlannerCalls = planCore.projectEditPlannerCalls;
        port toolHandlersEditPlannerCalls : ~ToolHandlersEditPlannerCallsPort;
        bind toolHandlersEditPlannerCalls = planCore.toolHandlersEditPlannerCalls;
        port apiEditPlannerCalls : ~ApiEditPlannerCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port bridgeCoreCalls : ~BridgeCoreCallsPort;
        bind apiEditPlannerCalls = planCore.apiEditPlannerCalls;
        bind cliCoreCalls = planCore.cliCoreCalls;
        bind serverCoreCalls = planCore.serverCoreCalls;
        bind bridgeCoreCalls = planCore.bridgeCoreCalls;
        bind editPlannerModelCalls = propertyEdits.editPlannerModelCalls;
        bind editPlannerModelCalls = renameMove.editPlannerModelCalls;
        bind editPlannerSyntaxCalls = relationEdits.editPlannerSyntaxCalls;
        bind editPlannerModelCalls = relationEdits.editPlannerModelCalls;
        bind toolHandlersEditPlannerCalls = behaviourEdits.toolHandlersEditPlannerCalls;
        bind editPlannerSyntaxCalls = behaviourEdits.editPlannerSyntaxCalls;
        bind editPlannerModelCalls = behaviourEdits.editPlannerModelCalls;
        bind editPlannerModelCalls = requirementEdits.editPlannerModelCalls;
        bind editPlannerModelCalls = diagramSync.editPlannerModelCalls;
        interface renameMovePlanningToolkit : PlanningToolkit connect renameMove.planningToolkit to planCore.toolkitForRenameMove;
        interface propertyEditsPlanningToolkit : PlanningToolkit connect propertyEdits.planningToolkit to planCore.toolkitForPropertyEdits;
        interface relationEditsPlanningToolkit : PlanningToolkit connect relationEdits.planningToolkit to planCore.toolkitForRelationEdits;
        interface behaviourEditsPlanningToolkit : PlanningToolkit connect behaviourEdits.planningToolkit to planCore.toolkitForBehaviourEdits;
        interface requirementEditsPlanningToolkit : PlanningToolkit connect requirementEdits.planningToolkit to planCore.toolkitForRequirementEdits;
        interface diagramSyncModelAccess : PlanningModelAccess connect diagramSync.planningModelAccess to planCore.modelAccessForDiagramSync;
        interface behaviourStatementWriting : StatementWriting connect behaviourEdits.statementWriting to relationEdits.statementWritingForBehaviour;
        interface requirementStatementWriting : StatementWriting connect requirementEdits.statementWriting to relationEdits.statementWritingForRequirements;
        interface behaviourRefactoringCalls : RefactoringCalls connect behaviourEdits.refactoringCalls to renameMove.refactoringForBehaviour;
        interface relationRefactoringCalls : RefactoringCalls connect relationEdits.refactoringCalls to renameMove.refactoringForRelations;
        interface requirementRefactoringCalls : RefactoringCalls connect requirementEdits.refactoringCalls to renameMove.refactoringForRequirements;
        interface renameMoveDiagramUpdates : DiagramUpdates connect renameMove.diagramUpdates to diagramSync.updatesFromRenameMove;
    }

    #Leaf part def PlanCore {
        doc /* The base of the planner: it loads the model snapshot, takes an operation by element ID and hands it to the planner that owns it, checks the plan, and creates members and writes references with their imports and comments. */
        @Owns { glob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
        port toolkitForRenameMove : ~PlanningToolkitPort;
        port toolkitForPropertyEdits : ~PlanningToolkitPort;
        port toolkitForRelationEdits : ~PlanningToolkitPort;
        port toolkitForBehaviourEdits : ~PlanningToolkitPort;
        port toolkitForRequirementEdits : ~PlanningToolkitPort;
        port modelAccessForDiagramSync : ~PlanningModelAccessPort;
        port editPlannerModelCalls : EditPlannerModelCallsPort;
        port editPlannerSyntaxCalls : EditPlannerSyntaxCallsPort;
        port analysisEditPlannerCalls : ~AnalysisEditPlannerCallsPort;
        port projectEditPlannerCalls : ~ProjectEditPlannerCallsPort;
        port toolHandlersEditPlannerCalls : ~ToolHandlersEditPlannerCallsPort;
        port apiEditPlannerCalls : ~ApiEditPlannerCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port bridgeCoreCalls : ~BridgeCoreCallsPort;
        perform action loadEditProject : Planning::LoadEditProject;
        perform action planEdit : Planning::PlanEdit;
        perform action validatePlan : Planning::ValidatePlan;
        perform action spliceTextEdits : Planning::SpliceTextEdits;
        perform action insertMember : Planning::InsertMember;
        perform action planAddElement : Planning::PlanAddElement;
        perform action planAddMember : Planning::PlanAddMember;
        perform action locateDeclaration : Planning::LocateDeclaration;
        perform action writeReference : Planning::WriteReference;
        perform action scanReferences : Planning::ScanReferences;
        perform action planSetDocumentation : Planning::PlanSetDocumentation;
    }

    #Leaf part def PropertyEdits {
        doc /* Plans that change one property of one element: its short name, multiplicity, visibility, type or direction. */
        @Owns { glob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
        port planningToolkit : PlanningToolkitPort;
        port editPlannerModelCalls : EditPlannerModelCallsPort;
        perform action planSetProperties : PropertyEditing::PlanSetProperties;
    }

    #Leaf part def RenameMove {
        doc /* Refactoring plans: rename, move, nest by drop, duplicate, export a package, find and replace, delete with its impact, and following a change into dependent projects. */
        @Owns { glob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
        port planningToolkit : PlanningToolkitPort;
        port refactoringForBehaviour : ~RefactoringCallsPort;
        port refactoringForRelations : ~RefactoringCallsPort;
        port refactoringForRequirements : ~RefactoringCallsPort;
        port diagramUpdates : DiagramUpdatesPort;
        port editPlannerModelCalls : EditPlannerModelCallsPort;
        perform action planRename : Refactoring::PlanRename;
        perform action planMove : Refactoring::PlanMove;
        perform action planNest : Refactoring::PlanNest;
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
        port planningToolkit : PlanningToolkitPort;
        port statementWritingForBehaviour : ~StatementWritingPort;
        port statementWritingForRequirements : ~StatementWritingPort;
        port refactoringCalls : RefactoringCallsPort;
        port editPlannerSyntaxCalls : EditPlannerSyntaxCallsPort;
        port editPlannerModelCalls : EditPlannerModelCallsPort;
        perform action listRelationshipKindsOfPair : Relationships::ListRelationshipKindsOfPair;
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
        port planningToolkit : PlanningToolkitPort;
        port statementWriting : StatementWritingPort;
        port refactoringCalls : RefactoringCallsPort;
        port toolHandlersEditPlannerCalls : ~ToolHandlersEditPlannerCallsPort;
        port editPlannerSyntaxCalls : EditPlannerSyntaxCallsPort;
        port editPlannerModelCalls : EditPlannerModelCallsPort;
        perform action planSuccession : Behaviour::PlanSuccession;
        perform action planTransition : Behaviour::PlanTransition;
        perform action planStateAction : Behaviour::PlanStateAction;
        perform action planMessage : Behaviour::PlanMessage;
        perform action planUseCaseMember : Behaviour::PlanUseCaseMember;
        perform action planVariability : Behaviour::PlanVariability;
        perform action readBehaviourModel : Behaviour::ReadBehaviourModel;
    }

    #Leaf part def RequirementEdits {
        doc /* Plans for the requirements editor: verify and derivation links, sections and paragraphs of a requirements document, and the parts of a requirement. */
        @Owns { glob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
        port planningToolkit : PlanningToolkitPort;
        port statementWriting : StatementWritingPort;
        port refactoringCalls : RefactoringCallsPort;
        port editPlannerModelCalls : EditPlannerModelCallsPort;
        perform action planRequirementLink : Requirements::PlanRequirementLink;
        perform action planDocumentBlock : Requirements::PlanDocumentBlock;
        perform action planRequirementPart : Requirements::PlanRequirementPart;
    }

    #Leaf part def DiagramSync {
        doc /* Keeps diagram files and diagrams.toml in step with model edits such as renames, moves and deletes, and records the text each plan was made from. */
        @Owns { glob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
        port planningModelAccess : PlanningModelAccessPort;
        port updatesFromRenameMove : ~DiagramUpdatesPort;
        port editPlannerDiagramsCalls : EditPlannerDiagramsCallsPort;
        port editPlannerModelCalls : EditPlannerModelCallsPort;
        perform action updateDiagramsAfterEdit : Synchronisation::UpdateDiagramsAfterEdit;
        perform action updateDiagramListAfterEdit : Synchronisation::UpdateDiagramListAfterEdit;
        perform action recordPlanSources : Synchronisation::RecordPlanSources;
    }

    #Component part def ToolHandlers {
        doc /* Runs the named agent tools of the tool contract on a model snapshot and returns JSON results and edit plans. */
        part toolDispatch : ToolDispatch;
        part diagramTools : DiagramTools;
        part modelEditTools : ModelEditTools;
        part requirementsTools : RequirementsTools;
        part dodafTools : DodafTools;
        port bridgeCoreCalls : ~BridgeCoreCallsPort;
        bind bridgeCoreCalls = toolDispatch.bridgeCoreCalls;
        port agentGuideEmbedding : AgentGuideEmbeddingPort;
        bind agentGuideEmbedding = toolDispatch.agentGuideEmbedding;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        bind fileAccessRustCore = diagramTools.fileAccessRustCore;
        port toolHandlersEditPlannerCalls : ToolHandlersEditPlannerCallsPort;
        bind toolHandlersEditPlannerCalls = modelEditTools.toolHandlersEditPlannerCalls;
        port toolHandlersModelCalls : ToolHandlersModelCallsPort;
        bind toolHandlersModelCalls = toolDispatch.toolHandlersModelCalls;
        port toolHandlersApiCalls : ToolHandlersApiCallsPort;
        bind toolHandlersApiCalls = toolDispatch.toolHandlersApiCalls;
        port toolHandlersAnalysisCalls : ToolHandlersAnalysisCallsPort;
        bind toolHandlersAnalysisCalls = toolDispatch.toolHandlersAnalysisCalls;
        port toolHandlersDiagramsCalls : ToolHandlersDiagramsCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        bind toolHandlersDiagramsCalls = diagramTools.toolHandlersDiagramsCalls;
        bind cliCoreCalls = toolDispatch.cliCoreCalls;
        bind serverCoreCalls = toolDispatch.serverCoreCalls;
        bind toolHandlersEditPlannerCalls = toolDispatch.toolHandlersEditPlannerCalls;
        bind toolHandlersEditPlannerCalls = diagramTools.toolHandlersEditPlannerCalls;
        bind toolHandlersEditPlannerCalls = requirementsTools.toolHandlersEditPlannerCalls;
        bind toolHandlersEditPlannerCalls = dodafTools.toolHandlersEditPlannerCalls;
        bind toolHandlersModelCalls = diagramTools.toolHandlersModelCalls;
        bind toolHandlersAnalysisCalls = diagramTools.toolHandlersAnalysisCalls;
        bind toolHandlersModelCalls = modelEditTools.toolHandlersModelCalls;
        bind toolHandlersApiCalls = requirementsTools.toolHandlersApiCalls;
        bind toolHandlersModelCalls = requirementsTools.toolHandlersModelCalls;
        bind toolHandlersModelCalls = dodafTools.toolHandlersModelCalls;
        interface diagramToolRouting : ToolRouting connect toolDispatch.diagramToolRouting to diagramTools.toolRouting;
        interface modelEditToolRouting : ToolRouting connect toolDispatch.modelEditToolRouting to modelEditTools.toolRouting;
        interface requirementsToolRouting : ToolRouting connect toolDispatch.requirementsToolRouting to requirementsTools.toolRouting;
        interface dodafToolServiceUse : ToolServiceUse connect dodafTools.toolServiceUse to toolDispatch.serviceForDodaf;
        interface requirementsToolServiceUse : ToolServiceUse connect requirementsTools.writeToolHelpers to modelEditTools.helpersForRequirements;
        interface dodafDiagramBuilding : DiagramBuilding connect dodafTools.diagramBuilding to diagramTools.diagramBuildingForDodaf;
    }

    #Leaf part def ToolDispatch {
        doc /* Runs a named tool: checks its input against the contract, answers the read tools and the tools that rename, delete or set the visibility of any element, and returns the write tools' changes as a plan for the caller to apply. It also holds the model service that every tool uses to find elements and plan. */
        @Owns { glob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
        port diagramToolRouting : ToolRoutingPort;
        port modelEditToolRouting : ToolRoutingPort;
        port requirementsToolRouting : ToolRoutingPort;
        port serviceForDodaf : ~ToolServiceUsePort;
        port bridgeCoreCalls : ~BridgeCoreCallsPort;
        port toolHandlersAnalysisCalls : ToolHandlersAnalysisCallsPort;
        port toolHandlersModelCalls : ToolHandlersModelCallsPort;
        port toolHandlersApiCalls : ToolHandlersApiCallsPort;
        port agentGuideEmbedding : AgentGuideEmbeddingPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port toolHandlersEditPlannerCalls : ToolHandlersEditPlannerCallsPort;
        perform action callTool : Dispatch::CallTool;
        perform action listContractTools : Dispatch::ListContractTools;
        perform action validateToolInput : Dispatch::ValidateToolInput;
        perform action locateToolTarget : Dispatch::LocateToolTarget;
        perform action composeToolPlan : Dispatch::ComposeToolPlan;
        perform action listModelFiles : Dispatch::ListModelFiles;
        perform action readElementTree : Dispatch::ReadElementTree;
        perform action readElement : Dispatch::ReadElement;
        perform action validateModelTool : Dispatch::ValidateModelTool;
        perform action readUsageGuide : Dispatch::ReadUsageGuide;
        perform action readRelatedElements : Dispatch::ReadRelatedElements;
        perform action readRelationshipKindsTool : Dispatch::ReadRelationshipKindsTool;
        perform action readDeleteImpactTool : Dispatch::ReadDeleteImpactTool;
        perform action setVisibilityTool : Dispatch::SetVisibilityTool;
        perform action renameElementTool : Dispatch::RenameElementTool;
        perform action deleteElementTool : Dispatch::DeleteElementTool;
    }

    #Leaf part def DiagramTools {
        doc /* The diagram tools and the diagram model they share with the webview: list, read, create, add, remove, view, aspects, shown in, the diagram checks and the list of diagrams, and which elements are drawn as lines and lanes. */
        @Owns { glob = "crates/sysml-core/src/tools/diagram_tools.rs"; }
        @Owns { glob = "crates/sysml-core/src/tools/diagram_tools/**"; }
        @Owns { glob = "crates/sysml-core/src/tools/diagram_model.rs"; }
        port toolRouting : ~ToolRoutingPort;
        port diagramBuildingForDodaf : ~DiagramBuildingPort;
        port toolHandlersDiagramsCalls : ToolHandlersDiagramsCallsPort;
        port fileAccessRustCore : WorkspaceFileAccessPort;
        port toolHandlersEditPlannerCalls : ToolHandlersEditPlannerCallsPort;
        port toolHandlersModelCalls : ToolHandlersModelCallsPort;
        port toolHandlersAnalysisCalls : ToolHandlersAnalysisCallsPort;
        perform action listDiagrams : DiagramToolCalls::ListDiagrams;
        perform action readDiagram : DiagramToolCalls::ReadDiagram;
        perform action createDiagram : DiagramToolCalls::CreateDiagram;
        perform action addToDiagram : DiagramToolCalls::AddToDiagram;
        perform action removeFromDiagram : DiagramToolCalls::RemoveFromDiagram;
        perform action layoutDiagram : DiagramToolCalls::LayoutDiagram;
        perform action setDiagramView : DiagramToolCalls::SetDiagramView;
        perform action showHideDiagramMembersTool : DiagramToolCalls::ShowHideDiagramMembersTool;
        perform action applyDiagramAspect : DiagramToolCalls::ApplyDiagramAspect;
        perform action readShownIn : DiagramToolCalls::ReadShownIn;
        perform action checkDiagramTool : DiagramToolCalls::CheckDiagramTool;
        perform action buildDiagramListTool : DiagramToolCalls::BuildDiagramListTool;
        perform action checkDiagramList : DiagramToolCalls::CheckDiagramList;
        perform action createDiagramListFile : DiagramToolCalls::CreateDiagramListFile;
        perform action computeDiagramRelations : DiagramToolCalls::ComputeDiagramRelations;
    }

    #Leaf part def ModelEditTools {
        doc /* The write tools: create, set properties, relationships, repair, redefine, duplicate, transitions, state actions, case members, variations, requirement parts, expressions, package export and find and replace. */
        @Owns { glob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
        port toolRouting : ~ToolRoutingPort;
        port helpersForRequirements : ~ToolServiceUsePort;
        port toolHandlersEditPlannerCalls : ToolHandlersEditPlannerCallsPort;
        port toolHandlersModelCalls : ToolHandlersModelCallsPort;
        perform action createElementTool : EditTools::CreateElementTool;
        perform action setPropertiesTool : EditTools::SetPropertiesTool;
        perform action setExpressionTool : EditTools::SetExpressionTool;
        perform action createRelationshipTool : EditTools::CreateRelationshipTool;
        perform action repairElementTool : EditTools::RepairElementTool;
        perform action redefineFeatureTool : EditTools::RedefineFeatureTool;
        perform action duplicateElementTool : EditTools::DuplicateElementTool;
        perform action setTransitionTool : EditTools::SetTransitionTool;
        perform action stateActionTool : EditTools::StateActionTool;
        perform action addCaseMemberTool : EditTools::AddCaseMemberTool;
        perform action createVariationTool : EditTools::CreateVariationTool;
        perform action setVariantTool : EditTools::SetVariantTool;
        perform action requirementPartTool : EditTools::RequirementPartTool;
        perform action exportPackageTool : EditTools::ExportPackageTool;
        perform action findReplaceTool : EditTools::FindReplaceTool;
    }

    #Leaf part def RequirementsTools {
        doc /* The requirements tools and the requirements model they read: a package as a specification document, creating a requirement, the verification matrix and the Markdown export of a requirements package. */
        @Owns { glob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools,planning_values}.rs"; }
        port toolRouting : ~ToolRoutingPort;
        port writeToolHelpers : ToolServiceUsePort;
        port toolHandlersEditPlannerCalls : ToolHandlersEditPlannerCallsPort;
        port toolHandlersApiCalls : ToolHandlersApiCallsPort;
        port toolHandlersModelCalls : ToolHandlersModelCallsPort;
        perform action readRequirementsDocument : RequirementToolCalls::ReadRequirementsDocument;
        perform action createRequirementTool : RequirementToolCalls::CreateRequirementTool;
        perform action readVerificationMatrix : RequirementToolCalls::ReadVerificationMatrix;
        perform action exportRequirementsDocument : RequirementToolCalls::ExportRequirementsDocument;
        perform action readPlanningValues : RequirementToolCalls::ReadPlanningValues;
        perform action readRequirementRelations : RequirementToolCalls::ReadRequirementRelations;
    }

    #Leaf part def DodafTools {
        doc /* The DoDAF tool: the library copy, the plan with its checks and the generation of views, tables and the document. */
        @Owns { glob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
        port toolServiceUse : ToolServiceUsePort;
        port diagramBuilding : DiagramBuildingPort;
        port toolHandlersEditPlannerCalls : ToolHandlersEditPlannerCallsPort;
        port toolHandlersModelCalls : ToolHandlersModelCallsPort;
        perform action planDodafViewsTool : DodafToolCalls::PlanDodafViewsTool;
        perform action generateDodafTool : DodafToolCalls::GenerateDodafTool;
        perform action addDodafLibraryTool : DodafToolCalls::AddDodafLibraryTool;
        perform action checkDodafViewGaps : DodafToolCalls::CheckDodafViewGaps;
        perform action buildDodafTables : DodafToolCalls::BuildDodafTables;
    }

    #Component part def Api {
        doc /* The thin faces of the crate that other programs call. */
        part modelApi : ModelApi;
        part batchApply : BatchApply;
        part facade : Facade;
        port cliCoreCalls : ~CliCoreCallsPort;
        bind cliCoreCalls = facade.cliCoreCalls;
        port serverCoreCalls : ~ServerCoreCallsPort;
        bind serverCoreCalls = facade.serverCoreCalls;
        port projectApiCalls : ~ProjectApiCallsPort;
        bind projectApiCalls = facade.projectApiCalls;
        port apiEditPlannerCalls : ApiEditPlannerCallsPort;
        bind apiEditPlannerCalls = batchApply.apiEditPlannerCalls;
        port toolHandlersApiCalls : ~ToolHandlersApiCallsPort;
        bind toolHandlersApiCalls = modelApi.toolHandlersApiCalls;
        port apiAnalysisCalls : ApiAnalysisCallsPort;
        bind apiAnalysisCalls = modelApi.apiAnalysisCalls;
        port apiModelCalls : ApiModelCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        bind apiModelCalls = modelApi.apiModelCalls;
        bind cliCoreCalls = batchApply.cliCoreCalls;
        bind serverCoreCalls = modelApi.serverCoreCalls;
        bind serverCoreCalls = batchApply.serverCoreCalls;
        bind physicalCoreCalls = facade.physicalCoreCalls;
        bind toolHandlersApiCalls = batchApply.toolHandlersApiCalls;
        bind apiModelCalls = batchApply.apiModelCalls;
    }

    #Leaf part def ModelApi {
        doc /* The model requests of the language server in plain JSON: tree by ID, element details, validation and the whole model of documents. */
        @Owns { glob = "crates/sysml-core/src/model_api.rs"; }
        port toolHandlersApiCalls : ~ToolHandlersApiCallsPort;
        port apiAnalysisCalls : ApiAnalysisCallsPort;
        port apiModelCalls : ApiModelCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        perform action answerModelTree : ModelRequests::AnswerModelTree;
        perform action answerModelElement : ModelRequests::AnswerModelElement;
        perform action answerModelValidate : ModelRequests::AnswerModelValidate;
        perform action answerModelDocuments : ModelRequests::AnswerModelDocuments;
        perform action describeElementForDisplay : ModelRequests::DescribeElementForDisplay;
    }

    #Leaf part def BatchApply {
        doc /* Runs many tool operations as one all-or-nothing transaction over one snapshot. */
        @Owns { glob = "crates/sysml-core/src/apply.rs"; }
        port apiEditPlannerCalls : ApiEditPlannerCallsPort;
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port toolHandlersApiCalls : ~ToolHandlersApiCallsPort;
        port apiModelCalls : ApiModelCallsPort;
        perform action parseOperationList : Transactions::ParseOperationList;
        perform action applyOperations : Transactions::ApplyOperations;
        perform action followDependentsInBatch : Transactions::FollowDependentsInBatch;
    }

    #Leaf part def Facade {
        doc /* The crate root: the list of its public modules and the small shared types for a position, a severity and a diagnostic. */
        @Owns { glob = "crates/sysml-core/src/lib.rs"; }
        port cliCoreCalls : ~CliCoreCallsPort;
        port serverCoreCalls : ~ServerCoreCallsPort;
        port projectApiCalls : ~ProjectApiCallsPort;
        port physicalCoreCalls : ~PhysicalCoreCallsPort;
        perform action exposeCoreApi : Exposure::ExposeCoreApi;
    }
}

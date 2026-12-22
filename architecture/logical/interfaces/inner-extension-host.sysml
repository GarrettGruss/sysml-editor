package InnerExtensionHost {
    private import Arch::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    doc /* The interfaces below ExtensionHost, between its components and between the leaf components inside them, and the items that cross them. One interface joins each pair of parts that interact; each carries the items of the interaction. */
    item def ServiceSetup {
        doc /* The services, settings and callbacks that the activation gives a component when it creates it. */
    }
    item def ContributionRegistration {
        doc /* The commands, views, editors and listeners that a component registers with VS Code, kept so that they are disposed with the extension. */
    }
    item def EditIntent {
        doc /* An edit as the user or a tool means it: rename, add, delete, move, retype or set a property, with the elements it names. */
    }
    item def ServerEditPlan {
        doc /* The server's plan of an edit: text edits, new files and diagram updates, with the length and hash of each text it was made from. */
    }
    item def ModelQuery {
        doc /* A question about the client's copy of the model: elements by name or position, the projects, the text of a file. */
    }
    item def ElementFacts {
        doc /* Elements of the model with their kind, name, owner, members, inherited features and project, as the shared reader gives them. */
    }
    item def DiagramFileData {
        doc /* A diagram file read into a document with its nodes, lines and layout groups, or a document written back in its canonical form. */
    }
    item def ModelEditRequest {
        doc /* A request to change the model made from a view: the elements, the change wanted and the answers the user gave. */
    }
    item def EditOutcome {
        doc /* The result of a model edit: done, with the files changed and warnings, or refused with the reason. */
    }
    item def TreeNodeHandle {
        doc /* A node of the Model view as a command receives it; it is resolved again to its element when it is used. */
    }
    item def DiagramChange {
        doc /* What a model edit forces on diagram files: a node added for a new element, entries removed for deleted ones, names kept in step. */
    }
    item def DiagramChangeResult {
        doc /* Which open and closed diagram files a forced change reached and whether they could be written. */
    }
    item def DraggedElements {
        doc /* The elements dragged from the Model view, offered to a diagram that takes the drop. */
    }
    item def OutlineRows {
        doc /* The text version of an open diagram: its nodes and lines as rows of a list. */
    }
    item def UserQuestion {
        doc /* A question put to the user: a name to type, a choice to pick or a confirmation. */
    }
    item def UserAnswer {
        doc /* What the user answered to a question, or that the user cancelled. */
    }
    item def DiagramContentRequest {
        doc /* What a DoDAF view needs a diagram to show: the diagram kind, the element it is drawn from and the nodes and lines to add. */
    }
    item def BuiltDiagram {
        doc /* The diagram document that was made or reused, with the problems found. */
    }
    item def DodafTags {
        doc /* The DoDAF annotations and names that the diagram code reads from an annotated model. */
    }
    item def PlanApplication {
        doc /* A checked plan that the model service hands to the host to apply as one workspace edit. */
    }
    item def PlanOutcome {
        doc /* Whether the plan was applied and saved, with the files that could not be saved. */
    }
    item def DodafRequest {
        doc /* What the user or an agent asks the DoDAF generator for: the architecture root, the views, the output folder and the options. */
    }
    item def DodafViewPlan {
        doc /* Which DoDAF views the model can produce, what each is drawn from and which gaps were found. */
    }
    item def RequirementsScope {
        doc /* The package or file that the requirements editor shows, with its project. */
    }
    item def RequirementsDerived {
        doc /* What is derived from the model for the requirements views: the document, the matrix rows, the configurations and the relations. */
    }
    item def ServerRequest {
        doc /* A request or notification that the client sends to the language server. */
    }
    item def ServerReply {
        doc /* The server's answer to a request, or a notice that it sends on its own, such as a model change. */
    }
    port def ComponentSetupPort {
        doc /* The calling end of ComponentSetup: what the caller sends and what it receives. */
        out item serviceSetup : ServiceSetup;
        in item contributionRegistration : ContributionRegistration;
    }
    interface def ComponentSetup {
        doc /* The activation creates the services of a component with what they need, registers its commands, views and editors and gets back what it registered. */
        end caller : ComponentSetupPort;
        end provider : ~ComponentSetupPort;
        flow of ServiceSetup from caller.serviceSetup to provider.serviceSetup;
        flow of ContributionRegistration from provider.contributionRegistration to caller.contributionRegistration;
    }
    port def DiagramChangeForcingPort {
        doc /* The calling end of DiagramChangeForcing: what the caller sends and what it receives. */
        out item diagramChange : DiagramChange;
        in item diagramChangeResult : DiagramChangeResult;
    }
    interface def DiagramChangeForcing {
        doc /* The model editing code forces the change that an edit causes on diagram files, in open editors and on disk, and learns which files it reached. */
        end caller : DiagramChangeForcingPort;
        end provider : ~DiagramChangeForcingPort;
        flow of DiagramChange from caller.diagramChange to provider.diagramChange;
        flow of DiagramChangeResult from provider.diagramChangeResult to caller.diagramChangeResult;
    }
    port def DodafDiagramBuildingPort {
        doc /* The calling end of DodafDiagramBuilding: what the caller sends and what it receives. */
        out item diagramContentRequest : DiagramContentRequest;
        out item dodafTags : DodafTags;
        in item builtDiagram : BuiltDiagram;
    }
    interface def DodafDiagramBuilding {
        doc /* The DoDAF generator asks the diagram code to make or refresh a diagram for a view, and the diagram code reads the DoDAF tags of the model. */
        end caller : DodafDiagramBuildingPort;
        end provider : ~DodafDiagramBuildingPort;
        flow of DiagramContentRequest from caller.diagramContentRequest to provider.diagramContentRequest;
        flow of DodafTags from caller.dodafTags to provider.dodafTags;
        flow of BuiltDiagram from provider.builtDiagram to caller.builtDiagram;
    }
    port def DodafViewPlanningPort {
        doc /* The calling end of DodafViewPlanning: what the caller sends and what it receives. */
        out item dodafRequest : DodafRequest;
        in item dodafViewPlan : DodafViewPlan;
    }
    interface def DodafViewPlanning {
        doc /* The generator asks the planner which views the model supports and what each is drawn from. */
        end caller : DodafViewPlanningPort;
        end provider : ~DodafViewPlanningPort;
        flow of DodafRequest from caller.dodafRequest to provider.dodafRequest;
        flow of DodafViewPlan from provider.dodafViewPlan to caller.dodafViewPlan;
    }
    port def EditPlanRequestsPort {
        doc /* The calling end of EditPlanRequests: what the caller sends and what it receives. */
        out item editIntent : EditIntent;
        in item serverEditPlan : ServerEditPlan;
    }
    interface def EditPlanRequests {
        doc /* The model editing code sends an edit intent to the runtime, which asks the server for the plan, and gets the plan back; it also asks the runtime whether a path is inside the workspace. */
        end caller : EditPlanRequestsPort;
        end provider : ~EditPlanRequestsPort;
        flow of EditIntent from caller.editIntent to provider.editIntent;
        flow of ServerEditPlan from provider.serverEditPlan to caller.serverEditPlan;
    }
    port def ModelEditCallsPort {
        doc /* The calling end of ModelEditCalls: what the caller sends and what it receives. */
        out item modelEditRequest : ModelEditRequest;
        in item editOutcome : EditOutcome;
    }
    interface def ModelEditCalls {
        doc /* A view asks the model editing code to change the model, and gets the outcome of the edit. */
        end caller : ModelEditCallsPort;
        end provider : ~ModelEditCallsPort;
        flow of ModelEditRequest from caller.modelEditRequest to provider.modelEditRequest;
        flow of EditOutcome from provider.editOutcome to caller.editOutcome;
    }
    port def ModelHostCallsPort {
        doc /* The calling end of ModelHostCalls: what the caller sends and what it receives. */
        out item modelEditRequest : ModelEditRequest;
        out item planOutcome : PlanOutcome;
        in item editOutcome : EditOutcome;
        in item planApplication : PlanApplication;
    }
    interface def ModelHostCalls {
        doc /* The host runs the edit operations of the model service for commands, and the service gives the host a checked plan to apply and learns whether it was saved. */
        end caller : ModelHostCallsPort;
        end provider : ~ModelHostCallsPort;
        flow of ModelEditRequest from caller.modelEditRequest to provider.modelEditRequest;
        flow of PlanOutcome from caller.planOutcome to provider.planOutcome;
        flow of EditOutcome from provider.editOutcome to caller.editOutcome;
        flow of PlanApplication from provider.planApplication to caller.planApplication;
    }
    port def ModelMirrorReadingPort {
        doc /* The calling end of ModelMirrorReading: what the caller sends and what it receives. */
        out item modelQuery : ModelQuery;
        in item elementFacts : ElementFacts;
    }
    interface def ModelMirrorReading {
        doc /* A component reads the client's copy of the server's model: elements by name, the projects and the text of files. */
        end caller : ModelMirrorReadingPort;
        end provider : ~ModelMirrorReadingPort;
        flow of ModelQuery from caller.modelQuery to provider.modelQuery;
        flow of ElementFacts from provider.elementFacts to caller.elementFacts;
    }
    port def RequirementsDerivationPort {
        doc /* The calling end of RequirementsDerivation: what the caller sends and what it receives. */
        out item requirementsScope : RequirementsScope;
        in item requirementsDerived : RequirementsDerived;
    }
    interface def RequirementsDerivation {
        doc /* The editor panel asks for what the views show and gets the document, the matrix, the configurations and the relations derived from the model. */
        end caller : RequirementsDerivationPort;
        end provider : ~RequirementsDerivationPort;
        flow of RequirementsScope from caller.requirementsScope to provider.requirementsScope;
        flow of RequirementsDerived from provider.requirementsDerived to caller.requirementsDerived;
    }
    port def ServerRequestChannelPort {
        doc /* The calling end of ServerRequestChannel: what the caller sends and what it receives. */
        out item serverRequest : ServerRequest;
        in item serverReply : ServerReply;
    }
    interface def ServerRequestChannel {
        doc /* A part of the client sends its requests and notifications to the language server through the link that supervises it, and gets the answers and the server's notices. */
        end caller : ServerRequestChannelPort;
        end provider : ~ServerRequestChannelPort;
        flow of ServerRequest from caller.serverRequest to provider.serverRequest;
        flow of ServerReply from provider.serverReply to caller.serverReply;
    }
    port def SharedModelUsePort {
        doc /* The calling end of SharedModelUse: what the caller sends and what it receives. */
        in item elementFacts : ElementFacts;
        in item serverEditPlan : ServerEditPlan;
        in item diagramFileData : DiagramFileData;
    }
    interface def SharedModelUse {
        doc /* A component uses the shared TypeScript code: it reads element facts, takes the shapes and checks of plans and reads and writes diagram files. It takes only what it needs. */
        end caller : SharedModelUsePort;
        end provider : ~SharedModelUsePort;
        flow of ElementFacts from provider.elementFacts to caller.elementFacts;
        flow of ServerEditPlan from provider.serverEditPlan to caller.serverEditPlan;
        flow of DiagramFileData from provider.diagramFileData to caller.diagramFileData;
    }
    port def TreeDiagramExchangePort {
        doc /* The calling end of TreeDiagramExchange: what the caller sends and what it receives. */
        out item draggedElements : DraggedElements;
        in item outlineRows : OutlineRows;
    }
    interface def TreeDiagramExchange {
        doc /* The Model view offers dragged elements to a diagram and takes the outline of the open diagram. */
        end caller : TreeDiagramExchangePort;
        end provider : ~TreeDiagramExchangePort;
        flow of DraggedElements from caller.draggedElements to provider.draggedElements;
        flow of OutlineRows from provider.outlineRows to caller.outlineRows;
    }
    port def TreeNodeResolutionPort {
        doc /* The calling end of TreeNodeResolution: what the caller sends and what it receives. */
        out item treeNodeHandle : TreeNodeHandle;
        in item elementFacts : ElementFacts;
    }
    interface def TreeNodeResolution {
        doc /* A command or editor takes a node of the Model view and resolves it to its element, and uses the tree's other helpers for names and libraries. */
        end caller : TreeNodeResolutionPort;
        end provider : ~TreeNodeResolutionPort;
        flow of TreeNodeHandle from caller.treeNodeHandle to provider.treeNodeHandle;
        flow of ElementFacts from provider.elementFacts to caller.elementFacts;
    }
    port def UserQuestionsPort {
        doc /* The calling end of UserQuestions: what the caller sends and what it receives. */
        out item userQuestion : UserQuestion;
        out item fileWrite : FileWrite;
        in item userAnswer : UserAnswer;
    }
    interface def UserQuestions {
        doc /* A view reuses the question dialogs of the diagram editor: it asks for a name, a choice or a confirmation and gets the answer. The requirements export also writes its Markdown file through the diagram editor's exclusive file write, which refuses to overwrite a file. */
        end caller : UserQuestionsPort;
        end provider : ~UserQuestionsPort;
        flow of UserQuestion from caller.userQuestion to provider.userQuestion;
        flow of FileWrite from caller.fileWrite to provider.fileWrite;
        flow of UserAnswer from provider.userAnswer to caller.userAnswer;
    }
}

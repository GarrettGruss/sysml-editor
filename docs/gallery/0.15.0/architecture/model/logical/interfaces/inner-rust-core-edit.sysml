package InnerRustCoreEdit {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces below the edit planner and the tool handlers of RustCore: how the planners share the base of the planner, the statement writers and the refactoring plans, how renames reach diagram files, and how the tool leaves share the model service and the diagram model. */

    item def EditOperation {
        doc /* One edit asked of the planner: what to do (create, rename, move, delete, relate and so on) and the stable IDs of the elements it is about. */
    }
    item def EditPlan {
        doc /* The planner's answer: text edits for each file, new files, ID changes, the diagram files that follow and the elements affected, or the reason it refused. */
    }
    item def EditFragment {
        doc /* The text edits of one step of a larger plan, which the caller joins with its own. */
    }
    item def PlanningRequest {
        doc /* A request to the base of the planner: write a declaration or a reference into an owner, find a declaration with its comments, or find every reference to an element. */
    }
    item def PlanningAnswer {
        doc /* What the base of the planner returns: text edits, the place of a declaration or the list of references to an element. */
    }
    item def StatementRequest {
        doc /* The statement to write: its kind (connect, bind, flow, redefine, tag), the owner that holds it and its ends. */
    }
    item def RefactoringRequest {
        doc /* An element to rename or delete as one step of a larger edit. */
    }
    item def ChangedNames {
        doc /* The element names that an edit renamed, moved or deleted, as old and new qualified names. */
    }
    item def DiagramFileUpdate {
        doc /* The new text of the diagram files and of diagrams.toml that follow an edit, the nodes a delete removes, and the files that could not be read. */
    }
    item def ToolServiceRequest {
        doc /* A question to the tool service: find an element by qualified name, plan one operation or several steps, or ask whether the workspace is trusted. */
    }
    item def ToolServiceAnswer {
        doc /* What the tool service returns: the element found, the plan with its summary, or the refusal sentence. */
    }
    item def DiagramBuildRequest {
        doc /* A request to make a diagram document: the root element, the kind of diagram and the elements to draw. */
    }
    item def DiagramDocument {
        doc /* A diagram document with its nodes, lines and lanes, as the diagram tools write it. */
    }

    port def PlanningToolkitPort {
        doc /* The calling end of PlanningToolkit: a planner asks for a service of the base and takes the operations that the base hands it. */
        out item planningRequest : PlanningRequest;
        in item planningAnswer : PlanningAnswer;
        in item editOperation : EditOperation;
        out item editPlan : EditPlan;
    }
    interface def PlanningToolkit {
        doc /* A planner leaf uses the base of the planner to write declarations and references, find declarations and scan references; the base hands it the operations that it owns and takes back its plans. */
        end caller : PlanningToolkitPort;
        end provider : ~PlanningToolkitPort;
        flow of PlanningRequest from caller.planningRequest to provider.planningRequest;
        flow of PlanningAnswer from provider.planningAnswer to caller.planningAnswer;
        flow of EditOperation from provider.editOperation to caller.editOperation;
        flow of EditPlan from caller.editPlan to provider.editPlan;
    }

    port def PlanningModelAccessPort {
        doc /* The calling end of PlanningModelAccess: it asks the base of the planner for the loaded documents and the reference scan. */
        out item planningRequest : PlanningRequest;
        in item planningAnswer : PlanningAnswer;
    }
    interface def PlanningModelAccess {
        doc /* The diagram synchroniser reads the loaded documents of the planner's snapshot and its reference scan to find the diagram items that an edit changes. */
        end caller : PlanningModelAccessPort;
        end provider : ~PlanningModelAccessPort;
        flow of PlanningRequest from caller.planningRequest to provider.planningRequest;
        flow of PlanningAnswer from provider.planningAnswer to caller.planningAnswer;
    }

    port def StatementWritingPort {
        doc /* The calling end of StatementWriting: it sends the statement to write and receives the text edits. */
        out item statementRequest : StatementRequest;
        in item editFragment : EditFragment;
    }
    interface def StatementWriting {
        doc /* A planner that needs a connecting, binding, redefining or tagging statement as part of its own edit asks the relationship planner to write it. */
        end caller : StatementWritingPort;
        end provider : ~StatementWritingPort;
        flow of StatementRequest from caller.statementRequest to provider.statementRequest;
        flow of EditFragment from provider.editFragment to caller.editFragment;
    }

    port def RefactoringCallsPort {
        doc /* The calling end of RefactoringCalls: it names an element to rename or delete and receives the text edits. */
        out item refactoringRequest : RefactoringRequest;
        in item editFragment : EditFragment;
    }
    interface def RefactoringCalls {
        doc /* A planner that has to rename or delete an element as one step of its own edit, for example a behaviour node with its statements, asks the refactoring planner so that every reference follows. */
        end caller : RefactoringCallsPort;
        end provider : ~RefactoringCallsPort;
        flow of RefactoringRequest from caller.refactoringRequest to provider.refactoringRequest;
        flow of EditFragment from provider.editFragment to caller.editFragment;
    }

    port def DiagramUpdatesPort {
        doc /* The calling end of DiagramUpdates: it sends the names that changed and receives the diagram files that follow. */
        out item changedNames : ChangedNames;
        in item diagramFileUpdate : DiagramFileUpdate;
    }
    interface def DiagramUpdates {
        doc /* A rename, move, nest, export, find and replace or delete tells the diagram synchroniser which names changed, and gets back the new text of the diagram files and of diagrams.toml. */
        end caller : DiagramUpdatesPort;
        end provider : ~DiagramUpdatesPort;
        flow of ChangedNames from caller.changedNames to provider.changedNames;
        flow of DiagramFileUpdate from provider.diagramFileUpdate to caller.diagramFileUpdate;
    }

    port def ToolRoutingPort {
        doc /* The calling end of ToolRouting: the dispatcher sends a tool call and takes the result; the leaf may ask the model service. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
        in item toolServiceRequest : ToolServiceRequest;
        out item toolServiceAnswer : ToolServiceAnswer;
    }
    interface def ToolRouting {
        doc /* The dispatcher sends each tool call to the leaf that answers it and returns the result and the plan; the leaf uses the dispatcher's model service to find elements and plan. */
        end caller : ToolRoutingPort;
        end provider : ~ToolRoutingPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
        flow of ToolServiceRequest from provider.toolServiceRequest to caller.toolServiceRequest;
        flow of ToolServiceAnswer from caller.toolServiceAnswer to provider.toolServiceAnswer;
    }

    port def ToolServiceUsePort {
        doc /* The calling end of ToolServiceUse: it asks a question of the tool service and takes the answer. */
        out item toolServiceRequest : ToolServiceRequest;
        in item toolServiceAnswer : ToolServiceAnswer;
    }
    interface def ToolServiceUse {
        doc /* A tool leaf uses the shared helpers of another leaf: finding an element by qualified name, planning one operation and checking that the workspace is trusted. */
        end caller : ToolServiceUsePort;
        end provider : ~ToolServiceUsePort;
        flow of ToolServiceRequest from caller.toolServiceRequest to provider.toolServiceRequest;
        flow of ToolServiceAnswer from provider.toolServiceAnswer to caller.toolServiceAnswer;
    }

    port def DiagramBuildingPort {
        doc /* The calling end of DiagramBuilding: it asks for a diagram document and takes the tool call that the diagram tools hand over. */
        out item diagramBuildRequest : DiagramBuildRequest;
        in item diagramDocument : DiagramDocument;
        in item toolCall : ToolCall;
        out item toolResult : ToolResult;
    }
    interface def DiagramBuilding {
        doc /* The DoDAF tool asks the diagram tools to make the diagram documents of its views; the diagram tools hand it the DoDAF tool call and take its result. */
        end caller : DiagramBuildingPort;
        end provider : ~DiagramBuildingPort;
        flow of DiagramBuildRequest from caller.diagramBuildRequest to provider.diagramBuildRequest;
        flow of DiagramDocument from provider.diagramDocument to caller.diagramDocument;
        flow of ToolCall from provider.toolCall to caller.toolCall;
        flow of ToolResult from caller.toolResult to provider.toolResult;
    }
}

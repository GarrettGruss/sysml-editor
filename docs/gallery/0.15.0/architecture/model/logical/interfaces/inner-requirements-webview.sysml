package InnerRequirementsWebview {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces below RequirementsWebview: between the page, the two table views and the messages leaf that holds the shapes both of them read. */

    item def DrawnTable {
        doc /* A table of the page, already built as page elements: the rows and cells of the verification matrix or of the configurations table. */
    }

    port def TableViewCallsPort {
        doc /* The calling end of TableViewCalls: the page hands over a view model and takes back the table and the intents that its controls raise. */
        out item tableViewModel : RequirementsViewModel;
        in item drawnTable : DrawnTable;
        in item tableIntent : RequirementsIntent;
    }
    interface def TableViewCalls {
        doc /* The page asks the matrix view or the configurations view for a table, and the table raises intents (export, choose a variant) through the page. */
        end caller : TableViewCallsPort;
        end provider : ~TableViewCallsPort;
        flow of RequirementsViewModel from caller.tableViewModel to provider.tableViewModel;
        flow of DrawnTable from provider.drawnTable to caller.drawnTable;
        flow of RequirementsIntent from provider.tableIntent to caller.tableIntent;
    }

    port def RequirementsMessageShapesPort {
        doc /* The using end of RequirementsMessageShapes: what the page or a table view takes from the message definitions. */
        in item requirementsViewModel : RequirementsViewModel;
        in item requirementsIntent : RequirementsIntent;
    }
    interface def RequirementsMessageShapes {
        doc /* The page and the table views are written against the shapes of the view models and intents that the messages leaf defines. */
        end caller : RequirementsMessageShapesPort;
        end provider : ~RequirementsMessageShapesPort;
        flow of RequirementsViewModel from provider.requirementsViewModel to caller.requirementsViewModel;
        flow of RequirementsIntent from provider.requirementsIntent to caller.requirementsIntent;
    }
}

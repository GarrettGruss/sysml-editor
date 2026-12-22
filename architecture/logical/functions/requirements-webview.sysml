package FnRequirementsWebview {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of RequirementsWebview, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Page {
        doc /* Functions of RequirementsPage about page. */
        #SystemFunction action def DrawRequirementsDocument {
            doc /* Draw sections and requirements with numbers, status and the action palette. */
        }
        #SystemFunction action def SendRequirementIntent {
            doc /* Post an edit, move, link or selection intent to the host. */
        }
        #SystemFunction action def FindRequirementDropPlaces {
            doc /* List the places a new or moved requirement or section can land. */
        }
    }

    package Tables {
        doc /* Functions of MatrixTables about tables. */
        #SystemFunction action def DrawVerificationMatrix {
            doc /* Draw the rows, cells that link to declarations, summary, filters and export. */
        }
        #SystemFunction action def DrawConfigurationsTable {
            doc /* Draw one row per feature path with a choice list per variation point. */
        }
    }

    package Messages {
        doc /* Functions of RequirementsProtocol about messages. */
        #SystemFunction action def DefineRequirementsMessages {
            doc /* Define the intents of the page and the view models of the host. */
        }
    }
}

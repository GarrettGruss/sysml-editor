package RequirementsWebviewStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnRequirementsWebview::*;
    doc /* The parts of RequirementsWebview: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def RequirementsWebview {
        doc /* The browser page of the requirements editor: a Table view and a Document view of a package, the verification matrix and the configurations table. It posts intents to the extension host and draws what the host sends. */
        part requirementsUi : RequirementsUi;
        port requirementsPageMessages : ~RequirementsPageMessagesPort;
        port webpageHelpers : WebpageHelpersPort;
        port requirementsGestureContract : ~RequirementsGestureContractPort;
        port requirementsPageBundle : ~RequirementsPageBundlePort;
    }

    #Component part def RequirementsUi {
        doc /* The page and its tables. */
        part requirementsPage : RequirementsPage;
        part matrixTables : MatrixTables;
        part requirementsProtocol : RequirementsProtocol;
    }

    #Leaf part def RequirementsPage {
        doc /* The page: the document with numbering and the action palette, the table, drag and drop places, focus kept across redraws, and the small Markdown subset of paragraphs. */
        @Owns { glob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
        @Owns { glob = "src/webview/requirements/requirements.css"; }
        @Owns { glob = "src/requirements/{layout,gaps,markdown}.ts"; }
        perform action drawRequirementsDocument : Page::DrawRequirementsDocument;
        perform action sendRequirementIntent : Page::SendRequirementIntent;
        perform action findRequirementDropPlaces : Page::FindRequirementDropPlaces;
    }

    #Leaf part def MatrixTables {
        doc /* The verification matrix and the configurations table as pages. */
        @Owns { glob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
        @Owns { glob = "src/requirements/{matrix-shape,configurations-shape}.ts"; }
        perform action drawVerificationMatrix : Tables::DrawVerificationMatrix;
        perform action drawConfigurationsTable : Tables::DrawConfigurationsTable;
    }

    #Leaf part def RequirementsProtocol {
        doc /* The messages between the host and the requirements page and the view models they carry. */
        @Owns { glob = "src/requirements/protocol.ts"; }
        perform action defineRequirementsMessages : Messages::DefineRequirementsMessages;
    }
}

package RequirementsWebviewStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerRequirementsWebview::*;
    private import FnRequirementsWebview::*;
    doc /* The parts of RequirementsWebview: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def RequirementsWebview {
        doc /* The browser page of the requirements editor: a Document view of a package, the verification matrix, the configurations table of a usage and an older table. It posts intents to the extension host and draws what the host sends. */
        part requirementsUi : RequirementsUi;
        port requirementsPageMessages : ~RequirementsPageMessagesPort;
        port webpageHelpers : WebpageHelpersPort;
        port requirementsGestureContract : ~RequirementsGestureContractPort;
        port requirementsPageBundle : ~RequirementsPageBundlePort;
        bind requirementsPageMessages = requirementsUi.requirementsPageMessages;
        bind webpageHelpers = requirementsUi.webpageHelpers;
        bind requirementsGestureContract = requirementsUi.requirementsGestureContract;
        bind requirementsPageBundle = requirementsUi.requirementsPageBundle;
    }

    #Component part def RequirementsUi {
        doc /* The page, its two table views and the definitions of the messages it exchanges with the host. */
        part requirementsPage : RequirementsPage;
        part matrixTables : MatrixTables;
        part requirementsProtocol : RequirementsProtocol;
        port requirementsPageMessages : ~RequirementsPageMessagesPort;
        port webpageHelpers : WebpageHelpersPort;
        port requirementsGestureContract : ~RequirementsGestureContractPort;
        port requirementsPageBundle : ~RequirementsPageBundlePort;
        bind requirementsPageMessages = requirementsProtocol.requirementsPageMessages;
        bind webpageHelpers = requirementsPage.webpageHelpers;
        bind requirementsGestureContract = requirementsProtocol.requirementsGestureContract;
        bind requirementsPageBundle = requirementsPage.requirementsPageBundle;
        interface tableViewCalls : TableViewCalls connect requirementsPage.tableViewCalls to matrixTables.tableViewCalls;
        interface pageMessageShapes : RequirementsMessageShapes connect requirementsPage.pageMessageShapes to requirementsProtocol.pageMessageShapes;
        interface tableMessageShapes : RequirementsMessageShapes connect matrixTables.tableMessageShapes to requirementsProtocol.tableMessageShapes;
    }

    #Leaf part def RequirementsPage {
        doc /* The page itself: the document with numbering, the contents list and the action menu, editing in place, drop places for new and moved requirements, focus kept across redraws, the small Markdown subset of paragraphs, and the answers to the agent UI tools. */
        @Owns { glob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
        @Owns { glob = "src/webview/requirements/requirements.css"; }
        @Owns { glob = "src/requirements/{layout,gaps,markdown}.ts"; }
        port tableViewCalls : TableViewCallsPort;
        port pageMessageShapes : RequirementsMessageShapesPort;
        port webpageHelpers : WebpageHelpersPort;
        port requirementsPageBundle : ~RequirementsPageBundlePort;
        perform action drawRequirementsDocument : Page::DrawRequirementsDocument;
        perform action drawRequirementsTable : Page::DrawRequirementsTable;
        perform action editRequirementFields : Page::EditRequirementFields;
        perform action showRequirementActionMenu : Page::ShowRequirementActionMenu;
        perform action sendRequirementIntent : Page::SendRequirementIntent;
        perform action reportRequirementSelection : Page::ReportRequirementSelection;
        perform action findRequirementDropPlaces : Page::FindRequirementDropPlaces;
        perform action placeRequirementAtDropPlace : Page::PlaceRequirementAtDropPlace;
        perform action keepFocusAcrossRedraws : Page::KeepFocusAcrossRedraws;
        perform action chooseRequirementsLayout : Page::ChooseRequirementsLayout;
        perform action formatParagraphText : Page::FormatParagraphText;
        perform action announceRequirementsChanges : Page::AnnounceRequirementsChanges;
        perform action keepRequirementsPageState : Page::KeepRequirementsPageState;
        perform action reportRequirementsPageMetrics : Page::ReportRequirementsPageMetrics;
        perform action exportRequirementsPagePng : Page::ExportRequirementsPagePng;
        perform action performRequirementsPageGesture : Page::PerformRequirementsPageGesture;
        perform action spotlightRequirementsElement : Page::SpotlightRequirementsElement;
    }

    #Leaf part def MatrixTables {
        doc /* The verification matrix and the configurations table: the code that draws their rows and cells in the page. */
        @Owns { glob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
        port tableViewCalls : ~TableViewCallsPort;
        port tableMessageShapes : RequirementsMessageShapesPort;
        perform action drawVerificationMatrix : Tables::DrawVerificationMatrix;
        perform action filterVerificationMatrix : Tables::FilterVerificationMatrix;
        perform action drawConfigurationsTable : Tables::DrawConfigurationsTable;
    }

    #Leaf part def RequirementsProtocol {
        doc /* The messages between the host and the requirements page, and the shapes of the view models they carry, including those of the matrix and the configurations table. The host and the agent UI driver depend on this leaf. */
        @Owns { glob = "src/requirements/{protocol,matrix-shape,configurations-shape}.ts"; }
        port requirementsPageMessages : ~RequirementsPageMessagesPort;
        port requirementsGestureContract : ~RequirementsGestureContractPort;
        port pageMessageShapes : ~RequirementsMessageShapesPort;
        port tableMessageShapes : ~RequirementsMessageShapesPort;
        perform action defineRequirementsMessages : Messages::DefineRequirementsMessages;
        perform action defineTableShapes : Messages::DefineTableShapes;
    }
}

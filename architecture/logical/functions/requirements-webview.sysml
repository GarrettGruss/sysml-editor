package FnRequirementsWebview {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import InnerRequirementsWebview::*;
    doc /* The functions of RequirementsWebview, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Page {
        doc /* Functions of RequirementsPage: what the page draws, how the user edits and places requirements in it, and how it answers the agent UI tools. */
        #SystemFunction action def DrawRequirementsDocument {
            doc /* Draw the document view: a title, a contents list, numbered sections and requirements coloured by trace status with their scenarios, reasons and artifacts, open ones marked in words, appendices and a legend of the colours. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "function draw(): void"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "function documentView(s: RequirementsState)"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "function scenariosView("; }
            @Code { glob = "src/webview/requirements/doc-menu.ts"; symbol = "statusClass"; }
            in item requirementsViewModel : RequirementsViewModel;
        }
        #SystemFunction action def DrawRequirementsTable {
            doc /* Draw the older table of requirements with a detail pane for the selected row; the page offers no tab for it and shows it only when a saved or host-sent view asks for it. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "function tableView(s: RequirementsState)"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "function detailPane("; }
            in item requirementsViewModel : RequirementsViewModel;
        }
        #SystemFunction action def EditRequirementFields {
            doc /* Let the user change ids, names, texts, headings and paragraphs in place; each edit is sent with the text it started from, and a clash with a newer text is shown beside the draft to overwrite or discard. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "function field(key: string"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "function conflictView("; }
            in item requirementsViewModel : RequirementsViewModel;
            out item requirementsIntent : RequirementsIntent;
        }
        #SystemFunction action def ShowRequirementActionMenu {
            doc /* Show the menu of what can be done with a requirement (add, trace, view and edit actions with their shortcuts); an action that is refused stays in the menu and says why. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "function openItemMenu(qn: string"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "function openMatrixMenu(qn: string"; }
            @Code { glob = "src/webview/requirements/doc-menu.ts"; symbol = "menuItems"; }
            out item requirementsIntent : RequirementsIntent;
        }
        #SystemFunction action def SendRequirementIntent {
            doc /* Post an edit, move, link, export or navigation request to the host. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "const intent = (i: Intent)"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "const post = (m: WebviewToHost)"; }
            out item requirementsIntent : RequirementsIntent;
        }
        #SystemFunction action def ReportRequirementSelection {
            doc /* Tell the host which requirement is selected, also when the click chose the one that was already selected, so the host knows the editor is the place the user last worked in. */
            @Code { glob = "src/webview/requirements/selection.ts"; }
        }
        #SystemFunction action def FindRequirementDropPlaces {
            doc /* List the places a new or moved requirement or section can land. */
            @Code { glob = "src/requirements/gaps.ts"; }
        }
        #SystemFunction action def PlaceRequirementAtDropPlace {
            doc /* Add a new requirement, child requirement or section, or move an existing one, by dragging a ghost to a drop place or by naming it there; entries of the contents list can be dragged to reorder sections. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "function pointerUpdate(ev: PointerEvent)"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "function namingForm(g: Gap"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "function tocView("; }
            out item requirementsIntent : RequirementsIntent;
        }
        #SystemFunction action def KeepFocusAcrossRedraws {
            doc /* Give the keyboard focus back to the same control after the page is drawn again, following a requirement that moved to its new place. */
            @Code { glob = "src/webview/requirements/focus.ts"; }
        }
        #SystemFunction action def ChooseRequirementsLayout {
            doc /* Draw each requirement as a card on a narrow panel and as a table row on a wide one, and put the detail pane beside the table or below it. */
            @Code { glob = "src/requirements/layout.ts"; }
        }
        #SystemFunction action def FormatParagraphText {
            doc /* Turn the small Markdown subset of a paragraph (emphasis, code, lists, http and https links) into text nodes; raw HTML is never passed through. */
            @Code { glob = "src/requirements/markdown.ts"; }
        }
        #SystemFunction action def AnnounceRequirementsChanges {
            doc /* Say each finished edit, notice and filter change through the page's one live region, so a screen reader hears it. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "const live = announcer()"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "live.say(m.text)"; }
            in item announcementText : AnnouncementText;
        }
        #SystemFunction action def KeepRequirementsPageState {
            doc /* Remember the scope, view, selection, folded sections, matrix filter, rows taken out of the matrix, attribute columns and legend choice in the page's saved state, so a reload comes back as it was. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "const persist = ()"; }
        }
        #SystemFunction action def ReportRequirementsPageMetrics {
            doc /* Describe what the page shows (rows, outline, authoring state, overflow, layout) as data for the agent UI state tool. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "function metrics(): RequirementsMetrics"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "metrics: metrics()"; }
        }
        #SystemFunction action def ExportRequirementsPagePng {
            doc /* Draw the page into a picture and send it to the host for the agent UI screenshot tool. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "async function exportPng(): Promise<string>"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "exportPng().then("; }
        }
        #SystemFunction action def PerformRequirementsPageGesture {
            doc /* Carry out a click, typed text, key press, mouse event or drag of the contents list that the agent UI tools ask for, and force a page width on request. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "async function gesture(g: Gesture)"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "gesture(m.gesture).then("; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "function setForcedWidth("; }
            in item uiGesture : UiGesture;
        }
        #SystemFunction action def SpotlightRequirementsElement {
            doc /* Mark one element of the page with a callout for the tutor, until it is cleared. */
            @Code { glob = "src/webview/requirements/main.ts"; place = "const highlighter = new Highlighter"; }
            @Code { glob = "src/webview/requirements/main.ts"; place = "highlighter.show({ selector: m.selector }"; }
        }
    }

    package Tables {
        doc /* Functions of MatrixTables: the two tables that are not the document. */
        #SystemFunction action def DrawVerificationMatrix {
            doc /* Draw the matrix with a row for each requirement, cells that link to the declarations that satisfy and verify it, a summary line, attribute columns and buttons that export it as CSV or Markdown. */
            @Code { glob = "src/webview/requirements/matrix-view.ts"; }
            in item tableViewModel : RequirementsViewModel;
            out item drawnTable : DrawnTable;
        }
        #SystemFunction action def FilterVerificationMatrix {
            doc /* Show only the rows that are gaps, are open, have no method or have one trace status, and say how many requirements are left. */
            @Code { glob = "src/webview/requirements/matrix-view.ts"; }
            in item tableViewModel : RequirementsViewModel;
        }
        #SystemFunction action def DrawConfigurationsTable {
            doc /* Draw one row for each feature path of a usage or definition with a choice list for each variation point; the choice of a usage is sent as an intent. */
            @Code { glob = "src/webview/requirements/configurations-view.ts"; }
            in item tableViewModel : RequirementsViewModel;
            out item drawnTable : DrawnTable;
        }
    }

    package Messages {
        doc /* Functions of RequirementsProtocol: what the host and the page say to each other. */
        #SystemFunction action def DefineRequirementsMessages {
            doc /* Define the messages the host sends the page, the intents the page sends back and the view models that they carry. */
            @Code { glob = "src/requirements/protocol.ts"; }
        }
        #SystemFunction action def DefineTableShapes {
            doc /* Define the rows, summary and filters of the verification matrix and the rows of the configurations table, with the small helpers that filter and order matrix rows. */
            @Code { glob = "src/requirements/{matrix-shape,configurations-shape}.ts"; }
        }
    }
}

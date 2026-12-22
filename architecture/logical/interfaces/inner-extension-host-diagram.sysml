package InnerExtensionHostDiagram {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces below DiagramEditor: between its leaf components and the items that cross them. */
    item def DiagramDocumentContent {
        doc /* The content of a diagram file: its entries, lines, layout, style and groups. */
    }
    item def LayoutEdit {
        doc /* A change of position, size, route or style of nodes. */
    }
    item def DiagramSnapshot {
        doc /* A diagram document at one moment, with its dirty state and the counters of its edit history. */
    }
    item def ViewModelRequest {
        doc /* A diagram document with its resolution against the model, to be turned into a view model. */
    }
    item def AgentDiagramRequest {
        doc /* A request of an agent tool for a diagram: list, read, render, create, change or lay out. */
    }
    item def AgentDiagramAnswer {
        doc /* The answer to an agent diagram request: a description, an image or the result of a change. */
    }
    item def CrossingQuery {
        doc /* A question for the crossings and the readability bar that the page last measured for a diagram. */
    }
    item def CrossingMeasures {
        doc /* The line crossings, the routing goals that fail and the readability bar that the page last measured for a diagram. */
    }
    item def PanelRequest {
        doc /* A request to the editor: open a diagram, go up or inside, select elements or run a command on the active diagram. */
    }
    item def PanelAnswer {
        doc /* The result of a request to the editor: the diagram opened or the reason it was not. */
    }
    item def ElementQuery {
        doc /* A question about an element: which diagrams show it, which diagrams are inside it. */
    }
    item def DiagramHits {
        doc /* The diagrams and tables found for an element question, with the node that shows it. */
    }
    item def BuildInput {
        doc /* The list of diagrams to build with their elements and options. */
    }
    item def BuildAnswer {
        doc /* The outcome of a build: one line for each diagram that is not ok and one line for the sum of the others. */
    }
    item def PageCommand {
        doc /* The name of a command that the page runs, such as auto-layout, align or a view toggle. */
    }
    item def NavigationRequest {
        doc /* A diagram that was shown, a step back or forward, or a drill-down origin to remember. */
    }
    item def DiagramFileWrite {
        doc /* A diagram file path with the text to write, and whether the file may already exist. */
    }
    item def DiagramFileRead {
        doc /* The path of a diagram file to read, waiting while a write may still be in progress. */
    }
    item def SettledDiagramText {
        doc /* The text of a diagram file, settled and complete. */
    }
    item def DrawnMeasures {
        doc /* What the page measured on its drawing: crossings, failed routing goals, the readability bar and the size. */
    }
    port def PanelStateCallsPort {
        doc /* The calling end of the interface PanelStateCalls: what the caller sends and what it receives. */
        out item layoutEdit : LayoutEdit;
        in item diagramSnapshot : DiagramSnapshot;
    }
    interface def PanelStateCalls {
        doc /* The editor panel changes the state of an open diagram, reconciles it with the model and reads it back. */
        end caller : PanelStateCallsPort;
        end provider : ~PanelStateCallsPort;
        flow of LayoutEdit from caller.layoutEdit to provider.layoutEdit;
        flow of DiagramSnapshot from provider.diagramSnapshot to caller.diagramSnapshot;
    }
    port def PanelViewModelCallsPort {
        doc /* The calling end of the interface PanelViewModelCalls: what the caller sends and what it receives. */
        out item viewModelRequest : ViewModelRequest;
        in item diagramViewModel : InterfacesL1::DiagramViewModel;
        in item announcementText : InterfacesL1::AnnouncementText;
    }
    interface def PanelViewModelCalls {
        doc /* The editor panel asks for the view model of a document, the lane plan and the words that a screen reader says. */
        end caller : PanelViewModelCallsPort;
        end provider : ~PanelViewModelCallsPort;
        flow of ViewModelRequest from caller.viewModelRequest to provider.viewModelRequest;
        flow of InterfacesL1::DiagramViewModel from provider.diagramViewModel to caller.diagramViewModel;
        flow of InterfacesL1::AnnouncementText from provider.announcementText to caller.announcementText;
    }
    port def AgentPanelCallsPort {
        doc /* The calling end of the interface AgentPanelCalls: what the caller sends and what it receives. */
        out item agentDiagramRequest : AgentDiagramRequest;
        in item agentDiagramAnswer : AgentDiagramAnswer;
    }
    interface def AgentPanelCalls {
        doc /* The agent service asks the open editor to render, read or change a diagram; the editor in turn uses the render queue and the size cap of the agent service. */
        end caller : AgentPanelCallsPort;
        end provider : ~AgentPanelCallsPort;
        flow of AgentDiagramRequest from caller.agentDiagramRequest to provider.agentDiagramRequest;
        flow of AgentDiagramAnswer from provider.agentDiagramAnswer to caller.agentDiagramAnswer;
    }
    port def CrossingMeasureReadsPort {
        doc /* The calling end of the interface CrossingMeasureReads: what the caller sends and what it receives. */
        out item crossingQuery : CrossingQuery;
        in item crossingMeasures : CrossingMeasures;
    }
    interface def CrossingMeasureReads {
        doc /* The lint and the problem publisher read the crossings and the readability bar that the page last measured. */
        end caller : CrossingMeasureReadsPort;
        end provider : ~CrossingMeasureReadsPort;
        flow of CrossingQuery from caller.crossingQuery to provider.crossingQuery;
        flow of CrossingMeasures from provider.crossingMeasures to caller.crossingMeasures;
    }
    port def CommandsPanelCallsPort {
        doc /* The calling end of the interface CommandsPanelCalls: what the caller sends and what it receives. */
        out item panelRequest : PanelRequest;
        in item panelAnswer : PanelAnswer;
    }
    interface def CommandsPanelCalls {
        doc /* The commands ask the editor to open a diagram, go up or inside, select elements and run a command on the active diagram; the editor uses the naming and the element pickers of the commands. */
        end caller : CommandsPanelCallsPort;
        end provider : ~CommandsPanelCallsPort;
        flow of PanelRequest from caller.panelRequest to provider.panelRequest;
        flow of PanelAnswer from provider.panelAnswer to caller.panelAnswer;
    }
    port def CommandsStateCallsPort {
        doc /* The calling end of the interface CommandsStateCalls: what the caller sends and what it receives. */
        out item elementQuery : ElementQuery;
        in item diagramHits : DiagramHits;
    }
    interface def CommandsStateCalls {
        doc /* The commands ask which diagrams show an element or are inside it, resolve diagram entries and create diagrams from the model. */
        end caller : CommandsStateCallsPort;
        end provider : ~CommandsStateCallsPort;
        flow of ElementQuery from caller.elementQuery to provider.elementQuery;
        flow of DiagramHits from provider.diagramHits to caller.diagramHits;
    }
    port def CommandsAgentCallsPort {
        doc /* The calling end of the interface CommandsAgentCalls: what the caller sends and what it receives. */
        out item buildInput : BuildInput;
        in item buildAnswer : BuildAnswer;
    }
    interface def CommandsAgentCalls {
        doc /* The Build Diagrams command runs the build steps of the agent service; the agent service in turn uses the folder and name rules of the commands. */
        end caller : CommandsAgentCallsPort;
        end provider : ~CommandsAgentCallsPort;
        flow of BuildInput from caller.buildInput to provider.buildInput;
        flow of BuildAnswer from provider.buildAnswer to caller.buildAnswer;
    }
    port def CommandsViewModelCallsPort {
        doc /* The calling end of the interface CommandsViewModelCalls: what the caller sends and what it receives. */
        out item pageCommand : PageCommand;
    }
    interface def CommandsViewModelCalls {
        doc /* The commands use the names of the page commands that the host and the page share. */
        end caller : CommandsViewModelCallsPort;
        end provider : ~CommandsViewModelCallsPort;
        flow of PageCommand from caller.pageCommand to provider.pageCommand;
    }
    port def AgentStateCallsPort {
        doc /* The calling end of the interface AgentStateCalls: what the caller sends and what it receives. */
        out item layoutEdit : LayoutEdit;
        in item diagramSnapshot : DiagramSnapshot;
    }
    interface def AgentStateCalls {
        doc /* The agent tools create, change and read diagram documents through the pure edits of the state. */
        end caller : AgentStateCallsPort;
        end provider : ~AgentStateCallsPort;
        flow of LayoutEdit from caller.layoutEdit to provider.layoutEdit;
        flow of DiagramSnapshot from provider.diagramSnapshot to caller.diagramSnapshot;
    }
    port def StateViewModelCallsPort {
        doc /* The calling end of the interface StateViewModelCalls: what the caller sends and what it receives. */
        out item viewModelRequest : ViewModelRequest;
        in item diagramViewModel : InterfacesL1::DiagramViewModel;
    }
    interface def StateViewModelCalls {
        doc /* The state asks for view models, lane plans and node details; the view model in turn reads the resolution, the style and the lines of the state. */
        end caller : StateViewModelCallsPort;
        end provider : ~StateViewModelCallsPort;
        flow of ViewModelRequest from caller.viewModelRequest to provider.viewModelRequest;
        flow of InterfacesL1::DiagramViewModel from provider.diagramViewModel to caller.diagramViewModel;
    }
    port def LintStateCallsPort {
        doc /* The calling end of the interface LintStateCalls: what the caller sends and what it receives. */
        out item diagramDocumentContent : DiagramDocumentContent;
        in item resolvedDiagram : InterfacesL1::ResolvedDiagram;
    }
    interface def LintStateCalls {
        doc /* The lint resolves the entries of a saved diagram against the model. */
        end caller : LintStateCallsPort;
        end provider : ~LintStateCallsPort;
        flow of DiagramDocumentContent from caller.diagramDocumentContent to provider.diagramDocumentContent;
        flow of InterfacesL1::ResolvedDiagram from provider.resolvedDiagram to caller.resolvedDiagram;
    }
    port def AgentViewModelCallsPort {
        doc /* The calling end of the interface AgentViewModelCalls: what the caller sends and what it receives. */
        out item viewModelRequest : ViewModelRequest;
        in item diagramViewModel : InterfacesL1::DiagramViewModel;
    }
    interface def AgentViewModelCalls {
        doc /* The agent tools build view models of diagrams and take the message types of the page. */
        end caller : AgentViewModelCallsPort;
        end provider : ~AgentViewModelCallsPort;
        flow of ViewModelRequest from caller.viewModelRequest to provider.viewModelRequest;
        flow of InterfacesL1::DiagramViewModel from provider.diagramViewModel to caller.diagramViewModel;
    }
    port def LintViewModelCallsPort {
        doc /* The calling end of the interface LintViewModelCalls: what the caller sends and what it receives. */
        in item drawnMeasures : DrawnMeasures;
    }
    interface def LintViewModelCalls {
        doc /* The lint uses the message types in which the page sends what it measured. */
        end caller : LintViewModelCallsPort;
        end provider : ~LintViewModelCallsPort;
        flow of DrawnMeasures from provider.drawnMeasures to caller.drawnMeasures;
    }
    port def LayoutCommandStateCallsPort {
        doc /* The calling end of the interface LayoutCommandStateCalls: what the caller sends and what it receives. */
        out item diagramDocumentContent : DiagramDocumentContent;
        in item diagramSnapshot : DiagramSnapshot;
    }
    interface def LayoutCommandStateCalls {
        doc /* The command planners change diagram documents with the pure edits of the state: groups, related elements, creation and resolution. */
        end caller : LayoutCommandStateCallsPort;
        end provider : ~LayoutCommandStateCallsPort;
        flow of DiagramDocumentContent from caller.diagramDocumentContent to provider.diagramDocumentContent;
        flow of DiagramSnapshot from provider.diagramSnapshot to caller.diagramSnapshot;
    }
    port def PanelLayoutCommandCallsPort {
        doc /* The calling end of the interface PanelLayoutCommandCalls: what the caller sends and what it receives. */
        out item panelRequest : PanelRequest;
        in item layoutEdit : LayoutEdit;
    }
    interface def PanelLayoutCommandCalls {
        doc /* The editor panel hands a command and the selection to the planners and gets back one layout edit to apply. */
        end caller : PanelLayoutCommandCallsPort;
        end provider : ~PanelLayoutCommandCallsPort;
        flow of PanelRequest from caller.panelRequest to provider.panelRequest;
        flow of LayoutEdit from provider.layoutEdit to caller.layoutEdit;
    }
    port def LayoutCommandViewModelCallsPort {
        doc /* The calling end of the interface LayoutCommandViewModelCalls: what the caller sends and what it receives. */
        out item viewModelRequest : ViewModelRequest;
        in item diagramViewModel : InterfacesL1::DiagramViewModel;
    }
    interface def LayoutCommandViewModelCalls {
        doc /* The visibility planners use the kinds of nodes of the view model to filter and to select nodes of the same kind. */
        end caller : LayoutCommandViewModelCallsPort;
        end provider : ~LayoutCommandViewModelCallsPort;
        flow of ViewModelRequest from caller.viewModelRequest to provider.viewModelRequest;
        flow of InterfacesL1::DiagramViewModel from provider.diagramViewModel to caller.diagramViewModel;
    }
    port def PanelNavigationCallsPort {
        doc /* The calling end of the interface PanelNavigationCalls: what the caller sends and what it receives. */
        out item navigationRequest : NavigationRequest;
        in item diagramHits : DiagramHits;
    }
    interface def PanelNavigationCalls {
        doc /* The editor panel records each diagram shown, steps back and forward, remembers the origin of a drill-down and asks the index for the diagrams that show an element. */
        end caller : PanelNavigationCallsPort;
        end provider : ~PanelNavigationCallsPort;
        flow of NavigationRequest from caller.navigationRequest to provider.navigationRequest;
        flow of DiagramHits from provider.diagramHits to caller.diagramHits;
    }
    port def NavigationStateCallsPort {
        doc /* The calling end of the interface NavigationStateCalls: what the caller sends and what it receives. */
        out item elementQuery : ElementQuery;
        in item diagramHits : DiagramHits;
    }
    interface def NavigationStateCalls {
        doc /* The navigation asks which diagrams are inside an element and which element a diagram shows. */
        end caller : NavigationStateCallsPort;
        end provider : ~NavigationStateCallsPort;
        flow of ElementQuery from caller.elementQuery to provider.elementQuery;
        flow of DiagramHits from provider.diagramHits to caller.diagramHits;
    }
    port def CommandsNavigationCallsPort {
        doc /* The calling end of the interface CommandsNavigationCalls: what the caller sends and what it receives. */
        out item elementQuery : ElementQuery;
        in item diagramHits : DiagramHits;
    }
    interface def CommandsNavigationCalls {
        doc /* The commands ask the index of diagram files which diagram shows an element. */
        end caller : CommandsNavigationCallsPort;
        end provider : ~CommandsNavigationCallsPort;
        flow of ElementQuery from caller.elementQuery to provider.elementQuery;
        flow of DiagramHits from provider.diagramHits to caller.diagramHits;
    }
    port def PanelFileIoCallsPort {
        doc /* The calling end of the interface PanelFileIoCalls: what the caller sends and what it receives. */
        out item diagramFileWrite : DiagramFileWrite;
        out item diagramFileRead : DiagramFileRead;
        in item settledDiagramText : SettledDiagramText;
    }
    interface def PanelFileIoCalls {
        doc /* The editor panel writes diagram files and reads them again when the text looks half written. */
        end caller : PanelFileIoCallsPort;
        end provider : ~PanelFileIoCallsPort;
        flow of DiagramFileWrite from caller.diagramFileWrite to provider.diagramFileWrite;
        flow of DiagramFileRead from caller.diagramFileRead to provider.diagramFileRead;
        flow of SettledDiagramText from provider.settledDiagramText to caller.settledDiagramText;
    }
    port def AgentFileIoCallsPort {
        doc /* The calling end of the interface AgentFileIoCalls: what the caller sends and what it receives. */
        out item diagramFileWrite : DiagramFileWrite;
        in item settledDiagramText : SettledDiagramText;
    }
    interface def AgentFileIoCalls {
        doc /* The agent tools write diagram files for closed diagrams. */
        end caller : AgentFileIoCallsPort;
        end provider : ~AgentFileIoCallsPort;
        flow of DiagramFileWrite from caller.diagramFileWrite to provider.diagramFileWrite;
        flow of SettledDiagramText from provider.settledDiagramText to caller.settledDiagramText;
    }
    port def CommandsFileIoCallsPort {
        doc /* The calling end of the interface CommandsFileIoCalls: what the caller sends and what it receives. */
        out item diagramFileRead : DiagramFileRead;
        in item settledDiagramText : SettledDiagramText;
    }
    interface def CommandsFileIoCalls {
        doc /* The commands read a diagram file that may be half written. */
        end caller : CommandsFileIoCallsPort;
        end provider : ~CommandsFileIoCallsPort;
        flow of DiagramFileRead from caller.diagramFileRead to provider.diagramFileRead;
        flow of SettledDiagramText from provider.settledDiagramText to caller.settledDiagramText;
    }
}

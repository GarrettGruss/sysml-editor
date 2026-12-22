package EmergencyDispatch {
  private import DoDAF::*;
  private import ScalarValues::*;
  private import EmergencyDispatch::OperationalExchanges::caller;
  private import EmergencyDispatch::OperationalExchanges::dispatcher;
  doc /* Emergency dispatch system: takes 911 calls and sends responders to incidents. */
  @ArchitectureDescription {
    purpose = "Describe how a 911 call is answered and a responder is dispatched within 90 seconds";
    scope = "One emergency dispatch centre: call handling, dispatch and responder units";
    dateModified = "2026-12-21";
  }

  // ---------- Values and data ----------
  attribute dispatchLimitSeconds : Real = 90;

  item def IncidentReport {
    doc /* The caller's report: what happened and where. */
    attribute location : String;
    attribute nature : String;
    attribute callerNumber : String;
  }
  item def DispatchOrder {
    doc /* An order that sends one responder unit to an incident. */
    attribute unitId : String;
    attribute location : String;
  }
  item def VoiceTraffic { doc /* Radio voice between console and responder unit. */ }
  item def StatusReport {
    doc /* A responder unit's status and position. */
    attribute status : String;
  }
  item def Incident { doc /* One emergency incident, from the call to its resolution. */ attribute incidentId : String; timeslice dispatchPhase { doc /* * The dispatch phase of the incident, from call answered to unit dispatched. */ } snapshot dispatchMoment { doc /* The moment the dispatch order is issued. */ } }
  item def UnitDispatched { doc /* Event: a dispatch order reaches the unit. */ }
  item def UnitArrived { doc /* Event: the unit reaches the incident. */ }
  item def UnitCleared { doc /* Event: the unit is released from the incident. */ }

  // ---------- Capabilities ----------
  #Capability part def EmergencyResponse {
    doc /* Respond to emergencies reported by 911 calls. */
    @Vision { text = "Every emergency call leads to a responder at the scene"; }
  }
  #Capability part def CallHandling :> EmergencyResponse {
    doc /* Answer a 911 call and record the incident report. */
    @Vision { text = "Every call is answered and recorded"; }
  }
  #Capability part def Dispatching :> EmergencyResponse {
    doc /* Select and send a responder unit within the dispatch time limit. */
    @Vision { text = "A responder leaves within 90 seconds of the call being answered"; }
  }

  // ---------- Operational performers and organization ----------
  #OperationalPerformer part def Caller { doc /* A member of the public who reports an emergency by calling 911. */ }
  #OperationalPerformer part def Dispatcher {
    doc /* The person who takes the call and dispatches a responder unit. */
  }
  #OperationalPerformer part def ResponderCrew { doc /* The crew of a responder unit. */ }
  #Organization part def Psap {
    doc /* The public safety answering point (911 call centre). Assumed organization: the input implies a call centre but does not name one. */
    part dispatcher : Dispatcher { doc /* The dispatcher on duty. */ }
  }

  part def OperationalExchanges {
    doc /* The exchanges between the operational performers. */
    part caller : Caller { doc /* The caller. */ }
    part dispatcher : Dispatcher { doc /* The dispatcher. */ }
    part crew : ResponderCrew { doc /* The responder crew. */ }
    connect caller to dispatcher;
    connect dispatcher to crew;
    #OperationalExchange flow emergencyCall of IncidentReport from caller to dispatcher { doc /* The caller describes the emergency. */ }
    #OperationalExchange flow dispatchInstruction of DispatchOrder from dispatcher to crew { doc /* The dispatcher sends the crew to the incident. */ }
    message reportEmergency of IncidentReport from caller to dispatcher;
    message orderDispatch of DispatchOrder from dispatcher to crew;
  }
  part operationalExchanges : OperationalExchanges { doc /* The operational exchanges. */ }

  // ---------- Item 1: call handling activity ----------
  #OperationalActivity action def HandleCall {
    doc /* Handle one 911 call from answer to dispatch order. */
    in item incidentReport : IncidentReport;
    out item dispatchOrder : DispatchOrder;
    attribute locationKnown : Boolean;
    first start;
    then action answerCall { doc /* Answer the 911 call. */ }
    then action recordReport { doc /* Record the incident report. */ }
    then decide checkLocation;
    action locateCaller { doc /* Find the caller's location when it is missing. */ }
    merge ready;
    action selectUnit { doc /* Select the responder unit to send. */ }
    action issueOrder { doc /* Issue the dispatch order to the unit. */ }
    first checkLocation if locationKnown then ready;
    first checkLocation if not locationKnown then locateCaller;
    first locateCaller then ready;
    first ready then selectUnit;
    first selectUnit then issueOrder;
    first issueOrder then done;
    flow of IncidentReport from recordReport to selectUnit;
    flow of DispatchOrder from selectUnit to issueOrder;
  }

  #OperationalActivity action def RespondToOrder {
    doc /* The responder unit accepts a dispatch order and reports its status. */
    action acceptOrder { doc /* Accept the dispatch order. */ }
    action sendStatus { doc /* Report the unit status to dispatch. */ }
    first acceptOrder then sendStatus;
    flow of StatusReport from acceptOrder to sendStatus;
  }
  allocate HandleCall to Dispatcher;
  allocate RespondToOrder to ResponderCrew;

  // ---------- Ports and interfaces ----------
  port def RadioPort {
    doc /* A two-way radio port. */
    out item transmit : VoiceTraffic;
    in item receive : VoiceTraffic;
  }

  // ---------- Systems ----------
  #System part def CallSystem {
    doc /* Receives 911 calls and records incident reports. */
  }
  part def DispatchConsole {
    doc /* The dispatcher's console. */
    inout port radio : RadioPort;
  }
  part def AssignmentEngine { doc /* Chooses the best responder unit for an incident. */ }
  #System part def DispatchSystem {
    doc /* Selects responder units and issues dispatch orders from the dispatch centre. */
    inout port outsideRadio : RadioPort;
    part console : DispatchConsole { doc /* The console used by the dispatcher. */ }
    private part assignmentEngine : AssignmentEngine { doc /* Internal unit selection logic. */ }
    constraint dispatchTimeCheck : DispatchTimeCheck;
    bind console.radio = outsideRadio;
  }
  constraint def DispatchTimeCheck {
    doc /* The call is dispatched within the limit. */
    in attribute elapsedSeconds : Real;
    elapsedSeconds <= dispatchLimitSeconds
  }

  state def ResponderLifecycle {
    doc /* Life cycle of a responder unit. */
    entry; then available;
    state available { doc /* Ready to be dispatched. */ }
    state enRoute {
      doc /* Travelling to the incident. */
      entry action startNavigation { doc /* Load the route. */ }
      do action reportPosition { doc /* Send the position while moving. */ }
      exit action stopNavigation { doc /* Close the route. */ }
    }
    state onScene { doc /* At the incident. */ }
    transition dispatched first available accept UnitDispatched then enRoute;
    transition arrived first enRoute accept UnitArrived then onScene;
    transition cleared first onScene accept UnitCleared then available;
  }

  #System part def ResponderUnit {
    doc /* A vehicle and crew that can be sent to an incident. */
    exhibit state lifecycle : ResponderLifecycle;
    inout port radio : RadioPort {
      doc /* The unit's two-way radio. */
    }
  }
  #System part def Ambulance :> ResponderUnit {
    doc /* A responder unit that carries patients. */
    attribute patientCapacity : Integer = 2;
    part medicalKit : MedicalKit { doc /* Equipment for patient care. */ }
  }
  part def MedicalKit { doc /* Medical equipment carried by an ambulance. */ }
  #System part def FireEngine :> ResponderUnit { doc /* A responder unit that fights fires. */ }
  #System part def PoliceCar :> ResponderUnit { doc /* A responder unit for law enforcement. */ }

  variation part def ResponderKind :> ResponderUnit {
    doc /* The alternative kinds of responder unit. */
    variant part ambulance : Ambulance;
    variant part fireEngine : FireEngine;
    variant part policeCar : PoliceCar;
  }
  part def DispatchConfiguration {
    doc /* A dispatch configuration that fields one kind of responder unit. */
    part responder : ResponderKind { doc /* The chosen kind of responder unit. */ }
  }
  part def Fleet {
    doc /* All responder units and the ambulances among them. */
    part responderUnits : ResponderUnit[*] { doc /* Every responder unit. */ }
    part ambulances : Ambulance[*] :> responderUnits { doc /* The ambulances. */ }
  }

  part def Systems {
    doc /* The systems and their interfaces. */
    part callSystem : CallSystem { doc /* Call intake. */ }
    part dispatchSystem : DispatchSystem { doc /* Dispatch. */ }
    part unit : ResponderUnit { doc /* One responder unit. */ }
    connect callSystem to dispatchSystem;
    connect dispatchSystem to unit;
    flow incidentFlow of IncidentReport from callSystem to dispatchSystem { doc /* Incident reports to dispatch. */ }
    flow orderFlow of DispatchOrder from dispatchSystem to unit { doc /* Dispatch orders to the unit. */ }
    flow statusFlow of StatusReport from unit to dispatchSystem { doc /* Unit status to dispatch. */ }
    message passIncident of IncidentReport from callSystem to dispatchSystem;
    message sendOrder of DispatchOrder from dispatchSystem to unit;
    message reportStatus of StatusReport from unit to dispatchSystem;
    interface dispatchSystem.console.radio to unit.radio {
      doc /* Radio link between the dispatch console and the responder unit. */
    }
  }
  part systems : Systems { doc /* The systems. */ }

  // ---------- System functions ----------
  #SystemFunction action def AnswerCallFn { doc /* Answer an incoming 911 call. */ out item callData : IncidentReport; }
  #SystemFunction action def RecordReportFn { doc /* Record the incident report. */ in item callData : IncidentReport; out item report : IncidentReport; }
  #SystemFunction action def LocateCallerFn { doc /* Locate the caller. */ out item located : IncidentReport; }
  #SystemFunction action def SelectUnitFn {
    doc /* Select a responder unit. */
    in item report : IncidentReport;
    in item located : IncidentReport;
    in item unitStatus : StatusReport;
    out item order : DispatchOrder;
  }
  #SystemFunction action def IssueOrderFn { doc /* Issue the dispatch order. */ in item order : DispatchOrder; out item sent : DispatchOrder; }
  #SystemFunction action def ReceiveOrderFn { doc /* Receive a dispatch order at the responder unit. */ in item sent : DispatchOrder; }
  #SystemFunction action def ReportStatusFn { doc /* Report the unit's status to dispatch. */ out item unitStatus : StatusReport; }
  flow callToRecord of IncidentReport from AnswerCallFn to RecordReportFn { doc /* The answered call becomes a report. */ }
  flow incidentToSelection of IncidentReport from RecordReportFn to SelectUnitFn { doc /* The report feeds unit selection. */ }
  flow locationToSelection of IncidentReport from LocateCallerFn to SelectUnitFn { doc /* The located incident feeds unit selection. */ }
  flow selectionToOrder of DispatchOrder from SelectUnitFn to IssueOrderFn { doc /* The selection becomes an order. */ }
  flow orderToUnit of DispatchOrder from IssueOrderFn to ReceiveOrderFn { doc /* The order reaches the unit. */ }
  flow statusToSelection of StatusReport from ReportStatusFn to SelectUnitFn { doc /* Unit status informs selection. */ }
  allocate AnswerCallFn to CallSystem;
  allocate RecordReportFn to CallSystem;
  allocate LocateCallerFn to CallSystem;
  allocate SelectUnitFn to DispatchSystem;
  allocate IssueOrderFn to DispatchSystem;
  allocate ReceiveOrderFn to ResponderUnit;
  allocate ReportStatusFn to ResponderUnit;
  allocate ReceiveOrderFn to RespondToOrder.acceptOrder;
  allocate ReportStatusFn to RespondToOrder.sendStatus;
  allocate AnswerCallFn to HandleCall.answerCall;
  allocate RecordReportFn to HandleCall.recordReport;
  allocate LocateCallerFn to HandleCall.locateCaller;
  allocate SelectUnitFn to HandleCall.selectUnit;
  allocate IssueOrderFn to HandleCall.issueOrder;

  // ---------- Requirements ----------
  concern def TimelyResponse { doc /* Stakeholders need a responder to leave quickly after a call is answered. */ }
  requirement <'REQ-1'> DispatchTime {
    doc /* The dispatch system shall dispatch a responder unit within 90 s after the 911 call is answered. Rationale: the 90 s limit is given by the stakeholders. */
    require constraint withinLimit { elapsedSeconds <= dispatchLimitSeconds }
    attribute elapsedSeconds : Real {
      doc /* Seconds from call answered to responder dispatched. */
    }
    attribute hasLocation : Boolean {
      doc /* True when the call carries a location. */
    }
    assume constraint callHasLocation { hasLocation }
    stakeholder callerRole ::> caller;
    stakeholder dispatcherRole ::> dispatcher;
    frame concern timelyResponse : TimelyResponse;
  }
  satisfy DispatchTime by DispatchSystem;
  dependency from DispatchTime to Dispatching;

  comment /* StdV-1 is intentionally left empty: the input names no standard. */
  part exampleConfig : DispatchConfiguration {
    doc /* Example configuration that fields an ambulance. */
    part :>> responder = responder::ambulance;
  }
  #System part def Ambulance_copy :> ResponderUnit {
    doc /* A responder unit that carries patients. */
    attribute patientCapacity : Integer = 2;
    part medicalKit : MedicalKit { doc /* Equipment for patient care. */ }
  }

}

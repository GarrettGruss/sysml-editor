package EmergencyDispatch {
  private import DoDAF::*;
  private import ScalarValues::*;
  private import EmergencyDispatch::Exchanges::caller;
  private import EmergencyDispatch::Exchanges::dispatcher;
  doc /* Emergency dispatch system: takes 911 calls and sends responders to incidents. */
  @ArchitectureDescription { purpose = "Describe how 911 calls are handled and responders dispatched"; scope = "One emergency dispatch system (call intake, dispatch, responder units)"; dateModified = "2026-12-21"; }

  // ---------- capabilities (CV-1, CV-2)
  #Capability part def CallHandling {
    doc /* Answer and locate emergency calls. */
    @Vision { text = "Every 911 call is answered and the caller located"; }
  }
  #Capability part def Dispatching :> CallHandling {
    doc /* Send the right responder unit to an incident. */
    @Vision { text = "A responder leaves for the incident within 90 seconds of the call being answered"; }
  }

  // ---------- data (DIV-2)
  item def IncidentReport {
    doc /* What is known about an incident. */
    attribute location : String;
    attribute description : String;
    attribute severity : Integer;
  }
  item def DispatchOrder {
    doc /* Order that sends a responder unit to an incident. */
    attribute unitId : String;
    attribute incidentLocation : String;
  }
  item def RadioMessage {
    doc /* A voice or data message on the radio link. */
    attribute text : String;
  }
  item def DispatchSignal { doc /* Event: a dispatch order is received by a responder unit. */ }
  item def ArrivalSignal { doc /* Event: the responder unit reports arrival. */ }
  item def ClearSignal { doc /* Event: the responder unit reports the incident cleared. */ }

  // ---------- item 1: call handling activity
  #OperationalActivity action def HandleCall {
    doc /* Handle one 911 call from answer to dispatch order. */
    in item incidentReport : IncidentReport;
    out item dispatchOrder : DispatchOrder;
    action answerCall { doc /* Answer the 911 call. */ }
    action locateCaller { doc /* Locate the caller. */ }
    action classifyIncident { doc /* Assess the severity of the incident. */ }
    action selectUnit { doc /* Select the responder unit to send. */ }
    action issueDispatch { doc /* Transmit the dispatch order. */ out item order : DispatchOrder; }
    action logNonEmergency { doc /* Record a call that needs no dispatch. */ }
    decide triage;
    merge finish;
    first start then answerCall;
    first answerCall then locateCaller;
    first locateCaller then classifyIncident;
    first classifyIncident then triage;
    first triage if incidentReport.severity >= 2 then selectUnit;
    first triage if incidentReport.severity < 2 then logNonEmergency;
    first selectUnit then issueDispatch;
    first issueDispatch then finish;
    first logNonEmergency then finish;
    first finish then done;
    bind dispatchOrder = issueDispatch.order;
  }

  // ---------- item 2: responder unit life cycle
  state def ResponderLifeCycle {
    doc /* Life cycle of a responder unit. */
    entry; then available;
    state available {
      doc /* Ready for an assignment. */
      entry action markReady;
      do action awaitDispatch;
      exit action releaseReady;
    }
    state enRoute { doc /* Travelling to the incident. */ }
    state onScene { doc /* At the incident. */ }
    transition toEnRoute first available accept DispatchSignal then enRoute;
    transition toOnScene first enRoute accept ArrivalSignal then onScene;
    transition toAvailable first onScene accept ClearSignal then available;
  }

  // ---------- item 3: ports and interface
  port def RadioPort {
    doc /* A radio connection point. */
    attribute channel : Integer;
  }
  interface def RadioLink {
    doc /* Radio link between a dispatch console and a responder unit. */
    end consoleEnd : RadioPort;
    end unitEnd : RadioPort;
  }
  part def DispatchConsole {
    doc /* The dispatcher's console. */
    out port radio : RadioPort;
  }
  part def DispatchCentre {
    doc /* The building that houses the consoles; it has one radio port to the outside. */
    part console : DispatchConsole;
    out port outsideRadio : RadioPort;
    bind console.radio = outsideRadio;
  }

  #System part def EmergencySystem { doc /* The whole emergency dispatch system. */ }
  #System part def CallSystem :> EmergencySystem { doc /* Receives and locates 911 calls. */ }
  #System part def DispatchSystem :> EmergencySystem {
    doc /* Chooses and sends responder units. */
    private part centre : DispatchCentre { doc /* The dispatch centre. */ }
  }
  #System part def ResponderUnit :> EmergencySystem {
    doc /* A vehicle and crew that respond to incidents. */
    in port radio : RadioPort;
    exhibit state lifeCycle : ResponderLifeCycle;
    inout port telemetry : RadioPort {
      doc /* Telemetry radio port of the responder unit. */
    }
  }
  part def Ambulance :> ResponderUnit {
    doc /* A responder unit that carries patients. */
    part stretcher { doc /* Patient stretcher. */ }
  }
  part def FireEngine :> ResponderUnit { doc /* A responder unit that fights fires. */ }
  part def PoliceCar :> ResponderUnit { doc /* A responder unit for law enforcement. */ }

  // ---------- item 4: kinds and configuration
  variation part def ResponderKind :> ResponderUnit {
    doc /* The alternative kinds of responder unit. */
    variant part ambulance : Ambulance;
    variant part fireEngine : FireEngine;
    variant part policeCar : PoliceCar;
  }
  part def DispatchConfiguration {
    doc /* A configuration of the responder unit kind in use. */
    part unitKind : ResponderKind;
  }
  part exampleConfiguration : DispatchConfiguration { doc /* Example configuration. */ part :>> unitKind = unitKind::ambulance; }
  part def Fleet {
    doc /* All responder units, and the ambulances among them. */
    part responderUnits : ResponderUnit[*];
    part ambulances : Ambulance[*] subsets responderUnits;
  }
  occurrence def Incident {
    doc /* An emergency that needs a response. */
    attribute dispatchDuration : ISQ::DurationValue;
    timeslice dispatchPhase { doc /* The part of the incident in which a responder is dispatched. */ }
    snapshot dispatched { doc /* The moment of dispatch. */ }
  }

  // ---------- operational performers and exchanges (OV-1, OV-2, OV-6c)
  #OperationalPerformer part def Caller { doc /* A member of the public reporting an emergency. */ }
  #OperationalPerformer part def Dispatcher { doc /* The person who dispatches responders. */ }
  #OperationalPerformer part def ResponderCrew { doc /* The crew of a responder unit. */ }
  part def Exchanges {
    doc /* The exchanges between the operational performers. */
    part caller : Caller { doc /* The caller. */ }
    part dispatcher : Dispatcher { doc /* The dispatcher. */ }
    part crew : ResponderCrew { doc /* The responder crew. */ }
    connect caller to dispatcher;
    connect dispatcher to crew;
    #OperationalExchange flow reportFlow of IncidentReport from caller to dispatcher { doc /* The caller reports the incident. */ }
    #OperationalExchange flow orderFlow of DispatchOrder from dispatcher to crew { doc /* The dispatcher sends the order. */ }
    message reportIncident of IncidentReport from caller to dispatcher;
    message sendOrder of DispatchOrder from dispatcher to crew;
  }
  part exchanges : Exchanges { doc /* The exchanges. */ }

  // ---------- systems (SV-1, SV-2, SV-10c) and the radio interface
  part def Systems {
    doc /* The systems and their interfaces. */
    part calls : CallSystem { doc /* Call intake. */ }
    part dispatch : DispatchSystem { doc /* Dispatch. */ }
    part unit : ResponderUnit { doc /* A responder unit. */ }
    connect calls to dispatch;
    connect dispatch to unit;
    interface radioLink : RadioLink connect dispatch.centre.console.radio to unit.radio;
    flow incidentData of IncidentReport from calls to dispatch { doc /* Incident data to dispatch. */ }
    flow orderData of DispatchOrder from dispatch to unit { doc /* Dispatch order to the unit. */ }
    message passIncident of IncidentReport from calls to dispatch;
    message transmitOrder of DispatchOrder from dispatch to unit;
  }
  part systems : Systems { doc /* The systems. */ }

  // ---------- system functions (SV-4, SV-5a)
  #SystemFunction action def ReceiveCall { doc /* Receive and answer a 911 call. */ }
  #SystemFunction action def LocateCaller { doc /* Determine where the caller is. */ }
  #SystemFunction action def SelectResponder { doc /* Choose a responder unit. */ }
  #SystemFunction action def TransmitDispatch { doc /* Send the dispatch order by radio. */ }
  flow incidentFlow of IncidentReport from ReceiveCall to LocateCaller;
  flow locatedFlow of IncidentReport from LocateCaller to SelectResponder;
  flow dispatchFlow of DispatchOrder from SelectResponder to TransmitDispatch;
  allocate ReceiveCall to CallSystem;
  allocate LocateCaller to CallSystem;
  allocate SelectResponder to DispatchSystem;
  allocate TransmitDispatch to DispatchSystem;
  allocate ReceiveCall to HandleCall.answerCall;
  allocate ReceiveCall to HandleCall.classifyIncident;
  allocate ReceiveCall to HandleCall.logNonEmergency;
  allocate LocateCaller to HandleCall.locateCaller;
  allocate SelectResponder to HandleCall.selectUnit;
  allocate TransmitDispatch to HandleCall.issueDispatch;

  // ---------- item 5: value, constraint, requirement
  attribute dispatchTimeLimit : ISQ::DurationValue = 90 [SI::s];
  constraint def DispatchTimeCheck {
    doc /* The time from call answer to dispatch is within the limit. */
    in duration : ISQ::DurationValue;
    duration <= dispatchTimeLimit }
  requirement <'REQ-1'> DispatchTime {
    doc /* The dispatch system shall dispatch a responder within 90 s after the 911 call is answered. Rationale: the 90 s limit is given by the stakeholders. */
    require constraint withinLimit { dispatchTimeLimit <= 90 [SI::s] }
    assume constraint callHasLocation { callerLocated }
    stakeholder callerStakeholder ::> caller;
    stakeholder dispatcherStakeholder ::> dispatcher;
    frame concern timelyResponse;
  }
  satisfy DispatchTime by DispatchSystem;
  dependency from DispatchTime to Dispatching;

  // ---------- item 7: use cases
  comment /* StdV-1 and OV-4 are intentionally left empty: the input names no standard and no organization. */
  attribute callerLocated : Boolean {
    doc /* True when the call has a caller location. */
  }
  part def Ambulance_copy :> ResponderUnit {
    doc /* A responder unit that carries patients. */
    part stretcher { doc /* Patient stretcher. */ }
  }
  #SystemFunction action def AcceptDispatch {
    doc /* Accept a dispatch order on the responder unit. */
  }
  flow orderToUnitFlow of DispatchOrder from TransmitDispatch to AcceptDispatch;
  allocate AcceptDispatch to ResponderUnit;
  allocate AcceptDispatch to HandleCall.issueDispatch;
}

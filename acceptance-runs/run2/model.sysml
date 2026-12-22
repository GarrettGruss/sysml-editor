package EmergencyDispatch {
  private import DoDAF::*;
  private import ScalarValues::*;
  private import ISQ::*;
  private import SI::*;
  private import RequirementDerivation::*;
  doc /* Emergency dispatch system that takes 911 calls and sends responders to incidents. */
  @ArchitectureDescription { purpose = "Describe how 911 calls are answered and responders are dispatched"; scope = "One emergency dispatch system, from call answer to responder dispatch"; dateModified = "2026-12-19"; }

  // ---------- Capabilities (CV-1, CV-2) ----------
  #Capability part def EmergencyDispatching {
    doc /* Take 911 calls and send responders to incidents. */
    @Vision { text = "Every emergency call leads to a responder being dispatched quickly"; }
  }
  #Capability part def CallHandling :> EmergencyDispatching {
    doc /* Answer a 911 call and capture the incident report. */
    @Vision { text = "Every call is answered and the incident is captured"; }
  }
  #Capability part def ResponderDispatching :> EmergencyDispatching {
    doc /* Select a responder unit and order it to the incident. */
    @Vision { text = "A responder unit is on its way within the dispatch limit"; }
  }

  // ---------- Data ----------
  item def IncidentReport {
    doc /* What the caller reports about an incident. */
    attribute location : String;
    attribute severity : Integer;
    attribute callerLocated : Boolean;
  }
  item def DispatchOrder {
    doc /* The order that sends a responder unit to an incident. */
    attribute unitId : String;
  }
  item def RadioMessage { doc /* A voice or data message on the radio. */ attribute text : String; }
  item def ArrivalNotice { doc /* A responder unit reports that it is on scene. */ }
  item def ReleaseNotice { doc /* A responder unit is released from the scene. */ }
  item def CancelNotice { doc /* The dispatch order is cancelled. */ }
  item def Incident {
    doc /* An emergency that needs a responder. */
    attribute incidentNumber : String;
    timeslice dispatchPhase { doc /* The phase of the incident in which a responder is dispatched. */ }
    snapshot dispatchMoment { doc /* The moment the dispatch order is issued. */ }
  }

  // ---------- Values, constraint and requirement ----------
  package Performance {
    private import ISQ::*;
    private import SI::*;
    private import ScalarValues::*;
    doc /* Timing values and the dispatch-time check. */
    attribute dispatchTimeLimit : DurationValue = 90 [s];
    attribute dispatchElapsed : DurationValue;
    constraint dispatchTimeCheck { dispatchElapsed < dispatchTimeLimit }
  }

  concern def ResponseSpeed { doc /* Responders reach the incident quickly. */ }

  requirement <'REQ-1'> DispatchWithin90s {
    doc /* The emergency dispatch system shall dispatch a responder within 90 seconds after the call is answered. Rationale: the 90 second limit is stated by the customer. */
    subject dispatchSystem : EmergencyDispatchSystem;
    attribute callLocated : Boolean;
    require constraint dispatchTimeOk { Performance::dispatchElapsed <= Performance::dispatchTimeLimit }
    assume constraint callHasLocation { callLocated }
    stakeholder caller : Caller;
    stakeholder dispatcher : Dispatcher;
    frame concern responseSpeed : ResponseSpeed;
  }

  // ---------- Operational performers (OV) ----------
  #OperationalPerformer part def Caller { doc /* A person who reports an emergency by calling 911. */ }
  #OperationalPerformer part def Dispatcher {
    doc /* The person who assigns and sends responder units. */
  }
  #OperationalPerformer #System part def ResponderUnit {
    doc /* A vehicle and crew that responds to an incident. */
    exhibit state lifecycle : ResponderLifecycle;
    inout port radio : RadioPort;
  }
  part def Ambulance :> ResponderUnit { doc /* A responder unit that carries patients. */ }
  part def FireEngine :> ResponderUnit { doc /* A responder unit that fights fires. */ }
  part def PoliceCar :> ResponderUnit { doc /* A responder unit that carries police officers. */ }

  #Organization part def Psap {
    doc /* The public safety answering point (911 call centre). Assumption: modelled because the domain implies it. */
    part dispatcher : Dispatcher { doc /* Dispatcher staff of the call centre. */ }
  }

  part def ResponderFleet {
    doc /* All responder units. */
    part responderUnits : ResponderUnit [0..*] { doc /* Every responder unit. */ }
    part ambulances : Ambulance [0..*] subsets responderUnits { doc /* The ambulances, a subset of the responder units. */ }
    part unit1 : ResponderUnit {
      doc /* The first responder unit. */
      attribute callSign : String = "U1";
      part crew : Crew { doc /* The crew on board. */ }
    }
    part unit1_copy : ResponderUnit {
      doc /* The first responder unit. */
      attribute callSign : String = "U1";
      part crew : Crew { doc /* The crew on board. */ }
    }
  }
  part def Crew { doc /* The people on a responder unit. */ attribute headcount : Integer = 2; }

  part def ResponderKinds {
    doc /* The alternative kinds of responder unit. */
    variation part kind : ResponderUnit {
      doc /* The kind of responder unit. */
      variant part ambulance : Ambulance;
      variant part fireEngine : FireEngine;
      variant part policeCar : PoliceCar;
    }
  }
  part exampleConfig : ResponderKinds { doc /* One example configuration. */ part :>> kind = kind::ambulance; }

  // ---------- Life cycle of a responder unit ----------
  state def ResponderLifecycle {
    doc /* Life cycle of a responder unit. */
    entry; then available;
    state available {
      doc /* The unit waits for an order. */
      entry action markReady;
      do action awaitOrder;
      exit action leaveBase;
    }
    state enRoute { doc /* The unit drives to the incident. */ }
    state onScene { doc /* The unit works at the incident. */ }
    transition dispatched first available accept order : DispatchOrder then enRoute;
    transition arrives first enRoute accept arrival : ArrivalNotice then onScene;
    transition cleared first onScene accept release : ReleaseNotice then available;
    transition aborted first enRoute accept cancel : CancelNotice then available;
  }

  // ---------- Radio ----------
  port def RadioPort {
    doc /* A radio port that carries radio messages. */
    in item voice : RadioMessage;
  }
  part def DispatchConsole {
    doc /* The console from which the dispatcher works the radio. */
    out port radio : RadioPort;
  }
  part def DispatchCentre {
    doc /* The dispatch centre: a console and an outside radio. */
    port outsideRadio : RadioPort;
    part console : DispatchConsole { doc /* The dispatch console. */ }
    part onDuty : Dispatcher { doc /* The dispatcher on duty. */ }
    bind console.radio = outsideRadio;
  }

  part def DispatchOperations {
    doc /* The dispatch centre and a responder unit linked by radio. */
    part centre : DispatchCentre { doc /* The dispatch centre. */ }
    part responder : ResponderUnit { doc /* A responder unit. */ }
    interface radioLink connect centre.console.radio to responder.radio;
  }

  // ---------- Systems (SV) ----------
  #System part def CallSystem {
    doc /* Receives 911 calls and captures the incident report. */
    private part callQueue : CallQueue { doc /* Internal queue of waiting calls. */ }
  }
  part def CallQueue { doc /* The queue of waiting calls. */ }
  #System part def DispatchSystem {
    doc /* Selects a responder unit and issues the dispatch order. */
    part centre : DispatchCentre { doc /* The dispatch centre. */ }
    private part dispatchLogic : DispatchLogic { doc /* Internal unit selection logic. */ }
  }
  part def DispatchLogic { doc /* Chooses a responder unit. */ }
  #System part def EmergencyDispatchSystem {
    doc /* The emergency dispatch system as a whole. */
    part callSystem : CallSystem { doc /* Call intake. */ }
    part dispatchSystem : DispatchSystem { doc /* Dispatch. */ }
    connect callSystem to dispatchSystem;
    flow incidentFlow of IncidentReport from callSystem to dispatchSystem { doc /* The incident report. */ }
    message passIncident of IncidentReport from callSystem to dispatchSystem;
  }
  part emergencySystem : EmergencyDispatchSystem { doc /* The emergency dispatch system. */ }

  part def SystemContext {
    doc /* The dispatch system and the responder units it orders. */
    part dispatchSystem : DispatchSystem { doc /* Dispatch. */ }
    part responderUnit : ResponderUnit { doc /* A responder unit in the field. */ }
    connect dispatchSystem to responderUnit;
    flow orderOut of DispatchOrder from dispatchSystem to responderUnit { doc /* The dispatch order sent to the responder unit. */ }
    message sendDispatchOrder of DispatchOrder from dispatchSystem to responderUnit;
  }
  part systemContext : SystemContext { doc /* The system context. */ }

  // ---------- Operational exchanges ----------
  part def OperationalExchanges {
    doc /* Exchanges between the operational performers. */
    part caller : Caller { doc /* A caller. */ }
    part dispatcher : Dispatcher { doc /* A dispatcher. */ }
    part responder : ResponderUnit { doc /* A responder unit. */ }
    connect caller to dispatcher;
    connect dispatcher to responder;
    #OperationalExchange flow callData of IncidentReport from caller to dispatcher { doc /* The call. */ }
    #OperationalExchange flow orderData of DispatchOrder from dispatcher to responder { doc /* The order. */ }
    message reportIncident of IncidentReport from caller to dispatcher;
    message sendOrder of DispatchOrder from dispatcher to responder;
  }
  part exchanges : OperationalExchanges { doc /* The exchanges. */ }

  // ---------- Activity: call handling (OV-5) ----------
  #OperationalActivity action def HandleCall {
    doc /* Handle one 911 call from answer to dispatch order. */
    in item incidentReport : IncidentReport;
    out item dispatchOrder : DispatchOrder;
    action receiveCall { doc /* Answer the call. */ }
    action classifyIncident { doc /* Classify the incident. */ }
    action requestDetails { doc /* Ask the caller for more details. */ }
    action assignResponder { doc /* Choose a responder unit. */ }
    action issueOrder { doc /* Send the dispatch order. */ }
    first start then receiveCall;
    first receiveCall then classifyIncident;
    flow callFlow of IncidentReport from receiveCall to classifyIncident;
    decide severityCheck;
    first classifyIncident then severityCheck;
    first severityCheck if incidentReport.severity >= 3 then assignResponder;
    first severityCheck if incidentReport.severity < 3 then requestDetails;
    first requestDetails then assignResponder;
    first assignResponder then issueOrder;
    first issueOrder then done;
  }

  #OperationalActivity action def RespondToOrder {
    doc /* A responder unit reacts to a dispatch order. */
    action receiveOrder { doc /* Receive the dispatch order. */ }
    first start then receiveOrder;
    first receiveOrder then done;
  }

  // ---------- System functions (SV-4, SV-5a) ----------
  #SystemFunction action def ReceiveCall { doc /* Receive a call. */ }
  #SystemFunction action def ClassifyIncident { doc /* Classify an incident. */ }
  #SystemFunction action def RequestDetails { doc /* Request details from the caller. */ }
  #SystemFunction action def AssignResponder { doc /* Assign a responder unit. */ }
  #SystemFunction action def IssueOrder { doc /* Issue the dispatch order. */ }
  flow classifyFlow of IncidentReport from ReceiveCall to ClassifyIncident;
  flow detailsFlow of IncidentReport from ClassifyIncident to RequestDetails;
  flow assignFlow of IncidentReport from RequestDetails to AssignResponder;
  #SystemFunction action def ReceiveOrder { doc /* The responder unit receives the dispatch order. */ }
  flow orderFlow of DispatchOrder from AssignResponder to IssueOrder;
  flow orderDelivery of DispatchOrder from IssueOrder to ReceiveOrder;
  allocate ReceiveOrder to ResponderUnit;
  allocate ReceiveOrder to RespondToOrder.receiveOrder;
  allocate ReceiveCall to CallSystem;
  allocate ClassifyIncident to CallSystem;
  allocate RequestDetails to CallSystem;
  allocate AssignResponder to DispatchSystem;
  allocate IssueOrder to DispatchSystem;
  allocate ReceiveCall to HandleCall.receiveCall;
  allocate ClassifyIncident to HandleCall.classifyIncident;
  allocate RequestDetails to HandleCall.requestDetails;
  allocate AssignResponder to HandleCall.assignResponder;
  allocate IssueOrder to HandleCall.issueOrder;

  satisfy DispatchWithin90s by emergencySystem;
  dependency DispatchWithin90sToDispatching from DispatchWithin90s to ResponderDispatching;

  comment /* StdV-1 is intentionally left empty: the input names no standard that the architecture follows. */

  // ---------- Use cases ----------
}

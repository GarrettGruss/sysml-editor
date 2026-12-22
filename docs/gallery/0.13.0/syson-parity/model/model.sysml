package EmergencyDispatch {
  private import DoDAF::*;
  private import ScalarValues::*;
  private import EmergencyDispatch::OperationalExchanges::caller;
  private import EmergencyDispatch::PublicSafetyAnsweringPoint::dispatcher;

  doc /* Emergency dispatch system: takes 911 calls and sends responder units to incidents. */
  @ArchitectureDescription { purpose = "Describe how 911 calls are answered and responders are dispatched within 90 seconds"; scope = "One emergency dispatch centre"; dateModified = "2026-12-21"; }

  // ---- data ----
  item def IncidentReport {
    doc /* Report of an emergency taken from a call. */
    attribute location : String;
    attribute incidentKind : String;
  }
  item def DispatchOrder {
    doc /* Order that sends one responder unit to an incident. */
    attribute unitId : String;
  }
  item def ArrivalSignal { doc /* Signal that a responder unit has reached the scene. */ }
  item def ClearSignal { doc /* Signal that a responder unit has finished at the scene. */ }
  port def RadioPort { doc /* A two-way radio connection point. */ }

  // ---- capabilities ----
  #Capability part def EmergencyResponse {
    doc /* Respond to emergencies reported by phone. */
    @Vision { text = "Every reported emergency gets a responder quickly"; }
  }
  #Capability part def CallHandling :> EmergencyResponse {
    doc /* Answer 911 calls and record the incident. */
    @Vision { text = "Every call is answered and recorded"; }
  }
  #Capability part def Dispatching :> EmergencyResponse {
    doc /* Choose and send a responder unit. */
    @Vision { text = "A responder is dispatched within 90 seconds of the call being answered"; }
  }

  // ---- operational performers ----
  part def Headset { doc /* Audio headset of a dispatcher. */ }
  #OperationalPerformer part def Caller { doc /* Person who calls 911 to report an emergency. */ }
  #OperationalPerformer part def Dispatcher {
    doc /* Person who answers calls and sends responder units. */
    part headset : Headset { doc /* The dispatcher's headset. */ }
  }
  part def MedicalKit { doc /* Medical equipment carried by an ambulance. */ }
  #OperationalPerformer #System part def ResponderUnit {
    doc /* A vehicle and crew that responds to incidents. */
    exhibit state lifecycle : ResponderLifeCycle;
    inout port radio : RadioPort {
      doc /* Radio of the responder unit. */
    }
  }
  part def Ambulance :> ResponderUnit {
    doc /* Responder unit that treats and carries patients. */
    part medicalKit : MedicalKit { doc /* Kit carried on board. */ }
  }
  part def FireEngine :> ResponderUnit { doc /* Responder unit that fights fires. */ }
  part def PoliceCar :> ResponderUnit { doc /* Responder unit that provides police response. */ }

  state def ResponderLifeCycle {
    doc /* Life cycle of a responder unit. */
    entry; then available;
    state available {
      doc /* Ready for an order. */
      entry action markReady;
    }
    state enRoute {
      doc /* Travelling to the incident. */
      entry action startNavigation;
      do action reportPosition;
      exit action stopNavigation;
    }
    state onScene {
      doc /* Working at the incident. */
      entry action reportArrival;
    }
    transition dispatched first available accept orderReceived : DispatchOrder then enRoute;
    transition arrived first enRoute accept arrivalDetected : ArrivalSignal then onScene;
    transition cleared first onScene accept sceneCleared : ClearSignal then available;
  }

  #Organization part def PublicSafetyAnsweringPoint {
    doc /* The 911 call centre (assumed organization). */
    part dispatcher : Dispatcher { doc /* Dispatcher on duty. */ }
  }

  part psap : PublicSafetyAnsweringPoint { doc /* The call centre in operation. */ }

  // ---- call handling activity ----
  #OperationalActivity action def HandleCall {
    doc /* Handle one 911 call from answer to dispatch order. */
    in item incidentReport : IncidentReport;
    out item dispatchOrder : DispatchOrder;
    attribute locationKnown : Boolean;
    action answerCall { doc /* Answer the call. */ }
    action recordIncident { doc /* Record the incident report. */ }
    action requestLocation { doc /* Ask the caller for the location. */ }
    action selectUnit { doc /* Choose a responder unit. */ }
    action sendOrder { doc /* Send the dispatch order. */ }
    merge reentry;
    decide locationCheck;
    first start then answerCall;
    first answerCall then reentry;
    first reentry then recordIncident;
    first recordIncident then locationCheck;
    first locationCheck if locationKnown == true then selectUnit;
    first locationCheck if not locationKnown then requestLocation;
    first requestLocation then reentry;
    first selectUnit then sendOrder;
    first sendOrder then done;
    flow of IncidentReport from recordIncident to selectUnit;
    flow of DispatchOrder from selectUnit to sendOrder;
  }

  #OperationalActivity action def RespondToOrder {
    doc /* The responder unit takes the dispatch order. */
    action receiveOrder { doc /* Receive the dispatch order. */ }
  }

  // ---- systems ----
  part def CallLog { doc /* Store of recorded calls. */ }
  #System part def CallSystem {
    doc /* Answers 911 calls and records incidents. */
    private part callLog : CallLog { doc /* The call record store. */ }
  }
  part def DispatchConsole {
    doc /* Console used by the dispatcher. */
    inout port radio : RadioPort;
  }
  part def DispatchTiming {
    doc /* Dispatch time limit and its check. */
    attribute dispatchLimitSeconds : Real = 90;
    attribute dispatchTimeSeconds : Real;
    constraint dispatchTimeCheck { dispatchTimeSeconds <= dispatchLimitSeconds }
  }
  #System part def DispatchCentre {
    doc /* Chooses a responder unit and sends the dispatch order. */
    inout port outsideRadio : RadioPort;
    part console : DispatchConsole { doc /* The dispatch console. */ }
    part timing : DispatchTiming { doc /* Timing of dispatch. */ }
    bind console.radio = outsideRadio;
  }
  part def DispatchSystems {
    doc /* The systems and their interfaces. */
    part calls : CallSystem { doc /* Call intake. */ }
    part centre : DispatchCentre { doc /* Dispatch. */ }
    part unit : ResponderUnit { doc /* A responder unit. */ }
    connect calls to centre;
    connect centre to unit;
    flow incidentFlow of IncidentReport from calls to centre { doc /* Incident report passed to dispatch. */ }
    flow orderOut of DispatchOrder from centre to unit { doc /* Dispatch order sent to the unit. */ }
    message passIncident of IncidentReport from calls to centre;
    message deliverOrder of DispatchOrder from centre to unit;
  }
  part dispatchSystems : DispatchSystems { doc /* The systems. */ }

  part def OperationalExchanges {
    doc /* Exchanges between the performers. */
    part caller : Caller { doc /* A caller. */ }
    part dispatcher : Dispatcher { doc /* A dispatcher. */ }
    part responder : ResponderUnit { doc /* A responder unit. */ }
    connect caller to dispatcher;
    connect dispatcher to responder;
    #OperationalExchange flow callReport of IncidentReport from caller to dispatcher { doc /* The caller's report. */ }
    #OperationalExchange flow orderFlow of DispatchOrder from dispatcher to responder { doc /* The dispatch order. */ }
    message reportEmergency of IncidentReport from caller to dispatcher;
    message sendDispatchOrder of DispatchOrder from dispatcher to responder;
  }
  part operationalExchanges : OperationalExchanges { doc /* The exchanges. */ }

  // ---- system functions ----
  #SystemFunction action def AnswerCall { doc /* Answer an incoming call. */ }
  #SystemFunction action def RecordIncident { doc /* Record the incident report. */ }
  #SystemFunction action def RequestLocation { doc /* Ask the caller for a location. */ }
  #SystemFunction action def SelectUnit { doc /* Choose a responder unit. */ }
  #SystemFunction action def SendOrder { doc /* Send the dispatch order. */ }
  #SystemFunction action def ReceiveOrder { doc /* Receive a dispatch order in the responder unit. */ }
  flow locationFlow of IncidentReport from RequestLocation to RecordIncident;
  flow deliveredFlow of DispatchOrder from SendOrder to ReceiveOrder;
  allocate ReceiveOrder to ResponderUnit;
  allocate ReceiveOrder to RespondToOrder::receiveOrder;
  flow answeredFlow of IncidentReport from AnswerCall to RecordIncident;
  flow recordedFlow of IncidentReport from RecordIncident to SelectUnit;
  flow selectedFlow of DispatchOrder from SelectUnit to SendOrder;
  allocate AnswerCall to CallSystem;
  allocate RecordIncident to CallSystem;
  allocate RequestLocation to CallSystem;
  allocate SelectUnit to DispatchCentre;
  allocate SendOrder to DispatchCentre;
  allocate AnswerCall to HandleCall::answerCall;
  allocate RecordIncident to HandleCall::recordIncident;
  allocate RequestLocation to HandleCall::requestLocation;
  allocate SelectUnit to HandleCall::selectUnit;
  allocate SendOrder to HandleCall::sendOrder;

  part def RadioNetwork {
    doc /* The radio link between the dispatch console and a responder unit. */
    part centre : DispatchCentre { doc /* The dispatch centre. */ }
    part unit : ResponderUnit { doc /* A responder unit. */ }
    interface radioLink connect centre.console.radio to unit.radio;
  }

  // ---- fleet and kinds ----
  part def ResponderFleet {
    doc /* All responder units and the ambulances among them. */
    part responderUnits : ResponderUnit [0..*] { doc /* Every responder unit. */ }
    part ambulances : Ambulance [0..*] :> responderUnits { doc /* The ambulances, a subset of all units. */ }
  }
  part def ResponseConfiguration {
    doc /* A configuration of the responder unit sent to an incident, with its alternative kinds. */
    variation part responder : ResponderUnit {
      doc /* The alternative kinds of responder unit. */
      variant part ambulanceKind : Ambulance;
      variant part fireEngineKind : FireEngine;
      variant part policeCarKind : PoliceCar;
    }
  }
  part responseExample : ResponseConfiguration { doc /* Example configuration that picks one kind. */ part :>> responder = responder::ambulanceKind; }

  occurrence def Incident {
    doc /* One emergency incident over time. */
    timeslice dispatchPhase;
    snapshot dispatchMoment;
  }

  // ---- requirement ----
  concern def ResponseTimeConcern { doc /* Callers need help to arrive quickly once they have called. */ }
  requirement <'REQ-DISP-1'> DispatchTime {
    doc /* The dispatch centre shall dispatch a responder unit within 90 seconds after the call is answered. Rationale: the 90 s limit is stated by the stakeholder; it is given, not an estimate. */
    attribute dispatchTimeSeconds : Real;
    attribute callerLocationKnown : Boolean;
    require constraint dispatchWithinLimit { dispatchTimeSeconds <= DispatchTiming::dispatchLimitSeconds }
    assume constraint callHasLocation { callerLocationKnown }
    stakeholder callerStakeholder ::> operationalExchanges.caller;
    stakeholder dispatcherStakeholder ::> psap.dispatcher;
    frame concern responseTime : ResponseTimeConcern;
  }
  satisfy DispatchTime by DispatchCentre;
  dependency DispatchTimeSupportsDispatching from DispatchTime to Dispatching;

  comment /* StdV-1 is intentionally left empty: no standard is named by the source. */

  part def Ambulance_copy :> ResponderUnit {
    doc /* Responder unit that treats and carries patients. */
    part medicalKit : MedicalKit { doc /* Kit carried on board. */ }
  }
}

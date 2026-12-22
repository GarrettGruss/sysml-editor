package EmergencyDispatch {
  private import DoDAF::*;
  private import ScalarValues::*;
  private import ISQ::TimeValue;
  private import SI::s;
  private import EmergencyDispatch::Exchanges::caller;
  private import EmergencyDispatch::Exchanges::dispatcher;
  doc /* Emergency dispatch: answers 911 calls and sends responders to incidents. */
  @ArchitectureDescription { purpose = "Describe how 911 calls are answered and responders dispatched"; scope = "One emergency dispatch centre"; dateModified = "2026-12-19"; }

  comment /* StdV-1 is intentionally left empty: the input names no standard. */

  // ---- Capabilities (CV-1, CV-2)
  #Capability part def EmergencyResponse {
    doc /* Respond to emergencies reported by 911 calls. */
    @Vision { text = "Every reported emergency gets a responder quickly"; }
  }
  #Capability part def Dispatching :> EmergencyResponse {
    doc /* Send a responder unit to an incident. */
    @Vision { text = "A responder is dispatched within 90 seconds of the call being answered"; }
  }

  // ---- Data
  item def CallData {
    doc /* What the caller says and the call line information. */
    attribute callerNumber : String;
  }
  item def IncidentReport {
    doc /* The record of an incident taken from a call. */
    attribute location : String;
    attribute locationKnown : Boolean;
    attribute summary : String;
  }
  item def DispatchOrder {
    doc /* The order that sends a responder unit to an incident. */
    attribute unitId : String;
    attribute location : String;
  }
  item def ArrivalSignal { doc /* A responder unit reports that it arrived. */ }
  item def ClearSignal { doc /* A responder unit reports that it is free again. */ }
  item def VoiceTraffic { doc /* Radio voice traffic. */ }

  // ---- Values, constraint and requirement (items 5 and 6)
  attribute maxDispatchTime : TimeValue = 90 [s];

  constraint def DispatchTimeCheck {
    doc /* Checks that the dispatch time stays within the limit. */
    in elapsed : TimeValue;
    in limit : TimeValue;
    elapsed <= limit
  }

  requirement <'REQ-1'> DispatchWithin90s {
    doc /* The dispatch system shall dispatch a responder unit within 90 seconds of the call being answered. Rationale: the maximum time stated for the dispatch. */
    attribute dispatchTime : TimeValue;
    require constraint dispatchInTime { dispatchTime <= maxDispatchTime }
    assume constraint callHasLocation { true }
    stakeholder callerStakeholder ::> caller;
    stakeholder dispatcherStakeholder ::> dispatcher;
    frame concern responseSpeed;
  }

  // ---- Operational activity (item 1)
  #OperationalActivity action def HandleCall {
    doc /* Handle one 911 call from answer to dispatch order. */
    in item incidentReport : IncidentReport;
    out item dispatchOrder : DispatchOrder;
    action answerCall { doc /* Answer the call. */ }
    action recordIncident { doc /* Record the incident report. */ }
    action askLocation { doc /* Ask the caller for the location. */ }
    action selectUnit { doc /* Select a responder unit. */ }
    action issueOrder { doc /* Issue the dispatch order. */ }
    decide locationCheck;
    merge ready;
    first start then answerCall;
    first answerCall then recordIncident;
    first recordIncident then locationCheck;
    first locationCheck if incidentReport.locationKnown then ready;
    first locationCheck if incidentReport.locationKnown == false then askLocation;
    first askLocation then ready;
    first ready then selectUnit;
    first selectUnit then issueOrder;
    first issueOrder then done;
    flow of IncidentReport from recordIncident to selectUnit;
    flow of DispatchOrder from selectUnit to issueOrder;
  }

  // ---- Life cycle (item 2)
  state def ResponderLifeCycle {
    doc /* Life cycle of a responder unit. */
    entry; then available;
    state available {
      doc /* Ready for an order. */
      entry action markReady;
      do action awaitOrder;
      exit action leaveStation;
    }
    state enRoute { doc /* Driving to the incident. */ }
    state onScene { doc /* At the incident. */ }
    transition toEnRoute first available accept dispatchReceived : DispatchOrder then enRoute;
    transition toScene first enRoute accept arrived : ArrivalSignal then onScene;
    transition toAvailable first onScene accept cleared : ClearSignal then available;
  }

  // ---- Ports and interface (item 3)
  port def RadioPort { doc /* A radio port. */ }
  interface def RadioLink {
    doc /* A radio link between a console and a responder unit. */
    end consoleEnd : RadioPort;
    end unitEnd : RadioPort;
  }

  // ---- Performers and systems
  #OperationalPerformer part def Caller { doc /* Reports an emergency by calling 911. */ }
  #OperationalPerformer part def Dispatcher {
    doc /* Dispatches responders. */
  }
  #Organization part def Psap {
    doc /* The public safety answering point that takes the 911 calls. */
    part dispatcher : Dispatcher { doc /* A dispatcher at the PSAP. */ }
  }

  #OperationalPerformer #System part def ResponderUnit {
    doc /* A vehicle and crew that respond to incidents. */
    inout port radio : RadioPort { doc /* The unit's radio. */ }
    exhibit state lifecycle : ResponderLifeCycle;
  }
  part def Ambulance :> ResponderUnit { doc /* An ambulance. */ }
  part def FireEngine :> ResponderUnit { doc /* A fire engine. */ }
  part def PoliceCar :> ResponderUnit { doc /* A police car. */ }

  variation part def ResponderKind :> ResponderUnit {
    doc /* The alternative kinds of responder unit. */
    variant part ambulance : Ambulance;
    variant part fireEngine : FireEngine;
    variant part policeCar : PoliceCar;
  }
  part def ResponseConfiguration {
    doc /* A configuration that picks one kind of responder unit. */
    part primaryResponder : ResponderKind;
  }
  part exampleConfiguration : ResponseConfiguration { doc /* An example configuration. */ part :>> primaryResponder = primaryResponder::ambulance; }

  part def Crew { doc /* The people on a responder unit. */ }
  part def Fleet {
    doc /* All responder units. */
    part responders : ResponderUnit [0..*] { doc /* Every responder unit. */ }
    part ambulances : Ambulance [0..*] :> responders { doc /* The ambulances. */ }
    part unitAlpha : Ambulance {
      doc /* Ambulance alpha. */
      part crew : Crew { doc /* The crew on board. */ }
    }
    part unitAlpha_copy : Ambulance {
      doc /* Ambulance alpha. */
      part crew : Crew { doc /* The crew on board. */ }
    }
  }

  #System part def CallSystem { doc /* Receives and records 911 calls. */ }
  #System part def CallerPhone { doc /* The phone a caller uses to reach 911. */ }
  #System part def DispatchConsole { doc /* The dispatcher's console. */ inout port radio : RadioPort { doc /* The console's radio. */ } }
  part def IncidentQueue { doc /* Internal queue of open incidents. */ }
  #System part def DispatchCentre {
    doc /* The dispatch centre. */
    part console : DispatchConsole { doc /* The console in the centre. */ }
    private part queue : IncidentQueue { doc /* Incidents waiting for a unit. */ }
    inout port outsideRadio : RadioPort {
      doc /* The centre's radio to the outside. */
    }
    bind console.radio = outsideRadio;
  }

  // ---- Exchanges (operational and system views)
  part def Exchanges {
    doc /* Exchanges between the operational performers. */
    part caller : Caller { doc /* A caller. */ }
    part dispatcher : Dispatcher { doc /* The dispatcher. */ }
    part responder : ResponderUnit { doc /* A responder unit. */ }
    connect caller to dispatcher;
    connect dispatcher to responder;
    #OperationalExchange flow callData of CallData from caller to dispatcher { doc /* The call. */ }
    #OperationalExchange flow orderFlow of DispatchOrder from dispatcher to responder { doc /* The dispatch order. */ }
    message reportEmergency of CallData from caller to dispatcher;
    message sendOrder of DispatchOrder from dispatcher to responder;
  }
  part exchanges : Exchanges { doc /* The operational exchanges. */ }

  #System part def DispatchSystem {
    doc /* The emergency dispatch system: call handling, dispatch and responder radio. */
    part phone : CallerPhone { doc /* The caller's phone. */ }
    part callSystem : CallSystem { doc /* Call intake. */ }
    part centre : DispatchCentre { doc /* The dispatch centre. */ }
    part responder : ResponderUnit { doc /* A responder unit. */ }
    connect phone to callSystem;
    connect callSystem to centre;
    connect centre to responder;
    flow callFlow of CallData from phone to callSystem { doc /* The call. */ }
    flow incidentFlow of IncidentReport from callSystem to centre { doc /* The incident report. */ }
    flow orderFlow of DispatchOrder from centre to responder { doc /* The dispatch order. */ }
    message placeCall of CallData from phone to callSystem;
    message passIncident of IncidentReport from callSystem to centre;
    message transmitOrder of DispatchOrder from centre to responder;
    interface centre.console.radio to responder.radio;
  }
  part dispatchSystem : DispatchSystem { doc /* The dispatch system. */ }

  // ---- System functions and allocations
  #SystemFunction action def PlaceCall { doc /* Place a 911 call. */ }
  #SystemFunction action def ReceiveOrder { doc /* Receive the dispatch order. */ }
  #SystemFunction action def AnswerCall { doc /* Answer a 911 call. */ }
  #SystemFunction action def RecordIncident { doc /* Record the incident report. */ }
  #SystemFunction action def SelectUnit { doc /* Select a responder unit. */ }
  #SystemFunction action def IssueOrder { doc /* Send the dispatch order. */ }
  flow callPlaced of CallData from PlaceCall to AnswerCall;
  flow orderToUnit of DispatchOrder from IssueOrder to ReceiveOrder;
  flow callToRecord of CallData from AnswerCall to RecordIncident;
  flow reportToSelect of IncidentReport from RecordIncident to SelectUnit;
  flow selectToOrder of DispatchOrder from SelectUnit to IssueOrder;
  allocate PlaceCall to CallerPhone;
  allocate ReceiveOrder to ResponderUnit;
  allocate AnswerCall to CallSystem;
  allocate RecordIncident to CallSystem;
  allocate SelectUnit to DispatchCentre;
  allocate IssueOrder to DispatchCentre;
  allocate AnswerCall to HandleCall.answerCall;
  allocate PlaceCall to HandleCall.answerCall;
  allocate ReceiveOrder to HandleCall.issueOrder;
  allocate RecordIncident to HandleCall.recordIncident;
  allocate SelectUnit to HandleCall.selectUnit;
  allocate IssueOrder to HandleCall.issueOrder;
  allocate Dispatcher to DispatchCentre;

  satisfy DispatchWithin90s by DispatchSystem;
  dependency from DispatchWithin90s to Dispatching;
  item def Incident {
    doc /* An emergency incident over time. */
    timeslice dispatchPhase {
      doc /* The dispatch phase of the incident. */
    }
    snapshot dispatchMoment {
      doc /* The moment the dispatch order is issued. */
    }
  }
}

package RuleCheck {
  doc /* A package with one deliberate rule break. */
  part def Unit { doc /* A unit. */ }
  part units : Unit [5..2];
}

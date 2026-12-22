package EmergencyDispatch {
  private import DoDAF::*;
  private import ScalarValues::*;
  private import ISQ::*;
  private import SI::*;
  private import RequirementDerivation::*;
  doc /* Emergency dispatch system: takes 911 calls and sends responders to incidents. */
  @ArchitectureDescription { purpose = "Describe how 911 calls become dispatched responders"; scope = "One emergency dispatch centre and its responder units"; dateModified = "2026-12-21"; }

  // ---------- data ----------
  item def IncidentReport {
    doc /* What is known about an incident after the call is answered. */
    attribute severity : Integer;
    attribute locationKnown : Boolean;
    attribute location : String;
  }
  item def DispatchOrder {
    doc /* The order that sends one responder unit to an incident. */
    attribute unitId : String;
    attribute location : String;
  }
  item def ArrivalReport {
    doc /* A responder unit reports that it reached the scene. */
    attribute unitId : String;
  }
  item def ClearanceReport {
    doc /* A responder unit reports that it left the scene. */
    attribute unitId : String;
  }

  // ---------- capabilities (CV-1, CV-2) ----------
  #Capability part def EmergencyResponse {
    doc /* Respond to emergencies reported by phone. */
    @Vision { text = "Every emergency call leads to a responder on the way"; }
  }
  #Capability part def CallHandling :> EmergencyResponse {
    doc /* Answer a 911 call and capture the incident. */
    @Vision { text = "Every call is answered and its incident captured"; }
  }
  #Capability part def Dispatching :> EmergencyResponse {
    doc /* Choose and send a responder unit. */
    @Vision { text = "A responder is dispatched within 90 seconds of the call being answered"; }
  }

  // ---------- ports and interface ----------
  port def RadioPort { doc /* A radio connection point for voice and data. */ }
  interface def RadioLink {
    doc /* A radio link between two radio ports. */
    end radioA : RadioPort;
    end radioB : RadioPort;
  }

  // ---------- operational performers ----------
  #OperationalPerformer part def Caller { doc /* A member of the public who calls 911. */ }
  #OperationalPerformer part def Dispatcher { doc /* The person who dispatches responder units. */ }
  #OperationalPerformer #System part def ResponderUnit {
    doc /* A vehicle and crew that responds to an incident. */
    exhibit state lifeCycle : ResponderLifeCycle;
    inout port radio : RadioPort {
      doc /* The unit's radio. */
    }
  }
  part def Ambulance :> ResponderUnit {
    doc /* A responder unit that carries patients. */
    part stretcher : Stretcher { doc /* The patient stretcher. */ }
  }
  part def Stretcher { doc /* A stretcher for one patient. */ }
  part def FireEngine :> ResponderUnit { doc /* A responder unit that fights fires. */ }
  part def PoliceCar :> ResponderUnit { doc /* A responder unit that carries police officers. */ }

  #Organization part def Psap {
    doc /* The public safety answering point that employs the dispatchers. */
    part dispatcher : Dispatcher { doc /* A dispatcher of the answering point. */ }
  }

  // ---------- life cycle of a responder unit ----------
  state def ResponderLifeCycle {
    doc /* States of a responder unit from ready to on scene. */
    entry; then available;
    state available { doc /* Ready for a dispatch order. */ }
    state enRoute {
      doc /* Travelling to the incident. */
      entry action noteDeparture { doc /* Record the departure time. */ }
      do action trackRoute { doc /* Report the position while travelling. */ }
      exit action noteArrivalTime { doc /* Record the arrival time. */ }
    }
    state onScene { doc /* At the incident. */ }
    transition receiveOrder first available accept order : DispatchOrder then enRoute;
    transition arrive first enRoute accept arrival : ArrivalReport then onScene;
    transition clear first onScene accept clearance : ClearanceReport then available;
  }

  // ---------- activity (item 1) ----------
  #OperationalActivity action def HandleEmergencyCall {
    doc /* Handle one 911 call from answer to dispatch order. */
    in item incidentReport : IncidentReport;
    out item dispatchOrder : DispatchOrder;
    action answerCall { doc /* Answer the call. */ }
    action assessIncident { doc /* Assess the incident and its severity. */ }
    action dispatchPriority { doc /* Dispatch the nearest unit at once. */ }
    action dispatchRoutine { doc /* Dispatch a unit in the normal order. */ }
    decide chooseUrgency;
    first start then answerCall;
    first answerCall then assessIncident;
    first assessIncident then chooseUrgency;
    succession toPriority first chooseUrgency if incidentReport.severity > 2 then dispatchPriority;
    succession toRoutine first chooseUrgency if incidentReport.severity <= 2 then dispatchRoutine;
    first dispatchPriority then done;
    first dispatchRoutine then done;
  }

  #OperationalActivity action def RespondToOrder {
    doc /* A responder unit carries out a dispatch order. */
    action driveToScene { doc /* Travel to the incident. */ }
    action workScene { doc /* Handle the incident on scene. */ }
    first driveToScene then workScene;
  }

  // ---------- systems ----------
  #System part def CallTakingSystem { doc /* Receives 911 calls and records the incident. */ }
  part def DispatchConsole {
    doc /* The console a dispatcher works at. */
    inout port radio : RadioPort;
  }
  part def CallQueue { doc /* Incidents waiting for dispatch. */ }
  #System part def DispatchCentre {
    doc /* Assesses incidents and assigns responder units. */
    inout port outsideRadio : RadioPort;
    part console : DispatchConsole { doc /* The dispatcher's console. */ }
    private part callQueue : CallQueue { doc /* The queue of waiting incidents. */ }
    bind console.radio = outsideRadio;
  }
  part def Systems {
    doc /* The systems and their interfaces. */
    part callTaking : CallTakingSystem { doc /* Call intake. */ }
    part centre : DispatchCentre { doc /* Dispatch centre. */ }
    part responder : ResponderUnit { doc /* A responder unit as a system. */ }
    connect callTaking to centre;
    connect centre to responder;
    flow orderFlow of DispatchOrder from centre to responder { doc /* The dispatch order passes to the unit. */ }
    message issueOrder of DispatchOrder from centre to responder;
    flow incidentFlow of IncidentReport from callTaking to centre { doc /* The incident passes to dispatch. */ }
    message forwardIncident of IncidentReport from callTaking to centre;
  }
  part systems : Systems { doc /* The systems. */ }

  part def Operations {
    doc /* The operational exchanges. */
    part caller : Caller { doc /* A caller. */ }
    part dispatcher : Dispatcher { doc /* A dispatcher. */ }
    part unit : ResponderUnit { doc /* A responder unit. */ }
    connect caller to dispatcher;
    #OperationalExchange flow callData of IncidentReport from caller to dispatcher { doc /* The caller reports the incident. */ }
    #OperationalExchange flow orderData of DispatchOrder from dispatcher to unit { doc /* The dispatcher sends the order. */ }
    message reportEmergency of IncidentReport from caller to dispatcher;
    message sendOrder of DispatchOrder from dispatcher to unit;
  }
  part operations : Operations { doc /* The operational exchanges. */ }

  // ---------- radio network and fleet (item 3) ----------
  part def RadioNetwork {
    doc /* The dispatch centre and a responder unit, joined by radio. */
    part centre : DispatchCentre { doc /* The dispatch centre. */ }
    part unit : ResponderUnit { doc /* A responder unit. */ }
    interface centre.console.radio to unit.radio {
      doc /* Radio link between the dispatch console and the responder unit. */
    }
  }
  part def Fleet {
    doc /* All responder units of the service. */
    part responderUnits : ResponderUnit[*] { doc /* Every responder unit. */ }
    part ambulances : Ambulance[*] :> responderUnits { doc /* The ambulances. */ }
  }

  // ---------- system functions (SV-4) ----------
  #SystemFunction action def AnswerCall { doc /* Answer a call. */ }
  #SystemFunction action def AssessIncident { doc /* Assess an incident. */ }
  #SystemFunction action def AssignUnit { doc /* Assign a responder unit. */ }
  #SystemFunction action def ExecuteOrder { doc /* Carry out a dispatch order. */ }
  flow answeredFlow of IncidentReport from AnswerCall to AssessIncident;
  flow assessedFlow of IncidentReport from AssessIncident to AssignUnit;
  flow orderedFlow of DispatchOrder from AssignUnit to ExecuteOrder;
  allocate ExecuteOrder to ResponderUnit;
  allocate ExecuteOrder to RespondToOrder::driveToScene;
  allocate ExecuteOrder to RespondToOrder::workScene;
  allocate AnswerCall to CallTakingSystem;
  allocate AssessIncident to DispatchCentre;
  allocate AssignUnit to DispatchCentre;
  allocate AnswerCall to HandleEmergencyCall::answerCall;
  allocate AssessIncident to HandleEmergencyCall::assessIncident;
  allocate AssignUnit to HandleEmergencyCall::dispatchPriority;
  allocate AssignUnit to HandleEmergencyCall::dispatchRoutine;

  comment /* StdV-1 is intentionally left empty: the input names no standard. */

  // ---------- timing value and check (item 5) ----------
  attribute maxDispatchTime : DurationValue = 90 [s];
  constraint def DispatchTimeCheck {
    doc /* The elapsed time from call answer to dispatch is within the limit. */
    in attribute elapsed : DurationValue;
    elapsed <= maxDispatchTime
  }
  constraint dispatchTimeCheck : DispatchTimeCheck;

  // ---------- requirements ----------
  package Requirements {
    private import EmergencyDispatch::Operations::caller;
    private import EmergencyDispatch::Operations::dispatcher;
    doc /* Requirements of the dispatch system. */
    requirement <'REQ-1'> DispatchWithin90s {
      doc /* The dispatch system shall dispatch a responder unit within 90 s after the call is answered.
        Rationale: given by the stakeholder input. */
      require constraint dispatchTimeLimit { dispatchTimeCheck.elapsed <= maxDispatchTime }
      assume constraint callHasLocation { true }
      stakeholder callerRole ::> caller;
      stakeholder dispatcherRole ::> dispatcher;
      frame concern timelyHelp;
    }
    requirement <'REQ-2'> AssessWithin60s {
      doc /* The dispatch system shall complete the incident assessment within 60 s (TBR) after the call is answered.
        Rationale: best estimate of 2/3 of the 90 s budget; confirm with call-taking timing data. */
    }
    requirement <'REQ-3'> OrderWithin30s {
      doc /* The dispatch system shall issue the dispatch order within 30 s (TBR) after the assessment is complete.
        Rationale: best estimate of the remaining 1/3 of the 90 s budget; confirm by trial. */
    }
  }
  satisfy Requirements::DispatchWithin90s by DispatchCentre;
  satisfy Requirements::AssessWithin60s by DispatchCentre;
  satisfy Requirements::OrderWithin30s by DispatchCentre;
  #derivation connection {
    end #original ::> Requirements::DispatchWithin90s;
    end #derive ::> Requirements::AssessWithin60s;
    end #derive ::> Requirements::OrderWithin30s;
  }

  // ---------- use cases (item 7) ----------
  part def Deployment {
    doc /* A deployment of one responder unit of a chosen kind. */
    variation part responderKind : ResponderUnit {
      variant part ambulance : Ambulance;
      variant part fireEngine : FireEngine;
      variant part policeCar : PoliceCar;
    }
  }
  item def Incident {
    doc /* An emergency that needs a response. */
    timeslice dispatchPhase {
      doc /* The phase of the incident in which a responder is dispatched. */
    }
    snapshot dispatchMoment {
      doc /* The moment the dispatch order is issued. */
    }
  }
  part exampleDeployment : Deployment {
    doc /* Example configuration: one deployment that uses an ambulance. */
    part :>> responderKind = responderKind::ambulance;
  }
  part def Ambulance_copy :> ResponderUnit {
    doc /* A responder unit that carries patients. */
    part stretcher : Stretcher { doc /* The patient stretcher. */ }
  }
}

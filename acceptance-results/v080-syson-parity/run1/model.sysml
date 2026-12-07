package Model {
    private import DoDAF::*;
    private import Model::Requirements::DispatchWithinLimit;
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents. A responder must be dispatched within 90 seconds of the call being answered.
     */
    @ArchitectureDescription { purpose = "Describe the emergency dispatch architecture so that a responder is dispatched within 90 seconds of call answer."; scope = "911 call handling, dispatch and responder units."; dateModified = "2026-12-07"; }
    package Common {
     private import ScalarValues::Integer;
     private import ScalarValues::String;
     private import ScalarValues::Boolean;
     item def IncidentReport {
      doc /*
       * The record of an emergency created from a 911 call: what happened, where, and how urgent it is.
       */
      attribute location : String {
       doc /* Where the incident is. */
      }
      attribute urgent : Boolean {
       doc /* True when life is at risk. */
      }
     }
     item def DispatchOrder {
      doc /* The order that tells a responder unit to go to an incident. */
      attribute destination : String {
       doc /* Where the responder unit must go. */
      }
     }
     item def EmergencyCall {
      doc /* A 911 voice call from a caller. */
      attribute callerNumber : String {
       doc /* The telephone number of the caller. */
      }
     }
     port def RadioPort {
      doc /* A radio port that carries voice and dispatch traffic. */
     }
     attribute dispatchTimeLimit : Integer = 90 {
      doc /*
       * The dispatch-time limit in seconds, counted from the call being answered.
       */
     }
     item def ArrivalSignal {
      doc /* The responder unit's report that it has arrived at the incident. */
     }
     item def ClearSignal {
      doc /* The responder unit's report that it has finished and is free again. */
     }
     item def Incident {
      doc /* An emergency event that needs a response. */
      timeslice dispatchPhase {
       doc /* The dispatch phase of the incident, from call answer to dispatch order. */
      }
      snapshot dispatchMoment {
       doc /* The moment the dispatch order is sent. */
      }
     }
     attribute dispatchTime : Integer {
      doc /* The measured time in seconds from call answer to dispatch order. */
     }
     attribute callHasLocation : Boolean {
      doc /* True when the answered call has a known caller location. */
     }
    }
    package Systems {
     private import Model::Common::RadioPort;
     private import Model::Common::EmergencyCall;
     private import Model::Common::DispatchOrder;
     private import Model::Common::IncidentReport;
     private import Model::Behavior::ResponderLifecycle;
     #System part def EmergencySystem {
      doc /*
       * The emergency dispatch system as a whole: takes 911 calls and sends responders to incidents.
       */
     }
     #System part def CallHandlingSystem :> EmergencySystem {
      doc /* Answers 911 calls and produces the incident report. */
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /* Selects a responder unit for an incident and sends the dispatch order. */
      private part routingEngine {
       doc /* Internal part that picks the nearest available responder unit. */
      }
     }
     #System part def DispatchConsole {
      doc /* The dispatcher's workstation with a radio to talk to responder units. */
      inout port radio : RadioPort {
       doc /* The console radio that sends dispatch orders to responder units. */
      }
     }
     #System #OperationalPerformer part def ResponderUnit {
      doc /* A vehicle and crew that can be sent to an incident. */
      in port radio : RadioPort {
       doc /* The responder unit radio that receives dispatch orders. */
      }
      exhibit state lifecycle : ResponderLifecycle {
       doc /* The responder unit exhibits this life cycle. */
      }
     }
     #OperationalPerformer part def Dispatcher {
      doc /* The person who assigns responder units to incidents. */
     }
     #OperationalPerformer part def Caller {
      doc /* The member of the public who reports an emergency. */
     }
     #Organization part def DispatchCentre {
      doc /* The dispatch centre that employs dispatchers and houses the consoles. */
      out port outsideRadio : RadioPort {
       doc /* The radio port of the dispatch centre towards the outside. */
      }
      part console : DispatchConsole {
       doc /* The dispatch console in the centre. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher on duty in the centre. */
      }
      bind console.Model.Systems.DispatchConsole.radio = outsideRadio;
     }
     part def Ambulance :> ResponderUnit {
      doc /* A responder unit that carries medical crew and equipment. */
     }
     part def FireEngine :> ResponderUnit {
      doc /* A responder unit that carries firefighters and water. */
     }
     part def PoliceCar :> ResponderUnit {
      doc /* A responder unit that carries police officers. */
     }
     part def DispatchArchitecture {
      doc /*
       * Container that owns the systems and the connections, flows and messages between them.
       */
      part callHandling : CallHandlingSystem {
       doc /* The call-handling system in the architecture. */
      }
      part dispatchSystem : DispatchSystem {
       doc /* The dispatch system in the architecture. */
      }
      part dispatchCentre : DispatchCentre {
       doc /* The dispatch centre in the architecture. */
      }
      part caller : Caller {
       doc /* The caller who reports an emergency. */
      }
      part responderUnits : ResponderUnit[*] {
       doc /* All responder units available to the dispatch system. */
      }
      part ambulances : Ambulance[*] :> responderUnits {
       doc /* The ambulances, a subset of all responder units. */
      }
      interface Model.Systems.DispatchCentre.console.Model.Systems.DispatchConsole.radio to responderUnits.Model.Systems.ResponderUnit.radio;
      connect callHandling to dispatchSystem;
      connect dispatchSystem to responderUnits;
      connect caller to callHandling;
      part dispatcher : Dispatcher {
       doc /* The dispatcher who assigns responder units. */
      }
      #OperationalExchange flow callFlow of EmergencyCall from caller to dispatcher {
       doc /* The caller's 911 call reaches the dispatcher. */
      }
      #OperationalExchange flow orderFlow of DispatchOrder from dispatcher to responderUnits {
       doc /* The dispatcher sends the dispatch order to the responder units. */
      }
      flow incidentReportFlow of IncidentReport from callHandling to dispatchSystem {
       doc /* The incident report passes from call handling to dispatch. */
      }
      flow dispatchOrderFlow of DispatchOrder from dispatchSystem to responderUnits {
       doc /* The dispatch order passes from the dispatch system to responder units. */
      }
      message callMsg of EmergencyCall from caller to dispatcher;
      then message incidentReportMsg of IncidentReport from callHandling to dispatchSystem;
      then message dispatchOrderMsg of DispatchOrder from dispatchSystem to responderUnits;
     }
     part def ResponderConfiguration {
      doc /*
       * A configuration of the dispatch system that picks one kind of responder unit.
       */
      variation part responderKind : ResponderUnit {
       variant part ambulanceKind : Ambulance;
       variant part fireEngineKind : FireEngine;
       variant part policeCarKind : PoliceCar;
      }
     }
     part ambulanceConfiguration : ResponderConfiguration {
      doc /* Example configuration that picks the ambulance as the responder unit. */
      part :>> responderKind = responderKind::ambulanceKind;
     }
     #System #OperationalPerformer part def ResponderUnit_copy {
      doc /* A vehicle and crew that can be sent to an incident. */
      in port radio : RadioPort {
       doc /* The responder unit radio that receives dispatch orders. */
      }
      exhibit state lifecycle : ResponderLifecycle {
       doc /* The responder unit exhibits this life cycle. */
      }
     }
     #Capability part def EmergencyResponseCapability {
      @Vision { text = "Dispatch a responder within 90 seconds of a 911 call being answered."; }
      doc /* The capability to take 911 calls and send responders to incidents. */
     }
     #Capability part def CallIntakeCapability :> EmergencyResponseCapability {
      @Vision { text = "Answer 911 calls and record the incident."; }
      doc /* The capability to answer calls and record incidents. */
     }
     #Capability part def ResponderDispatchCapability :> EmergencyResponseCapability {
      @Vision { text = "Send a responder unit to an incident within the dispatch-time limit."; }
      doc /* The capability to select and send responder units. */
     }
    }
    package Behavior {
     private import Model::Common::IncidentReport;
     private import Model::Common::DispatchOrder;
     private import Model::Systems::CallHandlingSystem;
     private import Model::Systems::DispatchSystem;
     private import Model::Common::EmergencyCall;
     private import Model::Systems::ResponderUnit;
     #OperationalActivity action def HandleCall {
      first start;
      doc /*
       * Handle a 911 call from answer to dispatch order: answer, record the incident, check urgency and dispatch a responder.
       */
      in item incidentReport : IncidentReport {
       doc /* The incident report that comes into the activity. */
      }
      out item dispatchOrder : DispatchOrder {
       doc /* The dispatch order that goes out of the activity. */
      }
      action answerCall {
       doc /* Answer the 911 call. */
      }
      first start then answerCall;
      action recordIncident {
       doc /* Record the incident and its location. */
      }
      first answerCall then recordIncident;
      action reviewIncident {
       doc /* Review a non-urgent incident before dispatch. */
      }
      action dispatchResponder {
       doc /* Select a responder unit and send the dispatch order. */
      }
      first dispatchResponder then done;
      first reviewIncident then dispatchResponder;
      decide urgencyCheck;
      first recordIncident then urgencyCheck;
      first urgencyCheck if incidentReport.urgent then dispatchResponder;
      first urgencyCheck if incidentReport.urgent == false then reviewIncident;
     }
     state def ResponderLifecycle {
      entry;
      then available;
      doc /* Life cycle of a responder unit: available, en route and on scene. */
      state available {
       doc /* The unit is free and waiting for a dispatch order. */
      }
      state enRoute {
       doc /* The unit is travelling to the incident. */
      }
      transition first available accept DispatchOrder then enRoute;
      state onScene {
       entry action announceArrival;
       do action provideAid;
       exit action reportClear;
       doc /* The unit is at the incident and working. */
      }
      transition first onScene accept ClearSignal then available;
      transition first enRoute accept ArrivalSignal then onScene;
     }
     #SystemFunction action def ReceiveEmergencyCall {
      doc /* System function: answer an incoming 911 call. */
     }
     #SystemFunction action def RecordIncidentData {
      doc /* System function: record the incident report from the call. */
     }
     #SystemFunction action def SelectResponderUnit {
      doc /* System function: choose the responder unit for the incident. */
     }
     #SystemFunction action def SendDispatchOrder {
      doc /* System function: send the dispatch order to the responder unit. */
     }
     allocate ReceiveEmergencyCall to CallHandlingSystem;
     allocate RecordIncidentData to CallHandlingSystem;
     allocate SelectResponderUnit to DispatchSystem;
     allocate SendDispatchOrder to DispatchSystem;
     allocate ReceiveEmergencyCall to HandleCall.answerCall;
     allocate RecordIncidentData to HandleCall.recordIncident;
     allocate SelectResponderUnit to HandleCall.dispatchResponder;
     allocate SendDispatchOrder to HandleCall.dispatchResponder;
     flow callToRecord of EmergencyCall from ReceiveEmergencyCall to RecordIncidentData;
     flow recordToSelect of IncidentReport from RecordIncidentData to SelectResponderUnit;
     flow selectToSend of DispatchOrder from SelectResponderUnit to SendDispatchOrder;
     #SystemFunction action def ReceiveDispatchOrder {
      doc /*
       * System function: the responder unit receives the dispatch order on its radio.
       */
     }
     allocate ReceiveDispatchOrder to ResponderUnit;
     flow sendToReceive of DispatchOrder from SendDispatchOrder to ReceiveDispatchOrder;
     #OperationalActivity action def RespondToDispatch {
      doc /* Responder unit receives the dispatch order and travels to the incident. */
      action acceptOrder {
       doc /* Receive and accept the dispatch order. */
      }
      action travelToScene {
       doc /* Travel to the incident location. */
      }
      first acceptOrder then travelToScene;
     }
     allocate ReceiveDispatchOrder to RespondToDispatch.acceptOrder;
    }
    package Requirements {
     private import Model::Systems::DispatchArchitecture::caller;
     private import Model::Systems::DispatchArchitecture::dispatcher;
     requirement <'REQ-1'> DispatchWithinLimit {
      doc /*
       * A responder shall be dispatched within 90 seconds of the call being answered.
       */
      require constraint dispatchTimeCheck { Model::Common::dispatchTime < Model::Common::dispatchTimeLimit }
      assume constraint callHasLocationAssumption { Model::Common::callHasLocation }
      stakeholder callerStakeholder ::> caller;
      stakeholder dispatcherStakeholder ::> dispatcher;
      frame concern responseSpeed;
     }
    }
    package RuleCheck {
     private import Model::Systems::ResponderUnit;
     part def Probe {
      doc /* Deliberately broken rule check. */
      part badUnits : ResponderUnit[5..2] {
       doc /* Lower bound is above the upper bound on purpose. */
      }
     }
    }
    satisfy DispatchWithinLimit by Systems.DispatchSystem;
}

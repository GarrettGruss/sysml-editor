package Model {
    private import DoDAF::*;
    doc /*
     * Emergency dispatch architecture: takes 911 calls and sends responders to incidents. A responder must be dispatched within 90 seconds of the call being answered.
     */
    @ArchitectureDescription { purpose = "Describe how 911 calls are taken and responders are dispatched within 90 seconds of the call being answered."; scope = "Emergency dispatch system: call handling, dispatch and responder units."; viewpointName = "Emergency Dispatch Architecture"; dateCreated = "2026-12-07"; dateModified = "2026-12-07"; }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     item def EmergencyCall {
      doc /* A 911 call as received from a caller. */
      attribute callerNumber : String {
       doc /* Phone number of the caller. */
      }
     }
     item def IncidentReport {
      doc /* The record of an incident created from an answered call. */
      attribute location : String {
       doc /* Where the incident is. */
      }
      attribute priority : Integer {
       doc /* Urgency of the incident; 3 or higher is an emergency needing a unit now. */
      }
     }
     item def DispatchOrder {
      doc /* An order sent to a responder unit to go to an incident. */
      attribute incidentLocation : String {
       doc /* Where the unit is sent. */
      }
     }
     item def DispatchOrderReceived {
      doc /* Event: a responder unit receives a dispatch order. */
     }
     item def ArrivedAtScene {
      doc /* Event: a responder unit arrives at the incident scene. */
     }
     item def IncidentCleared {
      doc /* Event: the incident has been handled and the unit is released. */
     }
     item def Incident {
      doc /*
       * An emergency incident from the call being answered until the responders are released.
       */
      timeslice dispatchPhase {
       doc /*
        * The dispatch phase of the incident: from the call being answered until a unit is dispatched.
        */
      }
      snapshot dispatchMoment {
       doc /* The moment the dispatch order is sent. */
      }
     }
     port def RadioPort {
      doc /* A two-way radio port. */
     }
    }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every 911 caller gets help on the way quickly."; }
      doc /* Ability to respond to emergencies reported by 911 callers. */
     }
     #Capability part def CallTaking :> EmergencyResponse {
      @Vision { text = "Every 911 call is answered and the incident recorded."; }
      doc /* Ability to answer 911 calls and record the incident. */
     }
     #Capability part def ResponderDispatch :> EmergencyResponse {
      @Vision { text = "A responder is dispatched within 90 seconds of the call being answered."; }
      doc /*
       * Ability to send a responder unit to an incident within 90 seconds of the call being answered.
       */
     }
    }
    package Operations {
     private import Model::Data::EmergencyCall;
     private import Model::Data::DispatchOrder;
     #OperationalPerformer part def Caller {
      doc /* A member of the public who reports an emergency by calling 911. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* The person who takes the call and sends responders. */
     }
     #OperationalPerformer part def EmergencyResponder {
      doc /* The crew of a responder unit who go to the incident. */
     }
     #Organization part def DispatchCentre {
      doc /* The organization that runs the call taking and dispatching. */
      part dispatcher : Dispatcher {
       doc /* The dispatcher who works in the dispatch centre. */
      }
     }
     part def OperationalNodes {
      doc /* Container for the operational performers and the exchanges between them. */
      part caller : Caller {
       doc /* The caller in this scenario. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher in this scenario. */
      }
      part responder : EmergencyResponder {
       doc /* The responder in this scenario. */
      }
      connect caller to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow callReport of EmergencyCall from caller to dispatcher {
       doc /* The caller reports the emergency to the dispatcher. */
      }
      #OperationalExchange flow orderToResponder of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher orders the responder to the incident. */
      }
      message callReportMsg of EmergencyCall from caller to dispatcher;
      then message orderMsg of DispatchOrder from dispatcher to responder;
     }
     part operationalNodes : OperationalNodes {
      doc /* The operational performers of the emergency dispatch operation. */
     }
    }
    package Systems {
     private import Model::Data::RadioPort;
     private import Model::Behavior::ResponderLifecycle;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::EmergencyCall;
     private import Model::Behavior::HandleCall::receiveCall;
     private import Model::Behavior::HandleCall::assessIncident;
     private import Model::Behavior::HandleCall::dispatchUnit;
     private import Model::Behavior::HandleCall::logOnly;
     private import Model::Reqs::DispatchWithinLimit;
     #System part def EmergencySystem {
      doc /*
       * The emergency dispatch system as a whole: takes 911 calls and sends responders to incidents.
       */
     }
     #System part def CallHandlingSystem :> EmergencySystem {
      doc /* Answers 911 calls and records the incident. */
      private part callLogger : CallLogger {
       doc /* Keeps the call records. */
      }
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /*
       * The dispatch centre system: picks a responder unit and sends it the dispatch order by radio.
       */
      part console : DispatchConsole {
       doc /* The dispatcher's console. */
      }
      out port outsideRadio : RadioPort {
       doc /* The radio port of the dispatch centre that faces the outside. */
      }
     }
     #System part def ResponderUnit {
      doc /* A vehicle and crew that can be sent to an incident. */
      in port radio : RadioPort {
       doc /* Radio of the responder unit. */
      }
      exhibit state lifecycle : ResponderLifecycle {
       doc /*
        * The responder unit exhibits its life cycle: available, en route and on scene.
        */
      }
     }
     part def DispatchConsole {
      doc /* The dispatcher's console with its radio. */
      out port radio : RadioPort {
       doc /* Radio of the dispatch console. */
      }
     }
     part def CallLogger {
      doc /* Internal store of call records. */
     }
     part def EmergencyServices {
      doc /*
       * Container for the systems of the emergency dispatch system and the links between them.
       */
      part callSystem : CallHandlingSystem {
       doc /* The call handling system in service. */
      }
      part dispatchSystem : DispatchSystem {
       doc /* The dispatch system in service. */
       connect console.radio to outsideRadio;
      }
      part responderUnits : ResponderUnit[*] {
       doc /* All responder units. */
      }
      part ambulances : Ambulance[*] :> responderUnits {
       doc /* The ambulances, a subset of all responder units. */
      }
      connect callSystem to dispatchSystem;
      connect dispatchSystem.console.radio to responderUnits.radio;
      flow incidentToDispatch of IncidentReport from callSystem to dispatchSystem {
       doc /*
        * The call handling system passes the incident report to the dispatch system.
        */
      }
      flow orderToUnits of DispatchOrder from dispatchSystem to responderUnits {
       doc /* The dispatch system sends the dispatch order to a responder unit. */
      }
      message incidentMsg of IncidentReport from callSystem to dispatchSystem;
      then message unitOrderMsg of DispatchOrder from dispatchSystem to responderUnits;
     }
     part def Ambulance :> ResponderUnit {
      doc /* An ambulance responder unit. */
     }
     part def FireEngine :> ResponderUnit {
      doc /* A fire engine responder unit. */
     }
     part def PoliceCar :> ResponderUnit {
      doc /* A police car responder unit. */
     }
     part emergencyServices : EmergencyServices {
      doc /* The emergency dispatch system of systems in service. */
     }
     #SystemFunction action def AnswerCall {
      doc /* Answer an incoming 911 call. */
     }
     #SystemFunction action def RecordIncident {
      doc /* Record the incident report from the call. */
     }
     #SystemFunction action def AssignResponder {
      doc /* Choose the responder unit to send to the incident. */
     }
     #SystemFunction action def SendDispatchOrder {
      doc /* Send the dispatch order to the responder unit by radio. */
     }
     flow callToRecord of EmergencyCall from AnswerCall to RecordIncident {
      doc /* The answered call goes to recording. */
     }
     flow reportToAssign of IncidentReport from RecordIncident to AssignResponder {
      doc /* The incident report goes to responder assignment. */
     }
     flow assignmentToOrder of DispatchOrder from AssignResponder to SendDispatchOrder {
      doc /* The assignment becomes a dispatch order. */
     }
     allocate AnswerCall to CallHandlingSystem;
     allocate RecordIncident to CallHandlingSystem;
     allocate AssignResponder to DispatchSystem;
     allocate SendDispatchOrder to DispatchSystem;
     allocate AnswerCall to receiveCall;
     allocate RecordIncident to assessIncident;
     allocate AssignResponder to dispatchUnit;
     allocate SendDispatchOrder to dispatchUnit;
     allocate RecordIncident to logOnly;
     part def ResponderConfiguration {
      doc /*
       * A responder unit configuration; the kind of vehicle is the variation point.
       */
      variation part vehicleKind : ResponderUnit {
       variant part ambulance : Ambulance;
       variant part fireEngine : FireEngine;
       variant part policeCar : PoliceCar;
      }
     }
     part exampleConfiguration : ResponderConfiguration {
      doc /* Example configuration that picks the ambulance. */
      part :>> vehicleKind = vehicleKind::ambulance;
     }
     satisfy DispatchWithinLimit by DispatchSystem;
     #System part def ResponderUnit_copy {
      doc /* A vehicle and crew that can be sent to an incident. */
      in port radio : RadioPort {
       doc /* Radio of the responder unit. */
      }
      exhibit state lifecycle : ResponderLifecycle {
       doc /*
        * The responder unit exhibits its life cycle: available, en route and on scene.
        */
      }
     }
     #SystemFunction action def ReceiveDispatchOrder {
      doc /* The responder unit receives the dispatch order by radio. */
     }
     flow orderToUnit of DispatchOrder from SendDispatchOrder to ReceiveDispatchOrder {
      doc /* The dispatch order travels by radio to the responder unit. */
     }
     allocate ReceiveDispatchOrder to ResponderUnit;
     allocate ReceiveDispatchOrder to dispatchUnit;
    }
    package Behavior {
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     #OperationalActivity action def HandleCall {
      first start;
      doc /*
       * Handle a 911 call from answering it to ordering a responder to the incident.
       */
      in item incidentReport : IncidentReport {
       doc /* The incident report that comes into the activity. */
      }
      out item dispatchOrder : DispatchOrder {
       doc /* The dispatch order that goes out of the activity. */
      }
      action receiveCall {
       doc /* Answer the 911 call. */
      }
      first start then receiveCall;
      action assessIncident {
       doc /* Record the location and judge the priority of the incident. */
      }
      first receiveCall then assessIncident;
      decide severityCheck;
      first assessIncident then severityCheck;
      action dispatchUnit {
       doc /* Choose a responder unit and send it the dispatch order. */
      }
      first severityCheck if incidentReport.priority >= 3 then dispatchUnit;
      action logOnly {
       doc /* Keep the report on file without sending a unit. */
      }
      first severityCheck if incidentReport.priority < 3 then logOnly;
      merge joinPaths;
      then done;
      first dispatchUnit then joinPaths;
      first logOnly then joinPaths;
      flow reportToDispatch of IncidentReport from assessIncident to dispatchUnit {
       doc /* The assessed incident report goes to dispatching. */
      }
     }
     state def ResponderLifecycle {
      entry;
      then available;
      doc /*
       * Life cycle of a responder unit: available, en route to an incident and on scene.
       */
      state available {
       doc /* The unit is free and can be dispatched. */
      }
      state enRoute {
       doc /* The unit is travelling to the incident. */
      }
      transition first available accept Model::Data::DispatchOrderReceived then enRoute;
      state onScene {
       entry action reportArrival;
       do action handleIncident;
       exit action reportClear;
       doc /* The unit is at the incident. */
      }
      transition first onScene accept Model::Data::IncidentCleared then available;
      transition first enRoute accept Model::Data::ArrivedAtScene then onScene;
     }
    }
    package Reqs {
     private import ScalarValues::Integer;
     private import ScalarValues::Boolean;
     private import Model::Operations::OperationalNodes::caller;
     private import Model::Operations::OperationalNodes::dispatcher;
     attribute dispatchTimeLimit : Integer = 90 {
      doc /*
       * Time limit in seconds between the call being answered and a responder being dispatched.
       */
     }
     requirement <'REQ-1'> DispatchWithinLimit {
      doc /*
       * A responder shall be dispatched within 90 seconds of the call being answered.
       */
      attribute dispatchSeconds : Integer {
       doc /* Seconds from the call being answered to a responder being dispatched. */
      }
      attribute callHasLocation : Boolean {
       doc /* True when the call has a location. */
      }
      require constraint dispatchTimeCheck { dispatchSeconds <= dispatchTimeLimit }
      assume constraint callLocated { callHasLocation }
      frame concern dispatchSpeed;
      stakeholder callerStakeholder ::> caller;
      stakeholder dispatcherStakeholder ::> dispatcher;
     }
    }
    package Standards;
    package RuleCheck {
     part def Crew {
      doc /*
       * Deliberately broken: the multiplicity of members has its lower bound above its upper bound.
       */
     }
     part def Vehicle {
      doc /* Vehicle whose crew multiplicity is deliberately invalid. */
      part crew : Crew[5..2] {
       doc /* Crew members; the bounds 5..2 are reversed on purpose. */
      }
     }
    }
}

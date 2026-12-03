package Model {
    private import DoDAF::*;
    doc /*
     * Emergency dispatch architecture: takes 911 calls, creates incidents and sends responders to them.
     */
    @ArchitectureDescription { purpose = "Describe how a 911 emergency dispatch system receives calls, creates incidents and dispatches responders."; scope = "From a caller placing a 911 call through call answering, incident creation, dispatch and responder arrival, for one public safety answering point."; dateModified = "2026-12-02"; }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every emergency caller reaches help quickly and the right responders arrive."; }
      doc /* Overall capability to get help to people in an emergency. */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "Every 911 call is answered quickly and the caller is located."; }
      doc /* Capability to receive and locate 911 calls. */
     }
     #Capability part def IncidentDispatch :> EmergencyResponse {
      @Vision { text = "The nearest suitable responders are assigned within seconds."; }
      doc /* Capability to create incidents and assign responders. */
     }
     #Capability part def ResponderCoordination :> EmergencyResponse {
      @Vision { text = "Dispatchers always know where responders are and what they are doing."; }
      doc /* Capability to track and coordinate responders until incident closure. */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     private import Model::Data::LocationFix;
     #OperationalPerformer part def Caller {
      doc /* Member of the public who places a 911 call. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Answers 911 calls and records the incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Selects and dispatches responder units to incidents. */
     }
     #OperationalPerformer part def FieldResponder {
      doc /* Police, fire or medical unit sent to an incident. */
     }
     #Organization part def Psap {
      doc /*
       * Public safety answering point that answers 911 calls and dispatches responders.
       */
      part callTaker : CallTaker[1..*] {
       doc /* Call takers staffing the PSAP. */
      }
      part dispatcher : Dispatcher[1..*] {
       doc /* Dispatchers staffing the PSAP. */
      }
     }
     #Organization part def ResponderAgency {
      doc /* Police, fire or emergency medical agency that fields responder units. */
      part unit : FieldResponder[1..*] {
       doc /* Responder units of the agency. */
      }
     }
     part def EmergencyOperations {
      doc /* Operational context holding the performers and their exchanges. */
      part caller : Caller {
       doc /* The person calling 911. */
      }
      part callTaker : CallTaker {
       doc /* The call taker handling the call. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher assigning units. */
      }
      part responder : FieldResponder {
       doc /* The responder unit sent to the incident. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow callData of EmergencyCall from caller to callTaker {
       doc /* Voice, text and caller identity from the caller. */
      }
      #OperationalExchange flow incidentData of IncidentReport from callTaker to dispatcher {
       doc /* Incident record passed from call taker to dispatcher. */
      }
      #OperationalExchange flow orders of DispatchOrder from dispatcher to responder {
       doc /* Dispatch order to a responder unit. */
      }
      #OperationalExchange flow statusReport of StatusUpdate from responder to dispatcher {
       doc /* Unit status reported back to the dispatcher. */
      }
      message placeCallMsg of EmergencyCall from caller to callTaker;
      then message createIncidentMsg of IncidentReport from callTaker to dispatcher;
      then message dispatchUnitMsg of DispatchOrder from dispatcher to responder;
      then message reportStatusMsg of StatusUpdate from responder to dispatcher;
     }
     part emergencyOperations : EmergencyOperations {
      doc /* The emergency operations context in use. */
     }
     #OperationalActivity action def HandleEmergency {
      doc /*
       * Operational activity from a 911 call to responder arrival and incident closure.
       */
      action receiveCall {
       doc /* Answer the 911 call. */
      }
      action locateCaller {
       doc /* Determine where the emergency is. */
      }
      first receiveCall then locateCaller;
      action createIncident {
       doc /* Record the incident type, priority and location. */
      }
      first locateCaller then createIncident;
      action selectUnit {
       doc /* Choose the best available responder unit. */
      }
      first createIncident then selectUnit;
      action dispatchUnit {
       doc /* Send the unit to the incident. */
      }
      first selectUnit then dispatchUnit;
      action monitorUnit {
       doc /* Follow unit status until the incident is closed. */
      }
      first dispatchUnit then monitorUnit;
      flow of EmergencyCall from receiveCall to locateCaller;
      flow of LocationFix from locateCaller to createIncident;
      flow of IncidentReport from createIncident to selectUnit;
      flow of DispatchOrder from selectUnit to dispatchUnit;
      flow of StatusUpdate from dispatchUnit to monitorUnit;
     }
    }
    package Systems {
     private import Model::Standards::NenaI3;
     private import Model::Standards::CapCommonAlerting;
     private import Model::Data::EmergencyCall;
     private import Model::Data::LocationFix;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     #System part def EmergencySystem {
      doc /* Generic system of the emergency dispatch architecture. */
     }
     #System part def CallHandlingSystem :> EmergencySystem {
      doc /*
       * Answers 911 calls, delivers caller identity and location to the call taker.
       */
      ref item nena : NenaI3 {
       doc /* Call delivery standard. */
      }
     }
     #System part def CadSystem :> EmergencySystem {
      doc /*
       * Computer-aided dispatch system that holds incidents and recommends and tracks units.
       */
      ref item cap : CapCommonAlerting {
       doc /* Alert and dispatch data exchange standard. */
      }
     }
     #System part def RadioSystem :> EmergencySystem {
      doc /* Radio network linking dispatchers and responder units. */
     }
     #System part def MappingSystem :> EmergencySystem {
      doc /*
       * GIS and vehicle location system that resolves addresses and unit positions.
       */
     }
     part def DispatchSystems {
      doc /* Container of the systems and their interfaces, flows and messages. */
      part callSystem : CallHandlingSystem {
       doc /* Call handling system in use. */
      }
      part cad : CadSystem {
       doc /* Computer-aided dispatch in use. */
      }
      part radio : RadioSystem {
       doc /* Radio network in use. */
      }
      part mapping : MappingSystem {
       doc /* Mapping and location service in use. */
      }
      connect callSystem to cad;
      connect callSystem to mapping;
      connect mapping to cad;
      connect cad to radio;
      flow callRecord of EmergencyCall from callSystem to cad {
       doc /* Call record and caller identity delivered to dispatch. */
      }
      flow locationRequest of EmergencyCall from callSystem to mapping {
       doc /* Caller number sent for location lookup. */
      }
      flow locationResult of LocationFix from mapping to cad {
       doc /* Resolved incident location. */
      }
      flow unitOrder of DispatchOrder from cad to radio {
       doc /* Dispatch order sent over radio. */
      }
      flow unitStatus of StatusUpdate from radio to cad {
       doc /* Unit status received over radio. */
      }
      message callRecordMsg of EmergencyCall from callSystem to cad;
      then message locationRequestMsg of EmergencyCall from callSystem to mapping;
      then message locationResultMsg of LocationFix from mapping to cad;
      then message unitOrderMsg of DispatchOrder from cad to radio;
      then message unitStatusMsg of StatusUpdate from radio to cad;
     }
     part dispatchSystems : DispatchSystems {
      doc /* The dispatch systems in use. */
     }
     satisfy AnswerWithinTenSeconds by CallHandlingSystem;
     satisfy LocateCallerWithinThirtySeconds by MappingSystem;
     satisfy DispatchWithinSixtySeconds by CadSystem;
     satisfy RadioCoverage by RadioSystem;
    }
    package Standards {
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for next generation 911 call delivery. */
      attribute id = "NENA-STA-010";
     }
     #Standard item def CapCommonAlerting {
      doc /* OASIS Common Alerting Protocol for incident and dispatch data exchange. */
      attribute id = "OASIS-CAP-1.2";
     }
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     private import ScalarValues::Real;
     item def EmergencyCall {
      doc /* A 911 call with its audio and caller identity. */
      attribute callerNumber : String {
       doc /* Phone number of the caller. */
      }
      attribute receivedAt : String {
       doc /* Timestamp when the call arrived. */
      }
     }
     item def IncidentReport {
      doc /* Record of an incident created from a call. */
      attribute incidentType : String {
       doc /* Kind of emergency, e.g. fire or medical. */
      }
      attribute priority : Integer {
       doc /* Priority from 1 (highest) to 5. */
      }
     }
     item def DispatchOrder {
      doc /* Order sending a responder unit to an incident location. */
      attribute unitId : String {
       doc /* Identifier of the responder unit. */
      }
     }
     item def StatusUpdate {
      doc /* Responder unit status such as en route, on scene or available. */
      attribute status : String {
       doc /* Unit status value. */
      }
     }
     item def LocationFix {
      doc /* Caller or unit position. */
      attribute latitude : Real {
       doc /* Latitude in degrees. */
      }
      attribute longitude : Real {
       doc /* Longitude in degrees. */
      }
     }
    }
    package Functions {
     private import Model::Data::EmergencyCall;
     private import Model::Data::LocationFix;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     private import Model::Systems::CallHandlingSystem;
     private import Model::Systems::MappingSystem;
     private import Model::Systems::CadSystem;
     private import Model::Systems::RadioSystem;
     private import Model::Operational::HandleEmergency::receiveCall;
     private import Model::Operational::HandleEmergency::locateCaller;
     private import Model::Operational::HandleEmergency::createIncident;
     private import Model::Operational::HandleEmergency::dispatchUnit;
     private import Model::Operational::HandleEmergency::monitorUnit;
     #SystemFunction action answerCall {
      doc /* Accept the 911 call and present caller data. */
     }
     #SystemFunction action resolveLocation {
      doc /* Convert caller data to a map location. */
     }
     #SystemFunction action recordIncident {
      doc /* Store the incident and recommend a unit. */
     }
     #SystemFunction action transmitOrder {
      doc /* Send the dispatch order to the unit by radio. */
     }
     #SystemFunction action trackUnit {
      doc /* Receive unit status and update the incident. */
     }
     flow callToLocate of EmergencyCall from answerCall to resolveLocation;
     flow locationToRecord of LocationFix from resolveLocation to recordIncident;
     flow recordToTransmit of DispatchOrder from recordIncident to transmitOrder;
     flow transmitToTrack of StatusUpdate from transmitOrder to trackUnit;
     allocate answerCall to CallHandlingSystem;
     allocate resolveLocation to MappingSystem;
     allocate recordIncident to CadSystem;
     allocate transmitOrder to RadioSystem;
     allocate trackUnit to CadSystem;
     allocate answerCall to receiveCall;
     allocate resolveLocation to locateCaller;
     allocate recordIncident to createIncident;
     allocate transmitOrder to dispatchUnit;
     allocate trackUnit to monitorUnit;
     flow callToRecord of EmergencyCall from answerCall to recordIncident;
    }
    requirement <'REQ-1'> AnswerWithinTenSeconds {
     doc /*
      * The call handling system shall present 90 percent of 911 calls to a call taker within 10 seconds of arrival.
      */
    }
    requirement <'REQ-2'> LocateCallerWithinThirtySeconds {
     doc /*
      * The mapping system shall resolve the caller location within 30 seconds of call answer for 95 percent of calls.
      */
    }
    requirement <'REQ-3'> DispatchWithinSixtySeconds {
     doc /*
      * The computer-aided dispatch system shall deliver a dispatch order to the selected unit within 60 seconds of incident creation for high priority incidents.
      */
    }
    requirement <'REQ-4'> RadioCoverage {
     doc /*
      * The radio system shall provide voice and status coverage for 99 percent of the service area.
      */
    }
}

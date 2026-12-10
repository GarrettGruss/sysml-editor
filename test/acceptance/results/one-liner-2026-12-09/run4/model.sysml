package Model {
    private import DoDAF::*;
    @ArchitectureDescription { dateModified = "2026-12-10"; purpose = "Describe how an emergency dispatch system takes 911 calls and sends responders to incidents."; scope = "911 call intake, incident dispatch and responder tasking for one public safety answering point."; }
    doc /*
     * Emergency dispatch architecture: takes 911 calls and sends responders to incidents.
     */
    package Capabilities {
     doc /* Capabilities of the emergency dispatch architecture. */
     #Capability part def EmergencyResponse {
      @Vision { text = "Every emergency call is answered and the right responders reach the incident quickly."; }
      doc /*
       * Overall ability to receive emergency reports and deliver responders to incidents.
       */
     }
     #Capability part def IncidentIntake :> EmergencyResponse {
      @Vision { text = "Callers reach a call taker and report an incident with location."; }
      doc /* Ability to answer 911 calls and capture incident details. */
     }
     #Capability part def ResponderDispatch :> EmergencyResponse {
      @Vision { text = "The most suitable responders are sent to each incident and kept informed."; }
      doc /* Ability to assign and send responders to incidents. */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     doc /* Operational of the emergency dispatch architecture. */
     #OperationalPerformer part def Caller {
      doc /* Member of the public who reports an emergency by calling 911. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Person who answers 911 calls and records the incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Person who assigns responders to an incident and directs them. */
     }
     #OperationalPerformer part def Responder {
      doc /* Police, fire or medical unit sent to an incident. */
     }
     part def OperationalNetwork {
      doc /* Container of the operational performers and their exchanges. */
      part caller : Caller {
       doc /* The caller performer in the network. */
      }
      part callTaker : CallTaker {
       doc /* The callTaker performer in the network. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher performer in the network. */
      }
      part responder : Responder {
       doc /* The responder performer in the network. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow emergencyCall of EmergencyCall from caller to callTaker {
       doc /* Caller places a 911 call to the call taker. */
      }
      #OperationalExchange flow incidentData of IncidentReport from callTaker to dispatcher {
       doc /* Call taker passes the incident report to the dispatcher. */
      }
      #OperationalExchange flow dispatchData of DispatchOrder from dispatcher to responder {
       doc /* Dispatcher sends a dispatch order to the responder. */
      }
      #OperationalExchange flow statusData of StatusUpdate from responder to dispatcher {
       doc /* Responder reports status back to the dispatcher. */
      }
      message emergencyCallMsg of EmergencyCall from caller to callTaker;
      then message incidentDataMsg of IncidentReport from callTaker to dispatcher;
      then message dispatchOrderMsg of DispatchOrder from dispatcher to responder;
      then message statusMsg of StatusUpdate from responder to dispatcher;
     }
     part network : OperationalNetwork {
      doc /* The operational network in use. */
     }
     #Organization part def Psap {
      doc /* Public safety answering point that receives 911 calls and dispatches. */
      part callTaker : CallTaker {
       doc /* Call taker employed by the PSAP. */
      }
      part dispatcher : Dispatcher {
       doc /* Dispatcher employed by the PSAP. */
      }
     }
     #Organization part def ResponseAgency {
      doc /* Agency that employs and commands responders. */
      part responder : Responder {
       doc /* Responder employed by the agency. */
      }
     }
    }
    package Activities {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     doc /* Activities of the emergency dispatch architecture. */
     #OperationalActivity action def HandleEmergency {
      doc /* End-to-end operational activity from a 911 call to responders on scene. */
      action receiveCall {
       doc /* Answer the 911 call and obtain the caller location. */
      }
      action recordIncident {
       doc /* Record the incident type, location and severity. */
      }
      first receiveCall then recordIncident;
      action selectUnit {
       doc /* Select the most suitable available responder. */
      }
      first recordIncident then selectUnit;
      action sendOrder {
       doc /* Send the dispatch order to the selected responder. */
      }
      first selectUnit then sendOrder;
      action respond {
       doc /* Travel to the incident and report status. */
      }
      first sendOrder then respond;
      flow callToRecord of EmergencyCall from receiveCall to recordIncident {
       doc /* The call content feeds the incident record. */
      }
      flow reportToSelect of IncidentReport from recordIncident to selectUnit {
       doc /* The incident report drives unit selection. */
      }
      flow orderToSend of DispatchOrder from selectUnit to sendOrder {
       doc /* The selected unit is ordered out. */
      }
      flow orderToRespond of DispatchOrder from sendOrder to respond {
       doc /* The order reaches the responder. */
      }
     }
    }
    package Systems {
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     private import Model::Requirements::PresentCallTime;
     private import Model::Requirements::DeliverIncidentTime;
     private import Model::Requirements::DispatchOrderTime;
     private import Model::Requirements::StatusDeliveryTime;
     private import Model::Requirements::CallCapacity;
     private import Model::Requirements::Availability;
     doc /* Systems of the emergency dispatch architecture. */
     #System part def EmergencySystem {
      doc /*
       * Emergency dispatch system as a whole: takes 911 calls and sends responders.
       */
     }
     #System part def CallHandlingSystem :> EmergencySystem {
      doc /* Subsystem that receives 911 calls and records incident data. */
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /* Subsystem that selects and assigns responders to incidents. */
     }
     #System part def ResponderTerminalSystem :> EmergencySystem {
      doc /*
       * Mobile terminal that delivers dispatch orders to responders and returns status.
       */
     }
     part def SystemNetwork {
      doc /* Container of the systems and their interfaces, flows and messages. */
      part callHandling : CallHandlingSystem {
       doc /* Call handling system instance. */
      }
      part dispatch : DispatchSystem {
       doc /* Dispatch system instance. */
      }
      part terminal : ResponderTerminalSystem {
       doc /* Responder terminal instance. */
      }
      connect callHandling to dispatch;
      connect dispatch to terminal;
      flow incidentRecord of IncidentReport from callHandling to dispatch {
       doc /* Call handling system sends the recorded incident to the dispatch system. */
      }
      flow orderTransfer of DispatchOrder from dispatch to terminal {
       doc /* Dispatch system sends the order to the responder terminal. */
      }
      flow statusTransfer of StatusUpdate from terminal to dispatch {
       doc /* Terminal returns the responder status to the dispatch system. */
      }
      message incidentRecordMsg of IncidentReport from callHandling to dispatch;
      then message orderTransferMsg of DispatchOrder from dispatch to terminal;
      then message statusTransferMsg of StatusUpdate from terminal to dispatch;
     }
     part network : SystemNetwork {
      doc /* The system network in use. */
     }
     satisfy PresentCallTime by CallHandlingSystem;
     satisfy DeliverIncidentTime by CallHandlingSystem;
     satisfy DispatchOrderTime by DispatchSystem;
     satisfy StatusDeliveryTime by ResponderTerminalSystem;
     satisfy CallCapacity by CallHandlingSystem;
     satisfy Availability by EmergencySystem;
    }
    package Functions {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Systems::CallHandlingSystem;
     private import Model::Systems::DispatchSystem;
     private import Model::Systems::ResponderTerminalSystem;
     private import Model::Activities::HandleEmergency::receiveCall;
     private import Model::Activities::HandleEmergency::recordIncident;
     private import Model::Activities::HandleEmergency::selectUnit;
     private import Model::Activities::HandleEmergency::sendOrder;
     private import Model::Activities::HandleEmergency::respond;
     doc /* Functions of the emergency dispatch architecture. */
     #SystemFunction action def AnswerCall {
      doc /* Answer an incoming 911 call and capture the caller location. */
     }
     #SystemFunction action def CaptureIncident {
      doc /* Capture the incident details into an incident report. */
     }
     #SystemFunction action def SelectResponder {
      doc /* Select the most suitable available responder for an incident. */
     }
     #SystemFunction action def IssueDispatchOrder {
      doc /* Issue a dispatch order to the selected responder. */
     }
     #SystemFunction action def ReportStatus {
      doc /* Report responder status back to dispatch. */
     }
     flow callFlow of EmergencyCall from AnswerCall to CaptureIncident {
      doc /* Call content passes to incident capture. */
     }
     flow reportFlow of IncidentReport from CaptureIncident to SelectResponder {
      doc /* Incident report passes to responder selection. */
     }
     flow selectionFlow of DispatchOrder from SelectResponder to IssueDispatchOrder {
      doc /* The selected responder passes to order issue. */
     }
     flow orderFlow of DispatchOrder from IssueDispatchOrder to ReportStatus {
      doc /* The order reaches the responder status reporting function. */
     }
     allocate AnswerCall to CallHandlingSystem;
     allocate CaptureIncident to CallHandlingSystem;
     allocate SelectResponder to DispatchSystem;
     allocate IssueDispatchOrder to DispatchSystem;
     allocate ReportStatus to ResponderTerminalSystem;
     allocate AnswerCall to receiveCall;
     allocate CaptureIncident to recordIncident;
     allocate SelectResponder to selectUnit;
     allocate IssueDispatchOrder to sendOrder;
     allocate ReportStatus to respond;
    }
    package Standards {
     doc /* Standards of the emergency dispatch architecture. */
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     private import ScalarValues::Real;
     doc /* Data of the emergency dispatch architecture. */
     item def EmergencyCall {
      doc /* Voice call from a caller to the 911 service. */
      attribute callerNumber : String {
       doc /* Attribute callerNumber of EmergencyCall. */
      }
     }
     item def IncidentReport {
      doc /* Record of an incident: type, location, severity and caller details. */
      attribute incidentId : String {
       doc /* Attribute incidentId of IncidentReport. */
      }
      attribute incidentType : String {
       doc /* Attribute incidentType of IncidentReport. */
      }
      attribute address : String {
       doc /* Attribute address of IncidentReport. */
      }
      attribute severity : Integer {
       doc /* Attribute severity of IncidentReport. */
      }
     }
     item def DispatchOrder {
      doc /* Instruction that assigns a responder to an incident. */
      attribute orderId : String {
       doc /* Attribute orderId of DispatchOrder. */
      }
      attribute unitId : String {
       doc /* Attribute unitId of DispatchOrder. */
      }
      attribute priority : Integer {
       doc /* Attribute priority of DispatchOrder. */
      }
     }
     item def StatusUpdate {
      doc /* Responder status report: en route, on scene, cleared. */
      attribute unitId : String {
       doc /* Attribute unitId of StatusUpdate. */
      }
      attribute status : String {
       doc /* Attribute status of StatusUpdate. */
      }
     }
     item def LocationData {
      doc /* Caller position data supplied by the network. */
      attribute latitude : Real {
       doc /* Attribute latitude of LocationData. */
      }
      attribute longitude : Real {
       doc /* Attribute longitude of LocationData. */
      }
     }
    }
    package Requirements {
     doc /* Requirements of the emergency dispatch architecture. */
     requirement <'REQ-1'> PresentCallTime {
      doc /*
       * The call handling system shall present each incoming 911 call to a call taker within 10 s (TBR) of call arrival. Rationale: 10 s is a typical answer-time target for emergency call centres; the operator's service-level agreement would resolve it. Traces to capability IncidentIntake.
       */
     }
     requirement <'REQ-2'> DeliverIncidentTime {
      doc /*
       * The call handling system shall deliver each incident report to the dispatch system within 5 s (TBR) of the call taker completing it. Rationale: best estimate for an internal system exchange; measured network latency would resolve it. Traces to capability IncidentIntake.
       */
     }
     requirement <'REQ-3'> DispatchOrderTime {
      doc /*
       * The dispatch system shall issue a dispatch order within 60 s (TBR) of receiving an incident report. Rationale: typical call-to-dispatch target for high-priority incidents; the operating agency's policy would resolve it. Traces to capability ResponderDispatch.
       */
     }
     requirement <'REQ-4'> StatusDeliveryTime {
      doc /*
       * The responder terminal shall deliver each responder status update to the dispatch system within 5 s (TBR) of the responder entering it. Rationale: best estimate for situational awareness; field radio and network trials would resolve it. Traces to capability ResponderDispatch.
       */
     }
     requirement <'REQ-5'> CallCapacity {
      doc /*
       * The call handling system shall handle at least 20 (TBR) simultaneous 911 calls. Rationale: best estimate for a mid-sized answering point; local peak call volume would resolve it. Traces to capability IncidentIntake.
       */
     }
     requirement <'REQ-6'> Availability {
      doc /*
       * The emergency dispatch system shall be available at least 99.99 percent (TBR) of each calendar year. Rationale: typical target for life-safety systems; the operator's availability policy would resolve it. Traces to capability EmergencyResponse.
       */
     }
    }
}

package Model {
    private import DoDAF::*;
    @ArchitectureDescription { dateModified = "2026-12-09"; purpose = "Describe how 911 calls are received, turned into incidents and answered by dispatched responders."; scope = "Emergency call handling, incident dispatch and responder tracking."; }
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    package Capabilities {
     doc /* Capabilities of the emergency dispatch architecture. */
     #Capability part def EmergencyResponse {
      @Vision { text = "People in an emergency get help from the right responders quickly."; }
      doc /* Overall ability to turn a 911 call into a responder at the incident. */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "Every 911 call is answered and its incident recorded."; }
      doc /* Ability to answer 911 calls and capture the incident details. */
     }
     #Capability part def IncidentDispatch :> EmergencyResponse {
      @Vision { text = "The right responders are sent to every incident and tracked until it closes."; }
      doc /*
       * Ability to choose and send responders to an incident and follow their status.
       */
     }
    }
    package Operations {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusReport;
     doc /* Operations of the emergency dispatch architecture. */
     #OperationalPerformer part def Caller {
      doc /* Person reporting an emergency by calling 911. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Person who answers 911 calls and records the incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Person who assigns responders to incidents and follows their status. */
     }
     #OperationalPerformer part def Responder {
      doc /* Police, fire or medical unit sent to an incident. */
     }
     #Organization part def CommunicationsCenter {
      doc /* Center where 911 calls are answered and responders are dispatched. */
      part callTaker : CallTaker {
       doc /* Call taker working in the center. */
      }
      part dispatcher : Dispatcher {
       doc /* Dispatcher working in the center. */
      }
     }
     #Organization part def ResponderAgency {
      doc /* Agency that fields the responder units sent to incidents. */
      part responder : Responder {
       doc /* Responder unit of the agency. */
      }
     }
     part def OperationalContext {
      doc /*
       * The performers that take part in handling an emergency and their exchanges.
       */
      part caller : Caller {
       doc /* caller in the operational context. */
      }
      part callTaker : CallTaker {
       doc /* callTaker in the operational context. */
      }
      part dispatcher : Dispatcher {
       doc /* dispatcher in the operational context. */
      }
      part responder : Responder {
       doc /* responder in the operational context. */
      }
      #OperationalExchange flow emergencyCallFlow of EmergencyCall from caller to callTaker {
       doc /* The caller reports the emergency by phone. */
      }
      #OperationalExchange flow incidentFlow of IncidentRecord from callTaker to dispatcher {
       doc /* The call taker passes the incident to the dispatcher. */
      }
      #OperationalExchange flow dispatchFlow of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher sends a responder to the incident. */
      }
      #OperationalExchange flow statusFlow of StatusReport from responder to dispatcher {
       doc /* The responder reports status to the dispatcher. */
      }
      message emergencyCallMsg of EmergencyCall from caller to callTaker;
      then message incidentMsg of IncidentRecord from callTaker to dispatcher;
      then message dispatchMsg of DispatchOrder from dispatcher to responder;
      then message statusMsg of StatusReport from responder to dispatcher;
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
     }
     part operationalContext : OperationalContext {
      doc /* The operational context of emergency handling. */
     }
     #OperationalActivity action def HandleEmergency {
      doc /* Handle an emergency from the 911 call to the arrival of responders. */
      action receiveCall {
       doc /* Receive the 911 call from the caller. */
      }
      action recordIncident {
       doc /* Record the incident from the call. */
      }
      first receiveCall then recordIncident;
      action assignResponder {
       doc /* Choose and send a responder to the incident. */
      }
      first recordIncident then assignResponder;
      action respondToIncident {
       doc /* Go to the incident and report status. */
      }
      first assignResponder then respondToIncident;
      flow callToIncident of EmergencyCall from receiveCall to recordIncident {
       doc /* The call details feed the incident record. */
      }
      flow incidentToAssignment of IncidentRecord from recordIncident to assignResponder {
       doc /* The incident record drives the assignment. */
      }
      flow orderToResponse of DispatchOrder from assignResponder to respondToIncident {
       doc /* The dispatch order starts the response. */
      }
     }
    }
    package Systems {
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusReport;
     private import Model::Data::EmergencyCall;
     private import Model::Operations::HandleEmergency::receiveCall;
     private import Model::Operations::HandleEmergency::recordIncident;
     private import Model::Operations::HandleEmergency::assignResponder;
     private import Model::Operations::HandleEmergency::respondToIncident;
     private import Model::Requirements::TakeEmergencyCalls;
     private import Model::Requirements::SendResponders;
     doc /* Systems of the emergency dispatch architecture. */
     #System part def EmergencySystem {
      doc /* The emergency dispatch system as a whole. */
     }
     #System part def CallSystem :> EmergencySystem {
      doc /* Answers 911 calls and captures the incident details. */
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /* Assigns responders to incidents and follows their status. */
     }
     #System part def ResponderTerminal :> EmergencySystem {
      doc /* Vehicle terminal that receives dispatch orders and returns status. */
     }
     part def SystemContext {
      doc /* The systems of the emergency dispatch architecture and their exchanges. */
      part callSystem : CallSystem {
       doc /* callSystem in the system context. */
      }
      part dispatchSystem : DispatchSystem {
       doc /* dispatchSystem in the system context. */
      }
      part responderTerminal : ResponderTerminal {
       doc /* responderTerminal in the system context. */
      }
      connect callSystem to dispatchSystem;
      connect dispatchSystem to responderTerminal;
      flow incidentData of IncidentRecord from callSystem to dispatchSystem {
       doc /* Incident details sent from call handling to dispatch. */
      }
      flow orderData of DispatchOrder from dispatchSystem to responderTerminal {
       doc /* Dispatch orders sent to the responder terminal. */
      }
      flow statusData of StatusReport from responderTerminal to dispatchSystem {
       doc /* Status sent back to dispatch. */
      }
      message incidentMsgS of IncidentRecord from callSystem to dispatchSystem;
      then message orderMsg of DispatchOrder from dispatchSystem to responderTerminal;
      then message statusMsgS of StatusReport from responderTerminal to dispatchSystem;
     }
     part systemContext : SystemContext {
      doc /* The system context of emergency handling. */
     }
     #SystemFunction action def AnswerCall {
      doc /* Answer an incoming 911 call and capture caller details. */
     }
     #SystemFunction action def RecordIncident {
      doc /* Create an incident record from the call details. */
     }
     #SystemFunction action def AssignResponder {
      doc /* Select a responder for an incident and issue a dispatch order. */
     }
     #SystemFunction action def TrackResponder {
      doc /* Receive and show responder status until the incident closes. */
     }
     flow callDetailsFlow of EmergencyCall from AnswerCall to RecordIncident {
      doc /* Call details go from answering to recording. */
     }
     flow incidentFnFlow of IncidentRecord from RecordIncident to AssignResponder {
      doc /* The incident record goes to assignment. */
     }
     allocate AnswerCall to CallSystem;
     allocate RecordIncident to CallSystem;
     allocate AssignResponder to DispatchSystem;
     allocate TrackResponder to DispatchSystem;
     allocate AnswerCall to receiveCall;
     allocate RecordIncident to recordIncident;
     allocate AssignResponder to assignResponder;
     allocate TrackResponder to respondToIncident;
     satisfy TakeEmergencyCalls by CallSystem;
     satisfy SendResponders by DispatchSystem;
     #SystemFunction action def ReceiveOrder {
      doc /* Receive a dispatch order on the responder terminal. */
     }
     #SystemFunction action def ReportStatus {
      doc /* Send the responder status from the terminal to dispatch. */
     }
     flow statusFnFlow of StatusReport from ReportStatus to TrackResponder {
      doc /* Responder status goes to dispatch tracking. */
     }
     allocate ReceiveOrder to ResponderTerminal;
     allocate ReceiveOrder to respondToIncident;
     allocate ReportStatus to ResponderTerminal;
     allocate ReportStatus to respondToIncident;
     flow orderFnFlow of DispatchOrder from AssignResponder to ReceiveOrder {
      doc /* The dispatch order goes to the responder terminal. */
     }
    }
    package Data {
     private import ScalarValues::String;
     doc /* Data of the emergency dispatch architecture. */
     item def EmergencyCall {
      doc /* A 911 call from a caller. */
      attribute callerNumber : String {
       doc /* Telephone number of the caller. */
      }
      attribute locationText : String {
       doc /* Location reported or detected for the caller. */
      }
     }
     item def IncidentRecord {
      doc /* Record of an incident created from a call. */
      attribute incidentType : String {
       doc /* Kind of emergency. */
      }
      attribute locationText : String {
       doc /* Where the incident is. */
      }
     }
     item def DispatchOrder {
      doc /* Order sending a responder to an incident. */
      attribute unitId : String {
       doc /* Responder unit assigned. */
      }
      attribute incidentRef : String {
       doc /* Incident the unit is sent to. */
      }
     }
     item def StatusReport {
      doc /* Status update sent by a responder. */
      attribute unitId : String {
       doc /* Responder unit reporting. */
      }
      attribute statusText : String {
       doc /* Current status of the unit. */
      }
     }
    }
    package Requirements {
     doc /* Requirements of the emergency dispatch architecture. */
     requirement <'REQ-1'> TakeEmergencyCalls {
      doc /* The system shall take 911 calls and record each as an incident. */
     }
     requirement <'REQ-2'> SendResponders {
      doc /* The system shall send responders to incidents and track their status. */
     }
    }
}

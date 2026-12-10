package Model {
    private import DoDAF::*;
    @ArchitectureDescription { dateModified = "2026-12-09"; purpose = "Describe how 911 calls are taken and responders are sent to incidents."; scope = "Call intake, incident dispatch and responder status tracking."; }
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Respond to emergencies reported through 911 calls."; }
      doc /* Respond to emergencies reported by 911 calls. */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "Every 911 call is taken and its incident captured."; }
      doc /* Take 911 calls and capture the incident details. */
     }
     #Capability part def IncidentDispatch :> EmergencyResponse {
      @Vision { text = "The right responders are sent to each incident."; }
      doc /* Select and send responders to incidents. */
     }
     #Capability part def ResponderTracking :> EmergencyResponse {
      @Vision { text = "Responder status is known until the incident closes."; }
      doc /* Follow responder status until the incident is resolved. */
     }
    }
    package DataModel {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     item def EmergencyCall {
      doc /* A 911 call reporting an emergency. */
      attribute callerLocation : String {
       doc /* The callerLocation of the EmergencyCall. */
      }
      attribute callbackNumber : String {
       doc /* The callbackNumber of the EmergencyCall. */
      }
      attribute description : String {
       doc /* The description of the EmergencyCall. */
      }
     }
     item def IncidentRecord {
      doc /* The record of one incident. */
      attribute incidentId : String {
       doc /* The incidentId of the IncidentRecord. */
      }
      attribute incidentLocation : String {
       doc /* The incidentLocation of the IncidentRecord. */
      }
      attribute incidentType : String {
       doc /* The incidentType of the IncidentRecord. */
      }
      attribute priority : Integer {
       doc /* The priority of the IncidentRecord. */
      }
     }
     item def DispatchOrder {
      doc /* An order sending a responder to an incident. */
      attribute incidentId : String {
       doc /* The incidentId of the DispatchOrder. */
      }
      attribute responderId : String {
       doc /* The responderId of the DispatchOrder. */
      }
      attribute incidentLocation : String {
       doc /* The incidentLocation of the DispatchOrder. */
      }
     }
     item def StatusReport {
      doc /* A responder status update for an incident. */
      attribute incidentId : String {
       doc /* The incidentId of the StatusReport. */
      }
      attribute responderId : String {
       doc /* The responderId of the StatusReport. */
      }
      attribute status : String {
       doc /* The status of the StatusReport. */
      }
     }
    }
    package Operational {
     private import Model::DataModel::EmergencyCall;
     private import Model::DataModel::IncidentRecord;
     private import Model::DataModel::DispatchOrder;
     private import Model::DataModel::StatusReport;
     #OperationalPerformer part def Caller {
      doc /* A member of the public who calls 911 to report an emergency. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Takes 911 calls and records the incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Selects responders and sends them to incidents. */
     }
     #OperationalPerformer part def Responder {
      doc /* Police, fire or medical unit that goes to the incident. */
     }
     part def OperationalContext {
      doc /* The operational performers and their exchanges. */
      part caller : Caller {
       doc /* The Caller performer in the operational context. */
      }
      part callTaker : CallTaker {
       doc /* The CallTaker performer in the operational context. */
      }
      part dispatcher : Dispatcher {
       doc /* The Dispatcher performer in the operational context. */
      }
      part responder : Responder {
       doc /* The Responder performer in the operational context. */
      }
      connect caller to callTaker {
       doc /* caller and callTaker communicate. */
      }
      connect callTaker to dispatcher {
       doc /* callTaker and dispatcher communicate. */
      }
      connect dispatcher to responder {
       doc /* dispatcher and responder communicate. */
      }
      #OperationalExchange flow callData of EmergencyCall from caller to callTaker {
       doc /* The caller reports the emergency. */
      }
      #OperationalExchange flow incidentData of IncidentRecord from callTaker to dispatcher {
       doc /* The call taker passes the incident record. */
      }
      #OperationalExchange flow dispatchData of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher sends the responder to the incident. */
      }
      #OperationalExchange flow statusData of StatusReport from responder to dispatcher {
       doc /* The responder reports status. */
      }
      message callDataMsg of EmergencyCall from caller to callTaker;
      then message incidentDataMsg of IncidentRecord from callTaker to dispatcher;
      then message dispatchDataMsg of DispatchOrder from dispatcher to responder;
      then message statusDataMsg of StatusReport from responder to dispatcher;
     }
     part operationalContext : OperationalContext {
      doc /* The operational context in use. */
     }
     #OperationalActivity action def HandleEmergency {
      doc /*
       * Handle an emergency from the 911 call to the arrival and status of responders.
       */
      action receiveCall {
       doc /* Take the 911 call from the caller. */
      }
      action recordIncident {
       doc /* Record the incident details. */
      }
      first receiveCall then recordIncident;
      action selectResponders {
       doc /* Choose the responders for the incident. */
      }
      first recordIncident then selectResponders;
      action sendResponders {
       doc /* Send the chosen responders to the incident. */
      }
      first selectResponders then sendResponders;
      action trackStatus {
       doc /* Follow the responder status until the incident closes. */
      }
      first sendResponders then trackStatus;
      flow callToRecord of EmergencyCall from receiveCall to recordIncident;
      flow incidentToSelect of IncidentRecord from recordIncident to selectResponders;
      flow orderToSend of DispatchOrder from selectResponders to sendResponders;
      flow statusToTrack of StatusReport from sendResponders to trackStatus;
     }
    }
    package Systems {
     private import Model::DataModel::IncidentRecord;
     private import Model::DataModel::DispatchOrder;
     private import Model::DataModel::StatusReport;
     private import Model::Requirements::TakeEmergencyCalls;
     private import Model::Requirements::DispatchResponders;
     private import Model::Requirements::TrackResponderStatus;
     #System part def EmergencySystem {
      doc /* The emergency dispatch system as a whole. */
     }
     #System part def CallSystem :> EmergencySystem {
      doc /* Takes 911 calls and captures the incident. */
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /* Selects responders and sends dispatch orders. */
     }
     #System part def ResponderTerminal :> EmergencySystem {
      doc /* Carries dispatch orders to responders and returns their status. */
     }
     part def SystemContext {
      doc /* The systems of the emergency dispatch system and their interfaces. */
      part callSystem : CallSystem {
       doc /* The CallSystem in the system context. */
      }
      part dispatchSystem : DispatchSystem {
       doc /* The DispatchSystem in the system context. */
      }
      part responderTerminal : ResponderTerminal {
       doc /* The ResponderTerminal in the system context. */
      }
      connect callSystem to dispatchSystem {
       doc /* callSystem and dispatchSystem are interfaced. */
      }
      connect dispatchSystem to responderTerminal {
       doc /* dispatchSystem and responderTerminal are interfaced. */
      }
      flow incidentFlow of IncidentRecord from callSystem to dispatchSystem {
       doc /* The call system passes the incident record to the dispatch system. */
      }
      flow orderFlow of DispatchOrder from dispatchSystem to responderTerminal {
       doc /* The dispatch system sends the dispatch order. */
      }
      flow statusFlow of StatusReport from responderTerminal to dispatchSystem {
       doc /* The terminal returns the responder status. */
      }
      message incidentFlowMsg of IncidentRecord from callSystem to dispatchSystem;
      then message orderFlowMsg of DispatchOrder from dispatchSystem to responderTerminal;
      then message statusFlowMsg of StatusReport from responderTerminal to dispatchSystem;
     }
     part systemContext : SystemContext {
      doc /* The system context in use. */
     }
     satisfy TakeEmergencyCalls by CallSystem;
     satisfy DispatchResponders by DispatchSystem;
     satisfy TrackResponderStatus by ResponderTerminal;
    }
    package Functions {
     private import Model::DataModel::EmergencyCall;
     private import Model::DataModel::IncidentRecord;
     private import Model::DataModel::DispatchOrder;
     private import Model::Systems::CallSystem;
     private import Model::Operational::HandleEmergency::receiveCall;
     private import Model::Operational::HandleEmergency::recordIncident;
     private import Model::Systems::DispatchSystem;
     private import Model::Operational::HandleEmergency::selectResponders;
     private import Model::Operational::HandleEmergency::sendResponders;
     private import Model::Systems::ResponderTerminal;
     private import Model::Operational::HandleEmergency::trackStatus;
     #SystemFunction action def AnswerCall {
      doc /* Answer the 911 call and capture the caller report. */
     }
     #SystemFunction action def RecordIncident {
      doc /* Record the incident from the call. */
     }
     #SystemFunction action def SelectResponders {
      doc /* Choose responders for the incident. */
     }
     #SystemFunction action def SendDispatchOrder {
      doc /* Send the dispatch order to the responder. */
     }
     #SystemFunction action def ReportStatus {
      doc /* Return the responder status. */
     }
     flow callFlow of EmergencyCall from AnswerCall to RecordIncident;
     flow recordFlow of IncidentRecord from RecordIncident to SelectResponders;
     flow selectFlow of DispatchOrder from SelectResponders to SendDispatchOrder;
     flow sendFlow of DispatchOrder from SendDispatchOrder to ReportStatus;
     allocate AnswerCall to CallSystem;
     allocate AnswerCall to receiveCall;
     allocate RecordIncident to CallSystem;
     allocate RecordIncident to recordIncident;
     allocate SelectResponders to DispatchSystem;
     allocate SelectResponders to selectResponders;
     allocate SendDispatchOrder to DispatchSystem;
     allocate SendDispatchOrder to sendResponders;
     allocate ReportStatus to ResponderTerminal;
     allocate ReportStatus to trackStatus;
    }
    package Requirements {
     requirement <'REQ-1'> TakeEmergencyCalls {
      doc /*
       * The system shall take 911 calls from callers and capture the incident details.
       */
     }
     requirement <'REQ-2'> DispatchResponders {
      doc /* The system shall send responders to the incidents reported by 911 calls. */
     }
     requirement <'REQ-3'> TrackResponderStatus {
      doc /* The system shall receive responder status until the incident closes. */
     }
    }
}

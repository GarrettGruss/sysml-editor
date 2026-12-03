package Model {
    private import DoDAF::*;
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe the emergency dispatch architecture: taking 911 calls and sending responders to incidents."; scope = "Emergency dispatch from 911 call receipt to responder dispatch."; dateModified = "2026-12-03"; }
    package Capabilities {
     #Capability part def EmergencyDispatch {
      @Vision { text = "Every 911 call is answered and the right responders are sent to the incident."; }
      doc /* Capability to receive 911 calls and send responders to incidents. */
     }
     #Capability part def CallTaking :> EmergencyDispatch {
      @Vision { text = "Callers reach a call taker and the incident is captured."; }
      doc /* Capability to answer 911 calls and record the incident details. */
     }
     #Capability part def ResponderDispatching :> EmergencyDispatch {
      @Vision { text = "Responders are assigned and sent to incidents."; }
      doc /* Capability to assign and send responders to an incident. */
     }
    }
    package Operations {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     #OperationalPerformer part def Caller {
      doc /* A member of the public who reports an emergency by calling 911. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Answers 911 calls and records the incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Selects responders for an incident and sends them. */
     }
     #OperationalPerformer part def Responder {
      doc /* A responder unit that travels to and handles the incident. */
     }
     #Organization part def Psap {
      doc /*
       * The public safety answering point that receives 911 calls and dispatches responders.
       */
      part callTaker : CallTaker {
       doc /* Call taker staffing the PSAP. */
      }
      part dispatcher : Dispatcher {
       doc /* Dispatcher staffing the PSAP. */
      }
     }
     #Organization part def ResponderAgency {
      doc /* The agency that fields responder units to incidents. */
      part responder : Responder {
       doc /* Responder unit fielded by the agency. */
      }
     }
     part def DispatchOperations {
      doc /*
       * The operational performers of the emergency dispatch architecture and their exchanges.
       */
      part caller : Caller {
       doc /* The caller reporting an emergency. */
      }
      part callTaker : CallTaker {
       doc /* The call taker who answers the call. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher who sends responders. */
      }
      part responder : Responder {
       doc /* The responder sent to the incident. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow emergencyCall of EmergencyCall from caller to callTaker {
       doc /* The caller reports the emergency to the call taker. */
      }
      #OperationalExchange flow incidentReport of IncidentReport from callTaker to dispatcher {
       doc /* The call taker passes the incident details to the dispatcher. */
      }
      #OperationalExchange flow dispatchOrder of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher sends a responder to the incident. */
      }
      message emergencyCallMsg of EmergencyCall from caller to callTaker;
      then message incidentReportMsg of IncidentReport from callTaker to dispatcher;
      then message dispatchOrderMsg of DispatchOrder from dispatcher to responder;
     }
     part dispatchOperations : DispatchOperations {
      doc /* The emergency dispatch operational architecture. */
     }
     #OperationalActivity action def HandleEmergency {
      doc /* Handle an emergency from 911 call to responder dispatch. */
      action answerCall {
       doc /* Answer the 911 call. */
      }
      action recordIncident {
       doc /* Record the incident details. */
      }
      first answerCall then recordIncident;
      action selectResponder {
       doc /* Select a responder for the incident. */
      }
      first recordIncident then selectResponder;
      action sendResponder {
       doc /* Send the selected responder to the incident. */
      }
      first selectResponder then sendResponder;
      flow incidentToSelect of IncidentReport from recordIncident to selectResponder;
     }
    }
    package Systems {
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Standards::NenaI3;
     #System part def EmergencySystem {
      doc /* Base definition of the emergency dispatch systems. */
     }
     #System part def CallSystem :> EmergencySystem {
      doc /* Receives 911 calls and records incident details. */
      ref item nena : NenaI3 {
       doc /* Standard the call system follows for call delivery. */
      }
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /* Selects responders for incidents. */
     }
     #System part def ResponderNotificationSystem :> EmergencySystem {
      doc /* Sends dispatch orders to responders. */
     }
     part def DispatchSystems {
      doc /* The systems of the emergency dispatch architecture and their interfaces. */
      part callSystem : CallSystem {
       doc /* The call system. */
      }
      part dispatchSystem : DispatchSystem {
       doc /* The dispatch system. */
      }
      part notificationSystem : ResponderNotificationSystem {
       doc /* The responder notification system. */
      }
      connect callSystem to dispatchSystem;
      connect dispatchSystem to notificationSystem;
      flow incidentData of IncidentReport from callSystem to dispatchSystem {
       doc /* The call system sends the incident record to the dispatch system. */
      }
      flow orderData of DispatchOrder from dispatchSystem to notificationSystem {
       doc /* The dispatch system sends the dispatch order to the notification system. */
      }
      message incidentDataMsg of IncidentReport from callSystem to dispatchSystem;
      then message orderDataMsg of DispatchOrder from dispatchSystem to notificationSystem;
     }
     part dispatchSystems : DispatchSystems {
      doc /* The emergency dispatch systems. */
     }
    }
    package Standards {
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for next generation 911 call delivery. */
      attribute id = "NENA-STA-010";
     }
    }
    package Data {
     private import ScalarValues::String;
     item def EmergencyCall {
      doc /* A 911 call reporting an emergency. */
      attribute callerLocation : String {
       doc /* Location reported by or for the caller. */
      }
     }
     item def IncidentReport {
      doc /* The recorded details of an incident. */
      attribute incidentType : String {
       doc /* Kind of emergency. */
      }
     }
     item def DispatchOrder {
      doc /* An order sending a responder to an incident. */
      attribute responderId : String {
       doc /* Identifier of the responder sent. */
      }
     }
    }
    package Functions {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Systems::CallSystem;
     private import Model::Systems::DispatchSystem;
     private import Model::Systems::ResponderNotificationSystem;
     #SystemFunction action ReceiveCall {
      doc /* Receive a 911 call and connect it to a call taker. */
     }
     #SystemFunction action LogIncident {
      doc /* Store the incident details. */
     }
     #SystemFunction action AssignResponder {
      doc /* Choose the responder to send to the incident. */
     }
     #SystemFunction action NotifyResponder {
      doc /* Send the dispatch order to the responder. */
     }
     flow callToLog of EmergencyCall from ReceiveCall to LogIncident;
     flow logToAssign of IncidentReport from LogIncident to AssignResponder;
     flow assignToNotify of DispatchOrder from AssignResponder to NotifyResponder;
     allocate ReceiveCall to CallSystem;
     allocate LogIncident to CallSystem;
     allocate AssignResponder to DispatchSystem;
     allocate NotifyResponder to ResponderNotificationSystem;
    }
    allocate Functions.ReceiveCall to Operations.HandleEmergency.answerCall;
    allocate Functions.LogIncident to Operations.HandleEmergency.recordIncident;
    allocate Functions.AssignResponder to Operations.HandleEmergency.selectResponder;
    allocate Functions.NotifyResponder to Operations.HandleEmergency.sendResponder;
}

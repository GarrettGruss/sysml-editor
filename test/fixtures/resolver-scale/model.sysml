package Model {
    private import DoDAF::*;
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe an emergency dispatch system that takes 911 calls and sends responders to incidents."; scope = "911 call intake and responder dispatch."; dateModified = "2026-12-03"; }
    package Capabilities {
     #Capability part def EmergencyCallHandling {
      @Vision { text = "Every 911 call is answered and its incident recorded."; }
      doc /* Ability to take 911 calls and capture the incident they report. */
     }
     #Capability part def ResponderDispatch {
      @Vision { text = "Responders are sent to every recorded incident."; }
      doc /* Ability to send responders to incidents. */
     }
    }
    package Operations {
     private import ScalarValues::String;
     #OperationalPerformer part def Caller {
      doc /* Person who places a 911 call to report an incident. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Operator who answers a 911 call and records the incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Operator who assigns and sends responders to a recorded incident. */
     }
     #OperationalPerformer part def Responder {
      doc /* Unit sent to an incident to respond to it. */
     }
     item def EmergencyCall {
      doc /* A 911 call reporting an incident. */
      attribute callerLocation : String {
       doc /* Where the caller says the incident is. */
      }
     }
     item def IncidentReport {
      doc /* The recorded details of an incident. */
      attribute incidentType : String {
       doc /* Kind of incident reported. */
      }
     }
     item def DispatchOrder {
      doc /* An instruction to send a responder to an incident. */
      attribute incidentLocation : String {
       doc /* Where the responder is to go. */
      }
     }
     part def EmergencyOperations {
      doc /*
       * The performers that take 911 calls and send responders, with their exchanges.
       */
      part caller : Caller {
       doc /* The caller reporting an incident. */
      }
      part callTaker : CallTaker {
       doc /* The operator answering the call. */
      }
      part dispatcher : Dispatcher {
       doc /* The operator sending responders. */
      }
      part responder : Responder {
       doc /* The responder sent to the incident. */
      }
      #OperationalExchange flow emergencyCall of EmergencyCall from caller to callTaker {
       doc /* The caller reports an incident by calling 911. */
      }
      #OperationalExchange flow incidentReport of IncidentReport from callTaker to dispatcher {
       doc /* The call taker passes the recorded incident to the dispatcher. */
      }
      #OperationalExchange flow dispatchOrder of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher orders the responder to the incident. */
      }
      message emergencyCallMsg of EmergencyCall from caller to callTaker;
      then message incidentReportMsg of IncidentReport from callTaker to dispatcher;
      then message dispatchOrderMsg of DispatchOrder from dispatcher to responder;
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
     }
     #OperationalActivity action def HandleEmergency {
      doc /* Take a 911 call, record the incident and send a responder to it. */
      action answerCall {
       doc /* Answer the 911 call. */
      }
      action recordIncident {
       doc /* Record the incident the caller reports. */
      }
      first answerCall then recordIncident;
      action assignResponder {
       doc /* Choose a responder for the incident. */
      }
      first recordIncident then assignResponder;
      action sendResponder {
       doc /* Send the chosen responder to the incident. */
      }
      first assignResponder then sendResponder;
      flow callToRecord of EmergencyCall from answerCall to recordIncident;
      flow reportToAssign of IncidentReport from recordIncident to assignResponder;
      flow orderToSend of DispatchOrder from assignResponder to sendResponder;
     }
     part emergencyOperations : EmergencyOperations {
      doc /* The emergency operations as performed. */
     }
    }
    package Systems {
     private import Model::Operations::IncidentReport;
     private import Model::Operations::EmergencyCall;
     private import Model::Operations::DispatchOrder;
     private import Model::Operations::HandleEmergency::answerCall;
     private import Model::Operations::HandleEmergency::recordIncident;
     private import Model::Operations::HandleEmergency::assignResponder;
     private import Model::Operations::HandleEmergency::sendResponder;
     #System part def EmergencySystem {
      doc /* Common parent of the systems that make up the emergency dispatch system. */
     }
     #System part def CallHandlingSystem :> EmergencySystem {
      doc /* Takes 911 calls and records the incidents they report. */
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /* Chooses responders for recorded incidents and sends them. */
     }
     #System part def EmergencyDispatchSystem {
      doc /*
       * The emergency dispatch system: takes 911 calls and sends responders to incidents.
       */
      part callHandling : CallHandlingSystem {
       doc /* The call handling subsystem. */
      }
      part dispatch : DispatchSystem {
       doc /* The dispatch subsystem. */
      }
      connect callHandling to dispatch;
      flow incidentReport of IncidentReport from callHandling to dispatch {
       doc /*
        * The call handling system hands the recorded incident to the dispatch system.
        */
      }
      message incidentReportMsg of IncidentReport from callHandling to dispatch;
     }
     part emergencyDispatchSystem : EmergencyDispatchSystem {
      doc /* The deployed emergency dispatch system. */
     }
     #SystemFunction action def AcceptCall {
      doc /* Accept an incoming 911 call. */
     }
     #SystemFunction action def LogIncident {
      doc /* Log the incident reported in a call. */
     }
     #SystemFunction action def SelectResponder {
      doc /* Select a responder for a logged incident. */
     }
     #SystemFunction action def IssueDispatchOrder {
      doc /* Issue the order that sends the selected responder to the incident. */
     }
     flow callData of EmergencyCall from AcceptCall to LogIncident;
     flow loggedIncident of IncidentReport from LogIncident to SelectResponder;
     flow selection of DispatchOrder from SelectResponder to IssueDispatchOrder;
     allocate AcceptCall to CallHandlingSystem;
     allocate LogIncident to CallHandlingSystem;
     allocate SelectResponder to DispatchSystem;
     allocate IssueDispatchOrder to DispatchSystem;
     allocate AcceptCall to answerCall;
     allocate LogIncident to recordIncident;
     allocate SelectResponder to assignResponder;
     allocate IssueDispatchOrder to sendResponder;
    }
}

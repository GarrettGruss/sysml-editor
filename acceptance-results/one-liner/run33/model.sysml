package Model {
    private import DoDAF::*;
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe an emergency dispatch system that takes 911 calls and sends responders to incidents."; scope = "911 call taking and responder dispatch to incidents."; dateModified = "2026-12-03"; }
    package Capabilities {
     #Capability part def EmergencyDispatch {
      @Vision { text = "Every 911 call is taken and responders are sent to the incident."; }
      doc /* Capability to take 911 calls and send responders to incidents. */
     }
     #Capability part def CallTaking :> EmergencyDispatch {
      @Vision { text = "911 calls are taken."; }
      doc /* Capability to take 911 calls. */
     }
     #Capability part def ResponderDispatch :> EmergencyDispatch {
      @Vision { text = "Responders are sent to incidents."; }
      doc /* Capability to send responders to incidents. */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::Incident;
     private import Model::Data::DispatchOrder;
     #OperationalPerformer part def Caller {
      doc /* Person who places a 911 call to report an incident. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Takes 911 calls. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Sends responders to incidents. */
     }
     #OperationalPerformer part def Responder {
      doc /* Goes to an incident when sent. */
     }
     part def DispatchOperations {
      doc /* The performers that take a 911 call and send responders to the incident. */
      part caller : Caller {
       doc /* The person reporting the incident. */
      }
      part callTaker : CallTaker {
       doc /* The performer that takes the 911 call. */
      }
      part dispatcher : Dispatcher {
       doc /* The performer that sends responders. */
      }
      part responder : Responder {
       doc /* The performer that goes to the incident. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow emergencyCall of EmergencyCall from caller to callTaker {
       doc /* The caller reports an incident in a 911 call. */
      }
      #OperationalExchange flow incident of Incident from callTaker to dispatcher {
       doc /* The call taker passes the incident to the dispatcher. */
      }
      #OperationalExchange flow dispatchOrder of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher sends a responder to the incident. */
      }
      message emergencyCallMsg of EmergencyCall from caller to callTaker;
      then message incidentMsg of Incident from callTaker to dispatcher;
      then message dispatchOrderMsg of DispatchOrder from dispatcher to responder;
     }
     part dispatchOperations : DispatchOperations {
      doc /* The dispatch operations of the architecture. */
     }
     #OperationalActivity action def HandleEmergency {
      doc /* Take a 911 call and send responders to the incident. */
      action takeCall {
       doc /* Take the 911 call. */
      }
      action sendResponders {
       doc /* Send responders to the incident. */
      }
      first takeCall then sendResponders;
      flow incidentFlow of Incident from takeCall to sendResponders;
     }
    }
    package Systems {
     private import Model::Data::Incident;
     private import Model::Operational::HandleEmergency::takeCall;
     private import Model::Operational::HandleEmergency::sendResponders;
     #System part def EmergencySystem {
      doc /* A system of the emergency dispatch architecture. */
     }
     #System part def CallSystem :> EmergencySystem {
      doc /* System that receives 911 calls. */
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /* System that sends responders to incidents. */
     }
     part def DispatchSystems {
      doc /* The systems that take 911 calls and send responders. */
      part callSystem : CallSystem {
       doc /* The call system in use. */
      }
      part dispatchSystem : DispatchSystem {
       doc /* The dispatch system in use. */
      }
      connect callSystem to dispatchSystem;
      flow incidentData of Incident from callSystem to dispatchSystem {
       doc /* The call system passes the incident to the dispatch system. */
      }
      message incidentDataMsg of Incident from callSystem to dispatchSystem;
     }
     part dispatchSystems : DispatchSystems {
      doc /* The dispatch systems of the architecture. */
     }
     #SystemFunction action def ReceiveCall {
      doc /* Receive a 911 call. */
     }
     #SystemFunction action def SendResponders {
      doc /* Send responders to an incident. */
     }
     flow incidentFunctionFlow of Incident from ReceiveCall to SendResponders;
     allocate ReceiveCall to CallSystem;
     allocate SendResponders to DispatchSystem;
     allocate ReceiveCall to takeCall;
     allocate SendResponders to sendResponders;
    }
    package Data {
     item def EmergencyCall {
      doc /* A 911 call. */
     }
     item def Incident {
      doc /* An incident reported by a 911 call. */
     }
     item def DispatchOrder {
      doc /* An order that sends responders to an incident. */
     }
    }
}

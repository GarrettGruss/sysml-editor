package Model {
    private import DoDAF::*;
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe an emergency dispatch system that takes 911 calls and sends responders to incidents."; scope = "911 call taking and responder dispatch to incidents."; dateModified = "2026-12-03"; }
    package Ops {
     private import Model::Data::EmergencyCall;
     private import Model::Data::Incident;
     #OperationalPerformer part def Caller {
      doc /* Person who places a 911 call to report an incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Role that takes 911 calls and sends responders to incidents. */
     }
     #OperationalPerformer part def Responder {
      doc /* Responder sent to an incident. */
     }
     #OperationalActivity action def HandleIncident {
      doc /* Take a 911 call and send responders to the incident. */
      action takeCall {
       doc /* Take a 911 call. */
      }
      action sendResponders {
       doc /* Send responders to the incident. */
      }
      first takeCall then sendResponders;
      flow incidentFlow of Incident from takeCall to sendResponders;
     }
     part def DispatchOperations {
      doc /* Operational nodes taking part in handling an emergency call. */
      part caller : Caller {
       doc /* The caller. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher. */
      }
      part responder : Responder {
       doc /* The responder. */
      }
      connect caller to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow reportCall of EmergencyCall from caller to dispatcher {
       doc /* The caller reports an incident by 911 call. */
      }
      #OperationalExchange flow sendToIncident of Incident from dispatcher to responder {
       doc /* The dispatcher sends a responder to the incident. */
      }
      message reportCallMsg of EmergencyCall from caller to dispatcher;
      then message sendToIncidentMsg of Incident from dispatcher to responder;
     }
     part dispatchOperations : DispatchOperations {
      doc /* The operational nodes of the architecture. */
     }
    }
    package Systems {
     private import Model::Data::Incident;
     private import Model::Ops::HandleIncident::takeCall;
     private import Model::Ops::HandleIncident::sendResponders;
     #System part def EmergencySystem {
      doc /* Emergency dispatch system. */
     }
     #System part def CallSystem :> EmergencySystem {
      doc /* Part of the dispatch system that takes 911 calls. */
     }
     #System part def ResponderDispatchSystem :> EmergencySystem {
      doc /* Part of the dispatch system that sends responders to incidents. */
     }
     #SystemFunction action def AcceptCall {
      doc /* System function that takes in a 911 call. */
     }
     #SystemFunction action def DispatchResponders {
      doc /* System function that sends responders to an incident. */
     }
     part def DispatchSystems {
      doc /* The systems of the emergency dispatch architecture and their exchanges. */
      part callSystem : CallSystem {
       doc /* The call system. */
      }
      part dispatchSystem : ResponderDispatchSystem {
       doc /* The responder dispatch system. */
      }
      connect callSystem to dispatchSystem;
      flow incidentData of Incident from callSystem to dispatchSystem {
       doc /* Incident data passed from call taking to responder dispatch. */
      }
      message incidentDataMsg of Incident from callSystem to dispatchSystem;
     }
     part dispatchSystems : DispatchSystems {
      doc /* The systems of the architecture. */
     }
     flow incidentFn of Incident from AcceptCall to DispatchResponders;
     allocate AcceptCall to CallSystem;
     allocate DispatchResponders to ResponderDispatchSystem;
     allocate AcceptCall to takeCall;
     allocate DispatchResponders to sendResponders;
    }
    package Data {
     item def EmergencyCall {
      doc /* A 911 call. */
     }
     item def Incident {
      doc /* An incident that responders are sent to. */
     }
    }
    #Capability part def EmergencyDispatch {
     @Vision { text = "Take 911 calls and send responders to incidents."; }
     doc /* Capability to take 911 calls and send responders to incidents. */
    }
}

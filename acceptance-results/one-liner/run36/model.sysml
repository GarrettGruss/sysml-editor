package Model {
    private import DoDAF::*;
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe an emergency dispatch system that takes 911 calls and sends responders to incidents."; scope = "Emergency dispatch: receiving 911 calls and sending responders to incidents."; dateModified = "2026-12-03"; }
    #Capability part def EmergencyResponse {
     @Vision { text = "Every 911 call is taken and responders are sent to the incident."; }
     doc /* The ability to turn a 911 call into responders sent to the incident. */
    }
    #OperationalPerformer part def Caller {
     doc /* The person who places a 911 call to report an incident. */
    }
    #OperationalPerformer part def DispatchCenter {
     doc /*
      * The operational node that takes 911 calls and sends responders to incidents.
      */
    }
    #OperationalPerformer part def Responder {
     doc /* The unit that is sent to an incident to respond to it. */
    }
    #Capability part def TakeCalls :> EmergencyResponse {
     @Vision { text = "Every 911 call is taken."; }
     doc /* The ability to take 911 calls. */
    }
    #Capability part def SendResponders :> EmergencyResponse {
     @Vision { text = "Responders are sent to every incident."; }
     doc /* The ability to send responders to incidents. */
    }
    item def EmergencyCall {
     doc /* A 911 call reporting an incident. */
    }
    item def ResponderAssignment {
     doc /* An instruction to a responder to go to an incident. */
    }
    part def DispatchOperations {
     doc /*
      * The operational context in which a caller, the dispatch center and a responder exchange information.
      */
     part caller : Caller {
      doc /* The caller in the operational context. */
     }
     part center : DispatchCenter {
      doc /* The dispatch center in the operational context. */
     }
     part responder : Responder {
      doc /* The responder in the operational context. */
     }
     connect caller to center;
     connect center to responder;
     #OperationalExchange flow callReport of EmergencyCall from caller to center {
      doc /* The caller reports an incident to the dispatch center by 911 call. */
     }
     #OperationalExchange flow assignment of ResponderAssignment from center to responder {
      doc /* The dispatch center sends a responder to the incident. */
     }
     message callReportMsg of EmergencyCall from caller to center;
     then message assignmentMsg of ResponderAssignment from center to responder;
    }
    part dispatchOperations : DispatchOperations {
     doc /* The emergency dispatch operational context. */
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
     flow callToResponders of EmergencyCall from takeCall to sendResponders {
      doc /* The call details pass from taking the call to sending responders. */
     }
    }
    #System part def EmergencyDispatchSystem {
     doc /* The system that takes 911 calls and sends responders to incidents. */
    }
    #SystemFunction action def AnswerCall {
     doc /* The system function that answers a 911 call. */
    }
    #SystemFunction action def AssignResponders {
     doc /* The system function that assigns responders to an incident. */
    }
    allocate AnswerCall to EmergencyDispatchSystem;
    allocate AssignResponders to EmergencyDispatchSystem;
    allocate AnswerCall to HandleEmergency.takeCall;
    allocate AssignResponders to HandleEmergency.sendResponders;
    flow callData of EmergencyCall from AnswerCall to AssignResponders {
     doc /* Call details pass from answering the call to assigning responders. */
    }
}

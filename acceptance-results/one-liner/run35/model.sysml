package Model {
    private import DoDAF::*;
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe an emergency dispatch system that takes 911 calls and sends responders to incidents."; scope = "Emergency dispatch: taking 911 calls and sending responders to incidents."; dateModified = "2026-12-03"; }
    #Capability part def EmergencyDispatch {
     @Vision { text = "Take 911 calls and send responders to incidents."; }
     doc /* The capability to take 911 calls and send responders to incidents. */
    }
    #OperationalPerformer part def Caller {
     doc /* The person who places a 911 call to report an incident. */
    }
    #OperationalPerformer part def DispatchCenter {
     doc /*
      * The operational performer that takes 911 calls and sends responders to incidents.
      */
    }
    #OperationalPerformer part def Responder {
     doc /* The operational performer sent to an incident. */
    }
    item def CallReport {
     doc /* The report of an incident made in a 911 call. */
    }
    item def DispatchOrder {
     doc /* The order that sends a responder to an incident. */
    }
    #System part def DispatchSystem {
     doc /*
      * The emergency dispatch system that takes 911 calls and sends responders to incidents.
      */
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
     flow callToDispatch of CallReport from takeCall to sendResponders {
      doc /* The call report passes from taking the call to sending responders. */
     }
    }
    part def Operations {
     doc /*
      * The operational performers of the emergency dispatch architecture and the exchanges between them.
      */
     part caller : Caller {
      doc /* The caller who reports an incident. */
     }
     part dispatchCenter : DispatchCenter {
      doc /* The dispatch center that takes calls and sends responders. */
     }
     part responder : Responder {
      doc /* The responder sent to the incident. */
     }
     connect caller to dispatchCenter;
     connect dispatchCenter to responder;
     #OperationalExchange flow callReport of CallReport from caller to dispatchCenter {
      doc /* The caller reports the incident to the dispatch center. */
     }
     #OperationalExchange flow dispatchOrder of DispatchOrder from dispatchCenter to responder {
      doc /* The dispatch center orders the responder to the incident. */
     }
     message callReportMsg of CallReport from caller to dispatchCenter;
     then message dispatchOrderMsg of DispatchOrder from dispatchCenter to responder;
    }
    part operations : Operations {
     doc /* The operational performers of the emergency dispatch architecture. */
    }
    #SystemFunction action def AcceptCall {
     doc /* System function: accept a 911 call. */
    }
    #SystemFunction action def DispatchResponders {
     doc /* System function: send responders to an incident. */
    }
    allocate AcceptCall to DispatchSystem;
    allocate DispatchResponders to DispatchSystem;
    allocate AcceptCall to HandleIncident.takeCall;
    allocate DispatchResponders to HandleIncident.sendResponders;
    flow callToResponders of CallReport from Model::AcceptCall to Model::DispatchResponders {
     doc /*
      * The call report passes from accepting the call to dispatching responders.
      */
    }
}

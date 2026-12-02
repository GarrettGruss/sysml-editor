package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import ScalarValues::Integer;
    doc /*
     * Emergency dispatch architecture: takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how an emergency dispatch system answers 911 calls and sends responders to incidents."; scope = "Public safety answering point, dispatch systems and field responders for one county."; dateModified = "2026-12-02"; }
    #Capability part def EmergencyResponse {
     @Vision { text = "Every 911 call gets a responder on the way quickly."; }
     doc /* Overall ability to turn an emergency call into an on-scene response. */
    }
    #Capability part def CallHandling :> EmergencyResponse {
     @Vision { text = "Answer every 911 call and capture the caller's location and need."; }
     doc /* Ability to receive, locate and triage 911 calls. */
    }
    #Capability part def ResponderDispatch :> EmergencyResponse {
     @Vision { text = "Send the nearest suitable responder to each incident and track it to completion."; }
     doc /* Ability to choose, send and track responders for an incident. */
    }
    #OperationalPerformer part def CallTaker {
     doc /* Operator who answers 911 calls and records the incident. */
    }
    #OperationalPerformer part def Dispatcher {
     doc /* Operator who assigns responders to incidents and monitors them. */
    }
    #OperationalPerformer part def Responder {
     doc /* Field crew (fire, medical or police) sent to an incident. */
    }
    #System part def EmergencySystem {
     doc /* Generic emergency dispatch system element. */
    }
    #System part def CallSystem :> EmergencySystem {
     doc /*
      * Telephony and call-handling system that receives 911 calls and caller location.
      */
     ref item nena : NenaI3 {
      doc /* Call system conforms to NENA i3. */
     }
    }
    #System part def CadSystem :> EmergencySystem {
     doc /*
      * Computer-aided dispatch system that creates incidents and recommends responders.
      */
    }
    #System part def MobileTerminal :> EmergencySystem {
     doc /* In-vehicle terminal that delivers assignments to responders. */
    }
    item def EmergencyCall {
     doc /* A 911 call with caller location and description of the emergency. */
     attribute callerNumber : String {
      doc /* Phone number of the caller. */
     }
     attribute location : String {
      doc /* Caller location as an address or coordinates. */
     }
    }
    item def IncidentReport {
     doc /* Record of an incident created from a call. */
     attribute incidentId : String {
      doc /* Unique incident identifier. */
     }
     attribute priority : Integer {
      doc /* Priority from 1 (highest) to 5. */
     }
    }
    item def DispatchOrder {
     doc /* Instruction sending a responder to an incident. */
     attribute unitId : String {
      doc /* Identifier of the responder unit sent. */
     }
    }
    item def StatusUpdate {
     doc /* Responder status report such as en route, on scene or cleared. */
     attribute status : String {
      doc /* Responder status text. */
     }
    }
    #Standard item def NenaI3 {
     doc /* NENA i3 standard for next-generation 911 call delivery. */
     attribute id = "NENA-STA-010";
    }
    part def OperationalNodes {
     doc /* Operational performers of the dispatch enterprise and their exchanges. */
     part callTaker : CallTaker {
      doc /* The call taker role. */
     }
     part dispatcher : Dispatcher {
      doc /* The dispatcher role. */
     }
     part responder : Responder {
      doc /* The field responder role. */
     }
     connect callTaker to dispatcher;
     connect dispatcher to responder;
     #OperationalExchange flow incidentData of IncidentReport from callTaker to dispatcher {
      doc /* Call taker passes the incident report to the dispatcher. */
     }
     #OperationalExchange flow orderData of DispatchOrder from dispatcher to responder {
      doc /* Dispatcher sends a dispatch order to the responder. */
     }
     #OperationalExchange flow statusData of StatusUpdate from responder to dispatcher {
      doc /* Responder reports status back to the dispatcher. */
     }
     message incidentDataMsg of IncidentReport from callTaker to dispatcher;
     then message orderDataMsg of DispatchOrder from dispatcher to responder;
     then message statusDataMsg of StatusUpdate from responder to dispatcher;
    }
    part def DispatchSystems {
     doc /* Systems of the dispatch system of systems and their interfaces. */
     part callSystem : CallSystem {
      doc /* The call handling system. */
     }
     part cadSystem : CadSystem {
      doc /* The computer-aided dispatch system. */
     }
     part mobileTerminal : MobileTerminal {
      doc /* The in-vehicle mobile terminal. */
     }
     connect callSystem to cadSystem;
     connect cadSystem to mobileTerminal;
     flow callData of EmergencyCall from callSystem to cadSystem {
      doc /* Call details sent from the call system to CAD. */
     }
     flow orderData of DispatchOrder from cadSystem to mobileTerminal {
      doc /* Dispatch order sent from CAD to the mobile terminal. */
     }
     flow statusData of StatusUpdate from mobileTerminal to cadSystem {
      doc /* Status updates sent from the mobile terminal to CAD. */
     }
     message callDataMsg of EmergencyCall from callSystem to cadSystem;
     then message orderDataMsg of DispatchOrder from cadSystem to mobileTerminal;
     then message statusDataMsg of StatusUpdate from mobileTerminal to cadSystem;
    }
    #Organization part def Psap {
     doc /*
      * Public safety answering point organization that takes calls and dispatches.
      */
     part callTaker : CallTaker {
      doc /* Call takers staffed by the PSAP. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatchers staffed by the PSAP. */
     }
    }
    #Organization part def FieldServices {
     doc /* Fire, medical and police agencies whose crews respond to incidents. */
     part responder : Responder {
      doc /* Responder crews supplied by the field agencies. */
     }
    }
    part operations : OperationalNodes {
     doc /* The operational nodes of the dispatch enterprise. */
    }
    part dispatchSystems : DispatchSystems {
     doc /* The fielded dispatch systems. */
    }
    #OperationalActivity action def HandleEmergency {
     doc /* End-to-end handling of a 911 call from answer to responder on scene. */
     #OperationalActivity action answerCall {
      doc /* Answer the 911 call and obtain location and nature of emergency. */
     }
     #OperationalActivity action recordIncident {
      doc /* Create the incident record and set its priority. */
     }
     first answerCall then recordIncident;
     #OperationalActivity action assignResponder {
      doc /* Choose the nearest suitable responder and issue a dispatch order. */
     }
     first recordIncident then assignResponder;
     #OperationalActivity action respondToIncident {
      doc /* Travel to the incident, resolve it and report status. */
     }
     first assignResponder then respondToIncident;
     flow callFlow of EmergencyCall from answerCall to recordIncident {
      doc /* Call details pass to incident recording. */
     }
     flow incidentFlow of IncidentReport from recordIncident to assignResponder {
      doc /* Incident record passes to assignment. */
     }
     flow orderFlow of DispatchOrder from assignResponder to respondToIncident {
      doc /* Dispatch order passes to the response. */
     }
    }
    #SystemFunction action def ReceiveCallData {
     doc /* Accept the 911 call and capture caller number and location. */
    }
    #SystemFunction action def CreateIncident {
     doc /* Create and prioritise an incident record from call data. */
    }
    #SystemFunction action def RecommendUnit {
     doc /* Recommend the nearest suitable responder unit. */
    }
    #SystemFunction action def DeliverOrder {
     doc /* Deliver the dispatch order to the responder's vehicle terminal. */
    }
    flow fnCallFlow of EmergencyCall from ReceiveCallData to CreateIncident {
     doc /* Call data flows to incident creation. */
    }
    flow fnIncidentFlow of IncidentReport from CreateIncident to RecommendUnit {
     doc /* Incident record flows to unit recommendation. */
    }
    flow fnOrderFlow of DispatchOrder from RecommendUnit to DeliverOrder {
     doc /* Dispatch order flows to delivery. */
    }
    allocate ReceiveCallData to CallSystem;
    allocate CreateIncident to CadSystem;
    allocate RecommendUnit to CadSystem;
    allocate DeliverOrder to MobileTerminal;
    allocate ReceiveCallData to HandleEmergency.answerCall;
    allocate CreateIncident to HandleEmergency.recordIncident;
    allocate RecommendUnit to HandleEmergency.assignResponder;
    allocate DeliverOrder to HandleEmergency.respondToIncident;
    requirement <'REQ-1'> DispatchWithinSixtySeconds {
     doc /*
      * The system shall issue a dispatch order within 60 seconds of call answer for priority 1 incidents.
      */
    }
    satisfy DispatchWithinSixtySeconds by CadSystem;
}

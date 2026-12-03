package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import ScalarValues::Integer;
    private import Model::Standards::NenaI3;
    private import Model::Standards::Cap;
    doc /*
     * Emergency dispatch architecture: a 911 system that takes emergency calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how emergency 911 calls are received, triaged and turned into responder dispatches, to guide system acquisition."; scope = "One public safety answering point (PSAP) with its call handling and computer-aided dispatch systems and the responder agencies it dispatches."; viewpointName = "Emergency dispatch enterprise architect"; dateCreated = "2026-12-02"; dateModified = "2026-12-02"; }
    #Capability part def EmergencyResponse {
     @Vision { text = "Every 911 caller reaches help quickly and the right responders arrive at the right place."; }
     doc /*
      * Overall capability to turn an emergency call into an effective on-scene response.
      */
    }
    #Capability part def EmergencyCallHandling :> EmergencyResponse {
     @Vision { text = "Every call is answered promptly and the caller location and nature of emergency are captured."; }
     doc /*
      * Capability to answer 911 calls, locate the caller and record the incident.
      */
    }
    #Capability part def ResponderDispatch :> EmergencyResponse {
     @Vision { text = "The nearest suitable units are assigned and tracked until the incident is closed."; }
     doc /* Capability to select, assign and track responder units for an incident. */
    }
    #OperationalPerformer part def Caller {
     doc /* A member of the public who calls 911 to report an emergency. */
    }
    #OperationalPerformer part def CallTaker {
     doc /* PSAP operator who answers 911 calls and records the incident. */
    }
    #OperationalPerformer part def Dispatcher {
     doc /* PSAP operator who assigns responder units to incidents and tracks them. */
    }
    #OperationalPerformer part def FieldResponder {
     doc /*
      * Police, fire or medical crew that travels to the incident and resolves it.
      */
    }
    item def EmergencyCall {
     doc /* A 911 voice or text call with the caller's reported emergency. */
     attribute callerNumber : String {
      doc /* Telephone number the call came from. */
     }
    }
    item def IncidentReport {
     doc /* Record of an incident: location, type, priority and status. */
     attribute location : String {
      doc /* Street address or coordinates of the incident. */
     }
     attribute incidentType : String {
      doc /* Kind of emergency: fire, medical, police. */
     }
     attribute priority : Integer {
      doc /* Urgency from 1 (highest) to 5. */
     }
    }
    item def DispatchOrder {
     doc /* Instruction assigning a responder unit to an incident. */
     attribute unitId : String {
      doc /* Identifier of the unit assigned. */
     }
    }
    item def StatusUpdate {
     doc /* Report from a responder unit on its progress and position. */
     attribute status : String {
      doc /* En route, on scene, cleared. */
     }
    }
    #Organization part def Psap {
     doc /*
      * Public safety answering point: the center that receives 911 calls and dispatches responders.
      */
     part callTaker : CallTaker {
      doc /* Call takers working in the PSAP. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatchers working in the PSAP. */
     }
    }
    #Organization part def ResponderAgency {
     doc /*
      * Police, fire and emergency medical agencies that supply field responders.
      */
     part fieldResponder : FieldResponder {
      doc /* Field crews of the responder agencies. */
     }
    }
    part def OperationalNodes {
     doc /*
      * The operational performers of the emergency dispatch enterprise and their exchanges.
      */
     part caller : Caller {
      doc /* The person reporting the emergency. */
     }
     part callTaker : CallTaker {
      doc /* The operator answering the call. */
     }
     part dispatcher : Dispatcher {
      doc /* The operator assigning units. */
     }
     part fieldResponder : FieldResponder {
      doc /* The crew sent to the incident. */
     }
     connect caller to callTaker;
     connect callTaker to dispatcher;
     connect dispatcher to fieldResponder;
     #OperationalExchange flow emergencyCall of EmergencyCall from caller to callTaker {
      doc /* The caller reports the emergency to the call taker. */
     }
     #OperationalExchange flow incidentReport of IncidentReport from callTaker to dispatcher {
      doc /* The call taker hands the recorded incident to the dispatcher. */
     }
     #OperationalExchange flow dispatchOrder of DispatchOrder from dispatcher to fieldResponder {
      doc /* The dispatcher assigns a unit to the incident. */
     }
     #OperationalExchange flow statusUpdate of StatusUpdate from fieldResponder to dispatcher {
      doc /* The responder reports progress back to the dispatcher. */
     }
     message emergencyCallMsg of EmergencyCall from caller to callTaker;
     then message incidentReportMsg of IncidentReport from callTaker to dispatcher;
     then message dispatchOrderMsg of DispatchOrder from dispatcher to fieldResponder;
     then message statusUpdateMsg of StatusUpdate from fieldResponder to dispatcher;
    }
    part operations : OperationalNodes {
     doc /* The operational enterprise in use. */
    }
    #OperationalActivity action def HandleEmergency {
     doc /*
      * Operational activity: take an emergency call and send responders to resolve the incident.
      */
     action answerCall {
      doc /* Answer the 911 call and establish contact with the caller. */
     }
     action recordIncident {
      doc /* Capture location, type and priority of the incident. */
     }
     first answerCall then recordIncident;
     action assignUnit {
      doc /* Select the nearest suitable unit and send the dispatch order. */
     }
     first recordIncident then assignUnit;
     action resolveIncident {
      doc /* Travel to the scene, resolve the incident and report status. */
     }
     first assignUnit then resolveIncident;
     flow incidentToAssign of IncidentReport from recordIncident to assignUnit {
      doc /* The recorded incident feeds unit assignment. */
     }
     flow orderToResolve of DispatchOrder from assignUnit to resolveIncident {
      doc /* The dispatch order sends the unit to the scene. */
     }
    }
    #System part def EmergencySystem {
     doc /*
      * Generic emergency response system from which the PSAP systems specialise.
      */
    }
    #System part def CallHandlingSystem :> EmergencySystem {
     doc /*
      * Telephony and call-routing system that receives 911 calls and locates callers.
      */
     ref item callDeliveryStandard : NenaI3 {
      doc /* Call delivery standard the call handling system conforms to. */
     }
    }
    #System part def DispatchSystem :> EmergencySystem {
     doc /*
      * Computer-aided dispatch system that records incidents and recommends and tracks units.
      */
     ref item alertingStandard : Cap {
      doc /* Alerting standard the dispatch system conforms to. */
     }
    }
    #System part def MobileTerminal :> EmergencySystem {
     doc /*
      * Vehicle-mounted terminal that delivers dispatch orders and sends unit status.
      */
    }
    part def DispatchSystems {
     doc /* The systems of the emergency dispatch architecture and their interfaces. */
     part callHandling : CallHandlingSystem {
      doc /* The PSAP call handling system. */
     }
     part dispatch : DispatchSystem {
      doc /* The PSAP computer-aided dispatch system. */
     }
     part terminal : MobileTerminal {
      doc /* The responder vehicle terminal. */
     }
     connect callHandling to dispatch;
     connect dispatch to terminal;
     flow callData of IncidentReport from callHandling to dispatch {
      doc /* Call and location data passed from call handling to dispatch. */
     }
     flow orders of DispatchOrder from dispatch to terminal {
      doc /* Dispatch orders sent to the vehicle terminal. */
     }
     flow unitStatus of StatusUpdate from terminal to dispatch {
      doc /* Unit status and position returned to dispatch. */
     }
     message callDataMsg of IncidentReport from callHandling to dispatch;
     then message ordersMsg of DispatchOrder from dispatch to terminal;
     then message unitStatusMsg of StatusUpdate from terminal to dispatch;
    }
    part systems : DispatchSystems {
     doc /* The fielded systems of the emergency dispatch architecture. */
    }
    #SystemFunction action ReceiveCall {
     doc /*
      * Accept a 911 call, determine the caller location and present it to the call taker.
      */
    }
    #SystemFunction action CreateIncident {
     doc /* Create and store an incident record from call data. */
    }
    #SystemFunction action RecommendUnit {
     doc /*
      * Rank available units by distance and capability and issue a dispatch order.
      */
    }
    #SystemFunction action DeliverOrder {
     doc /* Show the dispatch order to the crew and return unit status. */
    }
    flow callToIncident of EmergencyCall from ReceiveCall to CreateIncident {
     doc /* Call data passes to incident creation. */
    }
    flow incidentToRecommend of IncidentReport from CreateIncident to RecommendUnit {
     doc /* The incident record drives unit recommendation. */
    }
    flow recommendToDeliver of DispatchOrder from RecommendUnit to DeliverOrder {
     doc /* The dispatch order goes to the vehicle terminal. */
    }
    allocate ReceiveCall to CallHandlingSystem;
    allocate CreateIncident to DispatchSystem;
    allocate RecommendUnit to DispatchSystem;
    allocate DeliverOrder to MobileTerminal;
    allocate ReceiveCall to HandleEmergency.answerCall;
    allocate CreateIncident to HandleEmergency.recordIncident;
    allocate RecommendUnit to HandleEmergency.assignUnit;
    allocate DeliverOrder to HandleEmergency.resolveIncident;
    package Standards {
     doc /* Standards cited by the architecture. */
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for next-generation 911 call delivery and location. */
      attribute id = "NENA-STA-010";
     }
     #Standard item def Cap {
      doc /* OASIS Common Alerting Protocol for emergency messages between agencies. */
      attribute id = "OASIS-CAP-1.2";
     }
    }
    requirement <'REQ-1'> AnswerWithinTenSeconds {
     doc /*
      * The call handling system shall present 90 percent of 911 calls to a call taker within 10 seconds of arrival.
      */
    }
    requirement <'REQ-2'> DispatchWithinSixtySeconds {
     doc /*
      * The dispatch system shall issue a dispatch order within 60 seconds of the incident record being completed for high-priority incidents.
      */
    }
    satisfy AnswerWithinTenSeconds by CallHandlingSystem;
    satisfy DispatchWithinSixtySeconds by DispatchSystem;
}

package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import ScalarValues::Integer;
    doc /*
     * Emergency dispatch architecture: takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how a 911 emergency dispatch system receives calls and dispatches responders to incidents."; scope = "Call intake at the public safety answering point, incident dispatch, and responder coordination in one jurisdiction."; dateModified = "2026-12-02"; }
    #Capability part def EmergencyResponse {
     @Vision { text = "Every 911 call is answered and the right responders reach the incident quickly."; }
     doc /*
      * Capability to save lives and property by answering emergency calls and sending responders.
      */
    }
    #Capability part def CallHandling :> EmergencyResponse {
     @Vision { text = "Answer 911 calls and capture caller location and nature of emergency."; }
     doc /*
      * Capability to answer and locate 911 callers and record their emergencies.
      */
    }
    #Capability part def ResponderDispatch :> EmergencyResponse {
     @Vision { text = "Send the nearest suitable responders to each incident and track them until resolved."; }
     doc /* Capability to select, send and track responders for an incident. */
    }
    #OperationalPerformer part def Caller {
     doc /* Member of the public who reports an emergency by calling 911. */
    }
    #OperationalPerformer part def CallTaker {
     doc /* Operator who answers 911 calls and records the emergency. */
    }
    #OperationalPerformer part def Dispatcher {
     doc /* Operator who selects and sends responders to an incident. */
    }
    #OperationalPerformer part def Responder {
     doc /* Police, fire or medical unit that travels to and handles the incident. */
    }
    #Organization part def Psap {
     doc /*
      * Public safety answering point that receives 911 calls and dispatches responders.
      */
     part callTaker : CallTaker {
      doc /* Call taker staffing the PSAP. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatcher staffing the PSAP. */
     }
    }
    #Organization part def ResponderAgency {
     doc /* Police, fire and emergency medical agencies that field responder units. */
     part unit : Responder {
      doc /* Responder unit fielded by the agency. */
     }
    }
    part def OperationalNodes {
     doc /* Container of the operational performers and their exchanges. */
     part caller : Caller {
      doc /* The person reporting the emergency. */
     }
     part callTaker : CallTaker {
      doc /* The operator answering the call. */
     }
     part dispatcher : Dispatcher {
      doc /* The operator dispatching responders. */
     }
     part responder : Responder {
      doc /* The responder unit sent to the incident. */
     }
     connect caller to callTaker;
     connect callTaker to dispatcher;
     connect dispatcher to responder;
     #OperationalExchange flow emergencyCall of EmergencyCall from caller to callTaker {
      doc /* Caller reports the emergency by phone. */
     }
     #OperationalExchange flow incidentReport of IncidentReport from callTaker to dispatcher {
      doc /* Call taker passes the incident record to the dispatcher. */
     }
     #OperationalExchange flow dispatchOrder of DispatchOrder from dispatcher to responder {
      doc /* Dispatcher orders a responder unit to the incident. */
     }
     #OperationalExchange flow statusUpdate of StatusUpdate from responder to dispatcher {
      doc /* Responder reports its status to the dispatcher. */
     }
     message emergencyCallMsg of EmergencyCall from caller to callTaker;
     then message incidentReportMsg of IncidentReport from callTaker to dispatcher;
     then message dispatchOrderMsg of DispatchOrder from dispatcher to responder;
     then message statusUpdateMsg of StatusUpdate from responder to dispatcher;
    }
    item def EmergencyCall {
     doc /* A 911 voice call with caller number and location. */
     attribute callerNumber : String;
     attribute location : String;
    }
    item def IncidentReport {
     doc /* Record of an incident: type, location, priority and status. */
     attribute incidentType : String;
     attribute priority : Integer;
    }
    item def DispatchOrder {
     doc /* Instruction to a responder unit to go to an incident. */
     attribute unitId : String;
    }
    item def StatusUpdate {
     doc /* Responder status report: en route, on scene, cleared. */
     attribute status : String;
    }
    #Standard item def Nena_i3 {
     doc /* NENA i3 standard for next generation 911 call delivery. */
     attribute id = "NENA-STA-010";
    }
    part operationalNodes : OperationalNodes {
     doc /* The operational nodes of the emergency dispatch architecture. */
    }
    #OperationalActivity action def ReceiveCall {
     doc /* Answer a 911 call and obtain caller location and nature of emergency. */
    }
    #OperationalActivity action def CreateIncident {
     doc /* Record the emergency as an incident with type and priority. */
    }
    #OperationalActivity action def AssignResponder {
     doc /* Select the nearest suitable responder unit for the incident. */
    }
    #OperationalActivity action def TrackResponse {
     doc /* Monitor responder status until the incident is closed. */
    }
    #System part def EmergencySystem {
     doc /* Generic emergency-services information system. */
    }
    #System part def CallHandlingSystem :> EmergencySystem {
     doc /* Telephony system that answers 911 calls and delivers caller location. */
    }
    #System part def CadSystem :> EmergencySystem {
     doc /*
      * Computer-aided dispatch system that stores incidents and recommends units.
      */
    }
    #System part def RadioSystem {
     doc /* Radio network that carries dispatch orders and status to field units. */
    }
    #System part def MobileTerminal {
     doc /* In-vehicle terminal that shows orders and sends unit status. */
    }
    part def DispatchSystems {
     doc /*
      * Container of the systems of the emergency dispatch architecture and their interfaces.
      */
     part callSystem : CallHandlingSystem {
      doc /* The 911 call handling system. */
     }
     part cad : CadSystem {
      doc /* The computer-aided dispatch system. */
     }
     part radio : RadioSystem {
      doc /* The responder radio network. */
     }
     part terminal : MobileTerminal {
      doc /* The in-vehicle mobile terminal. */
     }
     connect callSystem to cad;
     connect cad to radio;
     connect radio to terminal;
     flow callData of EmergencyCall from callSystem to cad {
      doc /* Call and location data delivered to the dispatch system. */
     }
     flow orderData of DispatchOrder from cad to radio {
      doc /* Dispatch orders sent to the radio network. */
     }
     flow orderDelivery of DispatchOrder from radio to terminal {
      doc /* Dispatch orders delivered to the unit terminal. */
     }
     flow statusData of StatusUpdate from terminal to radio {
      doc /* Unit status sent back over the radio network. */
     }
     flow statusRelay of StatusUpdate from radio to cad {
      doc /* Unit status relayed to the dispatch system. */
     }
     message callDataMsg of EmergencyCall from callSystem to cad;
     then message orderDataMsg of DispatchOrder from cad to radio;
     then message orderDeliveryMsg of DispatchOrder from radio to terminal;
     then message statusDataMsg of StatusUpdate from terminal to radio;
     then message statusRelayMsg of StatusUpdate from radio to cad;
     ref item callStandard : Nena_i3 {
      doc /* Call delivery to the PSAP follows NENA i3. */
     }
    }
    part dispatchSystems : DispatchSystems {
     doc /* The systems of the emergency dispatch architecture. */
    }
    #SystemFunction action def AnswerCall {
     doc /* Answer the 911 call and capture caller number and location. */
    }
    #SystemFunction action def StoreIncident {
     doc /* Create and store the incident record. */
    }
    #SystemFunction action def RecommendUnit {
     doc /* Recommend the nearest available unit for an incident. */
    }
    #SystemFunction action def TransmitOrder {
     doc /* Transmit the dispatch order over the radio network. */
    }
    #SystemFunction action def ReportStatus {
     doc /* Send unit status from the terminal back to dispatch. */
    }
    allocate AnswerCall to CallHandlingSystem;
    allocate StoreIncident to CadSystem;
    allocate RecommendUnit to CadSystem;
    allocate TransmitOrder to RadioSystem;
    allocate ReportStatus to MobileTerminal;
    allocate AnswerCall to ReceiveCall;
    allocate StoreIncident to CreateIncident;
    allocate RecommendUnit to AssignResponder;
    allocate TransmitOrder to AssignResponder;
    allocate ReportStatus to TrackResponse;
    flow callToIncident of EmergencyCall from AnswerCall to StoreIncident;
    flow incidentToUnit of IncidentReport from StoreIncident to RecommendUnit;
    flow unitToOrder of DispatchOrder from RecommendUnit to TransmitOrder;
    flow orderToStatus of DispatchOrder from TransmitOrder to ReportStatus;
    requirement AnswerWithinTenSeconds {
     doc /*
      * The call handling system shall present 90 percent of 911 calls to a call taker within 10 seconds.
      */
    }
    requirement DispatchWithinSixtySeconds {
     doc /*
      * The dispatch system shall send a dispatch order to a responder within 60 seconds of call answer for 90 percent of priority 1 incidents.
      */
    }
    satisfy AnswerWithinTenSeconds by CallHandlingSystem;
    satisfy DispatchWithinSixtySeconds by CadSystem;
}

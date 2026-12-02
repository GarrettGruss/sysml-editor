package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import ScalarValues::Integer;
    doc /*
     * Emergency dispatch architecture: takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how an emergency dispatch system takes 911 calls and sends responders to incidents."; scope = "911 call intake, incident classification, responder dispatch and incident closure for one public safety answering point and its responder agencies."; viewpointName = "Emergency dispatch operations"; dateCreated = "2026-12-02"; dateModified = "2026-12-02"; }
    #Capability part def EmergencyResponse {
     @Vision { text = "Every 911 caller reaches a call taker quickly and the right responder arrives at the incident as fast as possible."; }
     doc /*
      * Capability to receive emergency requests from the public and deliver a timely responder to each incident.
      */
    }
    #Capability part def CallHandling :> EmergencyResponse {
     @Vision { text = "No 911 call goes unanswered and every call is located and recorded."; }
     doc /*
      * Capability to answer 911 calls, locate the caller and record the emergency.
      */
    }
    #Capability part def ResponderDispatch :> EmergencyResponse {
     @Vision { text = "The closest suitable responder is assigned within seconds and tracked until the incident closes."; }
     doc /* Capability to select, assign and track responders sent to an incident. */
    }
    #OperationalPerformer part def Caller {
     doc /* Member of the public who reports an emergency by calling 911. */
    }
    #OperationalPerformer part def CallTaker {
     doc /*
      * Public safety telecommunicator who answers 911 calls and records the emergency.
      */
    }
    #OperationalPerformer part def Dispatcher {
     doc /* Operator who selects responders for an incident and sends them. */
    }
    #OperationalPerformer part def Responder {
     doc /* Police, fire or medical unit sent to an incident. */
    }
    #Organization part def Psap {
     doc /*
      * Public safety answering point that receives 911 calls and dispatches responders.
      */
     part callTaker : CallTaker {
      doc /* Call taker staff of the PSAP. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatcher staff of the PSAP. */
     }
    }
    #Organization part def ResponderAgency {
     doc /*
      * Police, fire and emergency medical agencies that operate the responder units.
      */
     part responder : Responder {
      doc /* Responder units of the agencies. */
     }
    }
    item def EmergencyReport {
     doc /*
      * Description of an emergency given by a caller: what, where and who is affected.
      */
     attribute location : String {
      doc /* Street address or coordinates of the emergency. */
     }
     attribute emergencyType : String {
      doc /* Kind of emergency reported: police, fire or medical. */
     }
    }
    item def IncidentRecord {
     doc /*
      * Record of an incident with its location, type, priority and assigned units.
      */
     attribute incidentId : String {
      doc /* Unique identifier of the incident. */
     }
     attribute priority : Integer {
      doc /* Priority from 1 (life threatening) to 5 (routine). */
     }
    }
    item def DispatchOrder {
     doc /* Order sent to a responder unit to go to an incident. */
     attribute unitId : String {
      doc /* Identifier of the responder unit being sent. */
     }
    }
    item def StatusUpdate {
     doc /* Status report from a responder unit: en route, on scene, cleared. */
     attribute status : String {
      doc /* Unit status: en route, on scene or cleared. */
     }
    }
    part def DispatchOperations {
     doc /*
      * Container of the operational performers and their exchanges in a 911 emergency.
      */
     part caller : Caller {
      doc /* The person reporting the emergency. */
     }
     part callTaker : CallTaker {
      doc /* The call taker who answers the call. */
     }
     part dispatcher : Dispatcher {
      doc /* The dispatcher who assigns responders. */
     }
     part responder : Responder {
      doc /* The responder unit sent to the incident. */
     }
     connect caller to callTaker;
     connect callTaker to dispatcher;
     connect dispatcher to responder;
     #OperationalExchange flow reportEmergency of EmergencyReport from caller to callTaker {
      doc /* The caller describes the emergency to the call taker. */
     }
     #OperationalExchange flow handOffIncident of IncidentRecord from callTaker to dispatcher {
      doc /* The call taker passes the incident record to the dispatcher. */
     }
     #OperationalExchange flow sendUnit of DispatchOrder from dispatcher to responder {
      doc /* The dispatcher orders a responder unit to the incident. */
     }
     #OperationalExchange flow reportStatus of StatusUpdate from responder to dispatcher {
      doc /* The responder reports its status to the dispatcher. */
     }
     message reportEmergencyMsg of EmergencyReport from caller to callTaker;
     then message handOffIncidentMsg of IncidentRecord from callTaker to dispatcher;
     then message sendUnitMsg of DispatchOrder from dispatcher to responder;
     then message reportStatusMsg of StatusUpdate from responder to dispatcher;
    }
    part dispatchOperations : DispatchOperations {
     doc /* The operational architecture of emergency dispatch. */
    }
    #OperationalActivity action def ReceiveEmergencyCall {
     doc /*
      * Answer a 911 call and record the caller's location and the nature of the emergency.
      */
    }
    #OperationalActivity action def ClassifyIncident {
     doc /* Decide the incident type and priority and create the incident record. */
    }
    #OperationalActivity action def AssignResponder {
     doc /*
      * Select the closest suitable responder unit for the incident and order it to go.
      */
    }
    #OperationalActivity action def TrackResponse {
     doc /*
      * Follow responder status until the incident is cleared and close the incident record.
      */
    }
    #OperationalActivity action def HandleEmergency {
     doc /* End-to-end handling of an emergency from 911 call to incident closure. */
     action receive : ReceiveEmergencyCall {
      doc /* Step: receive the call. */
     }
     first start then receive;
     action classify : ClassifyIncident {
      doc /* Step: classify the incident. */
     }
     first receive then classify;
     action 'assign' : AssignResponder {
      doc /* Step: assign a responder. */
     }
     first classify then 'assign';
     action track : TrackResponse {
      doc /* Step: track the response. */
     }
     first track then done;
     first 'assign' then track;
    }
    #System part def CallHandlingSystem {
     doc /*
      * Telephony system that receives 911 calls, delivers caller location and presents them to call takers.
      */
    }
    #System part def CadSystem {
     doc /*
      * Computer-aided dispatch system that keeps incident records, recommends units and tracks their status.
      */
    }
    #System part def RadioSystem {
     doc /*
      * Land mobile radio network that carries dispatch orders and status messages to and from responder units.
      */
    }
    #System part def VehicleTerminal {
     doc /*
      * Mobile data terminal in a responder vehicle that shows orders and sends unit status.
      */
    }
    part def DispatchSystems {
     doc /* Container of the dispatch systems and their interfaces. */
     part callSystem : CallHandlingSystem {
      doc /* The call handling system in use. */
     }
     part cad : CadSystem {
      doc /* The computer-aided dispatch system in use. */
     }
     part radio : RadioSystem {
      doc /* The radio network in use. */
     }
     part terminal : VehicleTerminal {
      doc /* The vehicle terminal in use. */
     }
     connect callSystem to cad;
     connect cad to radio;
     connect radio to terminal;
     flow callData of EmergencyReport from callSystem to cad {
      doc /* Caller location and call details passed to the dispatch system. */
     }
     flow orderData of DispatchOrder from cad to radio {
      doc /* Dispatch order passed to the radio network. */
     }
     flow orderRelay of DispatchOrder from radio to terminal {
      doc /* Dispatch order relayed over radio to the vehicle terminal. */
     }
     flow statusUp of StatusUpdate from terminal to radio {
      doc /* Unit status sent from the vehicle terminal over radio. */
     }
     flow statusRelay of StatusUpdate from radio to cad {
      doc /* Unit status relayed from the radio network to the dispatch system. */
     }
     message callDataMsg of EmergencyReport from callSystem to cad;
     then message orderDataMsg of DispatchOrder from cad to radio;
     then message orderRelayMsg of DispatchOrder from radio to terminal;
     then message statusUpMsg of StatusUpdate from terminal to radio;
     then message statusRelayMsg of StatusUpdate from radio to cad;
     ref item callStandard : NenaI3 {
      doc /* Call delivery standard the call handling system follows. */
     }
    }
    part dispatchSystems : DispatchSystems {
     doc /* The system architecture of emergency dispatch. */
    }
    #SystemFunction action def PresentCall {
     doc /* Answer the 911 call, present caller location and capture call details. */
    }
    #SystemFunction action def CreateIncident {
     doc /* Create the incident record from call data and compute its priority. */
    }
    #SystemFunction action def RecommendUnit {
     doc /*
      * Recommend the closest available responder unit and issue the dispatch order.
      */
    }
    #SystemFunction action def RelayOrder {
     doc /* Carry the dispatch order over the radio network to the responder unit. */
    }
    #SystemFunction action def ReportUnitStatus {
     doc /* Show the order to the crew and send the unit status back to dispatch. */
    }
    flow fnCallData of EmergencyReport from PresentCall to CreateIncident {
     doc /* Call details passed to incident creation. */
    }
    flow fnIncident of IncidentRecord from CreateIncident to RecommendUnit {
     doc /* Incident record passed to unit recommendation. */
    }
    flow fnOrder of DispatchOrder from RecommendUnit to RelayOrder {
     doc /* Dispatch order passed to the radio relay. */
    }
    flow fnRelayedOrder of DispatchOrder from RelayOrder to ReportUnitStatus {
     doc /* Relayed order shown to the responder crew. */
    }
    allocate PresentCall to CallHandlingSystem;
    allocate CreateIncident to CadSystem;
    allocate RecommendUnit to CadSystem;
    allocate RelayOrder to RadioSystem;
    allocate ReportUnitStatus to VehicleTerminal;
    allocate PresentCall to ReceiveEmergencyCall;
    allocate CreateIncident to ClassifyIncident;
    allocate RecommendUnit to AssignResponder;
    allocate ReportUnitStatus to TrackResponse;
    #Standard item def NenaI3 {
     doc /* NENA i3 standard for IP-based next generation 911 call delivery. */
     attribute id = "NENA-STA-010" {
      doc /* Standard identifier. */
     }
    }
    requirement <'R1'> AnswerWithinTenSeconds {
     doc /*
      * The system shall present 90 percent of 911 calls to a call taker within 10 seconds of arrival.
      */
    }
    requirement <'R2'> DispatchWithinSixtySeconds {
     doc /*
      * The system shall issue a dispatch order within 60 seconds of incident creation for priority 1 incidents.
      */
    }
    satisfy AnswerWithinTenSeconds by PresentCall;
    satisfy DispatchWithinSixtySeconds by RecommendUnit;
    allocate RelayOrder to AssignResponder;
}

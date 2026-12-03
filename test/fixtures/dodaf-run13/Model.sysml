package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import ScalarValues::Integer;
    doc /*
     * Emergency dispatch architecture: takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how an emergency dispatch system takes 911 calls and sends responders to incidents."; scope = "Public safety answering point, dispatch center and field responders for one jurisdiction."; viewpointName = "Emergency Dispatch Architect"; dateCreated = "2026-12-02"; dateModified = "2026-12-02"; }
    #Capability part def EmergencyResponse {
     @Vision { text = "Every 911 caller gets timely, appropriate help."; }
     doc /* Ability to receive an emergency report and deliver help to the scene. */
    }
    #Capability part def CallHandling :> EmergencyResponse {
     @Vision { text = "Answer every call within seconds and capture an accurate location."; }
     doc /*
      * Ability to answer 911 calls and capture the caller's location and emergency details.
      */
    }
    #Capability part def ResponderDispatch :> EmergencyResponse {
     @Vision { text = "Send the nearest suitable responder to every incident."; }
     doc /* Ability to select, send and track responders for an incident. */
    }
    #OperationalPerformer part def Caller {
     doc /* A member of the public reporting an emergency by phone. */
    }
    #OperationalPerformer part def CallTaker {
     doc /* Answers 911 calls and records the incident details. */
    }
    #OperationalPerformer part def Dispatcher {
     doc /* Selects and sends responders to an incident and tracks them. */
    }
    #OperationalPerformer part def Responder {
     doc /* Police, fire or medical crew that travels to and handles the incident. */
    }
    #Organization part def Psap {
     doc /*
      * Public safety answering point that receives 911 calls and dispatches responders.
      */
     part callTaker : CallTaker {
      doc /* The call-taker role staffed by the answering point. */
     }
     part dispatcher : Dispatcher {
      doc /* The dispatcher role staffed by the answering point. */
     }
    }
    #Organization part def ResponderAgency {
     doc /*
      * Police, fire and emergency medical agencies that supply field responders.
      */
     part responder : Responder {
      doc /* The field responder role supplied by the agency. */
     }
    }
    item def EmergencyReport {
     doc /* Spoken or data report of an emergency from a caller. */
     attribute callerNumber : String {
      doc /* Phone number the call came from. */
     }
    }
    item def IncidentRecord {
     doc /* Structured record of an incident held by the dispatch center. */
     attribute incidentId : String {
      doc /* Unique incident number. */
     }
     attribute location : String {
      doc /* Street address or coordinates of the incident. */
     }
     attribute priority : Integer {
      doc /* Urgency level from 1 (highest) to 5. */
     }
    }
    item def DispatchOrder {
     doc /* Instruction sent to a responder to go to an incident. */
     attribute unitId : String {
      doc /* Identifier of the responding unit. */
     }
    }
    item def StatusUpdate {
     doc /* Responder status and progress report. */
    }
    part def OperationalNodes {
     doc /*
      * The operational performers of the emergency dispatch operation and their exchanges.
      */
     part caller : Caller {
      doc /* The caller performer. */
     }
     part callTaker : CallTaker {
      doc /* The call-taker performer. */
     }
     part dispatcher : Dispatcher {
      doc /* The dispatcher performer. */
     }
     part responder : Responder {
      doc /* The responder performer. */
     }
     connect caller to callTaker;
     connect callTaker to dispatcher;
     connect dispatcher to responder;
     #OperationalExchange flow reportEmergency of EmergencyReport from caller to callTaker {
      doc /* Caller reports the emergency to the call-taker. */
     }
     #OperationalExchange flow handOffIncident of IncidentRecord from callTaker to dispatcher {
      doc /* Call-taker passes the incident record to the dispatcher. */
     }
     #OperationalExchange flow sendOrder of DispatchOrder from dispatcher to responder {
      doc /* Dispatcher sends the dispatch order to the responder. */
     }
     #OperationalExchange flow reportStatus of StatusUpdate from responder to dispatcher {
      doc /* Responder reports status back to the dispatcher. */
     }
     message report of EmergencyReport from caller to callTaker;
     then message handOff of IncidentRecord from callTaker to dispatcher;
     then message order of DispatchOrder from dispatcher to responder;
     then message status of StatusUpdate from responder to dispatcher;
    }
    part operations : OperationalNodes {
     doc /* The emergency dispatch operation. */
    }
    #OperationalActivity action def AnswerCall {
     doc /* Answer the incoming 911 call and greet the caller. */
    }
    #OperationalActivity action def CaptureIncidentDetails {
     doc /* Obtain location, nature and priority of the emergency from the caller. */
    }
    #OperationalActivity action def SelectResponder {
     doc /* Choose the nearest suitable responder for the incident. */
    }
    #OperationalActivity action def DispatchResponder {
     doc /* Send the dispatch order to the chosen responder. */
    }
    #OperationalActivity action def TrackResponse {
     doc /* Monitor responder status until the incident is closed. */
    }
    #OperationalActivity action def HandleEmergency {
     doc /* End-to-end handling of an emergency from call to incident closure. */
     action answer : AnswerCall {
      doc /* Step: answer the call. */
     }
     first start then answer;
     action capture : CaptureIncidentDetails {
      doc /* Step: capture incident details. */
     }
     first answer then capture;
     action select : SelectResponder {
      doc /* Step: select a responder. */
     }
     first capture then select;
     action dispatch : DispatchResponder {
      doc /* Step: dispatch the responder. */
     }
     first select then dispatch;
     action track : TrackResponse {
      doc /* Step: track the response. */
     }
     first track then done;
     first dispatch then track;
    }
    #System part def CallSystem {
     doc /* Next-generation 911 telephony system that terminates emergency calls. */
     ref item callStandard : NenaI3 {
      doc /* Call delivery standard the call system follows. */
     }
    }
    #System part def DispatchSystem {
     doc /*
      * Computer-aided dispatch system that holds incidents and recommends units.
      */
     ref item alertStandard : CapCoding {
      doc /* Alert message standard the dispatch system follows. */
     }
    }
    #System part def MobileTerminal {
     doc /*
      * Vehicle-mounted terminal that receives dispatch orders and sends unit status.
      */
    }
    part def DispatchSystems {
     doc /* The systems of the emergency dispatch architecture and their interfaces. */
     part callSystem : CallSystem {
      doc /* The 911 call system. */
     }
     part dispatchSystem : DispatchSystem {
      doc /* The computer-aided dispatch system. */
     }
     part mobileTerminal : MobileTerminal {
      doc /* The responder mobile terminal. */
     }
     connect callSystem to dispatchSystem;
     connect dispatchSystem to mobileTerminal;
     flow callData of EmergencyReport from callSystem to dispatchSystem {
      doc /* Call data and caller location sent to the dispatch system. */
     }
     flow orderData of DispatchOrder from dispatchSystem to mobileTerminal {
      doc /* Dispatch order sent to the mobile terminal. */
     }
     flow statusData of StatusUpdate from mobileTerminal to dispatchSystem {
      doc /* Unit status sent back to the dispatch system. */
     }
     message callDataMsg of EmergencyReport from callSystem to dispatchSystem;
     then message orderMsg of DispatchOrder from dispatchSystem to mobileTerminal;
     then message statusMsg of StatusUpdate from mobileTerminal to dispatchSystem;
    }
    part systems : DispatchSystems {
     doc /* The emergency dispatch systems. */
    }
    #SystemFunction action def ReceiveCallSignal {
     doc /* Terminate the incoming call and deliver caller location and audio. */
    }
    #SystemFunction action def RecordIncident {
     doc /* Create and store the incident record. */
    }
    #SystemFunction action def RecommendUnit {
     doc /* Rank available units by distance and capability for the incident. */
    }
    #SystemFunction action def TransmitOrder {
     doc /* Send the dispatch order to the unit's terminal. */
    }
    #SystemFunction action def ReportUnitStatus {
     doc /* Capture and send the unit's status and position. */
    }
    flow fnCallData of EmergencyReport from ReceiveCallSignal to RecordIncident {
     doc /* Call data passes to incident recording. */
    }
    flow fnIncident of IncidentRecord from RecordIncident to RecommendUnit {
     doc /* Incident record passes to unit recommendation. */
    }
    flow fnOrder of DispatchOrder from RecommendUnit to TransmitOrder {
     doc /* Selected unit's order passes to transmission. */
    }
    flow fnStatus of StatusUpdate from ReportUnitStatus to RecordIncident {
     doc /* Unit status updates the incident record. */
    }
    allocate ReceiveCallSignal to CallSystem;
    allocate RecordIncident to DispatchSystem;
    allocate RecommendUnit to DispatchSystem;
    allocate TransmitOrder to DispatchSystem;
    allocate ReportUnitStatus to MobileTerminal;
    allocate ReceiveCallSignal to AnswerCall;
    allocate RecordIncident to CaptureIncidentDetails;
    allocate RecommendUnit to SelectResponder;
    allocate TransmitOrder to DispatchResponder;
    allocate ReportUnitStatus to TrackResponse;
    #Standard item def NenaI3 {
     doc /* NENA i3 standard for next-generation 911 call delivery. */
     attribute id = "NENA-STA-010";
    }
    #Standard item def CapCoding {
     doc /* OASIS Common Alerting Protocol for alert and incident messages. */
     attribute id = "OASIS-CAP-1.2";
    }
    requirement <'R1'> AnswerWithinTenSeconds {
     doc /*
      * The call system shall deliver 90 percent of 911 calls to a call-taker within 10 seconds of arrival.
      */
    }
    requirement <'R2'> DispatchWithinSixtySeconds {
     doc /*
      * The dispatch system shall transmit a dispatch order within 60 seconds of the incident record being completed.
      */
    }
    satisfy AnswerWithinTenSeconds by CallSystem;
    satisfy DispatchWithinSixtySeconds by DispatchSystem;
}

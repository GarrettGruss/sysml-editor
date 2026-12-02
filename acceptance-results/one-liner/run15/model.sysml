package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import ScalarValues::Integer;
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe the operational and system architecture of an emergency dispatch system that answers 911 calls and dispatches responders to incidents."; scope = "911 call intake, incident classification, responder dispatch and incident closure for one public safety answering point and its responder agencies."; viewpointName = "Emergency Dispatch Enterprise Viewpoint"; dateCreated = "2026-12-02"; dateModified = "2026-12-02"; }
    #Capability part def EmergencyResponse {
     @Vision { text = "Every emergency reported by phone receives the right help quickly."; }
     doc /* Overall capability to respond to emergencies reported by the public. */
    }
    #Capability part def CallHandling :> EmergencyResponse {
     @Vision { text = "Every 911 call is answered and located without delay."; }
     doc /*
      * Capability to answer 911 calls and capture the nature and location of the emergency.
      */
    }
    #Capability part def ResponderDispatch :> EmergencyResponse {
     @Vision { text = "The closest suitable responder is sent and tracked until the incident is closed."; }
     doc /* Capability to select, send and track responders for an incident. */
    }
    #OperationalPerformer part def Caller {
     doc /* Member of the public who reports an emergency by calling 911. */
    }
    #OperationalPerformer part def CallTaker {
     doc /* Operator who answers 911 calls and records the incident details. */
    }
    #OperationalPerformer part def Dispatcher {
     doc /*
      * Operator who selects and sends responders to an incident and tracks them.
      */
    }
    #OperationalPerformer part def Responder {
     doc /*
      * Police, fire or medical unit that travels to an incident and provides help.
      */
    }
    #Organization part def Psap {
     doc /*
      * Public safety answering point that receives 911 calls and dispatches responders.
      */
     part callTaker : CallTaker {
      doc /* Call takers working in the PSAP. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatchers working in the PSAP. */
     }
    }
    #Organization part def ResponderAgency {
     doc /* Police, fire and emergency medical agencies that supply responders. */
     part responder : Responder {
      doc /* Responder units belonging to the agency. */
     }
    }
    part def OperationalNodes {
     doc /* The operational performers and their exchanges during an emergency. */
     part caller : Caller {
      doc /* The person reporting the emergency. */
     }
     part callTaker : CallTaker {
      doc /* The call taker who answers the call. */
     }
     part dispatcher : Dispatcher {
      doc /* The dispatcher who sends responders. */
     }
     part responder : Responder {
      doc /* The responder unit sent to the incident. */
     }
     connect caller to callTaker;
     connect callTaker to dispatcher;
     connect dispatcher to responder;
     #OperationalExchange flow emergencyCall of EmergencyCall from caller to callTaker {
      doc /* The caller reports the emergency by voice. */
     }
     #OperationalExchange flow incidentRecord of IncidentRecord from callTaker to dispatcher {
      doc /* The call taker passes the classified incident to the dispatcher. */
     }
     #OperationalExchange flow dispatchOrder of DispatchOrder from dispatcher to responder {
      doc /* The dispatcher orders a responder to the incident. */
     }
     #OperationalExchange flow statusReport of StatusReport from responder to dispatcher {
      doc /* The responder reports status back to the dispatcher. */
     }
     message emergencyCallMsg of EmergencyCall from caller to callTaker;
     then message incidentRecordMsg of IncidentRecord from callTaker to dispatcher;
     then message dispatchOrderMsg of DispatchOrder from dispatcher to responder;
     then message statusReportMsg of StatusReport from responder to dispatcher;
    }
    item def EmergencyCall {
     doc /* A 911 call with the caller's report of an emergency. */
     attribute callerNumber : String {
      doc /* Telephone number of the caller. */
     }
     attribute reportedLocation : String {
      doc /* Location of the emergency as reported or derived from the call. */
     }
    }
    item def IncidentRecord {
     doc /* Record of an incident: type, location and priority. */
     attribute incidentType : String {
      doc /* Kind of incident, such as fire, medical or crime. */
     }
     attribute priority : Integer {
      doc /* Priority from 1 (highest) to 5. */
     }
    }
    item def DispatchOrder {
     doc /* Order sent to a responder to go to an incident. */
     attribute incidentLocation : String {
      doc /* Where the responder must go. */
     }
    }
    item def StatusReport {
     doc /* Status update from a responder on the way to or at an incident. */
     attribute status : String {
      doc /* Current responder status, such as en route, on scene or cleared. */
     }
    }
    #OperationalActivity action def ReceiveCall {
     doc /* Answer a 911 call and obtain the caller's report. */
    }
    #OperationalActivity action def ClassifyIncident {
     doc /* Determine incident type, location and priority. */
    }
    #OperationalActivity action def DispatchResponder {
     doc /* Select the best responder and send it to the incident. */
    }
    #OperationalActivity action def TrackIncident {
     doc /* Follow responder status until the incident is closed. */
    }
    #OperationalActivity action def HandleEmergency {
     doc /* End-to-end handling of an emergency from call to closure. */
     action receive : ReceiveCall {
      doc /* Receive the 911 call. */
     }
     first start then receive;
     action classify : ClassifyIncident {
      doc /* Classify the incident. */
     }
     first receive then classify;
     action dispatch : DispatchResponder {
      doc /* Dispatch a responder. */
     }
     first classify then dispatch;
     action track : TrackIncident {
      doc /* Track the incident to closure. */
     }
     first track then done;
     first dispatch then track;
    }
    #System part def EmergencySystem {
     doc /* Generic system of the emergency dispatch architecture. */
    }
    #System part def CallSystem :> EmergencySystem {
     doc /* Telephony system that receives 911 calls and caller location. */
    }
    #System part def DispatchSystem :> EmergencySystem {
     doc /*
      * Computer-aided dispatch system that records incidents and recommends responders.
      */
    }
    #System part def MappingSystem :> EmergencySystem {
     doc /* Geographic information system that locates callers and responders. */
    }
    #System part def RadioSystem :> EmergencySystem {
     doc /* Radio network that carries orders to responders and their status back. */
    }
    part def DispatchSystems {
     doc /* The systems of the emergency dispatch architecture and their interfaces. */
     part callSystem : CallSystem {
      doc /* The telephony system in service. */
     }
     part dispatchSystem : DispatchSystem {
      doc /* The computer-aided dispatch system in service. */
     }
     part mappingSystem : MappingSystem {
      doc /* The mapping system in service. */
     }
     part radioSystem : RadioSystem {
      doc /* The radio network in service. */
     }
     connect callSystem to dispatchSystem;
     connect dispatchSystem to mappingSystem;
     connect dispatchSystem to radioSystem;
     flow callData of EmergencyCall from callSystem to dispatchSystem {
      doc /* Call data and caller location passed to the dispatch system. */
     }
     flow incidentData of IncidentRecord from dispatchSystem to mappingSystem {
      doc /* Incident location sent to the mapping system for display. */
     }
     flow orderData of DispatchOrder from dispatchSystem to radioSystem {
      doc /* Dispatch order sent to the radio network. */
     }
     flow statusData of StatusReport from radioSystem to dispatchSystem {
      doc /* Responder status received over radio. */
     }
     message callDataMsg of EmergencyCall from callSystem to dispatchSystem;
     then message incidentDataMsg of IncidentRecord from dispatchSystem to mappingSystem;
     then message orderDataMsg of DispatchOrder from dispatchSystem to radioSystem;
     then message statusDataMsg of StatusReport from radioSystem to dispatchSystem;
     ref item callStandard : NenaI3 {
      doc /* Call delivery standard the systems follow. */
     }
    }
    part dispatchSystems : DispatchSystems {
     doc /* The fielded set of dispatch systems. */
    }
    part operationalNodes : OperationalNodes {
     doc /* The operational performers taking part in an emergency. */
    }
    #SystemFunction action def AnswerAndLocate {
     doc /* Answer an incoming 911 call and determine the caller's location. */
    }
    #SystemFunction action def RecordIncident {
     doc /* Create and prioritize the incident record. */
    }
    #SystemFunction action def RecommendUnit {
     doc /* Recommend the closest suitable responder for the incident. */
    }
    #SystemFunction action def PlotPositions {
     doc /* Display incident and responder positions on a map. */
    }
    #SystemFunction action def TransmitOrders {
     doc /* Transmit dispatch orders to responders and receive their status. */
    }
    allocate AnswerAndLocate to CallSystem;
    allocate RecordIncident to DispatchSystem;
    allocate RecommendUnit to DispatchSystem;
    allocate PlotPositions to MappingSystem;
    allocate TransmitOrders to RadioSystem;
    allocate AnswerAndLocate to ReceiveCall;
    allocate RecordIncident to ClassifyIncident;
    allocate RecommendUnit to DispatchResponder;
    allocate TransmitOrders to DispatchResponder;
    allocate PlotPositions to TrackIncident;
    flow callToRecord of EmergencyCall from Model::AnswerAndLocate to Model::RecordIncident {
     doc /* Call data passed to incident recording. */
    }
    flow recordToRecommend of IncidentRecord from Model::RecordIncident to Model::RecommendUnit {
     doc /* Incident record passed to unit recommendation. */
    }
    flow recommendToTransmit of DispatchOrder from Model::RecommendUnit to Model::TransmitOrders {
     doc /* Dispatch order passed to transmission. */
    }
    flow transmitToPlot of StatusReport from Model::TransmitOrders to Model::PlotPositions {
     doc /* Responder status passed to the map display. */
    }
    requirement <'R-1'> AnswerTime {
     doc /*
      * The call system shall deliver 90 percent of 911 calls to a call taker within 15 seconds of arrival.
      */
    }
    requirement <'R-2'> DispatchTime {
     doc /*
      * The dispatch system shall recommend a responder within 10 seconds of incident creation.
      */
    }
    requirement <'R-3'> OrderDelivery {
     doc /*
      * The radio system shall deliver a dispatch order to the responder within 5 seconds of transmission.
      */
    }
    #Standard item def NenaI3 {
     doc /* NENA i3 standard for next generation 911 call delivery. */
     attribute id = "NENA-STA-010" {
      doc /* Identifier of the standard. */
     }
    }
    satisfy AnswerTime by CallSystem;
    satisfy DispatchTime by DispatchSystem;
    satisfy OrderDelivery by RadioSystem;
}

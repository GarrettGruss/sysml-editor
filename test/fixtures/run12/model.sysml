package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import ScalarValues::Integer;
    private import ScalarValues::Boolean;
    doc /*
     * Emergency dispatch architecture: takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how the emergency dispatch enterprise receives 911 calls and dispatches responders to incidents."; scope = "Public safety answering point, dispatch center and field responders for one county."; dateModified = "2026-12-02"; }
    #Capability part def EmergencyResponse {
     @Vision { text = "Every 911 caller reaches help and the nearest suitable responder is on the way within minutes."; }
     doc /* Ability to get the right responders to an emergency quickly. */
    }
    #Capability part def CallHandling :> EmergencyResponse {
     @Vision { text = "Every 911 call is answered and the caller and incident are located."; }
     doc /* Ability to answer, locate and triage 911 calls. */
    }
    #Capability part def IncidentDispatch :> EmergencyResponse {
     @Vision { text = "The nearest suitable responder is assigned and dispatched within seconds of triage."; }
     doc /* Ability to assign and send responders to an incident and track them. */
    }
    #OperationalPerformer part def Caller {
     doc /* Member of the public who dials 911 to report an emergency. */
    }
    #OperationalPerformer part def CallTaker {
     doc /* Operator who answers 911 calls and records the incident. */
    }
    #OperationalPerformer part def Dispatcher {
     doc /* Operator who assigns responders to incidents and monitors their status. */
    }
    #OperationalPerformer part def Responder {
     doc /* Police, fire or medical unit sent to an incident. */
    }
    #Organization part def Psap {
     doc /*
      * Public safety answering point that receives 911 calls and dispatches responders.
      */
     part callTaker : CallTaker {
      doc /* Call takers staffed in the PSAP. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatchers staffed in the PSAP. */
     }
    }
    #Organization part def ResponderAgency {
     doc /* Police, fire and emergency medical agencies that field responders. */
     part responder : Responder {
      doc /* Responder units fielded by the agency. */
     }
    }
    #OperationalActivity action def AnswerCall {
     doc /* Answer an incoming 911 call and obtain the caller location. */
    }
    #OperationalActivity action def ClassifyIncident {
     doc /* Determine the incident type and priority from the caller's report. */
    }
    #OperationalActivity action def AssignResponder {
     doc /* Select the nearest suitable responder unit for the incident. */
    }
    #OperationalActivity action def SendResponder {
     doc /* Notify the assigned responder and send it to the incident scene. */
    }
    #OperationalActivity action def TrackIncident {
     doc /* Monitor responder status until the incident is closed. */
    }
    #OperationalActivity action def HandleEmergency {
     doc /* End-to-end handling of an emergency from 911 call to incident closure. */
     action answerCall : AnswerCall {
      doc /* Answer the incoming 911 call. */
     }
     first start then answerCall;
     action classifyIncident : ClassifyIncident {
      doc /* Classify the incident type and priority. */
     }
     first answerCall then classifyIncident;
     action assignResponder : AssignResponder {
      doc /* Assign the nearest suitable responder. */
     }
     first classifyIncident then assignResponder;
     action sendResponder : SendResponder {
      doc /* Send the responder to the scene. */
     }
     first assignResponder then sendResponder;
     action trackIncident : TrackIncident {
      doc /* Track the responder until the incident closes. */
     }
     first trackIncident then done;
     first sendResponder then trackIncident;
    }
    #System part def CallSystem {
     doc /* Telephony system that receives 911 calls and provides caller location. */
     ref item callStandard : Nena_i3;
    }
    #System part def CadSystem {
     doc /*
      * Computer-aided dispatch system that records incidents and recommends responder assignments.
      */
    }
    #System part def RadioSystem {
     doc /* Radio network that carries dispatch messages to responder units. */
     ref item radioStandard : P25Radio;
    }
    #System part def VehicleLocator {
     doc /*
      * Automatic vehicle location service that reports responder unit positions.
      */
    }
    part operations {
     doc /*
      * Operational context in which callers, call takers, dispatchers and responders interact.
      */
     part caller : Caller {
      doc /* Caller in the operational scenario. */
     }
     part callTaker : CallTaker {
      doc /* Call taker in the operational scenario. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatcher in the operational scenario. */
     }
     part responder : Responder {
      doc /* Responder in the operational scenario. */
     }
     connect caller to callTaker;
     connect callTaker to dispatcher;
     connect dispatcher to responder;
     #OperationalExchange flow reportEmergency of EmergencyCall from caller to callTaker {
      doc /* Caller reports the emergency by phone. */
     }
     #OperationalExchange flow handOffIncident of IncidentReport from callTaker to dispatcher {
      doc /* Call taker hands the classified incident to the dispatcher. */
     }
     #OperationalExchange flow sendOrder of DispatchOrder from dispatcher to responder {
      doc /* Dispatcher orders the responder to the incident. */
     }
     #OperationalExchange flow reportStatus of UnitStatus from responder to dispatcher {
      doc /* Responder reports its status to the dispatcher. */
     }
     message call911 of EmergencyCall from caller to callTaker;
     then message passIncident of IncidentReport from callTaker to dispatcher;
     then message orderUnit of DispatchOrder from dispatcher to responder;
     then message statusUpdate of UnitStatus from responder to dispatcher;
    }
    part dispatchSystems {
     doc /* Systems context in which the dispatch systems exchange data. */
     part callSystem : CallSystem {
      doc /* Call system instance. */
     }
     part cadSystem : CadSystem {
      doc /* CAD system instance. */
     }
     part radioSystem : RadioSystem {
      doc /* Radio system instance. */
     }
     part vehicleLocator : VehicleLocator {
      doc /* Vehicle locator instance. */
     }
     connect callSystem to cadSystem;
     connect cadSystem to radioSystem;
     connect vehicleLocator to cadSystem;
     flow callData of EmergencyCall from callSystem to cadSystem {
      doc /* Call data and caller location sent to CAD. */
     }
     flow orderData of DispatchOrder from cadSystem to radioSystem {
      doc /* Dispatch order sent to the radio network. */
     }
     flow positionData of UnitStatus from vehicleLocator to cadSystem {
      doc /* Unit positions sent to CAD. */
     }
     message deliverCall of EmergencyCall from callSystem to cadSystem;
     then message sendOrderMsg of DispatchOrder from cadSystem to radioSystem;
    }
    item def EmergencyCall {
     doc /* A 911 call with the caller's voice and location. */
     attribute callerNumber : String;
     attribute callerLocation : String;
    }
    item def IncidentReport {
     doc /* Record of the incident type, priority and location. */
     attribute incidentType : String;
     attribute priority : Integer;
    }
    item def DispatchOrder {
     doc /* Instruction sending a responder unit to an incident. */
     attribute unitId : String;
     attribute destination : String;
    }
    item def UnitStatus {
     doc /* Position and availability of a responder unit. */
     attribute unitId : String;
     attribute available : Boolean;
    }
    #Standard item def Nena_i3 {
     doc /* NENA i3 standard for next-generation 911 call delivery. */
     attribute id = "NENA-STA-010";
    }
    #Standard item def P25Radio {
     doc /* APCO Project 25 standard for public safety land mobile radio. */
     attribute id = "TIA-102";
    }
    #SystemFunction action def ReceiveCall {
     doc /* Accept and route an incoming 911 call and its location data. */
    }
    #SystemFunction action def RecordIncident {
     doc /* Create and store the incident record with its type and priority. */
    }
    #SystemFunction action def RecommendUnit {
     doc /* Recommend the nearest available responder unit for an incident. */
    }
    #SystemFunction action def TransmitOrder {
     doc /* Transmit a dispatch order to the responder unit over the radio network. */
    }
    #SystemFunction action def ReportUnitPosition {
     doc /* Report responder unit positions and availability. */
    }
    allocate ReceiveCall to AnswerCall;
    allocate RecordIncident to ClassifyIncident;
    allocate RecommendUnit to AssignResponder;
    allocate TransmitOrder to SendResponder;
    allocate ReportUnitPosition to TrackIncident;
    allocate ReceiveCall to CallSystem;
    allocate RecordIncident to CadSystem;
    allocate RecommendUnit to CadSystem;
    allocate TransmitOrder to RadioSystem;
    allocate ReportUnitPosition to VehicleLocator;
    flow callToRecord of EmergencyCall from ReceiveCall to RecordIncident;
    flow incidentToRecommend of IncidentReport from RecordIncident to RecommendUnit;
    flow recommendToTransmit of DispatchOrder from RecommendUnit to TransmitOrder;
    flow positionToRecommend of UnitStatus from ReportUnitPosition to RecommendUnit;
    requirement <'REQ-1'> AnswerWithinTenSeconds {
     doc /*
      * The system shall answer 90 percent of 911 calls within 10 seconds of arrival.
      */
    }
    requirement <'REQ-2'> DispatchWithinSixtySeconds {
     doc /*
      * The system shall dispatch a responder within 60 seconds of call answer for high-priority incidents.
      */
    }
    satisfy AnswerWithinTenSeconds by CallSystem;
    satisfy DispatchWithinSixtySeconds by CadSystem;
}

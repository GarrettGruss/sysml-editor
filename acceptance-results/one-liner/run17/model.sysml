package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import ScalarValues::Integer;
    doc /*
     * DoDAF 2.02 architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how 911 calls are received, triaged and turned into responder dispatches."; scope = "Call intake at the public safety answering point through dispatch and field response to incident closure."; dateModified = "2026-12-02"; }
    item def EmergencyCall {
     doc /*
      * A 911 call with caller identity, reported location and nature of the emergency.
      */
     attribute callerNumber : String {
      doc /* Telephone number of the caller. */
     }
     attribute reportedLocation : String {
      doc /* Location of the emergency as reported or derived from the network. */
     }
    }
    item def IncidentRecord {
     doc /* The triaged incident with type, priority and verified location. */
     attribute incidentType : String {
      doc /* Category such as fire, medical or police. */
     }
     attribute priority : Integer {
      doc /* Priority from 1 (highest) to 5. */
     }
    }
    item def DispatchOrder {
     doc /* An order that assigns a responder unit to an incident. */
     attribute unitId : String {
      doc /* Identifier of the responder unit. */
     }
    }
    item def StatusUpdate {
     doc /* A responder status report such as en route, on scene or cleared. */
     attribute status : String {
      doc /* Responder status code. */
     }
    }
    #Capability part def EmergencyResponseCapability {
     @Vision { text = "Every person who calls 911 gets the right help quickly."; }
     doc /*
      * Ability to turn a request for help into a timely responder presence at the incident.
      */
    }
    #Capability part def CallHandlingCapability :> EmergencyResponseCapability {
     @Vision { text = "No 911 call goes unanswered and every caller is located."; }
     doc /* Ability to answer, locate and triage emergency calls. */
    }
    #Capability part def ResponderDispatchCapability :> EmergencyResponseCapability {
     @Vision { text = "The nearest suitable unit is on its way within seconds of triage."; }
     doc /* Ability to select, send and track responder units for an incident. */
    }
    #OperationalPerformer part def Caller {
     doc /* A member of the public who reports an emergency by calling 911. */
    }
    #OperationalPerformer part def CallTaker {
     doc /* A 911 telecommunicator who answers calls and records the incident. */
    }
    #OperationalPerformer part def Dispatcher {
     doc /*
      * A telecommunicator who assigns responder units to incidents and tracks them.
      */
    }
    #OperationalPerformer part def FieldResponder {
     doc /* A fire, medical or police unit that travels to and handles the incident. */
    }
    #Organization part def Psap {
     doc /*
      * The public safety answering point that receives 911 calls and dispatches responders.
      */
     part callTaker : CallTaker {
      doc /* Call taker employed by the PSAP. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatcher employed by the PSAP. */
     }
    }
    #Organization part def ResponderAgency {
     doc /*
      * The fire, emergency medical and police agencies that field the responder units.
      */
     part unit : FieldResponder[1..*] {
      doc /* Responder units fielded by the agency. */
     }
    }
    part def OperationalContext {
     doc /* The operational performers and their exchanges in handling an emergency. */
     part caller : Caller {
      doc /* The person reporting the emergency. */
     }
     part callTaker : CallTaker {
      doc /* The call taker answering the call. */
     }
     part dispatcher : Dispatcher {
      doc /* The dispatcher assigning units. */
     }
     part responder : FieldResponder {
      doc /* The responder unit sent to the incident. */
     }
     connect caller to callTaker;
     connect callTaker to dispatcher;
     connect dispatcher to responder;
     #OperationalExchange flow reportEmergency of EmergencyCall from caller to callTaker {
      doc /* The caller reports the emergency to the call taker. */
     }
     #OperationalExchange flow handOffIncident of IncidentRecord from callTaker to dispatcher {
      doc /* The call taker hands the triaged incident to the dispatcher. */
     }
     #OperationalExchange flow assignUnit of DispatchOrder from dispatcher to responder {
      doc /* The dispatcher assigns a unit to the incident. */
     }
     #OperationalExchange flow reportStatus of StatusUpdate from responder to dispatcher {
      doc /* The responder reports its status to the dispatcher. */
     }
     message reportEmergencyMsg of EmergencyCall from caller to callTaker;
     then message handOffIncidentMsg of IncidentRecord from callTaker to dispatcher;
     then message assignUnitMsg of DispatchOrder from dispatcher to responder;
     then message reportStatusMsg of StatusUpdate from responder to dispatcher;
    }
    part operations : OperationalContext {
     doc /* The operational context of an emergency response. */
    }
    #OperationalActivity action def HandleEmergency {
     doc /*
      * Take a 911 call and see the incident through to responder arrival and closure.
      */
     action receive : ReceiveCall {
      doc /* Step: receive the call. */
     }
     action triage : TriageIncident {
      doc /* Step: triage the incident. */
     }
     first receive then triage;
     action dispatch : DispatchResponders {
      doc /* Step: dispatch responders. */
     }
     first triage then dispatch;
     action monitor : MonitorResponse {
      doc /* Step: monitor the response. */
     }
     first dispatch then monitor;
     flow callToTriage of EmergencyCall from receive to triage;
     flow incidentToDispatch of IncidentRecord from triage to dispatch;
     flow orderToMonitor of DispatchOrder from dispatch to monitor;
    }
    #OperationalActivity action def ReceiveCall {
     doc /* Answer the 911 call and capture the caller's report. */
    }
    #OperationalActivity action def TriageIncident {
     doc /* Verify the location, classify the incident and set its priority. */
    }
    #OperationalActivity action def DispatchResponders {
     doc /* Choose the nearest suitable units and send them to the incident. */
    }
    #OperationalActivity action def MonitorResponse {
     doc /* Track unit status until the incident is resolved and closed. */
    }
    #System part def EmergencySystem {
     doc /*
      * Common base of the systems that support emergency call handling and dispatch.
      */
    }
    #System part def CallIntakeSystem :> EmergencySystem {
     doc /*
      * Call handling system that receives 911 calls and presents them to call takers.
      */
     ref item callDeliveryStandard : NenaI3 {
      doc /* Call delivery follows NENA i3. */
     }
    }
    #System part def LocationService :> EmergencySystem {
     doc /*
      * Service that supplies caller location and maps it to a street address and response zone.
      */
    }
    #System part def DispatchSystem :> EmergencySystem {
     doc /* Computer-aided dispatch system that records incidents and assigns units. */
     ref item alertStandard : CommonAlertingProtocol {
      doc /* Alert exchange follows CAP. */
     }
    }
    #System part def MobileTerminal {
     doc /*
      * Vehicle terminal that delivers orders to a unit and returns its status and position.
      */
    }
    part def DispatchSystems {
     doc /*
      * The systems that carry a call from answer to unit assignment and their interfaces.
      */
     part callIntake : CallIntakeSystem {
      doc /* Call intake system instance. */
     }
     part location : LocationService {
      doc /* Location service instance. */
     }
     part cad : DispatchSystem {
      doc /* Computer-aided dispatch instance. */
     }
     part terminal : MobileTerminal {
      doc /* Mobile terminal instance. */
     }
     connect callIntake to location;
     connect callIntake to cad;
     connect cad to terminal;
     flow locationQuery of EmergencyCall from callIntake to location {
      doc /* Call data sent to the location service to resolve the caller position. */
     }
     flow incidentData of IncidentRecord from callIntake to cad {
      doc /* Triaged incident sent from call intake to dispatch. */
     }
     flow orderData of DispatchOrder from cad to terminal {
      doc /* Dispatch order sent to the unit's terminal. */
     }
     flow statusData of StatusUpdate from terminal to cad {
      doc /* Unit status returned to dispatch. */
     }
     message locationQueryMsg of EmergencyCall from callIntake to location;
     then message incidentDataMsg of IncidentRecord from callIntake to cad;
     then message orderDataMsg of DispatchOrder from cad to terminal;
     then message statusDataMsg of StatusUpdate from terminal to cad;
    }
    part dispatchSystems : DispatchSystems {
     doc /* The fielded emergency dispatch systems. */
    }
    #SystemFunction action def AnswerCall {
     doc /*
      * Accept an incoming 911 call and present it with caller data to a call taker.
      */
    }
    #SystemFunction action def LocateCaller {
     doc /* Determine the caller's position and resolve it to an address. */
    }
    #SystemFunction action def RecommendUnit {
     doc /* Rank available units by distance and capability for an incident. */
    }
    #SystemFunction action def SendOrder {
     doc /* Transmit a dispatch order to the selected unit. */
    }
    #SystemFunction action def TrackUnit {
     doc /* Receive unit status and position reports and update the incident. */
    }
    flow callToLocate of EmergencyCall from AnswerCall to LocateCaller;
    flow locatedToRecommend of IncidentRecord from LocateCaller to RecommendUnit;
    flow recommendToSend of DispatchOrder from RecommendUnit to SendOrder;
    flow sentToTrack of DispatchOrder from SendOrder to TrackUnit;
    #SystemFunction action def ReportStatus {
     doc /* Capture the unit's status and position and send them to dispatch. */
    }
    allocate AnswerCall to CallIntakeSystem;
    allocate LocateCaller to LocationService;
    allocate RecommendUnit to DispatchSystem;
    allocate SendOrder to DispatchSystem;
    allocate TrackUnit to DispatchSystem;
    allocate ReportStatus to MobileTerminal;
    allocate AnswerCall to ReceiveCall;
    allocate LocateCaller to TriageIncident;
    allocate RecommendUnit to DispatchResponders;
    allocate SendOrder to DispatchResponders;
    allocate TrackUnit to MonitorResponse;
    allocate ReportStatus to MonitorResponse;
    #Standard item def NenaI3 {
     doc /* NENA i3 standard for IP-based next-generation 911 call delivery. */
     attribute id : String = "NENA-STA-010" {
      doc /* Standard identifier. */
     }
    }
    #Standard item def CommonAlertingProtocol {
     doc /*
      * OASIS Common Alerting Protocol for exchanging emergency alerts and incident information.
      */
     attribute id : String = "OASIS CAP 1.2" {
      doc /* Standard identifier. */
     }
    }
    requirement <'REQ-1'> AnswerWithinTenSeconds {
     doc /*
      * The call intake system shall present 95 percent of 911 calls to a call taker within 10 seconds of arrival.
      */
    }
    requirement <'REQ-2'> DispatchWithinSixtySeconds {
     doc /*
      * The dispatch system shall deliver a dispatch order to the selected unit within 60 seconds of triage completion.
      */
    }
    requirement <'REQ-3'> LocateCallerWithinFiftyMeters {
     doc /*
      * The location service shall resolve the caller position to within 50 meters for 90 percent of wireless calls.
      */
    }
    satisfy AnswerWithinTenSeconds by CallIntakeSystem;
    satisfy DispatchWithinSixtySeconds by DispatchSystem;
    satisfy LocateCallerWithinFiftyMeters by LocationService;
    flow statusToTrack of StatusUpdate from ReportStatus to TrackUnit;
}

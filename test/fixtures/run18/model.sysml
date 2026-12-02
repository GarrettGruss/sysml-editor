package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import ScalarValues::Integer;
    doc /*
     * Emergency dispatch architecture: takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how an emergency dispatch system answers 911 calls and sends responders to incidents."; scope = "Call answering, incident recording, responder selection and dispatch, and incident status tracking for one emergency communications center."; dateModified = "2026-12-02"; }
    item def EmergencyCall {
     doc /* A 911 call as received from a caller, with voice and caller location. */
     attribute callerNumber : String {
      doc /* Telephone number of the caller. */
     }
     attribute locationText : String {
      doc /* Caller location as an address or coordinates. */
     }
    }
    item def IncidentReport {
     doc /* The recorded incident with type, location and priority. */
     attribute incidentType : String {
      doc /* Kind of incident such as fire, medical or crime. */
     }
     attribute priority : Integer {
      doc /* Priority from 1 (highest) to 5. */
     }
    }
    item def DispatchOrder {
     doc /* An order telling a responder unit to go to an incident. */
     attribute unitId : String {
      doc /* Identifier of the responder unit ordered. */
     }
    }
    item def StatusUpdate {
     doc /* A responder unit status report such as en route, on scene or cleared. */
     attribute status : String {
      doc /* Reported status of the unit. */
     }
    }
    #Capability part def EmergencyResponse {
     @Vision { text = "Every emergency caller reaches help quickly and the right responders arrive."; }
     doc /* Overall capability to respond to emergencies reported by phone. */
    }
    #Standard item def NenaI3 {
     doc /* NENA i3 standard for next generation 911 call delivery. */
     attribute id = "NENA-STA-010" {
      doc /* Standard identifier. */
     }
    }
    #Standard item def ApcoP25 {
     doc /* APCO Project 25 standard for public safety radio. */
     attribute id = "TIA-102" {
      doc /* Standard identifier. */
     }
    }
    #Capability part def CallHandling :> EmergencyResponse {
     @Vision { text = "Every 911 call is answered and understood without delay."; }
     doc /* Capability to answer 911 calls and capture what the caller reports. */
    }
    #Capability part def ResponderDispatch :> EmergencyResponse {
     @Vision { text = "The nearest suitable responders are sent to each incident."; }
     doc /* Capability to choose and send the right responders to an incident. */
    }
    #Capability part def IncidentTracking :> EmergencyResponse {
     @Vision { text = "Dispatchers always know where each responder is and what is happening."; }
     doc /* Capability to follow responder status until the incident is closed. */
    }
    #OperationalPerformer part def Caller {
     doc /* A member of the public who reports an emergency by calling 911. */
    }
    #OperationalPerformer part def CallTaker {
     doc /* A person who answers 911 calls and records the incident. */
    }
    #OperationalPerformer part def Dispatcher {
     doc /* A person who selects responders and sends them to incidents. */
    }
    #OperationalPerformer part def ResponderUnit {
     doc /* A police, fire or medical crew that goes to an incident. */
    }
    #Organization part def Psap {
     doc /*
      * Public safety answering point that receives 911 calls and dispatches responders.
      */
     part callTaker : CallTaker {
      doc /* Call taker staff of the answering point. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatcher staff of the answering point. */
     }
    }
    #Organization part def ResponderAgency {
     doc /* Police, fire or emergency medical agency that supplies responder units. */
     part unit : ResponderUnit {
      doc /* A responder unit of the agency. */
     }
    }
    part def DispatchOperations {
     doc /* Operational context: who talks to whom when an emergency is handled. */
     part caller : Caller {
      doc /* The person reporting the emergency. */
     }
     part callTaker : CallTaker {
      doc /* The person answering the call. */
     }
     part dispatcher : Dispatcher {
      doc /* The person sending responders. */
     }
     part responder : ResponderUnit {
      doc /* The crew that goes to the incident. */
     }
     connect caller to callTaker;
     connect callTaker to dispatcher;
     connect dispatcher to responder;
     #OperationalExchange flow callIn of EmergencyCall from caller to callTaker {
      doc /* The caller reports the emergency to the call taker. */
     }
     #OperationalExchange flow incidentHandoff of IncidentReport from callTaker to dispatcher {
      doc /* The call taker passes the recorded incident to the dispatcher. */
     }
     #OperationalExchange flow orders of DispatchOrder from dispatcher to responder {
      doc /* The dispatcher orders a responder unit to the incident. */
     }
     #OperationalExchange flow statusReports of StatusUpdate from responder to dispatcher {
      doc /* The responder reports its status back to the dispatcher. */
     }
     message callInMsg of EmergencyCall from caller to callTaker;
     then message incidentHandoffMsg of IncidentReport from callTaker to dispatcher;
     then message ordersMsg of DispatchOrder from dispatcher to responder;
     then message statusReportsMsg of StatusUpdate from responder to dispatcher;
    }
    part operations : DispatchOperations {
     doc /* The operational context of the emergency dispatch architecture. */
    }
    #OperationalActivity action def HandleEmergency {
     doc /* Take a 911 call, record the incident, choose a responder and send it. */
     #OperationalActivity action answerCall {
      doc /* Answer the 911 call and listen to the caller. */
     }
     #OperationalActivity action recordIncident {
      doc /* Record the incident type, location and priority. */
     }
     first answerCall then recordIncident;
     #OperationalActivity action selectResponder {
      doc /* Choose the nearest suitable responder unit. */
     }
     first recordIncident then selectResponder;
     #OperationalActivity action sendDispatch {
      doc /* Send the dispatch order to the chosen responder unit. */
     }
     first selectResponder then sendDispatch;
     #OperationalActivity action trackStatus {
      doc /* Follow responder status reports until the incident is closed. */
     }
     first sendDispatch then trackStatus;
     flow of EmergencyCall from answerCall to recordIncident {
      doc /* The call details go to incident recording. */
     }
     flow of IncidentReport from recordIncident to selectResponder {
      doc /* The incident report goes to responder selection. */
     }
     flow of DispatchOrder from selectResponder to sendDispatch {
      doc /* The prepared order goes to dispatch. */
     }
     flow of StatusUpdate from sendDispatch to trackStatus {
      doc /* Status reports return for tracking. */
     }
    }
    #System part def EmergencySystem {
     doc /* Generic emergency communications system of the center. */
    }
    #System part def CallSystem :> EmergencySystem {
     doc /* Receives 911 calls from the network and presents them to call takers. */
    }
    #System part def DispatchSystem :> EmergencySystem {
     doc /*
      * Computer aided dispatch system that records incidents and recommends responders.
      */
    }
    #System part def RadioSystem :> EmergencySystem {
     doc /*
      * Radio network that carries orders and status reports to and from responder units.
      */
    }
    #System part def LocationService :> EmergencySystem {
     doc /* Finds the caller location and the position of responder units. */
    }
    part def DispatchSystems {
     doc /* The systems of the emergency dispatch center and how they are wired. */
     part callSystem : CallSystem {
      doc /* The call handling system in use. */
     }
     part dispatchSystem : DispatchSystem {
      doc /* The computer aided dispatch system in use. */
     }
     part radioSystem : RadioSystem {
      doc /* The radio network in use. */
     }
     part locationService : LocationService {
      doc /* The location service in use. */
     }
     connect callSystem to dispatchSystem;
     connect locationService to callSystem;
     connect dispatchSystem to radioSystem;
     flow incidentData of IncidentReport from callSystem to dispatchSystem {
      doc /* Call details become an incident record in the dispatch system. */
     }
     flow locationData of EmergencyCall from locationService to callSystem {
      doc /* Caller location is attached to the call. */
     }
     flow orderData of DispatchOrder from dispatchSystem to radioSystem {
      doc /* Dispatch orders go to the radio network. */
     }
     flow statusData of StatusUpdate from radioSystem to dispatchSystem {
      doc /* Unit status reports come back from the radio network. */
     }
     message locationDataMsg of EmergencyCall from locationService to callSystem;
     then message incidentDataMsg of IncidentReport from callSystem to dispatchSystem;
     then message orderDataMsg of DispatchOrder from dispatchSystem to radioSystem;
     then message statusDataMsg of StatusUpdate from radioSystem to dispatchSystem;
     ref item radioStandard : ApcoP25 {
      doc /* Radio traffic follows APCO P25. */
     }
     ref item callStandard : NenaI3 {
      doc /* Call delivery follows NENA i3. */
     }
    }
    part dispatchCenter : DispatchSystems {
     doc /* The emergency dispatch center systems. */
    }
    #SystemFunction action def ReceiveCall {
     doc /* Accept an incoming 911 call and present it to a call taker. */
    }
    #SystemFunction action def LocateCaller {
     doc /* Find the caller position and attach it to the call. */
    }
    #SystemFunction action def CreateIncident {
     doc /* Create an incident record from the call details. */
    }
    #SystemFunction action def RecommendUnit {
     doc /* Recommend the nearest available responder unit for the incident. */
    }
    #SystemFunction action def TransmitOrder {
     doc /* Send the dispatch order to the unit over radio. */
    }
    #SystemFunction action def CollectStatus {
     doc /* Receive unit status reports and update the incident. */
    }
    flow fnCallToIncident of EmergencyCall from ReceiveCall to CreateIncident {
     doc /* The accepted call goes to incident creation. */
    }
    flow fnLocationToCall of EmergencyCall from LocateCaller to ReceiveCall {
     doc /* The caller location goes to call reception. */
    }
    flow fnIncidentToRecommend of IncidentReport from CreateIncident to RecommendUnit {
     doc /* The incident goes to unit recommendation. */
    }
    flow fnOrderToTransmit of DispatchOrder from RecommendUnit to TransmitOrder {
     doc /* The chosen unit and order go to transmission. */
    }
    flow fnStatusToIncident of StatusUpdate from CollectStatus to CreateIncident {
     doc /* Unit status updates the incident record. */
    }
    allocate ReceiveCall to CallSystem;
    allocate LocateCaller to LocationService;
    allocate CreateIncident to DispatchSystem;
    allocate RecommendUnit to DispatchSystem;
    allocate TransmitOrder to RadioSystem;
    allocate CollectStatus to RadioSystem;
    allocate ReceiveCall to HandleEmergency.answerCall;
    allocate LocateCaller to HandleEmergency.answerCall;
    allocate CreateIncident to HandleEmergency.recordIncident;
    allocate RecommendUnit to HandleEmergency.selectResponder;
    allocate TransmitOrder to HandleEmergency.sendDispatch;
    allocate CollectStatus to HandleEmergency.trackStatus;
    requirement <'REQ-1'> AnswerWithinTenSeconds {
     doc /*
      * The call system shall present 90 percent of 911 calls to a call taker within 10 seconds.
      */
    }
    requirement <'REQ-2'> DispatchWithinSixtySeconds {
     doc /*
      * The dispatch system shall send a responder order within 60 seconds of incident creation for priority 1 incidents.
      */
    }
    satisfy AnswerWithinTenSeconds by CallSystem;
    satisfy DispatchWithinSixtySeconds by DispatchSystem;
}

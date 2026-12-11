package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import Model::Requirements::CallPresentationTime;
    private import Model::Requirements::CallToDispatchTime;
    private import Model::Requirements::OrderTransmissionTime;
    private import Model::Requirements::SimultaneousCalls;
    private import Model::Requirements::StatusReportLatency;
    @ArchitectureDescription { dateModified = "2026-12-10"; purpose = "Describe how an emergency dispatch system takes 911 calls and sends responders to incidents."; scope = "911 call intake at a public safety answering point, incident dispatch and responder status tracking."; }
    doc /*
     * Operational and systems architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    #Capability part def EmergencyResponse {
     @Vision { text = "Every reported emergency receives an appropriate and timely responder."; }
     doc /* Top-level capability to resolve emergencies reported by the public. */
    }
    #Capability part def CallHandling :> EmergencyResponse {
     @Vision { text = "No 911 call is missed and each call yields a usable incident description."; }
     doc /* Capability to receive and triage 911 calls. */
    }
    #Capability part def IncidentDispatch :> EmergencyResponse {
     @Vision { text = "The nearest suitable responder is sent to every incident."; }
     doc /* Capability to assign and send responders to an incident. */
    }
    #Capability part def ResponderCoordination :> EmergencyResponse {
     @Vision { text = "Dispatchers always know where responders are and what they are doing."; }
     doc /* Capability to track responder status until an incident is closed. */
    }
    #OperationalPerformer part def Caller {
     doc /* Member of the public who reports an emergency by calling 911. */
    }
    #OperationalPerformer part def CallTaker {
     doc /*
      * Person at the public safety answering point who answers 911 calls and records the incident.
      */
    }
    #OperationalPerformer part def Dispatcher {
     doc /* Person who selects and sends responders to an incident and tracks them. */
    }
    #OperationalPerformer part def Responder {
     doc /* Police, fire or medical unit that travels to an incident. */
    }
    part def OperationalNetwork {
     doc /* Container that owns the operational exchanges between the performers. */
     part caller : Caller {
      doc /* The caller in the network. */
     }
     part callTaker : CallTaker {
      doc /* The call taker in the network. */
     }
     part dispatcher : Dispatcher {
      doc /* The dispatcher in the network. */
     }
     part responder : Responder {
      doc /* The responder in the network. */
     }
     connect caller to callTaker;
     connect callTaker to dispatcher;
     connect dispatcher to responder;
     #OperationalExchange flow emergencyCallInfo of EmergencyCall from caller to callTaker {
      doc /* The caller describes the emergency to the call taker. */
     }
     #OperationalExchange flow incidentInfo of IncidentRecord from callTaker to dispatcher {
      doc /* The call taker passes the incident record to the dispatcher. */
     }
     #OperationalExchange flow dispatchInstruction of DispatchOrder from dispatcher to responder {
      doc /* The dispatcher sends a dispatch order to the responder. */
     }
     #OperationalExchange flow statusUpdate of StatusReport from responder to dispatcher {
      doc /* The responder reports status and location to the dispatcher. */
     }
     message emergencyCallMsg of EmergencyCall from caller to callTaker;
     then message incidentInfoMsg of IncidentRecord from callTaker to dispatcher;
     then message dispatchInstructionMsg of DispatchOrder from dispatcher to responder;
     then message statusUpdateMsg of StatusReport from responder to dispatcher;
    }
    part operationalNetwork : OperationalNetwork {
     doc /* The operational network in use. */
    }
    item def EmergencyCall {
     doc /* Information a caller gives about an emergency. */
     attribute callerLocation : String {
      doc /* callerLocation of EmergencyCall. */
     }
     attribute callbackNumber : String {
      doc /* callbackNumber of EmergencyCall. */
     }
     attribute emergencyNature : String {
      doc /* emergencyNature of EmergencyCall. */
     }
    }
    item def IncidentRecord {
     doc /* Structured description of an incident created from a call. */
     attribute incidentId : String {
      doc /* incidentId of IncidentRecord. */
     }
     attribute incidentLocation : String {
      doc /* incidentLocation of IncidentRecord. */
     }
     attribute priority : String {
      doc /* priority of IncidentRecord. */
     }
    }
    item def DispatchOrder {
     doc /* Instruction to a responder to go to an incident. */
     attribute incidentId : String {
      doc /* incidentId of DispatchOrder. */
     }
     attribute responderId : String {
      doc /* responderId of DispatchOrder. */
     }
    }
    item def StatusReport {
     doc /* Update of a responder's status and location. */
     attribute responderId : String {
      doc /* responderId of StatusReport. */
     }
     attribute status : String {
      doc /* status of StatusReport. */
     }
     attribute responderLocation : String {
      doc /* responderLocation of StatusReport. */
     }
    }
    #Organization part def Psap {
     doc /*
      * Public safety answering point that receives 911 calls and dispatches responders.
      */
     part callTaker : CallTaker {
      doc /* Call takers employed by the answering point. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatchers employed by the answering point. */
     }
    }
    #OperationalActivity action def HandleEmergency {
     doc /*
      * Operational activity that turns a 911 call into a responder at the incident.
      */
     action answerCall {
      doc /* Answer the 911 call and obtain the emergency details. */
     }
     first start then answerCall;
     action recordIncident {
      doc /* Record the incident with its location and priority. */
     }
     first answerCall then recordIncident;
     action selectResponder {
      doc /* Select the responder to send to the incident. */
     }
     first recordIncident then selectResponder;
     action sendDispatchOrder {
      doc /* Send the dispatch order to the selected responder. */
     }
     first selectResponder then sendDispatchOrder;
     action trackResponder {
      doc /* Track the responder status until the incident is closed. */
     }
     first sendDispatchOrder then trackResponder;
     flow callDetails of EmergencyCall from answerCall to recordIncident {
      doc /* Call details move from answering to recording. */
     }
     flow incidentToSelect of IncidentRecord from recordIncident to selectResponder {
      doc /* The incident record moves to responder selection. */
     }
     flow orderToSend of DispatchOrder from selectResponder to sendDispatchOrder {
      doc /* The order moves to transmission. */
     }
     flow orderToTrack of DispatchOrder from sendDispatchOrder to trackResponder {
      doc /* The sent order moves to tracking. */
     }
    }
    allocate HandleEmergency.answerCall to CallTaker;
    allocate HandleEmergency.recordIncident to CallTaker;
    allocate HandleEmergency.selectResponder to Dispatcher;
    allocate HandleEmergency.sendDispatchOrder to Dispatcher;
    allocate HandleEmergency.trackResponder to Dispatcher;
    #System part def EmergencySystem {
     doc /* Generic subsystem of the emergency dispatch system. */
    }
    #System part def CallHandlingSystem :> EmergencySystem {
     doc /* Subsystem that receives 911 calls and creates incident records. */
    }
    #System part def DispatchSystem :> EmergencySystem {
     doc /*
      * Subsystem that selects responders, sends dispatch orders and tracks responder status.
      */
    }
    #System part def ResponderTerminal :> EmergencySystem {
     doc /*
      * Subsystem carried by a responder that receives dispatch orders and reports status.
      */
    }
    part def EmergencyDispatchSystems {
     doc /*
      * Container that owns the interfaces, flows and messages between the subsystems.
      */
     part callHandling : CallHandlingSystem {
      doc /* Call handling subsystem in use. */
     }
     part dispatch : DispatchSystem {
      doc /* Dispatch subsystem in use. */
     }
     part terminal : ResponderTerminal {
      doc /* Responder terminal in use. */
     }
     connect callHandling to dispatch;
     connect dispatch to terminal;
     flow incidentData of IncidentRecord from callHandling to dispatch {
      doc /*
       * The call handling subsystem sends the incident record to the dispatch subsystem.
       */
     }
     flow orderData of DispatchOrder from dispatch to terminal {
      doc /*
       * The dispatch subsystem sends the dispatch order to the responder terminal.
       */
     }
     flow statusData of StatusReport from terminal to dispatch {
      doc /* The responder terminal sends status reports to the dispatch subsystem. */
     }
     message incidentDataMsg of IncidentRecord from callHandling to dispatch;
     then message orderDataMsg of DispatchOrder from dispatch to terminal;
     then message statusDataMsg of StatusReport from terminal to dispatch;
    }
    part emergencyDispatchSystems : EmergencyDispatchSystems {
     doc /* The emergency dispatch system as deployed. */
    }
    #SystemFunction action def ReceiveCall {
     doc /* Receive a 911 call and capture the caller's report. */
    }
    #SystemFunction action def CreateIncident {
     doc /* Create an incident record from a captured call. */
    }
    #SystemFunction action def SelectResponder {
     doc /* Select the responder suited to an incident. */
    }
    #SystemFunction action def TransmitOrder {
     doc /* Transmit a dispatch order to the selected responder. */
    }
    #SystemFunction action def ReportStatus {
     doc /* Report a responder's status and location to the dispatch subsystem. */
    }
    flow callCapture of EmergencyCall from Model::ReceiveCall to Model::CreateIncident {
     doc /* Captured call data goes to incident creation. */
    }
    flow incidentHandoff of IncidentRecord from Model::CreateIncident to Model::SelectResponder {
     doc /* The incident record goes to responder selection. */
    }
    flow orderHandoff of DispatchOrder from Model::SelectResponder to Model::TransmitOrder {
     doc /* The selected assignment goes to transmission. */
    }
    flow statusFeed of StatusReport from Model::ReportStatus to Model::SelectResponder {
     doc /* Status reports go to responder selection. */
    }
    allocate ReceiveCall to CallHandlingSystem;
    allocate CreateIncident to CallHandlingSystem;
    allocate SelectResponder to DispatchSystem;
    allocate TransmitOrder to DispatchSystem;
    allocate ReportStatus to ResponderTerminal;
    allocate ReceiveCall to HandleEmergency.answerCall;
    allocate CreateIncident to HandleEmergency.recordIncident;
    allocate SelectResponder to HandleEmergency.selectResponder;
    allocate TransmitOrder to HandleEmergency.sendDispatchOrder;
    allocate ReportStatus to HandleEmergency.trackResponder;
    package Requirements {
     doc /*
      * Measurable needs implied by the input. Every value marked TBR is a best estimate to be confirmed.
      */
     requirement <'REQ-1'> CallPresentationTime {
      doc /*
       * The call handling subsystem shall present each incoming 911 call to a call taker within 10 s (TBR) after the call arrives. Rationale: a typical emergency-call answering goal; confirm against the answering point's service level. Traces to capability CallHandling.
       */
     }
     requirement <'REQ-2'> CallToDispatchTime {
      doc /*
       * The emergency dispatch system shall deliver the dispatch order to the selected responder within 60 s (TBR) after the call taker answers the 911 call. Rationale: the input implies a time from call to responder being sent; 60 s is a typical best estimate; the agency's service level resolves it. Traces to capability IncidentDispatch.
       */
     }
     requirement <'REQ-3'> OrderTransmissionTime {
      doc /*
       * The dispatch subsystem shall transmit the dispatch order to the responder terminal within 5 s (TBR) after the dispatcher selects the responder. Rationale: allocation of the REQ-2 time budget; confirm after the network is chosen. Traces to capability IncidentDispatch.
       */
     }
     requirement <'REQ-4'> SimultaneousCalls {
      doc /*
       * The call handling subsystem shall accept 10 (TBR) simultaneous 911 calls. Rationale: best estimate for a single answering point; the expected peak call load resolves it. Traces to capability CallHandling.
       */
     }
     requirement <'REQ-5'> StatusReportLatency {
      doc /*
       * The responder terminal shall send each responder status report to the dispatch subsystem within 5 s (TBR) after a status change. Rationale: best estimate so dispatchers see current responder status; the dispatcher workload study resolves it. Traces to capability ResponderCoordination.
       */
     }
    }
    satisfy CallPresentationTime by CallHandlingSystem;
    satisfy CallToDispatchTime by EmergencyDispatchSystems;
    satisfy OrderTransmissionTime by DispatchSystem;
    satisfy SimultaneousCalls by CallHandlingSystem;
    satisfy StatusReportLatency by ResponderTerminal;
}

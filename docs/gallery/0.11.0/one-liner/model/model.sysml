package EmergencyDispatch {
  private import ScalarValues::*;
  private import DoDAF::*;
  private import RequirementDerivation::*;
  doc /* Emergency dispatch system that takes 911 calls and sends responders to incidents. */
  @ArchitectureDescription { purpose = "Describe how 911 calls are answered and responders are sent to incidents"; scope = "One emergency dispatch system serving one public safety answering point"; dateModified = "2026-12-17"; }

  // ---- Data ----
  item def CallData { doc /* Information a caller gives about an emergency. */ attribute callerNumber : String; attribute description : String; }
  item def IncidentRecord { doc /* An incident created from a call. */ attribute incidentId : String; attribute location : String; attribute incidentType : String; }
  item def DispatchOrder { doc /* An order that sends a responder to an incident. */ attribute incidentId : String; attribute responderId : String; }
  item def StatusReport { doc /* A responder status update. */ attribute responderId : String; attribute status : String; }

  // ---- Capabilities (CV-1, CV-2) ----
  #Capability part def EmergencyResponse {
    doc /* Respond to emergencies reported by 911 calls. */
    @Vision { text = "Every emergency call leads to responders at the incident"; }
  }
  #Capability part def CallHandling :> EmergencyResponse {
    doc /* Answer 911 calls and record incidents. */
    @Vision { text = "Every 911 call is answered and recorded"; }
  }
  #Capability part def ResponderDispatch :> EmergencyResponse {
    doc /* Select and send responders to incidents. */
    @Vision { text = "The right responder leaves quickly for each incident"; }
  }

  // ---- Operational performers (OV-1, OV-2, OV-6c) ----
  #OperationalPerformer part def Caller { doc /* A member of the public who reports an emergency. */ }
  #OperationalPerformer part def CallTaker { doc /* Answers the call and records the incident. */ }
  #OperationalPerformer part def Dispatcher { doc /* Chooses and dispatches responders. */ }
  #OperationalPerformer part def Responder { doc /* Police, fire or medical unit sent to an incident. */ }

  part def OperationalExchanges {
    doc /* Exchanges between the operational performers. */
    part caller : Caller { doc /* The caller. */ }
    part callTaker : CallTaker { doc /* The call taker. */ }
    part dispatcher : Dispatcher { doc /* The dispatcher. */ }
    part responder : Responder { doc /* The responder. */ }
    connect caller to callTaker;
    connect callTaker to dispatcher;
    connect dispatcher to responder;
    #OperationalExchange flow emergencyReport of CallData from caller to callTaker { doc /* The caller describes the emergency. */ }
    #OperationalExchange flow incidentHandoff of IncidentRecord from callTaker to dispatcher { doc /* The call taker passes the incident to the dispatcher. */ }
    #OperationalExchange flow assignment of DispatchOrder from dispatcher to responder { doc /* The dispatcher sends the responder to the incident. */ }
    #OperationalExchange flow statusUpdate of StatusReport from responder to dispatcher { doc /* The responder reports status. */ }
    message reportEmergency of CallData from caller to callTaker;
    message passIncident of IncidentRecord from callTaker to dispatcher;
    message sendResponder of DispatchOrder from dispatcher to responder;
    message reportStatus of StatusReport from responder to dispatcher;
  }
  part operationalExchanges : OperationalExchanges { doc /* The operational exchanges. */ }

  // ---- Organization (OV-4); assumed from the domain ----
  #Organization part def Psap {
    doc /* Public safety answering point, the call centre that handles 911 calls. */
    part callTaker : CallTaker { doc /* PSAP call taker staff. */ }
    part dispatcher : Dispatcher { doc /* PSAP dispatcher staff. */ }
  }
  part psap : Psap { doc /* The PSAP. */ }

  // ---- Operational activities (OV-5a, OV-5b) ----
  #OperationalActivity action def HandleEmergency {
    doc /* Handle one emergency from the 911 call to the responder on scene. */
    action answerCall { doc /* Answer the 911 call. */ }
    action recordIncident { doc /* Record the incident from the call. */ }
    action selectResponder { doc /* Select a responder for the incident. */ }
    action sendResponder { doc /* Send the responder to the incident. */ }
    first answerCall then recordIncident;
    first recordIncident then selectResponder;
    first selectResponder then sendResponder;
    flow of CallData from answerCall to recordIncident;
    flow of IncidentRecord from recordIncident to selectResponder;
    flow of DispatchOrder from selectResponder to sendResponder;
  }

  // ---- Systems (SV-1, SV-2, SV-10c) ----
  #System part def EmergencyDispatchSystem { doc /* The emergency dispatch system as a whole. */ }
  #System part def CallHandlingSystem :> EmergencyDispatchSystem { doc /* Receives 911 calls and creates incident records. */ }
  #System part def DispatchSystem :> EmergencyDispatchSystem { doc /* Selects responders and sends dispatch orders. */ }
  #System part def ResponderTerminal :> EmergencyDispatchSystem { doc /* Delivers dispatch orders to responders and returns their status. */ }

  part def SystemExchanges {
    doc /* Interfaces and exchanges between the systems. */
    part callHandling : CallHandlingSystem { doc /* Call intake. */ }
    part dispatch : DispatchSystem { doc /* Dispatch. */ }
    part terminal : ResponderTerminal { doc /* Responder terminal. */ }
    connect callHandling to dispatch;
    connect dispatch to terminal;
    flow incidentFlow of IncidentRecord from callHandling to dispatch { doc /* Incident records from call intake to dispatch. */ }
    flow orderFlow of DispatchOrder from dispatch to terminal { doc /* Dispatch orders to the responder terminal. */ }
    flow statusFlow of StatusReport from terminal to dispatch { doc /* Status reports back to dispatch. */ }
    message passIncidentRecord of IncidentRecord from callHandling to dispatch;
    message sendOrder of DispatchOrder from dispatch to terminal;
    message returnStatus of StatusReport from terminal to dispatch;
  }
  part systemExchanges : SystemExchanges { doc /* The system exchanges. */ }

  // ---- System functions (SV-4) and allocations (SV-5a) ----
  #SystemFunction action def ReceiveCall { doc /* Receive and answer a 911 call. */ }
  #SystemFunction action def CreateIncident { doc /* Create an incident record from the call. */ }
  #SystemFunction action def SelectUnit { doc /* Select a responder for an incident. */ }
  #SystemFunction action def DeliverOrder { doc /* Deliver the dispatch order to the responder. */ }
  flow incidentCreated of IncidentRecord from ReceiveCall to CreateIncident { doc /* Call data becomes an incident record. */ }
  flow incidentForSelection of IncidentRecord from CreateIncident to SelectUnit { doc /* Incident record goes to unit selection. */ }
  flow orderForDelivery of DispatchOrder from SelectUnit to DeliverOrder { doc /* Order goes to delivery. */ }

  allocate ReceiveCall to CallHandlingSystem;
  allocate CreateIncident to CallHandlingSystem;
  allocate SelectUnit to DispatchSystem;
  allocate DeliverOrder to ResponderTerminal;
  allocate ReceiveCall to HandleEmergency::answerCall;
  allocate CreateIncident to HandleEmergency::recordIncident;
  allocate SelectUnit to HandleEmergency::selectResponder;
  allocate DeliverOrder to HandleEmergency::sendResponder;

  // ---- Requirements ----
  requirement <'REQ-1'> AnswerCallTime {
    doc /* The call handling system shall present the call to a call taker within 10 s (TBR) after the 911 call arrives. Rationale: 10 s is a typical public safety answering time; resolve with the PSAP service level agreement. */
  }
  requirement <'REQ-2'> DispatchTime {
    doc /* The dispatch system shall send a dispatch order to a responder within 60 s (TBR) after the call is answered. Rationale: best estimate from typical dispatch time targets; resolve with the PSAP service level agreement. */
  }
  requirement <'REQ-3'> SelectUnitTime {
    doc /* The dispatch system shall select a responder within 30 s (TBR) after receiving the incident record. Rationale: share of the 60 s (TBR) end-to-end budget; resolve once the end-to-end value is fixed. */
  }
  requirement <'REQ-4'> OrderDeliveryTime {
    doc /* The responder terminal shall deliver the dispatch order to the responder within 5 s (TBR) after the dispatch system sends it. Rationale: share of the 60 s (TBR) end-to-end budget; resolve by network measurement. */
  }
  requirement <'REQ-5'> CallCapacity {
    doc /* The call handling system shall accept at least 20 (TBR) simultaneous 911 calls. Rationale: best estimate for one answering point; resolve with expected peak call volume. */
  }

  satisfy AnswerCallTime by CallHandlingSystem;
  satisfy DispatchTime by DispatchSystem;
  satisfy SelectUnitTime by DispatchSystem;
  satisfy OrderDeliveryTime by ResponderTerminal;
  satisfy CallCapacity by CallHandlingSystem;

  #derivation connection {
    end #original ::> DispatchTime;
    end #derive ::> SelectUnitTime;
    end #derive ::> OrderDeliveryTime;
  }
  dependency from AnswerCallTime to CallHandling;
  dependency from DispatchTime to ResponderDispatch;
  dependency from CallCapacity to CallHandling;

  comment /* StdV-1 is intentionally left empty: the input names no standard. */
}

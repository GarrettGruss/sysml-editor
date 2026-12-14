package EmergencyDispatch {
  private import DoDAF::*;
  private import ScalarValues::*;
  private import RequirementDerivation::*;
  doc /* Emergency dispatch system: takes 911 calls and sends responders to incidents. */
  @ArchitectureDescription { purpose = "Describe how 911 calls are taken and responders are sent to incidents"; scope = "One public safety answering point and the responders it dispatches"; dateModified = "2026-12-14"; }

  // ---- Capabilities (CV-1, CV-2) ----
  #Capability part def EmergencyResponse {
    doc /* Take emergency calls and get help to the incident. */
    @Vision { text = "Every emergency call leads to help at the incident"; }
  }
  #Capability part def CallHandling :> EmergencyResponse {
    doc /* Answer 911 calls and record the incident. */
    @Vision { text = "Every 911 call is answered and recorded"; }
  }
  #Capability part def ResponderDispatching :> EmergencyResponse {
    doc /* Select and send responders to an incident. */
    @Vision { text = "The right responder is sent without delay"; }
  }

  // ---- Data ----
  item def CallData { doc /* What the caller reports. */ attribute callerNumber : String; attribute location : String; attribute description : String; }
  item def IncidentRecord { doc /* The recorded incident. */ attribute incidentId : String; attribute location : String; attribute severity : Integer; }
  item def DispatchOrder { doc /* An order to a responder. */ attribute incidentId : String; attribute location : String; }
  item def StatusReport { doc /* A responder status update. */ attribute incidentId : String; attribute status : String; }

  // ---- Operational performers (OV-1, OV-2, OV-6c) and organization (OV-4) ----
  #OperationalPerformer part def Caller { doc /* A member of the public who reports an emergency. */ }
  #OperationalPerformer part def CallTaker { doc /* Answers the call and records the incident. */ }
  #OperationalPerformer part def Dispatcher { doc /* Selects and sends responders. */ }
  #OperationalPerformer part def Responder { doc /* Police, fire or medical unit sent to the incident. */ }
  #Organization part def Psap {
    doc /* The public safety answering point (call centre) that takes 911 calls. */
    part callTaker : CallTaker { doc /* PSAP call taker. */ }
    part dispatcher : Dispatcher { doc /* PSAP dispatcher. */ }
  }

  part def OperationalExchanges {
    doc /* Exchanges between the operational performers. */
    part caller : Caller { doc /* The caller. */ }
    part taker : CallTaker { doc /* The call taker. */ }
    part dispatcher : Dispatcher { doc /* The dispatcher. */ }
    part responder : Responder { doc /* The responder. */ }
    connect caller to taker;
    connect taker to dispatcher;
    connect dispatcher to responder;
    #OperationalExchange flow callData of CallData from caller to taker { doc /* The caller reports the emergency. */ }
    #OperationalExchange flow incidentData of IncidentRecord from taker to dispatcher { doc /* The recorded incident goes to the dispatcher. */ }
    #OperationalExchange flow orderData of DispatchOrder from dispatcher to responder { doc /* The dispatcher orders a responder to the incident. */ }
    #OperationalExchange flow statusData of StatusReport from responder to dispatcher { doc /* The responder reports status. */ }
    message reportEmergency of CallData from caller to taker;
    message passIncident of IncidentRecord from taker to dispatcher;
    message sendOrder of DispatchOrder from dispatcher to responder;
    message reportStatus of StatusReport from responder to dispatcher;
  }
  part operationalExchanges : OperationalExchanges { doc /* The operational exchanges. */ }

  // ---- Operational activities (OV-5a, OV-5b) ----
  #OperationalActivity action def HandleIncident {
    doc /* Handle one emergency from the call to the responder on the way. */
    action answerCall { doc /* Answer the 911 call. */ }
    action recordIncident { doc /* Record the incident details. */ }
    action selectResponder { doc /* Choose the responder for the incident. */ }
    action notifyResponder { doc /* Send the order to the responder. */ }
    first answerCall then recordIncident;
    first recordIncident then selectResponder;
    first selectResponder then notifyResponder;
    flow of CallData from answerCall to recordIncident;
    flow of IncidentRecord from recordIncident to selectResponder;
    flow of DispatchOrder from selectResponder to notifyResponder;
  }

  // ---- Systems (SV-1, SV-2, SV-10c) ----
  #System part def EmergencySystem { doc /* The emergency dispatch system as a whole. */ }
  #System part def CallSystem :> EmergencySystem { doc /* Receives 911 calls and records incidents. */ }
  #System part def DispatchSystem :> EmergencySystem { doc /* Selects responders and issues orders. */ }
  #System part def ResponderTerminal :> EmergencySystem { doc /* Delivers orders to a responder and returns status. */ }

  part def SystemInterfaces {
    doc /* The systems and their interfaces. */
    part calls : CallSystem { doc /* Call intake. */ }
    part dispatch : DispatchSystem { doc /* Dispatch. */ }
    part terminal : ResponderTerminal { doc /* Responder terminal. */ }
    connect calls to dispatch;
    connect dispatch to terminal;
    flow incidentFlow of IncidentRecord from calls to dispatch { doc /* Incident data to dispatch. */ }
    flow orderFlow of DispatchOrder from dispatch to terminal { doc /* Dispatch orders to the terminal. */ }
    flow statusFlow of StatusReport from terminal to dispatch { doc /* Status back to dispatch. */ }
    message passIncidentRecord of IncidentRecord from calls to dispatch;
    message issueOrder of DispatchOrder from dispatch to terminal;
    message returnStatus of StatusReport from terminal to dispatch;
  }
  part systemInterfaces : SystemInterfaces { doc /* The systems. */ }

  // ---- System functions (SV-4, SV-5a) ----
  #SystemFunction action def AnswerCall { doc /* Receive and answer a 911 call. */ }
  #SystemFunction action def RecordIncident { doc /* Record the incident from the call. */ }
  #SystemFunction action def SelectResponder { doc /* Select the responder for an incident. */ }
  #SystemFunction action def NotifyResponder { doc /* Deliver the order to the responder. */ }
  flow callFlow of CallData from AnswerCall to RecordIncident;
  flow incidentFn of IncidentRecord from RecordIncident to SelectResponder;
  flow orderFn of DispatchOrder from SelectResponder to NotifyResponder;

  allocate AnswerCall to CallSystem;
  allocate RecordIncident to CallSystem;
  allocate SelectResponder to DispatchSystem;
  allocate NotifyResponder to ResponderTerminal;
  allocate AnswerCall to HandleIncident.answerCall;
  allocate RecordIncident to HandleIncident.recordIncident;
  allocate SelectResponder to HandleIncident.selectResponder;
  allocate NotifyResponder to HandleIncident.notifyResponder;

  comment /* StdV-1 is intentionally left empty: the input names no standard. */

  // ---- Requirements (values are best estimates flagged TBR) ----
  requirement <'REQ-1'> DispatchLatency {
    doc /* The emergency dispatch system shall deliver the dispatch order to the selected responder within 60 s (TBR) after the call taker answers the call. Rationale: best estimate from common PSAP dispatch targets; resolve with the PSAP's service-level target. */
  }
  requirement <'REQ-2'> RecordLatency {
    doc /* The call system shall deliver the incident record to the dispatch system within 20 s (TBR) after the call taker answers the call. Rationale: share of the end-to-end budget (REQ-1); resolve with a call-taking time study. */
  }
  requirement <'REQ-3'> SelectLatency {
    doc /* The dispatch system shall select a responder within 10 s (TBR) after receiving the incident record. Rationale: share of the end-to-end budget (REQ-1); resolve by prototype timing. */
  }
  requirement <'REQ-4'> OrderDeliveryLatency {
    doc /* The responder terminal shall display the dispatch order within 5 s (TBR) after the dispatch system issues it. Rationale: share of the end-to-end budget (REQ-1); resolve by network measurement. */
  }
  requirement <'REQ-5'> CallCapacity {
    doc /* The call system shall accept 20 (TBR) simultaneous 911 calls. Rationale: best estimate for one mid-size PSAP; resolve with the PSAP's peak-hour call statistics. */
  }

  satisfy DispatchLatency by EmergencySystem;
  satisfy RecordLatency by CallSystem;
  satisfy SelectLatency by DispatchSystem;
  satisfy OrderDeliveryLatency by ResponderTerminal;
  satisfy CallCapacity by CallSystem;

  #derivation connection {
    end #original ::> DispatchLatency;
    end #derive ::> RecordLatency;
    end #derive ::> SelectLatency;
    end #derive ::> OrderDeliveryLatency;
  }
  dependency from DispatchLatency to ResponderDispatching;
  dependency from RecordLatency to CallHandling;
  dependency from SelectLatency to ResponderDispatching;
  dependency from OrderDeliveryLatency to ResponderDispatching;
  dependency from CallCapacity to CallHandling;
}

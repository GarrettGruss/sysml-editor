package EmergencyDispatch {
  private import DoDAF::*;
  private import ScalarValues::*;
  private import RequirementDerivation::*;
  doc /* Emergency dispatch system that takes 911 calls and sends responders to incidents. */
  @ArchitectureDescription {
    purpose = "Describe how 911 calls are taken and responders are sent to incidents";
    scope = "One public safety answering point and the responders it dispatches";
    dateModified = "2026-12-14";
  }

  // CV-1, CV-2
  #Capability part def EmergencyResponse {
    doc /* Take an emergency report and get help to the incident. */
    @Vision {
      text = "Every emergency report leads to a responder at the incident";
    }
  }
  #Capability part def CallHandling :> EmergencyResponse {
    doc /* Answer 911 calls and record the incident. */
    @Vision {
      text = "Every 911 call is answered and recorded";
    }
  }
  #Capability part def ResponderDispatch :> EmergencyResponse {
    doc /* Select and send responders to an incident. */
    @Vision {
      text = "The nearest suitable responder is sent to each incident";
    }
  }

  // Data (DIV-2)
  item def CallData { doc /* What the caller reports. */ attribute callerNumber : String; attribute location : String; attribute description : String; }
  item def IncidentRecord { doc /* The recorded incident. */ attribute incidentId : String; attribute location : String; attribute priority : String; }
  item def DispatchOrder { doc /* An order to send a responder. */ attribute incidentId : String; attribute location : String; attribute unitId : String; }
  item def StatusUpdate { doc /* A responder status report. */ attribute unitId : String; attribute status : String; }

  // Operational performers (OV-1, OV-2, OV-6c)
  #OperationalPerformer part def Caller { doc /* A member of the public who reports an emergency by calling 911. */ }
  #OperationalPerformer part def CallTaker { doc /* Answers 911 calls and records the incident. */ }
  #OperationalPerformer part def Dispatcher { doc /* Assigns and sends responders to incidents. */ }
  #OperationalPerformer part def Responder { doc /* A police, fire or medical unit that goes to the incident. */ }

  // OV-4 (assumed organization)
  #Organization part def Psap {
    doc /* The public safety answering point that staffs the call takers and dispatchers. */
    part callTaker : CallTaker { doc /* PSAP call taker. */ }
    part dispatcher : Dispatcher { doc /* PSAP dispatcher. */ }
  }

  part def OperationalExchanges {
    doc /* Information exchanges between the operational performers. */
    part caller : Caller { doc /* The caller. */ }
    part taker : CallTaker { doc /* The call taker. */ }
    part dispatcher : Dispatcher { doc /* The dispatcher. */ }
    part responder : Responder { doc /* The responder. */ }
    connect caller to taker;
    connect taker to dispatcher;
    connect dispatcher to responder;
    #OperationalExchange flow emergencyCall of CallData from caller to taker { doc /* The caller reports the emergency. */ }
    #OperationalExchange flow incidentHandoff of IncidentRecord from taker to dispatcher { doc /* The call taker passes the recorded incident. */ }
    #OperationalExchange flow dispatchInstruction of DispatchOrder from dispatcher to responder { doc /* The dispatcher sends the responder. */ }
    #OperationalExchange flow unitReport of StatusUpdate from responder to dispatcher { doc /* The responder reports status. */ }
    message reportEmergency of CallData from caller to taker;
    message passIncident of IncidentRecord from taker to dispatcher;
    message sendResponder of DispatchOrder from dispatcher to responder;
    message reportStatus of StatusUpdate from responder to dispatcher;
  }
  part operationalExchanges : OperationalExchanges { doc /* The operational exchanges. */ }

  // OV-5a, OV-5b
  #OperationalActivity action def HandleIncident {
    doc /* Handle one emergency from the 911 call to the responder being sent. */
    action answerCall { doc /* Answer the 911 call. */ }
    action recordIncident { doc /* Record the incident details. */ }
    action assignResponder { doc /* Choose a responder for the incident. */ }
    action notifyResponder { doc /* Send the order to the responder. */ }
    action receiveOrder { doc /* The responder receives the order. */ }
    action reportStatus { doc /* The responder reports status to dispatch. */ }
    first answerCall then recordIncident;
    first recordIncident then assignResponder;
    first assignResponder then notifyResponder;
    flow of CallData from answerCall to recordIncident;
    flow of IncidentRecord from recordIncident to assignResponder;
    first notifyResponder then receiveOrder;
    first receiveOrder then reportStatus;
    flow of DispatchOrder from assignResponder to notifyResponder;
    flow of DispatchOrder from notifyResponder to receiveOrder;
    flow of StatusUpdate from receiveOrder to reportStatus;
  }
  allocate HandleIncident::answerCall to CallTaker;
  allocate HandleIncident::recordIncident to CallTaker;
  allocate HandleIncident::assignResponder to Dispatcher;
  allocate HandleIncident::notifyResponder to Dispatcher;
  allocate HandleIncident::receiveOrder to Responder;
  allocate HandleIncident::reportStatus to Responder;

  // Systems (SV-1, SV-2, SV-10c)
  #System part def EmergencySystem { doc /* The emergency dispatch system as a whole. */ }
  #System part def CallSystem :> EmergencySystem { doc /* Receives 911 calls and records incidents. */ }
  #System part def DispatchSystem :> EmergencySystem { doc /* Assigns responders and sends dispatch orders. */ }
  #System part def ResponderTerminal :> EmergencySystem { doc /* Vehicle terminal that shows orders to a responder and reports status. */ }

  part def SystemInterfaces {
    doc /* The systems and their interfaces. */
    part calls : CallSystem { doc /* Call intake. */ }
    part dispatch : DispatchSystem { doc /* Dispatch. */ }
    part terminal : ResponderTerminal { doc /* Responder terminal. */ }
    connect calls to dispatch;
    connect dispatch to terminal;
    flow incidentData of IncidentRecord from calls to dispatch { doc /* Recorded incident sent to dispatch. */ }
    flow orderData of DispatchOrder from dispatch to terminal { doc /* Dispatch order sent to the terminal. */ }
    flow statusData of StatusUpdate from terminal to dispatch { doc /* Responder status sent to dispatch. */ }
    message submitIncident of IncidentRecord from calls to dispatch;
    message issueOrder of DispatchOrder from dispatch to terminal;
    message returnStatus of StatusUpdate from terminal to dispatch;
  }
  part systemInterfaces : SystemInterfaces { doc /* The system interfaces. */ }

  // SV-4, SV-5a
  #SystemFunction action def ReceiveCall { doc /* Receive and answer a 911 call. */ }
  #SystemFunction action def CaptureIncident { doc /* Record the incident from the call. */ }
  #SystemFunction action def SelectResponder { doc /* Choose a responder for the incident. */ }
  #SystemFunction action def TransmitOrder { doc /* Send the dispatch order to the responder. */ }
  flow incidentCaptured of CallData from ReceiveCall to CaptureIncident;
  flow incidentForSelection of IncidentRecord from CaptureIncident to SelectResponder;
  flow orderForTransmit of DispatchOrder from SelectResponder to TransmitOrder;
  #SystemFunction action def DisplayOrder { doc /* Show the dispatch order to the responder. */ }
  #SystemFunction action def ReportStatus { doc /* Send the responder status back to dispatch. */ }
  flow orderForDisplay of DispatchOrder from TransmitOrder to DisplayOrder;
  flow statusFromTerminal of StatusUpdate from ReportStatus to SelectResponder;
  allocate DisplayOrder to ResponderTerminal;
  allocate ReportStatus to ResponderTerminal;
  allocate ReceiveCall to CallSystem;
  allocate CaptureIncident to CallSystem;
  allocate SelectResponder to DispatchSystem;
  allocate TransmitOrder to DispatchSystem;
  allocate ReceiveCall to HandleIncident::answerCall;
  allocate CaptureIncident to HandleIncident::recordIncident;
  allocate SelectResponder to HandleIncident::assignResponder;
  allocate TransmitOrder to HandleIncident::notifyResponder;
  allocate DisplayOrder to HandleIncident::receiveOrder;
  allocate ReportStatus to HandleIncident::reportStatus;

  // Requirements
  requirement <'REQ-1'> DispatchLatency {
    doc /* The emergency dispatch system shall send a dispatch order to a responder within 90 s (TBR) after the call taker answers the 911 call. Rationale: best estimate from typical PSAP practice; resolve with the PSAP's dispatch-time policy. */
  }
  requirement <'REQ-2'> RecordLatency {
    doc /* The call system shall record the incident within 30 s (TBR) after the call taker answers the 911 call. Rationale: best-estimate share of the end-to-end budget; resolve by timing call taker interviews. */
  }
  requirement <'REQ-3'> SelectLatency {
    doc /* The dispatch system shall select a responder within 45 s (TBR) after it receives the incident record. Rationale: best-estimate share of the end-to-end budget; resolve by dispatcher workflow study. */
  }
  requirement <'REQ-4'> OrderDeliveryLatency {
    doc /* The dispatch system shall deliver the dispatch order to the responder terminal within 5 s (TBR) after the responder is selected. Rationale: best estimate for a data network; resolve by network measurement. */
  }
  requirement <'REQ-5'> ConcurrentCalls {
    doc /* The call system shall handle 20 (TBR) simultaneous 911 calls. Rationale: best estimate for one PSAP; resolve with the PSAP's peak call-volume data. */
  }
  satisfy DispatchLatency by EmergencySystem;
  satisfy RecordLatency by CallSystem;
  satisfy SelectLatency by DispatchSystem;
  satisfy OrderDeliveryLatency by DispatchSystem;
  satisfy ConcurrentCalls by CallSystem;
  dependency from DispatchLatency to ResponderDispatch;
  dependency from RecordLatency to CallHandling;
  dependency from SelectLatency to ResponderDispatch;
  dependency from OrderDeliveryLatency to ResponderDispatch;
  dependency from ConcurrentCalls to CallHandling;

  comment /* StdV-1 is intentionally left empty: the input names no standard. */
  #derivation connection {
    end #original ::> DispatchLatency;
    end #derive ::> RecordLatency;
    end #derive ::> SelectLatency;
    end #derive ::> OrderDeliveryLatency;
  }
}

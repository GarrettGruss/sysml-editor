package Model {
    private import DoDAF::*;
    doc /*
     * DoDAF 2.02 architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how 911 calls are answered, incidents classified and responders dispatched, to support design and acquisition of a regional emergency dispatch system."; scope = "Regional public safety answering point (PSAP) and dispatch center, from call arrival to responder arrival and incident closure."; viewpointName = "Operational, systems, capability, standards and data views"; dateCreated = "2026-12-01"; }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every 911 caller reaches a call taker quickly and the right responders reach the incident in time to save life and property."; }
      doc /*
       * Ability to receive requests for emergency help and deliver an appropriate response to the incident scene.
       */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "Answer at least 95 percent of 911 calls within 15 seconds with an accurate caller location."; }
      doc /*
       * Ability to answer 911 calls, determine the caller location and capture the nature of the emergency.
       */
     }
     #Capability part def IncidentDispatch :> EmergencyResponse {
      @Vision { text = "Dispatch the closest suitable responders within 60 seconds of call answer for life-threatening incidents."; }
      doc /*
       * Ability to select the most suitable available responders for an incident and send them.
       */
     }
     #Capability part def ResponderCoordination :> EmergencyResponse {
      @Vision { text = "Dispatchers always know the status and position of every responder unit assigned to an incident."; }
      doc /*
       * Ability to track responder status and location and exchange updates with them until the incident is closed.
       */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     #OperationalPerformer part def Caller {
      doc /* Member of the public who reports an emergency by calling 911. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* PSAP staff member who answers 911 calls and interviews the caller. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /*
       * Dispatch center staff member who assigns responder units to incidents and monitors them.
       */
     }
     #OperationalPerformer part def Responder {
      doc /*
       * Police, fire or emergency medical crew that travels to the incident and resolves it.
       */
     }
     #Organization part def Psap {
      doc /*
       * Public safety answering point: the organization that answers 911 calls and dispatches responders.
       */
      part callTaker : CallTaker[1..*] {
       doc /* Call takers staffing the PSAP positions. */
      }
      part dispatcher : Dispatcher[1..*] {
       doc /* Dispatchers staffing the dispatch positions. */
      }
     }
     #Organization part def ResponseAgency {
      doc /*
       * Police, fire and emergency medical agencies that field the responder units.
       */
      part responder : Responder[1..*] {
       doc /* Responder units fielded by the agency. */
      }
     }
     part def EmergencyResponseOperations {
      doc /*
       * Operational context in which a caller, the PSAP staff and the responders exchange information about an emergency.
       */
      part caller : Caller;
      part callTaker : CallTaker;
      part dispatcher : Dispatcher;
      part responder : Responder;
      #OperationalExchange flow reportEmergency of EmergencyCall from caller to callTaker {
       doc /* The caller reports the emergency and its location to the call taker. */
      }
      #OperationalExchange flow handOffIncident of IncidentRecord from callTaker to dispatcher {
       doc /* The call taker passes the classified incident record to the dispatcher. */
      }
      #OperationalExchange flow sendDispatch of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher sends a dispatch order to the responder unit. */
      }
      #OperationalExchange flow reportUnitStatus of UnitStatus from responder to dispatcher {
       doc /* The responder unit reports its status and position to the dispatcher. */
      }
      message callReceived of EmergencyCall from caller to callTaker;
      then message incidentHandedOff of IncidentRecord from callTaker to dispatcher;
      then message unitDispatched of DispatchOrder from dispatcher to responder;
      then message statusReported of UnitStatus from responder to dispatcher;
     }
     #OperationalActivity action def AnswerCall {
      doc /* Answer an incoming 911 call and establish contact with the caller. */
     }
     #OperationalActivity action def ClassifyIncident {
      doc /*
       * Interview the caller to determine the incident type, location and priority.
       */
     }
     #OperationalActivity action def SelectResponders {
      doc /* Choose the closest available responder units suited to the incident. */
     }
     #OperationalActivity action def DispatchUnits {
      doc /* Send the selected responder units to the incident. */
     }
     #OperationalActivity action def MonitorResponse {
      doc /*
       * Track responder status and relay new information until the incident is resolved.
       */
     }
     #OperationalActivity action def CloseIncident {
      doc /* Record the outcome and close the incident record. */
     }
     #OperationalActivity action def HandleEmergency {
      doc /*
       * End-to-end operational process from the arrival of a 911 call to the closure of the incident.
       */
      action answerCall : AnswerCall {
       doc /* Answer the incoming 911 call. */
      }
      first start then answerCall;
      action classifyIncident : ClassifyIncident {
       doc /* Classify the incident type, location and priority. */
      }
      first answerCall then classifyIncident;
      action selectResponders : SelectResponders {
       doc /* Select the responder units to send. */
      }
      first classifyIncident then selectResponders;
      action dispatchUnits : DispatchUnits {
       doc /* Dispatch the selected units to the incident. */
      }
      first selectResponders then dispatchUnits;
      action monitorResponse : MonitorResponse {
       doc /* Monitor the responders until the incident is resolved. */
      }
      first dispatchUnits then monitorResponse;
      action closeIncident : CloseIncident {
       doc /* Close the incident and record the outcome. */
      }
      first closeIncident then done;
      first monitorResponse then closeIncident;
     }
    }
    package Systems {
     private import Model::Standards::NenaI3;
     private import Model::Standards::ApcoP25;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     private import Model::Data::EmergencyCall;
     private import Model::Operational::AnswerCall;
     private import Model::Operational::ClassifyIncident;
     private import Model::Operational::SelectResponders;
     private import Model::Operational::DispatchUnits;
     private import Model::Operational::MonitorResponse;
     private import Model::Operational::CloseIncident;
     private import Model::Needs::AnswerTime;
     private import Model::Needs::DispatchTime;
     private import Model::Needs::UnitStatusLatency;
     private import Model::Needs::Availability;
     private import Model::Operational::HandleEmergency::answerCall;
     private import Model::Operational::HandleEmergency::classifyIncident;
     private import Model::Operational::HandleEmergency::selectResponders;
     private import Model::Operational::HandleEmergency::dispatchUnits;
     private import Model::Operational::HandleEmergency::monitorResponse;
     private import Model::Operational::HandleEmergency::closeIncident;
     #System part def CallHandlingSystem {
      doc /*
       * Next generation 911 call-handling equipment that receives calls and delivers caller location to call takers.
       */
     }
     #System part def DispatchSystem {
      doc /*
       * Computer-aided dispatch system that records incidents, recommends units and issues dispatch orders.
       */
     }
     #System part def UnitLocationService {
      doc /*
       * Automatic vehicle location service that tracks the position and status of responder units.
       */
     }
     #System part def RadioNetwork {
      doc /*
       * Land mobile radio network that carries voice and data between the dispatch center and responder units.
       */
     }
     #System part def MobileDataTerminal {
      doc /*
       * Vehicle-mounted terminal that shows dispatch orders and sends unit status reports.
       */
     }
     #System part def EmergencyDispatchSystem {
      doc /*
       * The complete emergency dispatch system: call handling, dispatch, unit tracking, radio and vehicle terminals.
       */
      part callHandling : CallHandlingSystem;
      part dispatch : DispatchSystem;
      part unitLocation : UnitLocationService;
      part radio : RadioNetwork;
      part terminal : MobileDataTerminal[1..*];
      ref item callDeliveryStandard : NenaI3;
      ref item radioStandard : ApcoP25;
      flow createIncident of IncidentRecord from callHandling to dispatch {
       doc /*
        * Call-handling equipment passes the incident record and caller location to the dispatch system.
        */
      }
      flow transmitOrder of DispatchOrder from dispatch to radio {
       doc /*
        * The dispatch system hands the dispatch order to the radio network for transmission.
        */
      }
      flow deliverOrder of DispatchOrder from radio to terminal {
       doc /* The radio network delivers the dispatch order to the vehicle terminal. */
      }
      flow reportPosition of UnitStatus from terminal to unitLocation {
       doc /*
        * The vehicle terminal reports unit status and position to the unit location service.
        */
      }
      flow updateUnitStatus of UnitStatus from unitLocation to dispatch {
       doc /*
        * The unit location service updates the dispatch system with current unit status.
        */
      }
      message incidentCreated of IncidentRecord from callHandling to dispatch;
      then message orderTransmitted of DispatchOrder from dispatch to radio;
      then message orderDelivered of DispatchOrder from radio to terminal;
      then message positionReported of UnitStatus from terminal to unitLocation;
     }
     #SystemFunction action def ReceiveCall {
      doc /*
       * Accept an incoming 911 call and present it with caller location to a call taker.
       */
     }
     #SystemFunction action def CreateIncident {
      doc /* Create and store the incident record with type, location and priority. */
     }
     #SystemFunction action def RecommendUnits {
      doc /*
       * Rank available units by distance and capability and recommend the best ones.
       */
     }
     #SystemFunction action def TransmitDispatchOrder {
      doc /* Send the dispatch order over radio and data links to the selected units. */
     }
     #SystemFunction action def TrackUnits {
      doc /*
       * Collect unit position and status reports and keep the unit board current.
       */
     }
     #SystemFunction action def ArchiveIncident {
      doc /* Store the closed incident record with its time stamps for later review. */
     }
     flow callToIncident of EmergencyCall from ReceiveCall to CreateIncident;
     flow incidentToRecommendation of IncidentRecord from CreateIncident to RecommendUnits;
     flow recommendationToOrder of DispatchOrder from RecommendUnits to TransmitDispatchOrder;
     flow statusToRecommendation of UnitStatus from TrackUnits to RecommendUnits;
     flow statusToArchive of UnitStatus from TrackUnits to ArchiveIncident;
     allocate ReceiveCall to CallHandlingSystem;
     allocate CreateIncident to DispatchSystem;
     allocate RecommendUnits to DispatchSystem;
     allocate TransmitDispatchOrder to RadioNetwork;
     allocate TrackUnits to UnitLocationService;
     allocate ArchiveIncident to DispatchSystem;
     allocate ReceiveCall to AnswerCall;
     allocate CreateIncident to ClassifyIncident;
     allocate RecommendUnits to SelectResponders;
     allocate TransmitDispatchOrder to DispatchUnits;
     allocate TrackUnits to MonitorResponse;
     allocate ArchiveIncident to CloseIncident;
     satisfy AnswerTime by CallHandlingSystem;
     satisfy DispatchTime by DispatchSystem;
     satisfy UnitStatusLatency by UnitLocationService;
     satisfy Availability by CallHandlingSystem;
     allocate ReceiveCall to answerCall;
     allocate CreateIncident to classifyIncident;
     allocate RecommendUnits to selectResponders;
     allocate TransmitDispatchOrder to dispatchUnits;
     allocate TrackUnits to monitorResponse;
     allocate ArchiveIncident to closeIncident;
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     item def EmergencyCall {
      doc /* A 911 call as received by the PSAP. */
      attribute callerNumber : String;
      attribute callerLocation : String;
     }
     item def IncidentRecord {
      doc /* The record of an incident, from first report to closure. */
      attribute incidentType : String;
      attribute priority : Integer;
     }
     item def DispatchOrder {
      doc /* Instruction sent to a responder unit to proceed to an incident. */
      attribute unitId : String;
      attribute incidentLocation : String;
     }
     item def UnitStatus {
      doc /* Status and position report of a responder unit. */
      attribute unitId : String;
      attribute status : String;
     }
    }
    package Standards {
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for next generation 911 call delivery and location. */
      attribute id = "NENA-STA-010";
     }
     #Standard item def ApcoP25 {
      doc /*
       * APCO Project 25 standard for interoperable public safety land mobile radio.
       */
      attribute id = "TIA-102";
     }
    }
    package Needs {
     requirement <'REQ-001'> AnswerTime {
      doc /*
       * The call-handling system shall deliver at least 95 percent of 911 calls to a call taker within 15 seconds of arrival.
       */
     }
     requirement <'REQ-002'> DispatchTime {
      doc /*
       * The dispatch system shall issue a dispatch order within 60 seconds of call answer for life-threatening incidents.
       */
     }
     requirement <'REQ-003'> UnitStatusLatency {
      doc /*
       * The unit location service shall update the position of every responder unit at least every 10 seconds.
       */
     }
     requirement <'REQ-004'> Availability {
      doc /*
       * The call-handling system shall be available at least 99.999 percent of the time.
       */
     }
    }
}

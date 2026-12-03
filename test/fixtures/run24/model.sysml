package Model {
    private import DoDAF::*;
    doc /*
     * Emergency dispatch architecture: takes 911 calls from the public, creates incidents and sends responders to them.
     */
    @ArchitectureDescription { purpose = "Describe how the emergency dispatch system receives 911 calls and sends responders to incidents."; scope = "Call intake at the public safety answering point, incident creation, unit recommendation, dispatch and responder coordination."; dateModified = "2026-12-02"; }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every emergency caller reaches help quickly and the right responders arrive at the right place."; }
      doc /*
       * Overall capability to turn a public emergency call into a timely, coordinated field response.
       */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "Every 911 call is answered and its location and nature are known within seconds."; }
      doc /* Capability to answer, locate and triage emergency calls. */
     }
     #Capability part def IncidentDispatch :> EmergencyResponse {
      @Vision { text = "The nearest suitable responder is assigned and notified without delay."; }
      doc /*
       * Capability to create incidents and assign and notify the best available responders.
       */
     }
     #Capability part def ResponderCoordination :> EmergencyResponse {
      @Vision { text = "Dispatchers always know where every unit is and what it is doing."; }
      doc /*
       * Capability to track responder units and keep dispatchers and responders informed.
       */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     private import Model::Data::LocationFix;
     #OperationalPerformer part def Caller {
      doc /* A member of the public who reports an emergency by calling 911. */
     }
     #OperationalPerformer part def CallTaker {
      doc /*
       * Answers 911 calls, interviews the caller and records the incident details.
       */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Selects and assigns responder units to incidents and monitors them. */
     }
     #OperationalPerformer part def ResponderUnit {
      doc /* A police, fire or medical crew that travels to and handles an incident. */
     }
     #Organization part def Psap {
      doc /*
       * Public safety answering point: the center that answers 911 calls and dispatches responders.
       */
      part callTaker : CallTaker {
       doc /* Call takers staffing the PSAP. */
      }
      part dispatcher : Dispatcher {
       doc /* Dispatchers staffing the PSAP. */
      }
     }
     #Organization part def ResponseAgency {
      doc /* Police, fire and emergency medical agencies that field responder units. */
      part unit : ResponderUnit[1..*] {
       doc /* Responder units fielded by the agency. */
      }
     }
     part def DispatchOperations {
      doc /*
       * Operational context: who talks to whom when an emergency call is handled.
       */
      part caller : Caller {
       doc /* The person reporting the emergency. */
      }
      part callTaker : CallTaker {
       doc /* The call taker who answers the call. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher who assigns units. */
      }
      part responder : ResponderUnit {
       doc /* The responder unit sent to the incident. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow callReport of EmergencyCall from caller to callTaker {
       doc /* The caller reports the emergency to the call taker. */
      }
      #OperationalExchange flow incidentHandoff of IncidentRecord from callTaker to dispatcher {
       doc /* The call taker passes the incident to the dispatcher. */
      }
      #OperationalExchange flow dispatchInstruction of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher instructs the responder unit to attend. */
      }
      #OperationalExchange flow statusReport of UnitStatus from responder to dispatcher {
       doc /* The responder unit reports its status to the dispatcher. */
      }
      message callReportMsg of EmergencyCall from caller to callTaker;
      then message incidentHandoffMsg of IncidentRecord from callTaker to dispatcher;
      then message dispatchInstructionMsg of DispatchOrder from dispatcher to responder;
      then message statusReportMsg of UnitStatus from responder to dispatcher;
     }
     #OperationalActivity action def HandleEmergencyCall {
      doc /* End to end operational activity from a 911 call to responders on scene. */
      action answerCall {
       doc /* Answer the 911 call and interview the caller. */
      }
      action locateCaller {
       doc /* Establish where the emergency is. */
      }
      first answerCall then locateCaller;
      action createIncident {
       doc /* Record the incident with its type, priority and address. */
      }
      first locateCaller then createIncident;
      action selectUnits {
       doc /* Choose the best available responder units for the incident. */
      }
      first createIncident then selectUnits;
      action notifyUnits {
       doc /* Send the dispatch order to the selected units. */
      }
      first selectUnits then notifyUnits;
      action trackUnits {
       doc /* Follow unit status until the incident is resolved. */
      }
      first notifyUnits then trackUnits;
      flow callDetails of EmergencyCall from answerCall to locateCaller;
      flow position of LocationFix from locateCaller to createIncident;
      flow incident of IncidentRecord from createIncident to selectUnits;
      flow order of DispatchOrder from selectUnits to notifyUnits;
      flow status of UnitStatus from notifyUnits to trackUnits;
     }
    }
    package Systems {
     private import Model::Standards::NenaI3;
     private import Model::Standards::P25;
     private import Model::Standards::EmergencyDataExchangeLanguage;
     private import Model::Data::EmergencyCall;
     private import Model::Data::LocationFix;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     private import Model::Operational::HandleEmergencyCall::answerCall;
     private import Model::Operational::HandleEmergencyCall::locateCaller;
     private import Model::Operational::HandleEmergencyCall::selectUnits;
     private import Model::Operational::HandleEmergencyCall::notifyUnits;
     private import Model::Operational::HandleEmergencyCall::trackUnits;
     private import Model::Needs::AnswerWithinTenSeconds;
     private import Model::Needs::LocateWithinFiftyMeters;
     private import Model::Needs::DispatchWithinSixtySeconds;
     private import Model::Needs::DeliverOrderWithinFiveSeconds;
     #System part def EmergencySystem {
      doc /* Common base for the systems of the emergency dispatch architecture. */
     }
     #System part def CallSystem :> EmergencySystem {
      doc /* Receives 911 calls from the network and presents them to call takers. */
      ref item nena : NenaI3 {
       doc /* Call handling standard followed by the call system. */
      }
     }
     #System part def LocationService :> EmergencySystem {
      doc /* Provides the caller position from the network and mapping data. */
     }
     #System part def CadSystem :> EmergencySystem {
      doc /*
       * Computer aided dispatch: manages incidents, recommends units and issues dispatch orders.
       */
      ref item edxl : EmergencyDataExchangeLanguage {
       doc /*
        * Data exchange standard used by dispatch to share incidents with agencies.
        */
      }
     }
     #System part def RadioSystem :> EmergencySystem {
      doc /*
       * Carries dispatch orders to responder units and unit status back to dispatch.
       */
      ref item p25 : P25 {
       doc /* Radio standard followed by the radio system. */
      }
     }
     part def DispatchSystems {
      doc /*
       * Container of the systems that make up the emergency dispatch system and their interfaces.
       */
      part callSystem : CallSystem {
       doc /* The call system in the dispatch center. */
      }
      part locationService : LocationService {
       doc /* The location service used to place callers. */
      }
      part cad : CadSystem {
       doc /* The computer aided dispatch system. */
      }
      part radio : RadioSystem {
       doc /* The radio system linking dispatch and field units. */
      }
      connect callSystem to cad;
      connect locationService to cad;
      connect cad to radio;
      flow callData of EmergencyCall from callSystem to cad {
       doc /* Call details passed from the call system to dispatch. */
      }
      flow locationData of LocationFix from locationService to cad {
       doc /* Caller position passed from the location service to dispatch. */
      }
      flow dispatchOrders of DispatchOrder from cad to radio {
       doc /* Dispatch orders passed from dispatch to the radio system. */
      }
      flow unitReports of UnitStatus from radio to cad {
       doc /* Unit status reports passed from the radio system to dispatch. */
      }
      message callDataMsg of EmergencyCall from callSystem to cad;
      then message locationDataMsg of LocationFix from locationService to cad;
      then message dispatchOrdersMsg of DispatchOrder from cad to radio;
      then message unitReportsMsg of UnitStatus from radio to cad;
     }
     part dispatchSystems : DispatchSystems {
      doc /* The emergency dispatch system as deployed. */
     }
     #SystemFunction action receiveCall {
      doc /* Accept an incoming 911 call and present it with caller details. */
     }
     #SystemFunction action resolveLocation {
      doc /* Determine the caller position and match it to an address. */
     }
     #SystemFunction action recommendUnits {
      doc /*
       * Rank available responder units by proximity and capability for an incident.
       */
     }
     #SystemFunction action transmitDispatch {
      doc /* Send the dispatch order to the unit over the radio network. */
     }
     #SystemFunction action collectUnitStatus {
      doc /* Receive unit status reports and update the incident picture. */
     }
     flow callToRecommend of EmergencyCall from receiveCall to recommendUnits;
     flow locationToRecommend of LocationFix from resolveLocation to recommendUnits;
     flow recommendToTransmit of DispatchOrder from recommendUnits to transmitDispatch;
     flow statusToRecommend of UnitStatus from collectUnitStatus to recommendUnits;
     allocate receiveCall to CallSystem;
     allocate resolveLocation to LocationService;
     allocate recommendUnits to CadSystem;
     allocate transmitDispatch to RadioSystem;
     allocate collectUnitStatus to RadioSystem;
     allocate receiveCall to answerCall;
     allocate resolveLocation to locateCaller;
     allocate recommendUnits to selectUnits;
     allocate transmitDispatch to notifyUnits;
     allocate collectUnitStatus to trackUnits;
     satisfy AnswerWithinTenSeconds by CallSystem;
     satisfy LocateWithinFiftyMeters by LocationService;
     satisfy DispatchWithinSixtySeconds by CadSystem;
     satisfy DeliverOrderWithinFiveSeconds by RadioSystem;
    }
    package Standards {
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for next generation 911 call handling. */
      attribute id = "NENA-STA-010";
     }
     #Standard item def P25 {
      doc /* APCO Project 25 standard for public safety land mobile radio. */
      attribute id = "TIA-102";
     }
     #Standard item def EmergencyDataExchangeLanguage {
      doc /* OASIS EDXL-DE standard for exchanging emergency data between systems. */
      attribute id = "OASIS-EDXL-DE-2.0";
     }
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Real;
     private import ScalarValues::Integer;
     private import ScalarValues::Boolean;
     item def EmergencyCall {
      doc /* A 911 call as received, with caller number and call time. */
      attribute callerNumber : String;
      attribute receivedAt : String;
     }
     item def LocationFix {
      doc /* Caller position estimate with its accuracy. */
      attribute latitude : Real;
      attribute longitude : Real;
      attribute accuracyMeters : Real;
     }
     item def IncidentRecord {
      doc /* The incident created from a call: type, priority, address and status. */
      attribute incidentType : String;
      attribute priority : Integer;
      attribute address : String;
     }
     item def DispatchOrder {
      doc /* Instruction sent to a responder unit to attend an incident. */
      attribute unitId : String;
      attribute incidentId : String;
     }
     item def UnitStatus {
      doc /* Availability and position report of a responder unit. */
      attribute unitId : String;
      attribute available : Boolean;
     }
    }
    package Needs {
     requirement <'REQ-1'> AnswerWithinTenSeconds {
      doc /*
       * The call system shall present 90 percent of 911 calls to a call taker within 10 seconds of arrival.
       */
     }
     requirement <'REQ-2'> LocateWithinFiftyMeters {
      doc /*
       * The location service shall report the caller position to within 50 meters for 80 percent of wireless calls.
       */
     }
     requirement <'REQ-3'> DispatchWithinSixtySeconds {
      doc /*
       * The dispatch system shall recommend responder units within 60 seconds of incident creation.
       */
     }
     requirement <'REQ-4'> DeliverOrderWithinFiveSeconds {
      doc /*
       * The radio system shall deliver a dispatch order to the unit within 5 seconds of its transmission.
       */
     }
    }
}

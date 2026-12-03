package Model {
    private import DoDAF::*;
    doc /*
     * Architecture of a regional emergency dispatch system that takes 911 calls at a public safety answering point (PSAP) and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how 911 calls are answered, turned into incidents and answered with dispatched responders."; scope = "Call answering, incident creation, dispatch and field response for one regional PSAP."; viewpointName = "Operational and systems viewpoint"; dateCreated = "2026-12-02"; dateModified = "2026-12-02"; }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every person who calls 911 gets the right help quickly."; }
      doc /*
       * Overall ability to turn a request for help into a timely, coordinated response.
       */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "Every call is answered, located and understood on the first contact."; }
      doc /*
       * Ability to answer emergency calls and capture caller, location and nature of the emergency.
       */
     }
     #Capability part def IncidentDispatch :> EmergencyResponse {
      @Vision { text = "The nearest suitable responders are assigned within seconds."; }
      doc /*
       * Ability to open an incident and assign the nearest suitable responders to it.
       */
     }
     #Capability part def FieldResponse :> EmergencyResponse {
      @Vision { text = "Responders arrive informed and keep dispatch aware of their status."; }
      doc /*
       * Ability of responders to reach, work and close an incident with status shared back to dispatch.
       */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     #OperationalPerformer part def Caller {
      doc /* A member of the public who reports an emergency by calling 911. */
     }
     #OperationalPerformer part def CallTaker {
      doc /*
       * PSAP staff member who answers 911 calls and records the emergency details.
       */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* PSAP staff member who selects and assigns responders to incidents. */
     }
     #OperationalPerformer part def Responder {
      doc /* Police, fire or medical crew that travels to and handles the incident. */
     }
     #Organization part def Psap {
      doc /*
       * Public safety answering point that receives 911 calls and dispatches responders.
       */
      part callTaker : CallTaker {
       doc /* Call taker position inside the PSAP. */
      }
      part dispatcher : Dispatcher {
       doc /* Dispatcher position inside the PSAP. */
      }
     }
     #Organization part def ResponderAgency {
      doc /*
       * Police, fire and emergency medical agencies that supply the field responders.
       */
      part responder : Responder[*] {
       doc /* Field crews supplied by the agency. */
      }
     }
     part def EmergencyOperations {
      doc /*
       * The operational performers that take part in handling one emergency, with their connections and exchanges.
       */
      part caller : Caller {
       doc /* The person reporting the emergency. */
      }
      part callTaker : CallTaker {
       doc /* The call taker answering the 911 call. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher assigning responders. */
      }
      part responder : Responder {
       doc /* The responder crew sent to the incident. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow callReport of EmergencyCall from caller to callTaker {
       doc /* The caller describes the emergency to the call taker. */
      }
      #OperationalExchange flow incidentHandoff of IncidentRecord from callTaker to dispatcher {
       doc /* The call taker passes the new incident to the dispatcher. */
      }
      #OperationalExchange flow dispatchInstruction of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher tells the responder where to go. */
      }
      #OperationalExchange flow statusReport of UnitStatus from responder to dispatcher {
       doc /* The responder reports status back to the dispatcher. */
      }
      message callReportMsg of EmergencyCall from caller to callTaker;
      then message incidentHandoffMsg of IncidentRecord from callTaker to dispatcher;
      then message dispatchInstructionMsg of DispatchOrder from dispatcher to responder;
      then message statusReportMsg of UnitStatus from responder to dispatcher;
     }
     part emergencyOperations : EmergencyOperations {
      doc /* The operational architecture in use at the PSAP. */
     }
     #OperationalActivity action def HandleEmergency {
      doc /* End-to-end operational activity from a 911 call to a closed incident. */
      action answerCall {
       doc /* Answer the 911 call and establish contact. */
      }
      action gatherDetails {
       doc /* Confirm location and nature of the emergency. */
      }
      first answerCall then gatherDetails;
      action createIncident {
       doc /* Open an incident record with type and priority. */
      }
      first gatherDetails then createIncident;
      action selectResponders {
       doc /* Choose the nearest suitable responder units. */
      }
      first createIncident then selectResponders;
      action sendResponders {
       doc /* Send the selected units to the incident. */
      }
      first selectResponders then sendResponders;
      action resolveIncident {
       doc /* Work the incident on scene and close it. */
      }
      first sendResponders then resolveIncident;
      flow incidentToSelect of IncidentRecord from createIncident to selectResponders;
      flow orderToSend of DispatchOrder from selectResponders to sendResponders;
     }
    }
    package Systems {
     private import Model::Standards::NenaI3;
     private import Model::Standards::Apco25;
     private import Model::Data::EmergencyCall;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     private import Model::Operational::HandleEmergency::answerCall;
     private import Model::Operational::HandleEmergency::gatherDetails;
     private import Model::Operational::HandleEmergency::createIncident;
     private import Model::Operational::HandleEmergency::selectResponders;
     private import Model::Operational::HandleEmergency::sendResponders;
     private import Model::Operational::HandleEmergency::resolveIncident;
     private import Model::Data::IncidentRecord;
     private import Model::Requirements::AnswerWithinTenSeconds;
     private import Model::Requirements::DispatchWithinSixtySeconds;
     private import Model::Requirements::RadioCoverage;
     #System part def EmergencySystem {
      doc /* Common base for the systems that support emergency dispatch. */
     }
     #System part def CallSystem :> EmergencySystem {
      doc /*
       * Receives 911 calls, delivers voice and caller location to the call taker.
       */
      ref item nena : NenaI3 {
       doc /* Call delivery follows NENA i3. */
      }
     }
     #System part def CadSystem :> EmergencySystem {
      doc /*
       * Computer-aided dispatch system that keeps incidents, recommends units and tracks their status.
       */
     }
     #System part def RadioSystem :> EmergencySystem {
      doc /*
       * Land mobile radio network that carries dispatch orders and unit status to and from responders.
       */
      ref item apco : Apco25 {
       doc /* Radio interoperability follows APCO P25. */
      }
     }
     part def DispatchSystems {
      doc /*
       * The systems of the PSAP dispatch architecture with their interfaces and exchanges.
       */
      part callSystem : CallSystem {
       doc /* The PSAP call handling system. */
      }
      part cadSystem : CadSystem {
       doc /* The PSAP computer-aided dispatch system. */
      }
      part radioSystem : RadioSystem {
       doc /* The radio network to field units. */
      }
      connect callSystem to cadSystem;
      connect cadSystem to radioSystem;
      flow callData of EmergencyCall from callSystem to cadSystem {
       doc /* Call details and caller location sent to CAD. */
      }
      flow orderData of DispatchOrder from cadSystem to radioSystem {
       doc /* Dispatch orders sent to the radio network. */
      }
      flow statusData of UnitStatus from radioSystem to cadSystem {
       doc /* Unit status and position returned to CAD. */
      }
      message callDataMsg of EmergencyCall from callSystem to cadSystem;
      then message orderDataMsg of DispatchOrder from cadSystem to radioSystem;
      then message statusDataMsg of UnitStatus from radioSystem to cadSystem;
     }
     part dispatchSystems : DispatchSystems {
      doc /* The dispatch systems as deployed at the PSAP. */
     }
     #SystemFunction action receiveCallData {
      doc /* Accept the incoming call and deliver voice and caller location. */
     }
     #SystemFunction action recordIncident {
      doc /* Create and store the incident record from the call data. */
     }
     #SystemFunction action recommendUnits {
      doc /* Rank available units by distance and suitability for the incident. */
     }
     #SystemFunction action transmitOrder {
      doc /* Transmit the dispatch order to the unit over radio. */
     }
     #SystemFunction action trackUnitStatus {
      doc /* Receive unit status and position reports and update the incident. */
     }
     allocate receiveCallData to CallSystem;
     allocate recordIncident to CadSystem;
     allocate recommendUnits to CadSystem;
     allocate transmitOrder to RadioSystem;
     allocate trackUnitStatus to CadSystem;
     allocate receiveCallData to answerCall;
     allocate receiveCallData to gatherDetails;
     allocate recordIncident to createIncident;
     allocate recommendUnits to selectResponders;
     allocate transmitOrder to sendResponders;
     allocate trackUnitStatus to resolveIncident;
     flow callToIncident of EmergencyCall from receiveCallData to recordIncident;
     flow incidentToRecommend of IncidentRecord from recordIncident to recommendUnits;
     flow recommendToTransmit of DispatchOrder from recommendUnits to transmitOrder;
     flow statusToRecommend of UnitStatus from trackUnitStatus to recommendUnits;
     satisfy AnswerWithinTenSeconds by CallSystem;
     satisfy DispatchWithinSixtySeconds by CadSystem;
     satisfy RadioCoverage by RadioSystem;
    }
    package Standards {
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for IP-based next generation 911 call delivery. */
      attribute id = "NENA-STA-010";
     }
     #Standard item def Apco25 {
      doc /*
       * APCO Project 25 standard for interoperable public safety land mobile radio.
       */
      attribute id = "TIA-102";
     }
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     private import ScalarValues::Real;
     item def EmergencyCall {
      doc /* A 911 call as received: voice, caller number and reported location. */
      attribute callerNumber : String {
       doc /* Telephone number of the caller. */
      }
      attribute reportedLocation : String {
       doc /* Location of the emergency as stated or located. */
      }
     }
     item def IncidentRecord {
      doc /*
       * The incident created from a call: type, priority, location and assigned units.
       */
      attribute incidentType : String {
       doc /* Kind of emergency, such as fire, medical or crime. */
      }
      attribute priority : Integer {
       doc /* Priority level, 1 being most urgent. */
      }
     }
     item def DispatchOrder {
      doc /* Instruction sent to a responder unit to go to an incident. */
      attribute unitId : String {
       doc /* Identifier of the unit being dispatched. */
      }
      attribute incidentLocation : String {
       doc /* Where the unit must go. */
      }
     }
     item def UnitStatus {
      doc /* Status and position report from a responder unit. */
      attribute unitState : String {
       doc /* Current state, such as en route, on scene or available. */
      }
      attribute latitude : Real {
       doc /* Reported latitude of the unit. */
      }
     }
    }
    package Requirements {
     requirement <'REQ-1'> AnswerWithinTenSeconds {
      doc /*
       * The call system shall deliver 90 percent of 911 calls to a call taker within 10 seconds of arrival.
       */
     }
     requirement <'REQ-2'> DispatchWithinSixtySeconds {
      doc /*
       * The CAD system shall recommend responder units within 60 seconds of incident creation.
       */
     }
     requirement <'REQ-3'> RadioCoverage {
      doc /*
       * The radio system shall reach responder units across 99 percent of the service area.
       */
     }
    }
}

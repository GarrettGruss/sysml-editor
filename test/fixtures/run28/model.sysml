package Model {
    private import DoDAF::*;
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how a 911 emergency dispatch system receives calls, creates incidents and sends responders."; scope = "From a caller placing a 911 call through call answering, incident creation, responder dispatch and incident closure."; viewpointName = "Emergency Dispatch Architecture"; dateCreated = "2026-12-02"; dateModified = "2026-12-02"; }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every 911 caller reaches help quickly and the right responders arrive at the incident."; }
      doc /* Ability to respond to public emergencies reported by telephone. */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "Every call is answered and the caller located within seconds."; }
      doc /* Ability to receive, answer and locate 911 calls. */
     }
     #Capability part def IncidentDispatch :> EmergencyResponse {
      @Vision { text = "The nearest suitable unit is assigned to every incident without delay."; }
      doc /* Ability to create incidents and assign responder units to them. */
     }
     #Capability part def ResponderCoordination :> EmergencyResponse {
      @Vision { text = "Dispatch always knows where every unit is and what it is doing."; }
      doc /* Ability to communicate with and track responder units in the field. */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusReport;
     #OperationalPerformer part def Caller {
      doc /* Member of the public who places a 911 call to report an emergency. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Person who answers 911 calls and gathers incident details. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Person who selects and sends responder units to an incident. */
     }
     #OperationalPerformer part def Responder {
      doc /* Police, fire or medical unit that travels to and handles an incident. */
     }
     part def EmergencyOperations {
      doc /* Container that wires the operational performers together. */
      part caller : Caller {
       doc /* The person reporting the emergency. */
      }
      part callTaker : CallTaker {
       doc /* The person answering the call. */
      }
      part dispatcher : Dispatcher {
       doc /* The person sending responders. */
      }
      part responder : Responder {
       doc /* The responder unit sent to the incident. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow reportCall of EmergencyCall from caller to callTaker {
       doc /* The caller reports the emergency to the call taker. */
      }
      #OperationalExchange flow incidentHandoff of IncidentRecord from callTaker to dispatcher {
       doc /* The call taker passes the incident to the dispatcher. */
      }
      #OperationalExchange flow sendUnit of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher orders a unit to the incident. */
      }
      #OperationalExchange flow unitUpdate of StatusReport from responder to dispatcher {
       doc /* The responder reports its status to the dispatcher. */
      }
      message reportCallMsg of EmergencyCall from caller to callTaker;
      then message incidentHandoffMsg of IncidentRecord from callTaker to dispatcher;
      then message sendUnitMsg of DispatchOrder from dispatcher to responder;
      then message unitUpdateMsg of StatusReport from responder to dispatcher;
     }
     part operations : EmergencyOperations {
      doc /* The operational performers of the emergency dispatch architecture. */
     }
     #Organization part def Psap {
      doc /*
       * Public safety answering point that answers 911 calls and dispatches responders.
       */
      part callTaker : CallTaker {
       doc /* Call taker staff of the PSAP. */
      }
      part dispatcher : Dispatcher {
       doc /* Dispatcher staff of the PSAP. */
      }
     }
     #Organization part def ResponderAgency {
      doc /*
       * Police, fire and emergency medical agencies that provide responder units.
       */
      part unit : Responder {
       doc /* Responder units of the agency. */
      }
     }
     #OperationalActivity action def HandleEmergency {
      doc /*
       * Receive a 911 call, create an incident, send responders and close the incident.
       */
      action receiveCall {
       doc /* Answer the 911 call and take the caller's report. */
      }
      action createIncident {
       doc /* Locate the caller and record the incident with a priority. */
      }
      first receiveCall then createIncident;
      action dispatchUnit {
       doc /* Select a suitable responder unit and order it to the incident. */
      }
      first createIncident then dispatchUnit;
      action attendScene {
       doc /* Travel to the incident, handle it and report status. */
      }
      first dispatchUnit then attendScene;
      action closeIncident {
       doc /* Mark the incident resolved and release the unit. */
      }
      first attendScene then closeIncident;
      flow of EmergencyCall from receiveCall to createIncident;
      flow of IncidentRecord from createIncident to dispatchUnit;
      flow of DispatchOrder from dispatchUnit to attendScene;
      flow of StatusReport from attendScene to closeIncident;
     }
    }
    package Systems {
     private import Model::Standards::NenaI3;
     private import Model::Standards::ApcoP25;
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusReport;
     private import Model::Operational::HandleEmergency::receiveCall;
     private import Model::Operational::HandleEmergency::createIncident;
     private import Model::Operational::HandleEmergency::dispatchUnit;
     private import Model::Operational::HandleEmergency::attendScene;
     private import Model::Operational::HandleEmergency::closeIncident;
     #System part def DispatchSystem {
      doc /* Generic system element of the emergency dispatch system of systems. */
     }
     #System part def CallSystem :> DispatchSystem {
      doc /*
       * Telephony system that receives 911 calls from the public network and presents them to call takers.
       */
      ref item nena : NenaI3 {
       doc /* Call delivery follows NENA i3. */
      }
     }
     #System part def CadSystem :> DispatchSystem {
      doc /*
       * Computer-aided dispatch system that records incidents and recommends and assigns responder units.
       */
     }
     #System part def LocationService :> DispatchSystem {
      doc /* Service that finds the caller's location from the call and map data. */
     }
     #System part def RadioSystem :> DispatchSystem {
      doc /* Land mobile radio system linking dispatchers with responder units. */
      ref item p25 : ApcoP25 {
       doc /* Radio communication follows APCO P25. */
      }
     }
     part def EmergencyDispatchSystems {
      doc /* Container that wires the dispatch systems together. */
      part callSystem : CallSystem {
       doc /* The 911 call handling telephony system. */
      }
      part locationService : LocationService {
       doc /* The caller location service. */
      }
      part cadSystem : CadSystem {
       doc /* The computer-aided dispatch system. */
      }
      part radioSystem : RadioSystem {
       doc /* The responder radio system. */
      }
      connect callSystem to locationService;
      connect locationService to cadSystem;
      connect cadSystem to radioSystem;
      flow callData of EmergencyCall from callSystem to locationService {
       doc /* The call system sends the call and number to the location service. */
      }
      flow locatedIncident of IncidentRecord from locationService to cadSystem {
       doc /* The location service sends the located incident to dispatch. */
      }
      flow radioOrder of DispatchOrder from cadSystem to radioSystem {
       doc /* Dispatch sends the order to the radio system for transmission. */
      }
      flow unitReport of StatusReport from radioSystem to cadSystem {
       doc /* The radio system returns unit status to dispatch. */
      }
      message callDataMsg of EmergencyCall from callSystem to locationService;
      then message locatedIncidentMsg of IncidentRecord from locationService to cadSystem;
      then message radioOrderMsg of DispatchOrder from cadSystem to radioSystem;
      then message unitReportMsg of StatusReport from radioSystem to cadSystem;
     }
     part dispatchSystems : EmergencyDispatchSystems {
      doc /* The systems of the emergency dispatch architecture. */
     }
     #SystemFunction action def AnswerCall {
      doc /* Accept an incoming 911 call and present it to a call taker. */
     }
     #SystemFunction action def LocateCaller {
      doc /* Determine the caller's location and build the incident record. */
     }
     #SystemFunction action def AssignUnit {
      doc /* Recommend and assign the nearest suitable responder unit to an incident. */
     }
     #SystemFunction action def TransmitOrder {
      doc /* Send a dispatch order to a responder unit by radio. */
     }
     #SystemFunction action def TrackUnit {
      doc /* Receive status updates from responder units by radio. */
     }
     #SystemFunction action def CloseIncidentRecord {
      doc /* Mark the incident record resolved and free the unit. */
     }
     flow of EmergencyCall from AnswerCall to LocateCaller;
     flow of IncidentRecord from LocateCaller to AssignUnit;
     flow of DispatchOrder from AssignUnit to TransmitOrder;
     flow of StatusReport from TrackUnit to CloseIncidentRecord;
     allocate AnswerCall to CallSystem;
     allocate LocateCaller to LocationService;
     allocate AssignUnit to CadSystem;
     allocate CloseIncidentRecord to CadSystem;
     allocate TransmitOrder to RadioSystem;
     allocate TrackUnit to RadioSystem;
     allocate AnswerCall to receiveCall;
     allocate LocateCaller to createIncident;
     allocate AssignUnit to dispatchUnit;
     allocate TransmitOrder to dispatchUnit;
     allocate TrackUnit to attendScene;
     allocate CloseIncidentRecord to closeIncident;
    }
    package Standards {
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for next generation 911 call delivery. */
      attribute id = "NENA-STA-010";
     }
     #Standard item def ApcoP25 {
      doc /* APCO Project 25 standard for public safety land mobile radio. */
      attribute id = "TIA-102";
     }
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     item def EmergencyCall {
      doc /* A 911 call with the caller's voice and number. */
      attribute callerNumber : String;
     }
     item def IncidentRecord {
      doc /* Record of an incident: location, type and priority. */
      attribute location : String;
      attribute priority : Integer;
     }
     item def DispatchOrder {
      doc /* Instruction to a responder unit to go to an incident. */
      attribute unitId : String;
     }
     item def StatusReport {
      doc /* Status update from a responder unit. */
      attribute status : String;
     }
    }
    package Requirements {
     private import Model::Systems::CallSystem;
     private import Model::Systems::LocationService;
     private import Model::Systems::CadSystem;
     private import Model::Systems::RadioSystem;
     requirement <'REQ-1'> AnswerWithinTenSeconds {
      doc /*
       * The call system shall present 95 percent of 911 calls to a call taker within 10 seconds of arrival.
       */
     }
     requirement <'REQ-2'> LocateWithinFiftyMeters {
      doc /*
       * The location service shall determine the caller's location to within 50 meters for 90 percent of calls.
       */
     }
     requirement <'REQ-3'> DispatchWithinSixtySeconds {
      doc /*
       * The dispatch system shall order a responder unit to a high priority incident within 60 seconds of call answer.
       */
     }
     requirement <'REQ-4'> RadioDeliveryWithinFiveSeconds {
      doc /*
       * The radio system shall deliver a dispatch order to the addressed unit within 5 seconds of transmission.
       */
     }
     satisfy AnswerWithinTenSeconds by CallSystem;
     satisfy LocateWithinFiftyMeters by LocationService;
     satisfy DispatchWithinSixtySeconds by CadSystem;
     satisfy RadioDeliveryWithinFiveSeconds by RadioSystem;
    }
}

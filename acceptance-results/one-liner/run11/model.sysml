package Model {
    private import DoDAF::*;
    doc /*
     * Emergency Dispatch System architecture: takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how 911 calls are received, triaged and turned into responder dispatches to incidents, to support acquisition and interoperability decisions."; scope = "Public safety answering point (PSAP), dispatch center, and field responders (police, fire, EMS) for a single metropolitan emergency dispatch system."; viewpointName = "Emergency Dispatch DoDAF 2.02 Architecture"; dateCreated = "2026-12-01"; dateModified = "2026-12-01"; }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every caller in the jurisdiction reaches help quickly and the right responders arrive at the incident without delay."; }
      doc /*
       * Ability to turn a request for help into effective help at the scene of an incident.
       */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "Every 911 call is answered, located and understood on first contact."; }
      doc /*
       * Ability to answer 911 calls, locate the caller and capture the nature of the emergency.
       */
     }
     #Capability part def IncidentDispatch :> EmergencyResponse {
      @Vision { text = "The nearest available and suitably equipped units are assigned to each incident."; }
      doc /*
       * Ability to select, assign and send the closest suitable responders to an incident.
       */
     }
     #Capability part def ResponderCoordination :> EmergencyResponse {
      @Vision { text = "Dispatchers and field units share a common, current picture of each incident."; }
      doc /*
       * Ability to track responder status and share incident updates between the dispatch center and units in the field.
       */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     #OperationalPerformer part def Caller {
      doc /* A member of the public who dials 911 to report an emergency. */
     }
     #OperationalPerformer part def CallTaker {
      doc /*
       * PSAP staff member who answers 911 calls, interviews the caller and records the incident.
       */
     }
     #OperationalPerformer part def Dispatcher {
      doc /*
       * Dispatch center staff member who selects and sends responder units to incidents and tracks them.
       */
     }
     #OperationalPerformer part def FieldResponder {
      doc /*
       * Police, fire or EMS crew that travels to the incident and reports status to the dispatcher.
       */
     }
     #Organization part def Psap {
      doc /*
       * Public Safety Answering Point: the center that answers 911 calls and dispatches responders.
       */
      part callTaker : CallTaker[1..*] {
       doc /* Call takers on duty at the PSAP. */
      }
      part dispatcher : Dispatcher[1..*] {
       doc /* Dispatchers on duty at the PSAP. */
      }
     }
     #Organization part def ResponderAgency {
      doc /* Police, fire and EMS agencies that staff the field response units. */
      part responder : FieldResponder[1..*] {
       doc /* Response crews belonging to the agency. */
      }
     }
     part def DispatchOperations {
      doc /*
       * The operational scenario in which a caller reaches a call taker, the incident passes to a dispatcher, and a responder is sent.
       */
      part caller : Caller;
      part callTaker : CallTaker;
      part dispatcher : Dispatcher;
      part responder : FieldResponder;
      #OperationalExchange flow callRequest of EmergencyCall from caller to callTaker {
       doc /* The caller's 911 call reaches the call taker. */
      }
      #OperationalExchange flow incidentHandoff of IncidentReport from callTaker to dispatcher {
       doc /* The call taker passes the incident record to the dispatcher. */
      }
      #OperationalExchange flow dispatchInstruction of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher instructs a responder unit to proceed to the incident. */
      }
      #OperationalExchange flow statusReport of UnitStatus from responder to dispatcher {
       doc /* The responder reports unit status and location back to the dispatcher. */
      }
      message placeCall of EmergencyCall from caller to callTaker;
      then message handOffIncident of IncidentReport from callTaker to dispatcher;
      then message sendOrder of DispatchOrder from dispatcher to responder;
      then message reportStatus of UnitStatus from responder to dispatcher;
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
     }
     #OperationalActivity action def HandleEmergency {
      doc /* End-to-end operational activity from a 911 call to responders on scene. */
      #OperationalActivity action answerCall {
       doc /* Answer the incoming 911 call and greet the caller. */
      }
      first start then answerCall;
      #OperationalActivity action locateIncident {
       doc /* Establish where the emergency is taking place. */
      }
      first answerCall then locateIncident;
      #OperationalActivity action classifyIncident {
       doc /* Determine the type and priority of the emergency and record it. */
      }
      first locateIncident then classifyIncident;
      #OperationalActivity action selectUnits {
       doc /* Choose the closest available responder units suited to the incident. */
      }
      first classifyIncident then selectUnits;
      #OperationalActivity action dispatchUnits {
       doc /* Notify the selected units and send them to the incident. */
      }
      first selectUnits then dispatchUnits;
      #OperationalActivity action monitorResponse {
       doc /* Track unit status until the incident is resolved. */
      }
      first monitorResponse then done;
      first dispatchUnits then monitorResponse;
     }
    }
    package Systems {
     private import Model::Standards::NenaI3;
     private import Model::Standards::IetfSip;
     private import Model::Standards::Project25;
     private import Model::Standards::OasisEdxl;
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     private import Model::Operational::HandleEmergency::answerCall;
     private import Model::Operational::HandleEmergency::locateIncident;
     private import Model::Operational::HandleEmergency::classifyIncident;
     private import Model::Operational::HandleEmergency::selectUnits;
     private import Model::Operational::HandleEmergency::dispatchUnits;
     private import Model::Operational::HandleEmergency::monitorResponse;
     private import Model::Requirements::AnswerTime;
     private import Model::Requirements::DispatchTime;
     private import Model::Requirements::LocationAccuracy;
     private import Model::Requirements::SystemAvailability;
     #System part def CallSystem {
      doc /*
       * NG911 call handling system that receives IP voice calls and presents them to call takers with caller data.
       */
     }
     #System part def CadSystem {
      doc /*
       * Computer-aided dispatch system that stores incidents, recommends units and records unit status.
       */
     }
     #System part def GisLocator {
      doc /*
       * Geographic information service that resolves caller and incident locations to map coordinates and addresses.
       */
     }
     #System part def RadioNetwork {
      doc /*
       * Public safety land mobile radio network linking the dispatch center to units in the field.
       */
     }
     #System part def MobileTerminal {
      doc /*
       * In-vehicle terminal that shows dispatch orders to a crew and sends back unit status and position.
       */
     }
     part def EmergencyDispatchSystem {
      doc /* The integrated emergency dispatch system of systems. */
      part callSystem : CallSystem;
      part cad : CadSystem;
      part gis : GisLocator;
      part radio : RadioNetwork;
      part terminal : MobileTerminal[1..*];
      ref item nenaI3Std : NenaI3;
      ref item sipStd : IetfSip;
      ref item p25Std : Project25;
      ref item edxlStd : OasisEdxl;
      connect callSystem to cad;
      connect callSystem to gis;
      connect cad to gis;
      connect cad to radio;
      connect radio to terminal;
      message deliverCall of EmergencyCall from callSystem to gis;
      then message sendIncident of IncidentReport from gis to cad;
      then message relayOrder of DispatchOrder from cad to radio;
      then message showOrder of DispatchOrder from radio to terminal;
      then message sendStatus of UnitStatus from terminal to radio;
      flow callData of EmergencyCall from callSystem to cad {
       doc /*
        * Call data and caller location passed from the call system to the dispatch system.
        */
      }
      flow orderOut of DispatchOrder from cad to radio {
       doc /* Dispatch orders sent from the dispatch system to the radio network. */
      }
      flow orderToUnit of DispatchOrder from radio to terminal {
       doc /* Dispatch orders delivered to the in-vehicle terminal. */
      }
      flow statusUp of UnitStatus from terminal to radio {
       doc /* Unit status and position reports returned from the terminal. */
      }
     }
     #SystemFunction action def AcceptCall {
      doc /*
       * Receive an IP voice call and present it with caller data to the call taker.
       */
     }
     #SystemFunction action def ResolveLocation {
      doc /* Convert caller position data into a validated address and map point. */
     }
     #SystemFunction action def RecordIncident {
      doc /* Store the incident type, priority and address as an incident record. */
     }
     #SystemFunction action def RecommendUnits {
      doc /* Rank available units by distance and capability for the incident. */
     }
     #SystemFunction action def TransmitOrder {
      doc /* Carry the dispatch order over the radio network to the unit's terminal. */
     }
     #SystemFunction action def TrackUnits {
      doc /*
       * Collect unit status and position reports and update the incident picture.
       */
     }
     flow callToLocation of EmergencyCall from AcceptCall to ResolveLocation;
     flow locationToRecord of IncidentReport from ResolveLocation to RecordIncident;
     flow recordToRecommend of IncidentReport from RecordIncident to RecommendUnits;
     flow recommendToTransmit of DispatchOrder from RecommendUnits to TransmitOrder;
     flow statusToTrack of UnitStatus from TransmitOrder to TrackUnits;
     flow trackToRecommend of UnitStatus from TrackUnits to RecommendUnits;
     allocate AcceptCall to CallSystem;
     allocate ResolveLocation to GisLocator;
     allocate RecordIncident to CadSystem;
     allocate RecommendUnits to CadSystem;
     allocate TransmitOrder to RadioNetwork;
     allocate TrackUnits to MobileTerminal;
     allocate AcceptCall to answerCall;
     allocate ResolveLocation to locateIncident;
     allocate RecordIncident to classifyIncident;
     allocate RecommendUnits to selectUnits;
     allocate TransmitOrder to dispatchUnits;
     allocate TrackUnits to monitorResponse;
     satisfy AnswerTime by CallSystem;
     satisfy DispatchTime by CadSystem;
     satisfy LocationAccuracy by ResolveLocation;
     satisfy SystemAvailability by EmergencyDispatchSystem;
    }
    package Standards {
     private import ScalarValues::String;
     #Standard item def NenaI3 {
      doc /*
       * NENA i3 standard for next-generation 911 call delivery and IP-based emergency services networks.
       */
      attribute id : String = "NENA-STA-010";
     }
     #Standard item def Project25 {
      doc /*
       * APCO Project 25 digital land mobile radio interoperability standard for public safety.
       */
      attribute id : String = "TIA-102";
     }
     #Standard item def IetfSip {
      doc /* Session Initiation Protocol used to carry IP voice calls to the PSAP. */
      attribute id : String = "RFC 3261";
     }
     #Standard item def OasisEdxl {
      doc /*
       * OASIS Emergency Data Exchange Language for exchanging incident and dispatch data between agencies.
       */
      attribute id : String = "EDXL-DE 2.0";
     }
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     private import ScalarValues::Boolean;
     item def EmergencyCall {
      doc /* A 911 call received from a member of the public. */
      attribute callerNumber : String;
      attribute receivedAt : String;
      attribute callerLocation : String;
     }
     item def IncidentReport {
      doc /* The call taker's record of an emergency: what, where and how severe. */
      attribute incidentType : String;
      attribute priority : Integer;
      attribute address : String;
     }
     item def DispatchOrder {
      doc /* An instruction to a responder unit to proceed to an incident. */
      attribute unitId : String;
      attribute incidentId : String;
     }
     item def UnitStatus {
      doc /* Availability and location report of a responder unit. */
      attribute unitId : String;
      attribute available : Boolean;
      attribute position : String;
     }
    }
    package Requirements {
     requirement <'REQ-1'> AnswerTime {
      doc /*
       * The call system shall present 90 percent of incoming 911 calls to a call taker within 10 seconds of arrival.
       */
     }
     requirement <'REQ-2'> DispatchTime {
      doc /*
       * The dispatch system shall deliver a dispatch order to the selected unit within 60 seconds of the incident record being completed for priority 1 incidents.
       */
     }
     requirement <'REQ-3'> LocationAccuracy {
      doc /*
       * The location function shall resolve a caller position to a validated address within 50 meters in 95 percent of calls.
       */
     }
     requirement <'REQ-4'> SystemAvailability {
      doc /*
       * The emergency dispatch system shall be available 99.999 percent of the time.
       */
     }
    }
}

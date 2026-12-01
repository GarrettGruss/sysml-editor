package Model {
    private import DoDAF::*;
    doc /*
     * DoDAF 2.02 architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how 911 calls are received, classified and turned into dispatched responders, and the systems that support it."; scope = "Public safety answering point (PSAP) and dispatch operations from call arrival to responder on scene."; viewpointName = "Emergency dispatch enterprise architecture"; dateCreated = "2026-12-01"; dateModified = "2026-12-01"; }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     private import ScalarValues::Real;
     item def EmergencyCall {
      doc /*
       * A 911 call as received from the caller, including voice and location data.
       */
      attribute callerNumber : String;
      attribute receivedAt : String;
     }
     item def IncidentReport {
      doc /* The classified record of an incident created from one or more calls. */
      attribute incidentId : String;
      attribute incidentType : String;
      attribute priority : Integer;
     }
     item def DispatchOrder {
      doc /* An order sent to a responder unit to attend an incident. */
      attribute unitId : String;
      attribute incidentId : String;
     }
     item def StatusUpdate {
      doc /*
       * A status report from a responder unit, such as en route, on scene or cleared.
       */
      attribute unitId : String;
      attribute status : String;
     }
     item def LocationFix {
      doc /* A geographic position of a caller or of a responder unit. */
      attribute latitude : Real;
      attribute longitude : Real;
     }
    }
    package Operations {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     part def Caller {
      doc /* A member of the public who dials 911 to report an emergency. */
     }
     part def CallTaker {
      doc /*
       * PSAP staff member who answers 911 calls and records the incident details.
       */
     }
     part def Dispatcher {
      doc /*
       * PSAP staff member who selects and assigns responder units to incidents and monitors them.
       */
     }
     part def ResponderUnit {
      doc /*
       * A field unit (fire engine, ambulance or patrol car) that travels to and handles an incident.
       */
     }
     part def PublicSafetyAnsweringPoint {
      doc /*
       * The PSAP organization that operates the 911 call center and dispatch floor.
       */
     }
     part def FireDepartment {
      doc /* Organization that provides fire and rescue responder units. */
     }
     part def EmergencyMedicalService {
      doc /* Organization that provides ambulance and paramedic responder units. */
     }
     part def PoliceDepartment {
      doc /* Organization that provides law enforcement responder units. */
     }
     part def DispatchEnterprise {
      doc /*
       * Operational context in which a caller, the PSAP and the responder organizations exchange information about an incident.
       */
      #OperationalPerformer part caller : Caller {
       doc /* A member of the public who dials 911 to report an emergency. */
      }
      #Organization part psap : PublicSafetyAnsweringPoint {
       doc /* The PSAP that operates the 911 call center and dispatch floor. */
       #OperationalPerformer part callTaker : CallTaker {
        doc /* PSAP staff member who answers 911 calls and records incident details. */
       }
       #OperationalPerformer part dispatcher : Dispatcher {
        doc /*
         * PSAP staff member who assigns responder units to incidents and monitors them.
         */
       }
      }
      #Organization part fire : FireDepartment {
       doc /* Fire department that provides fire and rescue units. */
       #OperationalPerformer part engine : ResponderUnit {
        doc /* Fire engine crew that travels to and handles fire and rescue incidents. */
       }
      }
      #Organization part ems : EmergencyMedicalService {
       doc /* Emergency medical service that provides ambulance and paramedic units. */
       #OperationalPerformer part ambulance : ResponderUnit {
        doc /* Ambulance crew that travels to and treats patients at medical incidents. */
       }
      }
      #Organization part police : PoliceDepartment {
       doc /* Police department that provides law enforcement units. */
       #OperationalPerformer part patrolCar : ResponderUnit {
        doc /* Patrol officers who travel to and handle law enforcement incidents. */
       }
      }
      #OperationalExchange flow reportEmergency of EmergencyCall from caller to psap.callTaker {
       doc /* The caller reports an emergency by 911 voice call. */
      }
      #OperationalExchange flow handOffIncident of IncidentReport from psap.callTaker to psap.dispatcher {
       doc /* The call taker passes the classified incident to the dispatcher. */
      }
      #OperationalExchange flow dispatchFire of DispatchOrder from psap.dispatcher to fire.engine {
       doc /* The dispatcher orders a fire unit to the incident. */
      }
      #OperationalExchange flow dispatchEms of DispatchOrder from psap.dispatcher to ems.ambulance {
       doc /* The dispatcher orders an ambulance to the incident. */
      }
      #OperationalExchange flow dispatchPolice of DispatchOrder from psap.dispatcher to police.patrolCar {
       doc /* The dispatcher orders a patrol car to the incident. */
      }
      #OperationalExchange flow reportFireStatus of StatusUpdate from fire.engine to psap.dispatcher {
       doc /* The fire unit reports its status to the dispatcher. */
      }
      #OperationalExchange flow reportEmsStatus of StatusUpdate from ems.ambulance to psap.dispatcher {
       doc /* The ambulance reports its status to the dispatcher. */
      }
      #OperationalExchange flow reportPoliceStatus of StatusUpdate from police.patrolCar to psap.dispatcher {
       doc /* The patrol car reports its status to the dispatcher. */
      }
      message call911 of EmergencyCall from caller to psap.callTaker;
      then message passIncident of IncidentReport from psap.callTaker to psap.dispatcher;
      then message sendOrder of DispatchOrder from psap.dispatcher to fire.engine;
      then message reportStatus of StatusUpdate from fire.engine to psap.dispatcher;
     }
     action def HandleEmergency {
      doc /*
       * End-to-end operational activity from a 911 call arriving to the incident being closed.
       */
      #OperationalActivity action receiveCall {
       doc /* Answer the incoming 911 call and keep the caller on the line. */
      }
      first start then receiveCall;
      #OperationalActivity action locateCaller {
       doc /* Determine and verify the location of the caller or the incident. */
      }
      first receiveCall then locateCaller;
      #OperationalActivity action classifyIncident {
       doc /* Record the incident type and assign a priority. */
      }
      first locateCaller then classifyIncident;
      #OperationalActivity action selectResponders {
       doc /* Choose the nearest available responder units suited to the incident. */
      }
      first classifyIncident then selectResponders;
      #OperationalActivity action dispatchUnits {
       doc /* Send dispatch orders to the selected responder units. */
      }
      first selectResponders then dispatchUnits;
      #OperationalActivity action monitorResponse {
       doc /* Track responder status and location until the incident is resolved. */
      }
      first dispatchUnits then monitorResponse;
      #OperationalActivity action closeIncident {
       doc /* Record the outcome and close the incident record. */
      }
      first closeIncident then done;
      first monitorResponse then closeIncident;
     }
    }
    package Systems {
     private import Model::Data::EmergencyCall;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     private import Model::Operations::HandleEmergency::receiveCall;
     private import Model::Operations::HandleEmergency::locateCaller;
     private import Model::Operations::HandleEmergency::classifyIncident;
     private import Model::Operations::HandleEmergency::selectResponders;
     private import Model::Operations::HandleEmergency::dispatchUnits;
     private import Model::Operations::HandleEmergency::monitorResponse;
     private import Model::Operations::HandleEmergency::closeIncident;
     private import Model::Operations::HandleEmergency;
     private import Model::Standards::NenaI3;
     private import Model::Standards::Apco25;
     private import Model::Standards::CapEdxl;
     #System part def TelephonyGateway {
      doc /*
       * Receives 911 calls from the telephone network and delivers voice, caller number and location data to call-taker workstations.
       */
      ref item callStandard : NenaI3;
     }
     #System part def ComputerAidedDispatch {
      doc /*
       * Core dispatch application that stores incidents, recommends units and issues dispatch orders.
       */
      ref item exchangeStandard : CapEdxl;
     }
     #System part def MappingService {
      doc /*
       * Geographic information service that geocodes addresses and computes unit proximity and routes.
       */
     }
     #System part def RadioNetwork {
      doc /*
       * Land mobile radio network that carries voice and dispatch messages between the PSAP and field units.
       */
      ref item radioStandard : Apco25;
     }
     #System part def MobileDataTerminal {
      doc /*
       * Vehicle-mounted terminal that shows dispatch orders and sends status updates and position reports.
       */
     }
     #System part def EmergencyDispatchSystem {
      doc /*
       * The integrated emergency dispatch system that takes 911 calls and sends responders to incidents.
       */
      part telephony : TelephonyGateway;
      part cad : ComputerAidedDispatch;
      part gis : MappingService;
      part radio : RadioNetwork;
      part terminals : MobileDataTerminal[1..*];
      connect telephony to cad;
      connect cad to gis;
      connect cad to radio;
      connect radio to terminals;
      flow callData of EmergencyCall from telephony to cad {
       doc /*
        * Call details passed from the telephony gateway to the dispatch application.
        */
      }
      flow dispatchTraffic of DispatchOrder from cad to radio {
       doc /* Dispatch orders handed to the radio network for delivery to field units. */
      }
      flow statusTraffic of StatusUpdate from terminals to radio {
       doc /* Status updates sent from vehicle terminals over the radio network. */
      }
      message forwardCall of EmergencyCall from telephony to cad;
      then message sendOrder of DispatchOrder from cad to radio;
      then message deliverOrder of DispatchOrder from radio to terminals;
      then message reportStatus of StatusUpdate from terminals to cad;
     }
     action def AnswerAndRouteCall {
      doc /* Accept an incoming 911 call and route it to an available call-taker. */
     }
     action def DetermineLocation {
      doc /* Obtain caller location from the network and geocode it on the map. */
     }
     action def RecordIncident {
      doc /* Create the incident record with type and priority. */
     }
     action def RecommendUnits {
      doc /* Rank available units by proximity and capability for the incident. */
     }
     action def TransmitOrders {
      doc /* Deliver dispatch orders to field units over radio and data links. */
     }
     action def TrackUnits {
      doc /*
       * Collect unit status and position reports and show them to the dispatcher.
       */
     }
     action def ArchiveIncident {
      doc /* Store the closed incident with its timeline for reporting. */
     }
     action def DispatchFunctionalFlow {
      doc /* Order in which the dispatch system functions run for one emergency call. */
      #SystemFunction action answer : AnswerAndRouteCall {
       doc /* Answer the call and route it to a call taker. */
      }
      #SystemFunction action locate : DetermineLocation {
       doc /* Determine and geocode the location. */
      }
      first answer then locate;
      #SystemFunction action record : RecordIncident {
       doc /* Create the incident record with type and priority. */
      }
      first locate then record;
      #SystemFunction action recommend : RecommendUnits {
       doc /* Rank available units by proximity and capability. */
      }
      first record then recommend;
      #SystemFunction action transmit : TransmitOrders {
       doc /* Deliver dispatch orders to field units over radio and data links. */
      }
      first recommend then transmit;
      #SystemFunction action track : TrackUnits {
       doc /*
        * Collect unit status and position reports and show them to the dispatcher.
        */
      }
      first transmit then track;
      #SystemFunction action archive : ArchiveIncident {
       doc /* Store the closed incident with its timeline for reporting. */
      }
      first track then archive;
     }
     allocate DispatchFunctionalFlow.answer to receiveCall;
     allocate DispatchFunctionalFlow.locate to locateCaller;
     allocate DispatchFunctionalFlow.record to classifyIncident;
     allocate DispatchFunctionalFlow.recommend to selectResponders;
     allocate DispatchFunctionalFlow.transmit to dispatchUnits;
     allocate DispatchFunctionalFlow.track to monitorResponse;
     allocate DispatchFunctionalFlow.archive to closeIncident;
    }
    package Standards {
     private import ScalarValues::String;
     #Standard item def NenaI3 {
      doc /*
       * NENA i3 standard for Next Generation 911 emergency call delivery over IP networks.
       */
      attribute id : String = "NENA-STA-010";
     }
     #Standard item def Apco25 {
      doc /*
       * APCO Project 25 suite of standards for interoperable digital land mobile radio.
       */
      attribute id : String = "TIA-102";
     }
     #Standard item def CapEdxl {
      doc /*
       * OASIS EDXL Common Alerting Protocol and Distribution Element for exchanging emergency data between agencies.
       */
      attribute id : String = "EDXL-DE-1.0";
     }
    }
    package Capabilities {
     #Capability action def EmergencyCallHandling {
      @Vision { text = "Every 911 call is answered promptly and the caller location and need are known within moments."; }
      doc /*
       * Ability to accept 911 calls from any caller, wherever they are, and turn them into actionable incident records.
       */
     }
     #Capability action def ResponderDispatch {
      @Vision { text = "The nearest suitable police, fire and medical units are on their way as soon as an incident is classified."; }
      doc /*
       * Ability to select, assign and direct the most suitable responder units to an incident.
       */
     }
     #Capability action def IncidentSituationalAwareness {
      @Vision { text = "Dispatchers always know where every unit is and what state every open incident is in."; }
      doc /*
       * Ability to track incidents and responder units in real time until each incident is closed.
       */
     }
    }
    package Requirements {
     private import Model::Systems::AnswerAndRouteCall;
     private import Model::Systems::TransmitOrders;
     private import Model::Systems::DetermineLocation;
     private import Model::Systems::EmergencyDispatchSystem;
     private import Model::Systems::DispatchFunctionalFlow::answer;
     private import Model::Systems::DispatchFunctionalFlow::transmit;
     private import Model::Systems::DispatchFunctionalFlow::locate;
     requirement <'REQ-1'> AnswerCallSpeed {
      doc /*
       * The system shall present 90 percent of incoming 911 calls to a call taker within 10 seconds of arrival.
       */
     }
     requirement <'REQ-2'> DispatchLatency {
      doc /*
       * The system shall deliver a dispatch order to the selected unit within 60 seconds of the incident being classified.
       */
     }
     requirement <'REQ-3'> LocationAccuracy {
      doc /*
       * The system shall determine caller location to within 50 meters for 80 percent of wireless calls.
       */
     }
     requirement <'REQ-4'> Availability {
      doc /*
       * The system shall be available 99.999 percent of the time, measured per year.
       */
     }
     satisfy Availability by EmergencyDispatchSystem;
     satisfy AnswerCallSpeed by answer;
     satisfy DispatchLatency by transmit;
     satisfy LocationAccuracy by locate;
    }
}

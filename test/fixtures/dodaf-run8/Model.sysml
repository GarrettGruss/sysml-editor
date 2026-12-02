package Model {
    private import DoDAF::*;
    doc /*
     * Emergency dispatch architecture: receives 911 calls, creates incidents, and dispatches responders to them.
     */
    @ArchitectureDescription { purpose = "Describe how an emergency dispatch system takes 911 calls and sends responders to incidents, for acquisition and interoperability planning."; scope = "A single public safety answering point and the fire, police and EMS responders it dispatches, within one county."; viewpointName = "Emergency Dispatch Architecture"; dateCreated = "2026-12-01"; dateModified = "2026-12-01"; }
    package Capabilities {
     #Capability part def EmergencyCallHandling {
      @Vision { text = "Every 911 call is answered quickly and the caller's location and emergency are captured accurately."; }
      doc /*
       * Ability to answer a 911 call, locate the caller and determine the nature of the emergency.
       */
     }
     #Capability part def ResponderDispatch {
      @Vision { text = "The right responders reach every incident in the shortest feasible time."; }
      doc /*
       * Ability to select, assign and send the nearest suitable responders to an incident.
       */
     }
     #Capability part def IncidentTracking {
      @Vision { text = "Dispatchers and responders share one accurate picture of every open incident."; }
      doc /*
       * Ability to track the status of an incident and its assigned responders until it is closed.
       */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     #OperationalPerformer part def Caller {
      doc /* A member of the public who dials 911 to report an emergency. */
     }
     #OperationalPerformer part def CallTaker {
      doc /*
       * Dispatch center staff member who answers 911 calls and records the incident.
       */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Dispatch center staff member who assigns and directs responders. */
     }
     #OperationalPerformer part def ResponderUnit {
      doc /*
       * A fire, police or EMS crew that travels to an incident and provides assistance.
       */
     }
     #Organization part def PublicSafetyAnsweringPoint {
      doc /*
       * The county dispatch center organization that answers 911 calls and dispatches responders.
       */
     }
     #Organization part def FireDepartment {
      doc /* Organization providing fire suppression and rescue responders. */
     }
     #Organization part def PoliceDepartment {
      doc /* Organization providing law enforcement responders. */
     }
     #Organization part def EmsAgency {
      doc /* Organization providing emergency medical responders. */
     }
     part def DispatchOperations {
      doc /*
       * The operational context in which callers, call takers, dispatchers and responders exchange information.
       */
      part caller : Caller;
      part callTaker : CallTaker;
      part dispatcher : Dispatcher;
      part responder : ResponderUnit;
      #OperationalExchange flow reportEmergency of EmergencyCall from caller to callTaker {
       doc /* The caller reports an emergency by voice to the call taker. */
      }
      #OperationalExchange flow handOffIncident of IncidentReport from callTaker to dispatcher {
       doc /* The call taker passes the recorded incident to the dispatcher. */
      }
      #OperationalExchange flow assignResponders of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher sends a dispatch order to the responder unit. */
      }
      #OperationalExchange flow reportStatus of StatusUpdate from responder to dispatcher {
       doc /* The responder unit reports its status to the dispatcher. */
      }
      message emergencyCallMsg of EmergencyCall from caller to callTaker;
      then message incidentReportMsg of IncidentReport from callTaker to dispatcher;
      then message dispatchOrderMsg of DispatchOrder from dispatcher to responder;
      then message statusUpdateMsg of StatusUpdate from responder to dispatcher;
     }
     action def HandleEmergency {
      doc /*
       * End-to-end operational process from receiving a 911 call to closing the incident.
       */
      #OperationalActivity action AnswerCall {
       doc /* Answer the incoming 911 call and establish the caller's location. */
      }
      first start then AnswerCall;
      #OperationalActivity action AssessIncident {
       doc /*
        * Determine the type and severity of the emergency and record the incident.
        */
      }
      first AnswerCall then AssessIncident;
      #OperationalActivity action SelectResponders {
       doc /* Choose the nearest available responder units suited to the incident. */
      }
      first AssessIncident then SelectResponders;
      #OperationalActivity action DispatchResponders {
       doc /* Send the dispatch order to the selected responder units. */
      }
      first SelectResponders then DispatchResponders;
      #OperationalActivity action MonitorIncident {
       doc /* Track responder status until the incident is resolved and closed. */
      }
      first MonitorIncident then done;
      first DispatchResponders then MonitorIncident;
     }
    }
    package Systems {
     private import Model::Data::EmergencyCall;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     private import Model::Operational::HandleEmergency::AnswerCall;
     private import Model::Operational::HandleEmergency::AssessIncident;
     private import Model::Operational::HandleEmergency::SelectResponders;
     private import Model::Operational::HandleEmergency::DispatchResponders;
     private import Model::Operational::HandleEmergency::MonitorIncident;
     private import Model::Standards::NenaI3;
     private import Model::Standards::IetfSip;
     private import Model::Standards::ApcoP25;
     private import Model::Standards::EmergencyDataExchangeLanguage;
     private import Model::Needs::AnswerCallPromptly;
     private import Model::Needs::DispatchPromptly;
     private import Model::Needs::LocateCaller;
     private import Model::Standards::nenaI3Std;
     private import Model::Standards::ietfSipStd;
     private import Model::Standards::apcoP25Std;
     private import Model::Standards::edxlStd;
     private import Model::Data::IncidentReport;
     #System part def CallAnsweringSystem {
      doc /*
       * Telephony system that receives 911 calls and delivers caller number and location to the call taker.
       */
      ref item callDeliveryStandard : nenaI3Std;
      ref item signallingStandard : ietfSipStd {
      }
     }
     #System part def DispatchSoftware {
      doc /*
       * Computer-aided dispatch application that records incidents and recommends and assigns responders.
       */
      ref item agencyExchangeStandard : edxlStd;
     }
     #System part def RadioNetwork {
      doc /*
       * Land mobile radio and data network linking the dispatch center to responder vehicles.
       */
      ref item radioStandard : apcoP25Std;
     }
     #System part def VehicleLocator {
      doc /*
       * Automatic vehicle location service that reports responder vehicle positions.
       */
     }
     #System part def MobileTerminal {
      doc /*
       * In-vehicle terminal that shows dispatch orders and sends status updates for a responder unit.
       */
     }
     part def EmergencyDispatchSystem {
      doc /*
       * The complete emergency dispatch system, composed of the call answering, dispatch, radio, locator and terminal systems.
       */
      part callAnswering : CallAnsweringSystem;
      part dispatchSoftware : DispatchSoftware;
      part radioNetwork : RadioNetwork;
      part vehicleLocator : VehicleLocator;
      part mobileTerminal : MobileTerminal;
      flow callRecord of EmergencyCall from callAnswering to dispatchSoftware {
       doc /* Call number and location delivered to the dispatch software. */
      }
      flow orderToRadio of DispatchOrder from dispatchSoftware to radioNetwork {
       doc /* Dispatch order sent over the radio network. */
      }
      flow orderToVehicle of DispatchOrder from radioNetwork to mobileTerminal {
       doc /* Dispatch order delivered to the in-vehicle terminal. */
      }
      flow statusFromVehicle of StatusUpdate from mobileTerminal to radioNetwork {
       doc /* Responder status sent from the terminal over the radio network. */
      }
      flow statusToDispatch of StatusUpdate from radioNetwork to dispatchSoftware {
       doc /* Responder status relayed to the dispatch software. */
      }
      connect vehicleLocator to dispatchSoftware;
      message callRecordMsg of EmergencyCall from callAnswering to dispatchSoftware;
      then message orderToRadioMsg of DispatchOrder from dispatchSoftware to radioNetwork;
      then message orderToVehicleMsg of DispatchOrder from radioNetwork to mobileTerminal;
      then message statusFromVehicleMsg of StatusUpdate from mobileTerminal to radioNetwork;
      then message statusToDispatchMsg of StatusUpdate from radioNetwork to dispatchSoftware;
     }
     #SystemFunction action def ReceiveAndLocateCall {
      doc /*
       * Accept the 911 call and retrieve the caller number and location automatically.
       */
     }
     #SystemFunction action def RecordIncident {
      doc /* Create and store the incident record with type, severity and location. */
     }
     #SystemFunction action def RecommendUnits {
      doc /*
       * Rank available responder units by distance and capability for the incident.
       */
     }
     #SystemFunction action def TransmitDispatchOrder {
      doc /*
       * Deliver the dispatch order to the selected responder terminals over the radio network.
       */
     }
     #SystemFunction action def TrackUnitStatus {
      doc /*
       * Collect responder status and vehicle positions and display them to the dispatcher.
       */
     }
     allocate ReceiveAndLocateCall to AnswerCall;
     allocate RecordIncident to AssessIncident;
     allocate RecommendUnits to SelectResponders;
     allocate TransmitDispatchOrder to DispatchResponders;
     allocate TrackUnitStatus to MonitorIncident;
     satisfy AnswerCallPromptly by CallAnsweringSystem;
     satisfy DispatchPromptly by DispatchSoftware;
     satisfy LocateCaller by ReceiveAndLocateCall;
     flow callToRecord of EmergencyCall from ReceiveAndLocateCall to RecordIncident {
      doc /* Call number and location passed to incident recording. */
     }
     flow recordToRecommend of IncidentReport from RecordIncident to RecommendUnits {
      doc /* Incident record passed to unit recommendation. */
     }
     flow recommendToTransmit of DispatchOrder from RecommendUnits to TransmitDispatchOrder {
      doc /* Dispatch order for the recommended units passed to transmission. */
     }
     flow statusToRecommend of StatusUpdate from TrackUnitStatus to RecommendUnits {
      doc /* Unit status fed back so recommendations use only available units. */
     }
    }
    package Standards {
     #Standard item nenaI3Std {
      doc /* NENA i3 standard for next generation 911 call delivery and location. */
      attribute id = "NENA-STA-010";
     }
     #Standard item ietfSipStd {
      doc /*
       * IETF RFC 3261 Session Initiation Protocol used for voice call signalling.
       */
      attribute id = "RFC 3261";
     }
     #Standard item apcoP25Std {
      doc /*
       * APCO Project 25 (TIA-102) standards for interoperable public safety land mobile radio.
       */
      attribute id = "TIA-102";
     }
     #Standard item edxlStd {
      doc /*
       * OASIS Emergency Data Exchange Language (EDXL-DE) for exchanging incident messages between agencies.
       */
      attribute id = "EDXL-DE 2.0";
     }
     attribute def NenaI3;
     attribute def IetfSip;
     attribute def ApcoP25;
     attribute def EmergencyDataExchangeLanguage;
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     item def EmergencyCall {
      doc /* A 911 voice call with its automatic number and location information. */
      attribute callerNumber : String;
      attribute callerLocation : String;
     }
     item def IncidentReport {
      doc /*
       * The recorded details of an incident: type, location, severity and caller information.
       */
      attribute incidentType : String;
      attribute severity : Integer;
     }
     item def DispatchOrder {
      doc /* An instruction assigning responders to an incident location. */
      attribute incidentLocation : String;
      attribute unitCount : Integer;
     }
     item def StatusUpdate {
      doc /* A responder status report such as en route, on scene or available. */
      attribute unitStatus : String;
     }
    }
    package Needs {
     requirement <'REQ-1'> AnswerCallPromptly {
      doc /*
       * The system shall present 90 percent of 911 calls to a call taker within 10 seconds of the call arriving.
       */
     }
     requirement <'REQ-2'> DispatchPromptly {
      doc /*
       * The system shall deliver a dispatch order to the selected responder units within 60 seconds of the call being answered for 90 percent of high-severity incidents.
       */
     }
     requirement <'REQ-3'> LocateCaller {
      doc /*
       * The system shall determine the caller location to within 50 meters for wireless calls.
       */
     }
    }
}

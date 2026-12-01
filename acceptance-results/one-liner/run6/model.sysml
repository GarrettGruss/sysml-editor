package Model {
    private import DoDAF::*;
    doc /*
     * DoDAF 2.02 architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how 911 calls are received and responders are dispatched to incidents, to support procurement and integration decisions."; scope = "Public safety answering point, dispatch center and field responders (fire, EMS, police) for one metropolitan area; excludes 911 carrier network internals."; viewpointName = "Emergency Dispatch Architecture"; }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     private import ScalarValues::Real;
     item def EmergencyCall {
      doc /* A 911 voice or text session from a caller reporting an emergency. */
      attribute callerNumber : String {
       doc /* Callback number of the caller. */
      }
      attribute receivedAt : String {
       doc /* Timestamp the call was answered. */
      }
     }
     item def IncidentReport {
      doc /*
       * Structured record of an incident: type, priority, location and narrative.
       */
      attribute incidentType : String {
       doc /* Category such as fire, medical or crime. */
      }
      attribute priority : Integer {
       doc /* Priority from 1 (highest) to 5. */
      }
     }
     item def DispatchOrder {
      doc /* Instruction assigning a response unit to an incident. */
      attribute unitId : String {
       doc /* Identifier of the assigned unit. */
      }
     }
     item def UnitStatus {
      doc /* Status and position report of a response unit. */
      attribute 'state' : String {
       doc /* Available, en route, on scene or returning. */
      }
     }
     item def LocationFix {
      doc /* Caller location from the carrier or device, with accuracy. */
      attribute accuracyMeters : Real {
       doc /* Horizontal accuracy in meters. */
      }
     }
     item def PatientHandoff {
      doc /* Notification of an incoming patient sent to a hospital. */
     }
    }
    package Ops {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     private import Model::Data::PatientHandoff;
     part def CallerRole {
      doc /* Member of the public who reports an emergency. */
     }
     part def CallTakerRole {
      doc /* Telecommunicator who answers 911 calls and records the incident. */
     }
     part def DispatcherRole {
      doc /* Dispatcher who assigns and directs response units. */
     }
     part def FieldResponderRole {
      doc /* Fire, EMS or police unit that responds to an incident. */
     }
     part def ShiftSupervisorRole {
      doc /* Supervisor who monitors workload and approves resource escalation. */
     }
     part def HospitalRole {
      doc /* Receiving hospital that is told of incoming patients. */
     }
     part def OpsContext {
      doc /*
       * Operational context in which the emergency dispatch performers exchange information.
       */
      #OperationalPerformer part caller : CallerRole {
       doc /* Member of the public who reports an emergency by calling 911. */
      }
      #OperationalPerformer part callTaker : CallTakerRole {
       doc /* Answers 911 calls, locates the caller and records the incident. */
      }
      #OperationalPerformer part dispatcher : DispatcherRole {
       doc /* Assigns units to incidents and tracks their status. */
      }
      #OperationalPerformer part fieldResponder : FieldResponderRole[1..*] {
       doc /* Fire, EMS or police unit that travels to and resolves the incident. */
      }
      #OperationalPerformer part shiftSupervisor : ShiftSupervisorRole {
       doc /* Monitors center workload and authorizes resource escalation. */
      }
      #OperationalPerformer part hospital : HospitalRole {
       doc /* Receives patient handoff notices from EMS units. */
      }
      #OperationalExchange flow reportEmergency of EmergencyCall from caller to callTaker {
       doc /* Caller reports the emergency by 911 voice or text. */
      }
      #OperationalExchange flow passIncident of IncidentReport from callTaker to dispatcher {
       doc /* Call taker hands the classified incident record to the dispatcher. */
      }
      #OperationalExchange flow assignUnit of DispatchOrder from dispatcher to fieldResponder {
       doc /* Dispatcher assigns a unit to the incident. */
      }
      #OperationalExchange flow reportUnitStatus of UnitStatus from fieldResponder to dispatcher {
       doc /* Responder reports status changes and position. */
      }
      #OperationalExchange flow escalateIncident of IncidentReport from dispatcher to shiftSupervisor {
       doc /*
        * Dispatcher asks the supervisor to approve extra resources for a major incident.
        */
      }
      #OperationalExchange flow notifyHospital of PatientHandoff from fieldResponder to hospital {
       doc /* EMS unit notifies the hospital of an incoming patient. */
      }
      #OperationalExchange flow callbackGuidance of EmergencyCall from callTaker to caller {
       doc /* Call taker gives pre-arrival instructions to the caller. */
      }
      message m1ReportEmergency of EmergencyCall from caller to callTaker;
      then message m2PassIncident of IncidentReport from callTaker to dispatcher;
      then message m3AssignUnit of DispatchOrder from dispatcher to fieldResponder;
      then message m4UnitStatus of UnitStatus from fieldResponder to dispatcher;
      then message m5NotifyHospital of PatientHandoff from fieldResponder to hospital;
     }
     action def HandleEmergencyCall {
      doc /*
       * End-to-end operational process from answering a 911 call to closing the incident.
       */
      #OperationalActivity action receiveCall {
       doc /* Answer the 911 call and capture the caller's report. */
      }
      first start then receiveCall;
      #OperationalActivity action locateCaller {
       doc /* Determine and verify the caller's location. */
      }
      first receiveCall then locateCaller;
      #OperationalActivity action classifyIncident {
       doc /* Determine incident type and priority. */
      }
      first locateCaller then classifyIncident;
      #OperationalActivity action selectResponders {
       doc /* Choose the closest suitable available units. */
      }
      first classifyIncident then selectResponders;
      #OperationalActivity action dispatchUnits {
       doc /* Send dispatch orders to the selected units. */
      }
      first selectResponders then dispatchUnits;
      #OperationalActivity action monitorResponse {
       doc /* Track unit status until the incident is resolved. */
      }
      first dispatchUnits then monitorResponse;
      #OperationalActivity action notifyReceivingFacility {
       doc /* Alert the hospital to an incoming patient. */
      }
      first monitorResponse then notifyReceivingFacility;
      #OperationalActivity action closeIncident {
       doc /* Record the disposition and close the incident record. */
      }
      first closeIncident then done;
      first notifyReceivingFacility then closeIncident;
     }
     #Organization part def PublicSafetyAnsweringPoint {
      doc /*
       * Municipal center that answers 911 calls and dispatches responders; employs call takers, dispatchers and supervisors.
       */
     }
     #Organization part def FireDepartment {
      doc /* Fire and rescue agency that supplies engine and ladder units. */
     }
     #Organization part def EmsAgency {
      doc /* Emergency medical agency that supplies ambulances and paramedics. */
     }
     #Organization part def PoliceDepartment {
      doc /* Law enforcement agency that supplies patrol units. */
     }
     #Capability part def CallHandlingCapability {
      @Vision { text = "Every 911 call is answered quickly and the caller's location and need are captured accurately."; }
      doc /* Ability to accept, locate and triage emergency calls around the clock. */
     }
     #Capability part def UnitDispatchCapability {
      @Vision { text = "The nearest suitable units are on the way within seconds of a classified incident."; }
      doc /* Ability to select and send the best available responders to an incident. */
     }
     #Capability part def ResponseCoordinationCapability {
      @Vision { text = "Dispatchers and supervisors share one live picture of incidents and units across agencies."; }
      doc /*
       * Ability to track units and coordinate multiple agencies until incident closure.
       */
     }
     #Capability part def ContinuityCapability {
      @Vision { text = "Emergency service continues without interruption through equipment failure or call surges."; }
      doc /* Ability to keep taking calls and dispatching during failures and surges. */
     }
    }
    package Sys {
     private import Model::Ops::HandleEmergencyCall::receiveCall;
     private import Model::Ops::HandleEmergencyCall::locateCaller;
     private import Model::Ops::HandleEmergencyCall::classifyIncident;
     private import Model::Ops::HandleEmergencyCall::selectResponders;
     private import Model::Ops::HandleEmergencyCall::dispatchUnits;
     private import Model::Ops::HandleEmergencyCall::monitorResponse;
     private import Model::Ops::HandleEmergencyCall::notifyReceivingFacility;
     private import Model::Ops::HandleEmergencyCall::closeIncident;
     private import Model::Std::NenaI3;
     private import Model::Std::Nfpa1221;
     private import Model::Std::ApcoP25;
     private import Model::Std::CommonAlertingProtocol;
     private import Model::Data::EmergencyCall;
     private import Model::Data::LocationFix;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     private import Model::Data::PatientHandoff;
     #System part def TelephonyGateway {
      doc /*
       * Terminates 911 trunks and delivers calls with caller number to the console queue.
       */
      #SystemFunction action answerCall {
       doc /* Accept the 911 trunk call and queue it to a free console. */
      }
     }
     #System part def CallTakerConsole {
      doc /*
       * Workstation where a call taker converses with the caller and enters incident data.
       */
      #SystemFunction action recordIncident {
       doc /* Capture incident type, priority and narrative from the call taker. */
      }
     }
     #System part def LocationService {
      doc /*
       * Retrieves and refines the caller location from carrier and device sources.
       */
      #SystemFunction action captureLocation {
       doc /*
        * Query carrier and device sources and return a location fix with accuracy.
        */
      }
     }
     #System part def CadServer {
      doc /*
       * Computer-aided dispatch core that holds incidents, recommends units and issues orders.
       */
      #SystemFunction action recommendUnits {
       doc /* Rank available units by distance and capability for an incident. */
      }
      #SystemFunction action issueDispatchOrder {
       doc /* Create a dispatch order and send it to the chosen unit. */
      }
     }
     #System part def MapService {
      doc /* Geographic map and routing service showing incidents and units. */
      #SystemFunction action plotPositions {
       doc /* Draw incidents and unit positions on the dispatcher map. */
      }
     }
     #System part def RadioNetwork {
      doc /* Land mobile radio system for voice between dispatchers and field units. */
      #SystemFunction action relayVoice {
       doc /* Carry push-to-talk voice between dispatchers and field units. */
      }
     }
     #System part def MobileDataTerminal {
      doc /*
       * In-vehicle terminal that receives orders and sends unit status and position.
       */
      #SystemFunction action reportUnitPosition {
       doc /*
        * Send unit status and position to the dispatch server at a fixed interval.
        */
      }
     }
     #System part def HospitalNotifier {
      doc /* Gateway that sends patient handoff notices to receiving hospitals. */
      #SystemFunction action sendHandoffNotice {
       doc /* Transmit a patient handoff notice to the receiving hospital. */
      }
     }
     #System part def IncidentArchive {
      doc /* Long-term store of closed incidents, audio and event logs. */
      #SystemFunction action archiveIncident {
       doc /* Store the closed incident with its audio and event log. */
      }
     }
     allocate TelephonyGateway.answerCall to receiveCall;
     allocate LocationService.captureLocation to locateCaller;
     allocate CallTakerConsole.recordIncident to classifyIncident;
     allocate CadServer.recommendUnits to selectResponders;
     allocate CadServer.issueDispatchOrder to dispatchUnits;
     allocate RadioNetwork.relayVoice to dispatchUnits;
     allocate MobileDataTerminal.reportUnitPosition to monitorResponse;
     allocate MapService.plotPositions to monitorResponse;
     allocate HospitalNotifier.sendHandoffNotice to notifyReceivingFacility;
     allocate IncidentArchive.archiveIncident to closeIncident;
     #System part def DispatchSystemOfSystems {
      doc /* Composition of the emergency dispatch systems and their interfaces. */
      ref item callDeliveryStd : NenaI3 {
       doc /* Governs call and location delivery from the gateway. */
      }
      ref item commsCenterStd : Nfpa1221 {
       doc /* Governs communications center performance. */
      }
      ref item radioStd : ApcoP25 {
       doc /* Governs the radio network. */
      }
      ref item alertStd : CommonAlertingProtocol {
       doc /* Governs inter-agency incident messages. */
      }
      part gateway : TelephonyGateway;
      part console : CallTakerConsole;
      part location : LocationService;
      part cad : CadServer;
      part map : MapService;
      part radio : RadioNetwork;
      part terminal : MobileDataTerminal[1..*];
      part notifier : HospitalNotifier;
      part archive : IncidentArchive;
      connect gateway to console;
      connect gateway to location;
      connect console to cad;
      connect location to cad;
      connect cad to map;
      connect cad to radio;
      connect cad to terminal;
      connect radio to terminal;
      connect cad to notifier;
      connect cad to archive;
      message s1DeliverCall of EmergencyCall from gateway to console;
      then message s2LocationFix of LocationFix from location to cad;
      then message s3SubmitIncident of IncidentReport from console to cad;
      then message s4SendOrder of DispatchOrder from cad to terminal;
      then message s5StatusUpdate of UnitStatus from terminal to cad;
      then message s6HandoffNotice of PatientHandoff from cad to notifier;
      then message s7ArchiveIncident of IncidentReport from cad to archive;
      flow sfRecommendToOrder of DispatchOrder from cad.recommendUnits to cad.issueDispatchOrder {
       doc /* Chosen unit becomes a dispatch order. */
      }
     }
     flow callToLocation of EmergencyCall from TelephonyGateway::answerCall to LocationService::captureLocation {
      doc /* Call number passes to the location query. */
     }
     flow locationToIncident of LocationFix from LocationService::captureLocation to CallTakerConsole::recordIncident {
      doc /* Location fix is attached to the incident being recorded. */
     }
     flow incidentToRecommend of IncidentReport from CallTakerConsole::recordIncident to CadServer::recommendUnits {
      doc /* Classified incident drives unit recommendation. */
     }
     flow recommendToOrder of DispatchOrder from CadServer::recommendUnits to CadServer::issueDispatchOrder {
      doc /* Chosen unit becomes a dispatch order. */
     }
     flow orderToPosition of DispatchOrder from CadServer::issueDispatchOrder to MobileDataTerminal::reportUnitPosition {
      doc /* Order reaches the unit terminal that then reports its progress. */
     }
     flow positionToMap of UnitStatus from MobileDataTerminal::reportUnitPosition to MapService::plotPositions {
      doc /* Unit positions are drawn on the dispatcher map. */
     }
     flow statusToNotice of PatientHandoff from MobileDataTerminal::reportUnitPosition to HospitalNotifier::sendHandoffNotice {
      doc /* EMS transport status triggers the hospital notice. */
     }
     flow noticeToArchive of IncidentReport from HospitalNotifier::sendHandoffNotice to IncidentArchive::archiveIncident {
      doc /* Completed incident record goes to the archive after handoff. */
     }
    }
    package Reqs {
     private import Model::Sys::TelephonyGateway::answerCall;
     private import Model::Sys::LocationService::captureLocation;
     private import Model::Sys::CadServer::recommendUnits;
     private import Model::Sys::CadServer::issueDispatchOrder;
     private import Model::Sys::MobileDataTerminal::reportUnitPosition;
     private import Model::Sys::HospitalNotifier::sendHandoffNotice;
     private import Model::Sys::IncidentArchive::archiveIncident;
     private import Model::Sys::DispatchSystemOfSystems;
     private import Model::Sys::TelephonyGateway;
     private import Model::Ops::OpsContext::dispatcher;
     requirement <'REQ-001'> AnswerTime {
      doc /*
       * The system shall answer 95 percent of 911 calls within 15 seconds and 99 percent within 40 seconds of arrival.
       */
     }
     requirement <'REQ-002'> LocationAccuracy {
      doc /*
       * The system shall present the caller location to the call taker within 5 seconds of answer, with a horizontal accuracy of 50 meters or better for 90 percent of wireless calls.
       */
     }
     requirement <'REQ-003'> UnitRecommendationTime {
      doc /*
       * The system shall recommend at least three ranked available units within 3 seconds of incident classification.
       */
     }
     requirement <'REQ-004'> DispatchLatency {
      doc /*
       * The system shall deliver a dispatch order to the selected unit within 10 seconds of the dispatcher's confirmation, and priority 1 incidents shall be dispatched within 60 seconds of call answer.
       */
     }
     requirement <'REQ-005'> PositionUpdateRate {
      doc /*
       * Each unit terminal shall report its status and position to the dispatch server at least every 10 seconds while a unit is assigned.
       */
     }
     requirement <'REQ-006'> HospitalNoticeTime {
      doc /*
       * The system shall send a patient handoff notice to the receiving hospital within 30 seconds of an EMS unit starting transport.
       */
     }
     requirement <'REQ-007'> ArchiveRetention {
      doc /*
       * The system shall retain closed incident records, call audio and event logs for at least 7 years and retrieve any record within 60 seconds.
       */
     }
     requirement <'REQ-008'> Availability {
      doc /*
       * The call handling and dispatch systems shall be available at least 99.999 percent of the time, with failover to a backup site within 30 seconds.
       */
     }
     requirement <'REQ-009'> SurgeCapacity {
      doc /*
       * The system shall sustain twice the average peak call volume for 60 minutes without degrading the answer-time requirement.
       */
     }
     requirement <'REQ-010'> MajorIncidentEscalation {
      doc /*
       * Dispatchers shall be able to escalate a major incident to the shift supervisor, who shall approve or decline additional resources within 2 minutes.
       */
     }
     satisfy AnswerTime by answerCall;
     satisfy LocationAccuracy by captureLocation;
     satisfy UnitRecommendationTime by recommendUnits;
     satisfy DispatchLatency by issueDispatchOrder;
     satisfy PositionUpdateRate by reportUnitPosition;
     satisfy HospitalNoticeTime by sendHandoffNotice;
     satisfy ArchiveRetention by archiveIncident;
     satisfy Availability by DispatchSystemOfSystems;
     satisfy SurgeCapacity by TelephonyGateway;
     satisfy MajorIncidentEscalation by dispatcher;
    }
    package Std {
     private import ScalarValues::String;
     #Standard item def NenaI3 {
      doc /*
       * NENA i3 standard for IP-based next generation 911 call delivery and location.
       */
      attribute id : String = "NENA-STA-010";
     }
     #Standard item def Nfpa1221 {
      doc /* NFPA 1221 standard for emergency services communications systems. */
      attribute id : String = "NFPA 1221";
     }
     #Standard item def ApcoP25 {
      doc /* APCO Project 25 digital land mobile radio standard. */
      attribute id : String = "TIA-102";
     }
     #Standard item def CommonAlertingProtocol {
      doc /*
       * OASIS Common Alerting Protocol for exchanging incident and alert messages between agencies.
       */
      attribute id : String = "OASIS CAP 1.2";
     }
    }
}

package Model {
    private import DoDAF::ArchitectureDescription;
    doc /*
     * DoDAF 2.02 architecture of the Emergency Dispatch System (EDS): a regional public-safety answering and dispatch capability that receives 911 calls, creates and prioritizes incidents, and sends responders (police, fire, EMS) to incidents until they are closed.
     */
    @ArchitectureDescription { purpose = "Describe the operational and system architecture of a 911 emergency dispatch system so stakeholders can agree on capabilities, performers, activities, systems and standards before acquisition."; scope = "From a caller placing a 911 call to responders arriving at, resolving and reporting on an incident, within one regional public-safety answering point (PSAP) jurisdiction. Excludes telecom carrier network internals and hospital care."; viewpointName = "Emergency dispatch architect"; dateCreated = "2026-12-01"; dateModified = "2026-12-01"; }
    package Capabilities {
     private import DoDAF::Capability;
     private import DoDAF::Vision;
     doc /*
      * Capability viewpoint: what the enterprise must be able to do, independent of how.
      */
     #Capability part def EmergencyResponseCoordination {
      @Vision { text = "Every caller in the jurisdiction reaches a trained call taker within seconds, and the right responders are on their way within one minute of the call being answered."; }
      doc /*
       * Ability to coordinate public-safety response to reported emergencies from first report to incident closure.
       */
      #Capability part EmergencyCallHandling {
       @Vision { text = "Ninety-nine percent of 911 calls answered within 10 seconds with caller location available."; }
       doc /*
        * Ability to receive 911 calls from any channel, locate the caller and capture the nature of the emergency.
        */
      }
      #Capability part IncidentManagement {
       @Vision { text = "A single authoritative record exists for every incident and is shared with all participants in real time."; }
       doc /*
        * Ability to create, classify, prioritize, track and close incident records.
        */
      }
      #Capability part ResponderDispatch {
       @Vision { text = "The closest suitable unit is recommended and notified within 60 seconds of incident creation."; }
       doc /*
        * Ability to select the most suitable available responder units and send them to an incident.
        */
      }
      #Capability part ResourceTracking {
       @Vision { text = "Unit location is known to within 10 metres and status is current within 5 seconds."; }
       doc /*
        * Ability to know the location and status of every responder unit at all times.
        */
      }
      #Capability part InteragencyCoordination {
       @Vision { text = "All agencies on an incident see the same picture and can request mutual aid in one step."; }
       doc /*
        * Ability to coordinate police, fire and EMS agencies, including mutual aid, on a shared incident.
        */
      }
     }
    }
    package Operational {
     private import DoDAF::OperationalPerformer;
     private import DoDAF::Organization;
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatusReport;
     private import Model::Data::AssistanceRequest;
     private import Model::Data::IncidentSummary;
     private import DoDAF::OperationalExchange;
     private import DoDAF::OperationalActivity;
     doc /*
      * Operational viewpoint: performers, organizations, activities and exchanges of the dispatch enterprise.
      */
     part def Caller {
      doc /*
       * A member of the public (or a device acting for them) who reports an emergency by dialling or texting 911.
       */
     }
     part def CallTaker {
      doc /*
       * PSAP telecommunicator who answers 911 calls, interviews the caller and creates the incident.
       */
     }
     part def Dispatcher {
      doc /*
       * PSAP telecommunicator who assigns responder units to incidents and monitors them until closure.
       */
     }
     part def ShiftSupervisor {
      doc /*
       * Floor supervisor who oversees workload, approves mutual aid and resolves escalations.
       */
     }
     part def PoliceUnit {
      doc /* Police patrol unit that responds to law-enforcement incidents. */
     }
     part def FireUnit {
      doc /*
       * Fire engine, ladder or rescue company that responds to fire and rescue incidents.
       */
     }
     part def EmsUnit {
      doc /*
       * Ambulance crew that responds to medical incidents and transports patients.
       */
     }
     part def MutualAidPartner {
      doc /*
       * Neighbouring PSAP or agency that supplies resources under mutual-aid agreements.
       */
     }
     part def PublicSafetyAnsweringPoint {
      doc /*
       * The PSAP organization that answers 911 calls and dispatches responders for the jurisdiction.
       */
     }
     part def PoliceDepartment {
      doc /* Law-enforcement agency that fields police units. */
     }
     part def FireDepartment {
      doc /* Fire and rescue agency that fields fire units. */
     }
     part def EmergencyMedicalService {
      doc /* Ambulance service that fields EMS units. */
     }
     part def DispatchEnterprise {
      doc /*
       * Operational context of the emergency dispatch enterprise: the performers and organizations that take part in handling an emergency.
       */
      #OperationalPerformer part caller : Caller[*] {
       doc /* Reporting party (many concurrent callers). */
      }
      #OperationalPerformer part callTaker : CallTaker[1..*] {
       doc /* Call-taking position staffed by a telecommunicator. */
      }
      #OperationalPerformer part dispatcher : Dispatcher[1..*] {
       doc /* Dispatch position staffed by a telecommunicator. */
      }
      #OperationalPerformer part supervisor : ShiftSupervisor {
       doc /* Supervisor on duty for the shift. */
      }
      #OperationalPerformer part policeUnit : PoliceUnit[*] {
       doc /* Police patrol units in service. */
      }
      #OperationalPerformer part fireUnit : FireUnit[*] {
       doc /* Fire and rescue companies in service. */
      }
      #OperationalPerformer part emsUnit : EmsUnit[*] {
       doc /* Ambulance crews in service. */
      }
      #OperationalPerformer part mutualAidPartner : MutualAidPartner[0..*] {
       doc /* Neighbouring agencies that provide mutual aid. */
      }
      #Organization part psap : PublicSafetyAnsweringPoint {
       doc /* The PSAP that employs call takers, dispatchers and supervisors. */
      }
      #Organization part policeDepartment : PoliceDepartment {
       doc /* Employer of police units. */
      }
      #Organization part fireDepartment : FireDepartment {
       doc /* Employer of fire units. */
      }
      #Organization part emsAgency : EmergencyMedicalService {
       doc /* Employer of EMS units. */
      }
      #OperationalExchange flow emergencyReport of EmergencyCall from caller to callTaker {
       doc /* The caller reports the emergency to the call taker. */
      }
      #OperationalExchange flow incidentHandoff of IncidentRecord from callTaker to dispatcher {
       doc /* The call taker passes the new incident to the dispatcher. */
      }
      #OperationalExchange flow policeDispatch of DispatchOrder from dispatcher to policeUnit {
       doc /* The dispatcher sends a police unit to the incident. */
      }
      #OperationalExchange flow fireDispatch of DispatchOrder from dispatcher to fireUnit {
       doc /* The dispatcher sends a fire unit to the incident. */
      }
      #OperationalExchange flow emsDispatch of DispatchOrder from dispatcher to emsUnit {
       doc /* The dispatcher sends an ambulance to the incident. */
      }
      #OperationalExchange flow policeStatus of UnitStatusReport from policeUnit to dispatcher {
       doc /* Police units report status and position to the dispatcher. */
      }
      #OperationalExchange flow fireStatus of UnitStatusReport from fireUnit to dispatcher {
       doc /* Fire units report status and position to the dispatcher. */
      }
      #OperationalExchange flow emsStatus of UnitStatusReport from emsUnit to dispatcher {
       doc /* EMS units report status and position to the dispatcher. */
      }
      #OperationalExchange flow resourceEscalation of AssistanceRequest from dispatcher to supervisor {
       doc /* The dispatcher asks the supervisor to approve additional resources. */
      }
      #OperationalExchange flow mutualAidRequest of AssistanceRequest from supervisor to mutualAidPartner {
       doc /* The supervisor requests mutual aid from a neighbouring agency. */
      }
      #OperationalExchange flow incidentClosure of IncidentSummary from dispatcher to supervisor {
       doc /* The dispatcher submits the closing summary for supervisor review. */
      }
      message reportEmergency of EmergencyCall from caller to callTaker;
      then message passIncident of IncidentRecord from callTaker to dispatcher;
      then message sendPoliceUnit of DispatchOrder from dispatcher to policeUnit;
      then message sendAmbulance of DispatchOrder from dispatcher to emsUnit;
      then message reportOnScene of UnitStatusReport from policeUnit to dispatcher;
      then message askForResources of AssistanceRequest from dispatcher to supervisor;
      then message requestAid of AssistanceRequest from supervisor to mutualAidPartner;
      then message submitSummary of IncidentSummary from dispatcher to supervisor;
     }
     #OperationalActivity action def HandleEmergency {
      doc /* End-to-end operational process from a 911 call to incident closure. */
      #OperationalActivity action answerCall {
       doc /* Answer the 911 call and establish contact with the caller. */
      }
      first start then answerCall;
      #OperationalActivity action locateCaller {
       doc /* Determine and confirm the location of the emergency. */
      }
      first answerCall then locateCaller;
      #OperationalActivity action classifyIncident {
       doc /*
        * Interview the caller to classify the incident type and assign a priority.
        */
      }
      first locateCaller then classifyIncident;
      #OperationalActivity action createIncident {
       doc /* Create the incident record and release it to the dispatch queue. */
      }
      first classifyIncident then createIncident;
      #OperationalActivity action selectUnits {
       doc /* Select the most suitable available responder units for the incident. */
      }
      first createIncident then selectUnits;
      #OperationalActivity action dispatchUnits {
       doc /* Notify the selected units and send them to the incident. */
      }
      first selectUnits then dispatchUnits;
      #OperationalActivity action monitorIncident {
       doc /*
        * Track unit status and incident progress until responders report resolution.
        */
      }
      first dispatchUnits then monitorIncident;
      decide needsMoreResources {
       doc /* Decide whether the incident needs additional resources. */
      }
      first monitorIncident then needsMoreResources;
      #OperationalActivity action requestMutualAid {
       doc /*
        * Obtain supervisor approval and request additional resources from partner agencies.
        */
      }
      first needsMoreResources if resourcesInsufficient then requestMutualAid;
      merge resourcesSettled {
       doc /* Rejoin after any additional resources have been requested. */
      }
      first requestMutualAid then resourcesSettled;
      first needsMoreResources if resourcesSufficient then resourcesSettled;
      #OperationalActivity action closeIncident {
       doc /* Record the disposition, close the incident and distribute the summary. */
      }
      first closeIncident then done;
      first resourcesSettled then closeIncident;
     }
    }
    package Systems {
     private import DoDAF::SystemFunction;
     private import DoDAF::System;
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatusReport;
     private import Model::Data::LocationFix;
     private import Model::Data::IncidentSummary;
     private import Model::Standards::IetfSip;
     private import Model::Standards::IetfPidfLo;
     private import Model::Standards::NenaI3;
     private import Model::Standards::OasisEdxl;
     private import Model::Standards::Nfpa1221;
     private import Model::Standards::Iso27001;
     private import Model::Operational::HandleEmergency::answerCall;
     private import Model::Operational::HandleEmergency::locateCaller;
     private import Model::Operational::HandleEmergency::classifyIncident;
     private import Model::Operational::HandleEmergency::createIncident;
     private import Model::Operational::HandleEmergency::selectUnits;
     private import Model::Operational::HandleEmergency::dispatchUnits;
     private import Model::Operational::HandleEmergency::monitorIncident;
     private import Model::Operational::HandleEmergency::requestMutualAid;
     private import Model::Operational::HandleEmergency::closeIncident;
     private import Model::Requirements::CallAnswerTime;
     private import Model::Requirements::CallerLocationDisplay;
     private import Model::Requirements::IncidentCreationTime;
     private import Model::Requirements::UnitRecommendation;
     private import Model::Requirements::DispatchDelivery;
     private import Model::Requirements::UnitTracking;
     private import Model::Requirements::MutualAidRequest;
     private import Model::Requirements::Availability;
     private import Model::Requirements::IncidentAudit;
     private import Model::Requirements::ConcurrentLoad;
     private import Model::Operational::HandleEmergency;
     doc /*
      * Systems viewpoint: the systems, functions and interfaces that realize the operational activities.
      */
     part def CallHandlingSystem {
      doc /*
       * NG911 call-handling equipment at the PSAP that answers calls, texts and media sessions and presents caller data to the call taker.
       */
      #SystemFunction action receiveCall {
       doc /*
        * Accept the SIP call, text or media session delivered by the ESInet and present it to a call taker.
        */
      }
      #SystemFunction action presentCallerLocation {
       doc /* Retrieve the caller location (PIDF-LO) and display it with the call. */
      }
      ref item signallingStandard : IetfSip {
       doc /* Call signalling follows SIP. */
      }
      ref item locationStandard : IetfPidfLo {
       doc /* Caller location is carried as PIDF-LO. */
      }
      ref item architectureStandard : NenaI3 {
       doc /* The PSAP interface follows NENA i3. */
      }
     }
     part def ComputerAidedDispatch {
      doc /*
       * Computer-aided dispatch (CAD) system that holds incident records, recommends units and tracks unit status.
       */
      #SystemFunction action classifyAndPrioritize {
       doc /*
        * Assign an incident type and priority from the call-taker interview using protocol rules.
        */
      }
      #SystemFunction action createIncidentRecord {
       doc /* Create and store the incident record and add it to the dispatch queue. */
      }
      #SystemFunction action recommendUnits {
       doc /* Recommend available units ranked by type, proximity and capability. */
      }
      #SystemFunction action issueDispatchOrder {
       doc /* Issue a dispatch order to the chosen units and update the incident. */
      }
      #SystemFunction action trackUnitStatus {
       doc /* Maintain unit status and the incident timeline from status reports. */
      }
      #SystemFunction action sendAssistanceRequest {
       doc /* Format and send a mutual-aid assistance request to a partner agency. */
      }
      #SystemFunction action closeIncidentRecord {
       doc /* Record disposition, close the incident and release assigned units. */
      }
      ref item exchangeStandard : OasisEdxl {
       doc /* Inter-agency data exchange uses EDXL-DE. */
      }
      ref item performanceStandard : Nfpa1221 {
       doc /* Dispatch timing performance follows NFPA 1221. */
      }
      #SystemFunction action orchestrateIncidentWorkflow {
       doc /*
        * Drive the end-to-end incident workflow from creation to closure, sequencing the CAD functions and enforcing protocol rules.
        */
      }
     }
     part def GeospatialService {
      doc /*
       * GIS service that geocodes addresses, validates locations and supplies maps and routing.
       */
      #SystemFunction action validateLocation {
       doc /*
        * Geocode and validate the reported address or coordinates against the authoritative street map.
        */
      }
     }
     part def RadioNetwork {
      doc /*
       * Land-mobile radio network carrying voice between dispatchers and field units.
       */
      #SystemFunction action relayVoice {
       doc /* Carry voice traffic between the dispatcher console and field units. */
      }
     }
     part def MobileDataTerminal {
      doc /*
       * Vehicle-mounted terminal that receives dispatch orders and sends status updates.
       */
      #SystemFunction action deliverDispatchOrder {
       doc /* Display the dispatch order and incident details to the crew. */
      }
      #SystemFunction action sendStatusUpdate {
       doc /* Send crew-entered status changes to the dispatch system. */
      }
     }
     part def VehicleLocationService {
      doc /*
       * Automatic vehicle location (AVL) service that reports the position of responder vehicles.
       */
      #SystemFunction action reportUnitPosition {
       doc /*
        * Report the current position of each equipped vehicle to the dispatch system.
        */
      }
     }
     part def RecordsManagementSystem {
      doc /*
       * Records system that archives closed incidents for reporting, audit and retention.
       */
      #SystemFunction action archiveIncident {
       doc /* Archive the closed incident summary for retention, reporting and audit. */
      }
      ref item securityStandard : Iso27001 {
       doc /* Records handling conforms to ISO/IEC 27001. */
      }
     }
     part def NextGenCoreServices {
      doc /*
       * External NG911 emergency services IP network (ESInet) and core services that route calls and deliver location to the PSAP.
       */
     }
     part def EmergencyDispatchSystem {
      doc /*
       * The emergency dispatch system of systems: the integrated systems that support 911 call answering and responder dispatch.
       */
      #System part nextGenCore : NextGenCoreServices {
       doc /* External NG911 network delivering calls and location. */
      }
      #System part callHandling : CallHandlingSystem[1..*] {
       doc /* Call-handling position equipment. */
      }
      #System part cad : ComputerAidedDispatch {
       doc /* Central CAD system. */
      }
      #System part gis : GeospatialService {
       doc /* GIS and mapping service. */
      }
      #System part avl : VehicleLocationService {
       doc /* Vehicle location service. */
      }
      #System part radio : RadioNetwork {
       doc /* Land-mobile radio network. */
      }
      #System part mdt : MobileDataTerminal[*] {
       doc /* Vehicle terminals in the field. */
      }
      #System part rms : RecordsManagementSystem {
       doc /* Incident records archive. */
      }
      connect nextGenCore to callHandling;
      connect callHandling to cad;
      connect cad to gis;
      connect cad to avl;
      connect cad to radio;
      connect cad to mdt;
      connect cad to rms;
      connect avl to mdt;
      flow callDelivery of EmergencyCall from nextGenCore to callHandling {
       doc /* The ESInet delivers the call with caller location to the PSAP. */
      }
      flow incidentCreation of IncidentRecord from callHandling to cad {
       doc /* Call data entered by the call taker becomes an incident in CAD. */
      }
      flow dispatchDelivery of DispatchOrder from cad to mdt {
       doc /* CAD sends dispatch orders to vehicle terminals. */
      }
      flow statusUpdates of UnitStatusReport from mdt to cad {
       doc /* Vehicle terminals report unit status to CAD. */
      }
      flow positionFeed of LocationFix from avl to cad {
       doc /* AVL streams unit positions to CAD. */
      }
      flow closedIncidentArchive of IncidentSummary from cad to rms {
       doc /* CAD sends closed incident summaries to the records system. */
      }
      message deliverCall of EmergencyCall from nextGenCore to callHandling;
      then message submitIncident of IncidentRecord from callHandling to cad;
      then message streamPosition of LocationFix from avl to cad;
      then message pushDispatch of DispatchOrder from cad to mdt;
      then message returnStatus of UnitStatusReport from mdt to cad;
      then message archiveSummary of IncidentSummary from cad to rms;
      flow locationToValidation of LocationFix from callHandling.presentCallerLocation to gis.validateLocation;
      flow callToClassification of EmergencyCall from callHandling.receiveCall to cad.classifyAndPrioritize;
      flow classificationToRecord of IncidentRecord from cad.classifyAndPrioritize to cad.createIncidentRecord;
      flow recordToRecommendation of IncidentRecord from cad.createIncidentRecord to cad.recommendUnits;
      flow positionToRecommendation of LocationFix from avl.reportUnitPosition to cad.recommendUnits;
      flow recommendationToOrder of DispatchOrder from cad.recommendUnits to cad.issueDispatchOrder;
      flow orderToTerminal of DispatchOrder from cad.issueDispatchOrder to mdt.deliverDispatchOrder;
      flow statusToTracking of UnitStatusReport from mdt.sendStatusUpdate to cad.trackUnitStatus;
      flow trackingToClosure of IncidentRecord from cad.trackUnitStatus to cad.closeIncidentRecord;
      flow closureToArchive of IncidentSummary from cad.closeIncidentRecord to rms.archiveIncident;
     }
     allocate CallHandlingSystem.receiveCall to answerCall;
     allocate CallHandlingSystem.presentCallerLocation to locateCaller;
     allocate GeospatialService.validateLocation to locateCaller;
     allocate ComputerAidedDispatch.classifyAndPrioritize to classifyIncident;
     allocate ComputerAidedDispatch.createIncidentRecord to createIncident;
     allocate ComputerAidedDispatch.recommendUnits to selectUnits;
     allocate VehicleLocationService.reportUnitPosition to selectUnits;
     allocate ComputerAidedDispatch.issueDispatchOrder to dispatchUnits;
     allocate MobileDataTerminal.deliverDispatchOrder to dispatchUnits;
     allocate RadioNetwork.relayVoice to dispatchUnits;
     allocate ComputerAidedDispatch.trackUnitStatus to monitorIncident;
     allocate MobileDataTerminal.sendStatusUpdate to monitorIncident;
     allocate ComputerAidedDispatch.sendAssistanceRequest to requestMutualAid;
     allocate ComputerAidedDispatch.closeIncidentRecord to closeIncident;
     allocate RecordsManagementSystem.archiveIncident to closeIncident;
     satisfy CallAnswerTime by EmergencyDispatchSystem.callHandling;
     satisfy CallerLocationDisplay by EmergencyDispatchSystem.callHandling;
     satisfy IncidentCreationTime by EmergencyDispatchSystem.cad;
     satisfy UnitRecommendation by EmergencyDispatchSystem.cad;
     satisfy DispatchDelivery by EmergencyDispatchSystem.mdt;
     satisfy UnitTracking by EmergencyDispatchSystem.avl;
     satisfy MutualAidRequest by EmergencyDispatchSystem.cad;
     satisfy Availability by EmergencyDispatchSystem;
     satisfy IncidentAudit by EmergencyDispatchSystem.rms;
     satisfy ConcurrentLoad by EmergencyDispatchSystem;
     allocate ComputerAidedDispatch.orchestrateIncidentWorkflow to HandleEmergency;
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     private import ScalarValues::Real;
     doc /*
      * Data and information viewpoint: the logical data model exchanged between performers and systems.
      */
     item def EmergencyCall {
      doc /*
       * A 911 call or text session received by the PSAP, with caller identity and location.
       */
      attribute callerNumber : String {
       doc /* Calling number (ANI) or text-session identifier. */
      }
      attribute receivedAt : String {
       doc /* Timestamp (ISO 8601) at which the call was answered. */
      }
      attribute nature : String {
       doc /* Caller-reported nature of the emergency. */
      }
     }
     item def IncidentRecord {
      doc /*
       * The authoritative record of an incident: nature, location, priority, assigned units and status history.
       */
      attribute incidentId : String {
       doc /* Unique incident identifier. */
      }
      attribute priority : Integer {
       doc /* Priority from 1 (life threatening) to 5 (routine). */
      }
      attribute incidentType : String {
       doc /* Incident classification code (police, fire, EMS and sub-type). */
      }
      attribute status : String {
       doc /* Lifecycle status: pending, dispatched, on scene, closed. */
      }
     }
     item def DispatchOrder {
      doc /* An instruction to a responder unit to proceed to an incident location. */
      attribute unitId : String {
       doc /* Identifier of the unit being dispatched. */
      }
      attribute incidentId : String {
       doc /* Incident the unit is sent to. */
      }
     }
     item def UnitStatusReport {
      doc /* Status and position report sent by a responder unit. */
      attribute unitId : String {
       doc /* Reporting unit identifier. */
      }
      attribute status : String {
       doc /*
        * Unit status: available, en route, on scene, transporting, out of service.
        */
      }
     }
     item def LocationFix {
      doc /*
       * A geographic position with an uncertainty radius, for a caller or a unit.
       */
      attribute latitude : Real {
       doc /* Latitude in decimal degrees (WGS 84). */
      }
      attribute longitude : Real {
       doc /* Longitude in decimal degrees (WGS 84). */
      }
      attribute uncertaintyMetres : Real {
       doc /* Radius of uncertainty in metres. */
      }
     }
     item def AssistanceRequest {
      doc /*
       * A request to another agency or jurisdiction for additional resources (mutual aid).
       */
      attribute resourceType : String {
       doc /* Kind of resource requested. */
      }
      attribute quantity : Integer {
       doc /* Number of units requested. */
      }
     }
     item def IncidentSummary {
      doc /*
       * Closing report of an incident delivered to agencies and the records system.
       */
      attribute incidentId : String {
       doc /* Closed incident identifier. */
      }
      attribute disposition : String {
       doc /* Outcome of the incident (resolved, transported, cancelled, referred). */
      }
     }
    }
    package Standards {
     private import DoDAF::Standard;
     doc /* Standards viewpoint: standards that the architecture conforms to. */
     #Standard item def NenaI3 {
      doc /*
       * NENA-STA-010 Detailed Functional and Interface Standards for the NENA i3 Solution (Next Generation 911 architecture).
       */
      attribute id = "NENA-STA-010";
     }
     #Standard item def IetfSip {
      doc /*
       * IETF RFC 3261 SIP: Session Initiation Protocol, used for call signalling.
       */
      attribute id = "RFC 3261";
     }
     #Standard item def IetfPidfLo {
      doc /*
       * IETF RFC 4119 PIDF-LO: Presence Information Data Format Location Object, used to convey caller location.
       */
      attribute id = "RFC 4119";
     }
     #Standard item def OasisEdxl {
      doc /*
       * OASIS EDXL-DE 2.0 Emergency Data Exchange Language Distribution Element, used to exchange incident data between agencies.
       */
      attribute id = "EDXL-DE v2.0";
     }
     #Standard item def Nfpa1221 {
      doc /*
       * NFPA 1221 Standard for the Installation, Maintenance, and Use of Emergency Services Communications Systems (call answering and dispatch time performance).
       */
      attribute id = "NFPA 1221";
     }
     #Standard item def Iso27001 {
      doc /* ISO/IEC 27001 Information security management systems requirements. */
      attribute id = "ISO/IEC 27001";
     }
    }
    package Requirements {
     private import RequirementDerivation::*;
     doc /* Stakeholder and system requirements with satisfaction links. */
     requirement <'EDS-001'> CallAnswerTime {
      doc /*
       * The system shall present 90 percent of incoming 911 calls to a call taker within 15 seconds and 99 percent within 20 seconds, measured during the busy hour.
       */
     }
     requirement <'EDS-002'> CallerLocationDisplay {
      doc /*
       * The system shall display the caller location, with its uncertainty radius, to the call taker when the call is presented whenever the network supplies it.
       */
     }
     requirement <'EDS-003'> IncidentCreationTime {
      doc /*
       * The system shall create an incident record and place it in the dispatch queue within 2 seconds of the call taker releasing it.
       */
     }
     requirement <'EDS-004'> UnitRecommendation {
      doc /*
       * The system shall recommend available units ranked by proximity and capability within 3 seconds of a dispatcher opening a pending incident.
       */
     }
     requirement <'EDS-005'> DispatchDelivery {
      doc /*
       * The system shall deliver a dispatch order to the vehicle terminal of every assigned unit within 5 seconds of the dispatcher issuing it.
       */
     }
     requirement <'EDS-006'> UnitTracking {
      doc /*
       * The system shall show each responder unit position to within 10 metres and its status no more than 5 seconds old.
       */
     }
     requirement <'EDS-007'> MutualAidRequest {
      doc /*
       * The system shall let a supervisor send a mutual-aid assistance request to a partner agency in a standard electronic format in a single step.
       */
     }
     requirement <'EDS-008'> Availability {
      doc /*
       * The call-handling and dispatch functions shall be available at least 99.999 percent of the time, with no single point of failure and automatic failover within 30 seconds.
       */
     }
     requirement <'EDS-009'> IncidentAudit {
      doc /*
       * The system shall record every incident state change and every call with time stamp and operator identity and retain them for at least 7 years in a tamper-evident store.
       */
     }
     requirement <'EDS-010'> ConcurrentLoad {
      doc /*
       * The system shall support at least 50 concurrent calls, 200 open incidents and 500 tracked units without degrading the times stated in the other requirements.
       */
     }
     verification VerifyCallAnswerTime {
      objective {
       verify CallAnswerTime;
      }
     }
     verification VerifyDispatchDelivery {
      objective {
       verify DispatchDelivery;
      }
     }
     #derivation connection {
      end #original ::> CallAnswerTime;
      end #derive ::> ConcurrentLoad;
     }
    }
}

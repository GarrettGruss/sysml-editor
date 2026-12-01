package Model {
    private import DoDAF::ArchitectureDescription;
    @ArchitectureDescription { purpose = "Describe the operational concept, performers, activities and supporting systems of a regional 911 emergency dispatch capability so stakeholders can agree on needs, interfaces and standards before acquisition."; scope = "Call intake at the public safety answering point (PSAP), incident creation, responder recommendation, dispatch, and status tracking until incident closure for police, fire and EMS responders in one county. Out of scope: hospital internal systems, billing, and long-term records management."; viewpointName = "Dispatch center operations and supporting systems"; dateCreated = "2026-11-30"; dateModified = "2026-11-30"; }
    doc /*
     * Emergency Dispatch System (EDS) DoDAF 2.02 architecture: how a public safety answering point receives 911 calls, creates incidents, and dispatches responders (police, fire, emergency medical services) to them.
     */
    package Capabilities {
     private import DoDAF::Capability;
     private import DoDAF::Vision;
     doc /* Capability taxonomy of the emergency dispatch enterprise. */
     #Capability part EmergencyResponseCoordination {
      @Vision { text = "Every person who calls 911 reaches a trained call taker quickly and the right help arrives at the right place in the shortest possible time."; }
      doc /*
       * The enterprise ability to turn a request for help from the public into a timely, correctly resourced response at the scene.
       */
      #Capability part CallIntake {
       @Vision { text = "Ninety-nine percent of calls answered within 15 seconds, with caller location available automatically."; }
       doc /*
        * Answer emergency calls from any telephone, text or other access technology and capture who, where and what.
        */
      }
      #Capability part IncidentManagement {
       @Vision { text = "A single authoritative incident record that every dispatcher and responder sees in near real time."; }
       doc /*
        * Create, prioritize, update and close incident records that give every participant one shared picture.
        */
      }
      #Capability part ResourceDispatch {
       @Vision { text = "Highest priority incidents have a unit assigned within 60 seconds of call answer."; }
       doc /*
        * Select the closest suitable responder units and send them to the incident with clear instructions.
        */
      }
      #Capability part ResponderSituationalAwareness {
       @Vision { text = "Dispatchers always know where each unit is and what it is doing, enabling re-assignment and responder safety."; }
       doc /*
        * Track the position and status of every responder unit and the progress of every open incident.
        */
      }
     }
    }
    package Operational {
     private import DoDAF::Organization;
     private import DoDAF::OperationalPerformer;
     private import Model::Data::EmergencyCall;
     private import DoDAF::OperationalExchange;
     private import Model::Data::LocationFix;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatusReport;
     private import Model::Data::IncidentSummary;
     private import DoDAF::OperationalActivity;
     doc /*
      * Operational view content: performers, organizations, activities and exchanges.
      */
     part dispatchEnterprise {
      doc /*
       * Operational context: the organizations and performers that take part in handling a 911 emergency, from caller to responder on scene.
       */
      #Organization part publicSafetyAnsweringPoint {
       doc /*
        * The county 911 center (PSAP) that answers emergency calls and dispatches responders.
        */
       #OperationalPerformer part callTaker {
        doc /*
         * Answers 911 calls, interviews the caller, confirms location and enters the incident details.
         */
       }
       #OperationalPerformer part dispatcher {
        doc /*
         * Selects responder units, issues dispatch orders by radio and data terminal, and monitors unit status.
         */
       }
       #OperationalPerformer part shiftSupervisor {
        doc /*
         * Oversees call and dispatch workload, resolves escalations and approves incident closure for major events.
         */
       }
      }
      #Organization part policeDepartment {
       doc /* Law enforcement agency that provides patrol and investigative response. */
       #OperationalPerformer part patrolOfficer {
        doc /*
         * Police unit that responds to dispatch orders and reports status and outcome.
         */
       }
      }
      #Organization part fireDepartment {
       doc /*
        * Fire and rescue agency that provides fire suppression and rescue response.
        */
       #OperationalPerformer part fireCompany {
        doc /*
         * Fire engine or rescue crew that responds to dispatch orders and reports status and outcome.
         */
       }
      }
      #Organization part emergencyMedicalServices {
       doc /* Ambulance agency that provides pre-hospital medical care and transport. */
       #OperationalPerformer part ambulanceCrew {
        doc /*
         * Paramedic crew that responds to dispatch orders, treats and transports patients, and reports status.
         */
       }
      }
      #Organization part telecomProvider {
       doc /*
        * Telephone and wireless carriers that deliver 911 calls and caller location to the PSAP.
        */
       #OperationalPerformer part networkOperator {
        doc /*
         * Carrier operations that route the 911 call and supply the caller number and location.
         */
       }
      }
      #OperationalPerformer part caller {
       doc /* Member of the public who reports an emergency by calling 911. */
      }
      #OperationalExchange flow placeCall of EmergencyCall from caller to telecomProvider.networkOperator {
       doc /* The caller dials 911 on a landline, mobile or internet phone. */
      }
      #OperationalExchange flow deliverCall of EmergencyCall from telecomProvider.networkOperator to publicSafetyAnsweringPoint.callTaker {
       doc /*
        * The carrier routes the call to the PSAP that serves the caller's location.
        */
      }
      #OperationalExchange flow supplyLocation of LocationFix from telecomProvider.networkOperator to publicSafetyAnsweringPoint.callTaker {
       doc /* Automatic location information accompanies or follows the call. */
      }
      #OperationalExchange flow handOffIncident of IncidentRecord from publicSafetyAnsweringPoint.callTaker to publicSafetyAnsweringPoint.dispatcher {
       doc /*
        * The call taker passes the new incident, with type, priority and location, to the dispatcher.
        */
      }
      #OperationalExchange flow dispatchPolice of DispatchOrder from publicSafetyAnsweringPoint.dispatcher to policeDepartment.patrolOfficer {
       doc /* Dispatch order to a police unit. */
      }
      #OperationalExchange flow dispatchFire of DispatchOrder from publicSafetyAnsweringPoint.dispatcher to fireDepartment.fireCompany {
       doc /* Dispatch order to a fire company. */
      }
      #OperationalExchange flow dispatchEms of DispatchOrder from publicSafetyAnsweringPoint.dispatcher to emergencyMedicalServices.ambulanceCrew {
       doc /* Dispatch order to an ambulance crew. */
      }
      #OperationalExchange flow policeStatus of UnitStatusReport from policeDepartment.patrolOfficer to publicSafetyAnsweringPoint.dispatcher {
       doc /* Status and position updates from the police unit. */
      }
      #OperationalExchange flow fireStatus of UnitStatusReport from fireDepartment.fireCompany to publicSafetyAnsweringPoint.dispatcher {
       doc /* Status and position updates from the fire company. */
      }
      #OperationalExchange flow emsStatus of UnitStatusReport from emergencyMedicalServices.ambulanceCrew to publicSafetyAnsweringPoint.dispatcher {
       doc /* Status and position updates from the ambulance crew. */
      }
      #OperationalExchange flow reportClosure of IncidentSummary from publicSafetyAnsweringPoint.dispatcher to publicSafetyAnsweringPoint.shiftSupervisor {
       doc /* The dispatcher submits the closure summary for supervisor review. */
      }
      message dial911 of EmergencyCall from caller to telecomProvider;
      then message routeCall of EmergencyCall from telecomProvider to publicSafetyAnsweringPoint;
      then message orderPolice of DispatchOrder from publicSafetyAnsweringPoint to policeDepartment;
      then message orderFire of DispatchOrder from publicSafetyAnsweringPoint to fireDepartment;
      then message orderEms of DispatchOrder from publicSafetyAnsweringPoint to emergencyMedicalServices;
      then message reportOnScene of UnitStatusReport from emergencyMedicalServices to publicSafetyAnsweringPoint;
     }
     #OperationalActivity action HandleEmergency {
      doc /*
       * End-to-end handling of an emergency, from the 911 call being answered to the incident being closed.
       */
      #OperationalActivity action answerCall {
       doc /* Answer the 911 call and identify the type of help needed. */
      }
      first start then answerCall;
      fork intakeFork;
      first answerCall then intakeFork;
      #OperationalActivity action locateCaller {
       doc /*
        * Obtain and verify the caller's location from the network and by asking the caller.
        */
      }
      first intakeFork then locateCaller;
      #OperationalActivity action interviewCaller {
       doc /*
        * Ask structured questions to establish the nature, severity and hazards of the emergency and give pre-arrival instructions.
        */
      }
      first intakeFork then interviewCaller;
      join intakeJoin;
      first interviewCaller then intakeJoin;
      first locateCaller then intakeJoin;
      #OperationalActivity action createIncident {
       doc /* Create the incident record with type, priority and verified location. */
      }
      first intakeJoin then createIncident;
      #OperationalActivity action selectResponders {
       doc /*
        * Choose the agencies and the nearest available units that match the incident type and priority.
        */
      }
      first createIncident then selectResponders;
      #OperationalActivity action dispatchUnits {
       doc /* Send dispatch orders to the selected units and confirm acknowledgement. */
      }
      first selectResponders then dispatchUnits;
      #OperationalActivity action monitorUnitStatus {
       doc /*
        * Track unit position and status through response, on scene and return to service, and add units when requested.
        */
      }
      first dispatchUnits then monitorUnitStatus;
      #OperationalActivity action closeIncident {
       doc /*
        * Record the disposition, release the units and archive the incident summary.
        */
      }
      first closeIncident then done;
      first monitorUnitStatus then closeIncident;
     }
    }
    package Systems {
     private import DoDAF::SystemFunction;
     private import Model::Operational::HandleEmergency::answerCall;
     private import Model::Operational::HandleEmergency::locateCaller;
     private import Model::Operational::HandleEmergency::interviewCaller;
     private import Model::Operational::HandleEmergency::createIncident;
     private import Model::Operational::HandleEmergency::selectResponders;
     private import Model::Operational::HandleEmergency::dispatchUnits;
     private import Model::Operational::HandleEmergency::monitorUnitStatus;
     private import Model::Operational::HandleEmergency::closeIncident;
     private import DoDAF::System;
     private import Model::StandardsProfile::NenaI3;
     private import Model::StandardsProfile::IetfSip;
     private import Model::StandardsProfile::Iso8601Time;
     private import Model::StandardsProfile::OasisEdxlDe;
     private import Model::StandardsProfile::NiemJustice;
     private import Model::StandardsProfile::Project25Radio;
     private import Model::Data::EmergencyCall;
     private import Model::Data::LocationFix;
     private import Model::Data::IncidentRecord;
     private import Model::Data::UnitRecommendation;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatusReport;
     private import Model::Data::IncidentSummary;
     private import Model::Operational::HandleEmergency;
     doc /* Systems view content: systems, functions, interfaces and allocations. */
     part def CallHandlingSystem {
      doc /*
       * NG911 call-handling equipment at the PSAP: receives SIP emergency calls, shows caller number and location, records audio.
       */
      #SystemFunction action acceptEmergencyCall {
       doc /*
        * Accept an incoming SIP emergency session, alert the call taker and connect audio.
        */
      }
      #SystemFunction action retrieveCallerLocation {
       doc /*
        * Query the location information service and display the caller's location with its uncertainty.
        */
      }
      #SystemFunction action captureCallDetails {
       doc /*
        * Record call audio and provide the interview script and data entry form to the call taker.
        */
      }
      ref item callStandardNena : NenaI3 {
       doc /* Call delivery and routing follow NENA i3. */
      }
      ref item callStandardSip : IetfSip {
       doc /* Emergency sessions are set up with SIP. */
      }
     }
     part def ComputerAidedDispatch {
      doc /*
       * Computer-aided dispatch (CAD) system that holds the incident records, recommends units and issues dispatch orders.
       */
      #SystemFunction action registerIncident {
       doc /*
        * Create the incident record, assign a number and apply the priority rules.
        */
      }
      #SystemFunction action recommendUnits {
       doc /*
        * Rank available units by type, status and estimated drive time and present the recommendation.
        */
      }
      first registerIncident then recommendUnits;
      #SystemFunction action issueDispatchOrder {
       doc /*
        * Build the dispatch order and send it to the selected units through the radio network and vehicle terminals.
        */
      }
      first recommendUnits then issueDispatchOrder;
      #SystemFunction action trackUnits {
       doc /*
        * Maintain unit status and position, and alert the dispatcher to exceptions such as delayed arrival.
        */
      }
      first issueDispatchOrder then trackUnits;
      #SystemFunction action closeIncidentRecord {
       doc /*
        * Record the disposition, release assigned units and produce the incident summary.
        */
      }
      first trackUnits then closeIncidentRecord;
      ref item timeStandard : Iso8601Time {
       doc /* Incident timestamps follow ISO 8601. */
      }
      ref item agencyMessagingStandard : OasisEdxlDe {
       doc /* Messages to other agencies use EDXL-DE. */
      }
      #SystemFunction action coordinateResponse {
       doc /*
        * Coordinate the end-to-end workflow of an incident across call intake, unit selection, dispatch and closure.
        */
      }
     }
     part def GeographicInformationService {
      doc /*
       * GIS service that validates addresses, geocodes locations and computes routes and drive times.
       */
      #SystemFunction action validateAddress {
       doc /*
        * Match a reported address to the authoritative street and address data and return coordinates.
        */
      }
      #SystemFunction action estimateDriveTime {
       doc /* Compute route and travel time from each unit's position to the incident. */
      }
     }
     part def RadioNetwork {
      doc /*
       * Land mobile radio network that carries voice and data between dispatch consoles and responder units.
       */
      #SystemFunction action carryDispatchTraffic {
       doc /*
        * Carry voice and data messages between the dispatch consoles and units in the field.
        */
      }
      ref item radioStandard : Project25Radio {
       doc /* Radio interfaces follow Project 25. */
      }
     }
     part def VehicleTerminal {
      doc /*
       * In-vehicle mobile data terminal and vehicle locator that shows dispatch orders and reports unit status and position.
       */
      #SystemFunction action reportUnitStatus {
       doc /* Send status changes and periodic position reports from the vehicle. */
      }
     }
     part def RecordsManagementSystem {
      doc /*
       * Long-term repository of closed incidents, audio recordings and performance statistics.
       */
      #SystemFunction action archiveIncident {
       doc /*
        * Store the closed incident, its audio and the timeline for retention and reporting.
        */
      }
      ref item dataVocabularyStandard : NiemJustice {
       doc /* Archived incident data uses the NIEM vocabulary. */
      }
     }
     allocate CallHandlingSystem.acceptEmergencyCall to answerCall;
     allocate CallHandlingSystem.retrieveCallerLocation to locateCaller;
     allocate GeographicInformationService.validateAddress to locateCaller;
     allocate CallHandlingSystem.captureCallDetails to interviewCaller;
     allocate ComputerAidedDispatch.registerIncident to createIncident;
     allocate ComputerAidedDispatch.recommendUnits to selectResponders;
     allocate GeographicInformationService.estimateDriveTime to selectResponders;
     allocate ComputerAidedDispatch.issueDispatchOrder to dispatchUnits;
     allocate RadioNetwork.carryDispatchTraffic to dispatchUnits;
     allocate ComputerAidedDispatch.trackUnits to monitorUnitStatus;
     allocate VehicleTerminal.reportUnitStatus to monitorUnitStatus;
     allocate ComputerAidedDispatch.closeIncidentRecord to closeIncident;
     allocate RecordsManagementSystem.archiveIncident to closeIncident;
     #System part dispatchSystems {
      doc /*
       * The systems that support 911 call handling and dispatch and their interfaces.
       */
      #System part callHandling : CallHandlingSystem {
       doc /* The PSAP call-handling equipment. */
      }
      #System part cad : ComputerAidedDispatch {
       doc /* The computer-aided dispatch system. */
      }
      #System part gis : GeographicInformationService {
       doc /* The geographic information service. */
      }
      #System part radio : RadioNetwork {
       doc /* The public safety radio network. */
      }
      #System part vehicleTerminal : VehicleTerminal[1..*] {
       doc /* The terminals installed in responder vehicles. */
      }
      #System part records : RecordsManagementSystem {
       doc /* The records management system. */
      }
      connect callHandling to cad;
      connect callHandling to gis;
      connect cad to gis;
      connect cad to radio;
      connect radio to vehicleTerminal;
      connect cad to records;
      message geocodeRequest of EmergencyCall from callHandling to gis;
      then message locationResult of LocationFix from gis to callHandling;
      then message newIncident of IncidentRecord from callHandling to cad;
      then message recommendation of UnitRecommendation from gis to cad;
      then message sendOrder of DispatchOrder from cad to radio;
      then message deliverOrder of DispatchOrder from radio to vehicleTerminal;
      then message sendStatus of UnitStatusReport from vehicleTerminal to radio;
      then message relayStatus of UnitStatusReport from radio to cad;
      then message archiveRequest of IncidentSummary from cad to records;
      flow addressToValidate of EmergencyCall from callHandling.acceptEmergencyCall to gis.validateAddress;
      flow validatedLocation of LocationFix from gis.validateAddress to cad.registerIncident;
      flow callDetails of EmergencyCall from callHandling.captureCallDetails to cad.registerIncident;
      flow incidentToRank of IncidentRecord from cad.registerIncident to cad.recommendUnits;
      flow driveTimes of UnitRecommendation from gis.estimateDriveTime to cad.recommendUnits;
      flow selectedUnits of UnitRecommendation from cad.recommendUnits to cad.issueDispatchOrder;
      flow orderToTransmit of DispatchOrder from cad.issueDispatchOrder to radio.carryDispatchTraffic;
      flow statusToTrack of UnitStatusReport from vehicleTerminal.reportUnitStatus to cad.trackUnits;
      flow incidentToClose of IncidentRecord from cad.trackUnits to cad.closeIncidentRecord;
      flow summaryToArchive of IncidentSummary from cad.closeIncidentRecord to records.archiveIncident;
     }
     allocate ComputerAidedDispatch.coordinateResponse to HandleEmergency;
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Real;
     private import ScalarValues::Integer;
     doc /*
      * Logical data model: information exchanged between performers and systems.
      */
     item def EmergencyCall {
      doc /*
       * A 911 call as received at the PSAP, with caller identity, reported location and audio.
       */
      attribute callerNumber : String {
       doc /* Automatic number identification of the caller. */
      }
      attribute receivedAt : String {
       doc /* Timestamp when the call was answered, ISO 8601. */
      }
      attribute reportedAddress : String {
       doc /* Address stated by the caller or supplied by the telephone network. */
      }
     }
     item def LocationFix {
      doc /* Caller or responder position with an estimate of accuracy. */
      attribute latitude : Real {
       doc /* Latitude in decimal degrees. */
      }
      attribute longitude : Real {
       doc /* Longitude in decimal degrees. */
      }
      attribute uncertaintyMeters : Real {
       doc /* Radius of the location uncertainty in meters. */
      }
     }
     item def IncidentRecord {
      doc /* The system record of one incident, from creation to closure. */
      attribute incidentId : String {
       doc /* Unique incident number assigned by the computer-aided dispatch system. */
      }
      attribute incidentType : String {
       doc /*
        * Nature code such as structure fire, cardiac arrest or burglary in progress.
        */
      }
      attribute priority : Integer {
       doc /* Priority from 1 (life threatening) to 5 (routine). */
      }
     }
     item def UnitRecommendation {
      doc /* Ranked list of responder units proposed for an incident. */
      attribute unitIds : String[1..*] {
       doc /* Identifiers of the recommended units in rank order. */
      }
      attribute estimatedArrivalSeconds : Integer {
       doc /* Estimated travel time of the first-ranked unit. */
      }
     }
     item def DispatchOrder {
      doc /* Instruction to a responder unit to proceed to an incident. */
      attribute unitId : String {
       doc /* Unit being dispatched. */
      }
      attribute incidentId : String {
       doc /* Incident the unit is sent to. */
      }
      attribute destinationAddress : String {
       doc /* Address or coordinates to respond to. */
      }
     }
     item def UnitStatusReport {
      doc /* Status and position update sent by a responder unit. */
      attribute unitId : String {
       doc /* Reporting unit. */
      }
      attribute status : String {
       doc /* One of available, en route, on scene, transporting, back in service. */
      }
     }
     item def IncidentSummary {
      doc /* Closure summary of an incident handed to records and agencies. */
      attribute disposition : String {
       doc /* Final outcome of the incident. */
      }
      attribute totalResponseSeconds : Integer {
       doc /* Time from call answer to first unit on scene. */
      }
     }
    }
    package StandardsProfile {
     private import DoDAF::Standard;
     doc /* Technical standards cited by the architecture. */
     #Standard item def <'NENA-STA-010'> NenaI3 {
      doc /*
       * NENA i3 Standard for Next Generation 9-1-1: functional and interface architecture for IP-based emergency call routing and delivery.
       */
      attribute id = "NENA-STA-010";
     }
     #Standard item def <RFC3261> IetfSip {
      doc /*
       * IETF RFC 3261 Session Initiation Protocol, used to set up emergency voice, video and text sessions.
       */
      attribute id = "IETF RFC 3261";
     }
     #Standard item def <'EDXL-DE-2.0'> OasisEdxlDe {
      doc /*
       * OASIS Emergency Data Exchange Language Distribution Element 2.0, used to address and route emergency messages between agencies.
       */
      attribute id = "OASIS EDXL-DE v2.0";
     }
     #Standard item def <'TIA-102'> Project25Radio {
      doc /*
       * APCO Project 25 (TIA-102) digital land mobile radio standards for public safety voice and data.
       */
      attribute id = "ANSI/TIA-102 (Project 25)";
     }
     #Standard item def <ISO8601> Iso8601Time {
      doc /* ISO 8601 date and time representation used for all incident timestamps. */
      attribute id = "ISO 8601-1:2019";
     }
     #Standard item def <NIEM> NiemJustice {
      doc /*
       * National Information Exchange Model, the data vocabulary for incident and unit information shared across agencies.
       */
      attribute id = "NIEM 5.2";
     }
    }
}

package Model {
    private import DoDAF::ArchitectureDescription;
    @ArchitectureDescription { purpose = "Describe the operational concept, performers, activities and supporting systems of a regional 911 emergency dispatch capability so stakeholders can agree on needs, interfaces and standards before acquisition."; scope = "Call intake at the public safety answering point (PSAP), incident creation, responder recommendation, dispatch, and status tracking until incident closure for police, fire and EMS responders in one county. Out of scope: hospital internal systems, billing, and long-term records management."; viewpointName = "Dispatch center operations and supporting systems"; dateCreated = "2026-11-30"; dateModified = "2026-11-30"; }
    package Capabilities {
     private import DoDAF::Capability;
     private import DoDAF::Vision;
     #Capability part EmergencyResponseCoordination {
      @Vision { text = "Every person who calls 911 reaches a trained call taker quickly and the right help arrives at the right place in the shortest possible time."; }
      #Capability part CallIntake {
       @Vision { text = "Ninety-nine percent of calls answered within 15 seconds, with caller location available automatically."; }
      }
      #Capability part IncidentManagement {
       @Vision { text = "A single authoritative incident record that every dispatcher and responder sees in near real time."; }
      }
      #Capability part ResourceDispatch {
       @Vision { text = "Highest priority incidents have a unit assigned within 60 seconds of call answer."; }
      }
      #Capability part ResponderSituationalAwareness {
       @Vision { text = "Dispatchers always know where each unit is and what it is doing, enabling re-assignment and responder safety."; }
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
     part dispatchEnterprise {
      #Organization part publicSafetyAnsweringPoint {
       #OperationalPerformer part callTaker {
       }
       #OperationalPerformer part dispatcher {
       }
       #OperationalPerformer part shiftSupervisor {
       }
      }
      #Organization part policeDepartment {
       #OperationalPerformer part patrolOfficer {
       }
      }
      #Organization part fireDepartment {
       #OperationalPerformer part fireCompany {
       }
      }
      #Organization part emergencyMedicalServices {
       #OperationalPerformer part ambulanceCrew {
       }
      }
      #Organization part telecomProvider {
       #OperationalPerformer part networkOperator {
       }
      }
      #OperationalPerformer part caller {
      }
      #OperationalExchange flow placeCall of EmergencyCall from caller to telecomProvider.networkOperator {
      }
      #OperationalExchange flow deliverCall of EmergencyCall from telecomProvider.networkOperator to publicSafetyAnsweringPoint.callTaker {
      }
      #OperationalExchange flow supplyLocation of LocationFix from telecomProvider.networkOperator to publicSafetyAnsweringPoint.callTaker {
      }
      #OperationalExchange flow handOffIncident of IncidentRecord from publicSafetyAnsweringPoint.callTaker to publicSafetyAnsweringPoint.dispatcher {
      }
      #OperationalExchange flow dispatchPolice of DispatchOrder from publicSafetyAnsweringPoint.dispatcher to policeDepartment.patrolOfficer {
      }
      #OperationalExchange flow dispatchFire of DispatchOrder from publicSafetyAnsweringPoint.dispatcher to fireDepartment.fireCompany {
      }
      #OperationalExchange flow dispatchEms of DispatchOrder from publicSafetyAnsweringPoint.dispatcher to emergencyMedicalServices.ambulanceCrew {
      }
      #OperationalExchange flow policeStatus of UnitStatusReport from policeDepartment.patrolOfficer to publicSafetyAnsweringPoint.dispatcher {
      }
      #OperationalExchange flow fireStatus of UnitStatusReport from fireDepartment.fireCompany to publicSafetyAnsweringPoint.dispatcher {
      }
      #OperationalExchange flow emsStatus of UnitStatusReport from emergencyMedicalServices.ambulanceCrew to publicSafetyAnsweringPoint.dispatcher {
      }
      #OperationalExchange flow reportClosure of IncidentSummary from publicSafetyAnsweringPoint.dispatcher to publicSafetyAnsweringPoint.shiftSupervisor {
      }
      message dial911 of EmergencyCall from caller to telecomProvider;
      then message routeCall of EmergencyCall from telecomProvider to publicSafetyAnsweringPoint;
      then message orderPolice of DispatchOrder from publicSafetyAnsweringPoint to policeDepartment;
      then message orderFire of DispatchOrder from publicSafetyAnsweringPoint to fireDepartment;
      then message orderEms of DispatchOrder from publicSafetyAnsweringPoint to emergencyMedicalServices;
      then message reportOnScene of UnitStatusReport from emergencyMedicalServices to publicSafetyAnsweringPoint;
      then message tellOperator of EmergencyCall from caller to telecomProvider.networkOperator;
      then message alertCallTaker of EmergencyCall from telecomProvider.networkOperator to publicSafetyAnsweringPoint.callTaker;
     }
     #OperationalActivity action HandleEmergency {
      #OperationalActivity action answerCall {
      }
      first start then answerCall;
      fork intakeFork;
      first answerCall then intakeFork;
      #OperationalActivity action locateCaller {
      }
      first intakeFork then locateCaller;
      #OperationalActivity action interviewCaller {
      }
      first intakeFork then interviewCaller;
      join intakeJoin;
      first interviewCaller then intakeJoin;
      first locateCaller then intakeJoin;
      #OperationalActivity action createIncident {
      }
      first intakeJoin then createIncident;
      #OperationalActivity action selectResponders {
      }
      first createIncident then selectResponders;
      #OperationalActivity action dispatchUnits {
      }
      first selectResponders then dispatchUnits;
      #OperationalActivity action monitorUnitStatus {
      }
      first dispatchUnits then monitorUnitStatus;
      #OperationalActivity action closeIncident {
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
     part def CallHandlingSystem {
      #SystemFunction action acceptEmergencyCall {
      }
      #SystemFunction action retrieveCallerLocation {
      }
      #SystemFunction action captureCallDetails {
      }
      ref item callStandardNena : NenaI3 {
      }
      ref item callStandardSip : IetfSip {
      }
     }
     part def ComputerAidedDispatch {
      #SystemFunction action registerIncident {
      }
      #SystemFunction action recommendUnits {
      }
      first registerIncident then recommendUnits;
      #SystemFunction action issueDispatchOrder {
      }
      first recommendUnits then issueDispatchOrder;
      #SystemFunction action trackUnits {
      }
      first issueDispatchOrder then trackUnits;
      #SystemFunction action closeIncidentRecord {
      }
      first trackUnits then closeIncidentRecord;
      ref item timeStandard : Iso8601Time {
      }
      ref item agencyMessagingStandard : OasisEdxlDe {
      }
      #SystemFunction action coordinateResponse {
      }
     }
     part def GeographicInformationService {
      #SystemFunction action validateAddress {
      }
      #SystemFunction action estimateDriveTime {
      }
     }
     part def RadioNetwork {
      #SystemFunction action carryDispatchTraffic {
      }
      ref item radioStandard : Project25Radio {
      }
     }
     part def VehicleTerminal {
      #SystemFunction action reportUnitStatus {
      }
     }
     part def RecordsManagementSystem {
      #SystemFunction action archiveIncident {
      }
      ref item dataVocabularyStandard : NiemJustice {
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
      #System part callHandling : CallHandlingSystem {
      }
      #System part cad : ComputerAidedDispatch {
      }
      #System part gis : GeographicInformationService {
      }
      #System part radio : RadioNetwork {
      }
      #System part vehicleTerminal : VehicleTerminal[1..*] {
      }
      #System part records : RecordsManagementSystem {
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
     item def EmergencyCall {
      attribute callerNumber : String {
      }
      attribute receivedAt : String {
      }
      attribute reportedAddress : String {
      }
     }
     item def LocationFix {
      attribute latitude : Real {
      }
      attribute longitude : Real {
      }
      attribute uncertaintyMeters : Real {
      }
     }
     item def IncidentRecord {
      attribute incidentId : String {
      }
      attribute incidentType : String {
      }
      attribute priority : Integer {
      }
     }
     item def UnitRecommendation {
      attribute unitIds : String[1..*] {
      }
      attribute estimatedArrivalSeconds : Integer {
      }
     }
     item def DispatchOrder {
      attribute unitId : String {
      }
      attribute incidentId : String {
      }
      attribute destinationAddress : String {
      }
     }
     item def UnitStatusReport {
      attribute unitId : String {
      }
      attribute status : String {
      }
     }
     item def IncidentSummary {
      attribute disposition : String {
      }
      attribute totalResponseSeconds : Integer {
      }
     }
    }
    package StandardsProfile {
     private import DoDAF::Standard;
     #Standard item def <'NENA-STA-010'> NenaI3 {
      attribute id = "NENA-STA-010";
     }
     #Standard item def <RFC3261> IetfSip {
      attribute id = "IETF RFC 3261";
     }
     #Standard item def <'EDXL-DE-2.0'> OasisEdxlDe {
      attribute id = "OASIS EDXL-DE v2.0";
     }
     #Standard item def <'TIA-102'> Project25Radio {
      attribute id = "ANSI/TIA-102 (Project 25)";
     }
     #Standard item def <ISO8601> Iso8601Time {
      attribute id = "ISO 8601-1:2019";
     }
     #Standard item def <NIEM> NiemJustice {
      attribute id = "NIEM 5.2";
     }
    }
}

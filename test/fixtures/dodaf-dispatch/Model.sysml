package Model {
    private import DoDAF::*;
    @ArchitectureDescription {
        purpose = "x";
        scope = "x";
        viewpointName = "Operational, Systems, Capability and Data";
        dateCreated = "2026-11-30";
        dateModified = "2026-11-30";
    }
    package Capabilities {
        #Capability part def EmergencyCallHandling {
        }
        #Capability part def CallerLocation {
        }
        #Capability part def ResponderDispatch {
        }
        #Capability part def ResponderTracking {
        }
        #Capability part def InteragencyCoordination {
        }
        #Capability part def IncidentRecordKeeping {
        }
    }
    package Operational {
        private import Model::Data::EmergencyCall;
        private import Model::Data::IncidentRecord;
        private import Model::Data::DispatchOrder;
        private import Model::Data::UnitStatus;
        private import ScalarValues::Boolean;
        #OperationalPerformer part def Caller {
        }
        #OperationalPerformer part def CallTaker {
        }
        #OperationalPerformer part def Dispatcher {
        }
        #OperationalPerformer part def ShiftSupervisor {
        }
        #OperationalPerformer part def PoliceUnit {
        }
        #OperationalPerformer part def FireUnit {
        }
        #OperationalPerformer part def EmsUnit {
        }
        #OperationalPerformer part def NeighboringDispatchCenter {
        }
        #Organization part def EmergencyDispatchCenter {
            part callTakers : CallTaker[1..*];
            part dispatchers : Dispatcher[1..*];
            #OperationalPerformer part supervisor : ShiftSupervisor {
            }
        }
        #Organization part def PoliceDepartment {
            part units : PoliceUnit[*];
        }
        #Organization part def FireDepartment {
            part units : FireUnit[*];
        }
        #Organization part def EmergencyMedicalService {
            part units : EmsUnit[*];
        }
        part def EmergencyResponseOperations {
            #OperationalPerformer part caller : Caller {
            }
            #OperationalPerformer part callTaker : CallTaker {
            }
            #OperationalPerformer part dispatcher : Dispatcher {
            }
            #OperationalPerformer part supervisor : ShiftSupervisor {
            }
            #OperationalPerformer part policeUnit : PoliceUnit {
            }
            #OperationalPerformer part fireUnit : FireUnit {
            }
            #OperationalPerformer part emsUnit : EmsUnit {
            }
            #OperationalPerformer part neighborCenter : NeighboringDispatchCenter {
            }
            message reportEmergency of EmergencyCall from caller to callTaker;
            then message forwardIncident of IncidentRecord from callTaker to dispatcher;
            then message dispatchPolice of DispatchOrder from dispatcher to policeUnit;
            then message dispatchFire of DispatchOrder from dispatcher to fireUnit;
            then message dispatchEms of DispatchOrder from dispatcher to emsUnit;
            then message reportPoliceStatus of UnitStatus from policeUnit to dispatcher;
            then message reportFireStatus of UnitStatus from fireUnit to dispatcher;
            then message reportEmsStatus of UnitStatus from emsUnit to dispatcher;
            then message requestMutualAid of IncidentRecord from supervisor to neighborCenter;
            connect caller to callTaker;
            connect callTaker to dispatcher;
            connect dispatcher to policeUnit;
            connect dispatcher to fireUnit;
            connect dispatcher to emsUnit;
            connect supervisor to dispatcher;
            connect supervisor to neighborCenter;
            #OperationalExchange flow dispatchOrderToPolice of Model::Data::DispatchOrder from dispatcher to policeUnit {
            }
            #OperationalExchange flow dispatchOrderToFire of Model::Data::DispatchOrder from dispatcher to fireUnit {
            }
            #OperationalExchange flow dispatchOrderToEms of Model::Data::DispatchOrder from dispatcher to emsUnit {
            }
            #OperationalExchange flow emergencyCallFlow of Model::Data::EmergencyCall from caller to callTaker {
            }
            #OperationalExchange flow incidentHandoff of Model::Data::IncidentRecord from callTaker to dispatcher {
            }
            #OperationalExchange flow policeStatusFlow of Model::Data::UnitStatus from policeUnit to dispatcher {
            }
            #OperationalExchange flow fireStatusFlow of Model::Data::UnitStatus from fireUnit to dispatcher {
            }
            #OperationalExchange flow emsStatusFlow of Model::Data::UnitStatus from emsUnit to dispatcher {
            }
            #OperationalExchange flow mutualAidFlow of Model::Data::IncidentRecord from supervisor to neighborCenter {
            }
        }
        #OperationalActivity action def HandleEmergency {
            #OperationalActivity action ReceiveCall {
            }
            first start then ReceiveCall;
            #OperationalActivity action ElicitIncidentInfo {
            }
            first ReceiveCall then ElicitIncidentInfo;
            #OperationalActivity action LocateIncident {
            }
            first ElicitIncidentInfo then LocateIncident;
            #OperationalActivity action ClassifyAndPrioritize {
            }
            first LocateIncident then ClassifyAndPrioritize;
            #OperationalActivity action SelectResponders {
            }
            first ClassifyAndPrioritize then SelectResponders;
            decide unitsAvailable;
            first SelectResponders then unitsAvailable;
            #OperationalActivity action RequestMutualAid {
            }
            first unitsAvailable if not sufficientLocalUnits then RequestMutualAid;
            merge unitsCommitted;
            first RequestMutualAid then unitsCommitted;
            first unitsAvailable if sufficientLocalUnits then unitsCommitted;
            #OperationalActivity action DispatchResponders {
            }
            first unitsCommitted then DispatchResponders;
            #OperationalActivity action MonitorIncident {
            }
            first DispatchResponders then MonitorIncident;
            #OperationalActivity action CloseIncident {
            }
            first CloseIncident then done;
            first MonitorIncident then CloseIncident;
            attribute sufficientLocalUnits : Boolean;
        }
    }
    package Systems {
        private import Model::Data::EmergencyCall;
        private import Model::Data::LocationFix;
        private import Model::Data::IncidentRecord;
        private import Model::Data::DispatchOrder;
        private import Model::Data::UnitStatus;
        #System part def EmergencyDispatchSystem {
            part gateway : CallGateway;
            part consoles : OperatorConsole[1..*];
            part cad : ComputerAidedDispatch;
            part location : LocationService;
            part gis : GisMapService;
            part tracking : UnitTrackingSystem;
            part radio : RadioSystem;
            part terminals : MobileDataTerminal[*];
            part records : RecordsManagementSystem;
            connect gateway to consoles;
            connect gateway to location;
            connect consoles to cad;
            connect consoles to radio;
            connect cad to location;
            connect cad to gis;
            connect cad to tracking;
            connect cad to terminals;
            connect cad to records;
            connect tracking to terminals;
            connect gateway to records;
            message deliverCall of EmergencyCall from gateway to consoles;
            then message supplyLocation of LocationFix from location to cad;
            then message submitIncident of IncidentRecord from consoles to cad;
            then message sendDispatchOrder of DispatchOrder from cad to terminals;
            then message reportUnitStatus of UnitStatus from tracking to cad;
            then message archiveIncident of IncidentRecord from cad to records;
        }
        #System part def CallGateway {
            ref item sipSignaling : Model::Standards::IetfSip;
            ref item i3Interface : Model::Standards::NenaI3;
        }
        #System part def OperatorConsole {
        }
        #System part def ComputerAidedDispatch {
            ref item cadExchange : Model::Standards::NenaCadDataExchange;
            ref item incidentMessages : Model::Standards::Ieee1512Emergency;
        }
        #System part def LocationService {
        }
        #System part def GisMapService {
        }
        #System part def UnitTrackingSystem {
        }
        #System part def RadioSystem {
            ref item p25Radio : Model::Standards::Apco25;
        }
        #System part def MobileDataTerminal {
        }
        #System part def RecordsManagementSystem {
        }
        #SystemFunction action def AnswerAndRouteCall {
        }
        #SystemFunction action def PresentCallerData {
        }
        #SystemFunction action def DetermineCallerLocation {
        }
        #SystemFunction action def ManageIncidentRecord {
        }
        #SystemFunction action def RecommendUnits {
        }
        #SystemFunction action def TransmitDispatchOrder {
        }
        #SystemFunction action def TrackUnits {
        }
        #SystemFunction action def ProvideMapDisplay {
        }
        #SystemFunction action def ProvideVoiceRadio {
        }
        #SystemFunction action def ArchiveRecords {
        }
        #SystemFunction action def ExchangeWithNeighborCenter {
        }
        allocate Model::Systems::AnswerAndRouteCall to Model::Operational::HandleEmergency::ReceiveCall;
        allocate Model::Systems::PresentCallerData to Model::Operational::HandleEmergency::ElicitIncidentInfo;
        allocate Model::Systems::DetermineCallerLocation to Model::Operational::HandleEmergency::LocateIncident;
        allocate Model::Systems::ManageIncidentRecord to Model::Operational::HandleEmergency::ClassifyAndPrioritize;
        allocate Model::Systems::ManageIncidentRecord to Model::Operational::HandleEmergency::CloseIncident;
        allocate Model::Systems::RecommendUnits to Model::Operational::HandleEmergency::SelectResponders;
        allocate Model::Systems::ExchangeWithNeighborCenter to Model::Operational::HandleEmergency::RequestMutualAid;
        allocate Model::Systems::TransmitDispatchOrder to Model::Operational::HandleEmergency::DispatchResponders;
        allocate Model::Systems::ProvideVoiceRadio to Model::Operational::HandleEmergency::DispatchResponders;
        allocate Model::Systems::TrackUnits to Model::Operational::HandleEmergency::MonitorIncident;
        allocate Model::Systems::ProvideMapDisplay to Model::Operational::HandleEmergency::MonitorIncident;
        allocate Model::Systems::ArchiveRecords to Model::Operational::HandleEmergency::CloseIncident;
        allocate Model::Systems::ManageIncidentRecord to Model::Operational::HandleEmergency;
    }
    package Data {
        private import ScalarValues::String;
        private import ScalarValues::Integer;
        private import ScalarValues::Real;
        item def EmergencyCall {
            attribute callerNumber : String;
            attribute receivedAt : String;
        }
        item def IncidentRecord {
            attribute incidentId : String;
            attribute nature : String;
            attribute priority : Integer;
            attribute status : String;
        }
        item def DispatchOrder {
            attribute unitId : String;
            attribute incidentId : String;
        }
        item def UnitStatus {
            attribute unitId : String;
            attribute 'state' : String;
        }
        item def LocationFix {
            attribute latitude : Real;
            attribute longitude : Real;
            attribute uncertaintyMeters : Real;
        }
    }
    package Standards {
        #Standard item def NenaI3 {
        }
        #Standard item def NenaCadDataExchange {
        }
        #Standard item def Ieee1512Emergency {
        }
        #Standard item def Apco25 {
        }
        #Standard item def IetfSip {
        }
    }
}

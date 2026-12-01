package Model {
    private import DoDAF::*;
    doc /* Architecture description of an emergency dispatch system (911 call-taking and responder dispatch), organized as DoDAF 2.02 views. */
    @ArchitectureDescription {
        purpose = "Describe the operational and system architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents, to support acquisition, integration and interoperability decisions.";
        scope = "Emergency dispatch center operations from receipt of a 911 call to incident closure, including police, fire and EMS responders and neighboring dispatch centers; excludes carrier networks and responder vehicle systems other than their data terminals.";
        viewpointName = "Operational, Systems, Capability and Data";
        dateCreated = "2026-11-30";
        dateModified = "2026-11-30";
    }
    package Capabilities {
        #Capability part def EmergencyCallHandling {
            @Vision { text = "Every 911 call, on any channel, is answered within seconds and yields a verified incident description."; }
            doc /*
             * Ability to accept emergency calls over any channel at any time and capture a verified incident description.
             */
        }
        #Capability part def CallerLocation {
            @Vision { text = "Every responder is sent to the right place the first time, whether the caller can speak or not."; }
            doc /*
             * Ability to determine where a caller or incident is, with accuracy sufficient to direct responders.
             */
        }
        #Capability part def ResponderDispatch {
            @Vision { text = "The best-placed units are on the road within moments of the incident being classified."; }
            doc /*
             * Ability to select and send the most suitable responder units to an incident quickly.
             */
        }
        #Capability part def ResponderTracking {
            @Vision { text = "Dispatchers always know where each unit is and what it is doing."; }
            doc /*
             * Ability to know the position and status of responder units throughout an incident.
             */
        }
        #Capability part def InteragencyCoordination {
            @Vision { text = "Police, fire, EMS and neighboring centers work from one shared incident picture."; }
            doc /*
             * Ability to coordinate police, fire, EMS and neighboring dispatch centers on a shared incident picture.
             */
        }
        #Capability part def IncidentRecordKeeping {
            @Vision { text = "Every call and decision is recorded for training, accountability and legal review."; }
            doc /*
             * Ability to retain a complete, auditable record of every call and incident.
             */
        }
    }
    package Operational {
        private import Model::Data::EmergencyCall;
        private import Model::Data::IncidentRecord;
        private import Model::Data::DispatchOrder;
        private import Model::Data::UnitStatus;
        private import ScalarValues::Boolean;
        #OperationalPerformer part def Caller {
            doc /*
             * A member of the public, or a device acting for one, who reports an emergency to 911.
             */
        }
        #OperationalPerformer part def CallTaker {
            doc /*
             * Dispatch center staff who answer 911 calls, elicit incident information and create the incident record.
             */
        }
        #OperationalPerformer part def Dispatcher {
            doc /*
             * Dispatch center staff who select responder units, issue dispatch orders and track units until the incident closes.
             */
        }
        #OperationalPerformer part def ShiftSupervisor {
            doc /*
             * Dispatch center supervisor who manages staffing, resolves priority conflicts and approves mutual aid.
             */
        }
        #OperationalPerformer part def PoliceUnit {
            doc /*
             * A law enforcement patrol unit that responds to incidents and reports its status.
             */
        }
        #OperationalPerformer part def FireUnit {
            doc /*
             * A fire and rescue apparatus crew that responds to incidents and reports its status.
             */
        }
        #OperationalPerformer part def EmsUnit {
            doc /*
             * An ambulance crew that responds to medical incidents and reports its status.
             */
        }
        #OperationalPerformer part def NeighboringDispatchCenter {
            doc /*
             * Another public safety answering point that receives transferred calls and mutual-aid requests.
             */
        }
        #Organization part def EmergencyDispatchCenter {
            doc /*
             * The public safety answering point (PSAP) organization that answers 911 calls and dispatches responders.
             */
            part callTakers : CallTaker[1..*];
            part dispatchers : Dispatcher[1..*];
            #OperationalPerformer part supervisor : ShiftSupervisor {
                doc /* The shift supervisor on duty. */
            }
        }
        #Organization part def PoliceDepartment {
            doc /* The law enforcement agency that fields police units. */
            part units : PoliceUnit[*];
        }
        #Organization part def FireDepartment {
            doc /* The fire and rescue agency that fields fire units. */
            part units : FireUnit[*];
        }
        #Organization part def EmergencyMedicalService {
            doc /* The ambulance and emergency medical agency that fields EMS units. */
            part units : EmsUnit[*];
        }
        part def EmergencyResponseOperations {
            doc /*
             * The operational context: the performers that take part in handling a 911 emergency and the resource flows between them.
             */
            #OperationalPerformer part caller : Caller {
                doc /* The caller in this scenario. */
            }
            #OperationalPerformer part callTaker : CallTaker {
                doc /* The call-taker handling the call in this scenario. */
            }
            #OperationalPerformer part dispatcher : Dispatcher {
                doc /* The dispatcher managing the incident in this scenario. */
            }
            #OperationalPerformer part supervisor : ShiftSupervisor {
                doc /* The shift supervisor on duty. */
            }
            #OperationalPerformer part policeUnit : PoliceUnit {
                doc /* The police unit sent to the incident. */
            }
            #OperationalPerformer part fireUnit : FireUnit {
                doc /* The fire unit sent to the incident. */
            }
            #OperationalPerformer part emsUnit : EmsUnit {
                doc /* The EMS unit sent to the incident. */
            }
            #OperationalPerformer part neighborCenter : NeighboringDispatchCenter {
                doc /* The neighboring dispatch center asked for mutual aid. */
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
                doc /* Dispatch order sent to a police unit. */
            }
            #OperationalExchange flow dispatchOrderToFire of Model::Data::DispatchOrder from dispatcher to fireUnit {
                doc /* Dispatch order sent to a fire unit. */
            }
            #OperationalExchange flow dispatchOrderToEms of Model::Data::DispatchOrder from dispatcher to emsUnit {
                doc /* Dispatch order sent to an EMS unit. */
            }
            #OperationalExchange flow emergencyCallFlow of Model::Data::EmergencyCall from caller to callTaker {
                doc /* The 911 call from the caller to the call-taker. */
            }
            #OperationalExchange flow incidentHandoff of Model::Data::IncidentRecord from callTaker to dispatcher {
                doc /* Incident record passed from the call-taker to the dispatcher. */
            }
            #OperationalExchange flow policeStatusFlow of Model::Data::UnitStatus from policeUnit to dispatcher {
                doc /* Status and position reports from a police unit. */
            }
            #OperationalExchange flow fireStatusFlow of Model::Data::UnitStatus from fireUnit to dispatcher {
                doc /* Status and position reports from a fire unit. */
            }
            #OperationalExchange flow emsStatusFlow of Model::Data::UnitStatus from emsUnit to dispatcher {
                doc /* Status and position reports from an EMS unit. */
            }
            #OperationalExchange flow mutualAidFlow of Model::Data::IncidentRecord from supervisor to neighborCenter {
                doc /* Incident data sent to a neighboring dispatch center with a mutual-aid request. */
            }
        }
        #OperationalActivity action def HandleEmergency {
            doc /*
             * End-to-end operational activity from receiving a 911 call to closing the incident.
             */
            #OperationalActivity action ReceiveCall {
                doc /* Answer the incoming 911 call and establish contact with the caller. */
            }
            first start then ReceiveCall;
            #OperationalActivity action ElicitIncidentInfo {
                doc /*
                 * Interview the caller to determine the nature of the emergency, hazards and number of people involved.
                 */
            }
            first ReceiveCall then ElicitIncidentInfo;
            #OperationalActivity action LocateIncident {
                doc /*
                 * Determine and verify the incident location from the caller and network-supplied location data.
                 */
            }
            first ElicitIncidentInfo then LocateIncident;
            #OperationalActivity action ClassifyAndPrioritize {
                doc /* Classify the incident by type and assign a response priority. */
            }
            first LocateIncident then ClassifyAndPrioritize;
            #OperationalActivity action SelectResponders {
                doc /*
                 * Select the closest suitable available responder units for the incident type and location.
                 */
            }
            first ClassifyAndPrioritize then SelectResponders;
            decide unitsAvailable;
            first SelectResponders then unitsAvailable;
            #OperationalActivity action RequestMutualAid {
                doc /*
                 * Ask a neighboring dispatch center for responder units when local units are insufficient.
                 */
            }
            first unitsAvailable if not sufficientLocalUnits then RequestMutualAid;
            merge unitsCommitted;
            first RequestMutualAid then unitsCommitted;
            first unitsAvailable if sufficientLocalUnits then unitsCommitted;
            #OperationalActivity action DispatchResponders {
                doc /* Issue dispatch orders to the selected responder units. */
            }
            first unitsCommitted then DispatchResponders;
            #OperationalActivity action MonitorIncident {
                doc /*
                 * Track unit status and incident progress, relay new information to units, and escalate when needed.
                 */
            }
            first DispatchResponders then MonitorIncident;
            #OperationalActivity action CloseIncident {
                doc /* Record the disposition, release units and archive the incident record. */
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
            doc /*
             * The emergency dispatch system of systems: everything the dispatch center operates to take 911 calls and send responders.
             */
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
            doc /*
             * Next Generation 911 call gateway: terminates voice, text and data calls from the emergency services network and routes them to operators.
             */
        }
        #System part def OperatorConsole {
            doc /*
             * Workstation used by call-takers and dispatchers: call controls, incident forms and map display.
             */
        }
        #System part def ComputerAidedDispatch {
            ref item cadExchange : Model::Standards::NenaCadDataExchange;
            ref item incidentMessages : Model::Standards::Ieee1512Emergency;
            doc /*
             * Computer-aided dispatch (CAD) core: incident records, unit recommendation, dispatch orders and status management.
             */
        }
        #System part def LocationService {
            doc /*
             * Retrieves and validates caller location from carrier and device data and geocodes addresses.
             */
        }
        #System part def GisMapService {
            doc /*
             * Geographic information service providing maps, response zone boundaries and routing data.
             */
        }
        #System part def UnitTrackingSystem {
            doc /*
             * Automatic vehicle location service that tracks the position and availability of responder units.
             */
        }
        #System part def RadioSystem {
            ref item p25Radio : Model::Standards::Apco25;
            doc /*
             * Land mobile radio system for voice communication between dispatchers and field units.
             */
        }
        #System part def MobileDataTerminal {
            doc /*
             * Vehicle-mounted terminal that receives dispatch orders and sends unit status.
             */
        }
        #System part def RecordsManagementSystem {
            doc /* Long-term store of incident records, call recordings and audit logs. */
        }
        #SystemFunction action def AnswerAndRouteCall {
            doc /* Terminate the 911 call and route it to the next available call-taker. */
        }
        #SystemFunction action def PresentCallerData {
            doc /*
             * Display caller identity, number and call context to the call-taker and capture the interview into the incident form.
             */
        }
        #SystemFunction action def DetermineCallerLocation {
            doc /*
             * Obtain and validate the caller location from carrier and device data and geocode it to a response address.
             */
        }
        #SystemFunction action def ManageIncidentRecord {
            doc /*
             * Create, classify, prioritize and update the incident record and enforce its status life cycle.
             */
        }
        #SystemFunction action def RecommendUnits {
            doc /*
             * Rank available units by proximity, capability and workload and propose a response plan.
             */
        }
        #SystemFunction action def TransmitDispatchOrder {
            doc /* Send a dispatch order to a unit by data terminal and radio. */
        }
        #SystemFunction action def TrackUnits {
            doc /*
             * Collect unit position and status reports and present them to the dispatcher.
             */
        }
        #SystemFunction action def ProvideMapDisplay {
            doc /* Render incident, unit and response-zone data on a map. */
        }
        #SystemFunction action def ProvideVoiceRadio {
            doc /* Carry voice communication between dispatchers and field units. */
        }
        #SystemFunction action def ArchiveRecords {
            doc /*
             * Store call recordings, incident records and audit logs for retention and review.
             */
        }
        #SystemFunction action def ExchangeWithNeighborCenter {
            doc /*
             * Transfer calls and incident data to a neighboring dispatch center for mutual aid.
             */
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
            doc /*
             * An inbound 911 voice or text call, including caller number and network-supplied location.
             */
            attribute callerNumber : String;
            attribute receivedAt : String;
        }
        item def IncidentRecord {
            doc /*
             * The structured record of an incident: location, nature, priority and status through its life cycle.
             */
            attribute incidentId : String;
            attribute nature : String;
            attribute priority : Integer;
            attribute status : String;
        }
        item def DispatchOrder {
            doc /* An instruction to a responder unit to proceed to an incident. */
            attribute unitId : String;
            attribute incidentId : String;
        }
        item def UnitStatus {
            doc /*
             * A responder unit status report: availability, position and progress toward an incident.
             */
            attribute unitId : String;
            attribute 'state' : String;
        }
        item def LocationFix {
            doc /* A geographic position with an uncertainty estimate. */
            attribute latitude : Real;
            attribute longitude : Real;
            attribute uncertaintyMeters : Real;
        }
    }
    package Standards {
        #Standard item def NenaI3 {
            doc /*
             * NENA-STA-010 i3 standard for Next Generation 911 call delivery and interfaces.
             */
        }
        #Standard item def NenaCadDataExchange {
            doc /*
             * NENA Standard for NG9-1-1 Additional Data and CAD-to-CAD incident data exchange.
             */
        }
        #Standard item def Ieee1512Emergency {
            doc /* IEEE 1512 family of standards for incident management message sets. */
        }
        #Standard item def Apco25 {
            doc /*
             * APCO Project 25 (TIA-102) standards for interoperable public safety land mobile radio.
             */
        }
        #Standard item def IetfSip {
            doc /* IETF RFC 3261 Session Initiation Protocol, used for call signaling. */
        }
    }
}

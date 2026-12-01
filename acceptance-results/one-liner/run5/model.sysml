package Model {
    private import DoDAF::*;
    package EmergencyDispatch {
        @ArchitectureDescription { purpose = "Describe the operational concept, capabilities, organizations, systems and data of a regional 911 emergency dispatch enterprise so that stakeholders can agree on scope, interfaces and acquisition priorities."; scope = "From a caller dialing 911 to the closure of the incident record, for police, fire and emergency medical response in one county; excludes hospital internal operations and long-term records archiving."; viewpointName = "Emergency Dispatch Enterprise Architecture"; dateCreated = "2026-12-01"; dateModified = "2026-12-01"; }
        doc /*
         * DoDAF 2.02 architecture description of a regional emergency dispatch system that answers 911 calls, creates incidents and sends police, fire and emergency medical responders to them.
         */
        package Data {
            private import ScalarValues::String;
            private import ScalarValues::Integer;
            private import ScalarValues::Real;
            doc /*
             * Logical data model: the information exchanged between performers and systems (DIV-2).
             */
            item def EmergencyCall {
                doc /* A 911 voice, text or data call as received at the call center. */
                attribute callerNumber : String {
                    doc /* Calling telephone number or device identifier. */
                }
                attribute receivedAt : String {
                    doc /* Time the call was answered, ISO 8601. */
                }
                attribute callMedium : String {
                    doc /* Voice, text-to-911 or telematics data. */
                }
            }
            item def IncidentRecord {
                doc /* The authoritative record of an incident from creation to closure. */
                attribute incidentId : String {
                    doc /* Unique incident number. */
                }
                attribute incidentType : String {
                    doc /* Nature code, for example structure fire, cardiac arrest or burglary. */
                }
                attribute priority : Integer {
                    doc /* Response priority, 1 (life threatening) to 5 (routine). */
                }
                attribute location : String {
                    doc /* Verified incident address or coordinates. */
                }
                attribute status : String {
                    doc /* Open, dispatched, on scene or closed. */
                }
            }
            item def DispatchOrder {
                doc /* An instruction assigning a responder unit to an incident. */
                attribute unitId : String {
                    doc /* Identifier of the responder unit assigned. */
                }
                attribute incidentId : String {
                    doc /* Incident the unit is sent to. */
                }
                attribute destination : String {
                    doc /* Address or coordinates of the response destination. */
                }
            }
            item def UnitStatus {
                doc /* Availability, position and activity state reported by a responder unit. */
                attribute unitId : String {
                    doc /* Reporting unit. */
                }
                attribute 'state' : String {
                    doc /* Available, en route, on scene, transporting or out of service. */
                }
                attribute latitude : Real {
                    doc /* Latitude in decimal degrees. */
                }
                attribute longitude : Real {
                    doc /* Longitude in decimal degrees. */
                }
            }
            item def LocationFix {
                doc /*
                 * Caller location from the telephone network or device (civic address or coordinates with uncertainty).
                 */
                attribute civicAddress : String {
                    doc /* Street address when available. */
                }
                attribute uncertaintyMeters : Real {
                    doc /* Radius of uncertainty of the fix in meters. */
                }
            }
            item def IncidentUpdate {
                doc /*
                 * Field observations and status changes relayed by responders during an incident.
                 */
                attribute narrative : String {
                    doc /* Free-text observation from the field. */
                }
            }
            item def ResourceRequest {
                doc /*
                 * Request for additional or specialist resources, including mutual aid, for an incident.
                 */
                attribute resourceType : String {
                    doc /* Kind of resource requested, such as ladder truck or hazmat team. */
                }
                attribute quantity : Integer {
                    doc /* Number of units requested. */
                }
            }
        }
        package Capabilities {
            doc /* Capability taxonomy of the emergency dispatch enterprise. */
            #Capability part def EmergencyResponseCapability {
                @Vision { text = "Every person who dials 911 reaches a trained call taker within seconds and receives the appropriate police, fire or medical help as fast as possible."; }
                doc /*
                 * Ability to receive a request for emergency help from the public and deliver the right responders to the right place within the time the situation demands.
                 */
            }
            #Capability part def CallHandlingCapability :> EmergencyResponseCapability {
                @Vision { text = "Ninety-five percent of 911 calls are answered within 15 seconds and the caller location is known before the call taker speaks."; }
                doc /*
                 * Ability to answer 911 voice, text and data calls, identify the caller and locate the emergency.
                 */
            }
            #Capability part def IncidentManagementCapability :> EmergencyResponseCapability {
                @Vision { text = "One shared, current incident record serves call takers, dispatchers and responders from first call to closure."; }
                doc /*
                 * Ability to create, classify, prioritize, track and close incident records.
                 */
            }
            #Capability part def ResourceDispatchCapability :> EmergencyResponseCapability {
                @Vision { text = "The nearest available qualified unit is recommended automatically and dispatched within 60 seconds of incident creation for priority 1 events."; }
                doc /*
                 * Ability to select the closest suitable responder units and assign them to incidents, including mutual aid.
                 */
            }
            #Capability part def FieldCommunicationCapability :> EmergencyResponseCapability {
                @Vision { text = "Responders and dispatchers stay in contact across the whole county and every unit's status and position is visible to the dispatcher."; }
                doc /*
                 * Ability to exchange voice and data between dispatchers and responders in the field and to track unit status and position.
                 */
            }
            #Capability part def ContinuityOfOperationsCapability :> EmergencyResponseCapability {
                @Vision { text = "Loss of any single system or site never interrupts call answering or dispatching for more than 30 seconds."; }
                doc /*
                 * Ability to keep taking calls and dispatching when a system, site or network link fails.
                 */
            }
        }
        package Operational {
            private import Model::EmergencyDispatch::Data::EmergencyCall;
            private import Model::EmergencyDispatch::Data::IncidentRecord;
            private import Model::EmergencyDispatch::Data::DispatchOrder;
            private import Model::EmergencyDispatch::Data::UnitStatus;
            private import Model::EmergencyDispatch::Data::IncidentUpdate;
            private import Model::EmergencyDispatch::Data::ResourceRequest;
            private import ScalarValues::Integer;
            doc /*
             * Operational view elements: performers, organizations, activities and exchanges.
             */
            part def Caller {
                doc /*
                 * A member of the public, or an automated alarm or vehicle telematics source, that reports an emergency to 911.
                 */
            }
            part def CallTaker {
                doc /*
                 * Emergency communications officer who answers 911 calls, interviews the caller and enters the incident details.
                 */
            }
            part def Dispatcher {
                doc /*
                 * Emergency communications officer who assigns responder units to incidents and supports them by radio.
                 */
            }
            part def ShiftSupervisor {
                doc /*
                 * Floor supervisor who manages call center staffing, escalates large incidents and approves mutual aid.
                 */
            }
            part def PoliceUnit {
                doc /* Patrol officers in a vehicle who respond to law enforcement incidents. */
            }
            part def FireUnit {
                doc /*
                 * Fire apparatus and crew that respond to fires, rescues and hazardous conditions.
                 */
            }
            part def EmsUnit {
                doc /* Ambulance and paramedic crew that treat and transport patients. */
            }
            part def ReceivingHospital {
                doc /*
                 * Hospital emergency department that receives transported patients and is notified of their arrival.
                 */
            }
            part def DispatchEnterprise {
                doc /*
                 * Operational context: the performers that take part in answering a 911 call and the exchanges between them.
                 */
                #OperationalPerformer part caller : Caller {
                    doc /* Person or device reporting the emergency. */
                }
                #OperationalPerformer part callTaker : CallTaker {
                    doc /* Answers and interviews callers and creates incidents. */
                }
                #OperationalPerformer part dispatcher : Dispatcher {
                    doc /* Assigns and supports responder units. */
                }
                #OperationalPerformer part supervisor : ShiftSupervisor {
                    doc /* Oversees the floor and approves mutual aid. */
                }
                #OperationalPerformer part policeUnit : PoliceUnit[1..*] {
                    doc /* Police patrol responders. */
                }
                #OperationalPerformer part fireUnit : FireUnit[1..*] {
                    doc /* Fire and rescue responders. */
                }
                #OperationalPerformer part emsUnit : EmsUnit[1..*] {
                    doc /* Emergency medical responders. */
                }
                #OperationalPerformer part hospital : ReceivingHospital {
                    doc /* Receives transported patients. */
                }
                #OperationalExchange flow reportEmergency of EmergencyCall from caller to callTaker {
                    doc /*
                     * The caller reports an emergency to the call taker by voice, text or data.
                     */
                }
                #OperationalExchange flow passIncident of IncidentRecord from callTaker to dispatcher {
                    doc /* The call taker releases the classified incident to the dispatcher. */
                }
                #OperationalExchange flow dispatchPolice of DispatchOrder from dispatcher to policeUnit {
                    doc /* The dispatcher assigns a police unit to the incident. */
                }
                #OperationalExchange flow dispatchFire of DispatchOrder from dispatcher to fireUnit {
                    doc /* The dispatcher assigns a fire unit to the incident. */
                }
                #OperationalExchange flow dispatchEms of DispatchOrder from dispatcher to emsUnit {
                    doc /* The dispatcher assigns an ambulance to the incident. */
                }
                #OperationalExchange flow policeStatus of UnitStatus from policeUnit to dispatcher {
                    doc /* Police units report status and position to the dispatcher. */
                }
                #OperationalExchange flow fireStatus of UnitStatus from fireUnit to dispatcher {
                    doc /* Fire units report status and position to the dispatcher. */
                }
                #OperationalExchange flow emsStatus of UnitStatus from emsUnit to dispatcher {
                    doc /* Ambulances report status and position to the dispatcher. */
                }
                #OperationalExchange flow fieldReport of IncidentUpdate from fireUnit to dispatcher {
                    doc /*
                     * The incident commander relays scene observations and status changes to the dispatcher.
                     */
                }
                #OperationalExchange flow escalateRequest of ResourceRequest from dispatcher to supervisor {
                    doc /*
                     * The dispatcher asks the supervisor to approve additional resources or mutual aid.
                     */
                }
                #OperationalExchange flow patientHandoff of IncidentUpdate from emsUnit to hospital {
                    doc /*
                     * The ambulance crew notifies the hospital of the patient condition and arrival time.
                     */
                }
                message mCall of EmergencyCall from caller to callTaker;
                then message mIncident of IncidentRecord from callTaker to dispatcher;
                then message mDispatchFire of DispatchOrder from dispatcher to fireUnit;
                then message mDispatchEms of DispatchOrder from dispatcher to emsUnit;
                then message mFireStatus of UnitStatus from fireUnit to dispatcher;
                then message mEscalate of ResourceRequest from dispatcher to supervisor;
                then message mHandoff of IncidentUpdate from emsUnit to hospital;
            }
            part def CountyEmergencyServices {
                doc /*
                 * The county government body that governs emergency communications and the responder agencies.
                 */
            }
            part def CommunicationsCenterOrg {
                doc /*
                 * Public safety answering point organization that staffs call takers, dispatchers and supervisors around the clock.
                 */
            }
            part def SheriffsOfficeOrg {
                doc /* Law enforcement agency that operates patrol units. */
            }
            part def FireDepartmentOrg {
                doc /* Fire and rescue agency that operates fire stations and apparatus. */
            }
            part def EmsAgencyOrg {
                doc /*
                 * Emergency medical services agency that operates ambulances and paramedic crews.
                 */
            }
            #Organization part countyServices : CountyEmergencyServices {
                doc /*
                 * County Emergency Services: governing organization that owns the 911 program and coordinates the agencies below.
                 */
                #Organization part communicationsCenter : CommunicationsCenterOrg {
                    doc /*
                     * Emergency Communications Center: the 911 answering point; its call takers, dispatchers and supervisors perform the call handling and dispatch activities.
                     */
                }
                #Organization part sheriffsOffice : SheriffsOfficeOrg {
                    doc /*
                     * Sheriff's Office: provides patrol units that respond to law enforcement incidents.
                     */
                }
                #Organization part fireDepartment : FireDepartmentOrg {
                    doc /*
                     * Fire Department: provides fire suppression, rescue and hazardous materials response.
                     */
                }
                #Organization part emsAgency : EmsAgencyOrg {
                    doc /* EMS Agency: provides ambulance transport and advanced life support. */
                }
            }
            #OperationalActivity action handleEmergency {
                doc /*
                 * Handle an emergency: from answering a 911 call to closing the incident, dispatching the right responders in between.
                 */
                attribute priority : Integer {
                    doc /*
                     * Response priority assigned during classification, 1 (life threatening) to 5 (routine).
                     */
                }
                #OperationalActivity action answerCall {
                    doc /* Answer the incoming 911 call and establish contact with the caller. */
                }
                first start then answerCall;
                #OperationalActivity action locateCaller {
                    doc /* Determine and verify the location of the caller and of the emergency. */
                }
                first answerCall then locateCaller;
                #OperationalActivity action interviewCaller {
                    doc /*
                     * Question the caller to establish the nature of the emergency and hazards, and give pre-arrival instructions.
                     */
                }
                first locateCaller then interviewCaller;
                #OperationalActivity action createIncident {
                    doc /* Create the incident record from the call, caller location and interview. */
                }
                first interviewCaller then createIncident;
                #OperationalActivity action classifyIncident {
                    doc /* Classify the incident by type and assign its response priority. */
                }
                first createIncident then classifyIncident;
                decide triage;
                first classifyIncident then triage;
                #OperationalActivity action recommendUnits {
                    doc /*
                     * Recommend the closest available units with the right capability for each discipline.
                     */
                }
                first triage if priority <= 4 then recommendUnits;
                #OperationalActivity action dispatchUnits {
                    doc /*
                     * Assign the selected police, fire and EMS units to the incident and notify them.
                     */
                }
                first recommendUnits then dispatchUnits;
                #OperationalActivity action referNonEmergency {
                    doc /*
                     * Refer a non-emergency request to the appropriate non-emergency service or agency.
                     */
                }
                first triage if priority > 4 then referNonEmergency;
                #OperationalActivity action monitorResponse {
                    doc /*
                     * Track unit status and position, relay information and request more resources until the scene is controlled.
                     */
                }
                first dispatchUnits then monitorResponse;
                merge closeMerge;
                first referNonEmergency then closeMerge;
                first monitorResponse then closeMerge;
                #OperationalActivity action closeIncident {
                    doc /* Release the units, record the disposition and close the incident record. */
                }
                first closeIncident then done;
                first closeMerge then closeIncident;
            }
        }
        package Systems {
            private import Model::EmergencyDispatch::Data::EmergencyCall;
            private import Model::EmergencyDispatch::Data::LocationFix;
            private import Model::EmergencyDispatch::Data::DispatchOrder;
            private import Model::EmergencyDispatch::Data::UnitStatus;
            private import Model::EmergencyDispatch::Data::IncidentRecord;
            private import Model::EmergencyDispatch::Operational::handleEmergency::answerCall;
            private import Model::EmergencyDispatch::Operational::handleEmergency::referNonEmergency;
            private import Model::EmergencyDispatch::Operational::handleEmergency::locateCaller;
            private import Model::EmergencyDispatch::Operational::handleEmergency::interviewCaller;
            private import Model::EmergencyDispatch::Operational::handleEmergency::createIncident;
            private import Model::EmergencyDispatch::Operational::handleEmergency::classifyIncident;
            private import Model::EmergencyDispatch::Operational::handleEmergency::recommendUnits;
            private import Model::EmergencyDispatch::Operational::handleEmergency::dispatchUnits;
            private import Model::EmergencyDispatch::Operational::handleEmergency::monitorResponse;
            private import Model::EmergencyDispatch::Operational::handleEmergency::closeIncident;
            private import Model::EmergencyDispatch::Operational::handleEmergency;
            private import Model::EmergencyDispatch::Standards::TechnicalStandard;
            private import Model::EmergencyDispatch::Requirements::CallAnswerTime;
            private import Model::EmergencyDispatch::Requirements::CallerLocationDisplay;
            private import Model::EmergencyDispatch::Requirements::IncidentIdentification;
            private import Model::EmergencyDispatch::Requirements::UnitRecommendation;
            private import Model::EmergencyDispatch::Requirements::PositionLatency;
            private import Model::EmergencyDispatch::Requirements::CallAnsweringAvailability;
            private import Model::EmergencyDispatch::Requirements::RadioCoverage;
            private import Model::EmergencyDispatch::Requirements::RecordRetention;
            private import Model::EmergencyDispatch::Requirements::DispatchOrderDisplay;
            private import Model::EmergencyDispatch::Standards::NenaI3;
            private import Model::EmergencyDispatch::Standards::P25Radio;
            private import Model::EmergencyDispatch::Standards::OasisEdxl;
            doc /* Systems view elements: systems, functions and interfaces. */
            part def CallAnsweringSystem {
                doc /*
                 * Next-generation 911 call handling equipment: terminates 911 voice and text sessions from the emergency services IP network, distributes calls to call takers and transfers calls.
                 */
                #SystemFunction action receiveCall {
                    doc /*
                     * Terminate an incoming 911 voice, text or data session and present it to an available call taker.
                     */
                }
                #SystemFunction action transferCall {
                    doc /*
                     * Transfer or conference a call to another agency or to the non-emergency line.
                     */
                }
            }
            part def LocationService {
                doc /*
                 * Provides caller location from the location information server and geocodes it against the county street and address map.
                 */
                #SystemFunction action provideCallerLocation {
                    doc /* Retrieve the caller location, geocode it and display it on the map. */
                }
            }
            part def ComputerAidedDispatch {
                doc /*
                 * Computer-aided dispatch system: incident entry, prioritization, unit recommendation, dispatch and status tracking.
                 */
                #SystemFunction action captureCallDetails {
                    doc /* Provide scripted call-taking forms and capture the caller's answers. */
                }
                #SystemFunction action registerIncident {
                    doc /*
                     * Create a uniquely numbered incident record and link the call and location to it.
                     */
                }
                first captureCallDetails then registerIncident;
                #SystemFunction action assignPriority {
                    doc /*
                     * Derive incident type and response priority from the interview determinants.
                     */
                }
                first registerIncident then assignPriority;
                #SystemFunction action recommendResources {
                    doc /*
                     * Recommend the closest available qualified units using response plans, unit status and positions.
                     */
                }
                first assignPriority then recommendResources;
                #SystemFunction action issueDispatchOrder {
                    doc /*
                     * Assign units to the incident and transmit dispatch orders to terminals and station alerting.
                     */
                }
                first recommendResources then issueDispatchOrder;
                #SystemFunction action trackUnits {
                    doc /* Maintain unit status and position and the incident event log. */
                }
                first issueDispatchOrder then trackUnits;
                #SystemFunction action closeIncidentRecord {
                    doc /* Record the disposition, release the units and close the incident record. */
                }
                first trackUnits then closeIncidentRecord;
                #SystemFunction action manageEmergencyResponse {
                    doc /*
                     * Coordinate the end-to-end emergency response workflow across the system functions.
                     */
                }
            }
            part def RadioSystem {
                doc /*
                 * Land mobile radio network and dispatcher consoles for voice between dispatchers and field units.
                 */
                #SystemFunction action relayVoice {
                    doc /*
                     * Carry push-to-talk voice between dispatcher consoles and field radios and record it.
                     */
                }
            }
            part def MobileDataTerminal {
                doc /*
                 * Ruggedized in-vehicle computer that shows dispatch orders and lets crews update status and notes.
                 */
                #SystemFunction action displayDispatchOrder {
                    doc /*
                     * Show the dispatch order, address and map to the crew and let them acknowledge it.
                     */
                }
            }
            part def VehicleLocationSystem {
                doc /*
                 * Automatic vehicle location service that collects GPS positions from responder vehicles.
                 */
                #SystemFunction action reportPosition {
                    doc /* Collect vehicle GPS positions and forward them to the dispatch system. */
                }
            }
            part def IncidentRecordsSystem {
                doc /*
                 * Long-term repository of closed incident records, call audio and event logs, used for reporting and legal retention.
                 */
                #SystemFunction action archiveIncident {
                    doc /*
                     * Store the closed incident, call audio and event log for the retention period.
                     */
                }
            }
            part def DispatchSystemSuite {
                doc /*
                 * The systems that make up the emergency dispatch capability and their interconnections.
                 */
                #System part callAnswering : CallAnsweringSystem {
                    doc /* Call handling equipment at the communications center. */
                }
                #System part locationService : LocationService {
                    doc /* Caller location and geocoding service. */
                }
                #System part cad : ComputerAidedDispatch {
                    doc /* Computer-aided dispatch: the system of record for live incidents. */
                }
                #System part radio : RadioSystem {
                    doc /* Radio voice network and consoles. */
                }
                #System part mdt : MobileDataTerminal[1..*] {
                    doc /* In-vehicle terminals, one per responder vehicle. */
                }
                #System part avl : VehicleLocationSystem {
                    doc /* Vehicle position collection service. */
                }
                #System part records : IncidentRecordsSystem {
                    doc /* Closed-incident repository. */
                }
                connect callAnswering to cad;
                connect locationService to cad;
                connect callAnswering to locationService;
                connect cad to radio;
                connect cad to mdt;
                connect avl to cad;
                connect cad to records;
                flow callData of EmergencyCall from callAnswering to cad {
                    doc /*
                     * Call details and call state delivered to the dispatch system when a call is answered.
                     */
                }
                flow callerLocation of LocationFix from locationService to cad {
                    doc /* Caller location fix delivered to the dispatch system. */
                }
                flow orderToVehicle of DispatchOrder from cad to mdt {
                    doc /* Dispatch orders sent to the in-vehicle terminal. */
                }
                flow statusFromVehicle of UnitStatus from mdt to cad {
                    doc /* Status changes keyed in by the crew. */
                }
                flow positionReport of UnitStatus from avl to cad {
                    doc /* Vehicle positions updated every few seconds. */
                }
                flow incidentArchive of IncidentRecord from cad to records {
                    doc /* Closed incident records sent for retention. */
                }
                ref item nenaI3 : NenaI3 {
                    doc /*
                     * NENA-STA-010 Detailed Functional and Interface Standards for the NENA i3 Solution: governs the call answering equipment, the emergency services IP network and location delivery.
                     */
                }
                ref item p25Radio : P25Radio {
                    doc /*
                     * APCO Project 25 / TIA-102 digital land mobile radio interoperability standards: govern the radio system and field radios.
                     */
                }
                ref item oasisEdxl : OasisEdxl {
                    doc /*
                     * OASIS Emergency Data Exchange Language Distribution Element (EDXL-DE) and Common Alerting Protocol: format for exchanging incident and resource data with neighboring agencies and mutual aid partners.
                     */
                }
                satisfy CallAnswerTime by callAnswering;
                satisfy CallerLocationDisplay by locationService;
                satisfy IncidentIdentification by cad;
                satisfy UnitRecommendation by cad;
                satisfy PositionLatency by avl;
                satisfy CallAnsweringAvailability by callAnswering;
                satisfy RadioCoverage by radio;
                satisfy RecordRetention by records;
                satisfy DispatchOrderDisplay by mdt;
                message mCallData of EmergencyCall from callAnswering to cad;
                then message mLocation of LocationFix from locationService to cad;
                then message mOrder of DispatchOrder from cad to mdt;
                then message mStatus of UnitStatus from mdt to cad;
                then message mArchive of IncidentRecord from cad to records;
            }
            allocate CallAnsweringSystem.receiveCall to answerCall;
            allocate CallAnsweringSystem.transferCall to referNonEmergency;
            allocate LocationService.provideCallerLocation to locateCaller;
            allocate ComputerAidedDispatch.captureCallDetails to interviewCaller;
            allocate ComputerAidedDispatch.registerIncident to createIncident;
            allocate ComputerAidedDispatch.assignPriority to classifyIncident;
            allocate ComputerAidedDispatch.recommendResources to recommendUnits;
            allocate ComputerAidedDispatch.issueDispatchOrder to dispatchUnits;
            allocate ComputerAidedDispatch.trackUnits to monitorResponse;
            allocate ComputerAidedDispatch.closeIncidentRecord to closeIncident;
            allocate ComputerAidedDispatch.manageEmergencyResponse to handleEmergency;
            allocate RadioSystem.relayVoice to monitorResponse;
            allocate MobileDataTerminal.displayDispatchOrder to dispatchUnits;
            allocate VehicleLocationSystem.reportPosition to monitorResponse;
            allocate IncidentRecordsSystem.archiveIncident to closeIncident;
        }
        package Standards {
            doc /* Technical standards that govern the systems. */
            item def TechnicalStandard {
                doc /*
                 * A published technical standard or specification that constrains one or more systems.
                 */
            }
            #Standard item def NenaI3 {
                attribute id = "NENA-STA-010";
                doc /*
                 * NENA-STA-010 Detailed Functional and Interface Standards for the NENA i3 Solution: governs call answering equipment, the emergency services IP network and location delivery.
                 */
            }
            #Standard item def P25Radio {
                attribute id = "TIA-102 (APCO P25)";
                doc /*
                 * APCO Project 25 (TIA-102) digital land mobile radio interoperability standards: govern the radio system and field radios.
                 */
            }
            #Standard item def OasisEdxl {
                attribute id = "OASIS EDXL-DE 2.0";
                doc /*
                 * OASIS Emergency Data Exchange Language Distribution Element (EDXL-DE): format for exchanging incident and resource data with neighboring agencies and mutual aid partners.
                 */
            }
        }
        package Requirements {
            doc /* System requirements and their satisfaction. */
            requirement <'SYS-001'> CallAnswerTime {
                doc /*
                 * The call answering system shall present 95 percent of incoming 911 calls to a call taker within 15 seconds and 99 percent within 20 seconds during the busy hour.
                 */
            }
            requirement <'SYS-002'> CallerLocationDisplay {
                doc /*
                 * The location service shall display the caller location and its uncertainty on the map within 5 seconds of the call being answered whenever the network supplies a location.
                 */
            }
            requirement <'SYS-003'> IncidentIdentification {
                doc /*
                 * The dispatch system shall assign every incident a unique incident number and time-stamp each event in its log to the second.
                 */
            }
            requirement <'SYS-004'> UnitRecommendation {
                doc /*
                 * The dispatch system shall recommend the closest available qualified units within 5 seconds of an incident being assigned a priority.
                 */
            }
            requirement <'SYS-005'> PositionLatency {
                doc /*
                 * The vehicle location system shall deliver each vehicle position to the dispatch system within 10 seconds of the position fix.
                 */
            }
            requirement <'SYS-006'> CallAnsweringAvailability {
                doc /*
                 * The call answering system shall be available at least 99.999 percent of the time, and a single equipment or site failure shall not interrupt call answering for more than 30 seconds.
                 */
            }
            requirement <'SYS-007'> RadioCoverage {
                doc /*
                 * The radio system shall provide portable-radio voice coverage over at least 97 percent of the county service area.
                 */
            }
            requirement <'SYS-008'> RecordRetention {
                doc /*
                 * The incident records system shall retain closed incident records, call audio and event logs for at least seven years and retrieve any record within 60 seconds.
                 */
            }
            requirement <'SYS-009'> DispatchOrderDisplay {
                doc /*
                 * The mobile data terminal shall display a dispatch order within 3 seconds of its issue and let the crew acknowledge it with one action.
                 */
            }
        }
    }
}

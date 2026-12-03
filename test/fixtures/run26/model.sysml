package Model {
    private import DoDAF::*;
    doc /*
     * DoDAF 2.02 architecture description of an emergency dispatch system that answers 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe the operational and system architecture of a 911 emergency dispatch capability so stakeholders can agree on how calls become dispatched responders."; scope = "Public safety answering point: 911 call intake, incident creation, responder selection and dispatch, and field status reporting. Excludes records management and billing."; viewpointName = "Emergency dispatch enterprise architecture"; dateCreated = "2026-12-02"; dateModified = "2026-12-02"; }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every person who calls 911 gets the right help quickly, wherever they are."; }
      doc /*
       * Overall capability to turn a request for help into responders at the scene.
       */
     }
     #Capability part def CallIntake :> EmergencyResponse {
      @Vision { text = "No 911 call goes unanswered and every caller is located."; }
      doc /*
       * Capability to answer 911 calls from any network and capture the caller's location and need.
       */
     }
     #Capability part def IncidentManagement :> EmergencyResponse {
      @Vision { text = "One shared, current picture of every active incident."; }
      doc /*
       * Capability to turn a call into an incident record and keep it current until closure.
       */
     }
     #Capability part def ResponderDispatch :> EmergencyResponse {
      @Vision { text = "The closest suitable unit is on its way within seconds of the call."; }
      doc /*
       * Capability to select, alert and send the nearest suitable responders to an incident.
       */
     }
     #Capability part def UnitStatusTracking :> ResponderDispatch {
      @Vision { text = "Dispatchers always know where every unit is and whether it is available."; }
      doc /* Capability to know where each responder unit is and what it is doing. */
     }
    }
    package Operations {
     private import Model::Data::CallerReport;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     private import Model::Data::EmergencyCall;
     #OperationalPerformer part def Caller {
      doc /* A member of the public who reports an emergency by calling 911. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Answers 911 calls, interviews the caller and records the incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /*
       * Selects and sends responder units to incidents and follows them to closure.
       */
     }
     #OperationalPerformer part def FieldResponder {
      doc /*
       * Police, fire or medical crew that travels to the incident and reports status.
       */
     }
     #OperationalPerformer part def Supervisor {
      doc /* Oversees the floor, escalates major incidents and approves mutual aid. */
     }
     #Organization part def Psap {
      doc /*
       * Public safety answering point: the center that answers 911 calls and dispatches responders.
       */
      part callTaker : CallTaker[1..*] {
       doc /* Call takers staffing the PSAP floor. */
      }
      part dispatcher : Dispatcher[1..*] {
       doc /* Dispatchers staffing the PSAP floor. */
      }
      part supervisor : Supervisor[1] {
       doc /* Shift supervisor. */
      }
     }
     #Organization part def ResponderAgency {
      doc /*
       * Police, fire and emergency medical services departments that supply field units.
       */
      part fieldResponder : FieldResponder[1..*] {
       doc /* Field crews employed by the agency. */
      }
     }
     part def EmergencyOperations {
      doc /*
       * The operational nodes of the emergency dispatch enterprise and how they interact.
       */
      part caller : Caller {
       doc /* The person reporting the emergency. */
      }
      part callTaker : CallTaker {
       doc /* The call taker handling the call. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher handling the incident. */
      }
      part responder : FieldResponder {
       doc /* The unit sent to the incident. */
      }
      part supervisor : Supervisor {
       doc /* The shift supervisor. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      connect supervisor to dispatcher;
      #OperationalExchange flow callReport of CallerReport from caller to callTaker {
       doc /* The caller describes the emergency and location to the call taker. */
      }
      #OperationalExchange flow incidentHandoff of IncidentRecord from callTaker to dispatcher {
       doc /* The call taker passes the new incident record to a dispatcher. */
      }
      #OperationalExchange flow dispatchOrders of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher orders a unit to the incident. */
      }
      #OperationalExchange flow statusReports of UnitStatus from responder to dispatcher {
       doc /* The unit reports en route, on scene and clear to the dispatcher. */
      }
      message callReportMsg of CallerReport from caller to callTaker;
      then message incidentHandoffMsg of IncidentRecord from callTaker to dispatcher;
      then message dispatchOrdersMsg of DispatchOrder from dispatcher to responder;
      then message statusReportsMsg of UnitStatus from responder to dispatcher;
     }
     #OperationalActivity action def HandleEmergency {
      doc /*
       * From a 911 call to a closed incident: answer, interview, record, dispatch, monitor and close.
       */
      action answerCall {
       doc /* Answer the 911 call and confirm the caller's location. */
      }
      first start then answerCall;
      action interviewCaller {
       doc /* Ask the caller what happened and who needs help. */
      }
      first answerCall then interviewCaller;
      action createIncident {
       doc /* Record the incident type, location and priority. */
      }
      first interviewCaller then createIncident;
      action selectUnit {
       doc /* Choose the nearest available unit that fits the incident. */
      }
      first createIncident then selectUnit;
      action dispatchUnit {
       doc /* Alert the chosen unit and send it to the incident. */
      }
      first selectUnit then dispatchUnit;
      action monitorResponse {
       doc /* Follow unit status until it is on scene and the incident is stable. */
      }
      first dispatchUnit then monitorResponse;
      action closeIncident {
       doc /* Close the incident record when the units clear. */
      }
      first closeIncident then done;
      first monitorResponse then closeIncident;
      flow of EmergencyCall from answerCall to interviewCaller;
      flow of CallerReport from interviewCaller to createIncident;
      flow of IncidentRecord from createIncident to selectUnit;
      flow of DispatchOrder from selectUnit to dispatchUnit;
      flow of UnitStatus from dispatchUnit to monitorResponse;
     }
    }
    package Systems {
     private import Model::Standards::NenaI3;
     private import Model::Standards::Apco25;
     private import Model::Standards::NenaCadDataExchange;
     private import Model::Standards::CapCommonAlerting;
     private import Model::Data::LocationFix;
     private import Model::Data::EmergencyCall;
     private import Model::Data::DispatchOrder;
     private import Model::Data::UnitStatus;
     private import Model::Data::IncidentRecord;
     private import Model::Operations::HandleEmergency::answerCall;
     private import Model::Operations::HandleEmergency::interviewCaller;
     private import Model::Operations::HandleEmergency::createIncident;
     private import Model::Operations::HandleEmergency::selectUnit;
     private import Model::Operations::HandleEmergency::dispatchUnit;
     private import Model::Operations::HandleEmergency::monitorResponse;
     private import Model::Operations::HandleEmergency::closeIncident;
     private import Model::Needs::AnswerWithinTenSeconds;
     private import Model::Needs::LocateWithinFiftyMeters;
     private import Model::Needs::DispatchWithinSixtySeconds;
     private import Model::Needs::RadioCoverage;
     private import Model::Needs::StatusRefreshRate;
     #System part def EmergencySystem {
      doc /* Common base of the systems used by the emergency dispatch enterprise. */
     }
     #System part def CallHandlingSystem :> EmergencySystem {
      doc /*
       * Receives 911 calls from the telephone networks and routes them to a call taker position.
       */
      ref item nena : NenaI3 {
       doc /* Standard that governs how calls are delivered to the system. */
      }
     }
     #System part def LocationService :> EmergencySystem {
      doc /* Finds the caller's position from the network and the address database. */
     }
     #System part def CadSystem :> EmergencySystem {
      doc /*
       * Computer-aided dispatch: keeps incident records, recommends units and issues dispatch orders.
       */
      ref item cadExchange : NenaCadDataExchange {
       doc /* Standard for sharing incident data with neighboring CAD systems. */
      }
      ref item alerting : CapCommonAlerting {
       doc /* Standard for alert messages to partner agencies. */
      }
     }
     #System part def RadioSystem :> EmergencySystem {
      doc /*
       * Public-safety radio network that carries voice and alerts between dispatchers and units.
       */
      ref item p25 : Apco25 {
       doc /* Radio interoperability standard the network follows. */
      }
     }
     #System part def MobileTerminal :> EmergencySystem {
      doc /*
       * In-vehicle terminal that shows dispatch orders and sends unit status and position.
       */
     }
     part def DispatchSystems {
      doc /*
       * The systems of the emergency dispatch enterprise and the interfaces between them.
       */
      part callHandling : CallHandlingSystem {
       doc /* The call handling system in service at the PSAP. */
      }
      part location : LocationService {
       doc /* The caller location service. */
      }
      part cad : CadSystem {
       doc /* The computer-aided dispatch system. */
      }
      part radio : RadioSystem {
       doc /* The radio network. */
      }
      part terminal : MobileTerminal {
       doc /* The in-vehicle terminals. */
      }
      connect callHandling to location;
      connect callHandling to cad;
      connect cad to radio;
      connect radio to terminal;
      connect cad to location;
      flow locationData of LocationFix from location to callHandling {
       doc /* Caller position returned to the call handling system. */
      }
      flow callData of EmergencyCall from callHandling to cad {
       doc /* Call details handed to dispatch to start an incident. */
      }
      flow dispatchAlerts of DispatchOrder from cad to radio {
       doc /* Dispatch orders sent for radio and data delivery. */
      }
      flow terminalOrders of DispatchOrder from radio to terminal {
       doc /* Dispatch orders delivered to the vehicle terminal. */
      }
      flow statusUplink of UnitStatus from terminal to radio {
       doc /* Unit status and position sent up from the vehicle. */
      }
      flow statusToCad of UnitStatus from radio to cad {
       doc /* Unit status relayed to dispatch. */
      }
      message locationDataMsg of LocationFix from location to callHandling;
      then message callDataMsg of EmergencyCall from callHandling to cad;
      then message dispatchAlertsMsg of DispatchOrder from cad to radio;
      then message terminalOrdersMsg of DispatchOrder from radio to terminal;
      then message statusUplinkMsg of UnitStatus from terminal to radio;
      then message statusToCadMsg of UnitStatus from radio to cad;
     }
     #SystemFunction action receiveCall {
      doc /* Accept an incoming 911 call and present it to a call taker. */
     }
     #SystemFunction action locateCaller {
      doc /*
       * Determine the caller's position from network data and the address database.
       */
     }
     #SystemFunction action recordIncident {
      doc /* Create and update the incident record from call data. */
     }
     #SystemFunction action recommendUnit {
      doc /* Rank available units by distance and suitability for the incident. */
     }
     #SystemFunction action issueOrder {
      doc /* Send a dispatch order to a unit by radio and data link. */
     }
     #SystemFunction action trackUnits {
      doc /* Collect unit status and position and show it to dispatchers. */
     }
     flow of EmergencyCall from receiveCall to locateCaller;
     flow of LocationFix from locateCaller to recordIncident;
     flow of IncidentRecord from recordIncident to recommendUnit;
     flow of DispatchOrder from recommendUnit to issueOrder;
     flow of UnitStatus from trackUnits to recommendUnit;
     #SystemFunction action reportStatus {
      doc /* Send the unit's status and position from the vehicle to dispatch. */
     }
     flow of UnitStatus from reportStatus to trackUnits;
     allocate receiveCall to CallHandlingSystem;
     allocate locateCaller to LocationService;
     allocate recordIncident to CadSystem;
     allocate recommendUnit to CadSystem;
     allocate issueOrder to RadioSystem;
     allocate trackUnits to CadSystem;
     allocate reportStatus to MobileTerminal;
     allocate receiveCall to answerCall;
     allocate locateCaller to answerCall;
     allocate receiveCall to interviewCaller;
     allocate recordIncident to createIncident;
     allocate recommendUnit to selectUnit;
     allocate issueOrder to dispatchUnit;
     allocate trackUnits to monitorResponse;
     allocate reportStatus to monitorResponse;
     allocate recordIncident to closeIncident;
     satisfy AnswerWithinTenSeconds by CallHandlingSystem;
     satisfy LocateWithinFiftyMeters by LocationService;
     satisfy DispatchWithinSixtySeconds by CadSystem;
     satisfy RadioCoverage by RadioSystem;
     satisfy StatusRefreshRate by MobileTerminal;
     #SystemFunction action relayStatus {
      doc /* Carry unit status from the vehicle over the radio network to dispatch. */
     }
     flow of EmergencyCall from receiveCall to recordIncident;
     flow of DispatchOrder from issueOrder to reportStatus;
     flow of UnitStatus from reportStatus to relayStatus;
     flow of UnitStatus from relayStatus to trackUnits;
     allocate relayStatus to RadioSystem;
     allocate relayStatus to monitorResponse;
    }
    package Standards {
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for next-generation 911 call delivery. */
      attribute id = "NENA-STA-010";
     }
     #Standard item def Apco25 {
      doc /* APCO Project 25 standard for public-safety land mobile radio. */
      attribute id = "TIA-102";
     }
     #Standard item def CapCommonAlerting {
      doc /*
       * Common Alerting Protocol for exchanging incident alerts between agencies.
       */
      attribute id = "OASIS-CAP-1.2";
     }
     #Standard item def NenaCadDataExchange {
      doc /* NENA standard for exchanging incident data between CAD systems. */
      attribute id = "NENA-STA-024";
     }
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     item def EmergencyCall {
      doc /* A 911 call with its caller number and location. */
      attribute callerNumber : String {
       doc /* Telephone number of the caller. */
      }
      attribute answerDelaySeconds : Integer {
       doc /* Seconds from ring to answer. */
      }
     }
     item def IncidentRecord {
      doc /* The record of an incident: type, location, priority and assigned units. */
      attribute incidentType : String {
       doc /* Kind of emergency, for example fire or medical. */
      }
      attribute priority : Integer {
       doc /* Priority from 1 (highest) to 5. */
      }
     }
     item def DispatchOrder {
      doc /* An order that sends a responder unit to an incident location. */
      attribute unitId : String {
       doc /* Identifier of the unit being sent. */
      }
     }
     item def UnitStatus {
      doc /* A responder unit's availability and position. */
      attribute availability : String {
       doc /* Availability, for example available, en route or on scene. */
      }
      attribute unitId : String {
       doc /* Identifier of the unit. */
      }
     }
     item def LocationFix {
      doc /* The position of a caller or unit as coordinates and a street address. */
      attribute address : String {
       doc /* Civic street address. */
      }
      attribute accuracyMeters : Integer {
       doc /* Horizontal accuracy of the fix in meters. */
      }
     }
     item def CallerReport {
      doc /* What the caller says: the nature of the emergency and who is involved. */
      attribute narrative : String {
       doc /* Free-text description of the emergency. */
      }
     }
    }
    package Needs {
     requirement <'REQ-001'> AnswerWithinTenSeconds {
      doc /*
       * The call handling system shall present 90 percent of 911 calls to a call taker within 10 seconds of arrival.
       */
     }
     requirement <'REQ-002'> LocateWithinFiftyMeters {
      doc /*
       * The location service shall return a caller position accurate to 50 meters for 80 percent of wireless calls.
       */
     }
     requirement <'REQ-003'> DispatchWithinSixtySeconds {
      doc /*
       * The CAD system shall recommend a unit within 5 seconds of incident creation so that a dispatch order is issued within 60 seconds of call answer for priority 1 incidents.
       */
     }
     requirement <'REQ-004'> RadioCoverage {
      doc /*
       * The radio system shall deliver a dispatch order to the unit within 3 seconds with 95 percent coverage of the service area.
       */
     }
     requirement <'REQ-005'> StatusRefreshRate {
      doc /*
       * The mobile terminal shall report unit position at least every 15 seconds while the unit is assigned to an incident.
       */
     }
    }
}

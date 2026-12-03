package Model {
    private import DoDAF::*;
    doc /*
     * Architecture description of an emergency dispatch system that answers 911 calls, creates incident records and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how 911 calls are answered, incidents recorded and responders dispatched, so that stakeholders can agree on needs and system design."; scope = "Public safety answering point, dispatch centre and field responders for one county, from call arrival to responder on scene."; viewpointName = "Operational and systems viewpoints for emergency dispatch"; dateCreated = "2026-12-02"; dateModified = "2026-12-02"; }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every caller reaches help quickly, and the right responders arrive at the right place with the information they need."; }
      doc /*
       * Ability to turn a request for help into a timely, appropriate response at the incident.
       */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "No 911 call is lost and the caller location is known for every call."; }
      doc /*
       * Ability to receive 911 calls, identify the caller and location, and capture the nature of the emergency.
       */
     }
     #Capability part def IncidentDispatch :> EmergencyResponse {
      @Vision { text = "The nearest suitable responder is assigned to each incident without delay."; }
      doc /*
       * Ability to select available responders for an incident and send them with the incident details.
       */
     }
     #Capability part def ResponderCoordination :> EmergencyResponse {
      @Vision { text = "Dispatchers always know where each responder is and what each is doing."; }
      doc /*
       * Ability to track responder status and location and keep dispatchers and responders informed during an incident.
       */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     #OperationalPerformer part def Caller {
      doc /* A member of the public who reports an emergency by calling 911. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Answers 911 calls, interviews the caller and records the incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /*
       * Selects responders for an incident, sends them and monitors the incident until it is closed.
       */
     }
     #OperationalPerformer part def Responder {
      doc /*
       * A police, fire or medical unit that travels to the incident and resolves it.
       */
     }
     #Organization part def Psap {
      doc /*
       * Public safety answering point: the county organization that answers 911 calls and dispatches responders.
       */
      part callTaker : CallTaker {
       doc /* The call taker role staffed within the answering point. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher role staffed within the answering point. */
      }
     }
     #Organization part def FieldServices {
      doc /*
       * The police, fire and emergency medical agencies whose units respond to incidents.
       */
      part responder : Responder {
       doc /* The responder units fielded by the agencies. */
      }
     }
     part def EmergencyOperations {
      doc /*
       * The operational context: the performers of emergency dispatch and what they exchange.
       */
      part caller : Caller {
       doc /* The person reporting the emergency. */
      }
      part callTaker : CallTaker {
       doc /* The person answering the 911 call. */
      }
      part dispatcher : Dispatcher {
       doc /* The person dispatching responders. */
      }
      part responder : Responder {
       doc /* The unit sent to the incident. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow reportEmergency of EmergencyCall from caller to callTaker {
       doc /* The caller reports the emergency by voice and location. */
      }
      #OperationalExchange flow incidentHandoff of IncidentReport from callTaker to dispatcher {
       doc /* The call taker passes the recorded incident to the dispatcher. */
      }
      #OperationalExchange flow sendUnit of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher orders a responder to the incident. */
      }
      #OperationalExchange flow reportStatus of StatusUpdate from responder to dispatcher {
       doc /* The responder reports status and position to the dispatcher. */
      }
      message reportEmergencyMsg of EmergencyCall from caller to callTaker;
      then message incidentHandoffMsg of IncidentReport from callTaker to dispatcher;
      then message sendUnitMsg of DispatchOrder from dispatcher to responder;
      then message reportStatusMsg of StatusUpdate from responder to dispatcher;
     }
     #OperationalActivity action def HandleEmergency {
      doc /*
       * Receive a 911 call, record the incident, dispatch a responder and follow the incident to resolution.
       */
      action receiveCall {
       doc /* Answer the 911 call and obtain the caller location. */
      }
      action recordIncident {
       doc /* Interview the caller and create the incident record. */
      }
      first receiveCall then recordIncident;
      action assignResponder {
       doc /* Choose the available responder best placed for the incident. */
      }
      first recordIncident then assignResponder;
      action sendResponder {
       doc /* Transmit the dispatch order to the selected responder. */
      }
      first assignResponder then sendResponder;
      action resolveIncident {
       doc /* Attend the incident, report status and close the incident. */
      }
      first sendResponder then resolveIncident;
      flow of EmergencyCall from receiveCall to recordIncident;
      flow of IncidentReport from recordIncident to assignResponder;
      flow of DispatchOrder from assignResponder to sendResponder;
      flow of StatusUpdate from sendResponder to resolveIncident;
     }
     part emergencyOperations : EmergencyOperations {
      doc /* The emergency dispatch operations as performed. */
     }
    }
    package Systems {
     private import Model::Standards::NenaI3;
     private import Model::Standards::ApcoP25;
     private import Model::Data::EmergencyCall;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     private import Model::Requirements::AnswerWithinTenSeconds;
     private import Model::Requirements::ReportLocation;
     private import Model::Requirements::DispatchWithinSixtySeconds;
     private import Model::Requirements::DeliverOrderWithinFiveSeconds;
     #System part def EmergencySystem {
      doc /* Generic emergency dispatch system; the parent of the specific systems. */
     }
     #System part def CallSystem :> EmergencySystem {
      doc /*
       * Receives 911 calls from the telephone network and presents them with caller location.
       */
      ref item nena : NenaI3 {
       doc /* The call system conforms to NENA i3. */
      }
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /*
       * Computer aided dispatch system that records incidents and recommends and assigns responders.
       */
     }
     #System part def RadioSystem :> EmergencySystem {
      doc /*
       * Land mobile radio network that carries dispatch orders and status between dispatch and responders.
       */
      ref item p25 : ApcoP25 {
       doc /* The radio system conforms to APCO P25. */
      }
     }
     #System part def UnitTerminal :> EmergencySystem {
      doc /*
       * In-vehicle terminal that shows dispatch orders and reports unit status and position.
       */
     }
     part def DispatchSystems {
      doc /*
       * The system context: the systems of emergency dispatch and their connections.
       */
      part callSystem : CallSystem {
       doc /* The call answering system. */
      }
      part cad : DispatchSystem {
       doc /* The computer aided dispatch system. */
      }
      part radio : RadioSystem {
       doc /* The radio network. */
      }
      part terminal : UnitTerminal {
       doc /* The in-vehicle unit terminal. */
      }
      connect callSystem to cad;
      connect cad to radio;
      connect radio to terminal;
      flow callData of EmergencyCall from callSystem to cad {
       doc /* Call details and caller location passed to dispatch. */
      }
      flow orderToRadio of DispatchOrder from cad to radio {
       doc /* Dispatch order handed to the radio network. */
      }
      flow orderToTerminal of DispatchOrder from radio to terminal {
       doc /* Dispatch order delivered to the unit terminal. */
      }
      flow statusToRadio of StatusUpdate from terminal to radio {
       doc /* Unit status sent from the terminal into the radio network. */
      }
      flow statusToCad of StatusUpdate from radio to cad {
       doc /* Unit status forwarded to dispatch. */
      }
      message callDataMsg of EmergencyCall from callSystem to cad;
      then message orderToRadioMsg of DispatchOrder from cad to radio;
      then message orderToTerminalMsg of DispatchOrder from radio to terminal;
      then message statusToRadioMsg of StatusUpdate from terminal to radio;
      then message statusToCadMsg of StatusUpdate from radio to cad;
     }
     part dispatchSystems : DispatchSystems {
      doc /* The emergency dispatch systems as deployed. */
     }
     satisfy AnswerWithinTenSeconds by CallSystem;
     satisfy ReportLocation by CallSystem;
     satisfy DispatchWithinSixtySeconds by DispatchSystem;
     satisfy DeliverOrderWithinFiveSeconds by RadioSystem;
    }
    package Standards {
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for next generation 911 call delivery and location. */
      attribute id = "NENA-STA-010";
     }
     #Standard item def ApcoP25 {
      doc /*
       * APCO Project 25 standard for interoperable public safety land mobile radio.
       */
      attribute id = "TIA-102";
     }
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     item def EmergencyCall {
      doc /* A 911 call with the caller voice and the reported location. */
      attribute callerNumber : String {
       doc /* Telephone number of the caller. */
      }
      attribute location : String {
       doc /* Caller location as reported by the network or the caller. */
      }
     }
     item def IncidentReport {
      doc /* The record of an emergency: type, location, priority and status. */
      attribute incidentType : String {
       doc /* Kind of emergency, such as fire, medical or crime. */
      }
      attribute priority : Integer {
       doc /* Priority from 1 (highest) to 5. */
      }
      attribute address : String {
       doc /* Street address of the incident. */
      }
     }
     item def DispatchOrder {
      doc /* An instruction to a responder to go to an incident. */
      attribute unitId : String {
       doc /* Identifier of the unit being sent. */
      }
      attribute incidentAddress : String {
       doc /* Where the unit is sent. */
      }
     }
     item def StatusUpdate {
      doc /* A responder status change or position report. */
      attribute unitId : String {
       doc /* Identifier of the reporting unit. */
      }
      attribute status : String {
       doc /* Current status, such as en route, on scene or available. */
      }
     }
    }
    package Requirements {
     requirement <'REQ-1'> AnswerWithinTenSeconds {
      doc /*
       * The call system shall present 95 percent of 911 calls to a call taker within 10 seconds of arrival.
       */
     }
     requirement <'REQ-2'> DispatchWithinSixtySeconds {
      doc /*
       * The dispatch system shall issue a dispatch order within 60 seconds of the incident record being created for priority 1 incidents.
       */
     }
     requirement <'REQ-3'> DeliverOrderWithinFiveSeconds {
      doc /*
       * The radio system shall deliver a dispatch order to the unit terminal within 5 seconds of transmission.
       */
     }
     requirement <'REQ-4'> ReportLocation {
      doc /*
       * The call system shall provide caller location to within 50 metres for wireless calls.
       */
     }
    }
    package Functions {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     private import Model::Systems::CallSystem;
     private import Model::Systems::DispatchSystem;
     private import Model::Systems::RadioSystem;
     private import Model::Systems::UnitTerminal;
     private import Model::Operational::HandleEmergency::receiveCall;
     private import Model::Operational::HandleEmergency::recordIncident;
     private import Model::Operational::HandleEmergency::assignResponder;
     private import Model::Operational::HandleEmergency::sendResponder;
     private import Model::Operational::HandleEmergency::resolveIncident;
     #SystemFunction action answerCall {
      doc /*
       * Accept the 911 call from the network and present it with caller location.
       */
     }
     #SystemFunction action createIncident {
      doc /* Create the incident record from the call details. */
     }
     #SystemFunction action recommendUnit {
      doc /* Recommend the nearest available responder for the incident. */
     }
     #SystemFunction action transmitOrder {
      doc /* Carry the dispatch order over the radio network to the unit. */
     }
     #SystemFunction action displayOrder {
      doc /* Show the dispatch order to the crew and capture their status changes. */
     }
     #SystemFunction action trackStatus {
      doc /* Update unit status and position in the incident record. */
     }
     flow of EmergencyCall from answerCall to createIncident;
     flow of IncidentReport from createIncident to recommendUnit;
     flow of DispatchOrder from recommendUnit to transmitOrder;
     flow of DispatchOrder from transmitOrder to displayOrder;
     flow of StatusUpdate from displayOrder to trackStatus;
     allocate answerCall to CallSystem;
     allocate createIncident to DispatchSystem;
     allocate recommendUnit to DispatchSystem;
     allocate trackStatus to DispatchSystem;
     allocate transmitOrder to RadioSystem;
     allocate displayOrder to UnitTerminal;
     allocate answerCall to receiveCall;
     allocate createIncident to recordIncident;
     allocate recommendUnit to assignResponder;
     allocate transmitOrder to sendResponder;
     allocate trackStatus to resolveIncident;
     allocate displayOrder to sendResponder;
    }
}

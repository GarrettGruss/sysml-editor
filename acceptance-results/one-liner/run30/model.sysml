package Model {
    private import DoDAF::*;
    private import ScalarValues::String;
    private import ScalarValues::Integer;
    doc /*
     * Emergency dispatch architecture: 911 call intake, incident dispatch and responder coordination.
     */
    @ArchitectureDescription { purpose = "Describe how an emergency dispatch system takes 911 calls and sends responders to incidents."; scope = "A public safety answering point, its dispatch systems and the responder agencies it dispatches."; viewpointName = "Emergency dispatch enterprise"; dateCreated = "2026-12-03"; dateModified = "2026-12-03"; }
    #Capability part def EmergencyResponse {
     @Vision { text = "Every 911 caller reaches help and the nearest suitable responders are on their way."; }
     doc /*
      * Capability to receive emergency calls and get the right responders to the incident quickly.
      */
    }
    #Capability part def CallHandling :> EmergencyResponse {
     @Vision { text = "Calls are answered fast and the caller and incident location are known."; }
     doc /* Capability to answer, locate and triage incoming 911 calls. */
    }
    #Capability part def IncidentDispatch :> EmergencyResponse {
     @Vision { text = "The best available units are assigned to each incident within seconds."; }
     doc /* Capability to select and assign responder units to an incident. */
    }
    #Capability part def ResponderCoordination :> EmergencyResponse {
     @Vision { text = "Dispatch and responders share a live picture of the incident."; }
     doc /*
      * Capability to track responders in the field and keep them informed until the incident closes.
      */
    }
    #OperationalPerformer part def Caller {
     doc /* Member of the public who reports an emergency by calling 911. */
    }
    #OperationalPerformer part def CallTaker {
     doc /* Telecommunicator who answers 911 calls and records the incident. */
    }
    #OperationalPerformer part def Dispatcher {
     doc /*
      * Telecommunicator who assigns responder units to incidents and monitors them.
      */
    }
    #OperationalPerformer part def Responder {
     doc /* Police, fire or medical unit that travels to and handles the incident. */
    }
    #OperationalPerformer part def Supervisor {
     doc /* Shift supervisor who oversees the floor and resolves escalations. */
    }
    item def EmergencyCall {
     doc /* A 911 call with caller voice, number and location. */
     attribute callerNumber : String {
      doc /* Telephone number of the caller. */
     }
     attribute callerLocation : String {
      doc /* Caller location as reported by the network. */
     }
    }
    item def IncidentReport {
     doc /* Record of an incident: type, location, priority and caller details. */
     attribute incidentType : String {
      doc /* Kind of incident such as fire, medical or crime. */
     }
     attribute priority : Integer {
      doc /* Urgency from 1 (highest) to 5. */
     }
    }
    item def DispatchOrder {
     doc /* Instruction to a responder unit to proceed to an incident. */
     attribute unitId : String {
      doc /* Identifier of the unit being sent. */
     }
     attribute destination : String {
      doc /* Address of the incident. */
     }
    }
    item def StatusUpdate {
     doc /* Responder status report such as en route, on scene or cleared. */
     attribute status : String {
      doc /* Reported unit status. */
     }
    }
    part def EmergencyOperations {
     doc /*
      * Operational context: who takes part in handling an emergency and what they exchange.
      */
     part caller : Caller {
      doc /* The person reporting the emergency. */
     }
     part callTaker : CallTaker {
      doc /* The telecommunicator answering the call. */
     }
     part dispatcher : Dispatcher {
      doc /* The telecommunicator assigning units. */
     }
     part responder : Responder {
      doc /* The unit sent to the incident. */
     }
     part supervisor : Supervisor {
      doc /* The shift supervisor. */
     }
     #OperationalExchange flow emergencyCall of EmergencyCall from caller to callTaker {
      doc /* Caller reports the emergency by voice to the call taker. */
     }
     #OperationalExchange flow incidentReport of IncidentReport from callTaker to dispatcher {
      doc /* Call taker hands the incident record to the dispatcher. */
     }
     #OperationalExchange flow dispatchOrder of DispatchOrder from dispatcher to responder {
      doc /* Dispatcher orders a responder unit to the incident. */
     }
     #OperationalExchange flow statusUpdate of StatusUpdate from responder to dispatcher {
      doc /* Responder reports status back to the dispatcher. */
     }
     connect supervisor to dispatcher;
     connect supervisor to callTaker;
     message emergencyCallMsg of EmergencyCall from caller to callTaker;
     then message incidentReportMsg of IncidentReport from callTaker to dispatcher;
     then message dispatchOrderMsg of DispatchOrder from dispatcher to responder;
     then message statusUpdateMsg of StatusUpdate from responder to dispatcher;
     connect caller to callTaker;
     connect callTaker to dispatcher;
     connect dispatcher to responder;
    }
    #Organization part def Psap {
     doc /*
      * Public safety answering point that receives 911 calls and dispatches responders.
      */
     part callTaker : CallTaker {
      doc /* Call takers staffing the PSAP. */
     }
     part dispatcher : Dispatcher {
      doc /* Dispatchers staffing the PSAP. */
     }
     part supervisor : Supervisor {
      doc /* Shift supervisors of the PSAP. */
     }
    }
    #Organization part def ResponderAgency {
     doc /*
      * Police, fire or emergency medical agency that fields the responder units.
      */
     part unit : Responder {
      doc /* Field units of the agency. */
     }
    }
    #OperationalActivity action def HandleEmergency {
     doc /*
      * End-to-end handling of an emergency from the 911 call to the responder reaching the scene.
      */
     action receiveCall {
      doc /* Answer the 911 call and collect caller details. */
     }
     action assessIncident {
      doc /* Determine incident type, location and priority. */
     }
     first receiveCall then assessIncident;
     action assignUnits {
      doc /* Select the best available units and order them to the incident. */
     }
     first assessIncident then assignUnits;
     action respondToScene {
      doc /* Travel to the incident and report status. */
     }
     first assignUnits then respondToScene;
     action closeIncident {
      doc /* Record the outcome and release the units. */
     }
     first respondToScene then closeIncident;
     flow callRecord of IncidentReport from receiveCall to assessIncident;
     flow assessedIncident of IncidentReport from assessIncident to assignUnits;
     flow orders of DispatchOrder from assignUnits to respondToScene;
     flow outcome of StatusUpdate from respondToScene to closeIncident;
    }
    #System part def EmergencySystem {
     doc /* Generic system of the emergency dispatch enterprise. */
    }
    #System part def CallSystem :> EmergencySystem {
     doc /*
      * Next-generation 911 call handling system that routes calls to call takers.
      */
     ref item nena : NenaI3 {
      doc /* Call delivery follows NENA i3. */
     }
    }
    #System part def CadSystem :> EmergencySystem {
     doc /*
      * Computer-aided dispatch system that records incidents and recommends units.
      */
    }
    #System part def RadioNetwork :> EmergencySystem {
     doc /* Land mobile radio network linking dispatchers and field units. */
     ref item p25 : ProjectP25 {
      doc /* Radio interface follows Project 25. */
     }
    }
    #System part def MobileTerminal :> EmergencySystem {
     doc /*
      * Vehicle-mounted terminal that shows orders and sends status and position.
      */
    }
    part def DispatchSystems {
     doc /*
      * Systems that together take 911 calls and dispatch responders, and the interfaces between them.
      */
     part callSystem : CallSystem {
      doc /* The 911 call handling system in use. */
     }
     part cadSystem : CadSystem {
      doc /* The computer-aided dispatch system in use. */
     }
     part radioNetwork : RadioNetwork {
      doc /* The radio network in use. */
     }
     part mobileTerminal : MobileTerminal {
      doc /* The vehicle terminal fitted to a responder unit. */
     }
     connect callSystem to cadSystem;
     connect cadSystem to radioNetwork;
     connect radioNetwork to mobileTerminal;
     flow callData of EmergencyCall from callSystem to cadSystem {
      doc /* Call number and location passed to CAD when the call is answered. */
     }
     flow orderToRadio of DispatchOrder from cadSystem to radioNetwork {
      doc /* Dispatch orders sent from CAD to the radio network. */
     }
     flow orderToUnit of DispatchOrder from radioNetwork to mobileTerminal {
      doc /* Dispatch orders delivered over radio to the unit terminal. */
     }
     flow statusToRadio of StatusUpdate from mobileTerminal to radioNetwork {
      doc /* Unit status sent from the terminal over radio. */
     }
     flow statusToCad of StatusUpdate from radioNetwork to cadSystem {
      doc /* Unit status relayed to CAD. */
     }
     message callDataMsg of EmergencyCall from callSystem to cadSystem;
     then message orderToRadioMsg of DispatchOrder from cadSystem to radioNetwork;
     then message orderToUnitMsg of DispatchOrder from radioNetwork to mobileTerminal;
     then message statusToRadioMsg of StatusUpdate from mobileTerminal to radioNetwork;
     then message statusToCadMsg of StatusUpdate from radioNetwork to cadSystem;
    }
    #SystemFunction action answerCall {
     doc /* Accept the incoming 911 call and present caller number and location. */
    }
    #SystemFunction action recommendUnits {
     doc /* Rank available units by distance and capability for an incident. */
    }
    #SystemFunction action transmitOrder {
     doc /* Send the dispatch order to the selected unit over radio. */
    }
    #SystemFunction action reportStatus {
     doc /* Send unit status and position back to dispatch. */
    }
    flow fnCallData of EmergencyCall from answerCall to recommendUnits;
    flow fnOrder of DispatchOrder from recommendUnits to transmitOrder;
    allocate answerCall to CallSystem;
    allocate recommendUnits to CadSystem;
    allocate transmitOrder to RadioNetwork;
    allocate reportStatus to MobileTerminal;
    allocate answerCall to HandleEmergency.receiveCall;
    allocate recommendUnits to HandleEmergency.assignUnits;
    allocate transmitOrder to HandleEmergency.assignUnits;
    allocate reportStatus to HandleEmergency.respondToScene;
    #Standard item def NenaI3 {
     doc /* NENA i3 standard for next-generation 911 call delivery. */
     attribute id = "NENA-STA-010";
    }
    #Standard item def ProjectP25 {
     doc /* APCO Project 25 standard for public safety land mobile radio. */
     attribute id = "TIA-102";
    }
    requirement <'REQ-1'> AnswerWithinTenSeconds {
     doc /*
      * The call system shall present 90 percent of 911 calls to a call taker within 10 seconds of arrival.
      */
    }
    requirement <'REQ-2'> DispatchWithinSixtySeconds {
     doc /*
      * The dispatch system shall issue a dispatch order within 60 seconds of call answer for life-threatening incidents.
      */
    }
    requirement <'REQ-3'> RadioCoverage {
     doc /*
      * The radio network shall deliver an order to a unit within 3 seconds across 95 percent of the service area.
      */
    }
    requirement <'REQ-4'> StatusVisibility {
     doc /*
      * The mobile terminal shall report unit status to dispatch within 5 seconds of a status change.
      */
    }
    satisfy AnswerWithinTenSeconds by CallSystem;
    satisfy DispatchWithinSixtySeconds by CadSystem;
    satisfy RadioCoverage by RadioNetwork;
    satisfy StatusVisibility by MobileTerminal;
    #SystemFunction action receiveOrder {
     doc /* Show the dispatch order to the responder crew. */
    }
    #SystemFunction action relayStatus {
     doc /* Carry unit status from the field to the dispatch center. */
    }
    flow fnOrderToUnit of DispatchOrder from transmitOrder to receiveOrder;
    flow fnStatusToRadio of StatusUpdate from reportStatus to relayStatus;
    flow fnStatusToCad of StatusUpdate from relayStatus to recommendUnits;
    allocate receiveOrder to MobileTerminal;
    allocate relayStatus to RadioNetwork;
    allocate receiveOrder to HandleEmergency.respondToScene;
    allocate relayStatus to HandleEmergency.closeIncident;
}

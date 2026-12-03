package Model {
    private import DoDAF::*;
    doc /*
     * Emergency dispatch architecture: a system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how 911 calls are received, triaged and turned into responder dispatches."; scope = "Public safety answering point, dispatch center and field responders for a single emergency dispatch service."; dateModified = "2026-12-02"; }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every request for emergency help reaches a responder quickly and reliably."; }
      doc /*
       * Overall ability to turn a request for help into an effective response at the incident.
       */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "Every 911 call is answered fast and the caller and location are captured."; }
      doc /* Ability to answer, locate and record emergency calls from the public. */
     }
     #Capability part def IncidentDispatch :> EmergencyResponse {
      @Vision { text = "The nearest suitable responders are assigned and en route within moments of triage."; }
      doc /* Ability to select, assign and send the right responders to an incident. */
     }
     #Capability part def FieldCoordination :> EmergencyResponse {
      @Vision { text = "Dispatchers always know where responders are and what they are doing."; }
      doc /*
       * Ability to keep dispatchers and responders informed of status and location while an incident is active.
       */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     #OperationalPerformer part def Caller {
      doc /* Member of the public reporting an emergency. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Operator who answers 911 calls and records the incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Operator who selects and sends responder units to an incident. */
     }
     #OperationalPerformer part def Responder {
      doc /* Fire, medical or police crew that travels to and handles the incident. */
     }
     #Organization part def Psap {
      doc /*
       * Public safety answering point that receives 911 calls and dispatches responders.
       */
      part callTaker : CallTaker {
       doc /* Call takers working in the answering point. */
      }
      part dispatcher : Dispatcher {
       doc /* Dispatchers working in the answering point. */
      }
     }
     #Organization part def ResponderAgency {
      doc /* Fire, emergency medical and police agencies that field responder crews. */
      part crew : Responder {
       doc /* Responder crews fielded by the agency. */
      }
     }
     part def OperationalNodes {
      doc /*
       * Container for the operational performers and their exchanges and messages.
       */
      part caller : Caller {
       doc /* The member of the public who calls 911. */
      }
      part callTaker : CallTaker {
       doc /* The call taker who answers the call. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher who assigns responders. */
      }
      part responder : Responder {
       doc /* The responder crew sent to the incident. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow callData of EmergencyCall from caller to callTaker {
       doc /* The caller reports the emergency by voice. */
      }
      #OperationalExchange flow incidentData of IncidentReport from callTaker to dispatcher {
       doc /* The call taker hands the triaged incident to the dispatcher. */
      }
      #OperationalExchange flow orderData of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher sends an assignment to the responder crew. */
      }
      #OperationalExchange flow statusData of StatusUpdate from responder to dispatcher {
       doc /* The responder reports status and position to the dispatcher. */
      }
      message callDataMsg of EmergencyCall from caller to callTaker;
      then message incidentDataMsg of IncidentReport from callTaker to dispatcher;
      then message orderDataMsg of DispatchOrder from dispatcher to responder;
      then message statusDataMsg of StatusUpdate from responder to dispatcher;
     }
     part operationalNodes : OperationalNodes {
      doc /* The operational architecture of the dispatch service. */
     }
     #OperationalActivity action def HandleEmergency {
      doc /*
       * Operational activity covering an emergency from the 911 call to the responders being on scene.
       */
      action answerCall {
       doc /* Answer the 911 call and capture caller details. */
      }
      action triageIncident {
       doc /* Classify the incident and set its priority. */
      }
      first answerCall then triageIncident;
      action selectUnits {
       doc /* Choose the nearest suitable responder units. */
      }
      first triageIncident then selectUnits;
      action dispatchUnits {
       doc /* Send the chosen units to the incident. */
      }
      first selectUnits then dispatchUnits;
      action trackResponse {
       doc /* Follow unit status and position until the incident is closed. */
      }
      first dispatchUnits then trackResponse;
      flow callFlow of EmergencyCall from answerCall to triageIncident;
      flow incidentFlow of IncidentReport from triageIncident to selectUnits;
      flow orderFlow of DispatchOrder from dispatchUnits to trackResponse;
     }
    }
    package Systems {
     private import Model::Standards::NenaI3;
     private import Model::Standards::Edxl;
     private import Model::Data::IncidentReport;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusUpdate;
     private import Model::Operational::HandleEmergency::answerCall;
     private import Model::Operational::HandleEmergency::triageIncident;
     private import Model::Operational::HandleEmergency::selectUnits;
     private import Model::Operational::HandleEmergency::dispatchUnits;
     private import Model::Operational::HandleEmergency::trackResponse;
     private import Model::Requirements::AcceptEmergencyCalls;
     private import Model::Requirements::SendResponders;
     private import Model::Requirements::DeliverOrders;
     private import Model::Requirements::ReportUnitStatus;
     #System part def EmergencySystem {
      doc /*
       * Generic emergency services system from which the concrete dispatch systems specialize.
       */
     }
     #System part def CallSystem :> EmergencySystem {
      doc /*
       * Telephony and call-handling system that receives 911 calls and delivers caller number and location.
       */
      ref item nena : NenaI3 {
       doc /* The call system follows NENA i3 for call delivery. */
      }
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /*
       * Computer-aided dispatch system that records incidents, recommends units and tracks them.
       */
      ref item edxl : Edxl {
       doc /*
        * The dispatch system exchanges incident data with other agencies using EDXL.
        */
      }
     }
     #System part def RadioSystem {
      doc /*
       * Land mobile radio network that carries dispatch orders and voice to field units.
       */
     }
     #System part def MobileTerminal {
      doc /*
       * Vehicle-mounted terminal that shows orders and sends status and position.
       */
     }
     part def DispatchSystems {
      doc /*
       * Container for the dispatch systems and their interfaces, flows and messages.
       */
      part callSystem : CallSystem {
       doc /* The 911 call-handling system. */
      }
      part dispatchSystem : DispatchSystem {
       doc /* The computer-aided dispatch system. */
      }
      part radioSystem : RadioSystem {
       doc /* The land mobile radio network. */
      }
      part mobileTerminal : MobileTerminal {
       doc /* The terminal in each responder vehicle. */
      }
      connect callSystem to dispatchSystem;
      connect dispatchSystem to radioSystem;
      connect radioSystem to mobileTerminal;
      flow incidentRecord of IncidentReport from callSystem to dispatchSystem {
       doc /*
        * Call location and caller data pass to the dispatch system as an incident record.
        */
      }
      flow orderToRadio of DispatchOrder from dispatchSystem to radioSystem {
       doc /* Dispatch orders are handed to the radio network. */
      }
      flow orderToTerminal of DispatchOrder from radioSystem to mobileTerminal {
       doc /* Dispatch orders reach the vehicle terminal over radio. */
      }
      flow statusToRadio of StatusUpdate from mobileTerminal to radioSystem {
       doc /* Unit status and position leave the terminal over radio. */
      }
      flow statusToDispatch of StatusUpdate from radioSystem to dispatchSystem {
       doc /* Unit status and position are returned to the dispatch system. */
      }
      message incidentRecordMsg of IncidentReport from callSystem to dispatchSystem;
      then message orderToRadioMsg of DispatchOrder from dispatchSystem to radioSystem;
      then message orderToTerminalMsg of DispatchOrder from radioSystem to mobileTerminal;
      then message statusToRadioMsg of StatusUpdate from mobileTerminal to radioSystem;
      then message statusToDispatchMsg of StatusUpdate from radioSystem to dispatchSystem;
     }
     part dispatchSystems : DispatchSystems {
      doc /* The emergency dispatch systems architecture. */
     }
     #SystemFunction action def ReceiveCall {
      doc /* Accept an incoming 911 call and present caller number and location. */
     }
     #SystemFunction action def RecordIncident {
      doc /* Store the incident record with its type, priority and location. */
     }
     #SystemFunction action def RecommendUnits {
      doc /* Propose the nearest available suitable units for an incident. */
     }
     #SystemFunction action def TransmitOrder {
      doc /* Send a dispatch order to the selected unit over radio. */
     }
     #SystemFunction action def ReportStatus {
      doc /* Send unit status and position from the vehicle to the dispatch system. */
     }
     flow callToRecord of IncidentReport from ReceiveCall to RecordIncident;
     flow recordToRecommend of IncidentReport from RecordIncident to RecommendUnits;
     flow recommendToTransmit of DispatchOrder from RecommendUnits to TransmitOrder;
     allocate ReceiveCall to CallSystem;
     allocate RecordIncident to DispatchSystem;
     allocate RecommendUnits to DispatchSystem;
     allocate TransmitOrder to RadioSystem;
     allocate ReportStatus to MobileTerminal;
     allocate ReceiveCall to answerCall;
     allocate RecordIncident to triageIncident;
     allocate RecommendUnits to selectUnits;
     allocate TransmitOrder to dispatchUnits;
     allocate ReportStatus to trackResponse;
     satisfy AcceptEmergencyCalls by CallSystem;
     satisfy SendResponders by DispatchSystem;
     satisfy DeliverOrders by RadioSystem;
     satisfy ReportUnitStatus by MobileTerminal;
     #SystemFunction action def DisplayOrder {
      doc /* Show a received dispatch order to the responder crew. */
     }
     #SystemFunction action def RelayStatus {
      doc /*
       * Carry unit status and position from the field back to the dispatch system.
       */
     }
     allocate DisplayOrder to MobileTerminal;
     allocate RelayStatus to RadioSystem;
     allocate DisplayOrder to dispatchUnits;
     allocate RelayStatus to trackResponse;
     flow transmitToDisplay of DispatchOrder from TransmitOrder to DisplayOrder;
     flow reportToRelay of StatusUpdate from ReportStatus to RelayStatus;
     flow relayToRecord of StatusUpdate from RelayStatus to RecordIncident;
    }
    package Standards {
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for next-generation 911 call delivery. */
      attribute id = "NENA-STA-010";
     }
     #Standard item def Edxl {
      doc /*
       * OASIS Emergency Data Exchange Language for exchanging emergency information between agencies.
       */
      attribute id = "OASIS-EDXL-DE-2.0";
     }
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     item def EmergencyCall {
      doc /* A 911 call as received: caller voice, number and location. */
      attribute callerNumber : String {
       doc /* Telephone number of the caller. */
      }
      attribute callerLocation : String {
       doc /* Caller location as reported by the network or the caller. */
      }
     }
     item def IncidentReport {
      doc /*
       * The triaged record of an incident: type, priority, location and caller details.
       */
      attribute incidentType : String {
       doc /* Kind of incident, for example fire, medical or police. */
      }
      attribute priority : Integer {
       doc /* Urgency rank, 1 being most urgent. */
      }
      attribute address : String {
       doc /* Street address of the incident. */
      }
     }
     item def DispatchOrder {
      doc /* An instruction sent to a responder unit to go to an incident. */
      attribute unitId : String {
       doc /* Identifier of the responder unit being sent. */
      }
      attribute destination : String {
       doc /* Address the unit is sent to. */
      }
     }
     item def StatusUpdate {
      doc /* A responder status or position report sent back to the dispatch center. */
      attribute unitStatus : String {
       doc /* Status code such as en route, on scene or available. */
      }
      attribute position : String {
       doc /* Last reported position of the unit. */
      }
     }
    }
    package Requirements {
     requirement <'REQ-1'> AcceptEmergencyCalls {
      doc /*
       * The call system shall accept 911 calls from the public and present the caller number and location to the call taker.
       */
     }
     requirement <'REQ-2'> SendResponders {
      doc /*
       * The dispatch system shall record each incident and recommend responder units for it.
       */
     }
     requirement <'REQ-3'> DeliverOrders {
      doc /*
       * The radio system shall deliver dispatch orders to the selected responder units.
       */
     }
     requirement <'REQ-4'> ReportUnitStatus {
      doc /*
       * The mobile terminal shall report unit status and position to the dispatch system.
       */
     }
    }
}

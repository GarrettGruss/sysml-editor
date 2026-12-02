package Model {
    private import DoDAF::*;
    doc /*
     * Architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe how a 911 emergency dispatch system receives calls and sends responders to incidents."; scope = "911 call intake, incident classification, responder dispatch and incident closure for one public safety answering point and its field responders."; viewpointName = "Operational and Systems"; dateCreated = "2026-12-02"; dateModified = "2026-12-02"; }
    package Capabilities {
     #Capability part def EmergencyResponse {
      @Vision { text = "Every 911 caller reaches help quickly and the right responders arrive at the incident."; }
      doc /*
       * Ability to turn an emergency report into a timely, appropriate response at the incident.
       */
     }
     #Capability part def CallHandling :> EmergencyResponse {
      @Vision { text = "No 911 call goes unanswered and every call yields a usable incident location."; }
      doc /* Ability to receive 911 calls and capture the caller's location and need. */
     }
     #Capability part def ResponderDispatch :> EmergencyResponse {
      @Vision { text = "The nearest suitable responders are sent and tracked until the incident is closed."; }
      doc /* Ability to select, assign and track responder units for an incident. */
     }
    }
    package Operational {
     private import Model::Data::EmergencyCall;
     private import Model::Data::IncidentRecord;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusReport;
     #OperationalPerformer part def Caller {
      doc /* A member of the public reporting an emergency by calling 911. */
     }
     #OperationalPerformer part def CallTaker {
      doc /* Answers 911 calls and records the incident. */
     }
     #OperationalPerformer part def Dispatcher {
      doc /* Selects and dispatches responder units to incidents. */
     }
     #OperationalPerformer part def ResponderUnit {
      doc /* A police, fire or medical unit that travels to and handles an incident. */
     }
     #Organization part def Psap {
      doc /*
       * The public safety answering point that answers 911 calls and dispatches responders.
       */
      part callTaker : CallTaker {
       doc /* Call taker role within the PSAP. */
      }
      part dispatcher : Dispatcher {
       doc /* Dispatcher role within the PSAP. */
      }
     }
     #Organization part def FieldResponders {
      doc /* The agencies whose units respond at incident scenes. */
      part unit : ResponderUnit[*] {
       doc /* Responder units belonging to the field agencies. */
      }
     }
     part def DispatchOperations {
      doc /* The operational nodes of the dispatch architecture and their exchanges. */
      part caller : Caller {
       doc /* The person reporting the emergency. */
      }
      part callTaker : CallTaker {
       doc /* The call taker answering the call. */
      }
      part dispatcher : Dispatcher {
       doc /* The dispatcher assigning units. */
      }
      part responder : ResponderUnit {
       doc /* The responder unit sent to the incident. */
      }
      connect caller to callTaker;
      connect callTaker to dispatcher;
      connect dispatcher to responder;
      #OperationalExchange flow callReport of EmergencyCall from caller to callTaker {
       doc /* The caller reports the emergency to the call taker. */
      }
      #OperationalExchange flow incidentHandoff of IncidentRecord from callTaker to dispatcher {
       doc /* The call taker passes the incident record to the dispatcher. */
      }
      #OperationalExchange flow assignment of DispatchOrder from dispatcher to responder {
       doc /* The dispatcher sends a dispatch order to a responder unit. */
      }
      #OperationalExchange flow unitStatus of StatusReport from responder to dispatcher {
       doc /* The responder unit reports status back to the dispatcher. */
      }
      message callReportMsg of EmergencyCall from caller to callTaker;
      then message incidentHandoffMsg of IncidentRecord from callTaker to dispatcher;
      then message assignmentMsg of DispatchOrder from dispatcher to responder;
      then message unitStatusMsg of StatusReport from responder to dispatcher;
     }
     part dispatchOps : DispatchOperations {
      doc /* The operational node set in use. */
     }
     #OperationalActivity action def HandleEmergency {
      doc /*
       * End-to-end handling of an emergency from the 911 call to responders on scene.
       */
      #OperationalActivity action answerCall {
       doc /* Answer the 911 call and obtain the caller's location and need. */
      }
      #OperationalActivity action classifyIncident {
       doc /* Classify the incident type and priority. */
      }
      first answerCall then classifyIncident;
      #OperationalActivity action selectUnits {
       doc /* Select the nearest suitable responder units. */
      }
      first classifyIncident then selectUnits;
      #OperationalActivity action dispatchUnits {
       doc /* Send dispatch orders to the selected units. */
      }
      first selectUnits then dispatchUnits;
      #OperationalActivity action trackIncident {
       doc /* Track unit status until the incident is closed. */
      }
      first dispatchUnits then trackIncident;
      flow classifyInput of EmergencyCall from answerCall to classifyIncident;
      flow selectInput of IncidentRecord from classifyIncident to selectUnits;
      flow dispatchInput of DispatchOrder from selectUnits to dispatchUnits;
      flow trackInput of StatusReport from dispatchUnits to trackIncident;
     }
    }
    package Systems {
     private import Model::Data::EmergencyCall;
     private import Model::Data::DispatchOrder;
     private import Model::Data::StatusReport;
     private import Model::Data::IncidentRecord;
     private import Model::Operational::HandleEmergency::answerCall;
     private import Model::Operational::HandleEmergency::classifyIncident;
     private import Model::Operational::HandleEmergency::selectUnits;
     private import Model::Operational::HandleEmergency::dispatchUnits;
     private import Model::Operational::HandleEmergency::trackIncident;
     private import Model::Standards::NenaI3;
     private import Model::Standards::P25;
     private import Model::Needs::AnswerWithinTenSeconds;
     private import Model::Needs::DispatchWithinSixtySeconds;
     #System part def EmergencySystem {
      doc /* Generic emergency dispatch system element. */
     }
     #System part def CallIntakeSystem :> EmergencySystem {
      doc /* Receives 911 calls, presents caller location and records the call. */
      ref item nena : NenaI3 {
       doc /* Call delivery follows NENA i3. */
      }
     }
     #System part def DispatchSystem :> EmergencySystem {
      doc /* Computer-aided dispatch: holds incidents, recommends and assigns units. */
     }
     #System part def UnitTrackingSystem :> EmergencySystem {
      doc /* Tracks responder unit positions and status. */
     }
     #System part def RadioSystem :> EmergencySystem {
      doc /* Carries dispatch orders and voice traffic to responder units. */
      ref item p25 : P25 {
       doc /* Radio interoperability follows P25. */
      }
     }
     part def DispatchSystems {
      doc /*
       * Container of the systems of the dispatch architecture and their interfaces.
       */
      part intake : CallIntakeSystem {
       doc /* The 911 call intake system in service. */
      }
      part cad : DispatchSystem {
       doc /* The computer-aided dispatch system in service. */
      }
      part tracking : UnitTrackingSystem {
       doc /* The unit tracking system in service. */
      }
      part radio : RadioSystem {
       doc /* The radio system in service. */
      }
      connect intake to cad;
      connect cad to radio;
      connect tracking to cad;
      flow callData of EmergencyCall from intake to cad {
       doc /* Call data and location sent from call intake to dispatch. */
      }
      flow orders of DispatchOrder from cad to radio {
       doc /* Dispatch orders sent from dispatch to radio. */
      }
      flow positions of StatusReport from tracking to cad {
       doc /* Unit positions and status sent from tracking to dispatch. */
      }
      message callDataMsg of EmergencyCall from intake to cad;
      then message positionsMsg of StatusReport from tracking to cad;
      then message ordersMsg of DispatchOrder from cad to radio;
     }
     part dispatchSystems : DispatchSystems {
      doc /* The system set in service. */
     }
     #SystemFunction action def ReceiveCallData {
      doc /* Receive the 911 call and its location data. */
     }
     #SystemFunction action def RecommendUnits {
      doc /* Classify the incident and recommend the nearest suitable units. */
     }
     #SystemFunction action def IssueDispatchOrder {
      doc /* Issue a dispatch order to the selected units. */
     }
     #SystemFunction action def TrackUnits {
      doc /* Track unit positions and status. */
     }
     flow callToRecommend of EmergencyCall from ReceiveCallData to RecommendUnits;
     flow recommendToIssue of IncidentRecord from RecommendUnits to IssueDispatchOrder;
     flow trackToRecommend of StatusReport from TrackUnits to RecommendUnits;
     allocate ReceiveCallData to CallIntakeSystem;
     allocate RecommendUnits to DispatchSystem;
     allocate IssueDispatchOrder to RadioSystem;
     allocate TrackUnits to UnitTrackingSystem;
     allocate ReceiveCallData to answerCall;
     allocate RecommendUnits to classifyIncident;
     allocate RecommendUnits to selectUnits;
     allocate IssueDispatchOrder to dispatchUnits;
     allocate TrackUnits to trackIncident;
     satisfy AnswerWithinTenSeconds by CallIntakeSystem;
     satisfy DispatchWithinSixtySeconds by DispatchSystem;
    }
    package Standards {
     #Standard item def NenaI3 {
      doc /* NENA i3 standard for next-generation 911 call delivery. */
      attribute id = "NENA-STA-010";
     }
     #Standard item def P25 {
      doc /* APCO Project 25 standard for interoperable public safety radio. */
      attribute id = "TIA-102";
     }
    }
    package Data {
     private import ScalarValues::String;
     private import ScalarValues::Integer;
     item def EmergencyCall {
      doc /* A 911 call with caller identity, location and a spoken description. */
      attribute callerNumber : String;
      attribute location : String;
     }
     item def IncidentRecord {
      doc /* The structured record of an incident held by the dispatch system. */
      attribute incidentType : String;
      attribute priority : Integer;
     }
     item def DispatchOrder {
      doc /* An instruction to a responder unit to go to an incident. */
      attribute unitId : String;
     }
     item def StatusReport {
      doc /* A responder unit status or position update. */
      attribute status : String;
     }
    }
    package Needs {
     requirement <'REQ-1'> AnswerWithinTenSeconds {
      doc /*
       * The system shall present 90 percent of 911 calls to a call taker within 10 seconds of arrival.
       */
     }
     requirement <'REQ-2'> DispatchWithinSixtySeconds {
      doc /*
       * The system shall deliver a dispatch order to the selected unit within 60 seconds of the call taker completing the incident record.
       */
     }
    }
}

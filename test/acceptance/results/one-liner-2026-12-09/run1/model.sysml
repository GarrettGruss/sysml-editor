package Model {
    private import DoDAF::*;
    @ArchitectureDescription { dateModified = "2026-12-09"; purpose = "Describe how 911 calls are taken and responders are sent to incidents."; scope = "From the moment a caller dials 911 to the moment responders are sent to the incident."; }
    doc /*
     * DoDAF 2.02 architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    package Capabilities {
        private import DoDAF::*;
        #Capability part def EmergencyResponse {
            @Vision { text = "Every emergency call is answered and the right responders reach the incident."; }
            doc /* Capability to receive 911 calls and send responders to incidents. */
        }
        #Capability part def CallHandling :> EmergencyResponse {
            @Vision { text = "Every 911 call is answered and its details are captured."; }
            doc /* Capability to answer 911 calls and capture incident details. */
        }
        #Capability part def IncidentDispatch :> EmergencyResponse {
            @Vision { text = "The right responders are sent to every incident quickly."; }
            doc /* Capability to select and send responders to an incident. */
        }
    }
    package Operational {
        private import Model::Data::EmergencyCall;
        private import Model::Data::IncidentRecord;
        private import Model::Data::DispatchOrder;
        private import Model::Data::StatusUpdate;
        #OperationalPerformer part def Caller {
            doc /* A person who reports an emergency by calling 911. */
        }
        #OperationalPerformer part def CallTaker {
            doc /* Answers 911 calls and records the incident details. */
        }
        #OperationalPerformer part def Dispatcher {
            doc /* Chooses responders for an incident and sends them. */
        }
        #OperationalPerformer part def Responder {
            doc /* Police, fire or medical crew that goes to the incident. */
        }
        part def EmergencyOperations {
            doc /* The performers of emergency dispatch and the exchanges between them. */
            part caller : Caller {
                doc /* The person reporting the emergency. */
            }
            part callTaker : CallTaker {
                doc /* The call taker on duty. */
            }
            part dispatcher : Dispatcher {
                doc /* The dispatcher on duty. */
            }
            part responder : Responder {
                doc /* The responder crew sent out. */
            }
            #OperationalExchange flow emergencyCallFlow of EmergencyCall from Model::Operational::EmergencyOperations::caller to Model::Operational::EmergencyOperations::callTaker {
                doc /* The caller reports the emergency to the call taker. */
            }
            #OperationalExchange flow incidentRecordFlow of IncidentRecord from Model::Operational::EmergencyOperations::callTaker to Model::Operational::EmergencyOperations::dispatcher {
                doc /* The call taker passes the incident record to the dispatcher. */
            }
            #OperationalExchange flow dispatchOrderFlow of DispatchOrder from Model::Operational::EmergencyOperations::dispatcher to Model::Operational::EmergencyOperations::responder {
                doc /* The dispatcher sends the dispatch order to the responder. */
            }
            #OperationalExchange flow statusUpdateFlow of StatusUpdate from Model::Operational::EmergencyOperations::responder to Model::Operational::EmergencyOperations::dispatcher {
                doc /* The responder reports status back to the dispatcher. */
            }
            connect caller to callTaker;
            connect callTaker to dispatcher;
            connect dispatcher to responder;
            message emergencyCallMsg of EmergencyCall from caller to callTaker;
            then message incidentRecordMsg of IncidentRecord from callTaker to dispatcher;
            then message dispatchOrderMsg of DispatchOrder from dispatcher to responder;
            then message statusUpdateMsg of StatusUpdate from responder to dispatcher;
        }
        #Organization part def Psap {
            doc /*
             * The public safety answering point that answers 911 calls and dispatches responders.
             */
            part callTaker : CallTaker {
                doc /* The call takers who work in the answering point. */
            }
            part dispatcher : Dispatcher {
                doc /* The dispatchers who work in the answering point. */
            }
        }
        #Organization part def ResponderAgency {
            doc /* The agencies whose crews respond to incidents. */
            part responder : Responder {
                doc /* The crews the agency sends to incidents. */
            }
        }
        #OperationalActivity action def HandleEmergency {
            doc /* Handle an emergency from the 911 call to the arrival of responders. */
            action receiveCall {
                doc /* Take the 911 call and learn what is wrong. */
            }
            action recordIncident {
                doc /* Record the incident with its type, location and priority. */
            }
            first receiveCall then recordIncident;
            action dispatchResponders {
                doc /* Choose responders and send them to the incident. */
            }
            first recordIncident then dispatchResponders;
            action respondToIncident {
                doc /* Go to the incident and report status. */
            }
            first dispatchResponders then respondToIncident;
            flow callToRecord of EmergencyCall from receiveCall to recordIncident {
                doc /* The call details go to the incident record. */
            }
            flow recordToDispatch of IncidentRecord from recordIncident to dispatchResponders {
                doc /* The incident record goes to dispatch. */
            }
            flow orderToResponse of DispatchOrder from dispatchResponders to respondToIncident {
                doc /* The dispatch order goes to the responders. */
            }
        }
    }
    package Data {
        private import ScalarValues::String;
        private import ScalarValues::Integer;
        item def EmergencyCall {
            doc /* A 911 call from a person reporting an emergency. */
            attribute callerNumber : String {
                doc /* callerNumber of the EmergencyCall. */
            }
            attribute callerLocation : String {
                doc /* callerLocation of the EmergencyCall. */
            }
            attribute reportedProblem : String {
                doc /* reportedProblem of the EmergencyCall. */
            }
        }
        item def IncidentRecord {
            doc /* The recorded details of one incident. */
            attribute incidentId : String {
                doc /* incidentId of the IncidentRecord. */
            }
            attribute incidentType : String {
                doc /* incidentType of the IncidentRecord. */
            }
            attribute incidentLocation : String {
                doc /* incidentLocation of the IncidentRecord. */
            }
            attribute priority : Integer {
                doc /* priority of the IncidentRecord. */
            }
        }
        item def DispatchOrder {
            doc /* An order that sends responders to an incident. */
            attribute incidentId : String {
                doc /* incidentId of the DispatchOrder. */
            }
            attribute assignedUnit : String {
                doc /* assignedUnit of the DispatchOrder. */
            }
        }
        item def StatusUpdate {
            doc /* A status report from responders about an incident. */
            attribute incidentId : String {
                doc /* incidentId of the StatusUpdate. */
            }
            attribute unitStatus : String {
                doc /* unitStatus of the StatusUpdate. */
            }
        }
    }
    package Systems {
        private import Model::Data::IncidentRecord;
        private import Model::Data::DispatchOrder;
        private import Model::Data::StatusUpdate;
        private import Model::Requirements::AnswerEmergencyCalls;
        private import Model::Requirements::DispatchResponders;
        private import Model::Requirements::NotifyResponders;
        #System part def EmergencySystem {
            doc /*
             * The emergency dispatch system as a whole: it takes 911 calls and sends responders to incidents.
             */
        }
        #System part def CallHandlingSystem :> EmergencySystem {
            doc /* Answers 911 calls and records the incident. */
        }
        #System part def DispatchSystem :> EmergencySystem {
            doc /* Selects responders for an incident and tracks them. */
        }
        #System part def ResponderNotificationSystem :> EmergencySystem {
            doc /* Delivers dispatch orders to responders and receives their status. */
        }
        part def EmergencySystems {
            doc /*
             * The systems of emergency dispatch and the interfaces and exchanges between them.
             */
            part callHandling : CallHandlingSystem {
                doc /* The call handling system in use. */
            }
            part dispatch : DispatchSystem {
                doc /* The dispatch system in use. */
            }
            part notification : ResponderNotificationSystem {
                doc /* The responder notification system in use. */
            }
            connect callHandling to dispatch;
            connect dispatch to notification;
            flow incidentData of IncidentRecord from Model::Systems::EmergencySystems::callHandling to Model::Systems::EmergencySystems::dispatch {
                doc /* The incident record goes from call handling to dispatch. */
            }
            flow orderData of DispatchOrder from Model::Systems::EmergencySystems::dispatch to Model::Systems::EmergencySystems::notification {
                doc /* The dispatch order goes to responder notification. */
            }
            flow statusData of StatusUpdate from Model::Systems::EmergencySystems::notification to Model::Systems::EmergencySystems::dispatch {
                doc /* Responder status returns to dispatch. */
            }
            message incidentDataMsg of IncidentRecord from callHandling to dispatch;
            then message orderDataMsg of DispatchOrder from dispatch to notification;
            then message statusDataMsg of StatusUpdate from notification to dispatch;
        }
        part emergencySystems : EmergencySystems {
            doc /* The emergency dispatch systems in operation. */
        }
        satisfy AnswerEmergencyCalls by CallHandlingSystem;
        satisfy DispatchResponders by DispatchSystem;
        satisfy NotifyResponders by ResponderNotificationSystem;
    }
    package Functions {
        private import Model::Data::EmergencyCall;
        private import Model::Data::IncidentRecord;
        private import Model::Data::DispatchOrder;
        private import Model::Data::StatusUpdate;
        private import Model::Systems::CallHandlingSystem;
        private import Model::Systems::DispatchSystem;
        private import Model::Systems::ResponderNotificationSystem;
        private import Model::Operational::HandleEmergency::receiveCall;
        private import Model::Operational::HandleEmergency::recordIncident;
        private import Model::Operational::HandleEmergency::dispatchResponders;
        private import Model::Operational::HandleEmergency::respondToIncident;
        #SystemFunction action def AnswerCall {
            doc /* Answer a 911 call and capture what the caller reports. */
        }
        #SystemFunction action def RecordIncident {
            doc /* Create the incident record from the call. */
        }
        #SystemFunction action def SelectResponders {
            doc /* Choose the responders that fit the incident. */
        }
        #SystemFunction action def SendDispatchOrder {
            doc /* Send the dispatch order to the chosen responders. */
        }
        #SystemFunction action def ReceiveStatus {
            doc /* Receive status reports from responders. */
        }
        flow callDetails of EmergencyCall from Model::Functions::AnswerCall to Model::Functions::RecordIncident {
            doc /* Call details go to incident recording. */
        }
        flow incidentToSelect of IncidentRecord from Model::Functions::RecordIncident to Model::Functions::SelectResponders {
            doc /* The incident record goes to responder selection. */
        }
        flow orderToSend of DispatchOrder from Model::Functions::SelectResponders to Model::Functions::SendDispatchOrder {
            doc /* The chosen responders go to the dispatch order. */
        }
        flow statusBack of StatusUpdate from Model::Functions::SendDispatchOrder to Model::Functions::ReceiveStatus {
            doc /* Status comes back after the order is sent. */
        }
        allocate AnswerCall to CallHandlingSystem;
        allocate RecordIncident to CallHandlingSystem;
        allocate SelectResponders to DispatchSystem;
        allocate ReceiveStatus to DispatchSystem;
        allocate SendDispatchOrder to ResponderNotificationSystem;
        allocate AnswerCall to receiveCall;
        allocate RecordIncident to recordIncident;
        allocate SelectResponders to dispatchResponders;
        allocate SendDispatchOrder to dispatchResponders;
        allocate ReceiveStatus to respondToIncident;
    }
    package Requirements {
        requirement <'REQ-1'> AnswerEmergencyCalls {
            doc /*
             * The call handling system shall answer 911 calls and capture the incident details.
             */
        }
        requirement <'REQ-2'> DispatchResponders {
            doc /* The dispatch system shall select responders for each recorded incident. */
        }
        requirement <'REQ-3'> NotifyResponders {
            doc /*
             * The responder notification system shall deliver each dispatch order to the selected responders and return their status.
             */
        }
    }
}

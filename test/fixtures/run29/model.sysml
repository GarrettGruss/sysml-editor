package Model {
    private import DoDAF::*;
    package Dispatch {
        @ArchitectureDescription { purpose = "Describe how the emergency dispatch system takes 911 calls and sends responders to incidents."; scope = "911 call answering, incident creation, responder dispatch and status tracking for one public safety answering point."; dateModified = "2026-12-02"; }
        doc /*
         * Emergency dispatch architecture: answers 911 calls, creates incidents and sends responders to them.
         */
        package Capabilities {
            #Capability part def EmergencyResponse {
                @Vision { text = "Every emergency caller reaches help quickly and the right responders arrive."; }
                doc /* Overall ability to turn an emergency call into a responder on scene. */
            }
            #Capability part def CallHandling :> EmergencyResponse {
                @Vision { text = "Every 911 call is answered and located within seconds."; }
                doc /* Ability to answer and locate 911 calls. */
            }
            #Capability part def ResponderDispatch :> EmergencyResponse {
                @Vision { text = "The nearest suitable responders are sent to each incident."; }
                doc /* Ability to select and send responders to an incident. */
            }
            #Capability part def IncidentTracking :> EmergencyResponse {
                @Vision { text = "Dispatchers always know where every responder is and what it is doing."; }
                doc /* Ability to follow responder status until the incident closes. */
            }
        }
        package Operational {
            private import Model::Dispatch::Data::EmergencyCall;
            private import Model::Dispatch::Data::IncidentRecord;
            private import Model::Dispatch::Data::DispatchOrder;
            private import Model::Dispatch::Data::StatusUpdate;
            #OperationalPerformer part def Caller {
                doc /* A member of the public who reports an emergency by calling 911. */
            }
            #OperationalPerformer part def CallTaker {
                doc /* Answers 911 calls and records the incident details. */
            }
            #OperationalPerformer part def Dispatcher {
                doc /* Selects responder units and sends them to an incident. */
            }
            #OperationalPerformer part def Responder {
                doc /* A police, fire or medical unit that goes to the incident. */
            }
            #Organization part def Psap {
                doc /*
                 * Public safety answering point: the centre that receives 911 calls and dispatches.
                 */
                part callTaker : CallTaker {
                    doc /* Call takers staffing the PSAP. */
                }
                part dispatcher : Dispatcher {
                    doc /* Dispatchers staffing the PSAP. */
                }
            }
            #Organization part def ResponderAgency {
                doc /* Police, fire and emergency medical agencies that supply responder units. */
                part unit : Responder {
                    doc /* Responder units belonging to the agency. */
                }
            }
            part def DispatchOperations {
                doc /*
                 * The operational nodes that take part in handling an emergency, with their exchanges.
                 */
                part caller : Caller {
                    doc /* The person reporting the emergency. */
                }
                part callTaker : CallTaker {
                    doc /* The call taker answering the call. */
                }
                part dispatcher : Dispatcher {
                    doc /* The dispatcher assigning units. */
                }
                part responder : Responder {
                    doc /* The responder unit sent to the incident. */
                }
                connect caller to callTaker;
                connect callTaker to dispatcher;
                connect dispatcher to responder;
                #OperationalExchange flow emergencyCall of EmergencyCall from caller to callTaker {
                    doc /* The caller reports the emergency. */
                }
                #OperationalExchange flow incidentRecord of IncidentRecord from callTaker to dispatcher {
                    doc /* The call taker hands the incident to the dispatcher. */
                }
                #OperationalExchange flow dispatchOrder of DispatchOrder from dispatcher to responder {
                    doc /* The dispatcher sends a unit to the incident. */
                }
                #OperationalExchange flow statusUpdate of StatusUpdate from responder to dispatcher {
                    doc /* The responder reports status back. */
                }
                message reportEmergencyMsg of EmergencyCall from caller to callTaker;
                then message handOverIncidentMsg of IncidentRecord from callTaker to dispatcher;
                then message sendUnitMsg of DispatchOrder from dispatcher to responder;
                then message reportStatusMsg of StatusUpdate from responder to dispatcher;
            }
            #OperationalActivity action def HandleEmergency {
                doc /* Handle an emergency from the 911 call to the incident being closed. */
                action answerCall {
                    doc /* Answer the 911 call and get the location. */
                }
                action assessIncident {
                    doc /* Determine incident type and priority. */
                }
                first answerCall then assessIncident;
                action dispatchUnit {
                    doc /* Select and send a responder unit. */
                }
                first assessIncident then dispatchUnit;
                action attendScene {
                    doc /* Travel to the scene and resolve the incident. */
                }
                first dispatchUnit then attendScene;
                action closeIncident {
                    doc /* Record the outcome and close the incident. */
                }
                first attendScene then closeIncident;
                flow callToAssess of EmergencyCall from answerCall to assessIncident;
                flow incidentToDispatch of IncidentRecord from assessIncident to dispatchUnit;
                flow orderToScene of DispatchOrder from dispatchUnit to attendScene;
                flow statusToClose of StatusUpdate from attendScene to closeIncident;
            }
        }
        package Systems {
            private import Model::Dispatch::Standards::NenaI3;
            private import Model::Dispatch::Standards::P25;
            private import Model::Dispatch::Data::EmergencyCall;
            private import Model::Dispatch::Data::DispatchOrder;
            private import Model::Dispatch::Data::StatusUpdate;
            private import Model::Dispatch::Data::IncidentRecord;
            private import Model::Dispatch::Operational::HandleEmergency::answerCall;
            private import Model::Dispatch::Operational::HandleEmergency::assessIncident;
            private import Model::Dispatch::Operational::HandleEmergency::dispatchUnit;
            private import Model::Dispatch::Operational::HandleEmergency::closeIncident;
            private import Model::Dispatch::Needs::AnswerCallQuickly;
            private import Model::Dispatch::Needs::DispatchWithinSixtySeconds;
            private import Model::Dispatch::Needs::TrackUnitStatus;
            #System part def EmergencySystem {
                doc /* Generic emergency dispatch system element. */
            }
            #System part def CallSystem :> EmergencySystem {
                doc /* Receives 911 calls and delivers caller number and location. */
                ref item nena : NenaI3 {
                    doc /* Call delivery follows NENA i3. */
                }
            }
            #System part def CadSystem :> EmergencySystem {
                doc /*
                 * Computer-aided dispatch: records incidents, recommends units and tracks status.
                 */
            }
            #System part def RadioSystem :> EmergencySystem {
                doc /*
                 * Land mobile radio network that carries orders and status between dispatch and units.
                 */
                ref item p25 : P25 {
                    doc /* Radio interface follows Project 25. */
                }
            }
            part def DispatchSystems {
                doc /* The systems of the dispatch centre and their interfaces. */
                part callSystem : CallSystem {
                    doc /* The 911 call handling system. */
                }
                part cadSystem : CadSystem {
                    doc /* The computer-aided dispatch system. */
                }
                part radioSystem : RadioSystem {
                    doc /* The responder radio system. */
                }
                connect callSystem to cadSystem;
                connect cadSystem to radioSystem;
                flow callData of EmergencyCall from callSystem to cadSystem {
                    doc /* Call number and location pass to dispatch. */
                }
                flow orderData of DispatchOrder from cadSystem to radioSystem {
                    doc /* Dispatch orders go out over radio. */
                }
                flow statusData of StatusUpdate from radioSystem to cadSystem {
                    doc /* Unit status returns to dispatch. */
                }
                message callDataMsg of EmergencyCall from callSystem to cadSystem;
                then message orderDataMsg of DispatchOrder from cadSystem to radioSystem;
                then message statusDataMsg of StatusUpdate from radioSystem to cadSystem;
            }
            part dispatchSystems : DispatchSystems {
                doc /* The deployed dispatch centre systems. */
            }
            #SystemFunction action receiveCall {
                doc /* Receive a 911 call and deliver its number and location. */
            }
            #SystemFunction action createIncident {
                doc /* Create an incident record from call data. */
            }
            #SystemFunction action recommendUnit {
                doc /* Recommend the nearest suitable unit for an incident. */
            }
            #SystemFunction action transmitOrder {
                doc /* Transmit a dispatch order to the unit by radio. */
            }
            #SystemFunction action trackStatus {
                doc /* Receive unit status reports and update the incident. */
            }
            flow callToIncident of EmergencyCall from receiveCall to createIncident;
            flow incidentToUnit of IncidentRecord from createIncident to recommendUnit;
            flow unitToOrder of DispatchOrder from recommendUnit to transmitOrder;
            flow orderToStatus of StatusUpdate from transmitOrder to trackStatus;
            allocate receiveCall to CallSystem;
            allocate createIncident to CadSystem;
            allocate recommendUnit to CadSystem;
            allocate transmitOrder to RadioSystem;
            allocate trackStatus to CadSystem;
            allocate receiveCall to answerCall;
            allocate createIncident to assessIncident;
            allocate recommendUnit to dispatchUnit;
            allocate transmitOrder to dispatchUnit;
            allocate trackStatus to closeIncident;
            satisfy AnswerCallQuickly by CallSystem;
            satisfy DispatchWithinSixtySeconds by CadSystem;
            satisfy TrackUnitStatus by RadioSystem;
        }
        package Standards {
            #Standard item def NenaI3 {
                doc /* NENA i3 standard for next generation 911 call delivery. */
                attribute id = "NENA-STA-010";
            }
            #Standard item def P25 {
                doc /* APCO Project 25 standard for responder land mobile radio. */
                attribute id = "TIA-102";
            }
        }
        package Data {
            private import ScalarValues::String;
            private import ScalarValues::Integer;
            item def EmergencyCall {
                doc /* A 911 call with the caller's number and reported location. */
                attribute callerNumber : String {
                    doc /* Telephone number of the caller. */
                }
                attribute location : String {
                    doc /* Reported or automatically located position of the caller. */
                }
            }
            item def IncidentRecord {
                doc /* The incident created from a call: type, priority and location. */
                attribute incidentType : String {
                    doc /* Kind of incident such as fire or medical. */
                }
                attribute priority : Integer {
                    doc /* Priority from 1 (highest) to 5. */
                }
            }
            item def DispatchOrder {
                doc /* An order that assigns a responder unit to an incident. */
                attribute unitId : String {
                    doc /* Identifier of the responder unit assigned. */
                }
            }
            item def StatusUpdate {
                doc /* A responder status report such as en route, on scene or cleared. */
                attribute status : String {
                    doc /* Reported status of the responder. */
                }
            }
        }
        package Needs {
            requirement <'REQ-1'> AnswerCallQuickly {
                doc /*
                 * The call system shall deliver 90 percent of 911 calls to a call taker within 10 seconds of arrival.
                 */
            }
            requirement <'REQ-2'> DispatchWithinSixtySeconds {
                doc /*
                 * The dispatch system shall transmit a dispatch order within 60 seconds of the incident record being created for priority 1 incidents.
                 */
            }
            requirement <'REQ-3'> TrackUnitStatus {
                doc /*
                 * The dispatch system shall show each responder unit's status within 5 seconds of the unit reporting it.
                 */
            }
        }
    }
}

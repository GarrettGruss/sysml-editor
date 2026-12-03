package Model {
    private import DoDAF::*;
    package EmergencyDispatch {
        private import ScalarValues::String;
        private import ScalarValues::Integer;
        @ArchitectureDescription { purpose = "Describe the operational and system architecture of a 911 emergency dispatch capability so that stakeholders can agree on how calls are answered and responders are sent."; scope = "From receipt of a 911 call at the public safety answering point to the arrival status of dispatched police, fire and EMS units."; viewpointName = "Emergency Dispatch Architecture Description"; dateCreated = "2026-12-01"; }
        doc /*
         * DoDAF 2.02 architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
         */
        #Capability part def EmergencyResponseCapability {
            @Vision { text = "Every 911 caller reaches help quickly and the right responders arrive at the incident."; }
            doc /*
             * Ability to receive an emergency report from the public and bring the right responders to the incident.
             */
        }
        #Capability part def CallHandlingCapability :> EmergencyResponseCapability {
            @Vision { text = "Calls are answered and the caller location is known within seconds."; }
            doc /*
             * Ability to answer a 911 call, locate the caller and record the emergency.
             */
        }
        #Capability part def ResponderDispatchCapability :> EmergencyResponseCapability {
            @Vision { text = "The nearest suitable unit is sent and tracked until the incident is closed."; }
            doc /*
             * Ability to select, assign and track police, fire and EMS units for an incident.
             */
        }
        #OperationalPerformer part def Caller {
            doc /* A member of the public who reports an emergency by calling 911. */
        }
        #OperationalPerformer part def CallTaker {
            doc /*
             * Operator who answers 911 calls, interviews the caller and records the incident.
             */
        }
        #OperationalPerformer part def Dispatcher {
            doc /*
             * Operator who selects responders for an incident, sends them and follows their status.
             */
        }
        #OperationalPerformer part def FieldResponder {
            doc /*
             * Police, fire or EMS unit that travels to an incident and reports its status.
             */
        }
        #Organization part def PublicSafetyAnsweringPoint {
            doc /* Organization that operates the 911 call center and the dispatch floor. */
        }
        #Organization part def PoliceDepartment {
            doc /* Organization that provides police units to incidents. */
        }
        #Organization part def FireAndEmsAgency {
            doc /*
             * Organization that provides fire and emergency medical units to incidents.
             */
        }
        #OperationalActivity action def HandleEmergency {
            doc /*
             * Top-level operational activity from receiving a 911 call to closing the incident.
             */
            #OperationalActivity action AnswerCall {
                doc /* Answer the incoming 911 call and interview the caller. */
            }
            #OperationalActivity action ClassifyIncident {
                doc /* Determine the type, location and priority of the incident. */
            }
            first AnswerCall then ClassifyIncident;
            #OperationalActivity action SelectResponders {
                doc /* Choose the police, fire or EMS units best placed to respond. */
            }
            first ClassifyIncident then SelectResponders;
            #OperationalActivity action DispatchUnits {
                doc /* Notify the selected units and send them to the incident location. */
            }
            first SelectResponders then DispatchUnits;
            #OperationalActivity action TrackIncident {
                doc /* Follow unit status from en route to on scene to incident closed. */
            }
            first DispatchUnits then TrackIncident;
        }
        #System part def CallHandlingSystem {
            doc /*
             * Telephony and call-taking system that receives 911 calls and provides the caller location.
             */
            ref item callStandard : NenaI3;
        }
        #System part def ComputerAidedDispatchSystem {
            doc /*
             * Dispatch software that records incidents, recommends units and tracks their status.
             */
            ref item alertStandard : CapCommonAlertingProtocol;
        }
        #System part def RadioNetwork {
            doc /*
             * Voice and data radio network that carries dispatch orders and unit status to the field.
             */
            ref item radioStandard : P25Radio;
        }
        #System part def VehicleTerminal {
            doc /*
             * In-vehicle terminal that shows dispatch orders and sends unit status and position.
             */
        }
        #SystemFunction action def ReceiveCall {
            doc /* Accept an incoming 911 call and present it to a call taker. */
        }
        #SystemFunction action def LocateCaller {
            doc /* Obtain the caller position from the network and display it. */
        }
        #SystemFunction action def RecommendUnits {
            doc /* Rank available units by distance, type and status for an incident. */
        }
        #SystemFunction action def SendDispatchOrder {
            doc /* Transmit a dispatch order to a unit over the radio network. */
        }
        #SystemFunction action def TrackUnitStatus {
            doc /* Receive unit status and position reports and update the incident record. */
        }
        allocate ReceiveCall to CallHandlingSystem;
        allocate LocateCaller to CallHandlingSystem;
        allocate RecommendUnits to ComputerAidedDispatchSystem;
        allocate SendDispatchOrder to RadioNetwork;
        allocate TrackUnitStatus to ComputerAidedDispatchSystem;
        allocate ReceiveCall to HandleEmergency.AnswerCall;
        allocate LocateCaller to HandleEmergency.ClassifyIncident;
        allocate RecommendUnits to HandleEmergency.SelectResponders;
        allocate SendDispatchOrder to HandleEmergency.DispatchUnits;
        allocate TrackUnitStatus to HandleEmergency.TrackIncident;
        item def IncidentReport {
            doc /* Record of an emergency: what happened, where and how urgent it is. */
            attribute incidentType : String {
                doc /* Kind of emergency such as fire, medical or crime. */
            }
            attribute priority : Integer {
                doc /* Urgency from 1 (highest) to 5. */
            }
        }
        item def DispatchOrder {
            doc /* Instruction that sends a unit to an incident. */
            attribute unitId : String {
                doc /* Identifier of the unit being sent. */
            }
            attribute address : String {
                doc /* Incident address the unit is sent to. */
            }
        }
        item def UnitStatusReport {
            doc /* Status and position of a responding unit. */
            attribute status : String {
                doc /* Unit state such as en route, on scene or available. */
            }
        }
        item def EmergencyCall {
            doc /* A 911 voice call with the caller number and location. */
            attribute callerNumber : String {
                doc /* Telephone number of the caller. */
            }
            attribute callerLocation : String {
                doc /* Reported or network-derived caller location. */
            }
        }
        #Standard item def NenaI3 {
            doc /* NENA i3 standard for IP-based next generation 911 call delivery. */
            attribute id = "NENA-STA-010";
        }
        #Standard item def CapCommonAlertingProtocol {
            doc /*
             * OASIS Common Alerting Protocol for exchanging emergency alerts and incident data.
             */
            attribute id = "OASIS CAP 1.2";
        }
        #Standard item def P25Radio {
            doc /*
             * APCO Project 25 digital land mobile radio standard used by public safety.
             */
            attribute id = "TIA-102";
        }
        part def DispatchOperations {
            doc /*
             * Operational context: the performers that take a 911 call and send responders, and what they exchange.
             */
            part caller : Caller;
            part callTaker : CallTaker;
            part dispatcher : Dispatcher;
            part responder : FieldResponder[1..*];
            #OperationalExchange flow callFlow of EmergencyCall from caller to callTaker {
                doc /* The caller reports the emergency to the call taker. */
            }
            #OperationalExchange flow incidentFlow of IncidentReport from callTaker to dispatcher {
                doc /* The call taker hands the classified incident to the dispatcher. */
            }
            #OperationalExchange flow orderFlow of DispatchOrder from dispatcher to responder {
                doc /* The dispatcher sends a unit to the incident. */
            }
            #OperationalExchange flow statusFlow of UnitStatusReport from responder to dispatcher {
                doc /* The responder reports status back to the dispatcher. */
            }
            message reportEmergency of EmergencyCall from caller to callTaker;
            then message handOffIncident of IncidentReport from callTaker to dispatcher;
            then message sendUnit of DispatchOrder from dispatcher to responder;
            then message reportStatus of UnitStatusReport from responder to dispatcher;
        }
        part def DispatchSystems {
            doc /*
             * System context: the systems that support call handling and dispatch, and how they connect.
             */
            part callSystem : CallHandlingSystem;
            part cad : ComputerAidedDispatchSystem;
            part radio : RadioNetwork;
            part terminal : VehicleTerminal[1..*];
            connect callSystem to cad;
            connect cad to radio;
            connect radio to terminal;
            flow incidentData of IncidentReport from callSystem to cad;
            flow orderData of DispatchOrder from cad to radio;
            flow orderDelivery of DispatchOrder from radio to terminal;
            message forwardIncident of IncidentReport from callSystem to cad;
            then message transmitOrder of DispatchOrder from cad to radio;
            then message deliverOrder of DispatchOrder from radio to terminal;
        }
        flow callToLocation of EmergencyCall from ReceiveCall to LocateCaller;
        flow locationToRecommendation of IncidentReport from LocateCaller to RecommendUnits;
        flow recommendationToOrder of DispatchOrder from RecommendUnits to SendDispatchOrder;
        flow orderToTracking of DispatchOrder from SendDispatchOrder to TrackUnitStatus;
        requirement <'R1'> AnswerWithinTenSeconds {
            doc /*
             * The system shall present 90 percent of incoming 911 calls to a call taker within 10 seconds of ring.
             */
        }
        requirement <'R2'> DispatchWithinSixtySeconds {
            doc /*
             * The system shall issue a dispatch order for a priority 1 incident within 60 seconds of call answer.
             */
        }
        requirement <'R3'> LocateCallerWithin50Meters {
            doc /*
             * The system shall display the caller location to within 50 meters for wireless calls where the network provides it.
             */
        }
        requirement <'R4'> StatusUpdateEveryThirtySeconds {
            doc /*
             * The system shall update the position of each dispatched unit at least every 30 seconds.
             */
        }
        satisfy AnswerWithinTenSeconds by ReceiveCall;
        satisfy DispatchWithinSixtySeconds by RecommendUnits;
        satisfy LocateCallerWithin50Meters by LocateCaller;
        satisfy StatusUpdateEveryThirtySeconds by TrackUnitStatus;
        allocate ReceiveCall to DispatchSystems.callSystem;
        allocate LocateCaller to DispatchSystems.callSystem;
        allocate RecommendUnits to DispatchSystems.cad;
        allocate SendDispatchOrder to DispatchSystems.radio;
        allocate TrackUnitStatus to DispatchSystems.cad;
    }
}

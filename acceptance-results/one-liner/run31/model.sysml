package Model {
    private import DoDAF::*;
    doc /*
     * DoDAF 2.02 architecture of an emergency dispatch system that takes 911 calls and sends responders to incidents.
     */
    @ArchitectureDescription { purpose = "Describe an emergency dispatch system that takes 911 calls and sends responders to incidents."; scope = "911 call handling and responder dispatch."; dateModified = "2026-12-03"; }
    package Capabilities {
        private import DoDAF::*;
        #Capability part def EmergencyResponse {
            @Vision { text = "Every 911 call is answered and the right responders reach the incident."; }
            doc /* Capability to take 911 calls and send responders to incidents. */
        }
        #Capability part def CallHandling :> EmergencyResponse {
            @Vision { text = "Every 911 call is answered and its incident recorded."; }
            doc /* Capability to answer 911 calls and capture incident details. */
        }
        #Capability part def ResponderDispatch :> EmergencyResponse {
            @Vision { text = "The right responder is sent to every incident."; }
            doc /* Capability to send responders to an incident. */
        }
    }
    package Operational {
        private import DoDAF::*;
        private import Model::Data::Call;
        private import Model::Data::IncidentReport;
        private import Model::Data::DispatchOrder;
        #OperationalPerformer part def CallTaker {
            doc /* Person who answers 911 calls and records the incident. */
        }
        #OperationalPerformer part def Dispatcher {
            doc /* Person who selects and sends responders to an incident. */
        }
        #OperationalPerformer part def Caller {
            doc /* Member of the public who places a 911 call. */
        }
        #OperationalPerformer part def Responder {
            doc /* Police, fire or medical unit sent to an incident. */
        }
        #Organization part def Psap {
            doc /*
             * Public safety answering point: the center that takes calls and dispatches.
             */
            part callTaker : CallTaker {
                doc /* Call taker working in the PSAP. */
            }
            part dispatcher : Dispatcher {
                doc /* Dispatcher working in the PSAP. */
            }
        }
        #Organization part def ResponderAgency {
            doc /* Police, fire or medical agency that fields responders. */
            part unit : Responder {
                doc /* Responder unit fielded by the agency. */
            }
        }
        part def EmergencyOperations {
            doc /*
             * Operational context: the performers of 911 call handling and dispatch and their exchanges.
             */
            part caller : Caller {
                doc /* The person calling 911. */
            }
            part callTaker : CallTaker {
                doc /* The call taker answering the call. */
            }
            part dispatcher : Dispatcher {
                doc /* The dispatcher sending responders. */
            }
            part responder : Responder {
                doc /* The responder unit sent to the incident. */
            }
            #OperationalExchange flow emergencyCall of Call from caller to callTaker {
                doc /* The caller places a 911 call to the call taker. */
            }
            #OperationalExchange flow incidentReport of IncidentReport from callTaker to dispatcher {
                doc /* The call taker passes the incident report to the dispatcher. */
            }
            #OperationalExchange flow dispatchOrder of DispatchOrder from dispatcher to responder {
                doc /* The dispatcher sends a dispatch order to the responder. */
            }
            message emergencyCallMsg of Call from caller to callTaker;
            then message incidentReportMsg of IncidentReport from callTaker to dispatcher;
            then message dispatchOrderMsg of DispatchOrder from dispatcher to responder;
            connect caller to callTaker;
            connect callTaker to dispatcher;
            connect dispatcher to responder;
        }
        part operations : EmergencyOperations {
            doc /* The emergency response operational context. */
        }
        #OperationalActivity action def HandleEmergency {
            doc /* Take a 911 call and send responders to the incident. */
            action answerCall {
                doc /* Answer the 911 call. */
            }
            action recordIncident {
                doc /* Record the incident reported by the caller. */
            }
            first answerCall then recordIncident;
            action dispatchUnit {
                doc /* Select a responder unit and send it to the incident. */
            }
            first recordIncident then dispatchUnit;
            action respondToIncident {
                doc /* Travel to the incident and respond. */
            }
            first dispatchUnit then respondToIncident;
            flow reportFlow of IncidentReport from recordIncident to dispatchUnit;
            flow orderFlow of DispatchOrder from dispatchUnit to respondToIncident;
        }
    }
    package Systems {
        private import DoDAF::*;
        private import Model::Standards::Nena;
        private import Model::Data::IncidentReport;
        private import Model::Data::DispatchOrder;
        #System part def EmergencySystem {
            doc /* Generic system of the emergency dispatch architecture. */
        }
        #System part def CallSystem :> EmergencySystem {
            doc /*
             * Receives 911 calls and delivers them with caller location to call takers.
             */
            ref item nena : Nena {
                doc /* Call delivery follows the NENA i3 standard. */
            }
        }
        #System part def DispatchSystem :> EmergencySystem {
            doc /* Computer-aided dispatch system that records incidents and assigns units. */
        }
        #System part def MobileTerminal :> EmergencySystem {
            doc /* Terminal in a responder vehicle that receives dispatch orders. */
        }
        part def DispatchSystems {
            doc /* The systems of emergency dispatch and their interfaces. */
            part callSystem : CallSystem {
                doc /* The call handling system. */
            }
            part dispatchSystem : DispatchSystem {
                doc /* The dispatch system. */
            }
            part mobileTerminal : MobileTerminal {
                doc /* The responder mobile terminal. */
            }
            flow callData of IncidentReport from callSystem to dispatchSystem {
                doc /* Call system passes the incident report to the dispatch system. */
            }
            flow orderData of DispatchOrder from dispatchSystem to mobileTerminal {
                doc /* Dispatch system sends the dispatch order to the mobile terminal. */
            }
            connect callSystem to dispatchSystem;
            connect dispatchSystem to mobileTerminal;
            message callDataMsg of IncidentReport from callSystem to dispatchSystem;
            then message orderDataMsg of DispatchOrder from dispatchSystem to mobileTerminal;
        }
        part dispatchSystems : DispatchSystems {
            doc /* The emergency dispatch systems. */
        }
    }
    package Standards {
        private import DoDAF::*;
        #Standard item def Nena {
            doc /* NENA i3 standard for next-generation 911 call handling. */
            attribute id = "NENA-i3";
        }
    }
    package Data {
        private import ScalarValues::String;
        item def IncidentReport {
            doc /* Description of an incident as taken from a call. */
            attribute location : String {
                doc /* Address or coordinates of the incident. */
            }
            attribute description : String {
                doc /* What the caller reports. */
            }
        }
        item def DispatchOrder {
            doc /* Instruction sending a responder to an incident. */
            attribute unitId : String {
                doc /* Identifier of the responder unit sent. */
            }
        }
        item def Call {
            doc /* A 911 call with voice and caller location. */
            attribute callerNumber : String {
                doc /* Telephone number of the caller. */
            }
        }
    }
    package Functions {
        private import DoDAF::*;
        private import Model::Data::IncidentReport;
        private import Model::Data::DispatchOrder;
        private import Model::Systems::CallSystem;
        private import Model::Systems::DispatchSystem;
        private import Model::Systems::MobileTerminal;
        private import Model::Operational::HandleEmergency::answerCall;
        private import Model::Operational::HandleEmergency::recordIncident;
        private import Model::Operational::HandleEmergency::dispatchUnit;
        private import Model::Operational::HandleEmergency::respondToIncident;
        #SystemFunction action receiveCall {
            doc /* Receive a 911 call and present it with caller location. */
        }
        #SystemFunction action logIncident {
            doc /* Record the incident in the dispatch system. */
        }
        #SystemFunction action assignUnit {
            doc /* Select a responder unit for the incident. */
        }
        #SystemFunction action notifyUnit {
            doc /* Show the dispatch order to the responder in the vehicle. */
        }
        flow incidentFlow of IncidentReport from receiveCall to logIncident;
        flow assignFlow of IncidentReport from logIncident to assignUnit;
        flow notifyFlow of DispatchOrder from assignUnit to notifyUnit;
        allocate receiveCall to CallSystem;
        allocate logIncident to DispatchSystem;
        allocate assignUnit to DispatchSystem;
        allocate notifyUnit to MobileTerminal;
        allocate receiveCall to answerCall;
        allocate logIncident to recordIncident;
        allocate assignUnit to dispatchUnit;
        allocate notifyUnit to respondToIncident;
    }
}

package Model {
    doc /* Emergency dispatch architecture: receives 911 calls and dispatches responders to incidents. */
    private import DoDAF::*;
    private import ScalarValues::*;

    @ArchitectureDescription { purpose = "Describe how 911 calls are taken and responders dispatched."; scope = "Call intake, incident triage, dispatch, and responder tracking for one emergency dispatch center."; }

    package Capabilities {
        #Capability part def EmergencyCallHandling { doc /* Receive and answer emergency calls. */ @Vision { text = "Every 911 call is answered quickly and located accurately."; } }
        #Capability part def ResponderDispatch { doc /* Assign and send responders to incidents. */ @Vision { text = "The nearest suitable responder reaches every incident fast."; } }
    }

    package Operational {
        item def EmergencyCall { doc /* A 911 call with caller and location data. */ attribute location : String; attribute nature : String; }
        item def DispatchOrder { doc /* Order sending a unit to an incident. */ attribute incidentId : String; attribute unitId : String; }
        item def StatusReport { doc /* Responder status update. */ attribute unitId : String; attribute status : String; }

        #OperationalPerformer part def Caller { doc /* Member of the public reporting an emergency. */ }
        #OperationalPerformer #Organization part def CallTaker { doc /* Dispatch center operator answering 911 calls. */ }
        #OperationalPerformer #Organization part def Dispatcher { doc /* Dispatch center operator assigning responders. */ }
        #OperationalPerformer #Organization part def Responder { doc /* Police, fire or medical unit sent to incidents. */ }

        #OperationalActivity action def ReceiveCall { doc /* Answer a 911 call and capture caller details. */ }
        #OperationalActivity action def CreateIncident { doc /* Record incident type and location. */ }
        #OperationalActivity action def SelectResponder { doc /* Choose the best available unit. */ }
        #OperationalActivity action def DispatchUnit { doc /* Send the order to the unit. */ }
        #OperationalActivity action def TrackIncident { doc /* Monitor responder status until closure. */ }

        part def OperationalContext {
            doc /* Operational node connectivity. */
            part caller : Caller;
            part callTaker : CallTaker;
            part dispatcher : Dispatcher;
            part responder : Responder;
            #OperationalExchange flow callFlow of EmergencyCall from caller to callTaker { doc /* Caller reports emergency. */ }
            #OperationalExchange flow orderFlow of DispatchOrder from dispatcher to responder { doc /* Dispatch order to unit. */ }
            #OperationalExchange flow statusFlow of StatusReport from responder to dispatcher { doc /* Unit status to dispatcher. */ }
            connect caller to callTaker;
            connect callTaker to dispatcher;
            connect dispatcher to responder;
        }
    }

    package Systems {
        #System part def CallSystem { doc /* Telephony and call handling system. */ }
        #System part def CadSystem { doc /* Computer-aided dispatch system. */ }
        #System part def MobileTerminal { doc /* In-vehicle terminal for responders. */ }

        #SystemFunction action def AnswerCall { doc /* Answer and locate call. */ }
        #SystemFunction action def ManageIncident { doc /* Create and track incident record. */ }
        #SystemFunction action def RecommendUnit { doc /* Recommend nearest available unit. */ }
        #SystemFunction action def TransmitOrder { doc /* Transmit order and receive status. */ }

        part def DispatchSystem {
            doc /* System of systems. */
            part callSystem : CallSystem;
            part cad : CadSystem;
            part terminal : MobileTerminal;
            ref nenaRef : Standards::NENA_i3;
            ref p25Ref : Standards::APCO_P25;
            connect callSystem to cad;
            connect cad to terminal;
        }

        allocate AnswerCall to Operational::ReceiveCall;
        allocate ManageIncident to Operational::CreateIncident;
        allocate RecommendUnit to Operational::SelectResponder;
        allocate TransmitOrder to Operational::DispatchUnit;
        allocate ManageIncident to Operational::TrackIncident;
    }

    package Standards {
        #Standard part def NENA_i3 { doc /* NENA i3 next-generation 911 standard. */ }
        #Standard part def APCO_P25 { doc /* P25 land mobile radio standard. */ }
    }
}

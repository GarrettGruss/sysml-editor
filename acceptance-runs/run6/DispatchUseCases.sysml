package DispatchUseCases {
  private import EmergencyDispatch::*;
  use case def LocateCaller { doc /* Find where the caller is. */ }
  use case def ReportEmergency {
    doc /* A caller reports an emergency to the dispatch system. */
    subject dispatchSystem : DispatchCentre;
    actor caller : Caller;
    actor dispatcher : Dispatcher;
    include use case locate : LocateCaller;
  }
}

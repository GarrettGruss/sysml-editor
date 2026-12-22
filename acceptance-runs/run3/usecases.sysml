package DispatchUseCases {
  private import EmergencyDispatch::*;
  doc /* Use cases of the dispatch system. */
  use case def LocateCaller { doc /* Find where the caller is. */ }
  use case def ReportEmergency {
    doc /* A caller reports an emergency. */
    subject dispatchSystem : DispatchCentre;
    actor caller : Caller;
    actor dispatcher : Dispatcher;
    include use case locate : LocateCaller;
  }
}

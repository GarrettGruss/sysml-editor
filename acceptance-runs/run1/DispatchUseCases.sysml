package DispatchUseCases {
  private import EmergencyDispatch::*;
  use case def LocateCaller {
    doc /* Determine where the caller is. */
  }
  use case def ReportEmergency {
    doc /* A caller reports an emergency. */
    subject dispatchSystem : DispatchSystem;
    actor caller : Caller;
    actor dispatcher : Dispatcher;
    include use case locateCaller : LocateCaller;
  }
}

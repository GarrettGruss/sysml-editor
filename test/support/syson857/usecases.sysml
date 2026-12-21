package DispatchUseCases {
  private import EmergencyDispatch::*;
  doc /* Use cases of the emergency dispatch system. */
  use case def LocateCaller {
    doc /* Find where the caller is. */
    subject dispatchSystem : EmergencyDispatchSystem;
  }
  use case def ReportEmergency {
    doc /* A caller reports an emergency. */
    subject dispatchSystem : EmergencyDispatchSystem;
    actor caller : Caller;
    actor dispatcher : Dispatcher;
    include use case locate : LocateCaller;
  }
}

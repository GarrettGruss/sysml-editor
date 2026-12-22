package DispatchUseCases {
  private import EmergencyDispatch::*;
  doc /* Use cases of the dispatch system. */
  use case def LocateCallerUseCase {
    doc /* Find where the caller is. */
    subject dispatchSystem : DispatchSystem;
    actor caller : Caller;
  }
  use case def ReportEmergency {
    doc /* A caller reports an emergency. */
    subject dispatchSystem : DispatchSystem;
    actor caller : Caller;
    actor dispatcher : Dispatcher;
    include use case locate : LocateCallerUseCase;
  }
}

package DispatchUseCases {
 private import Model::Systems::DispatchSystem;
 private import Model::Operations::Caller;
 private import Model::Operations::Dispatcher;
 use case def ReportEmergency {
  doc /* A caller reports an emergency to the dispatch system. */
  subject dispatchSystem : DispatchSystem;
  actor caller : Caller;
  actor dispatcher : Dispatcher;
  include use case locateCaller : LocateCaller;
 }
 use case def LocateCaller {
  doc /* Find where the caller is. */
 }
}

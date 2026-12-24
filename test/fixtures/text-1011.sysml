package TextFix {
  package Fn { package Editing { action def SaveDiagram { doc /* Reads the file on disk and decides what to do with it before it writes anything at all, and then tells the modeler. */ in item snap : Snapshot; in item request : Snapshot; out item result : Snapshot; out item report : Snapshot; } } }
  package Other { package Editing { action def Plain; } action def SaveDiagram; }
  item def Snapshot;
  item def UserAction;
  item def ScreenUpdateWithALongName;
  part def Modeler; part def Host;
  port def P;
  interface def Link { end a : P; end b : P; }
  action def Flow1 {
    doc /* One user saves a diagram and the host answers with a screen update, going back and forth between the two lanes. */
    part modeler : Modeler { perform action press : Fn::Editing::SaveDiagram; perform action same : Other::SaveDiagram; }
    part host : Host { perform action reply : Fn::Editing::SaveDiagram; }
    first start then modeler.press;
    succession flow saveCommand of UserAction from modeler.press.result to host.reply.snap;
    succession flow conflictQuestion of ScreenUpdateWithALongName from host.reply.report to modeler.same.snap;
    first modeler.same then done;
  }
  part def Whole {
    part a : Modeler { port pa : P; }
    part b : Host { port pb : P; }
    interface link : Link connect a.pa to b.pb;
  }
}

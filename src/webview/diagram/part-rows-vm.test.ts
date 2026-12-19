import { describe, expect, it } from "vitest";
import { ModelIndex } from "../../model/index.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";

const MODEL = `package P {
  part def Dispatcher;
  part def Ambulance;
  part def Arch { part dispatcher : Dispatcher; part ambulance : Ambulance; }
}`;

describe("part rows in the view model (issue 681)", () => {
  it("each part row names its part usage, and its composition line names the row", () => {
    const ix = new ModelIndex();
    ix.setDocument("file:///ws/m.sysml", MODEL);
    const doc = parseDiagram(JSON.stringify({ version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Arch" }, { id: "n2", ref: "P::Dispatcher" }, { id: "n3", ref: "P::Ambulance" }], edges: [] }));
    if (!doc.ok) throw new Error(JSON.stringify(doc.problems));
    const vm = buildViewModel(doc.doc, resolveDiagram(doc.doc, ix), ix);
    const arch = vm.nodes.find((n) => n.id === "n1")!;
    const rows = Object.values(arch.compartments?.find((c) => c.title === "parts")?.rows ?? {});
    expect(rows.map((r) => r.qualifiedName)).toEqual(["P::Arch::dispatcher", "P::Arch::ambulance"]);
    expect(rows[0]!.props.type).toBe("Dispatcher");
    const comps = vm.edges.filter((e) => e.style === "composition");
    expect(comps.map((e) => e.ownerRow).sort()).toEqual(["P::Arch::ambulance", "P::Arch::dispatcher"]);
  });
});

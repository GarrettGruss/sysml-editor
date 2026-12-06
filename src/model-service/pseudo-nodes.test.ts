import { describe, expect, test } from "vitest";
import { FakeHost } from "./fake-host.js";
import { ModelService, type OpOk } from "./service.js";
import { paletteFor } from "../diagram/palette.js";

const U = "file:///w/m.sysml";
const D = "file:///w/d.sysmld";
function setup(model: string, d?: string) {
  const host = new FakeHost();
  host.addDocument(U, model);
  if (d) host.addDiagram(D, d, true);
  return { host, svc: new ModelService(host), q: (qn: string) => host.index.findByQualifiedName(qn)[0]! };
}
const ok = (r: { ok: boolean }): OpOk => {
  expect(r.ok, JSON.stringify(r)).toBe(true);
  return r as OpOk;
};
const diagram = JSON.stringify({ version: 1, kind: "actionFlow", root: "P::A", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::A" }, { id: "n2", ref: "P::A::a", parent: "n1" }], edges: [] });

describe("start and done nodes", () => {
  test("the Action Flow palette offers Start and Done", () => {
    expect(paletteFor("actionFlow").map((i) => i.label).slice(0, 3)).toEqual(["Action", "Start", "Done"]);
  });
  test("start is saved as `first start;` in one edit and drawn at the placement; undo-able as one change", async () => {
    const { host, svc, q } = setup("package P { action def A { action a; } }", diagram);
    ok(await svc.addElement(q("P::A"), { kind: "start" }, { diagram: D, placement: { diagram: D, parentNode: "n1", x: 12, y: 34 } }));
    expect(host.disk.get(U)).toMatch(/\{\s*first start;\s*action a;/);
    expect(host.applied).toHaveLength(1);
    const doc = host.diagramOnDisk(D);
    expect(doc.nodes.find((n) => n.locator?.kind === "start")).toMatchObject({ x: 12, y: 34, parent: "n1" });
  });
  test("done follows the last node; a second one and a done with nothing to follow are refused", async () => {
    const { host, svc, q } = setup("package P { action def A { action a; } action def B; }");
    ok(await svc.addElement(q("P::A"), { kind: "done" }));
    expect(host.disk.get(U)).toMatch(/action a;\s*then done;\s*\}/);
    const again = await svc.addElement(q("P::A"), { kind: "done" });
    expect(again.ok).toBe(false);
    const empty = await svc.addElement(q("P::B"), { kind: "done" });
    expect(empty.ok).toBe(false);
    expect(host.applied).toHaveLength(1);
  });
  test("only an action can have them", async () => {
    const { svc, q } = setup("package P { part def X; }");
    const r = await svc.addElement(q("P::X"), { kind: "start" });
    expect(r.ok).toBe(false);
  });
  test("an item with a direction is written before the keyword", async () => {
    const { host, svc, q } = setup("package P { item def Parcel; action def A; }");
    ok(await svc.addElement(q("P::A"), { kind: "item", name: "parcel", type: "Parcel", direction: "in" }));
    expect(host.disk.get(U)).toContain("in item parcel : Parcel;");
    const bad = await svc.addElement(q("P::A"), { kind: "action", name: "x", direction: "in" });
    expect(bad.ok).toBe(false);
  });
});

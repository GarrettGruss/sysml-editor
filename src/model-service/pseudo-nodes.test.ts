import { describe, expect, test } from "vitest";
import { FakeHost } from "./fake-host.js";
import { ModelService, type OpOk } from "./service.js";
import { paletteFor } from "../diagram/palette.js";

const U = "file:///w/m.sysml";
const D = "file:///w/d.sysmld";
async function setup(model: string, d?: string) {
  const host = new FakeHost();
  await host.addDocument(U, model);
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
    const { host, svc, q } = await setup("package P { action def A { action a; } }", diagram);
    ok(await svc.addElement(q("P::A"), { kind: "start" }, { diagram: D, placement: { diagram: D, parentNode: "n1", x: 12, y: 34 } }));
    expect(host.disk.get(U)).toMatch(/\{\s*first start;\s*action a;/);
    expect(host.applied).toHaveLength(1);
    const doc = host.diagramOnDisk(D);
    expect(doc.nodes.find((n) => n.locator?.kind === "start")).toMatchObject({ x: 12, y: 34, parent: "n1" });
  });
  test("done follows the last node; a second one and a done with nothing to follow are refused", async () => {
    const { host, svc, q } = await setup("package P { action def A { action a; } action def B; }");
    ok(await svc.addElement(q("P::A"), { kind: "done" }));
    expect(host.disk.get(U)).toMatch(/action a;\s*then done;\s*\}/);
    const again = await svc.addElement(q("P::A"), { kind: "done" });
    expect(again.ok).toBe(false);
    const empty = await svc.addElement(q("P::B"), { kind: "done" });
    expect(empty.ok).toBe(false);
    expect(host.applied).toHaveLength(1);
  });
  test("only an action can have them", async () => {
    const { svc, q } = await setup("package P { part def X; }");
    const r = await svc.addElement(q("P::X"), { kind: "start" });
    expect(r.ok).toBe(false);
  });
  test("an item with a direction is written before the keyword", async () => {
    const { host, svc, q } = await setup("package P { item def Parcel; action def A; }");
    ok(await svc.addElement(q("P::A"), { kind: "item", name: "parcel", type: "Parcel", direction: "in" }));
    expect(host.disk.get(U)).toContain("in item parcel : Parcel;");
    const bad = await svc.addElement(q("P::A"), { kind: "action", name: "x", direction: "in" });
    expect(bad.ok).toBe(false);
  });
});

describe("connectors through the service (D113, D114)", () => {
  const MODEL = "package P { port def Pw; part def Hub { port a : Pw; port b : Pw; attribute x; attribute y; part base; part kid; action act; } }";
  test("relate writes interface, bind and :> as one saved edit each; invalid pairs are refused and change nothing", async () => {
    const { host, svc, q } = await setup(MODEL);
    ok(await svc.relate(q("P::Hub::a"), q("P::Hub::b"), "interface"));
    expect(host.disk.get(U)).toContain("interface a to b;");
    ok(await svc.relate(q("P::Hub::x"), q("P::Hub::y"), "binding"));
    expect(host.disk.get(U)).toContain("bind x = y;");
    ok(await svc.relate(q("P::Hub::kid"), q("P::Hub::base"), "subsetting"));
    expect(host.disk.get(U)).toContain("part kid :> base;");
    expect(host.applied).toHaveLength(3);
    const before = host.disk.get(U);
    for (const [a, b, k] of [["P::Hub::act", "P::Hub::x", "interface"], ["P::Hub::x", "P::Hub::a", "subsetting"], ["P::Hub::act", "P::Hub::x", "binding"]] as const) {
      const r = await svc.relate(q(a), q(b), k);
      expect(r.ok, k).toBe(false);
    }
    expect(host.disk.get(U)).toBe(before);
    expect(host.applied).toHaveLength(3);
  });
  test("an interface is placed on the diagram", async () => {
    const d = JSON.stringify({ version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Hub" }, { id: "n2", ref: "P::Hub::a", parent: "n1" }, { id: "n3", ref: "P::Hub::b", parent: "n1" }], edges: [] });
    const { host, svc, q } = await setup(MODEL, d);
    ok(await svc.relate(q("P::Hub::a"), q("P::Hub::b"), "interface", { diagram: D, placement: { diagram: D } }));
    expect(host.diagramOnDisk(D).edges.some((e) => e.locator?.kind === "interface")).toBe(true);
  });
  test("the direction of a port is set, changed and removed by setProperties, one undo each; a part is refused", async () => {
    const { host, svc, q } = await setup(MODEL);
    ok(await svc.setProperties({ element: q("P::Hub::a") }, { direction: "out" }));
    expect(host.disk.get(U)).toContain("out port a : Pw;");
    ok(await svc.setProperties({ element: q("P::Hub::a") }, { direction: "inout" }));
    expect(host.disk.get(U)).toContain("inout port a : Pw;");
    ok(await svc.setProperties({ element: q("P::Hub::a") }, { direction: null }));
    expect(host.disk.get(U)).toContain("{ port a : Pw; port b");
    expect((await svc.setProperties({ element: q("P::Hub::base") }, { direction: "in" })).ok).toBe(false);
  });
});

describe("state authoring through the service (D113, D115)", () => {
  const MODEL = "package P { part def Eng { } state def Lamp { state off; state on; } }";
  test("start leads into the named state, done follows the last one; exhibit state goes into a part only", async () => {
    const { host, svc, q } = await setup(MODEL);
    ok(await svc.addElement(q("P::Lamp"), { kind: "start", target: "on" }));
    expect(host.disk.get(U)).toMatch(/entry;\s*then on;/);
    ok(await svc.addElement(q("P::Lamp"), { kind: "done" }));
    expect(host.disk.get(U)).toContain("then done;");
    expect(host.applied).toHaveLength(2);
    expect((await svc.addElement(q("P::Lamp"), { kind: "start", target: "nope" })).ok).toBe(false);
    ok(await svc.addElement(q("P::Eng"), { kind: "exhibit state", name: "running" }));
    expect(host.disk.get(U)).toContain("exhibit state running;");
    expect((await svc.addElement(q("P"), { kind: "exhibit state", name: "x" })).ok).toBe(false);
    expect((await svc.addElement(q("P::Lamp"), { kind: "exhibit state", name: "x" })).ok).toBe(false);
  });
  test("entry, do and exit are added, changed and removed as one saved edit each", async () => {
    const { host, svc, q } = await setup(MODEL);
    const t = () => ({ element: q("P::Lamp") });
    ok(await svc.stateAction(t(), "add", "entry", "warmUp"));
    expect(host.disk.get(U)).toContain("entry action warmUp;");
    ok(await svc.stateAction(t(), "set", "entry", "coolDown"));
    expect(host.disk.get(U)).toContain("entry action coolDown;");
    ok(await svc.stateAction(t(), "remove", "entry"));
    expect(host.disk.get(U)).not.toContain("entry action");
    expect(host.applied).toHaveLength(3);
    expect((await svc.stateAction(t(), "remove", "exit")).ok).toBe(false);
    expect(host.applied).toHaveLength(3);
  });
});

describe("done after control nodes (#452)", () => {
  const add = async (body: string) => {
    const { host, svc, q } = await setup(`package P { action def A { ${body} } }`);
    const r = await svc.addElement(q("P::A"), { kind: "done" });
    return { r, text: host.disk.get(U)! };
  };
  test("a trailing join, merge or decide keeps its successions: done goes at the end of the body", async () => {
    const j = await add("fork f; then a; then b; action a; then j; action b; then j; join j;");
    expect(j.r.ok).toBe(true);
    expect(j.text).toMatch(/join j;\s*then done;/);
    const m = await add("action a; merge m; then a;");
    expect(m.r.ok).toBe(true);
    expect(m.text).toMatch(/then a;\s*then done;/);
    const d = await add("action a; action b; then decide d;");
    expect(d.r.ok).toBe(true);
    expect(d.text).toMatch(/then decide d;\s*then done;/);
    expect(d.text).toContain("action b;");
  });
  test("a body that ends with a guarded branch is refused, nothing changed", async () => {
    const { r, text } = await add("action a; then decide d; if true then a;");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/guarded branch/);
    expect(text).not.toContain("done");
  });
});

import { describe, expect, test } from "vitest";
import { FakeHost } from "./fake-host.js";
import { ModelService, type OpOk } from "./service.js";

const URI = "file:///w/m.sysml";
const MODEL = `package Model {
  part def Engine;
  part def Vehicle {
    part spare;
    part engine : Engine;
  }
  part def Car { part motor : Engine; }
  part c : Car;
}
`;

async function setup() {
  const host = new FakeHost();
  await host.addDocument(URI, MODEL);
  host.addDiagram("file:///w/d.sysmld", JSON.stringify({ version: 1, kind: "general", root: "Model", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "Model::Vehicle::engine" }], edges: [] }), true);
  const svc = new ModelService(host);
  const q = (qn: string) => host.index.findByQualifiedName(qn)[0]!;
  return { host, svc, q };
}
const ok = (r: { ok: boolean }): OpOk => {
  expect(r.ok, JSON.stringify(r)).toBe(true);
  return r as OpOk;
};

describe("ModelService.applyShorthand", () => {
  test("sets name, short name, type, multiplicity and subsetting as one saved edit, and one undo restores it", async () => {
    const { host, svc, q } = await setup();
    const r = ok(await svc.applyShorthand({ element: q("Model::Vehicle::engine") }, "motor <m1> :> spare : Engine [0..2]"));
    const text = host.buffers.get(URI)!;
    expect(text).toContain("part <m1> motor : Engine[0..2] :> spare;");
    expect(host.disk.get(URI)).toBe(text);
    expect(host.applied).toHaveLength(1);
    expect(r.element?.qualifiedName).toBe("Model::Vehicle::motor");
    expect((await svc.undo(r)).textReverted).toBe(true);
    expect(host.buffers.get(URI)).toBe(MODEL);
  });

  test("a part that is absent is left as it is; :>> sets a redefinition", async () => {
    const { host, svc, q } = await setup();
    ok(await svc.applyShorthand({ element: q("Model::Vehicle::engine") }, "[3]"));
    expect(host.buffers.get(URI)).toContain("part engine : Engine[3];");
    ok(await svc.applyShorthand({ element: q("Model::Vehicle::spare") }, ":>> engine"));
    expect(host.buffers.get(URI)).toContain("part spare :>> engine;");
  });

  test("a syntax error names the token and applies nothing", async () => {
    const { host, svc, q } = await setup();
    const r = await svc.applyShorthand({ element: q("Model::Vehicle::engine") }, "x : Engine [a..b]");
    expect(r.ok).toBe(false);
    expect(r.ok ? "" : r.reason).toContain("[a..b]");
    expect(host.applied).toHaveLength(0);
  });

  test("an unresolved subsetting is refused with nothing changed; an inherited feature is not changed from the usage", async () => {
    const { host, svc, q } = await setup();
    const a = await svc.applyShorthand({ element: q("Model::Vehicle::engine") }, ":> nothing");
    expect(a.ok ? "" : a.reason).toContain("'nothing' does not resolve");
    const b = await svc.applyShorthand({ element: q("Model::Car::motor"), context: q("Model::c") }, "x");
    expect(b.ok).toBe(false);
    expect(host.applied).toHaveLength(0);
  });
});

describe("visibility through properties", () => {
  test("setProperties applies a visibility at once and removes it with null", async () => {
    const { host, svc, q } = await setup();
    ok(await svc.setProperties({ element: q("Model::Vehicle::spare") }, { visibility: "private" }));
    expect(host.disk.get(URI)).toContain("private part spare;");
    ok(await svc.setProperties({ element: q("Model::Vehicle::spare") }, { visibility: null }));
    expect(host.disk.get(URI)).toBe(MODEL);
  });
});

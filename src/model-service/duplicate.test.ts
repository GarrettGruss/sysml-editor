import { describe, expect, test } from "vitest";
import { FakeHost } from "./fake-host.js";
import { ModelService, type OpOk } from "./service.js";

const URI = "file:///w/m.sysml";
const MODEL = `package Model {
  part def Engine;
  part def Vehicle {
    part engine : Engine;
    port drive;
  }
}
`;
const DIAGRAM = JSON.stringify({ version: 1, kind: "general", root: "Model", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "Model::Vehicle", x: 10, y: 20 }], edges: [] });

async function setup() {
  const host = new FakeHost();
  await host.addDocument(URI, MODEL);
  host.addDiagram("file:///w/d.sysmld", DIAGRAM, true);
  const svc = new ModelService(host);
  const q = (qn: string) => host.index.findByQualifiedName(qn)[0]!;
  return { host, svc, q };
}
const ok = (r: { ok: boolean }): OpOk => {
  expect(r.ok, JSON.stringify(r)).toBe(true);
  return r as OpOk;
};

describe("ModelService.duplicate", () => {
  test("saves the copy at once, reports it, and one undo removes it", async () => {
    const { host, svc, q } = await setup();
    const r = ok(await svc.duplicate([q("Model::Vehicle")]));
    expect(host.buffers.get(URI)).toContain("part def Vehicle_copy {");
    expect(host.disk.get(URI)).toBe(host.buffers.get(URI));
    expect(r.element?.qualifiedName).toBe("Model::Vehicle_copy");
    expect(host.applied).toHaveLength(1);
    expect((await svc.undo(r)).textReverted).toBe(true);
    expect(host.buffers.get(URI)).toBe(MODEL);
  });

  test("a multi-selection is one operation", async () => {
    const { host, svc, q } = await setup();
    ok(await svc.duplicate([q("Model::Vehicle"), q("Model::Engine")]));
    expect(host.applied).toHaveLength(1);
    const t = host.buffers.get(URI)!;
    expect(t).toContain("part def Vehicle_copy");
    expect(t).toContain("part def Engine_copy;");
  });

  test("a refusal changes nothing", async () => {
    const { host, svc, q } = await setup();
    const r = await svc.duplicate([q("Model")]);
    expect(r.ok).toBe(false);
    expect(host.buffers.get(URI)).toBe(MODEL);
  });

  test("from a diagram the copy gets a node at the given position (the node is written with the model edit, as for every element created from a diagram)", async () => {
    const { host, svc, q } = await setup();
    const vehicle = q("Model::Vehicle");
    ok(await svc.duplicate([vehicle], {}, { diagram: "file:///w/d.sysmld" }, new Map([[vehicle, { x: 40, y: 50 }]])));
    const nodes = host.diagramMemory.get("file:///w/d.sysmld")!.nodes;
    const copy = nodes.find((n) => n.ref?.endsWith("Vehicle_copy"));
    expect(copy).toMatchObject({ x: 40, y: 50 });
  });

  test("each copy gets the position and parent of its own original, whatever the owners and the order", async () => {
    const host = new FakeHost();
    await host.addDocument(URI, `package Model {
  part def Engine;
  part car { part a; part b; }
  part x;
}
`);
    host.addDiagram("file:///w/d.sysmld", JSON.stringify({ version: 1, kind: "general", root: "Model", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "Model::car" }], edges: [] }), true);
    const svc = new ModelService(host);
    const q = (qn: string) => host.index.findByQualifiedName(qn)[0]!;
    const [a, x, b] = [q("Model::car::a"), q("Model::x"), q("Model::car::b")];
    const at = new Map([[a, { x: 1, y: 2, parentNode: "n1" }], [x, { x: 100, y: 200 }], [b, { x: 3, y: 4, parentNode: "n1" }]]);
    ok(await svc.duplicate([a, x, b], {}, { diagram: "file:///w/d.sysmld" }, at));
    const nodes = host.diagramMemory.get("file:///w/d.sysmld")!.nodes;
    const at2 = (suffix: string) => nodes.find((n) => n.ref?.endsWith(suffix));
    expect(at2("car::a_copy")).toMatchObject({ x: 1, y: 2, parent: "n1" });
    expect(at2("car::b_copy")).toMatchObject({ x: 3, y: 4, parent: "n1" });
    expect(at2("Model::x_copy")).toMatchObject({ x: 100, y: 200 });
    expect(at2("Model::x_copy")!.parent).toBeUndefined();
  });

  test("an element selected with its owner gets no node of its own", async () => {
    const { host, svc, q } = await setup();
    const vehicle = q("Model::Vehicle");
    const engine = q("Model::Vehicle::engine");
    ok(await svc.duplicate([engine, vehicle], {}, { diagram: "file:///w/d.sysmld" }, new Map([[engine, { x: 5, y: 5, parentNode: "n1" }], [vehicle, { x: 70, y: 80 }]])));
    const nodes = host.diagramMemory.get("file:///w/d.sysmld")!.nodes;
    expect(nodes.find((n) => n.ref === "Model::Vehicle_copy")).toMatchObject({ x: 70, y: 80 });
    expect(nodes.filter((n) => n.ref?.endsWith("engine_copy"))).toHaveLength(0);
  });
});

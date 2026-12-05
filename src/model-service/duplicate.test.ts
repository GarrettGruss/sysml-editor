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

function setup() {
  const host = new FakeHost();
  host.addDocument(URI, MODEL);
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
    const { host, svc, q } = setup();
    const r = ok(await svc.duplicate([q("Model::Vehicle")]));
    expect(host.buffers.get(URI)).toContain("part def Vehicle_copy {");
    expect(host.disk.get(URI)).toBe(host.buffers.get(URI));
    expect(r.element?.qualifiedName).toBe("Model::Vehicle_copy");
    expect(host.applied).toHaveLength(1);
    expect((await svc.undo(r)).textReverted).toBe(true);
    expect(host.buffers.get(URI)).toBe(MODEL);
  });

  test("a multi-selection is one operation", async () => {
    const { host, svc, q } = setup();
    ok(await svc.duplicate([q("Model::Vehicle"), q("Model::Engine")]));
    expect(host.applied).toHaveLength(1);
    const t = host.buffers.get(URI)!;
    expect(t).toContain("part def Vehicle_copy");
    expect(t).toContain("part def Engine_copy;");
  });

  test("a refusal changes nothing", async () => {
    const { host, svc, q } = setup();
    const r = await svc.duplicate([q("Model")]);
    expect(r.ok).toBe(false);
    expect(host.buffers.get(URI)).toBe(MODEL);
  });

  test("from a diagram the copy gets a node at the given position, saved only in the diagram's memory state", async () => {
    const { host, svc, q } = setup();
    const vehicle = q("Model::Vehicle");
    ok(await svc.duplicate([vehicle], {}, { diagram: "file:///w/d.sysmld" }, new Map([[vehicle, { x: 40, y: 50 }]])));
    const nodes = host.diagramMemory.get("file:///w/d.sysmld")!.nodes;
    const copy = nodes.find((n) => n.ref?.endsWith("Vehicle_copy"));
    expect(copy).toMatchObject({ x: 40, y: 50 });
  });
});

import { describe, expect, test } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { relationshipKinds } from "../shared/edit/relationship-kinds.js";
import { chooseKind, type Pick } from "../tree/create-relationship.js";
import { badConnectIntent } from "./intent-check.js";
import type { ModelIntent } from "./protocol.js";

const URI = "file:///w/m.sysml";
const MODEL = "package P {\n    requirement r1;\n    part sys;\n    part def Ship;\n}\n";
async function setup() {
  const host = new FakeHost();
  await host.addDocument(URI, MODEL);
  const q = (qn: string) => host.index.findByQualifiedName(qn)[0]!;
  return { host, service: new ModelService(host), q };
}
const bad = (i: unknown) => badConnectIntent(i as ModelIntent);

describe("relate intent", () => {
  test("well-formed and malformed intents", () => {
    expect(bad({ kind: "relate", sourceId: "n1", targetId: "n2" })).toBeUndefined();
    expect(bad({ kind: "relate", sourceId: "n1", targetId: "n2", relation: "satisfy" })).toBeUndefined();
    expect(bad({ kind: "relate", sourceId: "n1", targetId: "n1" })).toMatch(/two different/);
    expect(bad({ kind: "relate", sourceId: 3, targetId: "n2" })).toBeDefined();
    expect(bad({ kind: "relate", sourceId: "n1", targetId: "n2", relation: "message" })).toMatch(/not known/);
  });
});

describe("relate on the host", () => {
  test("only valid kinds are offered; the chosen one is written, saved at once, one undo entry", async () => {
    const { host, service, q } = await setup();
    let offered: string[] = [];
    const pick: Pick = async (items) => {
      offered = items.map((i) => (i as { description?: string }).description ?? "");
      return items.find((i) => (i as { description?: string }).description === "satisfy");
    };
    const a = q("P::r1"), b = q("P::sys");
    const chosen = await chooseKind(pick, a, b, relationshipKinds(host.index, a, b));
    expect(chosen).toEqual({ kind: "satisfy" });
    expect(offered).toContain("satisfy");
    expect(offered).not.toContain("derivation");
    expect(offered).not.toContain("specialization");
    const r = await service.relate(a, b, "satisfy", { diagram: "file:///w/d.sysmld" });
    expect(r.ok, JSON.stringify(r)).toBe(true);
    expect(host.buffers.get(URI)).toContain("satisfy r1 by sys;");
    expect(host.disk.get(URI)).toBe(host.buffers.get(URI));
    expect(host.applied).toHaveLength(1);
  });
  test("an invalid pair says why and leaves the text alone", async () => {
    const { host, q } = await setup();
    const a = q("P::Ship"), b = q("P::sys");
    const chosen = await chooseKind(async () => undefined, a, b, relationshipKinds(host.index, a, b), "satisfy");
    expect(chosen && "problem" in chosen && chosen.problem).toMatch(/A satisfy cannot go from P::Ship to P::sys/);
    expect(host.buffers.get(URI)).toBe(MODEL);
  });
  test("undo restores the text", async () => {
    const { host, service, q } = await setup();
    const r = await service.relate(q("P::r1"), q("P::sys"), "satisfy");
    expect(r.ok).toBe(true);
    const undone = await service.undo(r as never);
    expect(undone.textReverted).toBe(true);
    expect(host.buffers.get(URI)).toBe(MODEL);
  });
});

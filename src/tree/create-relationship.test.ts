import { describe, expect, test } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { createRelationshipFromTree, relationCandidates, chooseKind, serverKinds, type Pick } from "./create-relationship.js";
import { relationshipKinds } from "../shared/edit/relationship-kinds.js";

const URI = "file:///w/m.sysml";
const MODEL = `package P {
    part def Ship;
    part def Frigate;
    requirement r1;
    part sys {
        part a;
        part b;
    }
}
`;
async function setup() {
  const host = new FakeHost();
  await host.addDocument(URI, MODEL);
  const service = new ModelService(host);
  const q = (qn: string) => host.index.findByQualifiedName(qn)[0]!;
  return { host, service, index: host.index, q };
}
/** A picker that answers with the first item whose label (or description) matches, recording what it was offered. */
function picker(answers: string[]) {
  const offered: string[][] = [];
  const pick: Pick = async (items) => {
    offered.push(items.map((i) => i.label));
    const want = answers.shift();
    return items.find((i) => i.label === want || (i as { description?: string }).description === want);
  };
  return { pick, offered };
}

describe("createRelationshipFromTree", () => {
  test("a requirement and a part: satisfy is written and saved", async () => {
    const { host, service, index, q } = await setup();
    const { pick, offered } = picker(["sys", "satisfy"]);
    const r = await createRelationshipFromTree({ service, index, pick }, q("P::r1"));
    expect(r?.ok, JSON.stringify(r)).toBe(true);
    expect(host.buffers.get(URI)).toContain("satisfy r1 by sys;");
    expect(host.disk.get(URI)).toBe(host.buffers.get(URI));
    expect(offered[1]).toContain("Satisfy");
    expect(offered[1]).not.toContain("Specialization");
    expect(host.applied).toHaveLength(1);
  });
  test("the target picker lists elements with a valid kind, not the element itself", async () => {
    const { index, q } = await setup();
    const names = relationCandidates(index, q("P::Frigate")).map((e) => e.qualifiedName);
    expect(names).toContain("P::Ship");
    expect(names).not.toContain("P::Frigate");
  });
  test("cancelling the picker changes nothing", async () => {
    const { host, service, index, q } = await setup();
    const r = await createRelationshipFromTree({ service, index, pick: async () => undefined }, q("P::r1"));
    expect(r).toBeUndefined();
    expect(host.buffers.get(URI)).toBe(MODEL);
  });
});

describe("ModelService.relate and chooseKind", () => {
  test("an invalid pair is refused with the reason and the text is unchanged", async () => {
    const { host, service, q } = await setup();
    const r = await service.relate(q("P::Ship"), q("P::sys"), "satisfy");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/^A satisfy cannot go from P::Ship to P::sys: /);
    expect(host.buffers.get(URI)).toBe(MODEL);
  });
  test("connect goes in the common owner", async () => {
    const { host, service, q } = await setup();
    const r = await service.relate(q("P::sys::a"), q("P::sys::b"), "connection");
    expect(r.ok, JSON.stringify(r)).toBe(true);
    expect(host.buffers.get(URI)).toContain("connect a to b;");
  });
  test("a given relation is used without asking, an invalid one is a problem", async () => {
    const { index, q } = await setup();
    const entries = relationshipKinds(index, q("P::r1"), q("P::sys"));
    const never: Pick = async () => { throw new Error("must not ask"); };
    expect(await chooseKind(never, q("P::r1"), q("P::sys"), entries, "satisfy")).toEqual({ kind: "satisfy" });
    const bad = await chooseKind(never, q("P::r1"), q("P::sys"), entries, "transition");
    expect(bad && "problem" in bad && bad.problem).toMatch(/transition cannot go/);
  });
});

describe("serverKinds (sysml.core rust)", () => {
  test("candidates and kinds come from the server's preview", async () => {
    const { service, index, q } = await setup();
    const calls: Record<string, unknown>[] = [];
    const preview = async (p: object) => {
      calls.push(p as Record<string, unknown>);
      if ((p as { target?: unknown }).target) return { kinds: [{ kind: "dependency", valid: true }, { kind: "satisfy", valid: false, reason: "no" }] };
      return { candidates: [{ qualifiedName: "P::sys", uri: URI }, { qualifiedName: "P::gone", uri: URI }, { qualifiedName: "Lib::X", uri: "sysml-lib:/x.sysml" }] };
    };
    const { pick, offered } = picker(["sys", "dependency"]);
    const r = await createRelationshipFromTree({ service, kinds: serverKinds(index, preview), pick }, q("P::r1"));
    expect(offered[0]).toEqual(["sys"]);
    expect(offered[1]).toEqual(["Dependency"]);
    expect(calls[1]).toMatchObject({ kind: "relationshipKinds", target: { qualifiedName: "P::sys" }, deep: true });
    expect(r).toBeDefined();
  });

  test("a refused source offers nothing", async () => {
    const { service, index, q } = await setup();
    const { pick } = picker([]);
    const r = await createRelationshipFromTree({ service, kinds: serverKinds(index, async () => ({ refused: "x" })), pick }, q("P::r1"));
    expect(r).toMatchObject({ ok: false });
  });
});

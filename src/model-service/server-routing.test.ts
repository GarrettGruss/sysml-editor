import { describe, expect, test } from "vitest";
import type { ServerIntent } from "../client/plan-requests.js";
import { FakeHost } from "./fake-host.js";
import { ModelService } from "./service.js";

const U = "file:///w/m.sysml";
const MODEL = `package P {
  part def Vehicle { attribute mass; part engine; port p; }
  part def Car :> Vehicle;
  part def Truck;
  part v : Vehicle;
  part w : Vehicle;
  requirement def R1 { doc /* x */ }
  action def A { action a1; action a2; first a1 then a2; }
  state def S { state s1; }
}`;

/** With the Rust core every model edit is planned by the server: the service sends an operation and never plans in TypeScript. */
async function setup(strict = false) {
  const host = new FakeHost();
  await host.addDocument(U, MODEL);
  // As `ServerIndex` does: the service reads through a reader that has no `withTexts`, `setDocument` or planning support.
  if (strict) {
    const ix = host.index;
    const allowed = new Set(["uris", "getDocument", "onDidChange", "resolve", "resolveAll", "findByQualifiedName", "isReadOnly", "settled", "pendingDetails", "revision", "textOf", "referencesInto", "readerFor", "projectOf"]);
    (host as { index: unknown }).index = new Proxy({}, {
      get: (_t, k) => {
        if (typeof k !== "string" || !allowed.has(k)) throw new Error(`the reader has no ${String(k)}`);
        // ServerIndex resolves only names the server resolved in existing text, never one that is about to be written.
        if (k === "resolve") return () => undefined;
        if (k === "resolveAll") return () => [];
        const v = (ix as unknown as Record<string, unknown>)[k];
        return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(ix) : v;
      },
    });
  }
  const sent: (ServerIntent | ServerIntent[])[] = [];
  host.serverPlan = async (op) => {
    sent.push(op);
    return { ok: false, reason: "stub" };
  };
  return { host, svc: new ModelService(host), sent, q: (qn: string) => host.index.findByQualifiedName(qn)[0]! };
}

const ops = (s: (ServerIntent | ServerIntent[])[]): string[] => s.map((o) => (Array.isArray(o) ? o.map((x) => x.op).join("+") : o.op));

describe("rust core routing", () => {
  test.each([false, true])("every intent group goes to model/plan (reader without withTexts: %s)", async (strict) => {
    const { svc, sent, q } = await setup(strict);
    const v = q("P::v"), w = q("P::w"), car = q("P::Car"), veh = q("P::Vehicle"), a1 = q("P::A::a1"), a2 = q("P::A::a2"), r1 = q("P::R1"), s1 = q("P::S::s1");
    await svc.rename({ element: v }, "x"); // edit
    await svc.deleteElement({ element: v });
    await svc.setProperties({ element: v }, { name: "y", multiplicity: "[2]", documentation: "d" }); // several properties
    await svc.setProperties({ element: v }, { type: "P::Car" }); // type
    await svc.setProperties({ element: v }, { expression: "1" });
    await svc.setProperties({ element: v }, { addMetadata: [{ name: "M" } as never] });
    await svc.addElement(q("P"), { kind: "part def", name: "N" });
    await svc.addElement(q("P"), { kind: "part", name: "n", documentation: "d" });
    await svc.addElement(q("P::A"), { kind: "start" });
    await svc.connect(q("P"), { element: v }, { element: w });
    await svc.addSuccession(q("P::A"), a1, a2);
    await svc.addFlow(q("P::A"), "a1.x", "a2.y", {});
    await svc.addMessage(q("P"), "a", "b");
    await svc.specialize(car, veh);
    await svc.subset(v, w);
    await svc.relate(v, w, "dependency");
    await svc.satisfy(r1, v);
    await svc.verify(r1, v);
    await svc.derive(r1, [r1]);
    await svc.stateAction({ element: q("P::S") }, "add", "entry", "a1");
    await svc.nest({ element: v }, car);
    await svc.moveMember(v, { owner: car });
    await svc.duplicate([v]);
    await svc.exportPackage(q("P"), { targetUri: "file:///w/n.sysml" });
    await svc.importPackage(q("P"), car);
    await svc.addRequirementPart(r1, { part: "require", name: "n" });
    await svc.createVariation(q("P"), { kind: "part", definition: true, name: "V" });
    await svc.setVariation(veh, true);
    await svc.addParagraph(q("P"), "text");
    await svc.addSection(q("P"), "Sec");
    await svc.createRequirement(q("P"), { name: "R2", documentation: "d" });
    await svc.findReplace({ find: "mass", replace: "weight" } as never);
    await svc.convert(v, "item");
    await svc.reverse(s1);
    expect(ops(sent)).toEqual([
      "rename", "deleteBehavior", "rename+setMultiplicity+setDocumentation", "setType", "setExpression", "addMetadata",
      "create", "create", "addPseudoNode", "connect", "addSuccession", "flow", "addMessage", "specialize", "subset", "dependency",
      "satisfy", "verify", "derivation", "addStateAction", "nest", "moveMember", "duplicate", "exportPackage", "importPackage",
      "addRequirementConstraint", "createVariation", "setVariation", "addParagraph", "addSection", "create", "findReplace", "convert", "reverse",
    ]);
  });

  test("relate maps ends from another model onto the reader by qualified name", async () => {
    const { svc, sent, q } = await setup(true);
    // Elements of a second parse of the same text (a diagram or requirements selection): not the reader's objects.
    const other = new FakeHost();
    await other.addDocument(U, MODEL);
    const o = (qn: string) => other.index.findByQualifiedName(qn)[0]!;
    expect(o("P::v")).not.toBe(q("P::v"));
    const kinds = await Promise.all([svc.relate(o("P::Truck"), o("P::Vehicle"), "specialization"), svc.relate(o("P::v"), o("P::w"), "subsetting"), svc.relate(o("P::v"), o("P::w"), "dependency")]);
    expect(kinds.map((r) => r.ok)).toEqual([false, false, false]); // the stub server refuses; the table did not
    expect(kinds.map((r) => ("reason" in r ? r.reason : ""))).toEqual(["stub", "stub", "stub"]);
    expect(ops(sent).sort()).toEqual(["dependency", "specialize", "subset"]);
  });

  test("delete impact asks the server and maps a foreign element by qualified name", async () => {
    const { host, svc, q } = await setup(true);
    const asked: { kind?: string; id?: { $el?: unknown } }[] = [];
    host.serverPreview = async (p) => {
      asked.push(p);
      return { direct: [], indirect: [] };
    };
    const other = new FakeHost();
    await other.addDocument(U, MODEL);
    const foreign = other.index.findByQualifiedName("P::Vehicle")[0]!;
    expect(foreign).not.toBe(q("P::Vehicle"));
    await svc.deleteImpact(foreign);
    await svc.deleteImpact(q("P::v"));
    expect(asked.map((a) => [a.kind, a.id?.$el])).toEqual([["deleteImpact", "P::Vehicle"], ["deleteImpact", "P::v"]]);
  });

  test("relate plans every kind on the server and never needs the reader's texts", async () => {
    const { svc, sent, q } = await setup(true);
    const [v, w, car, veh, r1] = [q("P::v"), q("P::w"), q("P::Car"), q("P::Vehicle"), q("P::R1")];
    const a1 = q("P::A::a1"), a2 = q("P::A::a2"), s1 = q("P::S::s1");
    await svc.relate(q("P::Truck"), veh, "specialization");
    await svc.relate(v, w, "subsetting");
    await svc.relate(v, w, "dependency");
    await svc.relate(v, w, "allocate");
    await svc.relate(r1, v, "satisfy");
    await svc.relate(r1, v, "verify");
    await svc.relate(v, w, "connection");
    await svc.relate(v, w, "binding");
    await svc.relate(a1, a2, "succession");
    await svc.relate(s1, s1, "transition");
    expect(sent.length).toBeGreaterThan(5);
    expect(ops(sent)[0]).toBe("specialize");
  });

  test("a subsetting to a sibling not yet referenced resolves by scope on a reader that resolves only written names", async () => {
    const { svc, sent, q } = await setup(true);
    const r = await svc.setProperties({ element: q("P::w") }, { subsets: "v" });
    expect(ops(sent)).toEqual(["setSubsetting"]);
    expect(r.ok).toBe(false); // the stub plan refuses; the point is that the check did not
    expect((r as { reason: string }).reason).not.toMatch(/does not resolve/);
    const bad = await svc.setProperties({ element: q("P::w") }, { subsets: "nothere" });
    expect((bad as { reason: string }).reason).toMatch(/does not resolve/);
  });

  test("a feature a usage inherits is not changed from the usage, and the server is not asked", async () => {
    const { svc, sent, q } = await setup();
    const mass = q("P::Vehicle::mass");
    const v = q("P::v");
    for (const r of [await svc.rename({ element: mass, context: v }, "x"), await svc.setProperties({ element: mass, context: v }, { multiplicity: "[2]" }), await svc.deleteElement({ element: mass, context: v })]) {
      expect(r.ok).toBe(false);
    }
    expect(sent).toEqual([]);
  });

  test("previews are read from the server too", async () => {
    const { host, svc, q } = await setup();
    const kinds: unknown[] = [];
    host.serverPreview = async (p) => {
      kinds.push((p as { kind: string }).kind);
      return (p as { kind: string }).kind === "findReplace" ? { ok: true, items: [] } : { target: "t", direct: {}, indirect: {} };
    };
    await svc.previewFindReplace({ find: "a", replace: "b" });
    await svc.deleteImpact(q("P::v"));
    expect(kinds).toEqual(["findReplace", "deleteImpact"]);
  });

  test("an element without a qualified name is addressed by where it starts", async () => {
    const { svc, sent, q } = await setup();
    const succ = q("P::A").members.find((m) => m.kind === "succession")!;
    await svc.deleteElement({ element: succ });
    const id = (sent[0] as unknown as { id: { $el: unknown } }).id.$el;
    expect(id).toEqual({ uri: U, offset: succ.range.start.offset });
  });
});

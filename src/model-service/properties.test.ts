import { describe, expect, test } from "vitest";
import { nodeForElement } from "../tree/tree-model.js";
import { FakeHost } from "./fake-host.js";
import { ModelService } from "./service.js";
import { buildProperties, fingerprint, handlePropertiesMessage, parsePropertiesMessage, type PropertiesEdits, type PropertiesState } from "./properties.js";

const U = "file:///w/m.sysml";
const MODEL = "package P { doc /* A package. */ part def Vehicle { attribute mass; part engine; } part v : Vehicle [1]; part def Car :> Vehicle; satisfy R by v; requirement R; }";

function setup(model = MODEL) {
  const host = new FakeHost();
  host.addDocument(U, model);
  const svc = new ModelService(host);
  const q = (qn: string) => host.index.findByQualifiedName(qn)[0]!;
  const node = (qn: string) => ({ ...nodeForElement(host.index, q(qn))!, fp: fingerprint(q(qn)) });
  const state = (qn: string) => buildProperties(host.index, node(qn)) as Extract<PropertiesState, { kind: "element" }>;
  return { host, svc, q, node, state };
}

describe("buildProperties", () => {
  test("shows the fields of a usage", () => {
    const { state } = setup();
    const s = state("P::v");
    expect(s.elementKind).toBe("part");
    expect(s.fields.name.value).toBe("v");
    expect(s.fields.type.value).toBe("Vehicle");
    expect(s.fields.multiplicity.value).toBe("[1]");
    expect(s.fields.name.disabled).toBeUndefined();
  });

  test("a definition has no type or multiplicity field to edit", () => {
    const s = setup().state("P::Vehicle");
    expect(s.fields.type.disabled).toMatch(/usage/);
    expect(s.fields.multiplicity.disabled).toBeDefined();
    expect(s.fields.name.disabled).toBeUndefined();
    expect(s.inherited).toEqual([]);
  });

  test("lists relationships with a clickable other end", () => {
    const { state, node } = setup();
    expect(state("P::Car").relationships).toEqual([{ kind: "specializes", label: "Vehicle", target: node("P::Vehicle") }]);
    expect(state("P::v").relationships).toEqual([]);
    expect(state("P").relationships.map((r) => r.kind)).toContain("satisfy");
  });

  test("lists inherited features of a usage read-only with a Redefine button", () => {
    const s = setup().state("P::v");
    expect(s.inherited.map((i) => [i.name, i.declaredIn, i.canRedefine])).toEqual([["mass", "P::Vehicle", true], ["engine", "P::Vehicle", true]]);
  });

  test("Redefine is off, with a reason, where D100 refuses it", async () => {
    const { host, svc, q, node, state } = setup();
    await svc.redefine(q("P::v"), q("P::Vehicle::mass"));
    expect(host.disk.get(U)).toContain(":>> mass");
    expect(state("P::v").inherited.map((i) => i.name)).toEqual(["engine"]);
    const blocked = buildProperties(host.index, node("P::v"), () => "excluded");
    if (blocked.kind !== "element") throw new Error("no element");
    expect(blocked.fields.name.disabled).toBe("excluded");
    expect(blocked.inherited[0]!.canRedefine).toBe(false);
    expect(blocked.inherited[0]!.redefineReason).toBeDefined();
  });

  test("none and removed", () => {
    const { host, node } = setup();
    expect(buildProperties(host.index, undefined)).toEqual({ kind: "none" });
    const n = node("P::v");
    host.index.setDocument(U, "package P { }");
    expect(buildProperties(host.index, n)).toEqual({ kind: "removed" });
  });
});

describe("parsePropertiesMessage", () => {
  const ref = { id: "a", uri: "b" };
  test("accepts well-formed messages only", () => {
    expect(parsePropertiesMessage({ type: "ready" })).toEqual({ type: "ready" });
    expect(parsePropertiesMessage({ type: "navigate", ref })).toEqual({ type: "navigate", ref });
    expect(parsePropertiesMessage({ type: "setProperties", ref, changes: { name: "x", type: null, bogus: 1 } })).toEqual({ type: "setProperties", ref, changes: { name: "x", type: null } });
    expect(parsePropertiesMessage({ type: "setProperties", ref, changes: { name: null } })).toBeUndefined();
    expect(parsePropertiesMessage({ type: "setProperties", ref: 3, changes: { name: "x" } })).toBeUndefined();
    expect(parsePropertiesMessage({ type: "redefine", ref })).toBeUndefined();
    expect(parsePropertiesMessage("x")).toBeUndefined();
  });
});

describe("edits from the panel (existing planners, saved at once)", () => {
  function deps(s: ReturnType<typeof setup>) {
    const gone: number[] = [];
    const stale: number[] = [];
    const reselected: string[] = [];
    const d: PropertiesEdits = {
      index: s.host.index,
      setProperties: (el, c) => s.svc.setProperties({ element: el }, c),
      redefine: (u, m) => s.svc.redefine(u, m),
      navigate: () => undefined,
      gone: () => void gone.push(1),
      stale: () => void stale.push(1),
      reselect: (n) => void reselected.push(n.id),
    };
    return { gone, stale, reselected, d };
  }

  test("rename, retype, multiplicity and documentation are written to the file", async () => {
    const s = setup();
    const { d } = deps(s);
    const ref = s.node("P::v");
    await handlePropertiesMessage(d, { type: "setProperties", ref, changes: { multiplicity: "2", documentation: "My vehicle." } });
    expect(s.host.disk.get(U)).toContain("[2]");
    expect(s.host.disk.get(U)).toContain("My vehicle.");
    await handlePropertiesMessage(d, { type: "setProperties", ref, changes: { type: "P::Car" } });
    expect(s.host.disk.get(U)).toContain("part v : Car");
    await handlePropertiesMessage(d, { type: "setProperties", ref, changes: { name: "w" } });
    expect(s.host.disk.get(U)).toContain("part w");
    expect(s.host.saves.length).toBeGreaterThan(0);
  });

  test("the Redefine button inserts :>> in the usage, never in the definition", async () => {
    const s = setup();
    const { d } = deps(s);
    await handlePropertiesMessage(d, { type: "redefine", ref: s.node("P::v"), member: s.node("P::Vehicle::mass") });
    expect(s.host.disk.get(U)).toContain(":>> mass");
    expect(s.host.disk.get(U)).toContain("part def Vehicle { attribute mass; part engine; }");
  });

  test("a stale panel changes nothing and says so", async () => {
    const s = setup();
    const { d, gone } = deps(s);
    const ref = s.node("P::v");
    s.host.index.setDocument(U, "package P { }");
    const before = s.host.disk.get(U);
    await handlePropertiesMessage(d, { type: "setProperties", ref, changes: { name: "x" } });
    expect(gone).toEqual([1]);
    expect(s.host.disk.get(U)).toBe(before);
  });

  test("the planners refuse an inherited feature edited through a usage", async () => {
    const s = setup();
    const r = await s.svc.setProperties({ element: s.q("P::Vehicle::mass"), context: s.q("P::v") }, { name: "m2" });
    expect(r.ok).toBe(false);
  });

  test("a rename from the panel keeps the panel on the element", async () => {
    const s = setup();
    const { d, reselected, gone } = deps(s);
    await handlePropertiesMessage(d, { type: "setProperties", ref: s.node("P::v"), changes: { name: "w" } });
    expect(gone).toEqual([]);
    expect(reselected).toEqual([s.node("P::w").id]);
    expect(buildProperties(s.host.index, { id: reselected[0]!, uri: U }).kind).toBe("element");
  });

  test("an edit aimed at a different element than the panel showed is refused", async () => {
    const s = setup("package P { part a; part b; }");
    const { d, stale } = deps(s);
    const ref = s.node("P::b");
    // Same positional id, different element after the text changed.
    s.host.index.setDocument(U, "package P { part a; part c; part b; }".replace("part c; part b;", "part c;"));
    const before = s.host.index.findByQualifiedName("P::c").length;
    await handlePropertiesMessage(d, { type: "setProperties", ref: { ...ref, id: s.node("P::c").id }, changes: { name: "x" } });
    expect(before).toBe(1);
    expect(stale).toEqual([1]);
    expect(s.host.disk.get(U)).toBe("package P { part a; part b; }");
  });
});

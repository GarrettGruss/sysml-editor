import { describe, expect, test } from "vitest";
import { childNodes, nodeForElement, nodeInfo } from "../tree/tree-model.js";
import { DEFAULT_TREE_OPTIONS } from "../tree/options.js";
import { FakeHost } from "./fake-host.js";
import { ModelService } from "./service.js";
import { buildProperties, fingerprint, handlePropertiesMessage, parsePropertiesMessage, type PropertiesEdits, type PropertiesState } from "./properties.js";

const U = "file:///w/m.sysml";
const MODEL = "package P { doc /* A package. */ part def Vehicle { attribute mass; part engine; } part v : Vehicle [1]; part def Car :> Vehicle; satisfy R by v; requirement R; }";

async function setup(model = MODEL) {
  const host = new FakeHost();
  await host.addDocument(U, model);
  const svc = new ModelService(host);
  const q = (qn: string) => host.index.findByQualifiedName(qn)[0]!;
  const node = (qn: string) => ({ ...nodeForElement(host.index, q(qn))!, fp: fingerprint(q(qn)) });
  const state = (qn: string) => buildProperties(host.index, node(qn)) as Extract<PropertiesState, { kind: "element" }>;
  return { host, svc, q, node, state };
}

describe("buildProperties", () => {
  test("shows the fields of a usage", async () => {
    const { state } = await setup();
    const s = state("P::v");
    expect(s.elementKind).toBe("part");
    expect(s.fields.name.value).toBe("v");
    expect(s.fields.type.value).toBe("Vehicle");
    expect(s.fields.multiplicity.value).toBe("[1]");
    expect(s.fields.name.disabled).toBeUndefined();
  });

  test("a definition has no type or multiplicity field to edit", async () => {
    const s = (await setup()).state("P::Vehicle");
    expect(s.fields.type.disabled).toMatch(/usage/);
    expect(s.fields.multiplicity.disabled).toBeDefined();
    expect(s.fields.name.disabled).toBeUndefined();
    expect(s.inherited).toEqual([]);
  });

  test("lists relationships with a clickable other end", async () => {
    const { state, node } = await setup();
    expect(state("P::Car").relationships).toEqual([{ kind: "specializes", label: "Vehicle", target: node("P::Vehicle") }]);
    // Typed by and Satisfies come after the statements of the element itself (D198).
    expect(state("P::v").relationships).toEqual([{ kind: "typed by", label: "Vehicle", target: node("P::Vehicle") }, { kind: "satisfies", label: "P::R", target: node("P::R") }]);
    expect(state("P").relationships.map((r) => r.kind)).toContain("satisfy");
  });

  test("lists inherited features of a usage read-only with a Redefine button", async () => {
    const s = (await setup()).state("P::v");
    expect(s.inherited.map((i) => [i.name, i.declaredIn, i.canRedefine])).toEqual([["mass", "P::Vehicle", true], ["engine", "P::Vehicle", true]]);
  });

  test("Redefine is off, with a reason, where D100 refuses it", async () => {
    const { host, svc, q, node, state } = await setup();
    await svc.redefine(q("P::v"), q("P::Vehicle::mass"));
    expect(host.disk.get(U)).toContain(":>> mass");
    expect(state("P::v").inherited.map((i) => i.name)).toEqual(["engine"]);
    const blocked = buildProperties(host.index, node("P::v"), () => "excluded");
    if (blocked.kind !== "element") throw new Error("no element");
    expect(blocked.fields.name.disabled).toBe("excluded");
    expect(blocked.inherited[0]!.canRedefine).toBe(false);
    expect(blocked.inherited[0]!.redefineReason).toBeDefined();
  });

  test("none and removed", async () => {
    const { host, node } = await setup();
    expect(buildProperties(host.index, undefined)).toEqual({ kind: "none" });
    const n = node("P::v");
    host.buffers.set(U, "package P { }"); await host.reload();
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

describe("shown in (D198)", () => {
  const places = { of: () => [{ kind: "diagram", key: "file:///ws/d.sysmld", itemId: "n1" }, { kind: "table", scope: "P" }] as const, file: (u: string) => u.replace("file:///ws/", "") };

  test("lists the diagrams and the table with the words of the diagram's own panel, after the other relationships", async () => {
    const s = await setup();
    const st = buildProperties(s.host.index, s.node("P::v"), undefined, places);
    expect(st.kind === "element" && st.relationships.slice(-2)).toEqual([{ kind: "shown in", label: "d.sysmld", place: "file:///ws/d.sysmld" }, { kind: "shown in", label: "Requirements table of P", place: "P" }]);
  });

  test("a click asks to open the place; a message without one is ignored", async () => {
    const s = await setup();
    const opened: string[] = [];
    const msg = parsePropertiesMessage({ type: "openShown", ref: s.node("P::v"), place: "P" })!;
    await handlePropertiesMessage({ index: s.host.index, openShown: (el: { qualifiedName?: string }, place: string) => void opened.push(`${el.qualifiedName} ${place}`) } as unknown as PropertiesEdits, msg);
    expect(opened).toEqual(["P::v P"]);
    expect(parsePropertiesMessage({ type: "openShown", ref: s.node("P::v") })).toBeUndefined();
  });
});

describe("edits from the panel (existing planners, saved at once)", () => {
  function deps(s: Awaited<ReturnType<typeof setup>>) {
    const gone: number[] = [];
    const stale: number[] = [];
    const reselected: string[] = [];
    const d: PropertiesEdits = {
      index: s.host.index,
      setProperties: (el, c) => s.svc.setProperties({ element: el }, c),
      redefine: (u, m) => s.svc.redefine(u, m),
      navigate: () => undefined, openShown: () => undefined,
      gone: () => void gone.push(1),
      stale: () => void stale.push(1),
      reselect: (n) => void reselected.push(n.id),
    };
    return { gone, stale, reselected, d };
  }

  test("rename, retype, multiplicity and documentation are written to the file", async () => {
    const s = await setup();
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
    const s = await setup();
    const { d } = deps(s);
    await handlePropertiesMessage(d, { type: "redefine", ref: s.node("P::v"), member: s.node("P::Vehicle::mass") });
    expect(s.host.disk.get(U)).toContain(":>> mass");
    expect(s.host.disk.get(U)).toContain("part def Vehicle { attribute mass; part engine; }");
  });

  test("a stale panel changes nothing and says so", async () => {
    const s = await setup();
    const { d, gone } = deps(s);
    const ref = s.node("P::v");
    s.host.buffers.set(U, "package P { }"); await s.host.reload();
    const before = s.host.disk.get(U);
    await handlePropertiesMessage(d, { type: "setProperties", ref, changes: { name: "x" } });
    expect(gone).toEqual([1]);
    expect(s.host.disk.get(U)).toBe(before);
  });

  test("the planners refuse an inherited feature edited through a usage", async () => {
    const s = await setup();
    const r = await s.svc.setProperties({ element: s.q("P::Vehicle::mass"), context: s.q("P::v") }, { name: "m2" });
    expect(r.ok).toBe(false);
  });

  test("a rename from the panel keeps the panel on the element", async () => {
    const s = await setup();
    const { d, reselected, gone } = deps(s);
    await handlePropertiesMessage(d, { type: "setProperties", ref: s.node("P::v"), changes: { name: "w" } });
    expect(gone).toEqual([]);
    expect(reselected).toEqual([s.node("P::w").id]);
    expect(buildProperties(s.host.index, { id: reselected[0]!, uri: U }).kind).toBe("element");
  });

  test("an edit aimed at a different element than the panel showed is refused", async () => {
    const s = await setup("package P { part a; part b; }");
    const { d, stale } = deps(s);
    const ref = s.node("P::b");
    // Same positional id, different element after the text changed.
    s.host.buffers.set(U, "package P { part a; part c; part b; }".replace("part c; part b;", "part c;")); await s.host.reload();
    const before = s.host.index.findByQualifiedName("P::c").length;
    await handlePropertiesMessage(d, { type: "setProperties", ref: { ...ref, id: s.node("P::c").id }, changes: { name: "x" } });
    expect(before).toBe(1);
    expect(stale).toEqual([1]);
    expect(s.host.disk.get(U)).toBe("package P { part a; part b; }");
  });
});

describe("expression field (D110)", () => {
  const M = "package P { part def A { attribute mass = 1000; attribute n; constraint c { mass > 1 } } action def X { attribute mass; action a1; action a2; first a1 if mass > 1 then a2; } part v; }";
  test("shows the expression text and offers none on an element without one", async () => {
    const { state } = await setup(M);
    expect(state("P::A::mass").expression).toEqual({ label: "Value expression", value: "1000", exists: true });
    expect(state("P::A::n").expression).toEqual({ label: "Value expression", value: "", exists: false });
    expect(state("P::A::c").expression).toEqual({ label: "Constraint expression", value: "mass > 1", exists: true });
    expect(state("P::v").expression).toBeUndefined();
    expect(state("P::A").expression).toBeUndefined();
  });
  test("a message carries the text; Update applies it at once and an invalid text is refused", async () => {
    expect(parsePropertiesMessage({ type: "setProperties", ref: { id: "a", uri: "b" }, changes: { expression: "1 + 2" } })).toMatchObject({ changes: { expression: "1 + 2" } });
    const s = await setup(M);
    const d: PropertiesEdits = { index: s.host.index, setProperties: (el, c) => s.svc.setProperties({ element: el }, c), redefine: (u, m) => s.svc.redefine(u, m), navigate: () => undefined, openShown: () => undefined, gone: () => undefined, stale: () => undefined, reselect: () => undefined };
    await handlePropertiesMessage(d, { type: "setProperties", ref: s.node("P::A::mass"), changes: { expression: "2 * 500" } });
    expect(s.host.disk.get(U)).toContain("attribute mass = 2 * 500;");
    const before = s.host.disk.get(U);
    const bad = await s.svc.setProperties({ element: s.q("P::A::mass") }, { expression: "1 +" });
    expect(bad.ok).toBe(false);
    expect(s.host.disk.get(U)).toBe(before);
  });
  test("the tree shows the text as a one-line label and Relations lists what it uses only with the filter", async () => {
    const { host, q } = await setup(M);
    const n = nodeForElement(host.index, q("P::A::mass"))!;
    expect(nodeInfo(host.index, n)!.description).toContain("= 1000");
    const c = nodeForElement(host.index, q("P::A::c"))!;
    expect(nodeInfo(host.index, c)!.description).toContain("{ mass > 1 }");
    expect(childNodes(host.index, c)).toEqual([]);
    const on = { ...DEFAULT_TREE_OPTIONS, expressionInternals: true };
    const kids = childNodes(host.index, c, on);
    expect(kids).toHaveLength(1);
    expect(childNodes(host.index, kids[0]!, on).map((k) => k.id)).toEqual([expect.stringContaining("expression uses: mass")]);
  });
});

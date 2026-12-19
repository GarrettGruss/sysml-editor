import { describe, expect, test } from "vitest";
import { ModelIndex } from "../model/index.js";
import { analyze, stateActions } from "../shared/model/behavior.js";
import { applyEdits, groupByUri, planAddPseudoNode, planAddStateAction, planRemoveStateAction, planSetStateAction, type PlanResult } from "./index.js";

const URI = "file:///w/m.sysml";
const TEXT = `package P {
  action logIt;
  state def Lamp {
    state off;
    state on;
    transition t1 first off accept Go then on;
  }
  state def Empty;
  state def Acts {
    entry action init;
    state a;
  }
  part def Eng;
}
`;
function setup(text = TEXT) {
  const ix = new ModelIndex();
  ix.setDocument(URI, text);
  expect(ix.getDocument(URI)!.errors).toEqual([]);
  return { ix, q: (qn: string) => ix.findByQualifiedName(qn)[0]!, text };
}
function apply(p: PlanResult, text: string): string {
  expect(p.ok, JSON.stringify(p)).toBe(true);
  return p.ok ? applyEdits(text, groupByUri(p.edits).get(URI) ?? []) : "";
}

describe("start and done of a state", () => {
  test("start is `entry; then s;` first in the body and read back; done is `then done;` after the last state, before the transitions", () => {
    const { ix, q, text } = setup();
    const withStart = apply(planAddPseudoNode(ix, q("P::Lamp"), "start"), text);
    expect(withStart).toMatch(/state def Lamp \{\s*entry;\s*then off;\s*state off;/);
    const i2 = setup(withStart);
    expect(analyze(i2.ix, i2.q("P::Lamp")).nodes.some((n) => n.kind === "start")).toBe(true);
    const withDone = apply(planAddPseudoNode(i2.ix, i2.q("P::Lamp"), "done"), withStart);
    expect(withDone).toContain("then done;");
    const i3 = setup(withDone);
    const a = analyze(i3.ix, i3.q("P::Lamp"));
    expect(a.nodes.some((n) => n.kind === "done")).toBe(true);
    expect(a.transitions.some((t) => t.target.kind === "done")).toBe(true);
  });
  test("start can lead into a chosen state; a second start, no state and a part are refused", () => {
    const { ix, q, text } = setup();
    expect(apply(planAddPseudoNode(ix, q("P::Lamp"), "start", q("P::Lamp::on")), text)).toMatch(/entry;\s*then on;/);
    const twice = setup(apply(planAddPseudoNode(ix, q("P::Lamp"), "start"), text));
    expect(planAddPseudoNode(twice.ix, twice.q("P::Lamp"), "start")).toMatchObject({ ok: false });
    expect(planAddPseudoNode(ix, q("P::Empty"), "start")).toMatchObject({ ok: false });
    expect(planAddPseudoNode(ix, q("P::Empty"), "done")).toMatchObject({ ok: false });
    expect(planAddPseudoNode(ix, q("P::Eng"), "start")).toMatchObject({ ok: false });
  });
});

describe("entry, do and exit", () => {
  test("add writes `entry action a;`, `do` and `exit` follow it; each kind once", () => {
    const { ix, q, text } = setup();
    const e = apply(planAddStateAction(ix, q("P::Lamp"), "entry", "warmUp"), text);
    expect(e).toMatch(/state def Lamp \{\s*entry action warmUp;\s*state off;/);
    const i2 = setup(e);
    const d = apply(planAddStateAction(i2.ix, i2.q("P::Lamp"), "do", "action glow"), e);
    expect(d).toContain("do action glow;");
    const i3 = setup(d);
    expect(stateActions(i3.ix, i3.q("P::Lamp")).map((a) => `${a.kind}:${a.text}`)).toEqual(["entry:warmUp", "do:glow"]);
    expect(planAddStateAction(i3.ix, i3.q("P::Lamp"), "entry", "other")).toMatchObject({ ok: false });
  });
  test("set replaces the text and keeps the rest; remove deletes the member", () => {
    const { ix, q, text } = setup();
    const s = apply(planSetStateAction(ix, q("P::Acts"), "entry", "boot"), text);
    expect(s).toContain("entry action boot;");
    expect(s).not.toContain("init");
    const r = apply(planRemoveStateAction(ix, q("P::Acts"), "entry"), text);
    expect(r).not.toContain("entry action init;");
    expect(setup(r).q("P::Acts").members.some((m) => m.kind === "entry")).toBe(false);
    expect(planSetStateAction(ix, q("P::Lamp"), "exit", "x")).toMatchObject({ ok: false });
    expect(planRemoveStateAction(ix, q("P::Lamp"), "do")).toMatchObject({ ok: false });
  });
  test("a bad action text, a bad kind and a part are refused", () => {
    const { ix, q } = setup();
    expect(planAddStateAction(ix, q("P::Lamp"), "entry", "a; b")).toMatchObject({ ok: false });
    expect(planAddStateAction(ix, q("P::Lamp"), "entry", "")).toMatchObject({ ok: false });
    expect(planAddStateAction(ix, q("P::Lamp"), "bogus" as never, "x")).toMatchObject({ ok: false });
    expect(planAddStateAction(ix, q("P::Eng"), "entry", "x")).toMatchObject({ ok: false });
  });
});

describe("one entry per state", () => {
  const entries = (t: string, qn: string) => setup(t).q(qn).members.filter((m) => m.kind === "entry").length;
  const T1 = "package P { state def S { entry action init; state a; state b; } }";
  const T2 = "package P { state def S { entry; then a; state a; state b; } }";
  test("adding a start where an entry action exists gives `entry action init; then a;`", () => {
    const { ix, q, text } = setup(T1);
    const r = apply(planAddPseudoNode(ix, q("P::S"), "start"), text);
    expect(r).toMatch(/entry action init;\s*then a;/);
    expect(entries(r, "P::S")).toBe(1);
    const i2 = setup(r);
    expect(analyze(i2.ix, i2.q("P::S")).nodes.some((n) => n.kind === "start")).toBe(true);
    expect(stateActions(i2.ix, i2.q("P::S")).map((a) => a.kind)).toEqual(["entry"]);
  });
  test("adding an entry action where `entry; then a;` exists replaces the bare entry", () => {
    const { ix, q, text } = setup(T2);
    const r = apply(planAddStateAction(ix, q("P::S"), "entry", "init"), text);
    expect(r).toMatch(/entry action init;\s*then a;/);
    expect(entries(r, "P::S")).toBe(1);
    const i2 = setup(r);
    expect(analyze(i2.ix, i2.q("P::S")).nodes.some((n) => n.kind === "start")).toBe(true);
  });
  test("removing the entry action while a start exists leaves `entry; then a;`", () => {
    const { ix, q, text } = setup("package P { state def S { entry action init; then a; state a; state b; } }");
    const r = apply(planRemoveStateAction(ix, q("P::S"), "entry"), text);
    expect(r).toMatch(/entry;\s*then a;/);
    expect(r).not.toContain("init");
    const i2 = setup(r);
    expect(analyze(i2.ix, i2.q("P::S")).nodes.some((n) => n.kind === "start")).toBe(true);
    expect(stateActions(i2.ix, i2.q("P::S"))).toEqual([]);
  });
  test("an entry action alone is removed as before, and a bare entry without a start gets the `then` after it", () => {
    const { ix, q, text } = setup(T1);
    expect(entries(apply(planRemoveStateAction(ix, q("P::S"), "entry"), text), "P::S")).toBe(0);
    const b = setup("package P { state def S { entry; state a; } }");
    const r = apply(planAddPseudoNode(b.ix, b.q("P::S"), "start"), b.text);
    expect(r).toMatch(/entry;\s*then a;/);
    expect(entries(r, "P::S")).toBe(1);
  });
  test("start and entry action in either order end with one entry", () => {
    const a = setup("package P { state def S { state a; } }");
    const withStart = apply(planAddPseudoNode(a.ix, a.q("P::S"), "start"), a.text);
    const s2 = setup(withStart);
    const both = apply(planAddStateAction(s2.ix, s2.q("P::S"), "entry", "init"), withStart);
    expect(entries(both, "P::S")).toBe(1);
    const b = setup("package P { state def S { state a; } }");
    const withAct = apply(planAddStateAction(b.ix, b.q("P::S"), "entry", "init"), b.text);
    const s3 = setup(withAct);
    expect(entries(apply(planAddPseudoNode(s3.ix, s3.q("P::S"), "start"), withAct), "P::S")).toBe(1);
  });
  test("the read-back of a changed action ignores spacing", () => {
    const { ix, q, text } = setup(T1);
    expect(apply(planSetStateAction(ix, q("P::S"), "entry", "action   boot"), text)).toContain("entry action   boot;");
  });
});

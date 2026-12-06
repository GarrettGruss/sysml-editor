import { describe, expect, test } from "vitest";
import { analyze, ModelIndex, stateActions } from "../model/index.js";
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
    expect(stateActions(i3.ix, i3.q("P::Lamp")).map((a) => `${a.kind}:${a.text}`)).toEqual(["entry:action warmUp", "do:action glow"]);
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

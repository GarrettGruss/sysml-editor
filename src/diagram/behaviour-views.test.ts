import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { createDiagram } from "./create.js";
import type { DiagramKind } from "../shared/diagram-format.js";
import { resolveDiagram } from "./resolve.js";
import { markActionTypes, typeNamer } from "./type-names.js";
import { buildViewModel } from "./view-model.js";

async function view(src: string, root: string, kind: DiagramKind) {
  const index = await modelOf({ "file:///w/m.sysml": src });
  const doc = createDiagram(index as unknown as ServerIndex, root, kind);
  return buildViewModel(doc, resolveDiagram(doc, index as unknown as ServerIndex), index as unknown as ServerIndex);
}

/** The messages of a sequence view that are drawn as replies, by name; in the order written unless `order` is given. */
async function replies(messages: string, order?: string): Promise<string[]> {
  const names = [...messages.matchAll(/message (\w+)/g)].map((m) => m[1]!);
  order ??= names.slice(1).map((n, i) => `first ${names[i]} then ${n};`).join(" ");
  const vm = await view(`package P { part def S { part a; part b; part c; ${messages} ${order} } }`, "P::S", "sequence");
  return vm.edges.filter((e) => e.reply).map((e) => e.label!).sort();
}

describe("a message is a reply when a request the other way is open", () => {
  it("a second request after a reply is a request", async () => {
    expect(await replies("message run from a to b; message ack from b to a; message ask from a to b;")).toEqual(["ack"]);
  });
  it("nested calls: each reply closes the newest open request", async () => {
    expect(await replies("message r1 from a to b; message r2 from b to c; message r3 from c to b; message p2 from b to a;")).toEqual(["p2", "r3"]);
    expect(await replies("message r1 from a to b; message r2 from b to a; message r3 from a to b; message p3 from b to a;")).toEqual(["p3", "r2"]);
  });
  it("a message back while a call waits is its reply; two open calls take two replies", async () => {
    expect(await replies("message c from a to b; message back from b to a;")).toEqual(["back"]);
    expect(await replies("message c from a to b; message q from a to b; message qa from b to a; message ca from b to a;")).toEqual(["ca", "qa"]);
  });
  it("a message to oneself is never a reply and answers nothing", async () => {
    expect(await replies("message s1 from a to a; message s2 from a to a; message q from a to b; message s3 from b to b; message r from b to a;")).toEqual(["r"]);
  });
  it("alternative replies answer one request: an outer call stays open for its own reply", async () => {
    const calls = "message outer from a to b; message inner from a to b; message ok from b to a; message bad from b to a; message fin from b to a; message ask from b to a;";
    expect(await replies(calls, "first outer then inner; first inner then ok; first inner then bad; first ok then fin; first bad then fin; first fin then ask;")).toEqual(["bad", "fin", "ok"]);
  });
  it("replies the model leaves unordered, but that follow different requests, close one request each", async () => {
    expect(await replies("message q1 from a to b; message q2 from a to b; message r1 from b to a; message r2 from b to a; message ask from b to a;", "first q1 then r1; first q2 then r2; first r1 then ask; first r2 then ask;")).toEqual(["r1", "r2"]);
  });
  it("messages without any order are read in the order of the text", async () => {
    expect(await replies("message q from a to b; message r from b to a; message q2 from a to b;", "")).toEqual(["r"]);
  });
});

const STATES = `package P {
  action def Locate; action def Warn;
  state def M {
    state a { do action locate : P::Locate; }
    state b;
    state c;
    transition t1 first a accept go then b;
    transition t2 first b then c;
  }
}`;

describe("behaviour views", () => {
  it("a transition drawn as a line is not listed in the state machine", async () => {
    const vm = await view(STATES, "P::M", "stateTransition");
    const lists = vm.nodes.flatMap((n) => (n.compartments ?? []).filter((c) => c.title === "transitions").flatMap((c) => c.lines));
    expect(vm.edges.filter((e) => e.style === "transition").length).toBeGreaterThan(0);
    expect(lists).toEqual([]);
  });
  it("a transition without a line stays in the list", async () => {
    const index = await modelOf({ "file:///w/m.sysml": STATES });
    const doc = createDiagram(index as unknown as ServerIndex, "P::M", "stateTransition");
    const kept = { ...doc, edges: doc.edges.slice(1) };
    const vm = buildViewModel(kept, resolveDiagram(kept, index as unknown as ServerIndex), index as unknown as ServerIndex);
    const lists = vm.nodes.flatMap((n) => (n.compartments ?? []).filter((c) => c.title === "transitions").flatMap((c) => c.lines));
    expect(lists).toHaveLength(1);
  });
  it("types in state actions and effects are shown by their last name, the tooltip keeps the path", async () => {
    const vm = await view(`package P { package Fn { action def Locate; action def Warn; }
      state def M { state a { do action locate : Fn::Locate; } state b; transition t1 first a do action w : Fn::Warn then b; } }`, "P::M", "stateTransition");
    const lines = vm.nodes.flatMap((n) => (n.compartments ?? []).flatMap((c) => c.lines));
    expect(lines.some((l) => l.includes("locate : Locate"))).toBe(true);
    expect(lines.join("\n")).not.toContain("Fn::");
    const t = vm.edges.find((e) => e.style === "transition")!;
    expect(t.label).toContain("w : Warn");
    expect(t.label).not.toContain("Fn::");
    expect(t.transition?.effect).toContain("Fn::Warn");
  });
  it("only types after a single colon are shortened: paths, strings, quoted names and assignments stay whole", () => {
    const show = (t: string) => { const m = markActionTypes(t, () => undefined); return typeNamer([m])(m); };
    expect(show("w : A::B::Warn")).toBe("w : Warn");
    expect(show("'x : A::B' : A::Warn")).toBe("'x : A::B' : Warn");
    expect(show("w : A::'my::type'")).toBe("w : 'my::type'");
    expect(show("send s : A::Sig via p")).toBe("send s : Sig via p");
    for (const t of ["A::B::Warn", "send A::B::Sig() via p", "send new A::B::Sig(\"to : C::D\") via p.q", "assign x := A::B::c", "log(\"at : A::B\")"]) expect(show(t)).toBe(t);
    const two = [markActionTypes("a : A::Go", () => "P::A::Go"), markActionTypes("b : B::Go", () => "P::B::Go")], short = typeNamer(two);
    expect(two.map(short)).toEqual(["a : A::Go", "b : B::Go"]);
  });
  it("a state lists its own transitions when they are not drawn, also inside a drawn machine", async () => {
    const src = `package P { state def M { state on { state x; state y; transition in1 first x then y; } state off; transition out1 first on then off; } }`;
    const index = await modelOf({ "file:///w/m.sysml": src });
    const doc = createDiagram(index as unknown as ServerIndex, "P::M", "stateTransition"), res = resolveDiagram(doc, index as unknown as ServerIndex);
    const kept = { ...doc, edges: doc.edges.filter((e) => res.get(e.id)?.name !== "in1") };
    const vm = buildViewModel(kept, resolveDiagram(kept, index as unknown as ServerIndex), index as unknown as ServerIndex);
    expect(vm.nodes.flatMap((n) => (n.compartments ?? []).filter((c) => c.title === "transitions").map((c) => [n.label, c.lines]))).toEqual([["on", ["x \u2192 y"]]]);
  });
  it("a transition whose line goes with the hidden inherited states is listed", async () => {
    const index = (await modelOf({ "file:///w/m.sysml": `package P { state def B { state x; } state def M :> B { state y; transition t1 first x then y; } }` })) as unknown as ServerIndex;
    const doc = createDiagram(index, "P::M", "stateTransition"), y = doc.nodes.find((n) => n.ref === "P::M::y")!;
    const x = { ...y, id: "x", ref: "P::B::x" }, t1 = { id: "t1", source: "x", target: y.id, ref: "P::M::t1" };
    const lists = async (style: Record<string, unknown> = {}) => {
      const d = { ...doc, nodes: [...doc.nodes, x], edges: [t1], style };
      const vm = buildViewModel(d, resolveDiagram(d, index), index);
      return { lines: vm.edges.filter((e) => e.style === "transition").length, listed: vm.nodes.flatMap((n) => (n.compartments ?? []).filter((c) => c.title === "transitions").flatMap((c) => c.lines)) };
    };
    expect(await lists()).toEqual({ lines: 1, listed: [] });
    expect(await lists({ hideInherited: true })).toEqual({ lines: 0, listed: ["x \u2192 y"] });
  });
});

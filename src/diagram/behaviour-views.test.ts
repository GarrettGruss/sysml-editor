import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { createDiagram } from "./create.js";
import type { DiagramKind } from "../shared/diagram-format.js";
import { resolveDiagram } from "./resolve.js";
import { buildViewModel } from "./view-model.js";

async function view(src: string, root: string, kind: DiagramKind) {
  const index = await modelOf({ "file:///w/m.sysml": src });
  const doc = createDiagram(index as unknown as ServerIndex, root, kind);
  return buildViewModel(doc, resolveDiagram(doc, index as unknown as ServerIndex), index as unknown as ServerIndex);
}

/** The messages of a sequence view that are drawn as replies, by name. */
async function replies(messages: string): Promise<string[]> {
  const names = [...messages.matchAll(/message (\w+)/g)].map((m) => m[1]!);
  const order = names.slice(1).map((n, i) => `first ${names[i]} then ${n};`).join(" ");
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
  it("a request back while the first call waits is a request, its answer a reply", async () => {
    // a calls b; b asks a (the same direction as a reply to nothing open? no: a request a->b is open, so b->a closes it)
    expect(await replies("message c from a to b; message back from b to a;")).toEqual(["back"]);
    expect(await replies("message c from a to b; message q from a to b; message qa from b to a; message ca from b to a;")).toEqual(["ca", "qa"]);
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
});

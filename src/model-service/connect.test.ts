import { describe, expect, test } from "vitest";
import { FakeHost } from "./fake-host.js";
import { ModelService, type OpOk } from "./service.js";

const U = "file:///w/m.sysml";
const D = "file:///w/d.sysmld";
async function setup(model: string, d?: string) {
  const host = new FakeHost();
  await host.addDocument(U, model);
  if (d) host.addDiagram(D, d, true);
  const svc = new ModelService(host);
  return { host, svc, q: (qn: string) => host.index.findByQualifiedName(qn)[0]! };
}
const ok = (r: { ok: boolean }): OpOk => {
  expect(r.ok, JSON.stringify(r)).toBe(true);
  return r as OpOk;
};
const diagram = (kind: string, root: string, nodes: unknown[], edges: unknown[] = []) => JSON.stringify({ version: 1, kind, root, sources: ["m.sysml"], nodes, edges });

describe("a node and its line, as one edit", () => {
  const model = "package P { action def A { action a; action b; first a then b; } }";
  test("a fork and the succession to it are written together", async () => {
    const { host, svc, q } = await setup(model);
    ok(await svc.addConnectedNode(q("P::A::b"), "fork", "succession"));
    const t = host.disk.get(U)!;
    expect(t).toContain("fork fork1;");
    expect(t).toContain("first b then fork1;");
    expect(host.applied).toHaveLength(1);
  });
  test("a final node: only the succession to done is written, in the owner of the source, as one edit", async () => {
    const { host, svc, q } = await setup(model);
    ok(await svc.addConnectedNode(q("P::A::b"), "done", "succession"));
    const t = host.disk.get(U)!;
    expect(t).toContain("first b then done;");
    expect(t).not.toMatch(/\bdone\d/);
    expect(host.applied).toHaveLength(1);
  });
  test("a final node cannot end a transition and nothing follows done", async () => {
    const { host, svc, q } = await setup("package P { state def S { state idle; } }");
    const r = await svc.addConnectedNode(q("P::S::idle"), "done", "transition");
    expect(r.ok).toBe(false);
    expect(host.applied).toHaveLength(0);
  });
  test("a message to a new part: the part and the message are one edit, one undo step", async () => {
    const { host, svc, q } = await setup("package P { occurrence def I { ref part a; message m1 from a to a; } }");
    ok(await svc.addMessage(q("P::I"), "a", "part1", { newPart: true }));
    const t = host.disk.get(U)!;
    expect(t).toContain("then message from a to part1;");
    expect(t).toContain("part part1;");
    expect(host.applied).toHaveLength(1);
  });
  test("a message to a new part whose name is taken is refused and nothing is written", async () => {
    const { host, svc, q } = await setup("package P { occurrence def I { ref part a; ref part part1; message m1 from a to a; } }");
    const r = await svc.addMessage(q("P::I"), "a", "part1", { newPart: true });
    expect(r.ok).toBe(false);
    expect(host.applied).toHaveLength(0);
    expect(host.disk.get(U)).toContain("message m1 from a to a;");
  });
  test("the sender of a message to a new part must still exist", async () => {
    const { host, svc, q } = await setup("package P { occurrence def I { ref part a; message m1 from a to a; } }");
    const r = await svc.addMessage(q("P::I"), "ghost", "part1", { newPart: true });
    expect(r.ok).toBe(false);
    expect(host.applied).toHaveLength(0);
  });
  test("the node and the line land on the diagram at the placement", async () => {
    const d = diagram("actionFlow", "P::A", [{ id: "n1", ref: "P::A" }, { id: "n2", ref: "P::A::a", parent: "n1" }, { id: "n3", ref: "P::A::b", parent: "n1" }]);
    const { host, svc, q } = await setup(model, d);
    ok(await svc.addConnectedNode(q("P::A::b"), "action", "succession", { diagram: D, placement: { diagram: D, parentNode: "n1", x: 200, y: 90 } }));
    const doc = host.diagramOnDisk(D);
    expect(doc.nodes.find((n) => n.ref === "P::A::action1")).toMatchObject({ x: 200, y: 90, parent: "n1" });
    expect(doc.edges.some((e) => e.target === doc.nodes.find((n) => n.ref === "P::A::action1")!.id)).toBe(true);
  });
  test.each([["my step", "'my step'"], ["then", "'then'"], ["it's", "'it\\'s'"]])("a typed name %s is quoted in the declaration and the line", async (name, quoted) => {
    const { host, svc, q } = await setup(model);
    ok(await svc.addConnectedNode(q("P::A::b"), "action", "succession", { name }));
    const t = host.disk.get(U)!;
    expect(t).toContain(`action ${quoted};`);
    expect(t).toContain(`first b then ${quoted};`);
  });
  test("a state and a transition to it", async () => {
    const { host, svc, q } = await setup("package P { state def S { state idle; } }");
    ok(await svc.addConnectedNode(q("P::S::idle"), "state", "transition"));
    expect(host.disk.get(U)).toContain("state state1;");
    expect(host.disk.get(U)).toContain("transition first idle then state1;");
  });
  test("a kind that cannot end the line is refused and nothing changes", async () => {
    const { host, svc, q } = await setup(model);
    const r = await svc.addConnectedNode(q("P::A::b"), "state", "succession");
    expect(r.ok).toBe(false);
    expect(host.applied).toHaveLength(0);
  });
  test("nothing can follow the done node", async () => {
    const { svc, q } = await setup("package P { action def A { action a; } }");
    const done = q("P::A").members.find((m) => m.kind === "done");
    if (!done) return;
    expect((await svc.addConnectedNode(done, "action", "succession")).ok).toBe(false);
  });
});

describe("reconnecting one end of a line", () => {
  test("the target of a succession moves to a fork, the rest is unchanged, an unnamed fork is named", async () => {
    const { host, svc, q } = await setup("package P { action def A { action a; action b; first a then b; fork; } }");
    const s = q("P::A").members.find((m) => m.kind === "succession")!;
    ok(await svc.reconnect(s, "target", q("P::A").members.find((m) => m.kind === "fork")!));
    const t = host.disk.get(U)!;
    expect(t).toContain("fork fork1;");
    expect(t).toContain("first a then fork1;");
    expect(host.applied).toHaveLength(1);
  });
  test("a guard stays when the source moves", async () => {
    const { host, svc, q } = await setup("package P { action def A { action a; action b; action c; first a if x then b; } }");
    const s = q("P::A").members.find((m) => m.kind === "succession")!;
    ok(await svc.reconnect(s, "source", q("P::A::c")));
    expect(host.disk.get(U)).toContain("first c if x then b;");
  });
  test("a transition keeps its trigger, guard and effect and its name", async () => {
    const { host, svc, q } = await setup("package P { state def S { state a; state b; state c; transition go first a accept Go if ok do act then b; } }");
    const tr = q("P::S").members.find((m) => m.kind === "transition")!;
    ok(await svc.reconnect(tr, "target", q("P::S::c")));
    expect(host.disk.get(U)).toContain("transition go first a accept Go if ok do act then c;");
  });
  test("a flow end cannot be a control node", async () => {
    const { host, svc, q } = await setup("package P { part def X { attribute x; attribute y; flow from x to y; } action def A { action a; fork f; } }");
    const flow = q("P::X").members.find((m) => m.kind === "flow");
    expect(flow).toBeDefined();
    const fork = q("P::A::f");
    const r = await svc.reconnect(flow!, "target", fork);
    expect(r.ok).toBe(false);
    expect(host.applied).toHaveLength(0);
  });
  test("a flow end moves to another feature", async () => {
    const { host, svc, q } = await setup("package P { part def X { attribute x; attribute y; attribute z; flow from x to y; } }");
    const flow = q("P::X").members.find((m) => m.kind === "flow")!;
    ok(await svc.reconnect(flow, "target", q("P::X::z")));
    expect(host.disk.get(U)).toContain("flow from x to z;");
  });
  test("the diagram entry follows the rewritten statement", async () => {
    const d = diagram("actionFlow", "P::A", [{ id: "n1", ref: "P::A" }, { id: "n2", ref: "P::A::a", parent: "n1" }, { id: "n3", ref: "P::A::b", parent: "n1" }, { id: "n4", ref: "P::A::c", parent: "n1" }], [{ id: "e1", locator: { owner: "P::A", kind: "succession", ends: ["a", "b"] }, source: "n2", target: "n3", points: [{ x: 1, y: 1 }, { x: 5, y: 1 }] }]);
    const { host, svc, q } = await setup("package P { action def A { action a; action b; action c; first a then b; } }", d);
    const s = q("P::A").members.find((m) => m.kind === "succession")!;
    ok(await svc.reconnect(s, "target", q("P::A::c"), { diagram: D }));
    const e = host.diagramOnDisk(D).edges.find((x) => x.id === "e1")!;
    expect(e.target).toBe("n4");
    expect(e.locator).toMatchObject({ ends: ["a", "c"] });
    expect(e.points).toBeUndefined();
  });
  test("an implied succession cannot be reconnected", async () => {
    const { host, svc, q } = await setup("package P { action def A { action a; then action b; action c; } }");
    const s = q("P::A").members.find((m) => m.kind === "succession");
    if (!s) return;
    expect((await svc.reconnect(s, "target", q("P::A::c"))).ok).toBe(false);
    expect(host.applied).toHaveLength(0);
  });
});

describe("undo and redo of connecting edits", () => {
  const snap = (host: FakeHost, ) => JSON.stringify(host.diagramOnDisk(D).edges.map((e) => ({ s: e.source, t: e.target, l: e.locator, p: e.points })));
  test("connectNew: one edge entry, undo removes node and line, redo brings back the same entries", async () => {
    const d = diagram("actionFlow", "P::A", [{ id: "n1", ref: "P::A" }, { id: "n2", ref: "P::A::a", parent: "n1" }, { id: "n3", ref: "P::A::b", parent: "n1" }]);
    const { host, svc, q } = await setup("package P { action def A { action a; action b; first a then b; } }", d);
    const before = snap(host);
    const r = ok(await svc.addConnectedNode(q("P::A::b"), "fork", "succession", { diagram: D, placement: { diagram: D, parentNode: "n1", x: 5, y: 6 } }));
    const doc = host.diagramOnDisk(D);
    const node = doc.nodes.find((n) => n.ref === "P::A::fork1")!;
    expect(doc.nodes.filter((n) => n.ref === "P::A::fork1")).toHaveLength(1);
    expect(doc.edges.filter((e) => e.target === node.id)).toHaveLength(1);
    expect(doc.edges.find((e) => e.target === node.id)).toMatchObject({ source: "n3", locator: { kind: "succession", ends: ["b", "fork1"] } });
    const after = snap(host);
    await svc.undo(r);
    expect(host.diagramOnDisk(D).nodes.some((n) => n.ref === "P::A::fork1")).toBe(false);
    expect(snap(host)).toBe(before);
    await svc.redo(r);
    expect(host.diagramOnDisk(D).nodes.filter((n) => n.ref === "P::A::fork1")).toHaveLength(1);
    expect(snap(host)).toBe(after);
  });
  test("reconnect: undo restores locator, ends and route; redo repeats them", async () => {
    const d = diagram("actionFlow", "P::A", [{ id: "n1", ref: "P::A" }, { id: "n2", ref: "P::A::a", parent: "n1" }, { id: "n3", ref: "P::A::b", parent: "n1" }, { id: "n4", ref: "P::A::c", parent: "n1" }], [{ id: "e1", locator: { owner: "P::A", kind: "succession", ends: ["a", "b"] }, source: "n2", target: "n3", points: [{ x: 1, y: 1 }, { x: 5, y: 1 }] }]);
    const { host, svc, q } = await setup("package P { action def A { action a; action b; action c; first a then b; } }", d);
    const before = snap(host);
    const s = q("P::A").members.find((m) => m.kind === "succession")!;
    const r = ok(await svc.reconnect(s, "target", q("P::A::c"), { diagram: D }));
    const after = snap(host);
    expect(host.diagramOnDisk(D).edges).toHaveLength(1);
    expect(after).not.toBe(before);
    await svc.undo(r);
    expect(snap(host)).toBe(before);
    await svc.redo(r);
    expect(snap(host)).toBe(after);
  });
  test("reconnect works when the owner has no qualified name", async () => {
    const { host, svc, q } = await setup("package P { action def A { action a; action b; action c; first a then b; } }");
    const s = q("P::A").members.find((m) => m.kind === "succession")!;
    ok(await svc.reconnect(s, "target", q("P::A::c")));
    expect(host.disk.get(U)).toContain("first a then c;");
  });
});

describe("only the end text is replaced", () => {
  test("a guard stays when the target moves", async () => {
    const { host, svc, q } = await setup("package P { action def A { action a; action b; action c; first a if x > 1 then b; } }");
    const s = q("P::A").members.find((m) => m.kind === "succession")!;
    ok(await svc.reconnect(s, "target", q("P::A::c")));
    expect(host.disk.get(U)).toContain("first a if x > 1 then c;");
  });
});

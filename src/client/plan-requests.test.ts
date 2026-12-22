import { describe, expect, it } from "vitest";
import { OpenPhases } from "../diagram/open-phases.js";
import { ServerPlanner, createIntent, deleteIntent, propertyIntent, renameIntent, toPlanResult, type PlanResponse } from "./plan-requests.js";

const plan = { edits: [{ uri: "file:///a.sysml", range: { start: 1, end: 2 }, newText: "x" }], description: "Rename A", sources: [{ uri: "file:///a.sysml", length: 3, hash: "h" }] };

describe("toPlanResult", () => {
  it("turns a plan into the plan the apply path takes", () => {
    expect(toPlanResult({ plan, edit: { documentChanges: [] } })).toMatchObject({ ok: true, description: "Rename A", edits: plan.edits, sources: plan.sources });
  });
  it("turns a refusal into a failure with the planner's reason", () => {
    expect(toPlanResult({ refused: "A member named Car already exists." })).toEqual({ ok: false, reason: "A member named Car already exists." });
  });
});

describe("ServerPlanner", () => {
  it("sends model/plan with the intent, the document versions and the closed diagrams", async () => {
    const calls: { method: string; params: unknown }[] = [];
    const p = new ServerPlanner(async <T>(method: string, params: unknown) => (calls.push({ method, params }), { plan } as T), () => ({ "file:///a.sysml": 4 }));
    const r = await p.plan(renameIntent("A::B", "C"), [{ uri: "file:///d.sysmld", text: "{}" } as never]);
    expect(r.ok).toBe(true);
    expect(calls).toEqual([{ method: "model/plan", params: { intent: { op: "rename", id: "A::B", newName: "C" }, docVersions: { "file:///a.sysml": 4 }, diagrams: [{ uri: "file:///d.sysmld", text: "{}" }] } }]);
  });
  it("asks again after a version mismatch and gives up after three tries", async () => {
    let n = 0;
    const p = new ServerPlanner(async <T>() => ((++n < 2 ? { refused: "old", stale: true } : { plan }) satisfies PlanResponse) as T, () => ({}));
    expect((await p.plan(deleteIntent("A"))).ok).toBe(true);
    expect(n).toBe(2);
    n = -10;
    const r = await p.plan(deleteIntent("A"));
    expect(r).toEqual({ ok: false, reason: "old" });
    expect(n).toBe(-7);
  });
  it("names the project and reads what the dependents took", async () => {
    const calls: unknown[] = [];
    const followed = [{ name: "app", root: "/w/app", references: 2, uses: 0, imports: 0, unjudged: 0 }];
    const p = new ServerPlanner(async <T>(_m: string, params: unknown) => (calls.push(params), { plan, followed, notUpdated: ["old (/w/old)"] } as T), () => ({}));
    const r = await p.plan(renameIntent("A::B", "C"), [], "/w/lib");
    expect(calls[0]).toMatchObject({ project: "/w/lib" });
    expect(r).toMatchObject({ ok: true, followed, notUpdated: ["old (/w/old)"] });
    await p.plan(renameIntent("A::B", "C"));
    expect(calls[1]).not.toHaveProperty("project");
  });
  it("asks for a diagram", async () => {
    const p = new ServerPlanner(async <T>(m: string, params: unknown) => ({ m, params }) as T, () => ({}));
    expect(await p.diagram("file:///d.sysmld")).toEqual({ m: "model/diagram", params: { uri: "file:///d.sysmld" } });
  });
});

describe("intents", () => {
  it("plans exactly one changed property", () => {
    expect(propertyIntent("A::B", { name: "C" })).toEqual({ op: "rename", id: "A::B", newName: "C" });
    expect(propertyIntent("A::B", { documentation: "" })).toEqual({ op: "setDocumentation", id: "A::B", documentation: null });
    expect(propertyIntent("A::B", { shortName: "R1" })).toEqual({ op: "setShortName", id: "A::B", shortName: "R1" });
    expect(propertyIntent("A::B", { multiplicity: null })).toEqual({ op: "setMultiplicity", id: "A::B", multiplicity: null });
    expect(propertyIntent("A::B", { direction: "in" })).toMatchObject({ op: "setDirection", direction: "in" });
    expect(propertyIntent("A::B", { visibility: undefined, name: "X" })).toMatchObject({ op: "rename" });
  });
  it("leaves several properties, types and values to the TypeScript planner", () => {
    expect(propertyIntent("A", { name: "X", documentation: "d" })).toBeUndefined();
    expect(propertyIntent("A", { type: "T" })).toBeUndefined();
    expect(propertyIntent("A", { expression: "1" })).toBeUndefined();
    expect(propertyIntent("A", {})).toBeUndefined();
  });
  it("creates plain members only", () => {
    expect(createIntent("A", { kind: "part def", name: "X", multiplicity: "[2]" })).toEqual({ op: "create", owner: "A", kind: "part def", name: "X", multiplicity: "[2]" });
    expect(createIntent("A", { kind: "start" })).toBeUndefined();
    expect(createIntent("A", { kind: "part", name: "x", type: "T" })).toBeUndefined();
    expect(createIntent("A", { kind: "part", name: "x", documentation: "d" })).toBeUndefined();
  });
});

describe("open phases", () => {
  it("adds the server time to the line", () => {
    const ph = new OpenPhases(() => 0);
    ph.note("server_ms", 3.2);
    expect(ph.fields()).toMatchObject({ server_ms: 3.2, total_ms: 0 });
  });
});

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";
import { hasMeasurable, flowItem } from "./checks.js";

async function plan(body: string) {
  const index = new ModelIndex();
  index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
  index.setDocument("file:///w/Model.sysml", `package Model { private import DoDAF::*;\n${body}\n}`);
  return generateDocument({
    index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: true,
    uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
    files: { isTrusted: () => true, exists: async () => false, writeText: async () => undefined, writeBytes: async () => undefined, readBytes: async () => new Uint8Array() } as never,
    diagrams: new FakeDiagrams(),
  });
}

describe("measurable requirements (#569)", () => {
  it("recognises numbers with units and comparisons", () => {
    expect(hasMeasurable("within 5 seconds")).toBe(true);
    expect(hasMeasurable("latency <= 200 [ms]")).toBe(true);
    expect(hasMeasurable("uptime of 99.9%")).toBe(true);
    expect(hasMeasurable("value < 5")).toBe(true);
    expect(hasMeasurable("shall dispatch quickly")).toBe(false);
    expect(hasMeasurable("version2 and 3 units")).toBe(false);
    expect(hasMeasurable("within TBD s")).toBe(true);
    expect(hasMeasurable("latency TBD [ms]")).toBe(true);
    expect(hasMeasurable("value is TBD")).toBe(false);
    expect(hasMeasurable("a -> 5 b")).toBe(false);
    expect(hasMeasurable("x >= 5")).toBe(true);
    expect(hasMeasurable("5\u00a0ms")).toBe(true);
    expect(hasMeasurable("10 calls/min")).toBe(true);
    expect(hasMeasurable("20 °C")).toBe(true);
    expect(hasMeasurable("3 µs")).toBe(true);
    expect(hasMeasurable("40 W")).toBe(true);
  });
  it("flags requirements without a measurable target", async () => {
    const r = await plan("requirement def Fast { doc /* Dispatch shall be fast. */ }");
    expect(r.gaps.filter((g) => g.message.includes("measurable"))).toEqual([expect.objectContaining({ view: "SV-5a" })]);
  });
  it("accepts a timed requirement", async () => {
    const r = await plan("requirement def Fast { doc /* Dispatch shall complete within 5 seconds. */ }");
    expect(r.gaps.some((g) => g.message.includes("measurable"))).toBe(false);
  });
});

describe("StdV-1 gap (#570) and intentionally empty views (#583)", () => {
  it("reports a missing Standard as a gap", async () => {
    const r = await plan("#System part def A;");
    expect(r.gaps.find((g) => g.view === "StdV-1")?.message).toContain("No @Standard");
    expect(r.missing["StdV-1"]).toEqual(["Standard"]);
  });
  it("ignores case and notes views that have content", async () => {
    const r = await plan(`#System part def A;\n#OperationalPerformer part p;\npart def Marker { comment /* stdv-1, ov-1 intentionally left empty: Not needed. */ }`);
    expect(r.views.find((v) => v.id === "StdV-1")?.reason).toBe("Not needed.");
    expect(r.gaps.some((g) => g.view === "StdV-1")).toBe(false);
    expect(r.views.find((v) => v.id === "OV-1")).toMatchObject({ note: expect.stringContaining("has an intentionally-empty comment but also has content") });
    expect(r.views.find((v) => v.id === "OV-1")?.reason).toBeUndefined();
  });
  it("suppresses the measurable gap of a marked, empty SV-5a", async () => {
    const r = await plan(`requirement def Fast { doc /* Dispatch shall be fast. */ }\npart def Marker { comment /* SV-5a intentionally left empty: Traced elsewhere. */ }`);
    expect(r.views.find((v) => v.id === "SV-5a")).toMatchObject({ status: "empty", reason: "Traced elsewhere." });
    expect(r.gaps.some((g) => g.view === "SV-5a")).toBe(false);
  });
  it("reports the reason instead of a gap or missing for a marked view", async () => {
    const r = await plan(`#System part def A;\npart def Marker { comment /* StdV-1, OV-4 intentionally left empty: No standards apply to this study. */ }`);
    expect(r.gaps.some((g) => g.view === "StdV-1")).toBe(false);
    expect(r.missing["StdV-1"]).toBeUndefined();
    expect(r.views.find((v) => v.id === "StdV-1")).toMatchObject({ status: "empty", reason: "No standards apply to this study." });
    expect(r.views.find((v) => v.id === "OV-4")?.reason).toBe("No standards apply to this study.");
    expect(r.views.find((v) => v.id === "CV-1")?.reason).toBeUndefined();
  });
});

describe("weak SV-4 function chain (#602)", () => {
  it("parses the item of a flow", () => {
    expect(flowItem("flow of Msg from a.o to b.i;")).toBe("Msg");
    expect(flowItem("flow from a to b;")).toBeUndefined();
  });
  const model = (flow: string) => `item def Msg; item def Other;
#SystemFunction action def F { out item o : Msg; }
#SystemFunction action def G { in item i : Msg; }
#SystemFunction action def H { in item i : Other; }
part def S { #SystemFunction action f : F; #SystemFunction action g : G; #SystemFunction action h : H; ${flow} }`;
  const weak = (r: Awaited<ReturnType<typeof plan>>) => r.gaps.find((g) => g.message.startsWith("SV-4 function chain is weak"))?.message;
  it("accepts a flow whose item matches both ends", async () => {
    expect(weak(await plan(model("flow of Msg from f.o to g.i;")))).toBeUndefined();
  });
  it("flags a flow without an item", async () => {
    expect(weak(await plan(model("flow from f to g;")))).toContain("f to g carries no item");
  });
  it("flags an item that does not match an end", async () => {
    expect(weak(await plan(model("flow of Msg from f.o to h.i;")))).toContain("f to h carries Msg but h.i is typed Other");
  });
});

describe("SV-2 flows without an SV-4 function flow (#576)", () => {
  it("is a gap", async () => {
    const r = await plan(`item def Pkt; #System part def A { doc /* a */ } #System part def B { doc /* b */ }
#SystemFunction action fa { doc /* x */ } #SystemFunction action fb { doc /* y */ }
part def Box { part a : A; part b : B; flow of Pkt from a to b; }
allocate fa to A; allocate fb to B;`);
    expect(r.gaps.find((g) => g.view === "SV-2")?.message).toContain("SV-2 flows with no matching SV-4 function flow: A to B");
  });
});

describe("exchange completeness (#673)", () => {
  const base = (extra: string, sv: string) => `item def Msg; item def Rpt;
#OperationalActivity action def Act { out item m : Msg; ${extra} }
#OperationalPerformer part def P { doc /* p */ }
#OperationalPerformer part def Q { doc /* q */ }
#System part def S1 { doc /* s */ }
#System part def S2 { doc /* s */ }
part def Net { #OperationalPerformer part p : P; #OperationalPerformer part q : Q;
  #OperationalExchange flow of Msg from p to q;
  #OperationalExchange flow of Rpt from q to p; }
part def Sys { #System part a : S1; #System part b : S2; ${sv} }`;
  const has = (r: { gaps: { view: string; message: string }[] }, view: string, text: string) => r.gaps.some((g) => g.view === view && g.message.includes(text));
  it("flags an unproduced exchange and an OV-2 exchange missing from SV-2", async () => {
    const r = await plan(base("", "flow of Msg from a to b;"));
    expect(has(r, "OV-2", "exchange of Rpt is produced or consumed by no")).toBe(true);
    expect(has(r, "OV-2", "exchange of Msg is produced")).toBe(false);
    expect(has(r, "SV-2", "OV-2 exchange of Rpt has no SV-2")).toBe(true);
    expect(has(r, "SV-2", "OV-2 exchange of Msg has no SV-2")).toBe(false);
  });
  it("is quiet when every exchange is used and mirrored", async () => {
    const r = await plan(base("in item r : Rpt;", "flow of Msg from a to b; flow of Rpt from b to a;"));
    expect(has(r, "OV-2", "produced or consumed by no")).toBe(false);
    expect(has(r, "SV-2", "has no SV-2")).toBe(false);
  });
  it("counts a flow of the item between an activity's own actions", async () => {
    const r = await plan(base("action x; action y; flow of Rpt from x to y;", "flow of Msg from a to b;"));
    expect(has(r, "OV-2", "exchange of Rpt is produced")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { run } from "./run9.test.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run10");
const model = readFileSync(join(dir, "Model.sysml"), "utf8");

type Doc = { nodes: { id: string; ref?: string; parent?: string }[]; edges: { source: string; target: string; locator?: { kind: string } }[] };

describe("DoDAF generation on the run 10 model (#209)", () => {
  it("does not call CV-2 flat when capabilities specialise one another, and never escapes `:>`", async () => {
    const { md, report } = await run(model);
    expect(report.views.find((v) => v.id === "CV-2")!.note).toBeUndefined();
    expect(md).not.toContain("taxonomy is flat");
    const flat = await run(model.replace(/ :> EmergencyResponse/g, ""));
    expect(flat.md).toContain("taxonomy is flat");
    expect(flat.md).not.toContain(":>");
    expect(flat.md).not.toContain("&gt;");
  });

  it("draws no SV-4 allocation edge to a system that contains the function", async () => {
    const { diagrams } = await run(model);
    const d = diagrams.files.get("Model-SV-4.sysmld") as Doc;
    const parent = new Map(d.nodes.map((n) => [n.id, n.parent]));
    const inside = (id: string, anc: string) => { for (let p = parent.get(id); p; p = parent.get(p)) if (p === anc) return true; return false; };
    expect(d.edges.filter((e) => e.locator?.kind === "allocation" && inside(e.source, e.target))).toEqual([]);
  });

  it("counts an allocation to an action def for the usages typed by it", async () => {
    const m = model.replace(/^\s*allocate \w+ to [a-z]\w*;\s*$/gm, "");
    expect(m).not.toMatch(/allocate \w+ to answerCall/);
    const { md } = await run(m);
    const row = md.split("\n").filter((l) => l.startsWith("| AnswerCall |")).pop()!;
    expect(row).toContain("X");
    const unallocated = (await run(m)).report.gaps.filter((g) => g.view === "SV-5a");
    expect(unallocated).toEqual([]);
  });

  it("notes that SV-1 has no connections and OV-1 has no picture, without listing OV1Graphic as missing", async () => {
    const { report, md } = await run(model);
    expect(report.missing).toEqual({});
    expect(md).not.toContain("OV-1 is drawn from the model");
    expect(md).not.toContain("@OV1Graphic");
    expect(md).toContain("This concept graphic is drawn from the model");
    expect(report.views.find((v) => v.id === "OV-1")?.note).toContain("OV-1 is drawn from the model");
    expect(md).toContain("No interfaces between systems are modelled.");
    expect(report.gaps.some((g) => g.view === "SV-1")).toBe(true);
  });
});

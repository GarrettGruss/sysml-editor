import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

async function run(body: string) {
  const index = new ModelIndex();
  index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
  index.setDocument("file:///w/Model.sysml", `package Model { private import DoDAF::*;\n${body}\n}`);
  const diagrams = new FakeDiagrams();
  await generateDocument({
    index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
    uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
    files: { isTrusted: () => true, exists: async () => false, writeText: async () => undefined, writeBytes: async () => undefined, readBytes: async () => new Uint8Array() } as never,
    diagrams,
  });
  const docs = new Map<string, DiagramDocument>();
  for (const [k, d] of diagrams.files) if (d !== "invalid") docs.set(k.replace(/^.*Model-/, "").replace(".sysmld", ""), d);
  return docs;
}

/** `n` systems nested in a part def, each with `fns(i)` functions; `flows` adds a succession between consecutive systems. */
function systems(n: number, fns: (i: number) => number, flows: boolean): string {
  let s = "package Sys { part def Grp {\n";
  for (let i = 0; i < n; i++) {
    s += `#System part s${i} {\n`;
    for (let j = 0; j < fns(i); j++) s += `#SystemFunction action f${j};\n`;
    s += "}\n";
  }
  if (flows) for (let i = 0; i + 1 < n; i++) s += `first s${i}.f0 then s${i + 1}.f0;\n`;
  return s + "} }";
}

describe("SV-4 split (#167)", () => {
  const sizes = (i: number) => (i < 6 ? 2 : 1);
  it("shows nested systems and puts every function on a detail diagram", async () => {
    const docs = await run(systems(9, sizes, true));
    const names = [...docs.keys()].filter((k) => k.startsWith("SV-4"));
    expect(names).toContain("SV-4-Overview");
    expect(names.some((k) => k.startsWith("SV-4-OtherSystems"))).toBe(true);
    for (const d of docs.values()) expect(d.nodes.length).toBeLessThanOrEqual(20);
    const ov = docs.get("SV-4-Overview")!;
    expect(ov.nodes.filter((n) => /::s\d$/.test(n.ref ?? "")).length).toBe(9);
    expect(ov.nodes.some((n) => /::f\d$/.test(n.ref ?? ""))).toBe(false);
    expect(ov.edges.length).toBe(8);
    const seen = new Set<string>();
    for (const [k, d] of docs) {
      if (!k.startsWith("SV-4") || k === "SV-4-Overview") continue;
      for (const n of d.nodes.filter((n) => /::f\d$/.test(n.ref ?? ""))) {
        seen.add(n.ref!);
        expect(d.nodes.find((p) => p.id === n.parent)?.ref).toMatch(/::s\d$/);
      }
    }
    expect(seen.size).toBe(6 * 2 + 3);
  });
  it("skips the overview when no flow crosses systems", async () => {
    const docs = await run(systems(9, sizes, false));
    expect([...docs.keys()]).not.toContain("SV-4-Overview");
    expect([...docs.keys()].some((k) => k.startsWith("SV-4-OtherSystems"))).toBe(true);
  });
  it("draws a small SV-4 as one diagram with the systems shown", async () => {
    const docs = await run(systems(3, () => 2, true));
    expect(docs.get("SV-4")!.nodes.filter((n) => /::s\d$/.test(n.ref ?? "")).length).toBe(3);
  });
});

describe("OV-5b split (#189)", () => {
  it("keeps the parent with collapsed sub-activities and gives each sub-activity a diagram", async () => {
    let b = "action def Top {\n";
    for (let i = 0; i < 3; i++) {
      b += `#OperationalActivity action sub${i} {\n`;
      for (let j = 0; j < 7; j++) b += `#OperationalActivity action a${j};\n`;
      b += "}\n";
    }
    b += "first sub0 then sub1;\nfirst sub1 then sub2;\n}";
    const docs = await run(b);
    const parent = docs.get("OV-5b-Top")!;
    expect(parent.nodes.map((n) => n.ref).sort()).toEqual(["Model::Top", "Model::Top::sub0", "Model::Top::sub1", "Model::Top::sub2"]);
    expect(parent.edges.length).toBe(2);
    for (let i = 0; i < 3; i++) expect(docs.get(`OV-5b-sub${i}`)!.nodes.length).toBe(8);
    for (const d of docs.values()) expect(d.nodes.length).toBeLessThanOrEqual(20);
  });
});

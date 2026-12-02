import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { resolveDiagram } from "../diagram/resolve.js";
import { buildViewModel } from "../diagram/view-model.js";
import { candidateBuilds, makeDiagram } from "./diagram-builds.js";
import { buildAv2, buildOv4 } from "./tables/index.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run19");
const index = new ModelIndex();
index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(dir, "DoDAF.sysml"), "utf8"));
index.setDocument("file:///w/model.sysml", readFileSync(join(dir, "model.sysml"), "utf8"));
const root = index.findByQualifiedName("Model")[0]!;

describe("run 19 (#259)", () => {
  it("AV-2 uses short names unless two elements collide", () => {
    const names = buildAv2(index, root).rows.map((r) => r[0]!);
    expect(names).toContain("Psap");
    for (const n of names) if (n.includes("::")) expect(names.filter((m) => m.split("::").pop() === n.split("::").pop()).length).toBeGreaterThan(1);
  });
  it("OV-4 lists organizations in model order", () => {
    const orgs = buildOv4(index, root).rows.filter((r) => r[0] === "1").map((r) => r[1]);
    expect(orgs).toEqual(["Psap", "FieldResponders"]);
  });
  it("SV-4 view model lists no cited standards in compartments", () => {
    const lines: string[] = [];
    for (const b of candidateBuilds(index, "SV-4", "general", root)) {
      const doc = makeDiagram(index, b, (() => ({ file: "x", line: 0 })) as never);
      const vm = buildViewModel(doc, resolveDiagram(doc, index), index);
      for (const n of vm.nodes) for (const c of n.compartments ?? []) lines.push(...c.lines);
    }
    expect(lines.filter((l) => /\b(nena|p25)\b/.test(l))).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { modelOf } from "../../test/support/model.js";
import { type ModelReader } from "../shared/model/reader.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";
import { makeSourceMapper, resolveDiagram } from "../diagram/resolve.js";
import { buildViewModel } from "../diagram/view-model.js";
import { lintDiagram } from "../diagram/lint.js";

async function load(model: string) {
  const index = await modelOf({ ["file:///w/DoDAF.sysml"]: readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"), ["file:///w/Model.sysml"]: model });
  return index;
}

async function run(index: ModelReader) {
  const out = new Map<string, string>();
  const diagrams = new FakeDiagrams();
  const report = await generateDocument({
    index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
    uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
    files: { isTrusted: () => true, exists: async (p: string) => out.has(p), writeText: async (p: string, t: string) => void out.set(p, t), writeBytes: async () => undefined, readBytes: async () => new Uint8Array() } as never,
    diagrams,
  });
  return { report, diagrams, out };
}

const structures = (d: FakeDiagrams) => [...d.files].filter(([k]) => /SV-1-Structure/.test(k));

describe("SV-1 structure diagram (#187)", () => {
  it("draws composition, reference, specialisation and typing between the #System definitions", async () => {
    const ix = await load(`package Model { private import DoDAF::*;
      #System part def Base {}
      #System part def Engine :> Base {}
      #System part def Wheel {}
      #System part def Car { part engine : Engine; part wheels : Wheel[4]; ref part driver : Wheel; }
      part car : Car;
    }`);
    const { diagrams, out } = await run(ix);
    const [path, doc] = structures(diagrams)[0]!;
    if (doc === "invalid") throw new Error("invalid");
    expect(path).toBe("Model-SV-1-Structure.sysmld");
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    const count = (s: string) => vm.edges.filter((e) => e.style === s).length;
    expect(count("composition")).toBe(2);
    expect(count("association")).toBe(1);
    expect(count("specialization")).toBe(1);
    expect(lintDiagram(doc, ix, makeSourceMapper()).filter((w) => w.code === "too-many-elements")).toEqual([]);
    expect(out.get("docs/dodaf/Model.md")).toContain("images/SV-1-Structure.svg");
  });

  it("CV-2 draws specialisation edges between capability definitions", async () => {
    const ix = await load(`package Model { private import DoDAF::*;
      package Caps {
        #Capability part def Respond {}
        #Capability part def Dispatch :> Respond {}
        #Capability part def Track :> Respond {}
      }
    }`);
    const { diagrams } = await run(ix);
    const [, doc] = [...diagrams.files].find(([k]) => k.endsWith("CV-2.sysmld"))!;
    if (doc === "invalid") throw new Error("invalid");
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(vm.edges.filter((e) => e.style === "specialization")).toHaveLength(2);
  });

  it("on the dispatch fixture", async () => {
    const ix = await load(readFileSync(join(__dirname, "../../test/fixtures/dodaf-dispatch/Model.sysml"), "utf8"));
    const { diagrams } = await run(ix);
    const found = structures(diagrams);
    expect(found.length).toBeGreaterThan(0);
    for (const [, doc] of found) {
      if (doc === "invalid") throw new Error("invalid");
      const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
      expect(doc.nodes.length).toBeLessThanOrEqual(20);
      expect(vm.edges.some((e) => e.style === "composition")).toBe(true);
    }
  });
});

describe("run 7 tags (#193)", () => {
  const model = `package Model { private import DoDAF::*;
    #System part def Sys { part a : Sub; }
    #System part def Sub {}
    #OperationalPerformer part def Boss {}
    #OperationalPerformer part def Aide {}
    part def Ctx { part boss : Boss; part aide : Aide;
      message m of Boss from boss to aide; }
    action def Flow { #SystemFunction action answer; #SystemFunction action locate; first answer then locate; }
  }`;
  it("treats a usage typed by a tagged definition as tagged", async () => {
    const ix = await load(model);
    const { selectByMetadata } = await import("./library.js");
    const names = selectByMetadata(ix, "OperationalPerformer").map((e) => e.qualifiedName);
    expect(names).toEqual(expect.arrayContaining(["Model::Ctx::boss", "Model::Ctx::aide"]));
    const { report } = await run(ix);
    expect(report.gaps.filter((g) => g.view === "OV-6c")).toEqual([]);
  });
  it("roots SV-4 at the containing action, not the first function", async () => {
    const { diagrams } = await run(await load(model));
    const sv4 = [...diagrams.files].find(([k]) => /SV-4/.test(k))?.[1];
    if (!sv4 || sv4 === "invalid") throw new Error("no SV-4");
    expect(sv4.root).toBe("Model::Flow");
  });
  it("SV-1 structure stores no edges; composition is derived when rendered", async () => {
    const ix = await load(model);
    const { diagrams } = await run(ix);
    const [, doc] = structures(diagrams)[0]!;
    if (doc === "invalid") throw new Error("invalid");
    expect(doc.edges).toEqual([]);
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(vm.edges.some((e) => e.style === "composition")).toBe(true);
  });
});

describe("unique view ids (#305)", () => {
  it("names the structure diagram SV-1-Structure, not SV-1", async () => {
    const ix = await load(`package Model { private import DoDAF::*;
      #System part def A {}
      #System part def B :> A {}
      #System part def Sys { part a : A; part b : B; connect a to b; }
      part sys : Sys;
    }`);
    const { report } = await run(ix);
    const ids = report.views.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("SV-1-Structure");
  });
});

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import { buildable, candidateBuilds, makeDiagram } from "./diagram-builds.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run14");
const index = new ModelIndex();
index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(dir, "DoDAF.sysml"), "utf8"));
index.setDocument("file:///w/Model.sysml", readFileSync(join(dir, "Model.sysml"), "utf8"));
const root = index.findByQualifiedName("Model")[0]!;

describe("#233 run 14", () => {
  for (const id of ["SV-1", "SV-2"] as const) {
    it(`${id} excludes ref item standard citations`, () => {
      const builds = candidateBuilds(index, id, "interconnection", root).filter(buildable);
      expect(builds.length).toBeGreaterThan(0);
      for (const b of builds) {
        const doc = makeDiagram(index, b, makeSourceMapper());
        expect(doc.nodes.map((n) => n.ref ?? "").filter((r) => /callStandard|NenaI3/.test(r))).toEqual([]);
      }
    });
  }

  it("keeps a system referenced by `ref part` in SV-1 and SV-2", () => {
    const ix = new ModelIndex();
    ix.setDocument("file:///w/DoDAF.sysml", readFileSync(join(dir, "DoDAF.sysml"), "utf8"));
    ix.setDocument("file:///w/M.sysml", `package M { private import DoDAF::*;
      #System part def A { } #System part def B { }
      part def Net { part a : A; ref part other : B; connect a to other; flow of Sig from a to other; }
      item def Sig; part net : Net; }`);
    const r = ix.findByQualifiedName("M")[0]!;
    for (const id of ["SV-1", "SV-2"] as const) {
      const builds = candidateBuilds(ix, id, "interconnection", r).filter(buildable);
      const docs = builds.map((b) => makeDiagram(ix, b, makeSourceMapper()));
      expect(docs.some((d) => d.nodes.some((n) => /other$/.test(n.ref ?? "")))).toBe(true);
    }
  });
});

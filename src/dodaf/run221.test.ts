import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { structureDiagrams } from "./structure.js";
import { buildAv1, buildAv2, buildSv4Functions, buildStdV1 } from "./tables/index.js";

const lib = readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8");
async function load(src: string) {
  const index = await modelOf({ ["file:///w/DoDAF.sysml"]: lib, ["file:///w/Model.sysml"]: src });
  return { index, root: index.findByQualifiedName("Model")[0]! };
}

describe("#221 untyped container", () => {
  it("reports a gap for systems that are parts of an untyped usage", async () => {
    const { index, root } = await load(`package Model { private import DoDAF::*;
      #System part def A { doc /* a */ } #System part def B { doc /* b */ }
      part dispatchSystems { part a : A; part b : B; } }`);
    const notes: string[] = [];
    structureDiagrams(index, root, "Model", notes);
    expect(notes.some((n) => n.includes("dispatchSystems") && n.includes("part def"))).toBe(true);
  });
});

describe("#223 tables", () => {
  const src = `package Model { private import DoDAF::*;
    doc /* arch */
    @ArchitectureDescription { purpose = "p"; scope = "s"; }
    #System part def A { doc /* a */ perform action f; }
    requirement def R { doc /* r */ }
    item def Pkt { doc /* i */ }
    part sos { part x : A; }
  }`;
  it("AV-1 omits empty Viewpoint and Date created rows", async () => {
    const { index, root } = await load(src);
    const names = buildAv1(index, root).rows.map((r) => r[0]);
    expect(names).not.toContain("Viewpoint");
    expect(names).not.toContain("Date created");
  });
  it("AV-2 lists requirements, item defs and defs, not nested usages", async () => {
    const { index, root } = await load(src);
    const names = buildAv2(index, root).rows.map((r) => r[0]);
    expect(names).toEqual(expect.arrayContaining(["R", "Pkt", "A"]));
    expect(names).not.toContain("Model::sos::x");
  });
  it("SV-4 and StdV-1 tables build", async () => {
    const { index, root } = await load(src);
    expect(buildSv4Functions(index, root).columns).toEqual(["System", "Functions"]);
    expect(buildStdV1(index, root).columns).toHaveLength(4);
  });
  it("SV-4 table keeps same-named systems in different packages apart", async () => {
    const { index, root } = await load(`package Model { private import DoDAF::*;
      package P { #System part def S { #SystemFunction action f; } }
      package Q { #System part def S { #SystemFunction action g; } } }`);
    const rows = buildSv4Functions(index, root).rows.map((r) => r[0]);
    expect(rows).toEqual(["Model::P::S", "Model::Q::S"]);
  });
});

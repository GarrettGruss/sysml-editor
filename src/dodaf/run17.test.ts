import { describe, expect, it } from "vitest";
import { type Element } from "../shared/model/types.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { modelOf } from "../../test/support/model.js";
import { type ModelReader } from "../shared/model/reader.js";
import { makeSourceMapper, resolveDiagram } from "../diagram/resolve.js";
import { buildViewModel } from "../diagram/view-model.js";
import { buildable, candidateBuilds, makeDiagram } from "./diagram-builds.js";
import { sv2Note } from "./generate.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run17");
const lib = readFileSync(join(dir, "DoDAF.sysml"), "utf8");

async function load(src: string, rootName: string) {
  const index = await modelOf({ ["file:///w/DoDAF.sysml"]: lib, ["file:///w/model.sysml"]: src });
  return { index, root: index.findByQualifiedName(rootName)[0]! };
}

function keywords(index: ModelReader, root: Element): { d: ReturnType<typeof makeDiagram>; kw: (suffix: string) => string | undefined } {
  const b = candidateBuilds(index, "SV-2", "interconnection", root).find(buildable)!;
  const d = makeDiagram(index, b, makeSourceMapper());
  const vm = buildViewModel(d, resolveDiagram(d, index, { sourceOf: makeSourceMapper() }), index);
  return { d, kw: (s) => vm.nodes.find((n) => n.id === d.nodes.find((x) => x.ref?.endsWith(s))?.id)?.keyword };
}

describe("run 17 (#249)", () => {
  it("SV-2 shows DoDAF tags as keywords, no part def scaffolding", async () => {
    const { index, root } = await load(readFileSync(join(dir, "model.sysml"), "utf8"), "Model");
    const { d, kw } = keywords(index, root);
    expect(d.dodaf).toBe(true);
    expect(kw("::DispatchSystems")).toBeUndefined();
    expect(kw("::callIntake")).toMatch(/^«\w+»$/);
    expect(kw("::callIntake")).not.toBe("«part def»");
  });
});

describe("keywords and SV-2 note (#249)", () => {
  const base = `package M { private import DoDAF::*;
    #System part def A { doc /* a */ } #System part def B { doc /* b */ }
    #SystemFunction action fa { doc /* x */ } #SystemFunction action fb { doc /* y */ }
    item def Pkt;
    part def Box { part a : A; part b : B; flow of Pkt from a to b; }
    `;
  it("matched pair via allocation gives no note", async () => {
    const { index, root } = await load(`${base} allocate fa to A; allocate fb to B; flow of Pkt from fb to fa; }`, "M");
    expect(sv2Note(index, root)).toBeUndefined();
  });
  it("unmatched pair gives a note", async () => {
    const { index, root } = await load(`${base} allocate fa to A; allocate fb to B; }`, "M");
    expect(sv2Note(index, root)).toContain("A to B");
  });
  it("tags usages typed by a tagged def and hides scaffolding keyword", async () => {
    const { index, root } = await load(`${base} }`, "M");
    const { kw } = keywords(index, root);
    expect(kw("::a")).toBe("«System»");
    expect(kw("::Box")).toBeUndefined();
  });
});

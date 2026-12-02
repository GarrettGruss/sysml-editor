import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import { buildable, candidateBuilds, makeDiagram } from "./diagram-builds.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run17");
function load() {
  const index = new ModelIndex();
  index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(dir, "DoDAF.sysml"), "utf8"));
  index.setDocument("file:///w/model.sysml", readFileSync(join(dir, "model.sysml"), "utf8"));
  return { index, root: index.findByQualifiedName("Model")[0]! };
}

describe("run 17 (#249)", () => {
  it("SV-2 shows DoDAF tags as keywords and no part def scaffolding", () => {
    const { index, root } = load();
    const b = candidateBuilds(index, "SV-2", "interconnection", root).find(buildable);
    expect(b).toBeDefined();
    const d = makeDiagram(index, b!, makeSourceMapper());
    const kws = d.nodes.map((n) => n.keyword).filter((k): k is string => typeof k === "string");
    expect(kws).toContain("«System»");
    expect(kws).not.toContain("«part def»");
  });
});

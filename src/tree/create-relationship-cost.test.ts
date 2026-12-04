import { describe, expect, test, vi } from "vitest";
import { ModelIndex } from "../model/index.js";
import { relationCandidates } from "./create-relationship.js";
import { relationshipKinds } from "../edit/index.js";

describe("candidate list cost", () => {
  test("many same-kind definitions: no planner and no re-parse while filtering", () => {
    const ix = new ModelIndex();
    ix.setDocument("file:///w/m.sysml", `package P {\n${Array.from({ length: 150 }, (_, i) => `part def D${i};`).join("\n")}\npart def E :> D0;\n}\n`);
    const from = ix.findByQualifiedName("P::D0")[0]!;
    // validatePlan (every planner) re-parses through withTexts.
    const parses = vi.spyOn(ModelIndex.prototype, "withTexts");
    const names = relationCandidates(ix, from).map((e) => e.qualifiedName);
    expect(names).toContain("P::D1");
    expect(names).toContain("P::E");
    expect(parses).not.toHaveBeenCalled();
    parses.mockRestore();
    // Shallow says D0 -> E is possible; only the deep check (the planner) finds the cycle.
    const e = ix.findByQualifiedName("P::E")[0]!;
    const spec = (deep: boolean) => relationshipKinds(ix, from, e, { deep }).find((k) => k.kind === "specialization")!;
    expect(spec(false).valid).toBe(true);
    expect(spec(true).valid).toBe(false);
  });
});

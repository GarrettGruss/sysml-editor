import { describe, expect, test } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { relationCandidates } from "./create-relationship.js";
import { relationshipKinds } from "../shared/edit/relationship-kinds.js";

describe("candidate list cost", () => {
  test("many same-kind definitions: the candidates are filtered by structure alone", async () => {
    const ix = await modelOf({ "file:///w/m.sysml": `package P {\n${Array.from({ length: 150 }, (_, i) => `part def D${i};`).join("\n")}\npart def E :> D0;\n}\n` });
    const from = ix.findByQualifiedName("P::D0")[0]!;
    const names = relationCandidates(ix, from).map((e) => e.qualifiedName);
    expect(names).toContain("P::D1");
    expect(names).toContain("P::E");
    // Shallow says D0 -> E is possible; only the deep check finds the cycle.
    const e = ix.findByQualifiedName("P::E")[0]!;
    const spec = (deep: boolean) => relationshipKinds(ix, from, e, { deep }).find((k) => k.kind === "specialization")!;
    expect(spec(false).valid).toBe(true);
    expect(spec(true).valid).toBe(false);
  });
});
